// ABOUTME: Canonical Discogs entity UIDs in "type:id" form (e.g. "artist:12345").
// ABOUTME: Validates entity types and positive integer Discogs IDs before building or parsing UIDs.
export type DiscogsEntityType = 'artist' | 'label' | 'master' | 'release'

const ENTITY_TYPES: readonly DiscogsEntityType[] = ['artist', 'label', 'master', 'release']
const UID_PATTERN = /^(artist|label|master|release):(\d+)$/

function isPositiveIntegerId(discogsId: number | string): boolean {
	if (typeof discogsId === 'number') {
		return Number.isInteger(discogsId) && discogsId > 0
	}
	if (typeof discogsId === 'string') {
		if (!/^\d+$/.test(discogsId)) return false
		return Number(discogsId) > 0
	}
	return false
}

export function makeEntityUid(entityType: DiscogsEntityType, discogsId: number | string): string {
	if (!ENTITY_TYPES.includes(entityType)) {
		throw new Error(`Invalid Discogs entity type: ${String(entityType)}. Expected one of: ${ENTITY_TYPES.join(', ')}`)
	}
	if (!isPositiveIntegerId(discogsId)) {
		throw new Error(`Invalid Discogs ID: ${String(discogsId)}. Expected a positive integer.`)
	}
	return `${entityType}:${discogsId}`
}

export function parseEntityUid(uid: string): { entityType: DiscogsEntityType; discogsId: number } {
	const match = UID_PATTERN.exec(uid)
	if (!match) {
		throw new Error(`Invalid entity UID: ${uid}. Expected format "type:id" with a positive integer id.`)
	}
	const discogsId = Number(match[2])
	if (!Number.isInteger(discogsId) || discogsId <= 0) {
		throw new Error(`Invalid entity UID: ${uid}. Expected a positive integer id.`)
	}
	return { entityType: match[1] as DiscogsEntityType, discogsId }
}

export function isValidEntityUid(uid: string): boolean {
	try {
		parseEntityUid(uid)
		return true
	} catch {
		return false
	}
}
