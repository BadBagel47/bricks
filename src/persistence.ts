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

export interface SinglePlayerSettings {
  readonly version: 1
  readonly startLevel: number
  /** F-046: Classic / Modern / Custom; Hold and the ghost piece are part of the rules (F-055). */
  readonly rules: RulesChoice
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
export const DEFAULT_SINGLE_PLAYER_SETTINGS: SinglePlayerSettings = { version: 1, startLevel: 0, rules: DEFAULT_RULES_CHOICE }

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
    return [{ id: record.id, username: record.username, score: record.score as number, level: record.level as number, lines: record.lines as number, achievedAt: new Date(record.achievedAt).toISOString(), rules: record.rules === 'modern' || record.rules === 'custom' ? record.rules : 'classic' }]
  })
  const unique = new Map<string, HighscoreRecord>()
  // Games that end without points are not highscores (B-007); older saves may still contain them.
  for (const record of valid) if (record.score > 0 && !unique.has(record.id)) unique.set(record.id, record)
  return rankRecords([...unique.values()]).slice(0, 10)
}

export function serializeHighscores(records: readonly HighscoreRecord[]): string {
  return JSON.stringify({ version: 1, records: rankRecords(records).slice(0, 10) })
}

export function addHighscore(records: readonly HighscoreRecord[], next: HighscoreRecord): HighscoreResult {
  const existing = records.find((record) => record.id === next.id)
  if (existing) {
    const ranked = rankRecords(records).slice(0, 10)
    return { records: ranked, rank: ranked.findIndex((record) => record.id === next.id) + 1 || null, isNewRecord: false }
  }
  if (next.score <= 0) return { records: rankRecords(records).slice(0, 10), rank: null, isNewRecord: false }
  const previousBest = records.reduce((best, record) => Math.max(best, record.score), -1)
  const ranked = rankRecords([...records, next]).slice(0, 10)
  const rank = ranked.findIndex((record) => record.id === next.id)
  return { records: ranked, rank: rank < 0 ? null : rank + 1, isNewRecord: next.score > previousBest && rank === 0 }
}

function rankRecords(records: readonly HighscoreRecord[]): HighscoreRecord[] {
  return [...records].sort((a, b) => b.score - a.score || Date.parse(a.achievedAt) - Date.parse(b.achievedAt) || a.id.localeCompare(b.id))
}
