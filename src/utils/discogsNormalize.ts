// ABOUTME: Strips trailing numeric Discogs disambiguators (e.g. " (2)") from artist and label names.
// ABOUTME: Used for display only; matching, grouping, and counting keep the full Discogs names.
export function stripDiscogsDisambiguator(name: string): string {
	return name.replace(/\s*\(\d+\)\s*$/, '').trim()
}
