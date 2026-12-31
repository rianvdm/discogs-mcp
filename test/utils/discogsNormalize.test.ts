// ABOUTME: Tests for stripDiscogsDisambiguator, the display-only Discogs name helper.
// ABOUTME: Covers removal of trailing numeric disambiguators like " (2)".
import { describe, expect, it } from 'vitest'
import { stripDiscogsDisambiguator } from '../../src/utils/discogsNormalize'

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
