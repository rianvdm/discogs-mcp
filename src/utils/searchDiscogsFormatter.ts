import type { DiscogsSearchResponse } from '../clients/discogs.js'

type SearchResult = DiscogsSearchResponse['results'][number]

function isOwned(
	result: SearchResult,
	ownedMasterIds: Set<number>,
	ownedReleaseIds: Set<number>,
): boolean {
	if (result.type === 'master') {
		// For a master result, the match signal is "user owns any pressing of this canonical album".
		// A Discogs master search result exposes its own id as the master_id.
		const masterId = result.master_id ?? result.id
		return ownedMasterIds.has(masterId)
	}
	if (result.type === 'release') {
		// For a release result, match STRICTLY on the specific release_id. Two different pressings
		// of the same album share a master_id, so falling back to master matching would incorrectly
		// mark every pressing as owned when the user has just one of them.
		return ownedReleaseIds.has(result.id)
	}
	// Artist / label results have no ownership concept.
	return false
}

function formatLine(result: SearchResult, owned: boolean): string {
	const marker = owned ? ' ✓ in your collection' : ''
	if (result.type === 'artist' || result.type === 'label') {
		return `• [ID: ${result.id}] ${result.title}${marker}`
	}
	// release or master
	const year = result.year ? ` (${result.year})` : ''
	const typeMarker = ` [${result.type}]`
	const formats = result.format?.length ? result.format.join(', ') : 'Unknown'
	const genres = result.genre?.length ? result.genre.join(', ') : 'Unknown'
	const label = result.label?.length ? ` | Label: ${result.label.slice(0, 2).join(', ')}` : ''
	return `• [ID: ${result.id}] ${result.title}${year}${typeMarker}${marker}\n  Format: ${formats} | Genre: ${genres}${label}`
}

export function formatSearchDiscogsResults(
	response: DiscogsSearchResponse,
	ownedMasterIds: Set<number>,
	ownedReleaseIds: Set<number>,
	query: string,
	type: string,
	ownershipChecked = true,
): string {
	if (response.results.length === 0) {
		return `No results found for "${query}" (type: ${type}).\n\nTry a broader query, a different type ('release', 'master', 'artist', or 'label'), or use search_collection if you're looking in your own collection.`
	}

	const lines = response.results.map((r) => formatLine(r, isOwned(r, ownedMasterIds, ownedReleaseIds)))
	const pageInfo = response.pagination.pages > 1 ? ` (page ${response.pagination.page} of ${response.pagination.pages})` : ''
	const header = `Found ${response.pagination.items} results for "${query}" (showing ${response.results.length}, type: ${type})${pageInfo}:`
	const tip = `\n**Tip:** For [release] results, pass the ID directly to get_release for full details. For [master] results, run search_discogs again with \`type: release\` to find specific pressings first, then use get_release. Use add_to_collection to add a release to your collection.`
	const paginationHint =
		response.pagination.page < response.pagination.pages
			? `\n\n**Pagination:** Pass page: ${response.pagination.page + 1} to see more.`
			: ''
	const hasOwnableResult = response.results.some((r) => r.type === 'release' || r.type === 'master')
	const ownershipNote =
		!ownershipChecked && hasOwnableResult
			? `\n\n**Note:** Collection ownership was not checked because no cached collection snapshot is available. Run \`refresh_collection\` to cache your collection so owned items can be marked.`
			: ''
	return `${header}\n\n${lines.join('\n\n')}${tip}${paginationHint}${ownershipNote}`
}
