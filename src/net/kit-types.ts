// F-098: the room types on their own, so code without the network-kit client (the practice room, tests) can use them.
export interface KitPlayer { readonly id: string; readonly name: string; readonly role: string; readonly status: string }
export interface KitRoomState {
  readonly phase: 'lobby' | 'countdown' | 'playing' | 'ended'
  readonly round: number
  readonly seed: number | null
  readonly startsAt: number | null
  readonly paused: unknown
  readonly ownerId: string | null
  readonly hostId: string | null
  readonly data: unknown
  readonly players: readonly KitPlayer[]
}
export interface KitMessage { readonly from: string | null; readonly data: unknown; readonly at?: number }
export interface KitClosed { readonly code: number; readonly reason?: string; readonly text?: string }
export interface KitError { readonly code: string; readonly command?: string; readonly text?: string }
export interface KitPeer { readonly event: string; readonly id: string; readonly name?: string; readonly returning?: boolean }

export interface KitRoom {
  readonly code: string
  readonly me: string | null
  readonly room: KitRoomState | null
  readonly isHost: boolean
  readonly isOwner: boolean
  readonly players: readonly KitPlayer[]
  readonly status: string
  readonly inviteKeys: Record<string, { k: string }> | null
  readonly lobby?: { role: string; ends: number | null }
  /** B-071: the computer's level when this is a practice match (BotRoom); absent for network rooms. */
  readonly practiceLevel?: number
  serverNow(): number
  on(type: 'room', fn: (room: KitRoomState) => void): () => void
  on(type: 'message', fn: (message: KitMessage) => void): () => void
  on(type: 'status', fn: (status: string) => void): () => void
  on(type: 'closed', fn: (closed: KitClosed) => void): () => void
  on(type: 'error', fn: (error: KitError) => void): () => void
  on(type: 'peer', fn: (peer: KitPeer) => void): () => void
  on(type: 'welcome', fn: () => void): () => void
  send(data: unknown, options?: { to?: string | readonly string[]; reliable?: boolean; latest?: string }): boolean
  setData(data: unknown): unknown
  start(): unknown
  cancelStart(): unknown
  end(): unknown
  /** Host: hand the host role to another player (Transfer Host). */
  handover(id: string): unknown
  leave(): unknown
  disconnect(): void
}
