import { framedMode, modeOutcome } from '../multiplayer/modes.ts'
import { OpponentStream } from './protocol.ts'
import type { BoardMessage, FinishMessage, NetMessage, NetSettings, ReadyMessage } from './protocol.ts'

/**
 * F-082: what a viewer knows about one round, from both players' own messages. The same checks
 * as a player makes on its opponent's stream (sequence numbers only go up, totals never go down).
 */
export interface WatchedPlayer {
  readonly board: BoardMessage | null
  readonly attacks: number
  readonly finish: FinishMessage | null
  readonly quit: boolean
}

export type WatchOutcome = { readonly kind: 'win'; readonly winner: string } | { readonly kind: 'draw' } | { readonly kind: 'abandoned' }

const EMPTY: WatchedPlayer = { board: null, attacks: 0, finish: null, quit: false }

export class WatchRound {
  readonly round: number
  private readonly streams = new Map<string, OpponentStream>()
  private readonly players = new Map<string, WatchedPlayer>()
  constructor(round: number) { this.round = round }

  player(id: string | null | undefined): WatchedPlayer { return (id && this.players.get(id)) || EMPTY }

  /** Takes a player's message; true when it changed what the viewer shows. */
  take(from: string, message: NetMessage): boolean {
    if (!('round' in message) || message.round !== this.round) return false
    let stream = this.streams.get(from)
    if (!stream) { stream = new OpponentStream(this.round); this.streams.set(from, stream) }
    const current = this.player(from)
    if (message.t === 'board' && stream.board(message)) this.players.set(from, { ...current, board: message })
    else if (message.t === 'attack' && stream.attack(message)) this.players.set(from, { ...current, attacks: message.total })
    else if (message.t === 'finish' && stream.final(message)) this.players.set(from, { ...current, finish: message })
    else if (message.t === 'quit' && !current.quit) this.players.set(from, { ...current, quit: true })
    else return false
    return true
  }

  /** The round's result once both games are over (frame-clocked modes: once both finishes are known). */
  outcome(hostId: string | null, guestId: string | null, settings: Pick<NetSettings, 'mode' | 'target'>): WatchOutcome | null {
    if (!hostId || !guestId) return null
    const host = this.player(hostId), guest = this.player(guestId)
    if (host.quit || guest.quit) return { kind: 'abandoned' }
    if (host.board?.status !== 'gameOver' || guest.board?.status !== 'gameOver') return null
    if (framedMode(settings.mode) && (!host.finish || !guest.finish)) return null
    const final = (value: WatchedPlayer) => ({ score: value.board!.score, lines: value.board!.lines, frame: value.finish?.frame ?? null })
    const result = modeOutcome(settings, final(host), final(guest))
    return result === null ? null : result === 'draw' ? { kind: 'draw' } : { kind: 'win', winner: result === 'win' ? hostId : guestId }
  }
}

/** A player's Ready for the coming match, as the lobby shows it (F-073 rules: the guest's is for one settings revision). */
export function readyFor(message: ReadyMessage | undefined, round: number, revision: number, host: boolean): boolean {
  return Boolean(message && message.ready && message.round === round && (host || message.revision === revision))
}

/** One row of the arena's middle column: the two values and the host's share of the bar (0–1). */
export function share(host: number, guest: number): number {
  return host + guest === 0 ? 0.5 : host / (host + guest)
}
