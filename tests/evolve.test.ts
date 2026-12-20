import assert from 'node:assert/strict'
import test from 'node:test'
import { createBoard } from '../src/engine/index.ts'
import type { Board } from '../src/engine/index.ts'
import { closeMatch, evolveLevel, stackRows } from '../src/multiplayer/evolve.ts'
import type { MatchResult } from '../src/multiplayer/results.ts'

function result(mode: MatchResult['mode'], own: { score: number; outcome: 'win' | 'loss' | 'draw' }, other: { score: number }): MatchResult {
  const player = (uid: string, score: number, outcome: 'win' | 'loss' | 'draw') => ({ uid, name: uid, score, level: 0, lines: 0, outcome, ...(mode === 'battle' ? { battle: { frame: 100, sent: 0, received: 0, applied: 0, cancelled: 0 } } : {}) })
  const otherOutcome = own.outcome === 'win' ? 'loss' : own.outcome === 'loss' ? 'win' : 'draw'
  return { version: 1, id: 'x'.repeat(32), mode, roomCode: 'PRACTICE', epoch: 1, playedAt: '2026-12-20T10:00:00.000Z', players: [player('me', own.score, own.outcome), player('bot', other.score, otherOutcome)] }
}
function stack(rows: number): Board {
  return createBoard().map((row, y) => y >= 20 - rows ? row.map((_, x) => x === 0 ? 'J' as const : null) : [...row])
}

test('F-099 Evolve in Score Duel: one step after a clear win or loss, none within 10 % or for a draw', () => {
  assert.equal(evolveLevel(5, result('score-duel', { score: 10000, outcome: 'win' }, { score: 8500 }), 'me', null), 6)
  assert.equal(evolveLevel(5, result('score-duel', { score: 8500, outcome: 'loss' }, { score: 10000 }), 'me', null), 4)
  assert.equal(evolveLevel(5, result('score-duel', { score: 10000, outcome: 'win' }, { score: 9200 }), 'me', null), 5, 'close')
  assert.equal(evolveLevel(5, result('score-duel', { score: 9000, outcome: 'loss' }, { score: 10000 }), 'me', null), 5, 'exactly 10 % is close')
  assert.equal(evolveLevel(5, result('score-duel', { score: 500, outcome: 'draw' }, { score: 500 }), 'me', null), 5)
  assert.equal(evolveLevel(10, result('score-duel', { score: 900, outcome: 'win' }, { score: 0 }), 'me', null), 10, 'never above 10')
  assert.equal(evolveLevel(1, result('score-duel', { score: 0, outcome: 'loss' }, { score: 900 }), 'me', null), 1, 'never below 1')
})

test('F-099 Evolve in Battle: close when the survivor was within the top 10 % of the board', () => {
  assert.equal(stackRows(stack(7)), 7)
  assert.equal(stackRows(createBoard()), 0)
  const won = result('battle', { score: 0, outcome: 'win' }, { score: 9999 })
  assert.equal(evolveLevel(5, won, 'me', stack(10)), 6, 'points do not count in Battle')
  assert.equal(evolveLevel(5, won, 'me', stack(18)), 5, 'the winner nearly topped out too')
  assert.equal(evolveLevel(5, result('battle', { score: 0, outcome: 'loss' }, { score: 0 }), 'me', stack(4)), 4)
  assert.equal(closeMatch(won, 'me', null), false)
})
