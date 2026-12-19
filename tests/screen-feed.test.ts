import assert from 'node:assert/strict'
import test from 'node:test'
import { matchSummary, pieceColors, soloSummary, stackHeight } from '../src/screen-feed/format.ts'
import { forgetToken, readPairingLink, resultText, saveToken, savedToken } from '../src/screen-feed/pairing.ts'
import { FEED_HEARTBEAT_MS, ScreenFeed } from '../src/screen-feed/sender.ts'
import type { FeedClock } from '../src/screen-feed/sender.ts'
import type { Board } from '../src/engine/types.ts'

const empty = (): (string | null)[][] => Array.from({ length: 20 }, () => Array(10).fill(null))

test('F-083: stack height counts rows from the bottom up to the first empty row', () => {
  const board = empty()
  assert.equal(stackHeight(board as Board), 0)
  board[19][0] = 'I'; board[18][3] = 'T'; board[17][9] = 'G'
  board[2][4] = 'S' // a piece still falling above the stack does not count
  assert.equal(stackHeight(board as Board), 3)
})

test('F-083: the 1 Player summary has the next three pieces and Hold only when Hold is on', () => {
  const game = { status: 'playing' as const, score: 120, level: 2, lines: 9, next: 'T' as const, queue: ['S', 'O', 'I'] as const, held: 'L' as const, holdEnabled: true }
  assert.deepEqual(soloSummary(game), { v: 1, kind: 'solo', status: 'playing', score: 120, level: 2, lines: 9, next: ['T', 'S', 'O'], hold: 'L' })
  assert.equal(soloSummary({ ...game, holdEnabled: false }).hold, null)
  assert.equal(soloSummary({ ...game, status: 'gameOver' }).status, 'over')
  const match = matchSummary('battle', 'over', [{ name: 'Anna', score: 10, height: 4, out: false, me: true }, { name: 'Kim', score: 8, height: 20, out: true, me: false }], 0)
  assert.equal(match.kind, 'match'); assert.equal(match.winner, 0)
})

test('F-083: a pairing link keeps only a long token; the token is stored on the device', () => {
  assert.equal(readPairingLink('#screen=abcdefghijklmnop_-123'), 'abcdefghijklmnop_-123')
  assert.equal(readPairingLink('#screen=short'), null)
  assert.equal(readPairingLink('#screen=<script>alert(1)</script>xxxxxxxx'), null)
  assert.equal(readPairingLink('#room=ABC234'), null)
  const values = new Map<string, string>()
  const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v) }, removeItem: (k: string) => { values.delete(k) } }
  assert.equal(savedToken(storage), null)
  saveToken('abcdefghijklmnop_-123', storage); assert.equal(savedToken(storage), 'abcdefghijklmnop_-123')
  forgetToken(storage); assert.equal(savedToken(storage), null)
})

function fakeClock() {
  let now = 1000
  const timers = new Map<number, { at: number; fn: () => void }>()
  let id = 0
  const clock: FeedClock = { now: () => now, setTimeout: (fn, ms) => { timers.set(++id, { at: now + ms, fn }); return id }, clearTimeout: t => { timers.delete(t as number) } }
  const advance = (ms: number) => {
    const until = now + ms
    for (;;) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0]
      if (!due) break
      now = due[1].at; timers.delete(due[0]); due[1].fn()
    }
    now = until
  }
  return { clock, advance }
}

test('F-083: summaries are spaced out, unchanged ones are not resent, a heartbeat keeps the screen current, and leaving says so', () => {
  const { clock, advance } = fakeClock()
  const sent: { endpoint: string; body: Record<string, unknown> }[] = []
  const feed = new ScreenFeed('https://screen.example/', 'abcdefghijklmnop', (endpoint, body) => sent.push({ endpoint, body: JSON.parse(body) }), clock)
  const solo = (score: number) => soloSummary({ status: 'playing', score, level: 0, lines: 0, next: 'T', queue: ['S', 'O'], held: null, holdEnabled: true })
  feed.update(solo(1))
  assert.equal(sent.length, 1); assert.equal(sent[0].endpoint, 'https://screen.example/feed/abcdefghijklmnop'); assert.equal(sent[0].body.at, 1000)
  feed.update(solo(1)); assert.equal(sent.length, 1, 'unchanged: not sent again')
  feed.update(solo(2)); feed.update(solo(3)); assert.equal(sent.length, 1, 'within a second: waits')
  advance(999); assert.equal(sent.length, 1)
  advance(1); assert.equal(sent.length, 2); assert.equal(sent[1].body.score, 3, 'only the newest is sent')
  advance(FEED_HEARTBEAT_MS); assert.equal(sent.length, 3, 'a heartbeat after 30 s without change'); assert.equal(sent[2].body.score, 3)
  feed.update({ ...solo(4), status: 'paused' }); assert.equal(sent.length, 4, 'a change of status is sent at once'); assert.equal(sent[3].body.status, 'paused')
  feed.update({ ...solo(9), status: 'over' }); assert.equal(sent.length, 5, 'a finished game is sent at once')
  feed.end(); assert.equal(sent.length, 5, 'nothing after the end of a finished game')
  advance(FEED_HEARTBEAT_MS * 2); assert.equal(sent.length, 5, 'no heartbeat after the end')
  const left: Record<string, unknown>[] = []
  const other = new ScreenFeed('https://screen.example', 'abcdefghijklmnop', (_e, body) => left.push(JSON.parse(body)), clock)
  other.update(solo(5)); other.end()
  assert.equal(left.at(-1)?.status, 'left', 'leaving a running game sends a last summary')
})

test('F-083: the Settings line says whether the last summary was delivered, and why not', () => {
  assert.equal(resultText(null), 'Nothing sent yet')
  assert.equal(resultText({ at: 1, status: 204 }), 'Last summary: delivered')
  assert.equal(resultText({ at: 1, status: 202 }), 'Last summary: delivered')
  assert.match(resultText({ at: 1, status: 0 }), /no answer/)
  assert.match(resultText({ at: 1, status: 404 }), /connect it again/)
  assert.match(resultText({ at: 1, status: 500 }), /error 500/)
})

test('B-062: the summary can carry the pieces\' colours as the game draws them', () => {
  const game = { status: 'playing' as const, score: 1, level: 0, lines: 0, next: 'T' as const, queue: ['S', 'O'] as const, held: null, holdEnabled: true }
  assert.equal(soloSummary(game).colors, undefined, 'without a setting the field is left out')
  const vivid = soloSummary(game, 'classic').colors!
  assert.deepEqual(vivid.T, { fill: '#A98BF5' }, 'Vivid: one fill per piece')
  assert.equal(Object.keys(vivid).length, 7)
  const retro = pieceColors(0, 'level')
  assert.ok(retro.T.ring && /^#[0-9A-F]{6}$/i.test(retro.T.ring), 'Retro: a light piece with a coloured ring')
  assert.ok(/^#[0-9A-F]{6}$/i.test(retro.J.fill) && retro.J.ring === undefined)
  assert.notDeepEqual(pieceColors(1, 'level').J, retro.J, 'the colours follow the level')
  assert.ok(JSON.stringify(soloSummary({ ...game, score: 99999999, lines: 99999, level: 99 }, 'level')).length < 1024, 'a summary stays under the receiver\'s 1 kB')
})
