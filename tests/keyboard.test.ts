import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actionForCode, clearSecondKey, DEFAULT_BINDINGS, isRepeatable, keyLabel, parseBindings, remapKey } from '../src/input/keyboard.ts'

test('default controls map movement, rotation, drop, hold and pause', () => {
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'ArrowLeft'), 'moveLeft')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'KeyX'), 'rotateClockwise')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'Space'), 'hardDrop')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'unknown'), undefined)
})

test('key remapping is immutable and prevents conflicting or reserved keys', () => {
  const changed = remapKey(DEFAULT_BINDINGS, 'moveLeft', 'KeyA')
  assert.equal(changed.moveLeft, 'KeyA')
  assert.equal(DEFAULT_BINDINGS.moveLeft, 'ArrowLeft')
  assert.throws(() => remapKey(changed, 'moveRight', 'KeyA'), /already assigned/)
  assert.throws(() => remapKey(changed, 'moveRight', 'Escape'), /usable key/)
})

test('control storage parsing tolerates missing, malformed and conflicting data', () => {
  assert.deepEqual(parseBindings(null), DEFAULT_BINDINGS)
  assert.deepEqual(parseBindings('{'), DEFAULT_BINDINGS)
  const parsed = parseBindings('{"moveLeft":"KeyA","moveRight":"KeyA"}')
  assert.deepEqual(parsed, DEFAULT_BINDINGS)
  assert.deepEqual(parseBindings('{"moveLeft":"ArrowRight"}'), DEFAULT_BINDINGS)
  const swapped = { ...DEFAULT_BINDINGS, moveLeft: 'ArrowRight', moveRight: 'ArrowLeft' }
  assert.deepEqual(parseBindings(JSON.stringify(swapped)), swapped)
})

test('only movement and soft drop repeat while held', () => {
  assert.equal(isRepeatable('moveLeft'), true)
  assert.equal(isRepeatable('softDrop'), true)
  assert.equal(isRepeatable('hardDrop'), false)
  assert.equal(keyLabel('ArrowLeft'), '←')
  assert.equal(keyLabel('KeyZ'), 'Z')
})

test('F-065: second keys: ↑ and Shift by default, either Shift works, conflicts are refused', () => {
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'ArrowUp'), 'rotateClockwise')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'ShiftLeft'), 'hold')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'ShiftRight'), 'hold')
  assert.equal(actionForCode(DEFAULT_BINDINGS, 'KeyX'), 'rotateClockwise', 'the first key still works')
  const withA = remapKey(DEFAULT_BINDINGS, 'moveLeft', 'KeyA', 1)
  assert.equal(actionForCode(withA, 'KeyA'), 'moveLeft')
  assert.throws(() => remapKey(withA, 'moveRight', 'KeyA', 1), /already assigned to move left/)
  assert.throws(() => remapKey(withA, 'moveLeft', 'ArrowLeft', 1), /already assigned/, 'the same key twice for one action')
  assert.equal(actionForCode(clearSecondKey(withA, 'moveLeft'), 'KeyA'), undefined)
})

test('F-065: saved keys from before second keys get ↑ and Shift only where free; saved second keys are kept', () => {
  const old = parseBindings(JSON.stringify({ ...Object.fromEntries(Object.entries(DEFAULT_BINDINGS).filter(([k]) => k !== 'second')), hardDrop: 'ArrowUp' }))
  assert.equal(old.hardDrop, 'ArrowUp', 'own choices are kept')
  assert.equal(old.second.rotateClockwise, null, '↑ is taken, so it is not added')
  assert.equal(old.second.hold, 'ShiftLeft')
  const saved = parseBindings(JSON.stringify({ ...DEFAULT_BINDINGS, second: { ...DEFAULT_BINDINGS.second, rotateClockwise: null, moveLeft: 'KeyA' } }))
  assert.equal(saved.second.rotateClockwise, null, 'a removed second key stays removed')
  assert.equal(saved.second.moveLeft, 'KeyA')
  const clash = parseBindings(JSON.stringify({ ...DEFAULT_BINDINGS, second: { ...DEFAULT_BINDINGS.second, moveLeft: 'KeyX' } }))
  assert.equal(clash.second.moveLeft, null, 'a second key that clashes with a first key is dropped')
  assert.equal(keyLabel('ShiftLeft'), 'Shift')
})
