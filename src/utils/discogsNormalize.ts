// ABOUTME: Strips trailing numeric Discogs disambiguators (e.g. " (2)") from artist and label names.
// ABOUTME: Used for display and Discogs search filters; collection matching, grouping, and counting keep full names.
export function stripDiscogsDisambiguator(name: string): string {
	return name.replace(/\s*\(\d+\)\s*$/, '').trim()
}
