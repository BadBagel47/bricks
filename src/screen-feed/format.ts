/**
 * F-083: the external-screen feed, format v1 (documented in docs/plans/F-083-external-screen.md).
 * A small summary of the game for a screen beside the player. Pure functions, no React.
 */
import type { Board, GameState, PieceType } from '../engine/types.ts'
import { PIECE_TYPES } from '../engine/types.ts'
import { blockStyle } from '../ui/level-palettes.ts'
import type { BlockColors } from '../ui/level-palettes.ts'

export type FeedStatus = 'countdown' | 'playing' | 'paused' | 'over' | 'left'

/** B-062: a piece's colours as the player sees them: the fill, and with Retro a ring around a light fill. */
export interface PieceColor { readonly fill: string; readonly ring?: string }

export interface SoloSummary {
  readonly v: 1
  readonly kind: 'solo'
  readonly status: FeedStatus
  readonly score: number
  readonly level: number
  readonly lines: number
  readonly next: readonly PieceType[]
  readonly hold: PieceType | null
  /** B-062 (optional): every piece's colours for the player's Block colors setting at this level. */
  readonly colors?: Readonly<Record<PieceType, PieceColor>>
}

export interface FeedPlayer { readonly name: string; readonly score: number; readonly height: number; readonly out: boolean; readonly me: boolean; /** B-062 (optional): the player's tile colour from the lobby. */ readonly color?: string }

export interface MatchSummary {
  readonly v: 1
  readonly kind: 'match'
  readonly mode: 'battle' | 'score-duel'
  readonly status: FeedStatus
  readonly players: readonly FeedPlayer[]
  /** The winner's index in `players` once settled, -1 for a draw, null before. */
  readonly winner: number | null
}

export type ScreenSummary = SoloSummary | MatchSummary

/**
 * How high a stack is, in rows: counted from the bottom up to the first empty row, so a piece still
 * falling above the stack (it is part of an opponent's board) does not count.
 */
export function stackHeight(board: Board): number {
  let height = 0
  for (let row = board.length - 1; row >= 0; row--) {
    if (!board[row].some(cell => cell !== null)) break
    height++
  }
  return height
}

/** B-062: the seven pieces' colours, as the game draws them for this setting and level. */
export function pieceColors(level: number, colors: BlockColors): Record<PieceType, PieceColor> {
  return Object.fromEntries(PIECE_TYPES.map(type => { const style = blockStyle(type, level, colors); return [type, style.ring ? { fill: style.fill, ring: style.ring } : { fill: style.fill }] })) as Record<PieceType, PieceColor>
}

export function soloSummary(game: Pick<GameState, 'status' | 'score' | 'level' | 'lines' | 'next' | 'queue' | 'held' | 'holdEnabled'>, colors?: BlockColors): SoloSummary {
  return {
    v: 1, kind: 'solo',
    status: game.status === 'gameOver' ? 'over' : game.status === 'paused' ? 'paused' : 'playing',
    score: game.score, level: game.level, lines: game.lines,
    next: [game.next, ...game.queue].slice(0, 3),
    hold: game.holdEnabled ? game.held : null,
    ...(colors ? { colors: pieceColors(game.level, colors) } : {}),
  }
}

export function matchSummary(mode: MatchSummary['mode'], status: FeedStatus, players: readonly FeedPlayer[], winner: number | null): MatchSummary {
  return { v: 1, kind: 'match', mode, status, players, winner }
}
