// ABOUTME: Tests for Discogs database search result formatting.
// ABOUTME: Covers headers, ownership markers, and pagination hints.
import { describe, expect, it } from 'vitest'
import { formatSearchDiscogsResults } from '../../src/utils/searchDiscogsFormatter'
import type { DiscogsSearchResponse } from '../../src/clients/discogs'

function fakeResult(id: number, title: string, type: 'master' | 'release' | 'artist' | 'label' = 'master'): DiscogsSearchResponse['results'][number] {
	return {
		id,
		type,
		title,
		year: 2000,
		format: ['Vinyl'],
		label: ['Some Label'],
		genre: ['Rock'],
		style: ['Alt Rock'],
		country: 'US',
		thumb: '',
		cover_image: '',
		resource_url: '',
		master_id: id,
	}
}

function fakeResponse(results: DiscogsSearchResponse['results'], pages = 1, page = 1, items?: number): DiscogsSearchResponse {
	return {
		pagination: {
			pages,
			page,
			per_page: 10,
			items: items ?? results.length,
			urls: {},
		},
		results,
	}
}

describe('formatSearchDiscogsResults pagination', () => {
	it('shows page information and a next-page hint when more pages exist', () => {
		const response = fakeResponse([fakeResult(1, 'Album')], 3, 1, 25)
		const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', 'master')
		expect(output).toContain('(page 1 of 3)')
		expect(output).toContain('Pass page: 2')
	})

	it('shows page info but no next-page hint on the last page', () => {
		const response = fakeResponse([fakeResult(1, 'Album')], 3, 3, 25)
		const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', 'master')
		expect(output).toContain('(page 3 of 3)')
		expect(output).not.toContain('Pass page:')
	})

	it('does not show page info for a single-page result', () => {
		const response = fakeResponse([fakeResult(1, 'Album')], 1, 1)
		const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', 'master')
		expect(output).not.toContain('(page ')
		expect(output).not.toContain('Pass page:')
	})

	it('advances the hint to the next page from the middle page', () => {
		const response = fakeResponse([fakeResult(1, 'Album')], 5, 2, 50)
		const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', 'master')
		expect(output).toContain('(page 2 of 5)')
		expect(output).toContain('Pass page: 3')
	})
})

describe('formatSearchDiscogsResults ownership note', () => {
	it('emits the ownership-not-checked note mentioning refresh_collection for master and release results', () => {
		for (const type of ['master', 'release'] as const) {
			const response = fakeResponse([fakeResult(1, 'Album', type)])
			const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', type, false)
			expect(output).toContain('Collection ownership was not checked')
			expect(output).toContain('refresh_collection')
		}
	})

	it('omits the note when results contain only artist and label items', () => {
		const response = fakeResponse([fakeResult(1, 'Nirvana', 'artist'), fakeResult(2, 'Atlantic', 'label')])
		const output = formatSearchDiscogsResults(response, new Set(), new Set(), 'nirvana', 'artist', false)
		expect(output).not.toContain('Collection ownership was not checked')
		expect(output).not.toContain('refresh_collection')
	})

	it('omits the note when ownershipChecked is true or omitted', () => {
		for (const type of ['master', 'release'] as const) {
			const response = fakeResponse([fakeResult(1, 'Album', type)])
			const explicit = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', type, true)
			const defaulted = formatSearchDiscogsResults(response, new Set(), new Set(), 'album', type)
			expect(explicit).not.toContain('Collection ownership was not checked')
			expect(defaulted).not.toContain('Collection ownership was not checked')
		}
	})
})
