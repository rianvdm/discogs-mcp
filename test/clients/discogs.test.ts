import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DiscogsClient } from '../../src/clients/discogs'

const discogsClient = new DiscogsClient()

// Mock fetch globally
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('Discogs Client', () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	describe('searchCollection', () => {
		const mockAuth = {
			username: 'testuser',
			accessToken: 'test-token',
			accessTokenSecret: 'test-secret',
			consumerKey: 'test-key',
			consumerSecret: 'test-secret-key',
		}

		it('should return all items when no query is provided', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 50, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 2 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(2)
			expect(result.releases[0].basic_information.title).toBe('Abbey Road')
			expect(result.releases[1].basic_information.title).toBe('Kind of Blue')
		})

		it('should filter by artist name when query is provided', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 2 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'Beatles', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.title).toBe('Abbey Road')
			expect(result.releases[0].basic_information.artists[0].name).toBe('The Beatles')
			expect(result.pagination.items).toBe(1)
		})

		it('should filter by album title when query is provided', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 2 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'blue', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.title).toBe('Kind of Blue')
			expect(result.pagination.items).toBe(1)
		})

		it('should filter by genre when query is provided', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 2 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'jazz', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.title).toBe('Kind of Blue')
			expect(result.releases[0].basic_information.genres).toContain('Jazz')
			expect(result.pagination.items).toBe(1)
		})

		it('should return empty results when no matches found', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'nonexistent', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(0)
			expect(result.pagination.items).toBe(0)
			expect(result.pagination.pages).toBe(0)
		})

		it('should handle case-insensitive search', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 1, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'BEATLES', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.artists[0].name).toBe('The Beatles')
		})

		it('should find releases with multi-word queries like "Miles Davis Kind of Blue"', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 1 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 2 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "Miles Davis Kind of Blue" - should match the first release
			// because ALL terms ("Miles", "Davis", "Kind", "Blue") are found in the searchable text
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'Miles Davis Kind of Blue', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.artists[0].name).toBe('Miles Davis')
			expect(result.releases[0].basic_information.title).toBe('Kind of Blue')
			expect(result.pagination.items).toBe(1)
		})

		it('should handle decade queries like "1960s" matching years in that decade', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 3, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 1 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 2 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 3,
						instance_id: 3,
						date_added: '2023-01-03T00:00:00-08:00',
						rating: 3,
						basic_information: {
							id: 3,
							title: 'Pet Sounds',
							year: 1966,
							artists: [{ name: 'The Beach Boys', id: 3 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Capitol', catno: 'T 2458' }],
							resource_url: 'https://api.discogs.com/releases/3',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "1960s" - should match releases from 1966 and 1969, but not 1959
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: '1960s', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(2)
			expect(result.releases.map((r) => r.basic_information.year)).toEqual(expect.arrayContaining([1969, 1966]))
			expect(result.pagination.items).toBe(2)
		})

		it('should handle multiple decades with OR logic (1960s OR 1970s)', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 4, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'Pet Sounds',
							year: 1966,
							artists: [{ name: 'The Beach Boys', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Capitol', catno: 'T 2458' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Dark Side of the Moon',
							year: 1973,
							artists: [{ name: 'Pink Floyd', id: 2 }],
							genres: ['Rock'],
							styles: ['Prog Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Harvest', catno: 'SHVL 804' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 3,
						instance_id: 3,
						date_added: '2023-01-03T00:00:00-08:00',
						rating: 3,
						basic_information: {
							id: 3,
							title: 'Never Mind the Bollocks',
							year: 1977,
							artists: [{ name: 'Sex Pistols', id: 3 }],
							genres: ['Rock'],
							styles: ['Punk'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Virgin', catno: 'V 2086' }],
							resource_url: 'https://api.discogs.com/releases/3',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 4,
						instance_id: 4,
						date_added: '2023-01-04T00:00:00-08:00',
						rating: 2,
						basic_information: {
							id: 4,
							title: 'Kind of Blue',
							year: 1959,
							artists: [{ name: 'Miles Davis', id: 4 }],
							genres: ['Jazz'],
							styles: ['Modal'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Columbia', catno: 'CL 1355' }],
							resource_url: 'https://api.discogs.com/releases/4',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "1960s 1970s vinyl" - should match vinyl releases from either decade
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: '1960s 1970s vinyl', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(3) // 1966, 1973, 1977 vinyl releases
			expect(result.releases.map((r) => r.basic_information.year)).toEqual(expect.arrayContaining([1966, 1973, 1977]))
			// Should not include 1959 (not in 1960s/1970s) or any CD formats
			expect(result.releases.every((r) => r.basic_information.formats.some((f) => f.name === 'Vinyl'))).toBe(true)
			expect(result.pagination.items).toBe(3)
		})

		it('should handle complex style and decade queries like "post-bop 1960s 1970s vinyl"', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 4, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'The Sidewinder',
							year: 1963,
							artists: [{ name: 'Lee Morgan', id: 1 }],
							genres: ['Jazz'],
							styles: ['Hard Bop', 'Post-Bop'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Blue Note', catno: 'BLP 4157' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Speak No Evil',
							year: 1971,
							artists: [{ name: 'Wayne Shorter', id: 2 }],
							genres: ['Jazz'],
							styles: ['Post-Bop', 'Modal'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Blue Note', catno: 'BST 84194' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 3,
						instance_id: 3,
						date_added: '2023-01-03T00:00:00-08:00',
						rating: 3,
						basic_information: {
							id: 3,
							title: 'Bitches Brew',
							year: 1969,
							artists: [{ name: 'Miles Davis', id: 3 }],
							genres: ['Jazz'],
							styles: ['Jazz-Rock', 'Fusion'],
							formats: [{ name: 'CD', qty: '2' }],
							labels: [{ name: 'Columbia', catno: 'CS 9995' }],
							resource_url: 'https://api.discogs.com/releases/3',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 4,
						instance_id: 4,
						date_added: '2023-01-04T00:00:00-08:00',
						rating: 2,
						basic_information: {
							id: 4,
							title: 'A Love Supreme',
							year: 1965,
							artists: [{ name: 'John Coltrane', id: 4 }],
							genres: ['Jazz'],
							styles: ['Post-Bop', 'Spiritual Jazz'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Impulse!', catno: 'A-77' }],
							resource_url: 'https://api.discogs.com/releases/4',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "post-bop 1960s 1970s vinyl" - should match vinyl post-bop releases from either decade
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'post-bop 1960s 1970s vinyl', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			// Should match: The Sidewinder (1963, 1960s), Speak No Evil (1971, 1970s), A Love Supreme (1965, 1960s)
			// Should NOT match: Bitches Brew (no post-bop style, CD format)
			expect(result.releases).toHaveLength(3)
			expect(result.releases.map((r) => r.basic_information.title)).toEqual(
				expect.arrayContaining(['The Sidewinder', 'Speak No Evil', 'A Love Supreme']),
			)
			// All should be vinyl and have post-bop style
			expect(result.releases.every((r) => r.basic_information.formats.some((f) => f.name === 'Vinyl'))).toBe(true)
			expect(result.releases.every((r) => r.basic_information.styles?.some((s) => s.includes('Post-Bop')))).toBe(true)
			// All should be from 1960s OR 1970s
			expect(result.releases.every((r) => r.basic_information.year >= 1960 && r.basic_information.year < 1980)).toBe(true)
			expect(result.pagination.items).toBe(3)
		})

		it('should find release by specific ID 654321', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 3, urls: {} },
				releases: [
					{
						id: 123456,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 123456,
							title: 'Abbey Road',
							year: 1969,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Apple Records', catno: 'PCS 7088' }],
							resource_url: 'https://api.discogs.com/releases/123456',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 654321,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 654321,
							title: "Sgt. Pepper's Lonely Hearts Club Band",
							year: 1967,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Psychedelic Rock'],
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Parlophone', catno: 'CDP 7 46442 2' }],
							resource_url: 'https://api.discogs.com/releases/654321',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 789012,
						instance_id: 3,
						date_added: '2023-01-03T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 789012,
							title: 'Revolver',
							year: 1966,
							artists: [{ name: 'The Beatles', id: 1 }],
							genres: ['Rock'],
							styles: ['Pop Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Parlophone', catno: 'PCS 7009' }],
							resource_url: 'https://api.discogs.com/releases/789012',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for the specific release ID
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: '654321', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].id).toBe(654321)
			expect(result.releases[0].basic_information.title).toBe("Sgt. Pepper's Lonely Hearts Club Band")
			expect(result.releases[0].basic_information.year).toBe(1967)
			expect(result.pagination.items).toBe(1)
		})

		it('should handle temporal queries like "rock vinyl recent"', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 3, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-12-01T00:00:00-08:00', // Most recent
						rating: 4,
						basic_information: {
							id: 1,
							title: 'Recent Rock Album',
							year: 2023,
							artists: [{ name: 'New Rock Band', id: 1 }],
							genres: ['Rock'],
							styles: ['Alternative Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Modern Records', catno: 'MR001' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-06-01T00:00:00-08:00', // Middle
						rating: 5,
						basic_information: {
							id: 2,
							title: 'Classic Rock Album',
							year: 1975,
							artists: [{ name: 'Classic Rock Band', id: 2 }],
							genres: ['Rock'],
							styles: ['Classic Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Classic Records', catno: 'CR001' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 3,
						instance_id: 3,
						date_added: '2023-01-01T00:00:00-08:00', // Oldest
						rating: 3,
						basic_information: {
							id: 3,
							title: 'Old Rock Album',
							year: 1968,
							artists: [{ name: 'Vintage Rock Band', id: 3 }],
							genres: ['Rock'],
							styles: ['Psychedelic Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Vintage Records', catno: 'VR001' }],
							resource_url: 'https://api.discogs.com/releases/3',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "rock vinyl recent" - should match all rock vinyl releases but sorted by most recent first
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'rock vinyl recent', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			expect(result.releases).toHaveLength(3)
			// Should be sorted by date added (most recent first) due to "recent" keyword
			expect(result.releases[0].basic_information.title).toBe('Recent Rock Album') // Most recent (2023-12-01)
			expect(result.releases[1].basic_information.title).toBe('Classic Rock Album') // Middle (2023-06-01)
			expect(result.releases[2].basic_information.title).toBe('Old Rock Album') // Oldest (2023-01-01)
			// All should be vinyl and rock
			expect(result.releases.every((r) => r.basic_information.formats.some((f) => f.name === 'Vinyl'))).toBe(true)
			expect(result.releases.every((r) => r.basic_information.genres.includes('Rock'))).toBe(true)
			expect(result.pagination.items).toBe(3)
		})

		it('should use OR logic for multi-word genre searches like "ambient drone progressive"', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 5, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 1,
							title: 'Pure Ambient',
							year: 2020,
							artists: [{ name: 'Ambient Artist', id: 1 }],
							genres: ['Electronic'],
							styles: ['Ambient'], // Has "ambient" only
							formats: [{ name: 'Digital', qty: '1' }],
							labels: [{ name: 'Ambient Records', catno: 'AMB001' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 2,
							title: 'Drone Meditation',
							year: 2019,
							artists: [{ name: 'Drone Collective', id: 2 }],
							genres: ['Electronic'],
							styles: ['Drone'], // Has "drone" only
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Drone Records', catno: 'DR001' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 3,
						instance_id: 3,
						date_added: '2023-01-03T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 3,
							title: 'Progressive Journey',
							year: 2021,
							artists: [{ name: 'Prog Band', id: 3 }],
							genres: ['Rock'],
							styles: ['Progressive Rock'], // Has "progressive" only
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Prog Records', catno: 'PR001' }],
							resource_url: 'https://api.discogs.com/releases/3',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 4,
						instance_id: 4,
						date_added: '2023-01-04T00:00:00-08:00',
						rating: 3,
						basic_information: {
							id: 4,
							title: 'Jazz Fusion',
							year: 1975,
							artists: [{ name: 'Jazz Artist', id: 4 }],
							genres: ['Jazz'],
							styles: ['Fusion'], // Has none of the search terms
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Jazz Records', catno: 'JZ001' }],
							resource_url: 'https://api.discogs.com/releases/4',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 5,
						instance_id: 5,
						date_added: '2023-01-05T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 5,
							title: 'Ambient Drone Soundscape',
							year: 2022,
							artists: [{ name: 'Experimental Artist', id: 5 }],
							genres: ['Electronic'],
							styles: ['Ambient', 'Drone'], // Has both "ambient" and "drone"
							formats: [{ name: 'Digital', qty: '1' }],
							labels: [{ name: 'Experimental Records', catno: 'EXP001' }],
							resource_url: 'https://api.discogs.com/releases/5',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "ambient drone progressive" - should use OR logic and match releases with ANY of these terms
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'ambient drone progressive', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			// Should match: Pure Ambient, Drone Meditation, Progressive Journey, Ambient Drone Soundscape
			// Should NOT match: Jazz Fusion (has no matching terms)
			expect(result.releases).toHaveLength(4)
			expect(result.releases.map((r) => r.basic_information.title)).toEqual(
				expect.arrayContaining(['Pure Ambient', 'Drone Meditation', 'Progressive Journey', 'Ambient Drone Soundscape']),
			)
			expect(result.releases.map((r) => r.basic_information.title)).not.toContain('Jazz Fusion')
			expect(result.pagination.items).toBe(4)
		})

		it('should not trigger mood detection for specific album searches like "Dark Side of the Moon"', async () => {
			const mockResponse = {
				pagination: { pages: 1, page: 1, per_page: 100, items: 2, urls: {} },
				releases: [
					{
						id: 1,
						instance_id: 1,
						date_added: '2023-01-01T00:00:00-08:00',
						rating: 5,
						basic_information: {
							id: 1,
							title: 'The Dark Side Of The Moon',
							year: 1973,
							artists: [{ name: 'Pink Floyd', id: 1 }],
							genres: ['Rock'],
							styles: ['Psychedelic Rock', 'Prog Rock'],
							formats: [{ name: 'Vinyl', qty: '1' }],
							labels: [{ name: 'Harvest', catno: 'SHVL 804' }],
							resource_url: 'https://api.discogs.com/releases/1',
							thumb: '',
							cover_image: '',
						},
					},
					{
						id: 2,
						instance_id: 2,
						date_added: '2023-01-02T00:00:00-08:00',
						rating: 4,
						basic_information: {
							id: 2,
							title: 'Dark Side Rising',
							year: 2020,
							artists: [{ name: 'Metal Band', id: 2 }],
							genres: ['Rock'],
							styles: ['Heavy Metal', 'Dark Metal'], // Has "dark" in style but shouldn't be prioritized by mood
							formats: [{ name: 'CD', qty: '1' }],
							labels: [{ name: 'Metal Records', catno: 'MR001' }],
							resource_url: 'https://api.discogs.com/releases/2',
							thumb: '',
							cover_image: '',
						},
					},
				],
			}

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: () => Promise.resolve(mockResponse),
			})

			// Search for "Dark Side of the Moon" - should find the Pink Floyd album specifically, not trigger mood detection
			const result = await discogsClient.searchCollection(
				mockAuth.username,
				mockAuth.accessToken,
				mockAuth.accessTokenSecret,
				{ query: 'Dark Side of the Moon', per_page: 50 },
				mockAuth.consumerKey,
				mockAuth.consumerSecret,
			)

			// Only the Pink Floyd album should match — "Dark Side Rising" by Metal Band
			// doesn't contain all query terms ("moon") and shouldn't be returned
			expect(result.releases).toHaveLength(1)
			expect(result.releases[0].basic_information.title).toBe('The Dark Side Of The Moon')
			expect(result.releases[0].basic_information.artists[0].name).toBe('Pink Floyd')

			expect(result.pagination.items).toBe(1)
		})
	})
})

describe('Discogs Client rate limiter lane', () => {
	const auth = {
		username: 'testuser',
		accessToken: 'test-token',
		accessTokenSecret: 'test-secret',
		consumerKey: 'test-key',
		consumerSecret: 'test-secret-key',
	}

	function stubReturningEmptyCollection() {
		return {
			fetch: vi.fn().mockResolvedValue(
				new Response(
					JSON.stringify({
						status: 200,
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ pagination: { pages: 1, page: 1, per_page: 50, items: 0, urls: {} }, releases: [] }),
					}),
					{ status: 200, headers: { 'Content-Type': 'application/json' } },
				),
			),
		}
	}

	async function sentPayload(stub: { fetch: ReturnType<typeof vi.fn> }) {
		const request = stub.fetch.mock.calls[0][0] as Request
		return JSON.parse(await request.text())
	}

	it('labels every request from a background client as background', async () => {
		// The scheduled sync builds its own client, so the lane belongs to the
		// client rather than to each call site.
		const stub = stubReturningEmptyCollection()
		const client = new DiscogsClient()
		client.setRateLimiter(stub, 'background')

		await client.searchCollection(auth.username, auth.accessToken, auth.accessTokenSecret, { page: 1, per_page: 50 }, auth.consumerKey, auth.consumerSecret)

		expect((await sentPayload(stub)).priority).toBe('background')
	})

	it('leaves the lane unset for a client that does not name one', async () => {
		const stub = stubReturningEmptyCollection()
		const client = new DiscogsClient()
		client.setRateLimiter(stub)

		await client.searchCollection(auth.username, auth.accessToken, auth.accessTokenSecret, { page: 1, per_page: 50 }, auth.consumerKey, auth.consumerSecret)

		expect((await sentPayload(stub)).priority).toBeUndefined()
	})
})

describe('Discogs Client getMarketplaceStats', () => {
	const auth = { accessToken: 'tok', accessTokenSecret: 'sec', consumerKey: 'ck', consumerSecret: 'cs' }

	beforeEach(() => {
		vi.resetAllMocks()
	})

	it('reads copies for sale and lowest price from the release stats endpoint', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: true,
			status: 200,
			json: () => Promise.resolve({ lowest_price: { currency: 'EUR', value: 42.5 }, num_for_sale: 3, blocked_from_sale: false }),
		})

		const stats = await discogsClient.getMarketplaceStats(249504, auth.accessToken, auth.accessTokenSecret, auth.consumerKey, auth.consumerSecret)

		expect(stats).toEqual({ lowest_price: { currency: 'EUR', value: 42.5 }, num_for_sale: 3, blocked_from_sale: false })
		const [calledUrl, init] = mockFetch.mock.calls[0]
		expect(calledUrl).toBe('https://api.discogs.com/marketplace/stats/249504')
		expect(init.method).toBe('GET')
		expect(init.headers.Authorization).toMatch(/^OAuth /)
	})

	it('asks Discogs for the requested currency', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: true,
			status: 200,
			json: () => Promise.resolve({ lowest_price: null, num_for_sale: null, blocked_from_sale: false }),
		})

		await discogsClient.getMarketplaceStats(249504, auth.accessToken, auth.accessTokenSecret, auth.consumerKey, auth.consumerSecret, 'GBP')

		expect(mockFetch.mock.calls[0][0]).toBe('https://api.discogs.com/marketplace/stats/249504?curr_abbr=GBP')
	})

	it('names the release in the error when Discogs refuses', async () => {
		mockFetch.mockResolvedValueOnce({ ok: false, status: 404, text: () => Promise.resolve('Release not found.') })

		await expect(
			discogsClient.getMarketplaceStats(999, auth.accessToken, auth.accessTokenSecret, auth.consumerKey, auth.consumerSecret),
		).rejects.toThrow('Failed to fetch marketplace stats for release 999: HTTP 404: Release not found.')
	})
})

describe('searchDatabase structured filters', () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})
	const emptyResponse = { pagination: { pages: 1, page: 1, per_page: 10, items: 0, urls: {} }, results: [] }

	it('passes structured filters as query parameters', async () => {
		mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(emptyResponse) })

		await discogsClient.searchDatabase(
			undefined,
			'access-token',
			'access-secret',
			{ type: 'master', page: 2, per_page: 10, artist: 'Miles Davis', year: '1959', genre: 'Jazz', catno: 'CL 1355' },
			'consumer-key',
			'consumer-secret',
		)

		const calledUrl = new URL(mockFetch.mock.calls[0][0])
		expect(calledUrl.pathname).toBe('/database/search')
		expect(calledUrl.searchParams.get('q')).toBeNull()
		expect(calledUrl.searchParams.get('type')).toBe('master')
		expect(calledUrl.searchParams.get('page')).toBe('2')
		expect(calledUrl.searchParams.get('per_page')).toBe('10')
		expect(calledUrl.searchParams.get('artist')).toBe('Miles Davis')
		expect(calledUrl.searchParams.get('year')).toBe('1959')
		expect(calledUrl.searchParams.get('genre')).toBe('Jazz')
		expect(calledUrl.searchParams.get('catno')).toBe('CL 1355')
	})

	it('keeps the free-text query and trims whitespace-only values', async () => {
		mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(emptyResponse) })

		await discogsClient.searchDatabase('  Kind of Blue  ', 'access-token', 'access-secret', { artist: '   ' }, 'consumer-key', 'consumer-secret')

		const calledUrl = new URL(mockFetch.mock.calls[0][0])
		expect(calledUrl.searchParams.get('q')).toBe('Kind of Blue')
		expect(calledUrl.searchParams.get('artist')).toBeNull()
	})

	it.each(['artist', 'credit', 'label'] as const)('sends the %s filter without its Discogs number', async (filter) => {
		mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(emptyResponse) })

		await discogsClient.searchDatabase(undefined, 'access-token', 'access-secret', { [filter]: 'Nirvana (2)' }, 'consumer-key', 'consumer-secret')

		const calledUrl = new URL(mockFetch.mock.calls[0][0])
		expect(calledUrl.searchParams.get(filter)).toBe('Nirvana')
	})

	it('leaves numbers in titles and non-numeric suffixes in names unchanged', async () => {
		mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(emptyResponse) })

		await discogsClient.searchDatabase(
			undefined,
			'access-token',
			'access-secret',
			{ artist: 'Nirvana (UK)', release_title: 'Live (2)', track: 'Untitled (3)' },
			'consumer-key',
			'consumer-secret',
		)

		const calledUrl = new URL(mockFetch.mock.calls[0][0])
		expect(calledUrl.searchParams.get('artist')).toBe('Nirvana (UK)')
		expect(calledUrl.searchParams.get('release_title')).toBe('Live (2)')
		expect(calledUrl.searchParams.get('track')).toBe('Untitled (3)')
	})

	it('keeps a name that is only a number in parentheses', async () => {
		mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(emptyResponse) })

		await discogsClient.searchDatabase(undefined, 'access-token', 'access-secret', { artist: '(2)' }, 'consumer-key', 'consumer-secret')

		const calledUrl = new URL(mockFetch.mock.calls[0][0])
		expect(calledUrl.searchParams.get('artist')).toBe('(2)')
	})
})

describe('getCollectionStats label grouping', () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})
	it('counts disambiguated label variants separately', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: true,
			status: 200,
			json: () =>
				Promise.resolve({
					pagination: { pages: 1, page: 1, per_page: 50, items: 2, urls: {} },
					releases: [
						{
							id: 1,
							instance_id: 1,
							date_added: '2023-01-01T00:00:00-08:00',
							rating: 5,
							basic_information: {
								id: 1,
								title: 'Kind of Blue',
								year: 1959,
								artists: [{ name: 'Miles Davis', id: 2 }],
								genres: ['Jazz'],
								styles: ['Modal'],
								formats: [{ name: 'Vinyl', qty: '1' }],
								labels: [{ name: 'Atlantic (2)', catno: 'CL 1355' }],
								resource_url: 'https://api.discogs.com/releases/1',
								thumb: '',
								cover_image: '',
							},
						},
						{
							id: 2,
							instance_id: 2,
							date_added: '2023-01-02T00:00:00-08:00',
							rating: 4,
							basic_information: {
								id: 2,
								title: 'A Love Supreme',
								year: 1965,
								artists: [{ name: 'John Coltrane', id: 3 }],
								genres: ['Jazz'],
								styles: ['Modal'],
								formats: [{ name: 'Vinyl', qty: '1' }],
								labels: [{ name: 'Atlantic', catno: 'CS 8309' }],
								resource_url: 'https://api.discogs.com/releases/2',
								thumb: '',
								cover_image: '',
							},
						},
					],
				}),
		})

		const stats = await discogsClient.getCollectionStats('testuser', 'access-token', 'access-secret', 'consumer-key', 'consumer-secret')

		expect(stats.labelBreakdown).toEqual({ Atlantic: 1, 'Atlantic (2)': 1 })
	})

	it('counts a label listed twice on one release only once', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: true,
			status: 200,
			json: () =>
				Promise.resolve({
					pagination: { pages: 1, page: 1, per_page: 50, items: 1, urls: {} },
					releases: [
						{
							id: 1,
							instance_id: 1,
							date_added: '2023-01-01T00:00:00-08:00',
							rating: 5,
							basic_information: {
								id: 1,
								title: 'Kind of Blue',
								year: 1959,
								artists: [{ name: 'Miles Davis', id: 2 }],
								genres: ['Jazz'],
								styles: ['Modal'],
								formats: [{ name: 'Vinyl', qty: '1' }],
								labels: [
									{ name: 'Atlantic', catno: 'A1' },
									{ name: 'Atlantic', catno: 'A1' },
									{ name: 'Atlantic (2)', catno: 'B2' },
								],
								resource_url: 'https://api.discogs.com/releases/1',
								thumb: '',
								cover_image: '',
							},
						},
					],
				}),
		})

		const stats = await discogsClient.getCollectionStats('testuser', 'access-token', 'access-secret', 'consumer-key', 'consumer-secret')

		expect(stats.labelBreakdown).toEqual({ Atlantic: 1, 'Atlantic (2)': 1 })
	})
})
