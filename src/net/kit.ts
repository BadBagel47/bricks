// F-028: typed view of the vendored network-kit client (plain JavaScript, fixed version
// in vendor/network-kit; never edit the copy). Only the parts Bricks uses are typed.
import * as kit from '../../vendor/network-kit/client/index.js'

/**
 * Bricks' room server: the `bricks` Worker on Cloudflare (EU rooms), at an address on trythis.one
 * that trythis-infra routes to it, behind the same country block as the game (T-016).
 */
export const ROOMS_SERVER: string = import.meta.env.VITE_ROOMS_ORIGIN || 'https://bricks-rooms.trythis.one'

export type { KitClosed, KitError, KitMessage, KitPeer, KitPlayer, KitRoom, KitRoomState } from './kit-types.ts'
import type { KitPlayer, KitRoom } from './kit-types.ts'

interface Options { name: string; code?: string; key?: string | null; identity?: 'tab' | 'device'; heartbeatMs?: number; role?: string; slot?: string }
const SHARED = { identity: 'device' as const, heartbeatMs: 2000 }

export const NetworkRoom = kit.NetworkRoom as {
  create(server: string, options: Options): Promise<KitRoom>
  join(server: string, options: Options): Promise<KitRoom>
  joinLobby(server: string, options: Options): Promise<KitRoom>
  info(server: string, code: string): Promise<{ code: string; phase: string; closed?: boolean } | null>
}
export const shareLink = kit.shareLink as (href: string, code: string, key?: string) => string
export const readShareLink = kit.readShareLink as (hash: string) => { code: string; key: string | null } | null
export const forgetShareKey = kit.forgetShareKey as () => void
export const readLobbyLink = kit.readLobbyLink as (hash?: string) => string | null
export const watchNotices = kit.watchNotices as (server: string, options?: { mode?: string }) => (() => void) | { stop?: () => void } | undefined

/** Create, join or open a lobby with Bricks' client options: one participant per device, fast notice of lost connections. */
export const createRoom = (name: string) => NetworkRoom.create(ROOMS_SERVER, { name, ...SHARED })
export const joinRoom = (name: string, code: string, key: string | null = null) => NetworkRoom.join(ROOMS_SERVER, { name, code, key, ...SHARED })
export const joinLobby = (name: string) => NetworkRoom.joinLobby(ROOMS_SERVER, { name, ...SHARED })
/**
 * F-082: watch a room without playing (role "viewer", no name shown). A separate identity per tab
 * (slot "watch"), so a player can watch on the same device without replacing their own seat.
 */
export const watchRoom = (code: string) => NetworkRoom.join(ROOMS_SERVER, { name: 'Viewer', code, role: 'viewer', identity: 'tab', slot: 'watch', heartbeatMs: 2000 })
/** F-082: viewers online in the room (the players see how many are watching). */
export const watcherCount = (players: readonly KitPlayer[] | undefined) => (players ?? []).filter(p => p.role === 'viewer' && p.status === 'online').length
