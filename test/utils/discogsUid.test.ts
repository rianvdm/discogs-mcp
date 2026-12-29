// ABOUTME: Tests for canonical Discogs entity UIDs ("type:id").
// ABOUTME: Covers building, parsing, and validation of artist, label, master, and release UIDs.
import { describe, expect, it } from 'vitest'
import { isValidEntityUid, makeEntityUid, parseEntityUid } from '../../src/utils/discogsUid'

describe('makeEntityUid', () => {
	it('builds UIDs for each entity type', () => {
		expect(makeEntityUid('artist', 12345)).toBe('artist:12345')
		expect(makeEntityUid('label', 678)).toBe('label:678')
		expect(makeEntityUid('master', 42)).toBe('master:42')
		expect(makeEntityUid('release', 999)).toBe('release:999')
	})

	it('accepts numeric string ids', () => {
		expect(makeEntityUid('artist', '12345')).toBe('artist:12345')
	})

	it('rejects invalid entity types', () => {
		expect(() => makeEntityUid('track' as never, 1)).toThrow()
		expect(() => makeEntityUid('' as never, 1)).toThrow()
	})

	it('rejects non-positive or non-integer ids', () => {
		expect(() => makeEntityUid('artist', 0)).toThrow()
		expect(() => makeEntityUid('artist', -1)).toThrow()
		expect(() => makeEntityUid('artist', 1.5)).toThrow()
		expect(() => makeEntityUid('artist', 'abc')).toThrow()
		expect(() => makeEntityUid('artist', '')).toThrow()
	})
})

describe('parseEntityUid', () => {
	it('parses a valid UID into type and numeric id', () => {
		expect(parseEntityUid('artist:12345')).toEqual({ entityType: 'artist', discogsId: 12345 })
		expect(parseEntityUid('release:999')).toEqual({ entityType: 'release', discogsId: 999 })
	})

	it('round-trips with makeEntityUid', () => {
		expect(parseEntityUid(makeEntityUid('master', 42))).toEqual({ entityType: 'master', discogsId: 42 })
	})

	it('rejects malformed UIDs', () => {
		expect(() => parseEntityUid('artist')).toThrow()
		expect(() => parseEntityUid('artist:')).toThrow()
		expect(() => parseEntityUid(':123')).toThrow()
		expect(() => parseEntityUid('artist:abc')).toThrow()
		expect(() => parseEntityUid('artist:0')).toThrow()
		expect(() => parseEntityUid('artist:-1')).toThrow()
		expect(() => parseEntityUid('track:1')).toThrow()
		expect(() => parseEntityUid('artist:1:2')).toThrow()
	})
})

describe('isValidEntityUid', () => {
	it('returns true for valid UIDs and false otherwise', () => {
		expect(isValidEntityUid('label:678')).toBe(true)
		expect(isValidEntityUid('label:0')).toBe(false)
		expect(isValidEntityUid('not-a-uid')).toBe(false)
		expect(isValidEntityUid('')).toBe(false)
	})
})
