// ABOUTME: Tests get_release rendering through an MCP client with a stubbed DiscogsClient.
// ABOUTME: Covers format descriptions, IDs, credits, identifiers, and resolved notes markup.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '../../../src/mcp/server'
import { DiscogsClient, type DiscogsRelease } from '../../../src/clients/discogs'

const release: DiscogsRelease = {
	id: 500,
	title: 'Kind of Blue',
	artists: [{ name: 'Miles Davis (2)', id: 123 }],
	year: 1959,
	formats: [{ name: 'Vinyl', qty: '1', descriptions: ['LP', 'Album'] }],
	genres: ['Jazz'],
	styles: ['Modal'],
	tracklist: [{ position: 'A1', title: 'So What', duration: '9:22' }],
	labels: [{ id: 456, name: 'Columbia (2)', catno: 'CL 1355' }],
	master_id: 9000,
	resource_url: 'https://api.discogs.com/releases/500',
	uri: 'https://www.discogs.com/release/500',
	country: 'US',
	released: '1959-08-17',
	notes: 'Recorded by [a=Miles Davis] with [l=Columbia]. Catalog CL 1355.',
	data_quality: 'Correct',
	extraartists: Array.from({ length: 18 }, (_, i) => ({ name: `Credit ${i + 1}`, role: 'Producer' })),
	identifiers: [
		{ type: 'Barcode', value: '4029758001234', description: 'Textured' },
		{ type: 'Matrix / Runout', value: 'CL 1355' },
	],
}

async function callGetRelease(): Promise<string> {
	const env = { DISCOGS_CONSUMER_KEY: 'k', DISCOGS_CONSUMER_SECRET: 's' } as any
	const { server, setContext } = createMcpServer(env, 'https://discogs.example.net')
	setContext({
		session: { username: 'listener', numericId: '1', accessToken: 't', accessTokenSecret: 's' },
		sessionId: 'conn-1',
	})
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
	const client = new Client({ name: 'get-release-test', version: '0.0.0' })
	await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])
	const res = await client.callTool({ name: 'get_release', arguments: { release_id: '500' } })
	return (res.content as Array<{ type: string; text: string }>).map((c) => c.text).join('\n')
}

describe('get_release', () => {
	afterEach(() => {
		vi.restoreAllMocks()
	})

	it('renders enriched release details with resolved markup and entity references', async () => {
		vi.spyOn(DiscogsClient.prototype, 'getRelease').mockResolvedValue(release)

		const text = await callGetRelease()

		expect(text).toContain('**Miles Davis - Kind of Blue**')
		expect(text).toContain('Formats: Vinyl (1, LP, Album)')
		expect(text).toContain('Master ID: 9000')
		expect(text).toContain('Released: 1959-08-17')
		expect(text).toContain('Data Quality: Correct')
		expect(text).toContain('URL: https://www.discogs.com/release/500')
		expect(text).toContain('**Credits:**')
		expect(text).toContain('- Credit 1 — Producer')
		expect(text).toContain('…and 3 more')
		expect(text).toContain('- Barcode: 4029758001234 (Textured)')
		expect(text).toContain('- Matrix / Runout: CL 1355')
		expect(text).toContain('**Notes:**')
		expect(text).toContain('Recorded by Miles Davis with Columbia. Catalog CL 1355.')
		expect(text).not.toContain('[a=')
		expect(text).toContain('**Referenced Entities:**')
		expect(text).toContain('- artist: Miles Davis')
		expect(text).toContain('- label: Columbia')
	})

	it('strips disambiguators for display but keeps full names in Next steps', async () => {
		vi.spyOn(DiscogsClient.prototype, 'getRelease').mockResolvedValue({
			...release,
			extraartists: [{ name: 'Miles Davis (2)', role: 'Producer' }],
		})

		const text = await callGetRelease()

		expect(text).toContain('**Miles Davis - Kind of Blue**')
		expect(text).toContain('- Miles Davis — Producer')
		expect(text).not.toContain('- Miles Davis (2) — Producer')
		expect(text).toContain('`search_discogs(query="Miles Davis (2)", type="master")`')
		expect(text).toContain('`search_collection(query="Miles Davis (2)")`')
	})

	it('omits the Released line when it repeats the year', async () => {
		vi.spyOn(DiscogsClient.prototype, 'getRelease').mockResolvedValue({ ...release, released: '1959' })

		const text = await callGetRelease()

		expect(text).not.toContain('Released:')
	})

	it('escapes quotes in artist names in the Next steps', async () => {
		vi.spyOn(DiscogsClient.prototype, 'getRelease').mockResolvedValue({
			...release,
			artists: [{ name: '"Weird Al" Yankovic', id: 1 }],
		})

		const text = await callGetRelease()

		expect(text).toContain('search_discogs(query="\\"Weird Al\\" Yankovic", type="master")')
		expect(text).toContain('search_collection(query="\\"Weird Al\\" Yankovic")')
	})

	it('truncates the Referenced Entities list with a count indicator', async () => {
		const notes = Array.from({ length: 12 }, (_, i) => `[a=Artist ${i + 1}]`).join(' ')
		vi.spyOn(DiscogsClient.prototype, 'getRelease').mockResolvedValue({ ...release, notes })

		const text = await callGetRelease()

		expect(text).toContain('…and 2 more')
		expect(text).toContain('- artist: Artist 10')
		expect(text).not.toContain('- artist: Artist 11')
	})
})
