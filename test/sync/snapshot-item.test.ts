// ABOUTME: Tests that snapshot reduction preserves artist and label entity IDs.
// ABOUTME: Covers toSnapshotItem keeping ids while still dropping image and API URLs.
import { describe, expect, it } from 'vitest'
import { toSnapshotItem } from '../../src/sync/types'
import type { DiscogsCollectionItem } from '../../src/clients/discogs'

function makeCollectionItem(): DiscogsCollectionItem {
	return {
		id: 500,
		instance_id: 1,
		date_added: '2023-01-01T00:00:00-08:00',
		rating: 5,
		basic_information: {
			id: 500,
			title: 'Kind of Blue',
			year: 1959,
			master_id: 9000,
			artists: [{ name: 'Miles Davis (2)', id: 123 }],
			genres: ['Jazz'],
			styles: ['Modal'],
			formats: [{ name: 'Vinyl', qty: '1', descriptions: ['LP', 'Album'] }],
			labels: [{ name: 'Columbia (2)', catno: 'CL 1355', id: 456 }],
			thumb: 'https://i.discogs.com/thumb.jpg',
			cover_image: 'https://i.discogs.com/cover.jpg',
			resource_url: 'https://api.discogs.com/releases/500',
		},
	} as DiscogsCollectionItem
}

describe('toSnapshotItem', () => {
	it('preserves artist and label ids', () => {
		const snapshot = toSnapshotItem(makeCollectionItem())

		expect(snapshot.basic_information.artists).toEqual([{ id: 123, name: 'Miles Davis (2)' }])
		expect(snapshot.basic_information.labels).toEqual([{ id: 456, name: 'Columbia (2)', catno: 'CL 1355' }])
	})

	it('omits ids when the API did not supply them', () => {
		const item = makeCollectionItem()
		delete item.basic_information.artists[0].id
		delete item.basic_information.labels[0].id

		const snapshot = toSnapshotItem(item)

		expect(snapshot.basic_information.artists).toEqual([{ name: 'Miles Davis (2)' }])
		expect(snapshot.basic_information.labels).toEqual([{ name: 'Columbia (2)', catno: 'CL 1355' }])
	})

	it('still drops image and API URLs', () => {
		const snapshot = toSnapshotItem(makeCollectionItem())

		expect(snapshot.basic_information).not.toHaveProperty('thumb')
		expect(snapshot.basic_information).not.toHaveProperty('cover_image')
		expect(snapshot.basic_information).not.toHaveProperty('resource_url')
	})
})
