import { dispatch } from './game.ts'
import type { Board, GameAction, GameState } from './types.ts'

/**
 * F-098: the computer opponent's choices. For the current piece (and, where Hold is allowed, the held
 * one) every rotation and column is tried with the engine itself, so wall kicks and the rules are exact;
 * each result is scored by its board, and the bot then steers the falling piece there one step at a time.
 */
/** F-099: the computer's level, 1 (easiest) to 10 (hardest). */
export const BOT_MIN_LEVEL = 1
export const BOT_MAX_LEVEL = 10

export interface BotTarget {
  readonly hold: boolean
  readonly rotation: number
  readonly x: number
}

export interface BotStyle {
  /** Wait after a new piece appears before the first step. */
  readonly thinkMs: number
  /** Wait between steps. */
  readonly stepMs: number
  /** How often a weaker placement is picked, and from how many of the best. */
  readonly slip: number
  readonly slipFrom: number
  readonly useHold: boolean
}

/**
 * F-099: each level is a step between these points (F-098's Easy is about level 3, Normal about 7,
 * Hard is 10); level 1 is slower and makes more weak moves than Easy did.
 */
const ANCHORS: readonly (readonly [level: number, thinkMs: number, stepMs: number, slip: number, slipFrom: number])[] = [
  [1, 1000, 260, 0.5, 8], [3, 650, 190, 0.35, 6], [7, 300, 110, 0.12, 3], [10, 90, 55, 0, 1],
]

export function botStyle(level: number): BotStyle {
  const value = Math.min(BOT_MAX_LEVEL, Math.max(BOT_MIN_LEVEL, Math.round(level)))
  const upper = ANCHORS.findIndex(anchor => anchor[0] >= value)
  const b = ANCHORS[upper], a = ANCHORS[Math.max(0, upper - 1)]
  const t = b[0] === a[0] ? 1 : (value - a[0]) / (b[0] - a[0])
  const mix = (i: 1 | 2 | 3 | 4) => a[i] + (b[i] - a[i]) * t
  return { thinkMs: Math.round(mix(1)), stepMs: Math.round(mix(2)), slip: Math.round(mix(3) * 1000) / 1000, slipFrom: Math.max(1, Math.round(mix(4))), useHold: value >= 5 }
}

const TURNS: readonly (readonly GameAction[])[] = [[], ['rotateClockwise'], ['rotateClockwise', 'rotateClockwise'], ['rotateCounterclockwise']]

/** A board's score: few holes, low and even stacks, and cleared lines are good (well-known weights). */
export function scoreBoard(board: Board, cleared: number): number {
  const heights: number[] = []
  let holes = 0
  for (let x = 0; x < 10; x++) {
    let top = board.length
    for (let y = 0; y < board.length; y++) if (board[y][x] !== null) { top = y; break }
    heights.push(board.length - top)
    for (let y = top + 1; y < board.length; y++) if (board[y][x] === null) holes++
  }
  let bumpiness = 0
  for (let x = 0; x < 9; x++) bumpiness += Math.abs(heights[x] - heights[x + 1])
  const total = heights.reduce((sum, height) => sum + height, 0)
  return -0.51 * total + 0.76 * cleared - 0.36 * holes - 0.18 * bumpiness
}

function run(state: GameState, actions: readonly GameAction[]): GameState | null {
  let current = state
  for (const action of actions) {
    const next = dispatch(current, action).state
    if (next === current) return null
    current = next
  }
  return current
}

/** Every distinct placement of the current piece (and the held one), best first. */
export function rankPlacements(state: GameState, useHold: boolean): { target: BotTarget; score: number }[] {
  if (state.status !== 'playing' || !state.active) return []
  const starts: { hold: boolean; state: GameState }[] = [{ hold: false, state }]
  if (useHold && state.holdEnabled && !state.holdUsed) {
    const held = dispatch(state, 'hold').state
    if (held !== state && held.active && held.status === 'playing') starts.push({ hold: true, state: held })
  }
  const seen = new Set<string>()
  const ranked: { target: BotTarget; score: number }[] = []
  for (const start of starts) {
    for (const turn of TURNS) {
      const turned = run(start.state, turn)
      if (!turned?.active) continue
      for (let dx = -9; dx <= 9; dx++) {
        const moved = run(turned, Array<GameAction>(Math.abs(dx)).fill(dx < 0 ? 'moveLeft' : 'moveRight'))
        if (!moved?.active) continue
        const { rotation, x } = moved.active
        const key = `${start.hold}:${rotation}:${x}`
        if (seen.has(key)) continue
        seen.add(key)
        const dropped = dispatch({ ...moved, hardDropEnabled: true }, 'hardDrop').state
        const score = dropped.status === 'gameOver' ? -1e9 : scoreBoard(dropped.board, dropped.lines - state.lines)
        ranked.push({ target: { hold: start.hold, rotation, x }, score })
      }
    }
  }
  return ranked.sort((a, b) => b.score - a.score)
}

/** Picks where the current piece goes; `random` decides the occasional weaker pick. */
export function chooseTarget(state: GameState, style: BotStyle, random: () => number): BotTarget | null {
  const ranked = rankPlacements(state, style.useHold)
  if (!ranked.length) return null
  if (style.slip > 0 && random() < style.slip) return ranked[Math.min(ranked.length - 1, Math.floor(random() * style.slipFrom))].target
  return ranked[0].target
}

/** The next step towards the target: hold, turn, move, then drop. */
export function nextStep(state: GameState, target: BotTarget): GameAction | null {
  const active = state.active
  if (!active || state.status !== 'playing') return null
  if (target.hold && !state.holdUsed) return 'hold'
  if (active.rotation !== target.rotation) return (target.rotation - active.rotation + 4) % 4 === 3 ? 'rotateCounterclockwise' : 'rotateClockwise'
  if (active.x < target.x) return 'moveRight'
  if (active.x > target.x) return 'moveLeft'
  return state.hardDropEnabled ? 'hardDrop' : 'softDrop'
}

/** Small seeded random numbers, so a practice match can be replayed in tests. */
export function botRandom(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6d2b79f5) >>> 0
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
