import type { GameSnapshot } from './game-snapshot.ts'
import { framedMode, modeOutcome } from './modes.ts'
import type { NetMode } from '../net/protocol.ts'

export type FinalBoard = Pick<GameSnapshot, 'status' | 'score' | 'level' | 'lines'>
export interface ResultPlayer {
  uid: string
  name: string
  score: number
  level: number
  lines: number
  outcome: 'win' | 'loss' | 'draw'
  battle?: { frame: number; sent: number; received: number; applied: number; cancelled: number }
}
export interface MatchResult {
  version: 1
  id: string
  mode: NetMode
  /** F-100 Race only: the line target. */
  goal?: 20 | 40
  roomCode: string
  epoch: number
  playedAt: string
  players: [ResultPlayer, ResultPlayer]
}

export const RESULT_STORAGE_KEY = 'bricks.multiplayer-results.v1'
export const RESULTS_CHANGED = 'bricks-results-changed'
type ResultStorage = Pick<Storage, 'getItem' | 'setItem'>
const number = (n: unknown, max = 1000000000) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max
export function validResult(value: unknown): value is MatchResult {
  const r = value as MatchResult
  const race = r?.mode === 'race'
  if (!r || Object.keys(r).length !== (race ? 8 : 7) || (race ? r.goal !== 20 && r.goal !== 40 : r.goal !== undefined) || r.version !== 1 || !/^[a-f0-9]{32}$/.test(r.id) || !['score-duel', 'battle', 'race', 'blitz', 'rising'].includes(r.mode) || !/^[A-HJ-NP-Z2-9]{4,8}$/.test(r.roomCode) || !number(r.epoch) || r.epoch < 1 || typeof r.playedAt !== 'string' || !Number.isFinite(Date.parse(r.playedAt)) || !Array.isArray(r.players) || r.players.length !== 2) return false
  for (const p of r.players) {
    // Every mode but Score Duel keeps the frame clock's numbers (F-100).
    const framed = framedMode(r.mode)
    if (!p || Object.keys(p).length !== (framed ? 7 : 6) || typeof p.uid !== 'string' || !p.uid || p.uid.length > 128 || typeof p.name !== 'string' || p.name.trim().length < 2 || p.name.length > 16 || ![p.score, p.level, p.lines].every(n => number(n)) || !['win', 'loss', 'draw'].includes(p.outcome)) return false
    if (framed) {
      const b = p.battle
      if (!b || Object.keys(b).length !== 5 || ![b.frame, b.sent, b.received, b.applied, b.cancelled].every(n => number(n)) || b.applied + b.cancelled > b.received) return false
    } else if (p.battle !== undefined) return false
  }
  const [a, b] = r.players
  if (a.uid === b.uid) return false
  const final = (p: ResultPlayer) => ({ score: p.score, lines: p.lines, frame: p.battle?.frame ?? null })
  const outcome = modeOutcome({ mode: r.mode, target: r.goal ?? 40 }, final(a), final(b))
  return a.outcome === outcome && b.outcome === (outcome === 'win' ? 'loss' : outcome === 'loss' ? 'win' : 'draw')
}
export function parseResults(raw: string | null): MatchResult[] {
  try {
    const data = JSON.parse(raw ?? 'null')
    if (data?.version !== 1 || !Array.isArray(data.matches)) return []
    const unique = new Map<string, MatchResult>()
    for (const match of data.matches) if (validResult(match) && !unique.has(match.id)) unique.set(match.id, { ...match, playedAt: new Date(match.playedAt).toISOString() })
    return [...unique.values()]
  } catch { return [] }
}
export function readResults(storage: ResultStorage = localStorage) { return parseResults(storage.getItem(RESULT_STORAGE_KEY)) }
export async function recordResult(result: MatchResult, storage: ResultStorage = localStorage): Promise<void> {
  if (!validResult(result)) throw new Error('Invalid completed match')
  const save = () => {
    const raw = storage.getItem(RESULT_STORAGE_KEY)
    if (raw !== null) { const envelope = JSON.parse(raw); if (envelope?.version !== 1 || !Array.isArray(envelope.matches)) throw new Error('Unsupported results storage') }
    const matches = parseResults(raw)
    if (!matches.some(match => match.id === result.id)) storage.setItem(RESULT_STORAGE_KEY, JSON.stringify({ version: 1, matches: [...matches, result] }))
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(RESULTS_CHANGED))
  }
  if (typeof navigator !== 'undefined' && navigator.locks) {
    // Release the lock before surfacing storage errors (also avoids Node's lock rejection bug).
    const failure = await navigator.locks.request(RESULT_STORAGE_KEY, () => { try { save(); return null } catch (error) { return { error } } })
    if (failure) throw failure.error
  } else save()
}

/** Points tables (Score Duel, and since F-100 Blitz): each player's result per match, highest first. */
export function duelHighscores(matches: readonly MatchResult[], mode: NetMode = 'score-duel') {
  return matches.filter(m => m.mode === mode).flatMap(m => m.players.map(p => ({ ...p, id: `${m.id}:${p.uid}`, playedAt: m.playedAt })))
    .sort((a, b) => b.score - a.score || Date.parse(a.playedAt) - Date.parse(b.playedAt) || a.id.localeCompare(b.id)).slice(0, 10)
}
/** Wins tables (Battle, and since F-100 Race and Rising): players by wins, then win rate and points. */
export function battleHighscores(matches: readonly MatchResult[], mode: NetMode = 'battle') {
  const players = new Map<string, { uid: string; name: string; date: string; wins: number; played: number; draws: number; score: number; lines: number; sent: number }>()
  for (const match of matches.filter(m => m.mode === mode)) for (const p of match.players) {
    const entry = players.get(p.uid) ?? { uid: p.uid, name: p.name, date: '', wins: 0, played: 0, draws: 0, score: 0, lines: 0, sent: 0 }
    entry.wins += Number(p.outcome === 'win'); entry.draws += Number(p.outcome === 'draw'); entry.played++; entry.score += p.score; entry.lines += p.lines; entry.sent += p.battle?.sent ?? 0
    if (!entry.date || Date.parse(match.playedAt) >= Date.parse(entry.date)) { entry.name = p.name; entry.date = match.playedAt }
    players.set(p.uid, entry)
  }
  return [...players.values()].sort((a, b) => b.wins - a.wins || b.wins / b.played - a.wins / a.played || b.score - a.score || a.uid.localeCompare(b.uid)).slice(0, 10)
}

export const OWNER_STORAGE_KEY = 'bricks.multiplayer-owner.v1'

/** This device's player in the archive: the remembered UID, or the only player present in every match. */
export function archiveOwner(matches: readonly MatchResult[], remembered: string | null = null): string | null {
  if (remembered && matches.some(m => m.players.some(p => p.uid === remembered))) return remembered
  if (!matches.length) return null
  const [first, ...rest] = matches
  const common = first.players.map(p => p.uid).filter(uid => rest.every(m => m.players.some(p => p.uid === uid)))
  return common.length === 1 ? common[0] : null
}

/** Record between two players in one mode, oldest to newest; `recent` holds the last four outcomes for `uid`. */
/** `mode` null: both modes (F-073 lobby record). */
export function headToHead(matches: readonly MatchResult[], mode: MatchResult['mode'] | null, uid: string, otherUid: string, recentCount = 4) {
  const outcomes = matches
    .filter(m => (mode === null || m.mode === mode) && m.players.some(p => p.uid === uid) && m.players.some(p => p.uid === otherUid))
    .sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt) || a.id.localeCompare(b.id))
    .map(m => m.players.find(p => p.uid === uid)!.outcome)
  return {
    wins: outcomes.filter(o => o === 'win').length,
    losses: outcomes.filter(o => o === 'loss').length,
    draws: outcomes.filter(o => o === 'draw').length,
    recent: outcomes.slice(-recentCount),
  }
}
