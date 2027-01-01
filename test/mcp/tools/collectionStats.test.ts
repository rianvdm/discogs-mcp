// ABOUTME: Tests the text get_collection_stats renders from a computed stats object.
// ABOUTME: Calls the tool through an MCP client against a stubbed DiscogsClient, with no KV cache bound.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '../../../src/mcp/server'
import { DiscogsClient, type DiscogsCollectionStats } from '../../../src/clients/discogs'

const stats: DiscogsCollectionStats = {
	totalReleases: 900,
	totalValue: 0,
	genreBreakdown: { Rock: 500, Jazz: 400 },
	decadeBreakdown: { '2010s': 450, '2020s': 446, '1970s': 4 },
	formatBreakdown: { CD: 900 },
	labelBreakdown: {},
	averageRating: 4.2,
	ratedReleases: 10,
}

async function callCollectionStats(override: Partial<DiscogsCollectionStats> = {}): Promise<string> {
	// No MCP_SESSIONS binding, so the handler takes the uncached DiscogsClient path.
	const env = { DISCOGS_CONSUMER_KEY: 'k', DISCOGS_CONSUMER_SECRET: 's' } as any
	const { server, setContext } = createMcpServer(env, 'https://discogs.example.net')
	setContext({
		session: { username: 'listener', numericId: '1', accessToken: 't', accessTokenSecret: 's' },
		sessionId: 'conn-1',
	})
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
	const client = new Client({ name: 'collection-stats-test', version: '0.0.0' })
	await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

	vi.spyOn(DiscogsClient.prototype, 'getCollectionStats').mockResolvedValue({ ...stats, ...override })
	const res = await client.callTool({ name: 'get_collection_stats', arguments: {} })
	return (res.content as Array<{ type: string; text: string }>).map((c) => c.text).join('\n')
}

describe('get_collection_stats', () => {
	afterEach(() => {
		vi.restoreAllMocks()
	})

	it('prints each decade label once, without a doubled "s"', async () => {
		const text = await callCollectionStats()

		expect(text).toContain('• 2010s: 450 releases')
		expect(text).toContain('• 2020s: 446 releases')
		expect(text).not.toContain('0ss')
	})

	it('renders Top Labels sorted descending, capped at five, when labelBreakdown is populated', async () => {
		const text = await callCollectionStats({
			labelBreakdown: { 'Blue Note': 30, Columbia: 25, Verve: 20, Atlantic: 15, 'Stax': 10, 'Motown': 5 },
		})

		expect(text).toContain('**Top Labels:**')
		expect(text).toContain('• Blue Note: 30 releases')
		expect(text).toContain('• Stax: 10 releases')
		expect(text).not.toContain('• Motown: 5 releases')
		const positions = ['Blue Note', 'Columbia', 'Verve', 'Atlantic', 'Stax'].map((label) => text.indexOf(`• ${label}:`))
		expect(positions.every((pos) => pos >= 0)).toBe(true)
		expect([...positions].sort((a, b) => a - b)).toEqual(positions)
	})

	it('omits the Top Labels section when labelBreakdown is empty', async () => {
		const text = await callCollectionStats()

		expect(text).not.toContain('**Top Labels:**')
	})
})
