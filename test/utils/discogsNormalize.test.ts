// ABOUTME: Tests for stripDiscogsDisambiguator and normalizeDiscogsSearchFilter.
// ABOUTME: Covers removal of trailing numeric disambiguators and search-filter normalization.
import { describe, expect, it } from 'vitest'
import { normalizeDiscogsSearchFilter, stripDiscogsDisambiguator } from '../../src/utils/discogsNormalize'

describe('stripDiscogsDisambiguator', () => {
	it('removes a trailing numeric disambiguator', () => {
		expect(stripDiscogsDisambiguator('Miles Davis (2)')).toBe('Miles Davis')
		expect(stripDiscogsDisambiguator('Blue Note (10)')).toBe('Blue Note')
	})

	it('leaves names without a disambiguator unchanged', () => {
		expect(stripDiscogsDisambiguator('Miles Davis')).toBe('Miles Davis')
	})

	it('does not strip non-numeric parentheses', () => {
		expect(stripDiscogsDisambiguator('The Band (Live)')).toBe('The Band (Live)')
	})

	it('trims surrounding whitespace', () => {
		expect(stripDiscogsDisambiguator('  Miles Davis (2)  ')).toBe('Miles Davis')
	})
})

describe('normalizeDiscogsSearchFilter', () => {
	it('strips the disambiguator for name filters', () => {
		expect(normalizeDiscogsSearchFilter('artist', 'Paul Chambers (3)')).toBe('Paul Chambers')
		expect(normalizeDiscogsSearchFilter('credit', 'Genesis (3)')).toBe('Genesis')
		expect(normalizeDiscogsSearchFilter('label', 'Blue Note (1)')).toBe('Blue Note')
	})

	it('falls back to the trimmed value when stripping leaves nothing', () => {
		expect(normalizeDiscogsSearchFilter('artist', '(2)')).toBe('(2)')
		expect(normalizeDiscogsSearchFilter('label', '  (4)  ')).toBe('(4)')
	})

	it('trims whitespace', () => {
		expect(normalizeDiscogsSearchFilter('artist', '  Miles Davis (2)  ')).toBe('Miles Davis')
	})

	it('returns empty string for empty or whitespace-only values', () => {
		expect(normalizeDiscogsSearchFilter('artist', '')).toBe('')
		expect(normalizeDiscogsSearchFilter('artist', '   ')).toBe('')
	})

	it('leaves non-name filters untouched', () => {
		expect(normalizeDiscogsSearchFilter('release_title', 'Live (2)')).toBe('Live (2)')
		expect(normalizeDiscogsSearchFilter('catno', 'BN 1234')).toBe('BN 1234')
		expect(normalizeDiscogsSearchFilter('title', 'Nirvana (2)')).toBe('Nirvana (2)')
	})
})
