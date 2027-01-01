// ABOUTME: Tests search_discogs through an MCP client with a stubbed DiscogsClient.
// ABOUTME: Covers structured filters, pagination, empty-input guidance, and snapshot-only ownership marking.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '../../../src/mcp/server'
import { DiscogsClient, type DiscogsSearchResponse } from '../../../src/clients/discogs'

function makeKV(store: Map<string, string> = new Map()): KVNamespace {
	return {
		get: vi.fn(async (key: string) => store.get(key) ?? null),
		put: vi.fn(async (key: string, value: string) => {
			store.set(key, value)
		}),
		delete: vi.fn(async (key: string) => {
			store.delete(key)
		}),
		list: vi.fn(async () => ({ keys: [], list_complete: true, cursor: '' })),
	} as unknown as KVNamespace
}

function fakeResponse(): DiscogsSearchResponse {
	return {
		pagination: { pages: 3, page: 1, per_page: 10, items: 25, urls: {} },
		results: [
			{
				id: 9000,
				type: 'master',
				title: 'Kind of Blue',
				year: 1959,
				format: ['Vinyl'],
				label: ['Columbia'],
				genre: ['Jazz'],
				style: ['Modal'],
				country: 'US',
				thumb: '',
				cover_image: '',
				resource_url: 'https://api.discogs.com/masters/9000',
				master_id: 9000,
			},
		],
	}
}

async function callSearchDiscogs(store: Map<string, string>, args: Record<string, unknown>): Promise<string> {
	const env = { DISCOGS_CONSUMER_KEY: 'k', DISCOGS_CONSUMER_SECRET: 's', MCP_SESSIONS: makeKV(store) } as any
	const { server, setContext } = createMcpServer(env, 'https://discogs.example.net')
	setContext({
		session: { username: 'listener', numericId: '123', accessToken: 't', accessTokenSecret: 's' },
		sessionId: 'conn-1',
	})
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
	const client = new Client({ name: 'search-discogs-test', version: '0.0.0' })
	await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])
	const res = await client.callTool({ name: 'search_discogs', arguments: args })
	return (res.content as Array<{ type: string; text: string }>).map((c) => c.text).join('\n')
}

describe('search_discogs', () => {
	afterEach(() => {
		vi.restoreAllMocks()
	})

	it('passes structured filters and pagination to the client', async () => {
		const searchSpy = vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), { artist: 'Miles Davis', year: '1959', type: 'master', page: 2, per_page: 10 })

		expect(searchSpy).toHaveBeenCalledTimes(1)
		const call = searchSpy.mock.calls[0]
		expect(call[0]).toBeUndefined()
		expect(call[3]).toMatchObject({ type: 'master', page: 2, per_page: 10, artist: 'Miles Davis', year: '1959' })
		expect(text).toContain('artist="Miles Davis"')
		expect(text).toContain('(page 1 of 3)')
		const nextStepLine = text.split('\n').find((line) => line.includes('search_collection('))
		expect(nextStepLine).toContain('search_collection(query="Miles Davis")')
		expect(nextStepLine).not.toContain('artist=')
	})

	it('suggests search_collection by release_title for filter-only searches', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), { release_title: 'Kind of Blue', country: 'US' })

		const nextStepLine = text.split('\n').find((line) => line.includes('search_collection('))
		expect(nextStepLine).toContain('search_collection(query="Kind of Blue")')
	})

	it('omits search_collection from Next steps for barcode-only filter searches', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), { barcode: '07464081632', type: 'release' })

		expect(text).not.toContain('search_collection(')
	})

	it.each([{ barcode: '720642442524' }, { catno: 'CK 08163' }])('searches releases by default when given %o', async (filter) => {
		const searchSpy = vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), filter)

		expect(searchSpy.mock.calls[0][3]).toMatchObject({ type: 'release', ...filter })
		expect(text).toContain('type: release)')
	})

	it('respects an explicit type on a barcode search', async () => {
		const searchSpy = vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		await callSearchDiscogs(new Map(), { barcode: '720642442524', type: 'master' })

		expect(searchSpy.mock.calls[0][3]).toMatchObject({ type: 'master' })
	})

	it.each([{ query: 'Kind of Blue' }, { artist: 'Miles Davis' }, { query: 'Kind of Blue', barcode: '   ' }])(
		'searches masters by default when given %o',
		async (args) => {
			const searchSpy = vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

			await callSearchDiscogs(new Map(), args)

			expect(searchSpy.mock.calls[0][3]).toMatchObject({ type: 'master' })
		},
	)

	it('includes both the query and active filters in the result heading', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), { query: 'Blue', artist: 'Metallica' })

		expect(text).toContain('Blue (artist="Metallica")')
	})

	it('escapes quotes in the search_collection next-step query', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), { artist: '"Weird Al" Yankovic' })

		const nextStepLine = text.split('\n').find((line) => line.includes('search_collection('))
		expect(nextStepLine).toContain('search_collection(query="\\"Weird Al\\" Yankovic")')
	})

	it('omits get_release and add_to_collection from Next steps when there are no results', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue({
			pagination: { pages: 1, page: 1, per_page: 10, items: 0, urls: {} },
			results: [],
		})

		const text = await callSearchDiscogs(new Map(), { query: 'Kind of Blue' })

		expect(text).not.toContain('get_release(')
		expect(text).not.toContain('add_to_collection(')
		expect(text).toContain('search_collection(')
	})

	it('omits get_release and add_to_collection from Next steps for artist-only results', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue({
			pagination: { pages: 1, page: 1, per_page: 10, items: 1, urls: {} },
			results: [
				{
					id: 1,
					type: 'artist',
					title: 'Nirvana',
					year: 0,
					format: [],
					label: [],
					genre: [],
					style: [],
					country: '',
					thumb: '',
					cover_image: '',
					resource_url: '',
				},
			],
		})

		const text = await callSearchDiscogs(new Map(), { query: 'Nirvana' })

		expect(text).not.toContain('get_release(')
		expect(text).not.toContain('add_to_collection(')
	})

	it('returns guidance without calling Discogs when neither query nor filters are given', async () => {
		const searchSpy = vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())

		const text = await callSearchDiscogs(new Map(), {})

		expect(searchSpy).not.toHaveBeenCalled()
		expect(text).toContain('required')
		expect(text).toContain('artist')
	})

	it('marks owned masters from a warm KV snapshot without live pagination', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())
		const searchCollectionSpy = vi.spyOn(DiscogsClient.prototype, 'searchCollection')
		const store = new Map<string, string>()
		store.set(
			'collection:snapshot:123',
			JSON.stringify({ items: [{ id: 500, basic_information: { master_id: 9000, artists: [{ name: 'Miles Davis (2)' }] } }] }),
		)

		const text = await callSearchDiscogs(store, { query: 'Kind of Blue' })

		expect(text).toContain('✓ in your collection')
		expect(text).not.toContain('Collection ownership was not checked')
		expect(text).not.toContain('refresh_collection')
		expect(searchCollectionSpy).not.toHaveBeenCalled()
	})

	it('omits the ownership marker on a cold cache and never paginates live', async () => {
		vi.spyOn(DiscogsClient.prototype, 'searchDatabase').mockResolvedValue(fakeResponse())
		const searchCollectionSpy = vi.spyOn(DiscogsClient.prototype, 'searchCollection')

		const text = await callSearchDiscogs(new Map(), { query: 'Kind of Blue' })

		expect(text).not.toContain('✓ in your collection')
		expect(text).toContain('Collection ownership was not checked')
		expect(text).toContain('refresh_collection')
		expect(searchCollectionSpy).not.toHaveBeenCalled()
	})
})
