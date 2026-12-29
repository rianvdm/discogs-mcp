// ABOUTME: Tests for Discogs name normalization helpers.
// ABOUTME: Covers disambiguator stripping and Unicode folding for artist and label names.
import { describe, expect, it } from 'vitest'
import { normalizeDiscogsName, stripDiscogsDisambiguator } from '../../src/utils/discogsNormalize'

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

describe('normalizeDiscogsName', () => {
	it('folds accented characters to ASCII', () => {
		expect(normalizeDiscogsName('Beyoncé')).toBe('beyonce')
		expect(normalizeDiscogsName('Café del Mar')).toBe('cafe del mar')
	})

	it('lowercases and strips disambiguators', () => {
		expect(normalizeDiscogsName('Miles Davis (2)')).toBe('miles davis')
		expect(normalizeDiscogsName('MILES DAVIS')).toBe('miles davis')
	})

	it('removes punctuation and collapses whitespace', () => {
		expect(normalizeDiscogsName("  The  Beatles'   Greatest! ")).toBe('the beatles greatest')
	})

	it('preserves hyphens and underscores', () => {
		expect(normalizeDiscogsName('The_Beatles - Remasters')).toBe('the_beatles - remasters')
	})

	it('produces the same key for disambiguated variants', () => {
		expect(normalizeDiscogsName('Blue Note (2)')).toBe(normalizeDiscogsName('Blue Note'))
	})
})
