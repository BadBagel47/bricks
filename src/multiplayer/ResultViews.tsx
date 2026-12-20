import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { archiveOwner, battleHighscores, duelHighscores, headToHead, OWNER_STORAGE_KEY, readResults, RESULT_STORAGE_KEY, RESULTS_CHANGED } from './results.ts'
import type { MatchResult } from './results.ts'
import './results.css'
import { useChoiceKeys } from '../ui/choice-keys.ts'
import { MODE_LABEL } from './modes.ts'
import { PlayerTile } from '../net/NetLobby.tsx'
import { EmptyScores } from '../ui/EmptyScores.tsx'

const OUTCOME_LABEL = { win: 'Win', loss: 'Loss', draw: 'Draw' } as const

function rememberedOwner(): string | null {
  try { return localStorage.getItem(OWNER_STORAGE_KEY) } catch { return null }
}

/** Survival time as m:ss.s from 60 Hz frames. */
export function survivalTime(frame: number): string {
  const seconds = frame / 60
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`
}

function YouMark({ own }: { own: boolean }) {
  return own ? <span className="you-mark"> (you)</span> : null
}

export function MultiplayerHighscores({ mode, onPlay, limit = 10, heading = true, ownUid, currentMatch }: { mode: MatchResult['mode']; onPlay?: () => void; limit?: number; heading?: boolean; ownUid?: string; currentMatch?: string }) {
  const [matches, setMatches] = useState<MatchResult[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    function refresh() { try { setMatches(readResults()); setError('') } catch { setError('Local highscores are unavailable.') } }
    const storage = (event: StorageEvent) => { if (event.key === RESULT_STORAGE_KEY || event.key === null) refresh() }
    refresh(); window.addEventListener(RESULTS_CHANGED, refresh); window.addEventListener('storage', storage)
    return () => { window.removeEventListener(RESULTS_CHANGED, refresh); window.removeEventListener('storage', storage) }
  }, [])
  const owner = ownUid ?? archiveOwner(matches, rememberedOwner())
  const duel = duelHighscores(matches).slice(0, limit), battle = battleHighscores(matches).slice(0, limit)
  const label = mode === 'battle' ? 'Battle highscores' : 'Score Duel highscores'
  return <section aria-label={label}>
    {heading && !onPlay && <h2 className="result-section-title">{mode === 'battle' ? 'Battle' : 'Score Duel'} top {limit}</h2>}
    {error ? <p role="alert">{error}</p> : (mode === 'battle' ? battle : duel).length === 0 ? <EmptyScores>{onPlay && <button className="button button-primary" onClick={onPlay}>Play 2 Players</button>}</EmptyScores>
      : mode === 'score-duel'
        ? <table className="score-cards" aria-label={label}><thead className="visually-hidden"><tr><th>#</th><th>Player</th><th>Result</th><th>Score</th></tr></thead><tbody>{duel.map((p, i) => <tr key={p.id} className={p.id === `${currentMatch}:${owner}` ? 'own' : undefined}><td className="rank">{i + 1}</td><td className="name">{p.name}<YouMark own={p.uid === owner} /></td><td className="meta">{OUTCOME_LABEL[p.outcome]} · Level {String(p.level).padStart(2, '0')} · {p.lines} lines</td><td className="value">{p.score.toLocaleString()}</td></tr>)}</tbody></table>
        : <><table className="score-cards" aria-label={label}><thead className="visually-hidden"><tr><th>#</th><th>Player</th><th>Record</th><th>Wins</th></tr></thead><tbody>{battle.map((p, i) => <tr key={p.uid} className={p.uid === owner ? 'own' : undefined}><td className="rank">{i + 1}</td><td className="name">{p.name}<YouMark own={p.uid === owner} /></td><td className="meta">{p.played} played · {Math.round(p.wins / p.played * 100)}% · {p.score.toLocaleString()} pts · {p.sent} rows sent</td><td className="value">{p.wins} {p.wins === 1 ? 'win' : 'wins'}</td></tr>)}</tbody></table>{onPlay && <p className="ranking-note">Ranked by wins, then win rate and points.</p>}</>}
  </section>
}

export function MatchResults({ result, uid, saving, saveError, actionError, busy, onRetrySave, onLobby, onMenu, connection, practice, practiceNote }: { result: MatchResult; uid: string; saving: boolean; saveError: string; actionError: string; busy: boolean; onRetrySave: () => void; onLobby: () => void; onMenu: () => void; connection?: string; /** F-098: a practice match against the computer, e.g. "Level 5"; not saved, no head to head or top 3. */ practice?: string; /** F-099: what Evolve did, e.g. "Next: level 6". */ practiceNote?: string }) {
  const screen = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [archive, setArchive] = useState<MatchResult[]>([])
  const own = result.players.find(player => player.uid === uid)!
  const other = result.players.find(player => player.uid !== uid)!
  const battle = result.mode === 'battle'
  // F-100: survival decides Battle and Rising, points decide Score Duel and Blitz, Race is decided by reaching the line target.
  const survival = battle || result.mode === 'rising'
  const race = result.mode === 'race'
  const goal = result.goal ?? 40
  const reached = (p: { lines: number }) => p.lines >= goal
  // F-066: the arrow keys move the yellow highlight between Rematch and Main Menu; Enter or Space chooses
  // (only a new press after a moment, so a held key from the last piece does nothing).
  useChoiceKeys(screen, { guardMs: 700 })
  useLayoutEffect(() => {
    heading.current?.focus()
    function tab(event: KeyboardEvent) {
      if (event.code !== 'Tab') return
      event.preventDefault()
      const buttons = Array.from(screen.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      if (!buttons.length) return
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
      buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus()
    }
    window.addEventListener('keydown', tab, true)
    return () => window.removeEventListener('keydown', tab, true)
  }, [result.id])
  useEffect(() => {
    try { localStorage.setItem(OWNER_STORAGE_KEY, uid) } catch { /* Owner marking is only a convenience. */ }
    function refresh() { try { setArchive(readResults()) } catch { setArchive([]) } }
    refresh(); window.addEventListener(RESULTS_CHANGED, refresh)
    return () => window.removeEventListener(RESULTS_CHANGED, refresh)
  }, [uid])
  const difference = Math.abs(own.score - other.score)
  const winner = own.outcome === 'win' ? own : other
  const loser = own.outcome === 'win' ? other : own
  const who = (p: typeof own) => p === own ? 'You' : p.name
  const subtitle = survival
    ? own.outcome === 'draw' ? 'Both boards topped out together' : `${who(winner)} survived ${(Math.abs(own.battle!.frame - other.battle!.frame) / 60).toFixed(1)} s longer`
    : race
      ? own.outcome === 'draw' ? 'Both cleared the lines together' : reached(winner) ? `${who(winner)} cleared ${goal} lines first` : `${who(loser)} topped out`
      : own.outcome === 'draw' ? 'Equal scores' : `${own.outcome === 'win' ? 'Ahead' : 'Behind'} by ${difference.toLocaleString()} points`
  const record = headToHead(archive.some(m => m.id === result.id) ? archive : [...archive, result], result.mode, own.uid, other.uid)
  return createPortal(<main ref={screen} className={`match-results choices outcome-${own.outcome}`} aria-label="Match results">
    <div className="result-bar"><span className="match-chip">{MODE_LABEL[result.mode]}</span>{practice ? <span className="match-chip match-room">Practice <b>{practice}</b></span> : <span className="match-chip match-room">Room <b>{result.roomCode}</b></span>}</div>
    <header className="result-head">
      <h1 ref={heading} tabIndex={-1}>{own.outcome === 'win' ? 'You win' : own.outcome === 'loss' ? 'You lose' : 'Draw'}</h1>
      <p>{subtitle}</p>
      {practiceNote && <p className="result-evolve" role="status">{practiceNote}</p>}
    </header>
    <table className="result-players" aria-label="Final scores"><thead className="visually-hidden"><tr><th>Player</th><th>{survival ? 'Survived' : race ? 'Time' : 'Score'}</th><th>{battle ? 'Rows sent and cancelled' : 'Level and lines'}</th><th>Result</th></tr></thead>
      {/* F-085: players are listed host first, so each keeps the tile colour of the lobby and the match. */}
      <tbody>{result.players.map((p, index) => <tr key={p.uid} className={p.uid === uid ? 'own' : 'other'}>
        <td className="player"><PlayerTile name={p.name} index={index} className="result-tile" /><span className="pname">{p.name}</span></td>
        {/* F-089: the number that decided the match is the big one: survival in Battle, points in Score Duel. */}
        <td className="score">{survival && p.battle ? survivalTime(p.battle.frame) : race && p.battle ? reached(p) ? survivalTime(p.battle.frame) : `${p.lines}/${goal}` : p.score.toLocaleString()}</td>
        <td className="meta">{battle && p.battle ? <>Rows sent <b>{p.battle.sent}</b> · Cancelled <b>{p.battle.cancelled}</b></> : <>Level <b>{String(p.level).padStart(2, '0')}</b> · Lines <b>{p.lines}</b></>}</td>
        <td className={`outcome ${p.outcome}`}>{p.outcome === 'win' ? 'Winner' : OUTCOME_LABEL[p.outcome]}</td>
      </tr>)}</tbody></table>
    {!practice && <section className="result-card-box" aria-label="Head to head">
      <div className="row"><strong>Head to head</strong><b className="record">{record.wins}–{record.losses}{record.draws ? `–${record.draws}` : ''}</b></div>
      <div className="row"><span className="pills">{record.recent.map((outcome, i) => <span key={i} className={`pill ${outcome}`} aria-label={OUTCOME_LABEL[outcome]}>{outcome === 'win' ? 'W' : outcome === 'loss' ? 'L' : 'D'}</span>)}</span><span className="muted">Last {record.recent.length} {record.recent.length === 1 ? 'match' : 'matches'}</span></div>
    </section>}
    {saving && <p role="status">Saving results…</p>}
    {saveError && <div role="alert" className="result-alert"><p>{saveError}</p><button className="secondary-card" onClick={onRetrySave}>Retry Saving</button></div>}
    {actionError && <p role="alert">{actionError}</p>}
    {/* B-055: the buttons follow the match itself; the top 3 comes after them, so no fixed bar covers a row. */}
    <div className="result-actions"><button className="button button-primary" data-choice data-choice-default disabled={busy} onClick={onLobby}>Rematch</button><button className="secondary-card" data-choice disabled={busy} onClick={onMenu}>Main Menu</button></div>
    {/* F-100: the new modes get their high scores with run B; until then only Battle and Score Duel have a top 3. */}
    {!practice && (battle || result.mode === 'score-duel') && <MultiplayerHighscores mode={result.mode} limit={3} ownUid={uid} currentMatch={result.id} />}
    {connection && <p className="connection-line">{connection}</p>}
  </main>, document.body)
}
