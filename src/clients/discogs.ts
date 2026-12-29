// Discogs API client for interacting with user collections and releases

import { DiscogsAuth } from '../auth/discogs'
import { hasMoodContent, analyzeMoodQuery } from '../utils/moodMapping'
import { stripDiscogsDisambiguator } from '../utils/discogsNormalize'
import { rateLimitedFetch } from '../rate-limiter/client'
import type { RateLimiterStub, RequestPriority } from '../rate-limiter/types'

export interface DiscogsRelease {
	id: number
	title: string
	artists: Array<{
		name: string
		id: number
	}>
	year?: number
	formats: Array<{
		name: string
		qty: string
		descriptions?: string[]
	}>
	genres: string[]
	styles: string[]
	tracklist: Array<{
		position: string
		title: string
		duration?: string
	}>
	labels: Array<{
		id?: number
		name: string
		catno: string
	}>
	images?: Array<{
		type: string
		uri: string
		width: number
		height: number
	}>
	master_id?: number
	master_url?: string
	resource_url: string
	uri: string
	country?: string
	released?: string
	notes?: string
	data_quality: string
	extraartists?: Array<{
		name: string
		id?: number
		role?: string
	}>
	identifiers?: Array<{
		type: string
		value: string
		description?: string
	}>
}

export interface DiscogsCollectionItem {
	id: number
	instance_id: number
	folder_id?: number
	date_added: string
	rating: number
	basic_information: {
		id: number
		master_id?: number
		master_url?: string
		title: string
		year: number
		// URL fields are present on live API responses but absent from items
		// served out of the collection snapshot (see src/sync/types.ts).
		resource_url?: string
		thumb?: string
		cover_image?: string
		formats: Array<{
			name: string
			qty: string
			descriptions?: string[]
		}>
		labels: Array<{
			id?: number
			name: string
			catno: string
		}>
		artists: Array<{
			name: string
			id?: number
		}>
		genres: string[]
		styles: string[]
	}
}

export interface DiscogsCollectionResponse {
	pagination: {
		pages: number
		page: number
		per_page: number
		items: number
		urls: {
			last?: string
			next?: string
		}
	}
	releases: DiscogsCollectionItem[]
}

export interface DiscogsWant {
	id: number // release id
	rating: number
	notes?: string
	date_added: string
	resource_url: string
	basic_information: DiscogsCollectionItem['basic_information']
}

export interface DiscogsWantlistResponse {
	pagination: DiscogsCollectionResponse['pagination']
	wants: DiscogsWant[]
}

/**
 * Marketplace summary for one release. When nothing is listed, Discogs sends
 * `num_for_sale: 0` and `lowest_price: null`.
 */
export interface DiscogsMarketplaceStats {
	num_for_sale: number | null
	lowest_price: { currency: string; value: number } | null
	blocked_from_sale: boolean
}

export interface DiscogsSearchResponse {
	pagination: {
		pages: number
		page: number
		per_page: number
		items: number
		urls: {
			last?: string
			next?: string
		}
	}
	results: Array<{
		id: number
		type: string
		title: string
		year?: number
		format: string[]
		label: string[]
		genre: string[]
		style: string[]
		country?: string
		thumb: string
		cover_image: string
		resource_url: string
		master_id?: number
		master_url?: string
	}>
}

export interface DiscogsDatabaseSearchOptions {
	type?: 'release' | 'master' | 'artist' | 'label'
	page?: number
	per_page?: number
	artist?: string
	release_title?: string
	credit?: string
	label?: string
	genre?: string
	style?: string
	country?: string
	year?: string
	format?: string
	catno?: string
	barcode?: string
	track?: string
}

export interface DiscogsFolder {
	id: number
	name: string
	count: number
	resource_url: string
}

export interface DiscogsCustomField {
	id: number
	name: string
	type: string // 'textarea' | 'dropdown'
	public: boolean
	position: number
	options?: string[] // for dropdown fields
	lines?: number // for textarea fields
}

export interface DiscogsCollectionStats {
	totalReleases: number
	totalValue: number
	genreBreakdown: Record<string, number>
	decadeBreakdown: Record<string, number>
	formatBreakdown: Record<string, number>
	labelBreakdown: Record<string, number>
	averageRating: number
	ratedReleases: number
}

export class DiscogsClient {
	private baseUrl = 'https://api.discogs.com'
	private userAgent = 'discogs-mcp/1.0.0'
	private rateLimiterStub: RateLimiterStub | null = null
	private rateLimiterPriority: RequestPriority | undefined

	/**
	 * Route this client's Discogs calls through the rate limiter.
	 *
	 * `priority` names the lane every request from this client belongs to. A
	 * client serves one caller for its whole life — a tool call or the scheduled
	 * sync — so the lane is a property of the client, not of each call. Omitting
	 * it leaves the limiter's interactive default in place.
	 */
	setRateLimiter(stub: RateLimiterStub, priority?: RequestPriority): void {
		this.rateLimiterStub = stub
		this.rateLimiterPriority = priority
	}

	private async discogsApiFetch(url: string, init: RequestInit): Promise<Response> {
		if (this.rateLimiterStub) {
			return rateLimitedFetch(this.rateLimiterStub, url, {
				method: init.method ?? 'GET',
				headers: init.headers as Record<string, string>,
				body: init.body as string | undefined,
				priority: this.rateLimiterPriority,
			})
		}
		return fetch(url, init)
	}

	/**
	 * Create OAuth 1.0a authorization header using proper HMAC-SHA1 signature
	 */
	private async createOAuthHeader(
		url: string,
		method: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<string> {
		if (!consumerKey || !consumerSecret) {
			throw new Error('Consumer key and secret are required for OAuth authentication')
		}

		const auth = new DiscogsAuth(consumerKey, consumerSecret)
		const headers = await auth.getAuthHeaders(url, method, {
			key: accessToken,
			secret: accessTokenSecret,
		})

		return headers.Authorization
	}

	/**
	 * Get detailed information about a specific release
	 */
	async getRelease(
		releaseId: string,
		accessToken: string,
		accessTokenSecret?: string,
		consumerKey?: string,
		consumerSecret?: string,
	): Promise<DiscogsRelease> {
		const url = `${this.baseUrl}/releases/${releaseId}`
		const headers: Record<string, string> = {
			'User-Agent': this.userAgent,
		}

		// Use OAuth 1.0a if we have all required parameters, otherwise fall back to simple token auth
		if (accessTokenSecret && consumerKey && consumerSecret) {
			headers['Authorization'] = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)
		} else {
			headers['Authorization'] = `Discogs token=${accessToken}`
		}

		try {
			const response = await this.discogsApiFetch(url, { method: 'GET', headers })
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to fetch release ${releaseId}: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Search user's collection
	 */
	async searchCollection(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		options: {
			query?: string
			page?: number
			per_page?: number
			sort?: 'added' | 'artist' | 'title' | 'year'
			sort_order?: 'asc' | 'desc'
		} = {},
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsCollectionResponse> {
		// If there's a query, we need to fetch all items and filter client-side
		// because Discogs API doesn't support server-side search within collections
		if (options.query) {
			return this.searchCollectionWithQuery(username, accessToken, accessTokenSecret, options, consumerKey, consumerSecret)
		}

		// No query - use regular collection fetching with API pagination
		const params = new URLSearchParams()

		if (options.page) params.append('page', options.page.toString())
		if (options.per_page) params.append('per_page', options.per_page.toString())
		if (options.sort) params.append('sort', options.sort)
		if (options.sort_order) params.append('sort_order', options.sort_order)

		const url = `${this.baseUrl}/users/${username}/collection/folders/0/releases?${params.toString()}`

		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to search collection: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Search collection with client-side filtering
	 */
	private async searchCollectionWithQuery(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		options: {
			query?: string
			page?: number
			per_page?: number
			sort?: 'added' | 'artist' | 'title' | 'year'
			sort_order?: 'asc' | 'desc'
		},
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsCollectionResponse> {
		const query = options.query?.toLowerCase() || ''
		const requestedPage = options.page || 1
		const requestedPerPage = options.per_page || 50

		// Extract temporal terms that should affect sorting rather than filtering
		const temporalTerms = ['recent', 'recently', 'new', 'newest', 'latest', 'old', 'oldest', 'earliest']
		const queryWords = query.split(/\s+/)
		const hasRecent = queryWords.some((word) => ['recent', 'recently', 'new', 'newest', 'latest'].includes(word))
		const hasOld = queryWords.some((word) => ['old', 'oldest', 'earliest'].includes(word))

		// Remove temporal terms from the actual search query
		const filteredQuery = queryWords.filter((word) => !temporalTerms.includes(word)).join(' ')

		// Determine sorting based on temporal terms
		let sortBy: 'added' | 'artist' | 'title' | 'year' = options.sort || 'added'
		let sortOrder: 'asc' | 'desc' = options.sort_order || 'desc'

		if (hasRecent) {
			sortBy = 'added' // Sort by date added
			sortOrder = 'desc' // Most recent first
		} else if (hasOld) {
			sortBy = 'added' // Sort by date added
			sortOrder = 'asc' // Oldest first
		}

		// Fetch all collection items (we need to paginate through all pages)
		let allReleases: DiscogsCollectionItem[] = []
		let page = 1
		let totalPages = 1

		do {
			const params = new URLSearchParams()
			params.append('page', page.toString())
			params.append('per_page', '100') // Max per page to minimize requests
			params.append('sort', sortBy)
			params.append('sort_order', sortOrder)

			const url = `${this.baseUrl}/users/${username}/collection/folders/0/releases?${params.toString()}`
			const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

			try {
				const response = await this.discogsApiFetch(url, {
					method: 'GET',
					headers: {
						Authorization: authHeader,
						'User-Agent': this.userAgent,
					},
				})
				if (!response.ok) {
					throw new Error(`HTTP ${response.status}: ${await response.text()}`)
				}

				const data: DiscogsCollectionResponse = await response.json()
				allReleases = allReleases.concat(data.releases)
				totalPages = data.pagination.pages
				page++
			} catch (error) {
				throw new Error(`Failed to fetch collection page ${page}: ${error instanceof Error ? error.message : 'Unknown error'}`)
			}
		} while (page <= totalPages)

		// Filter releases based on the cleaned query (without temporal terms)
		let filteredReleases = allReleases

		if (filteredQuery.trim()) {
			filteredReleases = allReleases.filter((item) => {
				const release = item.basic_information

				// For single word queries or exact ID searches, use simple includes
				if (!filteredQuery.includes(' ') || /^\d+$/.test(filteredQuery)) {
					// Search by release ID (exact match or partial)
					const releaseIdMatch = item.id.toString().includes(filteredQuery) || release.id.toString().includes(filteredQuery)

					// Search in artist names
					const artistMatch = release.artists?.some((artist) => artist.name.toLowerCase().includes(filteredQuery)) || false

					// Search in title
					const titleMatch = release.title?.toLowerCase().includes(filteredQuery) || false

					// Search in genres
					const genreMatch = release.genres?.some((genre) => genre.toLowerCase().includes(filteredQuery)) || false

					// Search in styles
					const styleMatch = release.styles?.some((style) => style.toLowerCase().includes(filteredQuery)) || false

					// Search in label names and catalog numbers
					const labelMatch =
						release.labels?.some(
							(label) => label.name.toLowerCase().includes(filteredQuery) || label.catno.toLowerCase().includes(filteredQuery),
						) || false

					// Search in formats
					const formatMatch = release.formats?.some((format) => format.name.toLowerCase().includes(filteredQuery)) || false

					// Search by year - enhanced to handle decade matching
					let yearMatch = false
					if (release.year) {
						const yearStr = release.year.toString()
						// Direct year match
						if (yearStr.includes(filteredQuery)) {
							yearMatch = true
						}
						// Decade matching (e.g., "1960s" matches years 1960-1969)
						const decadeMatch = filteredQuery.match(/(\d{4})s$/)
						if (decadeMatch) {
							const startDecade = parseInt(decadeMatch[1])
							if (release.year >= startDecade && release.year < startDecade + 10) {
								yearMatch = true
							}
						}
					}

					return releaseIdMatch || artistMatch || titleMatch || genreMatch || styleMatch || labelMatch || formatMatch || yearMatch
				}

				// For multi-word queries, use smart matching logic
				const queryTerms = filteredQuery.split(/\s+/).filter((term) => term.length > 2) // Split into words, ignore short words

				// Separate decade terms from other terms
				const decadeTerms: string[] = []
				const nonDecadeTerms: string[] = []

				queryTerms.forEach((term) => {
					const decadeMatch = term.match(/^(\d{4})s$/)
					if (decadeMatch) {
						decadeTerms.push(term)
					} else {
						nonDecadeTerms.push(term)
					}
				})

				// Create searchable text from all release information (including decade)
				const searchableFields = [
					...(release.artists?.map((artist) => artist.name) || []),
					release.title,
					...(release.genres || []),
					...(release.styles || []),
					...(release.labels?.map((label) => label.name) || []),
					...(release.labels?.map((label) => label.catno) || []),
					...(release.formats?.map((format) => format.name) || []),
					release.year?.toString() || '',
					item.id.toString(),
					release.id.toString(),
				]

				// Add decade representation if we have a year
				if (release.year) {
					const decade = `${Math.floor(release.year / 10) * 10}s`
					searchableFields.push(decade)
				}

				const searchableText = searchableFields.join(' ').toLowerCase()

				// Check if this looks like a genre/style or mood query
				const genreStyleTerms = [
					'ambient',
					'drone',
					'progressive',
					'rock',
					'jazz',
					'blues',
					'electronic',
					'techno',
					'house',
					'metal',
					'punk',
					'folk',
					'country',
					'classical',
					'hip',
					'hop',
					'rap',
					'soul',
					'funk',
					'disco',
					'reggae',
					'ska',
					'indie',
					'alternative',
					'psychedelic',
					'experimental',
					'avant-garde',
					'minimal',
					'downtempo',
					'chillout',
					'trance',
					'dubstep',
					'garage',
					'post-rock',
					'post-punk',
					'new wave',
					'synthpop',
					'industrial',
					'gothic',
					'darkwave',
					'shoegaze',
					'grunge',
					'hardcore',
				]

				// Check if this is a mood-based query that should use different filtering logic
				const isMoodQuery = hasMoodContent(filteredQuery)

				const isGenreStyleQuery = nonDecadeTerms.some(
					(term) =>
						genreStyleTerms.includes(term.toLowerCase()) ||
						release.genres?.some((g) => g.toLowerCase() === term.toLowerCase()) ||
						release.styles?.some((s) => s.toLowerCase() === term.toLowerCase()),
				)

				// Check non-decade terms using OR logic for genre/style/mood queries, AND logic for others
				let nonDecadeMatch = false
				if (nonDecadeTerms.length === 0) {
					nonDecadeMatch = true
				} else if (isGenreStyleQuery || isMoodQuery) {
					// Use OR logic for genre/style/mood queries - at least one term must match
					// For mood queries, also check against mood-mapped genres/styles
					if (isMoodQuery) {
						const moodAnalysis = analyzeMoodQuery(filteredQuery)
						if (moodAnalysis.confidence >= 0.3) {
							const releaseGenres = release.genres?.map((g) => g.toLowerCase()) || []
							const releaseStyles = release.styles?.map((s) => s.toLowerCase()) || []
							const suggestedGenres = moodAnalysis.suggestedGenres.map((g) => g.toLowerCase())
							const suggestedStyles = moodAnalysis.suggestedStyles.map((s) => s.toLowerCase())

							// Check if release matches any mood-suggested genres/styles
							const moodMatch =
								releaseGenres.some((rg) => suggestedGenres.some((sg) => rg.includes(sg) || sg.includes(rg))) ||
								releaseStyles.some((rs) => suggestedStyles.some((ss) => rs.includes(ss) || ss.includes(rs)))

							// Also check original term matching as fallback
							const termMatch = nonDecadeTerms.some((term) => searchableText.includes(term))

							nonDecadeMatch = moodMatch || termMatch
						} else {
							nonDecadeMatch = nonDecadeTerms.some((term) => searchableText.includes(term))
						}
					} else {
						// Regular genre/style query - use OR logic
						nonDecadeMatch = nonDecadeTerms.some((term) => searchableText.includes(term))
					}
				} else {
					// Use AND logic for other queries - all terms must match (original behavior)
					nonDecadeMatch = nonDecadeTerms.every((term) => searchableText.includes(term))
				}

				// Check decade terms (at least one must match - OR logic for conflicting decades)
				const decadeMatch =
					decadeTerms.length === 0 ||
					decadeTerms.some((term) => {
						// Direct decade string match (e.g., "1960s")
						if (searchableText.includes(term)) {
							return true
						}
						// Manual decade range check as fallback
						const decadeYear = parseInt(term.replace('s', ''))
						return release.year && release.year >= decadeYear && release.year < decadeYear + 10
					})

				return nonDecadeMatch && decadeMatch
			})
		}

		// Default sorting: rating desc, then date added desc.
		// Note: the cached path in search_collection runs its own ranking pipeline
		// via applySearchPipeline and does NOT hit this sort. This branch only
		// matters for the fallback non-cached path (rare in practice).
		if (!hasRecent && !hasOld) {
			filteredReleases.sort((a: DiscogsCollectionItem, b: DiscogsCollectionItem) => {
				if (a.rating !== b.rating) {
					return b.rating - a.rating
				}
				return new Date(b.date_added).getTime() - new Date(a.date_added).getTime()
			})
		}

		// Implement pagination on filtered results
		const totalItems = filteredReleases.length
		const totalFilteredPages = Math.ceil(totalItems / requestedPerPage)
		const startIndex = (requestedPage - 1) * requestedPerPage
		const endIndex = startIndex + requestedPerPage
		const paginatedReleases = filteredReleases.slice(startIndex, endIndex)

		return {
			pagination: {
				pages: totalFilteredPages,
				page: requestedPage,
				per_page: requestedPerPage,
				items: totalItems,
				urls: {
					next: requestedPage < totalFilteredPages ? `page=${requestedPage + 1}` : undefined,
					last: totalFilteredPages > 1 ? `page=${totalFilteredPages}` : undefined,
				},
			},
			releases: paginatedReleases,
		}
	}

	/**
	 * Get user's collection statistics
	 */
	async getCollectionStats(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsCollectionStats> {
		// Get all collection items (we'll need to paginate through all pages)
		let allReleases: DiscogsCollectionItem[] = []
		let page = 1
		let totalPages = 1

		do {
			const response = await this.searchCollection(
				username,
				accessToken,
				accessTokenSecret,
				{
					page,
					per_page: 100, // Max per page
				},
				consumerKey,
				consumerSecret,
			)

			allReleases = allReleases.concat(response.releases)
			totalPages = response.pagination.pages
			page++
		} while (page <= totalPages)

		// Calculate statistics
		const stats: DiscogsCollectionStats = {
			totalReleases: allReleases.length,
			totalValue: 0, // Discogs doesn't provide value in collection endpoint
			genreBreakdown: {},
			decadeBreakdown: {},
			formatBreakdown: {},
			labelBreakdown: {},
			averageRating: 0,
			ratedReleases: 0,
		}

		let totalRating = 0
		let ratedCount = 0

		for (const item of allReleases) {
			const release = item.basic_information

			// Genre breakdown
			for (const genre of release.genres || []) {
				stats.genreBreakdown[genre] = (stats.genreBreakdown[genre] || 0) + 1
			}

			// Decade breakdown
			if (release.year) {
				const decade = `${Math.floor(release.year / 10) * 10}s`
				stats.decadeBreakdown[decade] = (stats.decadeBreakdown[decade] || 0) + 1
			}

			// Format breakdown
			for (const format of release.formats || []) {
				stats.formatBreakdown[format.name] = (stats.formatBreakdown[format.name] || 0) + 1
			}

			// Label breakdown — group disambiguated label variants (e.g. "Blue Note (2)") under the base name.
			for (const label of release.labels || []) {
				const labelKey = stripDiscogsDisambiguator(label.name) || label.name
				stats.labelBreakdown[labelKey] = (stats.labelBreakdown[labelKey] || 0) + 1
			}

			// Rating calculation
			if (item.rating > 0) {
				totalRating += item.rating
				ratedCount++
			}
		}

		stats.averageRating = ratedCount > 0 ? totalRating / ratedCount : 0
		stats.ratedReleases = ratedCount

		return stats
	}

	/**
	 * Get user profile to extract username
	 */
	async getUserProfile(
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<{ username: string; id: number }> {
		console.log('Making OAuth request to /oauth/identity with token:', accessToken.substring(0, 10) + '...')

		const url = `${this.baseUrl}/oauth/identity`
		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			const errorText = error instanceof Error ? error.message : 'Unknown error'
			console.log('Error response:', errorText)
			throw new Error(`Failed to get user profile: ${errorText}`)
		}
	}

	/**
	 * Search Discogs database (not user's collection)
	 */
	async searchDatabase(
		query: string | undefined,
		accessToken: string,
		accessTokenSecret?: string,
		options: DiscogsDatabaseSearchOptions = {},
		consumerKey?: string,
		consumerSecret?: string,
	): Promise<DiscogsSearchResponse> {
		const params = new URLSearchParams()
		if (query?.trim()) params.append('q', query.trim())

		if (options.type) params.append('type', options.type)
		if (options.page !== undefined) params.append('page', options.page.toString())
		if (options.per_page !== undefined) params.append('per_page', options.per_page.toString())

		const structuredFilters = [
			'artist',
			'release_title',
			'credit',
			'label',
			'genre',
			'style',
			'country',
			'year',
			'format',
			'catno',
			'barcode',
			'track',
		] as const
		for (const filter of structuredFilters) {
			const value = options[filter]?.trim()
			if (value) params.append(filter, value)
		}

		const url = `${this.baseUrl}/database/search?${params.toString()}`
		const headers: Record<string, string> = {
			'User-Agent': this.userAgent,
		}

		// Use OAuth 1.0a if we have all required parameters, otherwise fall back to simple token auth
		if (accessTokenSecret && consumerKey && consumerSecret) {
			headers['Authorization'] = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)
		} else {
			headers['Authorization'] = `Discogs token=${accessToken}`
		}

		try {
			const response = await this.discogsApiFetch(url, { method: 'GET', headers })
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to search database: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	// ──────────────────────────────────────────────
	// Collection write operations
	// ──────────────────────────────────────────────

	/**
	 * List all collection folders for a user
	 */
	async listFolders(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsFolder[]> {
		const url = `${this.baseUrl}/users/${username}/collection/folders`
		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			const data: { folders: DiscogsFolder[] } = await response.json()
			return data.folders
		} catch (error) {
			throw new Error(`Failed to list folders: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Create a new collection folder
	 */
	async createFolder(
		username: string,
		name: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsFolder> {
		const url = `${this.baseUrl}/users/${username}/collection/folders`
		const authHeader = await this.createOAuthHeader(url, 'POST', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'POST',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ name }),
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to create folder: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Edit (rename) a collection folder
	 */
	async editFolder(
		username: string,
		folderId: number,
		name: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsFolder> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}`
		const authHeader = await this.createOAuthHeader(url, 'POST', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'POST',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ name }),
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to edit folder: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Delete a collection folder (must be empty)
	 */
	async deleteFolder(
		username: string,
		folderId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<void> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}`
		const authHeader = await this.createOAuthHeader(url, 'DELETE', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'DELETE',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
		} catch (error) {
			throw new Error(`Failed to delete folder: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Add a release to a collection folder
	 */
	async addToFolder(
		username: string,
		folderId: number,
		releaseId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<{ instance_id: number; resource_url: string }> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}/releases/${releaseId}`
		const authHeader = await this.createOAuthHeader(url, 'POST', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'POST',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			return response.json()
		} catch (error) {
			throw new Error(`Failed to add release to folder: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Remove a release instance from a collection folder
	 */
	async removeFromFolder(
		username: string,
		folderId: number,
		releaseId: number,
		instanceId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<void> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}/releases/${releaseId}/instances/${instanceId}`
		const authHeader = await this.createOAuthHeader(url, 'DELETE', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'DELETE',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
		} catch (error) {
			throw new Error(`Failed to remove release from folder: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Edit a collection instance (move to folder and/or change rating)
	 */
	async editInstance(
		username: string,
		folderId: number,
		releaseId: number,
		instanceId: number,
		changes: { folder_id?: number; rating?: number },
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<void> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}/releases/${releaseId}/instances/${instanceId}`
		const authHeader = await this.createOAuthHeader(url, 'POST', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'POST',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(changes),
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
		} catch (error) {
			throw new Error(`Failed to edit instance: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * List custom fields for a user's collection
	 */
	async listCustomFields(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsCustomField[]> {
		const url = `${this.baseUrl}/users/${username}/collection/fields`
		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}

			const data: { fields: DiscogsCustomField[] } = await response.json()
			return data.fields
		} catch (error) {
			throw new Error(`Failed to list custom fields: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Edit a custom field value on a collection instance
	 */
	async editCustomFieldValue(
		username: string,
		folderId: number,
		releaseId: number,
		instanceId: number,
		fieldId: number,
		value: string,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<void> {
		const url = `${this.baseUrl}/users/${username}/collection/folders/${folderId}/releases/${releaseId}/instances/${instanceId}/fields/${fieldId}`
		const authHeader = await this.createOAuthHeader(url, 'POST', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'POST',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ value }),
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
		} catch (error) {
			throw new Error(`Failed to edit custom field: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Get the authenticated user's wantlist (paginated)
	 */
	async getWantlist(
		username: string,
		accessToken: string,
		accessTokenSecret: string,
		options: { page?: number; per_page?: number } = {},
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsWantlistResponse> {
		const params = new URLSearchParams()
		if (options.page) params.append('page', options.page.toString())
		if (options.per_page) params.append('per_page', options.per_page.toString())

		const qs = params.toString()
		const url = `${this.baseUrl}/users/${username}/wants${qs ? `?${qs}` : ''}`
		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
			return response.json()
		} catch (error) {
			throw new Error(`Failed to fetch wantlist: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Add a release to the wantlist (PUT)
	 */
	async addToWantlist(
		username: string,
		releaseId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<DiscogsWant> {
		const url = `${this.baseUrl}/users/${username}/wants/${releaseId}`
		const authHeader = await this.createOAuthHeader(url, 'PUT', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'PUT',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
			return response.json()
		} catch (error) {
			throw new Error(`Failed to add to wantlist: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Remove a release from the wantlist
	 */
	async removeFromWantlist(
		username: string,
		releaseId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
	): Promise<void> {
		const url = `${this.baseUrl}/users/${username}/wants/${releaseId}`
		const authHeader = await this.createOAuthHeader(url, 'DELETE', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'DELETE',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
		} catch (error) {
			throw new Error(`Failed to remove from wantlist: ${error instanceof Error ? error.message : 'Unknown error'}`)
		}
	}

	/**
	 * Get how many copies of a release are for sale and the lowest asking price.
	 * Prices come back in the authenticated user's Discogs currency unless `currency` is given.
	 */
	async getMarketplaceStats(
		releaseId: number,
		accessToken: string,
		accessTokenSecret: string,
		consumerKey: string,
		consumerSecret: string,
		currency?: string,
	): Promise<DiscogsMarketplaceStats> {
		const qs = currency ? `?curr_abbr=${encodeURIComponent(currency)}` : ''
		const url = `${this.baseUrl}/marketplace/stats/${releaseId}${qs}`
		const authHeader = await this.createOAuthHeader(url, 'GET', accessToken, accessTokenSecret, consumerKey, consumerSecret)

		try {
			const response = await this.discogsApiFetch(url, {
				method: 'GET',
				headers: {
					Authorization: authHeader,
					'User-Agent': this.userAgent,
				},
			})
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}: ${await response.text()}`)
			}
			return response.json()
		} catch (error) {
			throw new Error(
				`Failed to fetch marketplace stats for release ${releaseId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
			)
		}
	}
}
