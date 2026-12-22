import { advanceFrames, dispatch } from './game.ts'
import { collides } from './board.ts'
import { HIDDEN_ROWS } from './types.ts'
import type { GameAction, GameEvent, GameState, Transition } from './types.ts'

export const penaltyRows = (cleared: number): number => [0, 0, 1, 2, 4][cleared] ?? 0

/** Separate, stateless randomness: consuming a penalty never consumes a piece. */
export function garbageHole(seed: number, sender: 'host' | 'guest', ordinal: number): number {
  let value = (seed ^ (sender === 'host' ? 0xa341316c : 0xc8013ea4) ^ Math.imul(ordinal, 0x9e3779b9)) >>> 0
  value = Math.imul(value ^ value >>> 16, 0x21f0aaad)
  value = Math.imul(value ^ value >>> 15, 0x735a2d97)
  return ((value ^ value >>> 15) >>> 0) % 10
}

export function addGarbage(game: GameState, count: number, hole: (index: number) => number): Transition {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid garbage count')
  if (!count || game.status !== 'playing') return { state: game, events: [] }
  const n = Math.min(count, 20)
  const overflow = count > 20 || game.board.slice(0, n).some(row => row.some(cell => cell !== null))
  const rows = Array.from({ length: n }, (_, i) => {
    const gap = hole(count - n + i)
    if (!Number.isInteger(gap) || gap < 0 || gap > 9) throw new RangeError('Invalid garbage hole')
    return Array.from({ length: 10 }, (_, x) => x === gap ? null : 'G' as const)
  })
  const board = [...game.board.slice(n), ...rows]
  // F-057: a falling piece may be above the board in Modern; only a real overlap ends the game.
  if (overflow || (game.active && collides(board, game.active, game.rules?.spawnAbove ? HIDDEN_ROWS : 0))) return { state: { ...game, board, active: null, status: 'gameOver' }, events: [{ type: 'gameOver' }] }
  return { state: { ...game, board }, events: [] }
}

/** One local Battle session. Incoming row IDs are match/sender/ordinal, represented
 * by a cumulative prefix; duplicate or skipped network snapshots cannot replay rows. */
/** F-100: how a frame-clocked match differs by mode (Battle uses the defaults). */
export interface MatchOptions {
  /** Battle: clears send rows to the opponent (default true). */
  readonly outgoing?: boolean
  /** Rising: the frame at which row `n` (1-based) rises; both players get the same rows and holes. */
  readonly riseAt?: (n: number) => number
  /** Race: the game finishes when this many lines are cleared. */
  readonly targetLines?: number
  /** Blitz: the game ends at this frame. */
  readonly endFrame?: number
  /** F-105 Rising: rows come in runs of this many with the hole in the same column. */
  readonly holeRun?: number
}
/** Why a game ended: topped out, outlasted the opponent (B-065), reached the Race target, Blitz time, or beaten to the Race target. */
export type MatchEnding = 'out' | 'outlasted' | 'target' | 'time' | 'beaten'

export class BattleGame {
  game: GameState
  readonly seed: number
  readonly opponentRole: 'host' | 'guest'
  received = 0
  applied = 0
  cancelled = 0
  produced = 0
  frame = 0
  endedFrame: number | null = null
  opponentEnded = false
  /** B-065: stopped because the opponent was out first. */
  won = false
  ending: MatchEnding | null = null
  readonly options: MatchOptions
  private nextRise: number | null = null

  constructor(game: GameState, seed: number, opponentRole: 'host' | 'guest', options: MatchOptions = {}) {
    this.game = game; this.seed = seed; this.opponentRole = opponentRole; this.options = options
  }
  get pending() { return this.received - this.applied - this.cancelled }
  receive(total: number) {
    if (!Number.isSafeInteger(total) || total < 0 || total > 1000000) throw new RangeError('Invalid attack prefix')
    if (this.game.status === 'playing') this.received = Math.max(this.received, total)
  }
  private accept(transition: Transition): Transition {
    const events: GameEvent[] = [...transition.events]
    this.game = transition.state
    if (events.some(event => event.type === 'locked')) {
      const cleared = events.find(event => event.type === 'linesCleared')
      const outgoing = penaltyRows(cleared?.type === 'linesCleared' ? cleared.count : 0)
      // Clears first cancel waiting rows (Battle; since F-105 also Rising's rows, before they rise).
      const cancelled = Math.min(outgoing, this.pending)
      this.cancelled += cancelled
      if (!this.opponentEnded && this.options.outgoing !== false) this.produced += outgoing - cancelled
      const pending = this.pending
      if (pending && this.game.status === 'playing') {
        const first = this.applied + this.cancelled + 1
        // Rising's rows are the same for both players, so they share one sender for the holes.
        const sender = this.options.riseAt ? 'host' : this.opponentRole
        const run = this.options.holeRun ?? 1
        const raised = addGarbage(this.game, pending, i => garbageHole(this.seed, sender, Math.floor((first + i - 1) / run) + 1))
        this.game = raised.state
        this.applied += pending
        events.push(...raised.events)
      }
    }
    if (this.game.status === 'gameOver' && this.endedFrame === null) { this.endedFrame = this.frame; this.ending ??= 'out' }
    // F-100 Race: the target is reached at the lock that clears the last line.
    const target = this.options.targetLines
    if (target !== undefined && this.game.status === 'playing' && this.game.lines >= target) this.end('target')
    return { state: this.game, events }
  }
  /** Ends the game here without game-over events; the falling piece is taken away so the final board shows only the stack. */
  end(ending: Exclude<MatchEnding, 'out'>, frame = this.frame): Transition {
    if (this.game.status !== 'playing') return { state: this.game, events: [] }
    this.frame = Math.max(this.frame, frame)
    this.game = { ...this.game, status: 'gameOver', active: null }
    this.endedFrame = this.frame
    this.ending = ending
    this.won = ending === 'outlasted'
    return { state: this.game, events: [] }
  }
  action(action: GameAction): Transition { return this.accept(dispatch(this.game, action)) }
  /**
   * B-065: the opponent is out, so this player has outlasted them and won; the game stops here, at a
   * frame after the opponent's (the shared clock already is; the +1 guards against a late message).
   */
  stop(opponentFrame: number): Transition {
    if (!Number.isSafeInteger(opponentFrame) || opponentFrame < 0) throw new RangeError('Invalid match frame')
    return this.end('outlasted', opponentFrame + 1)
  }
  advanceTo(target: number): Transition {
    if (!Number.isSafeInteger(target) || target < 0) throw new RangeError('Invalid match frame')
    const events: GameEvent[] = []
    const { riseAt, endFrame } = this.options
    while (this.frame < target && this.game.status === 'playing') {
      this.frame++
      if (riseAt) {
        this.nextRise ??= riseAt(this.received + 1)
        while (this.frame >= this.nextRise) { this.received++; this.nextRise = riseAt(this.received + 1) }
      }
      events.push(...this.accept(advanceFrames(this.game, 1)).events)
      if (endFrame !== undefined && this.frame >= endFrame) this.end('time')
    }
    return { state: this.game, events }
  }
}

export function battleOutcome(ownFrame: number | null, opponentFrame: number | null) {
  if (ownFrame === null || opponentFrame === null) return null
  return ownFrame > opponentFrame ? 'win' : ownFrame < opponentFrame ? 'loss' : 'draw'
}
