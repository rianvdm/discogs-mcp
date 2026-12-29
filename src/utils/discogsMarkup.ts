// ABOUTME: Resolves Discogs wiki markup in release notes to plain text plus entity references.
// ABOUTME: Preserves numeric catalog, barcode, and matrix codes; only markup tags are resolved.
export interface DiscogsMarkupRef {
	type: 'a' | 'l' | 'm' | 'r'
	name: string
	id: string
}

export interface ResolvedMarkup {
	text: string
	refs: DiscogsMarkupRef[]
}

export function resolveDiscogsMarkup(raw: string): ResolvedMarkup {
	if (!raw) {
		return { text: '', refs: [] }
	}

	const refs: DiscogsMarkupRef[] = []
	let text = raw

	text = text.replace(/\[(a|l|m|r)=([^\]]*)\]/g, (_match, type: string, value: string) => {
		if (value) {
			refs.push({ type: type as DiscogsMarkupRef['type'], name: value, id: value })
			return value
		}
		return ''
	})

	text = text.replace(/\[(a|l|m|r)(\d+)\]/g, (_match, type: string, digits: string) => {
		refs.push({ type: type as DiscogsMarkupRef['type'], name: '', id: digits })
		return `[${digits}]`
	})

	text = text.replace(/\[url=[^\]]*\]([^[\]]*?)\[\/url\]/gi, (_match, label: string) => label)
	text = text.replace(/\[(?:url=[^\]]*|\/url)\]/gi, '')
	text = text.replace(/\[(?:quote=[^\]]*|quote|\/quote)\]/gi, '')

	text = text.replace(/\[(?:b|i|u|\/b|\/i|\/u)\]/gi, '')

	text = text.replace(/\bDO NOT USE\b/gi, '')

	text = text.replace(/([^a-zA-Z0-9])\1{3,}/g, '$1$1')

	text = text
		.split('\n')
		.map((line) => line.replace(/[ \t]+/g, ' ').trim())
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim()

	const seen = new Set<string>()
	const dedupedRefs = refs.filter((ref) => {
		const key = `${ref.type}:${ref.id}:${ref.name}`
		if (seen.has(key)) return false
		seen.add(key)
		return true
	})

	return { text, refs: dedupedRefs }
}
