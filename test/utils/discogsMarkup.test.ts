// ABOUTME: Tests for Discogs wiki markup resolution in release notes.
// ABOUTME: Covers entity tags, URL/quote/formatting tags, catalog preservation, and ref collection.
import { describe, expect, it } from 'vitest'
import { resolveDiscogsMarkup } from '../../src/utils/discogsMarkup'

describe('resolveDiscogsMarkup', () => {
	it('resolves named artist and label tags and collects refs', () => {
		const result = resolveDiscogsMarkup('Recorded by [a=Miles Davis] on [l=Blue Note] label.')
		expect(result.text).toBe('Recorded by Miles Davis on Blue Note label.')
		expect(result.refs).toContainEqual({ type: 'a', name: 'Miles Davis', id: 'Miles Davis' })
		expect(result.refs).toContainEqual({ type: 'l', name: 'Blue Note', id: 'Blue Note' })
	})

	it('resolves numeric entity tags and keeps bracketed ids in text', () => {
		const result = resolveDiscogsMarkup('See [r12345] and [m678].')
		expect(result.text).toBe('See [12345] and [678].')
		expect(result.refs).toContainEqual({ type: 'r', name: '', id: '12345' })
		expect(result.refs).toContainEqual({ type: 'm', name: '', id: '678' })
	})

	it('preserves numeric catalog, barcode, and matrix codes', () => {
		const raw = 'Catalog: BN-12345. Barcode: 4029758001234. Matrix: A-12345 // B-9876.'
		expect(resolveDiscogsMarkup(raw).text).toBe(raw)
	})

	it('resolves url tags to their label and strips quote tags', () => {
		const result = resolveDiscogsMarkup('[url=https://example.com]Example site[/url] [quote]hello[/quote]')
		expect(result.text).toBe('Example site hello')
		expect(result.text).not.toContain('[url')
		expect(result.text).not.toContain('[quote]')
	})

	it('strips bold, italic, and underline tags', () => {
		expect(resolveDiscogsMarkup('[b]Bold[/b] [i]Italic[/i] [u]Under[/u]').text).toBe('Bold Italic Under')
	})

	it('resolves a bare [url] tag to its target with no stray tag left behind', () => {
		expect(resolveDiscogsMarkup('[url]http://example.com[/url]').text).toBe('http://example.com')
	})

	it('preserves ordinary sentences and collapses repeated punctuation', () => {
		expect(resolveDiscogsMarkup('Do not use harsh chemicals on this record.').text).toBe('Do not use harsh chemicals on this record.')
		expect(resolveDiscogsMarkup('this entry!!!!').text).toBe('this entry!!')
	})

	it('normalizes blank lines and returns empty input safely', () => {
		expect(resolveDiscogsMarkup('One\n\n\n\nTwo').text).toBe('One\n\nTwo')
		expect(resolveDiscogsMarkup('')).toEqual({ text: '', refs: [] })
	})

	it('deduplicates identical refs', () => {
		const result = resolveDiscogsMarkup('[a=Same Artist] and [a=Same Artist]')
		expect(result.refs).toHaveLength(1)
	})

	it('does not mistake catalog numbers for entity tags', () => {
		const result = resolveDiscogsMarkup('Cat#: 12345, released [r99999] in 1959.')
		expect(result.text).toBe('Cat#: 12345, released [99999] in 1959.')
		expect(result.refs).toHaveLength(1)
		expect(result.refs[0]).toEqual({ type: 'r', name: '', id: '99999' })
	})
})
