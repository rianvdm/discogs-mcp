// ABOUTME: Tests artistCreditsMatch, the id-aware artist credit comparison used by get_recommendations.
// ABOUTME: Verifies disambiguated artists like "Nirvana" and "Nirvana (2)" never collapse into one credit.
import { describe, expect, it } from 'vitest'
import { artistCreditsMatch, buildArtistCreditMatcher } from '../../../src/mcp/tools/authenticated'

describe('artistCreditsMatch', () => {
	it('matches the same id even when names differ', () => {
		expect(artistCreditsMatch({ id: 1, name: 'Nirvana' }, { id: 1, name: 'Nirvana (2)' })).toBe(true)
	})

	it('does not match different ids even when names are identical', () => {
		expect(artistCreditsMatch({ id: 1, name: 'Nirvana' }, { id: 2, name: 'Nirvana' })).toBe(false)
	})

	it('falls back to full case-insensitive name comparison when either credit lacks an id', () => {
		expect(artistCreditsMatch({ name: 'Miles Davis' }, { id: 123, name: 'miles davis' })).toBe(true)
		expect(artistCreditsMatch({ id: 123, name: 'MILES DAVIS' }, { name: 'Miles Davis' })).toBe(true)
		expect(artistCreditsMatch({ name: 'Miles Davis' }, { name: 'Miles Davis (2)' })).toBe(false)
	})

	it('does not match "Nirvana" and "Nirvana (2)" when either credit lacks an id', () => {
		expect(artistCreditsMatch({ name: 'Nirvana' }, { name: 'Nirvana (2)' })).toBe(false)
		expect(artistCreditsMatch({ id: 1, name: 'Nirvana' }, { name: 'Nirvana (2)' })).toBe(false)
		expect(artistCreditsMatch({ name: 'Nirvana' }, { id: 2, name: 'Nirvana (2)' })).toBe(false)
	})
})

describe('buildArtistCreditMatcher', () => {
	it('matches the same id even with different disambiguators', () => {
		const matches = buildArtistCreditMatcher([{ id: 1, name: 'Nirvana' }])
		expect(matches({ id: 1, name: 'Nirvana (2)' })).toBe(true)
	})

	it('does not match different ids even when names are identical', () => {
		const matches = buildArtistCreditMatcher([{ id: 1, name: 'Nirvana' }])
		expect(matches({ id: 2, name: 'Nirvana' })).toBe(false)
	})

	it('matches an id-less candidate against an id-bearing ref by exact full name', () => {
		const matches = buildArtistCreditMatcher([{ id: 123, name: 'Miles Davis' }])
		expect(matches({ name: 'miles davis' })).toBe(true)
		expect(matches({ name: 'Miles Davis (2)' })).toBe(false)
	})

	it('matches an id-bearing candidate against an id-less ref by exact full name', () => {
		const matches = buildArtistCreditMatcher([{ name: 'Miles Davis' }])
		expect(matches({ id: 123, name: 'MILES DAVIS' })).toBe(true)
		expect(matches({ id: 123, name: 'Miles Davis (2)' })).toBe(false)
	})

	it('fails disambiguator mismatches when ids are not both present', () => {
		expect(buildArtistCreditMatcher([{ name: 'Nirvana (2)' }])({ name: 'Nirvana' })).toBe(false)
		expect(buildArtistCreditMatcher([{ id: 1, name: 'Nirvana (2)' }])({ name: 'Nirvana' })).toBe(false)
		expect(buildArtistCreditMatcher([{ name: 'Nirvana' }])({ id: 1, name: 'Nirvana (2)' })).toBe(false)
	})

	it('has exact parity with artistCreditsMatch across id/name combinations', () => {
		const credits = [
			{ id: 1, name: 'Nirvana' },
			{ id: 2, name: 'Nirvana' },
			{ name: 'Nirvana (2)' },
			{ id: 3, name: 'Miles Davis' },
			{ name: 'miles davis' },
		]
		const candidates = [
			{ id: 1, name: 'Nirvana (2)' },
			{ id: 2, name: 'Nirvana' },
			{ id: 9, name: 'Nirvana' },
			{ name: 'Nirvana' },
			{ name: 'NIRVANA (2)' },
			{ id: 3, name: 'MILES DAVIS' },
			{ name: 'Miles Davis (2)' },
		]
		for (const candidate of candidates) {
			const matches = buildArtistCreditMatcher(credits)
			for (const ref of credits) {
				expect(matches(candidate)).toBe(credits.some((r) => artistCreditsMatch(candidate, r)))
				expect(artistCreditsMatch(candidate, ref)).toBe(
					candidate.id !== undefined && ref.id !== undefined
						? candidate.id === ref.id
						: candidate.name.toLowerCase() === ref.name.toLowerCase(),
				)
			}
		}
	})
})
