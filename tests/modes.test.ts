import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame, MODERN_RULES } from '../src/engine/index.ts'
import { BattleGame } from '../src/engine/battle.ts'
import { blitzFrames, clockText, matchOptions, modeOutcome, risingFrame } from '../src/multiplayer/modes.ts'
import { validResult } from '../src/multiplayer/results.ts'
import type { MatchResult } from '../src/multiplayer/results.ts'
import { DEFAULT_NET_SETTINGS } from '../src/net/protocol.ts'
import { createScenario } from '../src/dev/scenario.ts'
import { createBoard } from '../src/engine/index.ts'

const settings = (over: Partial<typeof DEFAULT_NET_SETTINGS>) => ({ ...DEFAULT_NET_SETTINGS, ...over })

test('F-100 Rising: rows rise on a shared schedule that speeds up, the same rows for both, and clears do not cancel them', () => {
  assert.equal(risingFrame(0, 'normal'), 0)
  assert.equal(risingFrame(1, 'normal'), 300, 'first row after 5 s')
  assert.ok(risingFrame(2, 'normal') - risingFrame(1, 'normal') < 300, 'the next comes a little sooner')
  assert.ok(risingFrame(1, 'fast') < risingFrame(1, 'normal') && risingFrame(1, 'normal') < risingFrame(1, 'slow'))
  const gap = (n: number) => risingFrame(n + 1, 'fast') - risingFrame(n, 'fast')
  assert.equal(gap(200), 90, 'never faster than one row per 1.5 s')
  const host = new BattleGame(createGame({ seed: 5 }), 5, 'guest', matchOptions(settings({ mode: 'rising' })))
  const guest = new BattleGame(createGame({ seed: 5 }), 5, 'host', matchOptions(settings({ mode: 'rising' })))
  host.advanceTo(301); guest.advanceTo(301)
  assert.equal(host.received, 1); assert.equal(host.pending, 1, 'waiting for the next lock')
  host.action('hardDrop'); guest.action('hardDrop')
  assert.equal(host.applied, 1)
  assert.deepEqual(host.game.board.at(-1), guest.game.board.at(-1), 'both players get the same row and hole')
  assert.equal(host.produced, 0, 'nothing is sent to the other player')
})

test('F-100 Race and Blitz: the game ends at the line target or at the time, without game-over events', () => {
  const board = createBoard().map(row => [...row])
  for (let y = 18; y < 20; y++) board[y] = Array.from({ length: 10 }, (_, x) => x === 5 ? null : 'J' as const)
  const race = new BattleGame(createScenario({ seed: 47, board, active: { type: 'I', rotation: 1, x: 3, y: 0 }, next: 'T' }), 47, 'guest', { outgoing: false, targetLines: 2 })
  const drop = race.action('hardDrop')
  assert.equal(race.game.status, 'gameOver')
  assert.equal(race.ending, 'target')
  assert.ok(!drop.events.some(event => event.type === 'gameOver'))
  const blitz = new BattleGame(createGame({ seed: 3, rules: MODERN_RULES }), 3, 'guest', matchOptions(settings({ mode: 'blitz', minutes: 2 })))
  blitz.advanceTo(blitzFrames(2) - 1)
  assert.equal(blitz.game.status === 'playing' || blitz.ending === 'out', true)
  const timed = new BattleGame({ ...createGame({ seed: 3 }), board: createBoard() }, 3, 'guest', { outgoing: false, endFrame: 120 })
  timed.advanceTo(500)
  assert.equal(timed.ending, 'time'); assert.equal(timed.endedFrame, 120)
  assert.equal(clockText(blitzFrames(2)), '2:00'); assert.equal(clockText(61), '0:02'); assert.equal(clockText(0), '0:00')
})

test('F-100 outcomes: Race rewards reaching the target first, Blitz points, Rising survival', () => {
  const race = settings({ mode: 'race', target: 40 })
  assert.equal(modeOutcome(race, { score: 0, lines: 40, frame: 5000 }, { score: 9999, lines: 39, frame: 5001 }), 'win')
  assert.equal(modeOutcome(race, { score: 0, lines: 40, frame: 5000 }, { score: 0, lines: 41, frame: 4990 }), 'loss')
  assert.equal(modeOutcome(race, { score: 0, lines: 12, frame: 3000 }, { score: 0, lines: 20, frame: 3001 }), 'loss', 'topped out first')
  assert.equal(modeOutcome(race, { score: 0, lines: 40, frame: 100 }, { score: 0, lines: 1, frame: null }), null)
  assert.equal(modeOutcome(settings({ mode: 'blitz' }), { score: 10, lines: 0, frame: 7200 }, { score: 5, lines: 0, frame: 600 }), 'win')
  assert.equal(modeOutcome(settings({ mode: 'rising' }), { score: 10, lines: 0, frame: 700 }, { score: 5, lines: 0, frame: 900 }), 'loss')
})

test('F-100: saved results of the new modes are checked like the old ones', () => {
  const player = (uid: string, lines: number, frame: number, outcome: 'win' | 'loss') => ({ uid, name: uid, score: 100, level: 0, lines, outcome, battle: { frame, sent: 0, received: 0, applied: 0, cancelled: 0 } })
  const race: MatchResult = { version: 1, id: 'a'.repeat(32), mode: 'race', goal: 20, roomCode: 'ABCD', epoch: 1, playedAt: '2026-12-20T10:00:00.000Z', players: [player('h1', 20, 3000, 'win'), player('g1', 8, 3001, 'loss')] }
  assert.equal(validResult(race), true)
  assert.equal(validResult({ ...race, goal: 30 }), false)
  assert.equal(validResult({ ...race, players: [player('h1', 20, 3000, 'loss'), player('g1', 8, 3001, 'win')] }), false, 'the outcome must follow the rule')
  const { goal: _goal, ...rising } = race
  assert.equal(validResult({ ...rising, mode: 'rising', players: [player('h1', 0, 3000, 'loss'), player('g1', 0, 3001, 'win')] }), true)
  assert.equal(validResult({ ...rising, mode: 'rising', goal: 20 }), false, 'only Race has a goal')
})
