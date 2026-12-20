import type { Board } from '../engine/types.ts'
import type { MatchResult } from './results.ts'

/**
 * F-099 Evolve: after a practice match the computer's level moves one step towards an even match:
 * up after the player's win, down after a loss. A close match keeps the level (owner: an exact tie
 * almost never happens); the match result itself is not changed. Close means within `EVOLVE_CLOSE`:
 * - Score Duel: the loser's points within 10 % of the winner's.
 * - Battle: it ends at the first top-out (B-065), so both survive almost equally long; instead the
 *   survivor's stack reached the top 10 % of the board (18 of 20 rows) by then.
 */
export const EVOLVE_CLOSE = 0.1
const BOARD_ROWS = 20

/** How many rows the tallest column reaches. */
export function stackRows(board: Board): number {
  const top = board.findIndex(row => row.some(cell => cell !== null))
  return top < 0 ? 0 : board.length - top
}

export function closeMatch(result: MatchResult, ownUid: string, survivorBoard: Board | null): boolean {
  const own = result.players.find(player => player.uid === ownUid)
  const other = result.players.find(player => player.uid !== ownUid)
  if (!own || !other || own.outcome === 'draw') return true
  if (result.mode === 'battle') return survivorBoard !== null && stackRows(survivorBoard) >= BOARD_ROWS * (1 - EVOLVE_CLOSE)
  const [winner, loser] = own.outcome === 'win' ? [own, other] : [other, own]
  return loser.score >= winner.score * (1 - EVOLVE_CLOSE)
}

export function evolveLevel(level: number, result: MatchResult, ownUid: string, survivorBoard: Board | null, min = 1, max = 10): number {
  if (closeMatch(result, ownUid, survivorBoard)) return level
  const own = result.players.find(player => player.uid === ownUid)!
  return Math.min(max, Math.max(min, level + (own.outcome === 'win' ? 1 : -1)))
}
