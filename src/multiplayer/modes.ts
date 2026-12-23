import { battleOutcome } from '../engine/battle.ts'
import type { BattleGame, MatchOptions } from '../engine/battle.ts'
import type { GameState, Transition } from '../engine/types.ts'
import type { NetMode, NetSettings, RisingPace } from '../net/protocol.ts'

/**
 * F-100: the five 2 Players modes. Battle and Score Duel as before; Race (first to clear the line
 * target), Blitz (most points when the time runs out) and Rising (a grey row rises for both every few
 * seconds; the one who lasts longer wins). Every mode except Score Duel runs on the shared 60 Hz match
 * clock, so frames decide timing exactly on both devices.
 */
export const MODE_LABEL: Record<NetMode, string> = { battle: 'Battle', 'score-duel': 'Score Duel', race: 'Race', blitz: 'Blitz', rising: 'Rising' }

export const FRAMES_PER_SECOND = 60

/** Modes played on the shared frame clock (all but Score Duel). */
export function framedMode(mode: NetMode): boolean { return mode !== 'score-duel' }
/** Modes where the first player out ends the match for both (B-065). */
export function survivalMode(mode: NetMode): boolean { return mode === 'battle' || mode === 'rising' }

/**
 * Seconds before Rising's first row; later rows come a little sooner each time, down to the pace's floor.
 * F-105 (owner: too hard even on Slow): first rows after 12/8/5 s, never sooner than 4/2.5/1.5 s, each 1.5 % sooner
 * (at first 8/5/3 s, 1.5 s and 2 %); rows come in runs of six sharing their hole, and clears of 2+ lines cancel waiting rows.
 */
export const RISING_START: Record<RisingPace, number> = { slow: 12, normal: 8, fast: 5 }
const RISING_FLOOR: Record<RisingPace, number> = { slow: 4, normal: 2.5, fast: 1.5 }
const RISING_SPEEDUP = 0.985
export const RISING_HOLE_RUN = 6

/** Frames from the start until row `n` (1-based) rises in Rising. */
export function risingFrame(n: number, pace: RisingPace): number {
  let seconds = 0
  for (let i = 0; i < n; i++) seconds += Math.max(RISING_FLOOR[pace], RISING_START[pace] * RISING_SPEEDUP ** i)
  return Math.round(seconds * FRAMES_PER_SECOND)
}

/** Blitz's length in frames. */
export function blitzFrames(minutes: NetSettings['minutes']): number { return minutes * 60 * FRAMES_PER_SECOND }

export interface ModeFinal { readonly score: number; readonly lines: number; readonly frame: number | null }

/**
 * Who won, from both players' finals (null until enough is known). Race: a player who reached the
 * target beats one who did not; if both did, the earlier finish wins; if neither did, the one still
 * playing outlasted the one who topped out.
 */
export function modeOutcome(settings: Pick<NetSettings, 'mode' | 'target'>, own: ModeFinal, other: ModeFinal): 'win' | 'loss' | 'draw' | null {
  if (settings.mode === 'score-duel' || settings.mode === 'blitz') return own.score > other.score ? 'win' : own.score < other.score ? 'loss' : 'draw'
  if (own.frame === null || other.frame === null) return null
  if (settings.mode === 'race') {
    const ownReached = own.lines >= settings.target, otherReached = other.lines >= settings.target
    if (ownReached !== otherReached) return ownReached ? 'win' : 'loss'
    if (ownReached) return own.frame < other.frame ? 'win' : own.frame > other.frame ? 'loss' : 'draw'
  }
  return battleOutcome(own.frame, other.frame)
}

/** Survival time as m:ss.s from 60 Hz frames. */
export function survivalTime(frame: number): string {
  // B-071: whole tenths reached (59.97 s showed as "0:60.0"), so the gap below matches the times shown.
  const tenths = Math.floor(Math.max(0, frame) / 6), seconds = Math.floor(tenths / 10)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${tenths % 10}`
}

/** B-071: how much longer one board lasted, in the tenths shown; under a tenth is said as such. */
export function survivalGap(a: number, b: number): string {
  const tenths = Math.abs(Math.floor(Math.max(0, a) / 6) - Math.floor(Math.max(0, b) / 6))
  return tenths ? `${(tenths / 10).toFixed(1)}\u00a0s` : 'less than 0.1\u00a0s'
}

/** B-072: time played or survived as "1:42", in whole seconds reached (a count-up never shows a second early). */
export function elapsedText(frames: number): string {
  return clockText(Math.floor(Math.max(0, frames) / FRAMES_PER_SECOND) * FRAMES_PER_SECOND)
}

/** "1:42" from frames (rounded up, so a countdown shows 0:00 only at the end). */
export function clockText(frames: number): string {
  const seconds = Math.max(0, Math.ceil(frames / FRAMES_PER_SECOND))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** The frame-clocked game's options for a mode (Score Duel has none: it is not frame-clocked). */
export function matchOptions(settings: Pick<NetSettings, 'mode' | 'target' | 'minutes' | 'pace'>): MatchOptions {
  switch (settings.mode) {
    case 'race': return { outgoing: false, targetLines: settings.target }
    case 'blitz': return { outgoing: false, endFrame: blitzFrames(settings.minutes) }
    case 'rising': return { outgoing: false, riseAt: n => risingFrame(n, settings.pace), holeRun: RISING_HOLE_RUN }
    default: return {}
  }
}

/** The external screen's format (v1) knows Battle and Score Duel; the new modes map to the nearer one. */
export function feedMode(mode: NetMode): 'battle' | 'score-duel' {
  return mode === 'score-duel' || mode === 'blitz' ? 'score-duel' : 'battle'
}

/** F-100 run B, F-102: 1 Player's Blitz time and Rising pace are chosen on the start screen (2 minutes and Normal by default). */
export function soloOptions(mode: 'endless' | 'blitz' | 'rising', choice: { blitzMinutes: 2 | 3 | 5; risingPace: RisingPace } = { blitzMinutes: 2, risingPace: 'normal' }): MatchOptions {
  if (mode === 'blitz') return { outgoing: false, endFrame: blitzFrames(choice.blitzMinutes) }
  if (mode === 'rising') return { outgoing: false, riseAt: n => risingFrame(n, choice.risingPace), holeRun: RISING_HOLE_RUN }
  return { outgoing: false }
}

/**
 * B-067: Blitz's time-up ends the game without engine events, and the match screen redraws only on events;
 * the time-up gets a game-over event so the screen shows the end (and its sound plays), as 1 Player does.
 */
export function withTimeUp(game: Pick<BattleGame, 'ending'> | null, previous: GameState, next: Transition): Transition {
  if (game?.ending !== 'time' || previous.status !== 'playing' || next.state.status !== 'gameOver' || next.events.some(event => event.type === 'gameOver')) return next
  return { ...next, events: [...next.events, { type: 'gameOver' }] }
}
