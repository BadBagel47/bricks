import { SOUND_SET_NAMES } from './audio/effects.ts'
import type { SoundSet } from './audio/effects.ts'
import { DEFAULT_RULES_CHOICE, parseRulesChoice } from './play-rules.ts'
import type { RulesChoice, RulesPreset } from './play-rules.ts'
import type { BlockColors } from './ui/level-palettes.ts'
import { hardDropAllowed, parseDropMode } from './input/drop-mode.ts'
import type { DropMode } from './input/drop-mode.ts'
import type { RepeatDelay, RepeatSpeed } from './input/repeat.ts'
import { parseCustomLayout } from './ui/custom-layout.ts'
import type { CustomLayout } from './ui/custom-layout.ts'
export interface PersonalSettings {
  readonly version: 1
  /** Kept in step with dropMode (true unless dropMode is 'drop'); the engine and older code read it. */
  readonly hardDropEnabled: boolean
  /** F-034: Drop / Hard Drop / Both for every kind of control. */
  readonly dropMode: DropMode
  readonly musicEnabled: boolean
  readonly musicVolume: number
  readonly effectsEnabled: boolean
  readonly effectsVolume: number
  /** F-094: touch buttons shown ('dpad') or hidden ('swipe'); swiping works either way. Kept as stored before F-094. */
  readonly mobileControlMethod: 'dpad' | 'swipe'
  readonly touchButtonSize: number
  readonly leftHandedControls: boolean
  /** F-023: one rotate button (clockwise) or two (counterclockwise and clockwise). */
  readonly rotateButtons: 'one' | 'two'
  /* F-059 (2026-11-21): the Row layout is gone; every player uses Split. Old touchLayout values are ignored. */
  /** F-060 (owner test, 2026-11-20): with Split and two rotate buttons, Hold sits below the orange
   *  rotate button ('bottom') or in the free top corner above the other one ('top'); Top is the default since F-067. */
  readonly holdPlacement: 'bottom' | 'top'
  /** F-067: 2 once Hold was saved after Top became the default; earlier saves move to Top once. */
  readonly holdPlacementVersion: 2
  /** F-056: held buttons (touch, keyboard, controller): wait before repeating, and sideways repeat speed. */
  readonly repeatDelay: RepeatDelay
  readonly repeatSpeed: RepeatSpeed
  /** F-061: the player's own touch-control layout (1 Player, portrait); null is the standard layout. */
  readonly customLayout: CustomLayout | null
  readonly hideTouchControlsWhenController: boolean
  readonly blockColors: BlockColors
  /** F-078: which move, rotate and hard drop sounds play. */
  readonly soundSet: SoundSet
  /** Menu and screen transitions, switches, dialogs (F-021). */
  /** Line clears, landing and level-up effects on the board (F-022). */
}

/** F-100: 1 Player's modes: Endless (the game as before), Blitz (two minutes) and Rising (grey rows rise). */
export type SoloMode = 'endless' | 'blitz' | 'rising' | 'zen'
/** F-106: Zen is a calm fourth mode without High Scores. */
export const SOLO_MODES: readonly SoloMode[] = ['endless', 'blitz', 'rising', 'zen']
export const LISTED_SOLO_MODES: readonly SoloMode[] = ['endless', 'blitz', 'rising']
/** F-102: Blitz's minutes and Rising's pace, chosen on the start screen; each has its own High Scores list. */
export const BLITZ_MINUTES = [2, 3, 5] as const
export type BlitzMinutes = (typeof BLITZ_MINUTES)[number]
export const RISING_PACES = ['slow', 'normal', 'fast'] as const
export type RisingPaceChoice = (typeof RISING_PACES)[number]
/** The list a run belongs to: Endless has one; Blitz one per time ("2", "3", "5"); Rising one per pace. */
export function soloOption(mode: SoloMode, settings: Pick<SinglePlayerSettings, 'blitzMinutes' | 'risingPace'>): string {
  return mode === 'blitz' ? String(settings.blitzMinutes) : mode === 'rising' ? settings.risingPace : ''
}
const DEFAULT_OPTION: Record<SoloMode, string> = { endless: '', blitz: '2', rising: 'normal', zen: '' }

export interface SinglePlayerSettings {
  readonly version: 1
  readonly startLevel: number
  /** F-046: Classic / Modern / Custom; Hold and the ghost piece are part of the rules (F-055). */
  readonly rules: RulesChoice
  readonly mode: SoloMode
  readonly blitzMinutes: BlitzMinutes
  readonly risingPace: RisingPaceChoice
}

export interface HighscoreRecord {
  readonly id: string
  readonly username: string
  readonly score: number
  readonly level: number
  readonly lines: number
  readonly achievedAt: string
  /** F-046: the rules the score was played with; scores from before the rules are Classic. */
  readonly rules: RulesPreset
  /** F-100: the mode (scores from before the modes are Endless), and in Rising the frames survived (60 a second). */
  readonly mode: SoloMode
  readonly frames?: number
  /** F-102: Blitz's minutes or Rising's pace (scores from before the choice are 2 minutes and Normal). */
  readonly option: string
}

export interface HighscoreResult {
  readonly records: readonly HighscoreRecord[]
  readonly rank: number | null
  readonly isNewRecord: boolean
}

export const DEFAULT_PERSONAL_SETTINGS: PersonalSettings = {
  version: 1, hardDropEnabled: true, dropMode: 'both', musicEnabled: true, musicVolume: 70, effectsEnabled: true, effectsVolume: 70,
  mobileControlMethod: 'dpad', touchButtonSize: 56, leftHandedControls: false, rotateButtons: 'two', holdPlacement: 'top', holdPlacementVersion: 2, repeatDelay: 'normal', repeatSpeed: 'normal', customLayout: null, hideTouchControlsWhenController: true,
  // Owner, 2026-12-09: new players start with Vivid; a saved choice (Retro included) is kept.
  blockColors: 'classic',
  soundSet: 'original',
}
export const DEFAULT_SINGLE_PLAYER_SETTINGS: SinglePlayerSettings = { version: 1, startLevel: 0, rules: DEFAULT_RULES_CHOICE, mode: 'endless', blitzMinutes: 2, risingPace: 'normal' }

function parseObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch {
    return null
  }
}

export function parsePersonalSettings(raw: string | null): PersonalSettings {
  const value = parseObject(raw)
  const volume = (key: string, fallback: number) => typeof value?.[key] === 'number' && Number.isInteger(value[key]) && (value[key] as number) >= 0 && (value[key] as number) <= 100 ? value[key] as number : fallback
  return {
    version: 1,
    hardDropEnabled: hardDropAllowed(parseDropMode(value?.dropMode, value?.hardDropEnabled)),
    dropMode: parseDropMode(value?.dropMode, value?.hardDropEnabled),
    musicEnabled: typeof value?.musicEnabled === 'boolean' ? value.musicEnabled : true,
    musicVolume: volume('musicVolume', 70),
    effectsEnabled: typeof value?.effectsEnabled === 'boolean' ? value.effectsEnabled : true,
    effectsVolume: volume('effectsVolume', 70),
    mobileControlMethod: value?.mobileControlMethod === 'swipe' ? 'swipe' : 'dpad',
    touchButtonSize: typeof value?.touchButtonSize === 'number' && Number.isInteger(value.touchButtonSize) && value.touchButtonSize >= 44 && value.touchButtonSize <= 72 ? value.touchButtonSize : 56,
    leftHandedControls: typeof value?.leftHandedControls === 'boolean' ? value.leftHandedControls : false,
    rotateButtons: value?.rotateButtons === 'one' ? 'one' : 'two',
    holdPlacement: value?.holdPlacementVersion === 2 && value?.holdPlacement === 'bottom' ? 'bottom' : 'top',
    holdPlacementVersion: 2,
    repeatDelay: value?.repeatDelay === 'short' || value?.repeatDelay === 'long' ? value.repeatDelay : 'normal',
    repeatSpeed: value?.repeatSpeed === 'slow' || value?.repeatSpeed === 'fast' ? value.repeatSpeed : 'normal',
    customLayout: parseCustomLayout(value?.customLayout),
    hideTouchControlsWhenController: typeof value?.hideTouchControlsWhenController === 'boolean' ? value.hideTouchControlsWhenController : true,
    blockColors: value?.blockColors === 'level' || value?.blockColors === 'classic' || value?.blockColors === 'tones' ? value.blockColors : DEFAULT_PERSONAL_SETTINGS.blockColors,
    soundSet: SOUND_SET_NAMES.find(name => name === value?.soundSet) ?? 'original',
  }
}

export function parseSinglePlayerSettings(raw: string | null): SinglePlayerSettings {
  const value = parseObject(raw)
  const startLevel = value?.startLevel
  return {
    version: 1,
    startLevel: typeof startLevel === 'number' && Number.isInteger(startLevel) && startLevel >= 0 && startLevel <= 19 ? startLevel : 0,
    rules: parseRulesChoice(value?.rules),
    mode: SOLO_MODES.includes(value?.mode as SoloMode) ? value!.mode as SoloMode : 'endless',
    blitzMinutes: BLITZ_MINUTES.includes(value?.blitzMinutes as BlitzMinutes) ? value!.blitzMinutes as BlitzMinutes : 2,
    risingPace: RISING_PACES.includes(value?.risingPace as RisingPaceChoice) ? value!.risingPace as RisingPaceChoice : 'normal',
  }
}

export function parseHighscores(raw: string | null): HighscoreRecord[] {
  const value = parseObject(raw)
  if (value?.version !== 1 || !Array.isArray(value.records)) return []
  const valid = value.records.flatMap((item): HighscoreRecord[] => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || !record.id || typeof record.username !== 'string' || !record.username.trim()) return []
    if (![record.score, record.level, record.lines].every((number) => typeof number === 'number' && Number.isSafeInteger(number) && number >= 0)) return []
    if (typeof record.achievedAt !== 'string' || !Number.isFinite(Date.parse(record.achievedAt))) return []
    const mode = SOLO_MODES.includes(record.mode as SoloMode) ? record.mode as SoloMode : 'endless'
    const frames = record.frames
    if (mode === 'rising' && !(typeof frames === 'number' && Number.isSafeInteger(frames) && frames > 0)) return []
    return [{ id: record.id, username: record.username, score: record.score as number, level: record.level as number, lines: record.lines as number, achievedAt: new Date(record.achievedAt).toISOString(), rules: record.rules === 'modern' || record.rules === 'custom' ? record.rules : 'classic', mode, ...(mode === 'rising' ? { frames: frames as number } : {}), option: validOption(mode, record.option) }]
  })
  const unique = new Map<string, HighscoreRecord>()
  // Games that end without points are not highscores (B-007); older saves may still contain them. Rising counts time.
  for (const record of valid) if (counts(record) && !unique.has(record.id)) unique.set(record.id, record)
  return topPerMode([...unique.values()])
}

export function serializeHighscores(records: readonly HighscoreRecord[]): string {
  return JSON.stringify({ version: 1, records: topPerMode(records) })
}

function validOption(mode: SoloMode, option: unknown): string {
  const allowed: readonly string[] = mode === 'blitz' ? BLITZ_MINUTES.map(String) : mode === 'rising' ? RISING_PACES : ['']
  return typeof option === 'string' && allowed.includes(option) ? option : DEFAULT_OPTION[mode]
}

/** F-100, F-102: the records of one list (a mode, and for Blitz and Rising one choice), best first. */
export function modeRecords(records: readonly HighscoreRecord[], mode: SoloMode, option = DEFAULT_OPTION[mode]): HighscoreRecord[] {
  return rankRecords(records.filter(record => record.mode === mode && record.option === option))
}

const counts = (record: HighscoreRecord) => record.mode === 'zen' ? false : record.mode === 'rising' ? (record.frames ?? 0) > 0 : record.score > 0
/** Ten per list, each list ranked on its own. */
function topPerMode(records: readonly HighscoreRecord[]): HighscoreRecord[] {
  const lists = LISTED_SOLO_MODES.flatMap(mode => (mode === 'blitz' ? BLITZ_MINUTES.map(String) : mode === 'rising' ? [...RISING_PACES] : ['']).map(option => [mode, option] as const))
  return lists.flatMap(([mode, option]) => modeRecords(records, mode, option).slice(0, 10))
}

export function addHighscore(records: readonly HighscoreRecord[], next: HighscoreRecord): HighscoreResult {
  const existing = records.find((record) => record.id === next.id)
  if (existing) {
    const ranked = topPerMode(records)
    return { records: ranked, rank: modeRecords(ranked, existing.mode, existing.option).findIndex((record) => record.id === next.id) + 1 || null, isNewRecord: false }
  }
  if (!counts(next)) return { records: topPerMode(records), rank: null, isNewRecord: false }
  // F-100: the rank and the record are within the run's own mode; Rising by time survived.
  const value = (record: HighscoreRecord) => record.mode === 'rising' ? record.frames ?? 0 : record.score
  const previousBest = records.filter(record => record.mode === next.mode && record.option === next.option).reduce((best, record) => Math.max(best, value(record)), -1)
  const all = topPerMode([...records, next])
  const rank = modeRecords(all, next.mode, next.option).findIndex((record) => record.id === next.id)
  return { records: all, rank: rank < 0 ? null : rank + 1, isNewRecord: value(next) > previousBest && rank === 0 }
}

function rankRecords(records: readonly HighscoreRecord[]): HighscoreRecord[] {
  const value = (record: HighscoreRecord) => record.mode === 'rising' ? record.frames ?? 0 : record.score
  return [...records].sort((a, b) => value(b) - value(a) || b.score - a.score || Date.parse(a.achievedAt) - Date.parse(b.achievedAt) || a.id.localeCompare(b.id))
}
