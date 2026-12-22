import { useEffect, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { headToHead, readResults, RESULTS_CHANGED } from '../multiplayer/results.ts'
import type { NetMode, NetSettings } from './protocol.ts'
import { Segmented } from '../ui/SettingsControls.tsx'
import { RISING_START } from '../multiplayer/modes.ts'
import { tileColor } from './tile-color.ts'

/** F-073: the pieces of the 2 Players lobby (sketch "Bricks – ny lobby", 2026-11-23). */

const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? '?'

/** F-085: a player's tilted letter tile in their own colour, the same in the lobby, the match, the result and the viewer. */
export function PlayerTile({ name, index, className = '' }: { name: string; index: number; className?: string }) {
  return <span className={`lobby-tile${className ? ` ${className}` : ''}`} aria-hidden="true" style={{ background: tileColor(name, index), '--tilt': index ? '4deg' : '-4deg' } as CSSProperties}>{initial(name)}</span>
}

export type CardState = 'ready' | 'not-ready' | 'offline'
export function PlayerCard({ name, role, state, me, index }: { name: string; role: string; state: CardState; me: boolean; index: number }) {
  return <div className={`lobby-card${me ? ' me' : ''}`}>
    <PlayerTile name={name} index={index} />
    <strong className="lobby-name">{name}{me && <span className="visually-hidden"> (you)</span>}</strong>
    <span className="lobby-role">{role}</span>
    <span className={`lobby-state ${state}`}>{state === 'ready' && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}{state === 'ready' ? 'Ready' : state === 'offline' ? 'Disconnected' : 'Not ready'}</span>
  </div>
}

/** F-082 Q3: an eye and how many are watching (a viewer joins with a watch link or the room code). */
export function EyeIcon() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
}
export function WatchersChip({ count }: { count: number }) {
  return <span className="match-chip watch-count"><EyeIcon />{count}<span className="watch-word"> watching</span></span>
}

export function WaitingCard() {
  return <div className="lobby-card waiting">
    <span className="lobby-tile" aria-hidden="true">?</span>
    <strong className="lobby-name">Waiting…</strong>
    <span className="lobby-role">Guest</span>
    {/* B-053: the same badge row as a player card (hidden), so both cards are equally tall. */}
    <span className="lobby-state placeholder" aria-hidden="true">Not ready</span>
  </div>
}

/** This device's record against the opponent, both modes, from its own saved results. */
export function Rivalry({ ownUid, otherUid, ownName, otherName }: { ownUid: string; otherUid: string; ownName: string; otherName: string }) {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const refresh = () => setVersion(value => value + 1)
    window.addEventListener(RESULTS_CHANGED, refresh)
    return () => window.removeEventListener(RESULTS_CHANGED, refresh)
  }, [])
  const record = (() => { void version; try { return headToHead(readResults(), null, ownUid, otherUid, 5) } catch { return null } })()
  if (!record) return null
  const played = record.wins + record.losses + record.draws
  // F-088: head to head only once there is a match to show.
  if (!played) return null
  const letter = { win: 'W', loss: 'L', draw: 'D' } as const
  const word = { win: 'win', loss: 'loss', draw: 'draw' } as const
  return <section className="lobby-rivalry" aria-label="Head to head">
    <span className="lobby-rivalry-text">
      <span className="lobby-rivalry-label">Head to head</span>
      {played
        ? <strong>{ownName} <span className="lobby-rivalry-score">{record.wins} – {record.losses}</span> {otherName}{record.draws > 0 && <span className="lobby-rivalry-draws"> · {record.draws} {record.draws === 1 ? 'draw' : 'draws'}</span>}</strong>
        : <strong>First match</strong>}
    </span>
    {played > 0 && <span className="lobby-recent" role="img" aria-label={`Last ${record.recent.length}: ${record.recent.map(outcome => word[outcome]).join(', ')}`}>
      {record.recent.map((outcome, index) => <span key={index} className={outcome}>{letter[outcome]}</span>)}
    </span>}
  </section>
}

const MODES: readonly { value: NetMode; label: string; rule: string; picture: ReactNode }[] = [
  // F-084 (owner, 2026-12-03): Battle first. F-081 (owner, 2026-12-03): a red arrow sends grey garbage rows to the opponent's board.
  { value: 'battle', label: 'Battle', rule: 'Clear 2+ lines to send garbage. Last one standing wins.', picture: <svg viewBox="0 0 56 36" aria-hidden="true">
      <rect x="1" y="2" width="20" height="32" rx="3" fill="none" stroke="#3A4268" strokeWidth="1.5" />
      <rect x="4" y="27" width="6" height="6" rx="1.5" fill="#5B9CF6" /><rect x="11" y="27" width="6" height="6" rx="1.5" fill="#FFB547" /><rect x="4" y="20" width="6" height="6" rx="1.5" fill="#4FD98A" />
      <rect x="35" y="2" width="20" height="32" rx="3" fill="none" stroke="#3A4268" strokeWidth="1.5" />
      <rect x="38" y="27" width="6" height="6" rx="1.5" fill="#4A5170" /><rect x="45" y="27" width="6" height="6" rx="1.5" fill="#4A5170" /><rect x="38" y="20" width="6" height="6" rx="1.5" fill="#4A5170" /><rect x="45" y="20" width="3" height="6" rx="1.5" fill="#4A5170" /><rect x="45" y="13" width="6" height="6" rx="1.5" fill="#A98BF5" />
      <path d="M23 18h7" stroke="#F2706D" strokeWidth="3" strokeLinecap="round" /><path d="M29 13l5 5-5 5z" fill="#F2706D" />
    </svg> },
  // F-081: the taller stack of bricks wears a three-point crown.
  { value: 'score-duel', label: 'Score Duel', rule: 'Highest score wins when both games are over.', picture: <svg viewBox="0 0 56 36" aria-hidden="true">
      <rect x="12" y="28" width="10" height="6" rx="1.5" fill="#5B9CF6" /><rect x="12" y="21" width="10" height="6" rx="1.5" fill="#5B9CF6" />
      <rect x="30" y="28" width="10" height="6" rx="1.5" fill="#FFB547" /><rect x="30" y="21" width="10" height="6" rx="1.5" fill="#FFB547" /><rect x="30" y="14" width="10" height="6" rx="1.5" fill="#FFB547" />
      <path d="M29.5 12.5L28.5 4.5L32 8L35 2.5L38 8L41.5 4.5L40.5 12.5Z" fill="#FFB547" /><circle cx="28.5" cy="4" r="1.3" fill="#FFB547" /><circle cx="35" cy="2.2" r="1.3" fill="#FFB547" /><circle cx="41.5" cy="4" r="1.3" fill="#FFB547" />
    </svg> },
  // F-100: a row of bricks reaches the finish flag.
  {
    value: 'race', label: 'Race', rule: 'First to clear the line target wins. The same pieces for both.',
    picture: <svg viewBox="0 0 56 36" aria-hidden="true">
      <path d="M4 32h48" stroke="#3A4268" strokeWidth="1.5" /><path d="M44 6v26" stroke="#FFB547" strokeWidth="2" /><path d="M44 6h10l-3 4 3 4H44z" fill="#FFB547" />
      <rect x="6" y="22" width="8" height="8" rx="2" fill="#38D1E8" /><rect x="16" y="22" width="8" height="8" rx="2" fill="#38D1E8" /><rect x="26" y="22" width="8" height="8" rx="2" fill="#38D1E8" />
    </svg>,
  },
  // F-100: a clock face beside a stack of points.
  {
    value: 'blitz', label: 'Blitz', rule: 'Most points when the time runs out wins.',
    picture: <svg viewBox="0 0 56 36" aria-hidden="true">
      <circle cx="20" cy="18" r="13" fill="none" stroke="#3A4268" strokeWidth="2" /><path d="M20 18V9M20 18l6 4" stroke="#FFB547" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="40" y="24" width="10" height="8" rx="2" fill="#4FD98A" /><rect x="40" y="14" width="10" height="8" rx="2" fill="#4FD98A" />
    </svg>,
  },
  // F-100: grey rows with one hole each, and an arrow up.
  {
    value: 'rising', label: 'Rising', rule: 'Grey rows rise for both, faster over time; clearing 2+ lines holds them back. Last one standing wins.',
    picture: <svg viewBox="0 0 56 36" aria-hidden="true">
      <rect x="6" y="26" width="30" height="7" rx="2" fill="#4A5170" /><rect x="6" y="17" width="30" height="7" rx="2" fill="#4A5170" /><rect x="22" y="17" width="6" height="7" fill="#0E1120" /><rect x="12" y="26" width="6" height="7" fill="#0E1120" />
      <path d="M46 30V6M40 12l6-6 6 6" stroke="#FFB547" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>,
  },
]

/** F-100: the five modes as small tiles, the chosen mode's rule below; the guest sees the host's choice. */
export function ModeCards({ value, onChange }: { value: NetMode; onChange?: (mode: NetMode) => void }) {
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step || !onChange) return
    event.preventDefault()
    const next = (index + step + MODES.length) % MODES.length
    onChange(MODES[next].value)
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=radio]')[next]?.focus()
  }
  const chosen = MODES.find(mode => mode.value === value) ?? MODES[0]
  return <>
    <div className={`lobby-modes${onChange ? '' : ' fixed'}`} role="radiogroup" aria-label="Mode">
      {MODES.map((mode, index) => <button key={mode.value} type="button" role="radio" aria-checked={mode.value === value} aria-describedby={mode.value === value ? 'mode-rule' : undefined} tabIndex={mode.value === value ? 0 : -1}
        disabled={!onChange} className={`lobby-mode${mode.value === value ? ' selected' : ''}`} onClick={() => onChange?.(mode.value)} onKeyDown={event => move(event, index)}>
        {mode.picture}
        <strong>{mode.label}</strong>
      </button>)}
    </div>
    <p className="mode-rule" id="mode-rule">{chosen.rule}</p>
  </>
}

/** F-100: the chosen mode's own setting (Race's lines, Blitz's time, Rising's pace); read-only for the guest. */
export function ModeOptions({ settings, onChange }: { settings: NetSettings; onChange?: (next: Partial<NetSettings>) => void }) {
  if (settings.mode === 'race') return onChange
    ? <Segmented label="Lines" value={String(settings.target) as '20' | '40'} options={[{ value: '20', label: '20 lines' }, { value: '40', label: '40 lines' }]} onChange={value => onChange({ target: Number(value) as 20 | 40 })} />
    : <dl className="match-rows"><div><dt>Lines</dt><dd>{settings.target}</dd></div></dl>
  if (settings.mode === 'blitz') return onChange
    ? <Segmented label="Time" value={String(settings.minutes) as '2' | '3' | '5'} options={[{ value: '2', label: '2 min' }, { value: '3', label: '3 min' }, { value: '5', label: '5 min' }]} onChange={value => onChange({ minutes: Number(value) as 2 | 3 | 5 })} />
    : <dl className="match-rows"><div><dt>Time</dt><dd>{settings.minutes} min</dd></div></dl>
  if (settings.mode === 'rising') return onChange
    ? <><Segmented label="Pace" value={settings.pace} options={[{ value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }]} onChange={pace => onChange({ pace })} />
      {/* F-101: what the pace means. */}
      <p className="field-hint">First row after {RISING_START[settings.pace]}{'\u00a0'}s, then a little sooner each time.</p></>
    : <dl className="match-rows"><div><dt>Pace</dt><dd>{settings.pace[0].toUpperCase() + settings.pace.slice(1)}</dd></div></dl>
  return null
}
