// ABOUTME: Tests artistCreditsMatch, the id-aware artist credit comparison used by get_recommendations.
// ABOUTME: Verifies disambiguated artists like "Nirvana" and "Nirvana (2)" never collapse into one credit.
import { describe, expect, it } from 'vitest'
import { artistCreditsMatch } from '../../../src/mcp/tools/authenticated'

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
