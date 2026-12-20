import assert from 'node:assert/strict'
import test from 'node:test'
import { readyFor, share, WatchRound } from '../src/net/watch-state.ts'
import { watchLink, watchLinkCode } from '../src/net/links.ts'
import type { BoardMessage, FinishMessage } from '../src/net/protocol.ts'

const board = (over: Partial<BoardMessage> = {}): BoardMessage => ({ t: 'board', round: 2, seq: 1, board: '0'.repeat(200), next: 'T', held: '-', status: 'playing', score: 0, level: 0, lines: 0, ...over })
const finish = (frame: number): FinishMessage => ({ t: 'finish', round: 2, frame, sent: 0, received: 0, applied: 0, cancelled: 0 })

test('F-082: a viewer follows both players and only takes newer messages of its round', () => {
  const round = new WatchRound(2)
  assert.equal(round.take('h', board({ seq: 2, score: 40 })), true)
  assert.equal(round.take('h', board({ seq: 1, score: 10 })), false, 'an older board is ignored')
  assert.equal(round.take('h', board({ round: 1, seq: 9 })), false, 'another round is ignored')
  assert.equal(round.player('h').board?.score, 40)
  assert.equal(round.take('g', { t: 'attack', round: 2, total: 3 }), true)
  assert.equal(round.take('g', { t: 'attack', round: 2, total: 2 }), false, 'garbage totals never go down')
  assert.equal(round.player('g').attacks, 3)
  assert.equal(round.player('nobody').board, null)
})

const DUEL = { mode: 'score-duel' as const, target: 40 as const }
const BATTLE = { mode: 'battle' as const, target: 40 as const }

test('F-082: Score Duel ends when both are over; the higher score wins', () => {
  const round = new WatchRound(2)
  round.take('h', board({ seq: 1, score: 500, status: 'gameOver' }))
  assert.equal(round.outcome('h', 'g', DUEL), null)
  round.take('g', board({ seq: 1, score: 700, status: 'gameOver' }))
  assert.deepEqual(round.outcome('h', 'g', DUEL), { kind: 'win', winner: 'g' })
  const even = new WatchRound(2)
  even.take('h', board({ status: 'gameOver', score: 5 })); even.take('g', board({ status: 'gameOver', score: 5 }))
  assert.deepEqual(even.outcome('h', 'g', DUEL), { kind: 'draw' })
})

test('F-082: Battle is settled by survival from both finishes; a quit ends the match early', () => {
  const round = new WatchRound(2)
  round.take('h', board({ seq: 1, status: 'gameOver' })); round.take('h', finish(900))
  assert.equal(round.outcome('h', 'g', BATTLE), null)
  round.take('g', board({ seq: 1, status: 'gameOver' }))
  assert.equal(round.outcome('h', 'g', BATTLE), null, 'the finish frames decide')
  round.take('g', finish(1200))
  assert.deepEqual(round.outcome('h', 'g', BATTLE), { kind: 'win', winner: 'g' })
  const left = new WatchRound(2)
  left.take('g', { t: 'quit', round: 2 })
  assert.deepEqual(left.outcome('h', 'g', BATTLE), { kind: 'abandoned' })
  assert.equal(left.outcome('h', null, BATTLE), null)
})

test('F-082: Ready as the lobby counts it, bar shares and watch links', () => {
  const message = { t: 'ready' as const, round: 3, revision: 4, ready: true }
  assert.equal(readyFor(message, 3, 4, false), true)
  assert.equal(readyFor(message, 3, 5, false), false, "a settings change clears the guest's Ready")
  assert.equal(readyFor(message, 3, 5, true), true, "the host's Ready holds")
  assert.equal(readyFor(message, 4, 4, true), false)
  assert.equal(readyFor(undefined, 3, 4, true), false)
  assert.equal(share(0, 0), 0.5)
  assert.equal(share(30, 10), 0.75)
  assert.equal(watchLinkCode('#watch=abc234'), 'ABC234')
  assert.equal(watchLinkCode('#room=ABC234'), null)
  assert.equal(watchLinkCode('#watch=<x>'), null)
  assert.equal(watchLink('ABC234', 'https://bricks.trythis.one/'), 'https://bricks.trythis.one/#watch=ABC234')
})

test('F-100: Race in the viewer: reaching the target beats topping out, the earlier finish wins between two', () => {
  const race = { mode: 'race' as const, target: 20 as const }
  const round = new WatchRound(2)
  round.take('h', board({ seq: 1, status: 'gameOver', lines: 20 })); round.take('h', finish(3000))
  round.take('g', board({ seq: 1, status: 'gameOver', lines: 12 })); round.take('g', finish(3001))
  assert.deepEqual(round.outcome('h', 'g', race), { kind: 'win', winner: 'h' }, 'the host reached 20 lines; the guest was stopped later but short')
  const both = new WatchRound(2)
  both.take('h', board({ seq: 1, status: 'gameOver', lines: 20 })); both.take('h', finish(3000))
  both.take('g', board({ seq: 1, status: 'gameOver', lines: 21 })); both.take('g', finish(2990))
  assert.deepEqual(both.outcome('h', 'g', race), { kind: 'win', winner: 'g' })
})
