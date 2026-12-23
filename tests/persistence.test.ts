import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addHighscore, DEFAULT_PERSONAL_SETTINGS, DEFAULT_SINGLE_PLAYER_SETTINGS, modeRecords, parseHighscores, parsePersonalSettings, parseSinglePlayerSettings, serializeHighscores } from '../src/persistence.ts'
import type { HighscoreRecord } from '../src/persistence.ts'

function score(id: string, points: number, username = 'Player'): HighscoreRecord {
  return { id, username, score: points, level: 2, lines: 10, achievedAt: '2026-10-17T12:00:00.000Z', rules: 'classic', mode: 'endless', option: '' }
}

test('personal and single-player settings load safe defaults and validate saved values', () => {
  assert.deepEqual(parsePersonalSettings(null), DEFAULT_PERSONAL_SETTINGS)
  assert.deepEqual(parsePersonalSettings('{"hardDropEnabled":false}'), { version: 1, hardDropEnabled: false, dropMode: 'drop', musicEnabled: true, musicVolume: 70, effectsEnabled: true, effectsVolume: 70, mobileControlMethod: 'dpad', touchButtonSize: 56, leftHandedControls: false, rotateButtons: 'two', holdPlacement: 'top', holdPlacementVersion: 2, repeatDelay: 'normal', repeatSpeed: 'normal', customLayout: null, hideTouchControlsWhenController: true, blockColors: 'classic', soundSet: 'original' })
  assert.deepEqual(parsePersonalSettings('{"musicEnabled":false,"musicVolume":120,"effectsEnabled":false,"effectsVolume":25,"mobileControlMethod":"swipe","touchButtonSize":72,"leftHandedControls":true}'), { version: 1, hardDropEnabled: true, dropMode: 'both', musicEnabled: false, musicVolume: 70, effectsEnabled: false, effectsVolume: 25, mobileControlMethod: 'swipe', touchButtonSize: 72, leftHandedControls: true, rotateButtons: 'two', holdPlacement: 'top', holdPlacementVersion: 2, repeatDelay: 'normal', repeatSpeed: 'normal', customLayout: null, hideTouchControlsWhenController: true, blockColors: 'classic', soundSet: 'original' })
  assert.deepEqual(parsePersonalSettings('{"ghostPiece":true,"blockColors":"classic"}'), { ...DEFAULT_PERSONAL_SETTINGS, blockColors: 'classic' })
  assert.deepEqual(parsePersonalSettings('{"ghostPiece":"yes","blockColors":"neon"}'), DEFAULT_PERSONAL_SETTINGS)
  assert.equal(parsePersonalSettings('{"blockColors":"tones"}').blockColors, 'tones')
  // Owner, 2026-12-09: Vivid ('classic') for new players; a saved Retro ('level') stays.
  assert.equal(parsePersonalSettings('{"blockColors":"level"}').blockColors, 'level')
  // F-078: sound set, Original by default; unknown values fall back to it.
  assert.equal(parsePersonalSettings(null).soundSet, 'original')
  assert.equal(parsePersonalSettings('{"soundSet":"soft"}').soundSet, 'soft')
  assert.equal(parsePersonalSettings('{"soundSet":"loud"}').soundSet, 'original')
  assert.deepEqual(parsePersonalSettings('{"dropMode":"hard","hardDropEnabled":false}'), { ...DEFAULT_PERSONAL_SETTINGS, dropMode: 'hard', hardDropEnabled: true })
  assert.equal(parsePersonalSettings('{"rotateButtons":"one"}').rotateButtons, 'one')
  assert.equal(parsePersonalSettings('{"rotateButtons":3}').rotateButtons, 'two')
  // F-059: the Row layout is gone; a saved Row choice is ignored (everyone uses Split).
  assert.equal('touchLayout' in parsePersonalSettings('{"touchLayout":"row","touchLayoutVersion":2}'), false)
  // F-060, F-067: Top is the default; a Bottom saved before that moves to Top once, a Bottom chosen since stays.
  assert.equal(parsePersonalSettings(null).holdPlacement, 'top')
  assert.equal(parsePersonalSettings('{"holdPlacement":"bottom"}').holdPlacement, 'top')
  assert.equal(parsePersonalSettings('{"holdPlacement":"bottom","holdPlacementVersion":2}').holdPlacement, 'bottom')
  assert.equal(parsePersonalSettings('{"holdPlacement":"side","holdPlacementVersion":2}').holdPlacement, 'top')
  // F-056: key repeat choices; unknown values fall back to today's timing.
  assert.deepEqual([parsePersonalSettings('{"repeatDelay":"short","repeatSpeed":"fast"}').repeatDelay, parsePersonalSettings('{"repeatDelay":"short","repeatSpeed":"fast"}').repeatSpeed], ['short', 'fast'])
  assert.deepEqual([parsePersonalSettings('{"repeatDelay":9,"repeatSpeed":"turbo"}').repeatDelay, parsePersonalSettings('{"repeatDelay":9,"repeatSpeed":"turbo"}').repeatSpeed], ['normal', 'normal'])
  // F-048, F-049: the removed Game effects and Interface animations settings are ignored.
  assert.deepEqual(parsePersonalSettings('{"interfaceAnimations":false,"gameEffects":false}'), DEFAULT_PERSONAL_SETTINGS)
  assert.deepEqual(parsePersonalSettings('{"interfaceAnimations":"no","gameEffects":1}'), DEFAULT_PERSONAL_SETTINGS)
  // F-046: Modern by default; an old saved Hold choice gives way to the rules.
  assert.deepEqual(parseSinglePlayerSettings('{"startLevel":19,"holdEnabled":true}'), { ...DEFAULT_SINGLE_PLAYER_SETTINGS, startLevel: 19 })
  assert.equal(DEFAULT_SINGLE_PLAYER_SETTINGS.rules.preset, 'modern')
  assert.deepEqual(parseSinglePlayerSettings('{"rules":{"preset":"custom","custom":{"bag":false,"kicks":true,"lockDelay":"x"}}}').rules, { preset: 'custom', custom: { bag: false, kicks: true, lockDelay: true, threeNext: true, hold: true, ghost: true, above: true, scoring: false } })
  assert.deepEqual(parseSinglePlayerSettings('{"startLevel":20,"holdEnabled":"yes"}'), DEFAULT_SINGLE_PLAYER_SETTINGS)
})

test('highscores sort descending, preserve historical names and keep only ten', () => {
  const records = Array.from({ length: 12 }, (_, index) => score(`run-${index}`, index * 100, `Name ${index}`))
  const result = addHighscore(records, score('run-new', 550, 'Old Name'))
  assert.equal(result.records.length, 10)
  assert.deepEqual(result.records.slice(0, 3).map(({ score: points }) => points), [1100, 1000, 900])
  assert.equal(result.rank, 7)
  const serialized = serializeHighscores(result.records)
  assert.equal(parseHighscores(serialized)[6].username, 'Old Name')
  assert.equal(parseHighscores('{').length, 0)
})

test('top score is marked as a record and duplicate run IDs are not written twice', () => {
  const first = addHighscore([], score('run-1', 500))
  assert.equal(first.isNewRecord, true)
  assert.equal(first.rank, 1)
  const duplicate = addHighscore(first.records, score('run-1', 900, 'Changed Name'))
  assert.equal(duplicate.records.length, 1)
  assert.equal(duplicate.records[0].score, 500)
  assert.equal(duplicate.records[0].username, 'Player')
  assert.equal(duplicate.isNewRecord, false)
})

test('scores outside the top ten are not assigned a rank', () => {
  const topTen = Array.from({ length: 10 }, (_, index) => score(`run-${index}`, 1000 - index * 10))
  const result = addHighscore(topTen, score('run-low', 1))
  assert.equal(result.records.length, 10)
  assert.equal(result.rank, null)
  assert.equal(result.isNewRecord, false)
})

test('games without points are not recorded and old zero-point entries are dropped', () => {
  const result = addHighscore([score('run-1', 300)], score('run-zero', 0))
  assert.deepEqual(result.records.map(({ id }) => id), ['run-1'])
  assert.equal(result.rank, null)
  assert.equal(result.isNewRecord, false)
  assert.deepEqual(parseHighscores(JSON.stringify({ version: 1, records: [score('a', 0), score('b', 40)] })).map(({ id }) => id), ['b'])
})

test('F-100: 1 Player modes: the mode is remembered, each mode keeps its own ten and Rising ranks by time', () => {
  assert.equal(parseSinglePlayerSettings('{"mode":"blitz"}').mode, 'blitz')
  assert.equal(parseSinglePlayerSettings('{"mode":"sprint"}').mode, 'endless')
  const old = parseHighscores(JSON.stringify({ version: 1, records: [{ id: 'a', username: 'Kim', score: 10, level: 0, lines: 1, achievedAt: '2026-10-17T12:00:00.000Z' }] }))
  assert.equal(old[0].mode, 'endless', 'scores from before the modes are Endless')
  let records: HighscoreRecord[] = Array.from({ length: 10 }, (_, i) => score(`e${i}`, 1000 + i))
  const blitz = addHighscore(records, { ...score('b1', 5), mode: 'blitz', option: '2' })
  assert.equal(blitz.rank, 1, 'a small Blitz score leads its own list')
  assert.equal(blitz.isNewRecord, true)
  records = [...blitz.records]
  assert.equal(modeRecords(records, 'endless').length, 10, 'Endless keeps its ten')
  const slow = { ...score('r1', 9000), mode: 'rising' as const, frames: 3000, option: 'normal' }, long = { ...score('r2', 10), mode: 'rising' as const, frames: 9000, option: 'normal' }
  records = [...addHighscore(addHighscore(records, slow).records, long).records]
  assert.deepEqual(modeRecords(records, 'rising').map(record => record.id), ['r2', 'r1'], 'Rising: time survived first, not points')
  assert.deepEqual(parseHighscores(serializeHighscores(records)).length, 13)
  assert.equal(parseHighscores(JSON.stringify({ version: 1, records: [{ ...score('x', 5), mode: 'rising' }] })).length, 0, 'a Rising score needs its time')
})

test('F-102: Blitz time and Rising pace: remembered, old scores are 2 minutes and Normal, and each choice keeps its own list', () => {
  assert.deepEqual([parseSinglePlayerSettings('{"blitzMinutes":5,"risingPace":"fast"}').blitzMinutes, parseSinglePlayerSettings('{"blitzMinutes":5,"risingPace":"fast"}').risingPace], [5, 'fast'])
  assert.deepEqual([parseSinglePlayerSettings('{"blitzMinutes":4,"risingPace":"quick"}').blitzMinutes, parseSinglePlayerSettings('{"blitzMinutes":4,"risingPace":"quick"}').risingPace], [2, 'normal'])
  const old = parseHighscores(JSON.stringify({ version: 1, records: [{ ...score('b', 50), mode: 'blitz', option: undefined }, { ...score('r', 5), mode: 'rising', frames: 600, option: undefined }] }))
  assert.deepEqual(old.map(record => record.option), ['2', 'normal'])
  let records: HighscoreRecord[] = [...old]
  const three = addHighscore(records, { ...score('b3', 10), mode: 'blitz', option: '3' })
  assert.equal(three.rank, 1, 'the 3-minute list starts with this run')
  assert.equal(three.isNewRecord, true, 'a record for its own list, though a 2-minute score is higher')
  records = [...three.records]
  assert.deepEqual(modeRecords(records, 'blitz', '2').map(record => record.id), ['b'])
  assert.deepEqual(modeRecords(records, 'blitz', '3').map(record => record.id), ['b3'])
  assert.equal(parseHighscores(serializeHighscores(records)).length, 3)
})

test('F-106: Zen keeps no High Scores', () => {
  const zen = addHighscore([], { ...score('z', 900), mode: 'zen', option: '' })
  assert.equal(zen.rank, null)
  assert.equal(zen.records.length, 0)
  assert.equal(parseSinglePlayerSettings('{"mode":"zen"}').mode, 'zen')
})
