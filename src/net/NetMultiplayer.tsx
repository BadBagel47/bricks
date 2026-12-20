import { HashIcon } from '../ui/TileIcons.tsx'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import type { CSSProperties } from 'react'
import { SubpageBar } from '../ui/SubpageBar.tsx'
import { Segmented, Stepper } from '../ui/SettingsControls.tsx'
import { BricksAudio } from '../audio/synth.ts'
import { MatchResults } from '../multiplayer/ResultViews.tsx'
import { recordResult } from '../multiplayer/results.ts'
import type { MatchResult } from '../multiplayer/results.ts'
import type { MultiplayerPreferences } from '../multiplayer/live-options.ts'
import { summaryLine } from '../multiplayer/connection-stats.ts'
import type { ConnectionSummary } from '../multiplayer/connection-stats.ts'
import { createRoom, joinLobby, joinRoom, NetworkRoom, readLobbyLink, readShareLink, ROOMS_SERVER, shareLink, watcherCount, watchNotices } from './kit.ts'
import { watchLink } from './links.ts'
import type { KitRoom, KitRoomState } from './kit.ts'
import { localPlayerId, parseMessage, parseRoomData } from './protocol.ts'
import type { NetSettings, RoomData } from './protocol.ts'
import NetLiveGame from './NetLiveGame.tsx'
import { InviteQr } from './InviteQr.tsx'
import { EyeIcon, ModeCards, ModeOptions, PlayerCard, Rivalry, WaitingCard } from './NetLobby.tsx'
import { readNetCheckpoint } from './checkpoint.ts'
import type { NetCheckpoint } from './checkpoint.ts'
import type { NetRound } from './NetLiveGame.tsx'
import { crossFade } from '../ui/motion.ts'
import { useOnline } from '../offline/online.ts'
import { BOT_ID, BotRoom, PLAYER_ID } from './bot-room.ts'
import { BOT_MAX_LEVEL, BOT_MIN_LEVEL } from '../engine/bot.ts'
import { evolveLevel } from '../multiplayer/evolve.ts'
import { framedMode } from '../multiplayer/modes.ts'
import { decodeBoard } from '../multiplayer/game-snapshot.ts'
import { DEFAULT_NET_SETTINGS } from './protocol.ts'

/** F-098: the last practice choices on this device. F-099: the computer's level 1–10 and Evolve. */
const PRACTICE_KEY = 'bricks.practice.v1'
/** F-098's named levels, read as F-099 levels. */
const NAMED_LEVELS: Record<string, number> = { easy: 3, normal: 7, hard: 10 }
const DEFAULT_LEVEL = 5
interface PracticeSetup { readonly level: number; readonly evolve: boolean; readonly settings: NetSettings }
function readPractice(): PracticeSetup {
  try {
    const value = JSON.parse(localStorage.getItem(PRACTICE_KEY) ?? 'null') as { level?: unknown; evolve?: unknown; settings?: unknown } | null
    const settings = parseRoomData({ v: 1, settings: value?.settings, approved: 0 }).settings
    const raw = typeof value?.level === 'string' ? NAMED_LEVELS[value.level] : value?.level
    const level = Number.isInteger(raw) && (raw as number) >= BOT_MIN_LEVEL && (raw as number) <= BOT_MAX_LEVEL ? raw as number : DEFAULT_LEVEL
    return { level, evolve: value?.evolve === true, settings }
  } catch { return { level: DEFAULT_LEVEL, evolve: false, settings: DEFAULT_NET_SETTINGS } }
}
/** Practice starts after the same three-second countdown as a match. */
const PRACTICE_COUNTDOWN_MS = 3000

export const LAST_ROOM_KEY = 'bricks.net-last-room.v1'
const ROUND_KEY = 'bricks.net-round.v1'
const store = {
  get: (key: string, storage: Storage = localStorage) => { try { return storage.getItem(key) } catch { return null } },
  set: (key: string, value: string | null, storage: Storage = localStorage) => { try { if (value === null) storage.removeItem(key); else storage.setItem(key, value) } catch { /* Optional convenience. */ } },
}

function message(reason: unknown, fallback: string) {
  const text = (reason as { message?: string; text?: string })?.text ?? (reason as { message?: string })?.message
  return typeof text === 'string' && text.trim() ? text : fallback
}

export default function NetMultiplayer({ username, onBack, onWatch, preferences, backRef }: { username: string; onBack: () => void; onWatch?: (code: string) => void; preferences: MultiplayerPreferences; backRef?: MutableRefObject<(() => boolean) | null> }) {
  const [audio] = useState(() => new BricksAudio(preferences.personal))
  const [player] = useState(() => localPlayerId())
  const [room, setRoom] = useState<KitRoom | null>(null)
  const [state, setState] = useState<KitRoomState | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copyFallback, setCopyFallback] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [lastRoom, setLastRoom] = useState<string | null>(null)
  const [hellos, setHellos] = useState<Record<string, string>>({})
  // F-073: both players press Ready; the guest's Ready is for one settings revision and one round.
  const [ready, setReady] = useState(false)
  const [otherReady, setOtherReady] = useState<{ round: number; revision: number; ready: boolean } | null>(null)
  const [live, setLive] = useState<NetRound | null>(null)
  const [restored, setRestored] = useState<NetCheckpoint | null>(null)
  const [playing, setPlaying] = useState(false)
  const [completed, setCompleted] = useState<{ result: MatchResult; uid: string } | null>(null)
  const [connection, setConnection] = useState<ConnectionSummary | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [inLobby, setInLobby] = useState(true)
  // F-098: practice against the computer: the setup screen, then a match with a local stand-in room.
  const online = useOnline()
  const [practiceSetup, setPracticeSetup] = useState<PracticeSetup | null>(null)
  const [practice, setPractice] = useState<{ room: BotRoom; round: NetRound; level: number; evolve: boolean } | null>(null)
  /** F-099: what Evolve did after the last practice match, shown on the result. */
  const [evolveNote, setEvolveNote] = useState('')
  const practiceRound = useRef(0)
  const alive = useRef(true)
  const heading = useRef<HTMLHeadingElement>(null)
  const roomRef = useRef<KitRoom | null>(null)
  roomRef.current = room
  // F-082: what this device's lobby state is, so a viewer who arrives sees it at once.
  const lobbyRef = useRef<{ round: number; revision: number; ready: boolean } | null>(null)

  useEffect(() => { alive.current = true; return () => { alive.current = false; roomRef.current?.disconnect() } }, [])
  const practiceRef = useRef(practice)
  practiceRef.current = practice
  useEffect(() => () => practiceRef.current?.room.stop(), [])
  // F-088: the room heading can sit below the fold, so focusing it must not scroll the page.
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }) }, [room?.code])
  // The admin page's notices for 2 Players (network-kit F-066).
  useEffect(() => {
    if (!online) return
    const watcher = watchNotices(ROOMS_SERVER, { mode: 'duo' })
    return () => { if (typeof watcher === 'function') watcher(); else watcher?.stop?.() }
  }, [online])
  // Rejoin last room (replaces Reopen Previous Room): only while network-kit still keeps it.
  useEffect(() => {
    const saved = store.get(LAST_ROOM_KEY)
    if (!saved || room || !online) return
    let current = true
    void NetworkRoom.info(ROOMS_SERVER, saved).then(info => { if (current && info && !info.closed) setLastRoom(saved) }).catch(() => {})
    return () => { current = false }
  }, [room, online])

  const connect = useCallback(async (open: () => Promise<KitRoom>) => {
    setBusy(true); setError(''); setNotice(''); setCopyFallback(null)
    try {
      const joined = await open()
      if (!alive.current) { joined.disconnect(); return }
      store.set(LAST_ROOM_KEY, joined.code)
      // While in a room the address names it, so a reload comes straight back (F-038); no key is kept.
      history.replaceState(history.state, '', `${location.pathname}${location.search}#room=${joined.code}`)
      setRoom(joined); setState(joined.room); setInLobby(true); setReady(false); setOtherReady(null); setHellos({})
    } catch (reason) {
      if (alive.current) setError(message(reason, 'Unable to connect. Check your connection and try again.'))
    } finally { if (alive.current) setBusy(false) }
  }, [])

  // Links: an admin lobby (#nk-lobby=…) or an invitation (#room=…&key=…).
  useEffect(() => {
    if (readLobbyLink(location.hash)) void connect(() => joinLobby(username))
    else {
      const link = readShareLink(location.hash)
      // The link is used once: coming back to this screen later must not join again.
      if (link) { void connect(() => joinRoom(username, link.code, link.key)); history.replaceState(history.state, '', `${location.pathname}${location.search}`) }
    }
    // Only the address the screen opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Room events.
  useEffect(() => {
    if (!room) return
    const hello = () => room.send({ t: 'hello', player })
    const stops = [
      room.on('room', next => setState({ ...next })),
      room.on('welcome', () => { hello(); setState(room.room ? { ...room.room } : null) }),
      room.on('peer', peer => {
        if (peer.event !== 'join' && peer.event !== 'back') return
        room.send({ t: 'hello', player }, { to: [peer.id] })
        if (lobbyRef.current) room.send({ t: 'ready', ...lobbyRef.current }, { to: [peer.id] })
      }),
      room.on('message', ({ from, data }) => {
        const msg = parseMessage(data)
        if (!msg || !from) return
        if (msg.t === 'hello') setHellos(value => value[from] === msg.player ? value : { ...value, [from]: msg.player })
        else if (msg.t === 'ready') setOtherReady({ round: msg.round, revision: msg.revision, ready: msg.ready })
      }),
      room.on('closed', closed => { history.replaceState(history.state, '', `${location.pathname}${location.search}`); setRoom(null); setState(null); setLive(null); setError(closed.text || 'The room has closed.') }),
      room.on('error', failure => { if (failure.text) setError(failure.text); else if (failure.code === 'game-closed') setError('2 Players is not taking new players right now.') }),
    ]
    hello()
    return () => stops.forEach(stop => stop())
  }, [room, player])

  const roomData: RoomData = parseRoomData(state?.data)
  // The host's change shows at once; the room's copy takes over when it arrives.
  const [pending, setPending] = useState<RoomData | null>(null)
  const data: RoomData = pending && pending.settings.revision > roomData.settings.revision ? pending : roomData
  const players = (state?.players ?? []).filter(p => p.role === 'player')
  const me = room?.me ?? null
  const isHost = Boolean(state && me && state.hostId === me)
  const other = players.find(p => p.id !== me) ?? null
  const otherOnline = other?.status === 'online'
  const round = state?.round ?? 0

  const revision = data.settings.revision
  lobbyRef.current = room && inLobby && !live ? { round, revision, ready } : null
  const watchers = watcherCount(state?.players)
  // F-073 Q3: after a match both start as not ready; Q2: a settings change clears the guest's Ready.
  useEffect(() => { setReady(false) }, [round])
  useEffect(() => { if (!isHost) setReady(false) }, [revision, isHost])
  // Tell the other player when this device is in the lobby and whether it is ready.
  useEffect(() => {
    if (!room || !inLobby || live) return
    room.send({ t: 'lobby', round })
    room.send({ t: 'ready', round, revision, ready })
  }, [room, inLobby, live, round, revision, ready, other?.id, other?.status])

  // A round starting (countdown) mounts the live game; after a reload the saved game continues (F-038).
  useEffect(() => {
    if (!room || !state || !me || !other) return
    if ((state.phase !== 'countdown' && state.phase !== 'playing') || state.seed === null || state.startsAt === null) return
    if (live?.round === state.round || completed) return
    const marker = `${room.code}:${state.round}`
    let saved: NetCheckpoint | null = null
    if (store.get(ROUND_KEY, sessionStorage) === marker) {
      // This page took part in this round before a reload: continue its saved game, if any.
      saved = readNetCheckpoint({ code: room.code, round: state.round, seed: state.seed, startLevel: data.settings.startLevel, rules: data.settings.rules, battle: framedMode(data.settings.mode) })
      if (!saved) {
        room.send({ t: 'quit', round: state.round })
        if (isHost) room.end()
        setNotice('The match could not continue after the page reloaded. No result is recorded.')
        return
      }
    }
    store.set(ROUND_KEY, marker, sessionStorage)
    const host = state.hostId === me
    setInLobby(false)
    setRestored(saved)
    room.send({ t: 'hello', player })
    setLive({
      code: room.code, round: state.round, seed: state.seed, startsAt: state.startsAt, settings: data.settings,
      ownId: me, otherId: other.id, host, ownName: username, otherName: other.name,
      ownUid: `nk:${player}`, otherUid: saved?.otherUid ?? `nk:${hellos[other.id] ?? other.id.replace(/[^a-z0-9]/gi, '').slice(0, 16)}`,
    })
    // Mount once per round; settings are frozen at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, state?.phase, state?.round, me, other?.id])

  const onCompleted = useCallback((result: MatchResult, uid: string) => {
    crossFade(() => setCompleted({ result, uid })); setSaving(true); setSaveError('')
    void recordResult(result).catch(() => { if (alive.current) setSaveError('Results could not be saved on this device.') }).finally(() => { if (alive.current) setSaving(false) })
  }, [])
  const options = { preferences, audio, onPlaying: setPlaying, completedId: completed?.result.id ?? null, lastCompletedId: null, onCompleted }
  // F-098 Q3: a practice result is shown, not saved.
  const onPracticeCompleted = useCallback((result: MatchResult, uid: string) => {
    // F-099: with Evolve the computer moves one level towards an even match (a close match keeps it).
    const current = practiceRef.current
    let note = ''
    if (current?.evolve) {
      const won = result.players.find(player => player.uid === uid)?.outcome === 'win'
      const survivor = won ? (current.room.playerBoard ? decodeBoard(current.room.playerBoard) : null) : current.room.state.board
      const next = evolveLevel(current.level, result, uid, survivor, BOT_MIN_LEVEL, BOT_MAX_LEVEL)
      note = next === current.level ? `Level stays at ${next}` : `Next: level ${next}`
      if (next !== current.level) changePracticeRef.current({ level: next })
    }
    setEvolveNote(note)
    crossFade(() => setCompleted({ result, uid })); setSaving(false); setSaveError('')
  }, [])
  const practiceOptions = { ...options, onCompleted: onPracticeCompleted }

  function changePractice(next: Partial<PracticeSetup>) {
    setPracticeSetup(value => {
      const updated = { ...(value ?? readPractice()), ...next }
      try { localStorage.setItem(PRACTICE_KEY, JSON.stringify(updated)) } catch { /* Only a convenience. */ }
      return updated
    })
  }
  const changePracticeRef = useRef(changePractice)
  changePracticeRef.current = changePractice
  function startPractice() {
    const setup = practiceSetup ?? readPractice()
    practice?.room.stop()
    // The button that started it keeps focus under the match; a Space for the first piece must not press it again.
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    const round = ++practiceRound.current
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    const startsAt = Date.now() + PRACTICE_COUNTDOWN_MS
    const settings = { ...setup.settings, revision: 0, requireApproval: false }
    const room = new BotRoom({ round, seed, startsAt, settings }, setup.level)
    // A game starts instantly (as 1 Player does), so the countdown is not held up by a cross-fade.
    crossFade(() => {
      setCompleted(null)
      setPractice({ room, level: setup.level, evolve: setup.evolve, round: { code: room.code, round, seed, startsAt, settings, ownId: PLAYER_ID, otherId: BOT_ID, host: true, ownName: username, otherName: `Computer`, ownUid: `nk:${player}`, otherUid: `bot:${setup.level}` } })
    }, true)
  }
  function leavePracticeMatch() {
    practice?.room.stop()
    crossFade(() => { setPractice(null); setCompleted(null) })
  }

  function toLobby() {
    crossFade(() => { setLive(null); setCompleted(null); setInLobby(true) })
    if (room && isHost && state?.phase === 'playing') room.end()
  }
  function leaveRoom() {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    room?.leave(); setRoom(null); setState(null); setLive(null); setCompleted(null)
  }
  function back() { leaveRoom(); onBack() }
  // F-080 Q2: the back gesture does what this screen's own buttons do; false leaves 2 Players.
  const liveBack = useRef<(() => boolean) | null>(null)
  useLayoutEffect(() => {
    if (!backRef) return
    backRef.current = () => {
      if (practice) { if (completed) leavePracticeMatch(); else return liveBack.current?.() ?? true; return true }
      if (practiceSetup) { crossFade(() => setPracticeSetup(null)); return true }
      if (completed) { toLobby(); return true }
      if (live) return liveBack.current?.() ?? true
      if (room) { leaveRoom(); return true }
      return false
    }
    return () => { backRef.current = null }
  })
  async function copy(value: string, success: string) {
    try { await navigator.clipboard.writeText(value); setCopyFallback(null); setNotice(success) }
    catch { setCopyFallback(value); setNotice('Clipboard is unavailable. Select and copy the text below.') }
  }
  function saveSettings(next: Partial<NetSettings>) {
    if (!room || !isHost) return
    const value: RoomData = { v: 1, settings: { ...data.settings, ...next, requireApproval: false, revision: data.settings.revision + 1 }, approved: 0 }
    setPending(value)
    room.setData(value)
  }

  const otherIsReady = Boolean(other && otherOnline && otherReady?.ready && otherReady.round === round && (!isHost || otherReady.revision === revision))
  const canStart = Boolean(isHost && other && otherOnline && ready && otherIsReady && (state?.phase === 'lobby' || state?.phase === 'ended'))
  const host = players.find(p => p.id === state?.hostId) ?? null
  const guest = players.find(p => p.id !== state?.hostId) ?? null
  const cardState = (id: string, online: boolean) => !online ? 'offline' as const : (id === me ? ready : otherIsReady) ? 'ready' as const : 'not-ready' as const
  const hostName = host?.name ?? 'The host'
  const startHint = isHost
    ? !other ? 'Waiting for an opponent to join' : !otherOnline ? 'Opponent disconnected.' : !ready ? '' : !otherIsReady ? `Waiting for ${other.name} to be ready` : 'Both players are ready'
    : !other || !otherOnline ? 'Waiting for the host…' : !ready ? '' : !otherIsReady ? `Waiting for ${hostName} to be ready` : `${hostName} starts the match`
  const otherUid = other && hellos[other.id] ? `nk:${hellos[other.id]}` : null
  const inviteLink = room ? shareLink(`${location.origin}${location.pathname}`, room.code, room.inviteKeys?.player?.k) : ''
  const slots = 6

  return <><main className="shell" inert={playing || completed !== null || practice !== null} onPointerDownCapture={() => audio.unlock()} onKeyDownCapture={() => audio.unlock()}>
    <SubpageBar title="2 Players" heading={!room} headingRef={room ? undefined : heading} disabled={busy} onBack={practiceSetup && !room ? () => crossFade(() => setPracticeSetup(null)) : back} aside={room ? undefined : <>Playing as <b>{username}</b></>} />
    <section className={`settings-card multiplayer-card${room ? '' : ' mp-start'}`} aria-busy={busy}>
      {room && <section className="lobby-versus" aria-label="Players">
        {host ? <PlayerCard name={host.name} role="Host" state={cardState(host.id, host.status === 'online')} me={host.id === me} index={0} /> : <WaitingCard />}
        <span className="lobby-vs" aria-hidden="true">VS</span>
        {guest ? <PlayerCard name={guest.name} role="Guest" state={cardState(guest.id, guest.status === 'online')} me={guest.id === me} index={1} /> : <WaitingCard />}
      </section>}
      {room && !other && <div className="room-code-card">
        <span className="room-code-label" aria-hidden="true">Room code</span>
        <h1 ref={heading} tabIndex={-1} aria-label={`Room ${room.code}`} className="code-tiles" style={{ '--count': room.code.length } as CSSProperties}>{[...room.code].map((letter, index) => <span aria-hidden="true" className="brand-tile" key={index}>{letter}</span>)}</h1>
        <div className="room-copy">
          {/* F-088 Q1: while alone, sharing the invitation is the next step, so it is the orange button. */}
          <button className="button button-primary room-invite" onClick={() => void copy(inviteLink, 'Invite link copied.')}>Copy Invite Link</button>
          <button className="back-button" onClick={() => void copy(room.code, 'Code copied.')}>Copy Code</button>
          <InviteQr url={inviteLink} full={false} />
        </div>
      </div>}
      {error && <div role="alert"><p className="notice" key={error}>{error}</p></div>}
      {notice && <p className="notice" role="status" key={notice}>{notice}</p>}
      {copyFallback && <label className="invite-field">Copy text<input readOnly autoFocus value={copyFallback} onFocus={event => event.currentTarget.select()} /></label>}
      {busy && <p role="status">Connecting…</p>}
      {!room && practiceSetup ? <>
        <section className="lobby-versus" aria-label="Players">
          <PlayerCard name={username} role="You" state="ready" me index={0} />
          <span className="lobby-vs" aria-hidden="true">VS</span>
          <PlayerCard name="Computer" role={`Level ${practiceSetup.level}${practiceSetup.evolve ? ' · Evolve' : ''}`} state="ready" me={false} index={1} />
        </section>
        <section className="match-settings" aria-label="Practice settings">
          <ModeCards value={practiceSetup.settings.mode} onChange={mode => changePractice({ settings: { ...practiceSetup.settings, mode } })} />
          <ModeOptions settings={practiceSetup.settings} onChange={next => changePractice({ settings: { ...practiceSetup.settings, ...next } })} />
          <span className="setting-label">Computer</span><div className="setting-group">
            <Stepper label="Computer level" value={practiceSetup.level} min={BOT_MIN_LEVEL} max={BOT_MAX_LEVEL} lowerLabel="Lower computer level" raiseLabel="Raise computer level" onChange={level => changePractice({ level })} />
            <label className="toggle-row"><span>Evolve</span><input checked={practiceSetup.evolve} onChange={event => changePractice({ evolve: event.target.checked })} type="checkbox" /></label>
          </div>
          {practiceSetup.evolve && <p className="field-hint">The level goes up one after your win and down one after a loss. A close match keeps it.</p>}
          <span className="setting-label">Rules</span><div className="setting-group">
            <Segmented label="Rules" value={practiceSetup.settings.rules} options={[{ value: 'modern', label: 'Modern' }, { value: 'classic', label: 'Classic' }]} onChange={rules => changePractice({ settings: { ...practiceSetup.settings, rules } })} />
            <Stepper label="Starting level" value={practiceSetup.settings.startLevel} min={0} max={19} lowerLabel="Lower starting level" raiseLabel="Raise starting level" onChange={startLevel => changePractice({ settings: { ...practiceSetup.settings, startLevel } })} />
          </div>
        </section>
        <div className="lobby-actions">
          <button className="button button-primary lobby-big" onClick={startPractice}>Start Practice</button>
        </div>
        <div className="room-actions">
          <button className="back-button" onClick={() => crossFade(() => setPracticeSetup(null))}>Leave Practice</button>
        </div>
      </> : room ? <>
        {other && otherUid && <Rivalry ownUid={`nk:${player}`} otherUid={otherUid} ownName={username} otherName={other.name} />}
        {/* F-088: three blocks: the players (above), the match settings, then the actions. */}
        <section className="match-settings" aria-label="Match settings">
          <ModeCards value={data.settings.mode} onChange={isHost ? mode => saveSettings({ mode }) : undefined} />
          <ModeOptions settings={data.settings} onChange={isHost ? next => saveSettings(next) : undefined} />
          {isHost ? <><span className="setting-label">Rules</span><div className="setting-group">
            <Segmented label="Rules" value={data.settings.rules} options={[{ value: 'modern', label: 'Modern' }, { value: 'classic', label: 'Classic' }]} onChange={rules => saveSettings({ rules })} />
            <Stepper label="Starting level" value={data.settings.startLevel} min={0} max={19} lowerLabel="Lower starting level" raiseLabel="Raise starting level" onChange={startLevel => saveSettings({ startLevel })} />
          </div></> : <>
            <p className="lobby-chooser">{hostName} chooses mode and rules</p>
            <dl className="match-rows">
              <div><dt>Rules</dt><dd>{data.settings.rules === 'modern' ? 'Modern' : 'Classic'}</dd></div>
              <div><dt>Starting level</dt><dd>{String(data.settings.startLevel).padStart(2, '0')}</dd></div>
            </dl>
          </>}
        </section>
        <div className="lobby-actions">
          {isHost && ready && <button className="button button-primary lobby-big" disabled={!canStart} onClick={() => { setError(''); room.start() }}>Start Match</button>}
          <button type="button" aria-pressed={ready} className={ready ? 'lobby-ready on lobby-big' : other ? 'button button-primary lobby-big' : 'secondary-card lobby-big'} onClick={() => setReady(value => !value)}>
            {ready && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}Ready
          </button>
          {startHint && <p role="status" className="lobby-hint">{startHint}</p>}
        </div>
        {other && <div className="invite-chip">
          <span className="invite-chip-label" aria-hidden="true">Room</span>
          <h1 ref={heading} tabIndex={-1} aria-label={`Room ${room.code}`}>{room.code}</h1>
          <button className="back-button" onClick={() => void copy(inviteLink, 'Invite link copied.')}>Copy Invite Link</button>
        </div>}
        {/* F-082 Q1 and Q3, F-088: the watch link and how many are watching on one row. */}
        <div className="lobby-watch-row">
          {watchers > 0 && <p className="lobby-watchers" role="status"><EyeIcon />{watchers} watching</p>}
          <button className="back-button" onClick={() => void copy(watchLink(room.code), 'Watch link copied.')}>Copy Watch Link</button>
        </div>
        <div className="room-actions">
          {/* T-009 Q1: as in the Firebase version, the host can hand the host role to the guest in the lobby. */}
          {isHost && other && otherOnline && (state?.phase === 'lobby' || state?.phase === 'ended') && <button className="back-button" onClick={() => { setError(''); room.handover(other.id) }}>Transfer Host</button>}
          <button className="back-button" onClick={leaveRoom}>Leave Lobby</button>
        </div>
      </> : <>
        {/* F-088: no card around a single button; the host button stands on its own. */}
        <section className="mp-host-plain" aria-label="Host a game">
          <button className="button button-primary" disabled={busy || !online} onClick={() => void connect(() => createRoom(username))}>Host Game</button>
          {lastRoom && <button className="secondary-card" disabled={busy || !online} onClick={() => void connect(() => joinRoom(username, lastRoom))}>Rejoin Last Room</button>}
          {!online && <p className="field-hint" role="status">Hosting and joining need a connection.</p>}
        </section>
        <form className="mp-choice mp-join" aria-labelledby="join-heading" onSubmit={event => { event.preventDefault(); void connect(() => joinRoom(username, code)) }}>
          <div className="mp-choice-head"><span className="brand-tile" aria-hidden="true"><HashIcon /></span><h2 id="join-heading">Join a game</h2></div>
          <label htmlFor="join-room-code" className="code-entry-label">Room code</label>
          <div className="code-entry" style={{ '--count': slots } as CSSProperties}>
            <input autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" id="join-room-code" maxLength={6} value={code} onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
            {Array.from({ length: slots }, (_, index) => <span aria-hidden="true" key={index} className={index < code.length ? 'brand-tile filled' : index === code.length ? 'code-slot next' : 'code-slot'}>{code[index] ?? ''}</span>)}
          </div>
          <button className={code.length === 6 ? 'button button-primary' : 'secondary-card join-idle'} disabled={busy || !online || code.length !== 6} type="submit">Join Game</button>
          {onWatch && <button type="button" className="secondary-card join-watch" disabled={busy || !online || code.length !== 6} onClick={() => { roomRef.current?.leave(); onWatch(code) }}>Watch Game</button>}
        </form>
        {/* F-098 Q1: practice against the computer; it runs on this device, also offline. */}
        <button className="secondary-card mp-practice" disabled={busy} onClick={() => crossFade(() => setPracticeSetup(readPractice()))}>Practice vs Computer</button>
      </>}
    </section>
  </main>
    {room && live && <NetLiveGame key={`${live.code}:${live.round}`} backRef={liveBack} watchers={watchers} room={room} round={live} options={options} paused={Boolean(state?.paused)} onExit={toLobby} onConnection={setConnection} restored={restored} otherUid={hellos[live.otherId] ? `nk:${hellos[live.otherId]}` : undefined} />}
    {practice && <NetLiveGame key={`practice:${practice.round.round}`} backRef={liveBack} room={practice.room} round={practice.round} options={practiceOptions} paused={false} onExit={leavePracticeMatch} onConnection={() => {}} />}
    {completed && practice && <MatchResults result={completed.result} uid={completed.uid} saving={false} saveError="" actionError="" busy={false} practice={`Level ${practice.level}`} practiceNote={evolveNote} onRetrySave={() => {}} onLobby={startPractice} onMenu={() => { practice.room.stop(); setPractice(null); back() }} />}
    {completed && !practice && <MatchResults result={completed.result} uid={completed.uid} saving={saving} saveError={saveError} actionError="" busy={false} connection={connection ? summaryLine(connection) : undefined} onRetrySave={() => onCompleted(completed.result, completed.uid)} onLobby={toLobby} onMenu={back} />}
  </>
}
