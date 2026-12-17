import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_GAMEPAD_BINDINGS, gamepadActions, gamepadButtonLabel, parseGamepadBindings, remapGamepadButton } from '../src/input/gamepad.ts'
import { SwipeTracker } from '../src/input/swipe.ts'

test('standard gamepad defaults map d-pad, face buttons and pause', () => {
  assert.equal(DEFAULT_GAMEPAD_BINDINGS.moveLeft, 14)
  assert.equal(DEFAULT_GAMEPAD_BINDINGS.rotateClockwise, 0)
  assert.equal(DEFAULT_GAMEPAD_BINDINGS.pause, 9)
  assert.equal(gamepadButtonLabel(0), 'A')
  assert.equal(gamepadButtonLabel(14), 'D-pad left', 'F-091: standard names')
  assert.equal(gamepadButtonLabel(0, false), 'Button 1', 'a controller without the standard layout gets numbers')
  assert.equal(gamepadButtonLabel(20), 'Button 21')
})

test('gamepad button remapping is immutable, range-checked and conflict-checked', () => {
  const changed = remapGamepadButton(DEFAULT_GAMEPAD_BINDINGS, 'moveLeft', 6)
  assert.equal(changed.moveLeft, 6)
  assert.equal(DEFAULT_GAMEPAD_BINDINGS.moveLeft, 14)
  assert.throws(() => remapGamepadButton(changed, 'moveRight', 6), /already assigned/)
  assert.throws(() => remapGamepadButton(changed, 'moveRight', 32), /controller button/)
  assert.deepEqual(parseGamepadBindings(JSON.stringify({ moveLeft: 6 } )).moveLeft, 6)
  assert.deepEqual(parseGamepadBindings('{"moveLeft":15}'), DEFAULT_GAMEPAD_BINDINGS)
})

test('gamepad polling supports held digital buttons and analog movement', () => {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  buttons[0] = { pressed: true, value: 1 }
  buttons[13] = { pressed: false, value: 0 }
  const actions = gamepadActions({ buttons, axes: [-0.8, 0.7] }, DEFAULT_GAMEPAD_BINDINGS)
  assert.deepEqual([...actions].sort(), ['moveLeft', 'rotateClockwise', 'softDrop'].sort())
})

const BOARD = { left: 0, width: 300 } // 30 px cells

/** Moves the finger in steps of `step` px every 16 ms; returns the actions per move. */
function drag(tracker: SwipeTracker, from: { x: number; y: number }, to: { x: number; y: number }, start: number, steps: number) {
  const out: string[][] = []
  for (let i = 1; i <= steps; i++) out.push(tracker.move({ x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps }, start + i * 16))
  return out
}

test('B-044: a slow drag moves the piece while the finger moves, one column or row per cell', () => {
  const sideways = new SwipeTracker({ x: 150, y: 100 }, 0, BOARD)
  const moves = drag(sideways, { x: 150, y: 100 }, { x: 60, y: 104 }, 0, 30).flat()
  assert.deepEqual(moves, ['moveLeft', 'moveLeft', 'moveLeft'], 'three cells left while dragging')
  assert.deepEqual(sideways.move({ x: 120, y: 104 }, 600), ['moveRight', 'moveRight'], 'dragging back follows the finger back')
  assert.deepEqual(sideways.end({ x: 120, y: 104 }, 900), [], 'a slow release adds nothing')
  const down = new SwipeTracker({ x: 150, y: 100 }, 0, BOARD)
  const firstMoves = drag(down, { x: 150, y: 100 }, { x: 150, y: 130 }, 0, 10)
  assert.ok(firstMoves.flat().includes('softDrop'), 'the first row comes before the finger is lifted')
  assert.deepEqual(drag(down, { x: 150, y: 130 }, { x: 165, y: 220 }, 160, 30).flat(), ['softDrop', 'softDrop', 'softDrop'], 'the swipe stays down once it is down (sideways drift ignored)')
  assert.deepEqual(down.move({ x: 150, y: 150 }, 800), [], 'moving back up does not lift the piece')
})

test('B-044: a flick at release sends the piece all the way', () => {
  const down = new SwipeTracker({ x: 150, y: 100 }, 0, BOARD)
  drag(down, { x: 150, y: 100 }, { x: 150, y: 160 }, 0, 4)
  assert.deepEqual(down.end({ x: 150, y: 180 }, 80).slice(-1), ['hardDrop'])
  const right = new SwipeTracker({ x: 150, y: 100 }, 0, BOARD)
  drag(right, { x: 150, y: 100 }, { x: 210, y: 100 }, 0, 4)
  const flick = right.end({ x: 230, y: 100 }, 80)
  assert.equal(flick.filter(action => action === 'moveRight').length >= 10, true, 'a sideways flick moves as far as the piece can go')
  const up = new SwipeTracker({ x: 150, y: 300 }, 0, BOARD)
  drag(up, { x: 150, y: 300 }, { x: 150, y: 200 }, 0, 40)
  assert.deepEqual(up.end({ x: 150, y: 200 }, 1000), ['hardDrop'], 'a long upward swipe still hard drops')
})

test('B-057: a drag that starts upward and then goes sideways moves the piece and does not hard drop', () => {
  // The owner's case: right after a swipe-up hard drop, a quick thumb arcs up before going left.
  const arc = new SwipeTracker({ x: 200, y: 500 }, 0, BOARD)
  const out = [arc.move({ x: 190, y: 478 }, 30)]
  for (let i = 1; i <= 8; i++) out.push(arc.move({ x: 190 - i * 15, y: 470 }, 30 + i * 12))
  const moves = out.flat()
  assert.ok(moves.length >= 3 && moves.every(action => action === 'moveLeft'), `the piece follows the finger left: ${moves}`)
  assert.equal(arc.end({ x: 70, y: 420 }, 140).includes('hardDrop'), false, 'releasing does not hard drop')
  const up = new SwipeTracker({ x: 150, y: 300 }, 0, BOARD)
  drag(up, { x: 150, y: 300 }, { x: 160, y: 200 }, 0, 6)
  assert.deepEqual(up.end({ x: 162, y: 190 }, 110), ['hardDrop'], 'a mostly upward flick still hard drops')
})

test('B-044: a tap rotates by board half, and nothing happens after the piece has locked', () => {
  assert.deepEqual(new SwipeTracker({ x: 50, y: 300 }, 0, BOARD).end({ x: 52, y: 301 }, 90), ['rotateCounterclockwise'])
  assert.deepEqual(new SwipeTracker({ x: 250, y: 300 }, 0, BOARD).end({ x: 251, y: 302 }, 90), ['rotateClockwise'])
  const down = new SwipeTracker({ x: 150, y: 100 }, 0, BOARD)
  drag(down, { x: 150, y: 100 }, { x: 150, y: 160 }, 0, 10)
  down.stop()
  assert.deepEqual(down.move({ x: 150, y: 250 }, 400), [])
  assert.deepEqual(down.end({ x: 150, y: 300 }, 420), [], 'no flick for the next piece either')
})
