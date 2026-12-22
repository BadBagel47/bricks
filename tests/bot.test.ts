import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame, dispatch, MODERN_RULES, CLASSIC_RULES } from '../src/engine/index.ts'
import type { GameState } from '../src/engine/index.ts'
import { botRandom, botStyle, chooseTarget, nextStep, rankPlacements, scoreBoard } from '../src/engine/bot.ts'
import { BotRoom } from '../src/net/bot-room.ts'
import { DEFAULT_NET_SETTINGS, parseMessage } from '../src/net/protocol.ts'
import type { NetMessage, NetMode, NetSettings } from '../src/net/protocol.ts'

/** Plays `pieces` pieces without gravity, the way the bot steers them. */
function play(game: GameState, level: number, pieces: number): GameState {
  const random = botRandom(7)
  for (let i = 0; i < pieces && game.status === 'playing'; i++) {
    const target = chooseTarget(game, botStyle(level), random)
    assert.ok(target)
    const start = game.randomizer.index
    for (let steps = 0; steps < 40 && game.status === 'playing'; steps++) {
      const step = nextStep(game, target)
      assert.ok(step)
      const next = dispatch(game, step).state
      const locked = step === 'hardDrop'
      game = next
      if (locked) break
    }
    assert.notEqual(game.randomizer.index, start, 'every piece locks')
  }
  return game
}

test('F-098: the hardest bot keeps a clean board for a long game (Modern and Classic)', () => {
  const modern = play(createGame({ seed: 11, rules: MODERN_RULES, holdEnabled: true, hardDropEnabled: true }), 10, 400)
  assert.equal(modern.status, 'playing')
  assert.ok(modern.lines >= 150, `cleared ${modern.lines} lines`)
  const classic = play(createGame({ seed: 12, rules: CLASSIC_RULES, hardDropEnabled: true }), 10, 300)
  assert.equal(classic.status, 'playing')
  assert.ok(classic.lines >= 100, `cleared ${classic.lines} lines`)
})

test('F-098: placements are ranked by their board, and an easy bot sometimes picks a weaker one', () => {
  const game = createGame({ seed: 3, rules: MODERN_RULES, holdEnabled: true, hardDropEnabled: true })
  const ranked = rankPlacements(game, true)
  assert.ok(ranked.length >= 17, 'every rotation and column, with and without Hold')
  assert.ok(ranked.every((entry, index) => index === 0 || ranked[index - 1].score >= entry.score))
  assert.ok(scoreBoard(game.board, 1) > scoreBoard(game.board, 0))
  const random = botRandom(1)
  const picks = new Set(Array.from({ length: 60 }, () => JSON.stringify(chooseTarget(game, botStyle(1), random))))
  assert.ok(picks.size > 1)
  assert.equal(new Set(Array.from({ length: 20 }, () => JSON.stringify(chooseTarget(game, botStyle(10), random)))).size, 1)
})

function practice(mode: NetMode, over: Partial<NetSettings> = {}) {
  let now = 1_000_000
  const startsAt = now + 3000
  const room = new BotRoom({ round: 1, seed: 99, startsAt, settings: { ...DEFAULT_NET_SETTINGS, mode, ...over } }, 10, { now: () => now, autoRun: false })
  const received: NetMessage[] = []
  room.on('message', ({ from, data }: { from: string | null; data: unknown }) => { assert.equal(from, 'computer'); const m = parseMessage(data); assert.ok(m, 'every message passes the 2 Players checks'); received.push(m) })
  const run = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; room.tick(now) } }
  return { room, received, run, frame: () => Math.floor((now - startsAt) * 60 / 1000) }
}

test('F-098: in Battle the bot plays, takes the rows sent to it, and stops as soon as the player is out', () => {
  const { room, received, run, frame } = practice('battle')
  run(2000)
  assert.equal(received.length, 0, 'nothing before the start')
  run(20000)
  assert.ok(received.some(m => m.t === 'board'))
  assert.ok(room.state.lines > 0, 'the bot clears lines')
  room.send({ t: 'attack', round: 1, total: 3 })
  run(3000)
  assert.ok(room.state.board.flat().some(cell => cell === 'G'), 'rows sent to the bot rise on its board')
  const playerFrame = frame()
  room.send({ t: 'finish', round: 1, frame: playerFrame, sent: 0, received: 0, applied: 0, cancelled: 0 })
  const last = received.filter(m => m.t === 'board').at(-1)
  const finish = received.find(m => m.t === 'finish')
  assert.equal(last?.t === 'board' && last.status, 'gameOver')
  assert.ok(finish?.t === 'finish' && finish.frame > playerFrame, 'the bot ends after the player, so the player loses')
  const count = received.length
  run(2000)
  assert.equal(received.length, count, 'nothing more after the end')
})

test('F-098: in Score Duel the bot stops once it has passed the player who is out', () => {
  const { room, received, run } = practice('score-duel')
  run(5000)
  room.send({ t: 'board', round: 1, seq: 1, board: '0'.repeat(200), next: 'T', held: '-', status: 'gameOver', score: 400, level: 0, lines: 4 })
  run(120000)
  const last = received.filter(m => m.t === 'board').at(-1)
  assert.ok(last?.t === 'board' && last.status === 'gameOver' && last.score > 400)
  assert.equal(received.some(m => m.t === 'finish'), false, 'Score Duel has no finish message')
  room.stop()
})

test('F-099: levels 1–10 run from slow and careless to fast and exact; F-098 names map onto them', () => {
  const styles = Array.from({ length: 10 }, (_, i) => botStyle(i + 1))
  for (let i = 1; i < 10; i++) {
    assert.ok(styles[i].thinkMs < styles[i - 1].thinkMs && styles[i].stepMs < styles[i - 1].stepMs, `level ${i + 1} is faster`)
    assert.ok(styles[i].slip <= styles[i - 1].slip, `level ${i + 1} slips no more often`)
  }
  assert.deepEqual(botStyle(10), { thinkMs: 90, stepMs: 55, slip: 0, slipFrom: 1, useHold: true })
  assert.deepEqual(botStyle(3), { thinkMs: 650, stepMs: 190, slip: 0.35, slipFrom: 6, useHold: false })
  assert.deepEqual(botStyle(0), botStyle(1))
  assert.deepEqual(botStyle(12), botStyle(10))
})

test('F-100: in Race the bot is beaten when the player reaches the target first, and finishes itself when it gets there', () => {
  const { room, received, run, frame } = practice('race', { target: 20 })
  run(8000)
  room.send({ t: 'board', round: 1, seq: 1, board: '0'.repeat(200), next: 'T', held: '-', status: 'gameOver', score: 900, level: 2, lines: 20 })
  room.send({ t: 'finish', round: 1, frame: frame(), sent: 0, received: 0, applied: 0, cancelled: 0 })
  assert.equal(room.state.status, 'gameOver')
  assert.ok(received.some(m => m.t === 'finish'))
  assert.equal(received.some(m => m.t === 'attack'), false, 'Race sends no rows')
  const alone = practice('race', { target: 20 })
  alone.run(240000)
  const last = alone.received.filter(m => m.t === 'board').at(-1)
  assert.ok(last?.t === 'board' && last.status === 'gameOver' && last.lines >= 20, 'the hardest bot clears 20 lines on its own')
})

test('F-100: in Rising rows rise on the board of the bot too, and in Blitz it stops at the time', () => {
  const rising = practice('rising', { pace: 'fast' })
  rising.run(3000 + 30000)
  const risen = (rising.room as unknown as { battle: { received: number } }).battle
  assert.ok(risen.received >= 4, `rows came for the bot too (${risen.received})`)
  rising.room.stop()
  const blitz = practice('blitz', { minutes: 2 })
  blitz.run(3000 + 121000)
  const last = blitz.received.filter(m => m.t === 'board').at(-1)
  const finish = blitz.received.find(m => m.t === 'finish')
  assert.ok(last?.t === 'board' && last.status === 'gameOver')
  assert.ok(finish?.t === 'finish' && finish.frame <= 7200, 'it ended at the two-minute mark (or earlier if it topped out)')
})
