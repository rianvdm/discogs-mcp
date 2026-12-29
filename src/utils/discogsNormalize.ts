// ABOUTME: Name normalization helpers for Discogs artist and label names.
// ABOUTME: Strips trailing numeric disambiguators like " (2)" so variants group together.
export function stripDiscogsDisambiguator(name: string): string {
	return name.replace(/\s*\(\d+\)\s*$/, '').trim()
}

export function normalizeDiscogsName(name: string): string {
	const folded = name
		.normalize('NFD')
		.replace(/[\s\S]/g, (ch) => {
			const code = ch.codePointAt(0) ?? 0
			return code >= 0x300 && code <= 0x36f ? '' : ch
		})
		.toLowerCase()
	return stripDiscogsDisambiguator(folded)
		.replace(/[^a-z0-9_\s-]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
}
