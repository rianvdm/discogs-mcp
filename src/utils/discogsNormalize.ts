// ABOUTME: Strips trailing numeric Discogs disambiguators (e.g. " (2)") from artist and label names.
// ABOUTME: Used for display and Discogs search filters; collection matching, grouping, and counting keep full names.
export function stripDiscogsDisambiguator(name: string): string {
	return name.replace(/\s*\(\d+\)\s*$/, '').trim()
}

const DISCOGS_NAME_SEARCH_FILTERS: ReadonlySet<string> = new Set(['artist', 'credit', 'label'])

export function normalizeDiscogsSearchFilter(filter: string, rawValue: string): string {
	const trimmed = rawValue.trim()
	if (!trimmed) return ''
	if (DISCOGS_NAME_SEARCH_FILTERS.has(filter)) {
		return stripDiscogsDisambiguator(trimmed) || trimmed
	}
	return trimmed
}
