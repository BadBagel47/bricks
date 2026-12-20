import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Playfield } from '../ui/GameViews.tsx'
import { StartCountdown } from '../ui/StartCountdown.tsx'
import type { BlockColors } from '../ui/level-palettes.ts'
import { decodeBoard } from '../multiplayer/game-snapshot.ts'
import { qrSvg } from '../../vendor/network-kit/client/share.js'
import { watchRoom, watcherCount } from './kit.ts'
import type { KitPlayer, KitRoom, KitRoomState } from './kit.ts'
import { watchLink } from './links.ts'
import { parseMessage, parseRoomData } from './protocol.ts'
import type { ReadyMessage } from './protocol.ts'
import { MODE_LABEL } from '../multiplayer/modes.ts'
import { PlayerCard, PlayerTile, WaitingCard, WatchersChip } from './NetLobby.tsx'
import { tileColor } from './tile-color.ts'
import { readyFor, share, WatchRound } from './watch-state.ts'
import { survivalTime } from '../multiplayer/ResultViews.tsx'
import type { WatchedPlayer, WatchOutcome } from './watch-state.ts'
import '../multiplayer/live-game.css'
import './watch.css'

/**
 * F-082 (owner, 2026-12-03: arena layout B, "Kör A rek"): watch a 2 Players match on a computer,
 * tv or phone without playing. The boards stand at the edges and the numbers sit in the middle;
 * before a match the screen shows the players and a QR code so more people can watch.
 */

function message(reason: unknown, fallback: string) {
  const text = (reason as { text?: string })?.text ?? (reason as { message?: string })?.message
  return typeof text === 'string' && text.trim() ? text : fallback
}

function Side({ person, index, watched, level, colors, note }: { person: KitPlayer | null; index: number; watched: WatchedPlayer; level: number; colors: BlockColors; note: { text: string; kind: string } | null }) {
  const name = person?.name ?? (index ? 'Guest' : 'Host')
  const board = watched.board
  return <section className="watch-side" aria-label={`${name}'s game`}>
    <header className="watch-name"><PlayerTile name={name} index={index} className="watch-tile" /><strong>{name}</strong><b aria-label={`${name}'s score`}>{(board?.score ?? 0).toLocaleString()}</b></header>
    <div className="watch-board">
      <Playfield game={{ board: decodeBoard(board?.board ?? '0'.repeat(200)), active: null, level: board?.level ?? level }} colors={colors} swipeMode={false} onSwipe={() => {}} />
      {note && <p className={`watch-board-note ${note.kind}`}>{note.text}</p>}
    </div>
  </section>
}

function Compare({ label, host, guest, hostColor, guestColor }: { label: string; host: number; guest: number; hostColor: string; guestColor: string }) {
  return <div className="watch-row" role="group" aria-label={`${label}: ${host} to ${guest}`}>
    <span className="watch-row-label">{label}</span>
    <strong>{host.toLocaleString()}</strong><strong>{guest.toLocaleString()}</strong>
    <span className="watch-row-bar" aria-hidden="true" style={{ background: guestColor }}><i style={{ width: `${share(host, guest) * 100}%`, background: hostColor }} /></span>
  </div>
}

export default function NetWatch({ code, colors, onBack }: { code: string; colors: BlockColors; onBack: () => void }) {
  const [room, setRoom] = useState<KitRoom | null>(null)
  const [state, setState] = useState<KitRoomState | null>(null)
  const [error, setError] = useState('')
  const [, refresh] = useState(0)
  const [readies, setReadies] = useState<Record<string, ReadyMessage>>({})
  const [now, setNow] = useState(0)
  const [rounds] = useState(() => new Map<number, WatchRound>())
  // B-056: matches this viewer has seen settled, per round, for the win count on the result.
  const [settled, setSettled] = useState<Record<number, WatchOutcome>>({})
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let alive = true
    let joined: KitRoom | null = null
    watchRoom(code).then(value => {
      if (!alive) { value.disconnect(); return }
      joined = value
      setRoom(value); setState(value.room ? { ...value.room } : null)
    }).catch(reason => { if (alive) setError(message(reason, 'Unable to connect. Check your connection and try again.')) })
    return () => { alive = false; joined?.leave() }
  }, [code])
  useLayoutEffect(() => { heading.current?.focus() }, [error, room])

  useEffect(() => {
    if (!room) return
    const roundFor = (round: number) => {
      let value = rounds.get(round)
      if (!value) {
        value = new WatchRound(round)
        rounds.set(round, value)
        for (const old of rounds.keys()) if (old < round - 1) rounds.delete(old)
      }
      return value
    }
    const stops = [
      room.on('room', next => setState({ ...next })),
      room.on('welcome', () => setState(room.room ? { ...room.room } : null)),
      room.on('message', ({ from, data }) => {
        const msg = parseMessage(data)
        if (!msg || !from) return
        if (msg.t === 'ready') setReadies(value => ({ ...value, [from]: msg }))
        else if ((msg.t === 'board' || msg.t === 'attack' || msg.t === 'finish' || msg.t === 'quit') && msg.round >= 1 && roundFor(msg.round).take(from, msg)) refresh(value => value + 1)
      }),
      room.on('closed', closed => { setRoom(null); setState(null); setError(closed.text || 'The room has closed.') }),
      room.on('error', failure => { if (failure.text) setError(failure.text) }),
    ]
    return () => stops.forEach(stop => stop())
  }, [room, rounds])

  // The countdown before the first brick.
  const startsAt = state?.startsAt ?? null
  useEffect(() => {
    if (!room || startsAt === null) return
    const tick = () => setNow(room.serverNow())
    tick()
    const timer = setInterval(tick, 200)
    return () => clearInterval(timer)
  }, [room, startsAt])

  function leave() {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    onBack()
  }

  const settings = parseRoomData(state?.data).settings
  const players = (state?.players ?? []).filter(p => p.role === 'player')
  const host = players.find(p => p.id === state?.hostId) ?? null
  const guest = players.find(p => p.id !== state?.hostId) ?? null
  const roundNumber = state?.round ?? 0
  const inMatch = state?.phase === 'countdown' || state?.phase === 'playing'
  const watched = rounds.get(roundNumber) ?? null
  const outcome: WatchOutcome | null = inMatch && watched ? watched.outcome(host?.id ?? null, guest?.id ?? null, settings) : null
  const watchers = watcherCount(state?.players)
  useEffect(() => {
    if (outcome && outcome.kind !== 'abandoned' && !settled[roundNumber]) setSettled(value => ({ ...value, [roundNumber]: outcome }))
  }, [outcome, roundNumber, settled])
  const wins = (id: string | undefined) => Object.values(settled).filter(value => value.kind === 'win' && value.winner === id).length
  const battle = settings.mode === 'battle'
  // Until the room's clock has been read (`now` is 0) there is no countdown to show.
  const countdown = inMatch && startsAt !== null && now > 0 ? Math.min(10, Math.max(0, Math.ceil((startsAt - now) / 1000))) : 0
  const hostColor = tileColor(host?.name ?? '', 0), guestColor = tileColor(guest?.name ?? '', 1)
  const link = watchLink(code)

  const bar = <header className="match-bar watch-bar">
    <button type="button" className="match-leave" aria-label="Stop watching" onClick={leave}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 5 8 12 15 19" /></svg></button>
    <span className="match-chip">{MODE_LABEL[settings.mode]}</span>
    {state?.paused ? <span className="match-chip link-wait"><i aria-hidden="true" />Paused</span> : null}
    {watchers > 0 && <WatchersChip count={watchers} />}
    <span className="match-chip match-room"><span className="room-label">Room </span><b>{code}</b></span>
  </header>

  if (!room || !state) return <main className="watch">
    {bar}
    <section className="watch-message">
      <h1 ref={heading} tabIndex={-1}>{error ? 'Cannot watch this room' : 'Connecting…'}</h1>
      {error && <p role="alert">{error}</p>}
      {error && <button className="button button-primary" onClick={leave}>Back</button>}
    </section>
  </main>

  if (!inMatch) {
    const hostReady = host ? readyFor(readies[host.id], roundNumber, settings.revision, true) : false
    const guestReady = guest ? readyFor(readies[guest.id], roundNumber, settings.revision, false) : false
    const hint = !host || !guest ? 'Waiting for players to join' : hostReady && guestReady ? `${host.name} starts the match` : 'Waiting for both players to be ready'
    return <main className="watch">
      {bar}
      <section className="watch-lobby">
        <h1 ref={heading} tabIndex={-1}>Next match: {MODE_LABEL[settings.mode]}</h1>
        <p role="status" className="watch-hint">{hint}</p>
        <div className="lobby-versus watch-versus" role="group" aria-label="Players">
          {host ? <PlayerCard name={host.name} role="Host" state={host.status !== 'online' ? 'offline' : hostReady ? 'ready' : 'not-ready'} me={false} index={0} /> : <WaitingCard />}
          <span className="lobby-vs" aria-hidden="true">VS</span>
          {guest ? <PlayerCard name={guest.name} role="Guest" state={guest.status !== 'online' ? 'offline' : guestReady ? 'ready' : 'not-ready'} me={false} index={1} /> : <WaitingCard />}
        </div>
        <figure className="watch-qr">
          <div className="invite-qr-code" dangerouslySetInnerHTML={{ __html: qrSvg(link, { title: 'Watch link QR code' }) }} />
          <figcaption>Watch on your phone</figcaption>
        </figure>
      </section>
    </main>
  }

  const hostWatch = watched?.player(host?.id) ?? { board: null, attacks: 0, finish: null, quit: false }
  const guestWatch = watched?.player(guest?.id) ?? { board: null, attacks: 0, finish: null, quit: false }
  const winner = outcome?.kind === 'win' ? (outcome.winner === host?.id ? host : guest) : null
  // B-056: once the match is settled only the loser's board says Game over; the winner's says Winner.
  const note = (person: KitPlayer | null, value: WatchedPlayer): { text: string; kind: string } | null => {
    if (outcome?.kind === 'win') return person && person.id === outcome.winner ? { text: 'Winner', kind: 'win' } : { text: 'Game over', kind: 'loss' }
    if (outcome?.kind === 'draw') return { text: 'Draw', kind: 'draw' }
    if (value.quit) return { text: 'Left the match', kind: 'loss' }
    if (!person || person.status !== 'online') return { text: 'Disconnected', kind: 'wait' }
    return value.board?.status === 'gameOver' ? { text: 'Game over', kind: 'loss' } : null
  }
  const level = settings.startLevel
  // Battle and Rising are decided by survival, Score Duel and Blitz by points, Race by lines; the result shows the deciding numbers.
  const survival = settings.mode === 'battle' || settings.mode === 'rising'
  const decided = survival
    ? hostWatch.finish && guestWatch.finish ? `Survived ${survivalTime(hostWatch.finish.frame)} – ${survivalTime(guestWatch.finish.frame)}` : ''
    : settings.mode === 'race' ? `Lines ${hostWatch.board?.lines ?? 0} – ${guestWatch.board?.lines ?? 0} of ${settings.target}`
    : `Points ${(hostWatch.board?.score ?? 0).toLocaleString()} – ${(guestWatch.board?.score ?? 0).toLocaleString()}`
  return <main className="watch">
    {bar}
    <h1 ref={heading} tabIndex={-1} className="visually-hidden">Watching {host?.name ?? 'Host'} and {guest?.name ?? 'Guest'}</h1>
    <div className="watch-arena">
      <Side person={host} index={0} watched={hostWatch} level={level} colors={colors} note={note(host, hostWatch)} />
      <section className="watch-middle" aria-label={outcome ? 'Result' : 'Match numbers'}>
        {outcome ? <div className="watch-result" role="status">
          {outcome.kind === 'win' && <svg className="watch-crown" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 15L1 4l6 4 5-7 5 7 6-4-1 11z" /></svg>}
          <h2>{outcome.kind === 'win' ? `${winner?.name ?? 'Player'} wins` : outcome.kind === 'draw' ? 'Draw' : 'Match ended early'}</h2>
          {outcome.kind !== 'abandoned' && <>
            <p className="watch-series" aria-label={`Matches watched: ${host?.name ?? 'Host'} ${wins(host?.id)}, ${guest?.name ?? 'Guest'} ${wins(guest?.id)}`}><span>{host?.name ?? 'Host'}</span><b>{wins(host?.id)}–{wins(guest?.id)}</b><span>{guest?.name ?? 'Guest'}</span></p>
            <p className="watch-series-label">Matches watched</p>
            {decided && <p className="watch-decided">{decided}</p>}
          </>}
          <p className="watch-hint">Waiting for the next match</p>
        </div> : <>
          <Compare label="Score" host={hostWatch.board?.score ?? 0} guest={guestWatch.board?.score ?? 0} hostColor={hostColor} guestColor={guestColor} />
          <Compare label="Lines" host={hostWatch.board?.lines ?? 0} guest={guestWatch.board?.lines ?? 0} hostColor={hostColor} guestColor={guestColor} />
          {battle && <Compare label="Rows sent" host={hostWatch.attacks} guest={guestWatch.attacks} hostColor={hostColor} guestColor={guestColor} />}
          <Compare label="Level" host={hostWatch.board?.level ?? level} guest={guestWatch.board?.level ?? level} hostColor={hostColor} guestColor={guestColor} />
        </>}
      </section>
      <Side person={guest} index={1} watched={guestWatch} level={level} colors={colors} note={note(guest, guestWatch)} />
    </div>
    {countdown > 0 && <StartCountdown seconds={countdown} />}
  </main>
}
