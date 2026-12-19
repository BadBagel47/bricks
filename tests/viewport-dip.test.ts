import assert from 'node:assert/strict'
import test from 'node:test'
import { DIP_HOLD_MS, DIP_MAX_PX, ViewportDip } from '../src/ui/viewport-dip.ts'

test('B-064: a short, small drop in height is held and let go when the height comes back', () => {
  const dip = new ViewportDip()
  assert.equal(dip.update(412, 855, 0), 0)
  assert.equal(dip.update(412, 831, 100), 24, 'Android shows its bars: 24 px are added back')
  assert.equal(dip.releaseIn(100), DIP_HOLD_MS)
  assert.equal(dip.update(412, 831, 2000), 24)
  assert.equal(dip.update(412, 855, 2600), 0, 'the bars hide')
  assert.equal(dip.releaseIn(2600), null)
})

test('B-064: a drop that lasts, a large drop or a new width is followed', () => {
  const dip = new ViewportDip()
  dip.update(412, 855, 0)
  assert.equal(dip.update(412, 831, 0), 24)
  assert.equal(dip.update(412, 831, DIP_HOLD_MS), 0, 'after the hold the screens follow')
  assert.equal(dip.update(412, 820, DIP_HOLD_MS + 1), 11, 'a further small drop is held from the new height')
  assert.equal(dip.update(412, 820 - DIP_MAX_PX - 1, DIP_HOLD_MS + 2), 0, 'split screen or a keyboard is followed at once')
  assert.equal(dip.update(915, 400, DIP_HOLD_MS + 3), 0, 'turning the phone is followed at once')
  assert.equal(dip.update(915, 380, DIP_HOLD_MS + 4), 20)
  assert.equal(dip.update(900, 380, DIP_HOLD_MS + 5), 0, 'a new width is followed at once')
})
