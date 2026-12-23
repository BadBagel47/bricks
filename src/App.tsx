import { lineClearEffect } from './ui/board-effects.ts'
import type { ClearEffect } from './ui/board-effects.ts'
import { SubpageBar } from './ui/SubpageBar.tsx'
import { EmptyScores } from './ui/EmptyScores.tsx'
import { CrossIcon, KeyName } from './ui/KeyName.tsx'
import { LoadingScreen } from './ui/LoadingScreen.tsx'
import { ScreenPairing, ScreenPrivacy, ScreenSettings, soloSummary, useScreenFeed } from './screen-feed/index.tsx'
import { MultiplayerHighscores } from './multiplayer/ResultViews.tsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { advanceGame, createGame, dispatch } from './engine/index.ts'
import { BattleGame } from './engine/battle.ts'
import { blitzFrames, clockText, elapsedText, MODE_LABEL, RISING_HOLE_RUN, risingFrame, soloOptions } from './multiplayer/modes.ts'
import { RisingCard } from './ui/RisingCard.tsx'
import { SoloModeRow, SwapText } from './ui/SoloModeRow.tsx'
import { BLITZ_MINUTES, LISTED_SOLO_MODES, RISING_PACES, SOLO_MODES, soloOption } from './persistence.ts'
import type { NetMode } from './net/protocol.ts'
import { NET_MODES } from './net/protocol.ts'
import type { GameAction, GameEvent, GameState } from './engine/index.ts'
import { ACTION_LABELS, actionForCode, clearSecondKey, DEFAULT_BINDINGS, INPUT_ACTIONS, isRepeatable, keyLabel, parseBindings, remapKey } from './input/keyboard.ts'
import type { InputAction, KeyboardBindings, KeySlot } from './input/keyboard.ts'
import { DEFAULT_GAMEPAD_BINDINGS, gamepadActions, gamepadButtonLabel, parseGamepadBindings, remapGamepadButton } from './input/gamepad.ts'
import type { GamepadBindings } from './input/gamepad.ts'
import { HeldInputs, repeatTiming } from './input/repeat.ts'
import { actionAllowed, hardDropAllowed, softDropAllowed } from './input/drop-mode.ts'
import { HoldBox, NextQueue, Playfield, PiecePreview, TouchControls, TouchPreview } from './ui/GameViews.tsx'
import { LayoutEditor } from './ui/LayoutEditor.tsx'
import { useChoiceKeys } from './ui/choice-keys.ts'
import { useSettingsKeys } from './ui/settings-keys.ts'
import { useHeadlineFitsLogo } from './ui/fit-headline.ts'
import { LoadErrorBoundary } from './ui/LoadErrorBoundary.tsx'
import { importOrReload, takeReopen } from './ui/reload-after-update.ts'
import { ColorPreview, Segmented, Stepper } from './ui/SettingsControls.tsx'
import { addHighscore, DEFAULT_PERSONAL_SETTINGS, DEFAULT_SINGLE_PLAYER_SETTINGS, modeRecords, parseHighscores, parsePersonalSettings, parseSinglePlayerSettings, serializeHighscores } from './persistence.ts'
import type { BlitzMinutes, HighscoreRecord, PersonalSettings, RisingPaceChoice, SinglePlayerSettings, SoloMode } from './persistence.ts'
import { BricksAudio } from './audio/synth.ts'
import './App.css'
import { cloudflareLink, watchLinkCode } from './net/links.ts'
import { ConnectionComparison } from './multiplayer/ConnectionComparison.tsx'
import { useOnline } from './offline/online.ts'
import { useFitLock, usePageLock, useScrollTopOnChange } from './ui/page-lock.ts'
import { setUpdateSafe } from './offline/register.ts'
import { useBackNavigation } from './ui/back-navigation.ts'
import type { MutableRefObject } from 'react'
import { crossFade, reducedMotion } from './ui/motion.ts'
import { DEFAULT_RULES_CHOICE, engineRules, playRules, RULE_KEYS, RULE_LABELS, rulesLabel } from './play-rules.ts'
import type { PlayRules } from './play-rules.ts'
import { enterFullscreen, exitFullscreen, fullscreenActive, fullscreenSupported, rememberFullscreen, hasTouchScreen, restoreFullscreenOnFirstInput, runsAsInstalledApp } from './ui/fullscreen.ts'

const USERNAME_KEY = 'bricks.username'
const CONTROLS_KEY = 'bricks.controls.v1'
const GAMEPAD_CONTROLS_KEY = 'bricks.gamepad-controls.v1'
const PERSONAL_KEY = 'bricks.personal.v1'
const SINGLE_PLAYER_KEY = 'bricks.single-player.v1'
const HIGHSCORES_KEY = 'bricks.highscores.v1'
// F-084 Q1: Battle before Score Duel, as in the 2 Players lobby.
// F-100: 1 Player and 2 Players, each with a row for its modes below.
const SCORE_TABS = [{ id: 'single', label: '1 Player' }, { id: 'multi', label: '2 Players' }] as const
type View = 'welcome' | 'menu' | 'settings' | 'highScores' | 'game' | 'multiplayer' | 'layout' | 'watch'
/** Presses that arrive right after game over were meant for the last piece (B-006). */
const GAME_OVER_INPUT_GUARD_MS = 700

// B-040: after a new version is published these files are gone from an older open page; reload once.
const NetMultiplayer = lazy(importOrReload(() => import('./net/NetMultiplayer.tsx'), 'multiplayer'))
const NetWatch = lazy(importOrReload(() => import('./net/NetWatch.tsx'), 'multiplayer'))

function readControls() {
  try { return parseBindings(localStorage.getItem(CONTROLS_KEY)) } catch { return parseBindings(null) }
}

function readGamepadControls() {
  try { return parseGamepadBindings(localStorage.getItem(GAMEPAD_CONTROLS_KEY)) } catch { return parseGamepadBindings(null) }
}

function readStored<T>(key: string, parse: (raw: string | null) => T, fallback: T): T {
  try { return parse(localStorage.getItem(key)) } catch { return fallback }
}

function connectedGamepads(): Gamepad[] {
  try {
    return Array.from(navigator.getGamepads?.() ?? []).filter((pad): pad is Gamepad => Boolean(pad?.connected))
  } catch {
    // Some browsers or embedding policies disable the API; keyboard and touch stay usable.
    return []
  }
}

function makeRunId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** F-091: this device has used a keyboard or a controller (then their settings are shown). */
const USED_KEYBOARD_KEY = 'bricks.used-keyboard.v1', USED_CONTROLLER_KEY = 'bricks.used-controller.v1'
function readFlag(key: string) { try { return localStorage.getItem(key) === '1' } catch { return false } }
function saveFlag(key: string) { try { localStorage.setItem(key, '1') } catch { /* Shown for this visit only. */ } }

/** The screen on show (each view renders one <main> in #root). */
const currentScreen = () => document.querySelector<HTMLElement>('#root main')

function readUsername() {
  try {
    const name = localStorage.getItem(USERNAME_KEY)?.trim() ?? ''
    return name.length >= 2 && name.length <= 16 ? name : ''
  } catch { return '' }
}

function App() {
  const [username, setUsername] = useState(readUsername)
  const [draft, setDraft] = useState(username)
  // F-082: a watch link opens the viewer at once, also before a player name is chosen.
  const [view, setViewState] = useState<View>(() => watchLinkCode() ? 'watch' : username ? (cloudflareLink() || takeReopen(sessionStorage) === 'multiplayer' ? 'multiplayer' : 'menu') : 'welcome')
  const [watchCode, setWatchCode] = useState(() => watchLinkCode())
  const [notice, setNotice] = useState('')
  const [gameAnnouncement, setGameAnnouncement] = useState('')
  const [bindings, setBindings] = useState<KeyboardBindings>(readControls)
  const [capture, setCapture] = useState<{ action: InputAction; slot: KeySlot } | null>(null)
  const [captureError, setCaptureError] = useState('')
  const [gamepadBindings, setGamepadBindings] = useState<GamepadBindings>(readGamepadControls)
  const [gamepadCapture, setGamepadCapture] = useState<InputAction | null>(null)
  const [gamepadCaptureError, setGamepadCaptureError] = useState('')
  const [controllerStatus, setControllerStatus] = useState('No controller detected')
  const [personal, setPersonal] = useState<PersonalSettings>(() => readStored(PERSONAL_KEY, parsePersonalSettings, DEFAULT_PERSONAL_SETTINGS))
  // The game starts instantly: a transition would briefly swallow the first taps.
  function setView(next: View) { crossFade(() => setViewState(next), next === 'game') }
  // F-064: the installed home-screen app is always fullscreen, so it shows no fullscreen button.
  const [canFullscreen] = useState(() => fullscreenSupported(document) && !runsAsInstalledApp(window, document))
  const [touchScreen] = useState(() => hasTouchScreen(window))
  // F-091 Q1 (rec): on touch screens Keyboard and Controller settings appear once a key or controller is used.
  const [usedKeyboard, setUsedKeyboard] = useState(() => readFlag(USED_KEYBOARD_KEY))
  const [usedController, setUsedController] = useState(() => readFlag(USED_CONTROLLER_KEY))
  useEffect(() => { if (usedKeyboard) saveFlag(USED_KEYBOARD_KEY) }, [usedKeyboard])
  useEffect(() => { if (usedController) saveFlag(USED_CONTROLLER_KEY) }, [usedController])
  // A touch screen with a mouse or trackpad (a laptop, a tablet with a keyboard case) shows them from the start.
  const [finePointer] = useState(() => { try { return window.matchMedia('(any-pointer: fine)').matches } catch { return false } })
  useEffect(() => {
    if (usedKeyboard) return
    const seen = (event: KeyboardEvent) => { if (event.key !== 'Unidentified') setUsedKeyboard(true) }
    window.addEventListener('keydown', seen)
    return () => window.removeEventListener('keydown', seen)
  }, [usedKeyboard])
  const [showAllSettings, setShowAllSettings] = useState(false)
  // Web basics (punkt 1.6, owner Q1): resetting the player's own keys asks first.
  const [confirmReset, setConfirmReset] = useState<'keyboard' | 'controller' | null>(null)
  // F-071: arrow keys in Settings (not while a key or button is being chosen).
  const settingsRef = useRef<HTMLElement>(null)
  useSettingsKeys(settingsRef, { active: view === 'settings', paused: Boolean(capture || gamepadCapture) })
  const [isFullscreen, setIsFullscreen] = useState(() => fullscreenActive(document))
  useEffect(() => {
    const update = () => setIsFullscreen(fullscreenActive(document))
    document.addEventListener('fullscreenchange', update)
    document.addEventListener('webkitfullscreenchange', update)
    const stopRestore = canFullscreen ? restoreFullscreenOnFirstInput(document, localStorage) : () => {}
    return () => { document.removeEventListener('fullscreenchange', update); document.removeEventListener('webkitfullscreenchange', update); stopRestore() }
  }, [canFullscreen])
  async function toggleFullscreen() {
    if (fullscreenActive(document)) { rememberFullscreen(localStorage, false); await exitFullscreen(document) }
    else if (await enterFullscreen(document)) rememberFullscreen(localStorage, true)
  }
  // F-022: board effects. Ids restart the animations; the engine never sees them.
  const [clearFx, setClearFx] = useState<ClearEffect | null>(null)
  const [thump, setThump] = useState(0)
  const [levelUp, setLevelUp] = useState(0)
  const effectIdRef = useRef(0)
  const [singlePlayer, setSinglePlayer] = useState<SinglePlayerSettings>(() => readStored(SINGLE_PLAYER_KEY, parseSinglePlayerSettings, DEFAULT_SINGLE_PLAYER_SETTINGS))
  const [highscores, setHighscores] = useState<HighscoreRecord[]>(() => readStored(HIGHSCORES_KEY, parseHighscores, []))
  const [resultRank, setResultRank] = useState<number | null>(null)
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [game, setGame] = useState<GameState>(() => createGame())
  // F-066: arrow keys, Enter and Space on the start screen, the pause dialog and Game Over.
  const menuChoices = useRef<HTMLElement>(null), pauseChoices = useRef<HTMLElement>(null), gameOverChoices = useRef<HTMLElement>(null)
  useChoiceKeys(menuChoices, { active: view === 'menu' })
  useChoiceKeys(pauseChoices, { active: view === 'game' && game.status === 'paused' })
  useChoiceKeys(gameOverChoices, { active: view === 'game' && game.status === 'gameOver', guardMs: GAME_OVER_INPUT_GUARD_MS })
  // B-043: the start screen headline follows the logo's width.
  const heroCopy = useRef<HTMLDivElement>(null)
  useHeadlineFitsLogo(heroCopy, view === 'menu')
  const [gameSession, setGameSession] = useState(0)
  const previousViewRef = useRef(view)
  const online = useOnline()
  const gameScreen = useRef<HTMLElement>(null)
  usePageLock(view === 'game')
  // F-083: the external screen, if one is paired, follows the 1 Player game.
  useScreenFeed(view === 'game' ? soloSummary(game, personal.blockColors) : null)
  // B-051: the start screen does not scroll when it fits, and every screen change starts at the top.
  // B-051, B-059, B-060: every screen apart from the game is locked while its content fits the window.
  useFitLock(view !== 'game' && view !== 'layout', currentScreen, view)
  useScrollTopOnChange(view)
  // B-048: a downloaded new version takes over only where a reload interrupts nothing.
  useEffect(() => { setUpdateSafe(view === 'menu' || view === 'welcome' || view === 'settings' || view === 'highScores') }, [view])
  const gameRef = useRef(game)
  const bindingsRef = useRef(bindings)
  const gamepadBindingsRef = useRef(gamepadBindings)
  const controllerStatusRef = useRef(controllerStatus)
  const [scoreTab, setScoreTab] = useState<(typeof SCORE_TABS)[number]['id']>('single')
  const highscoresRef = useRef(highscores)
  const usernameRef = useRef(username)
  const runIdRef = useRef('')
  // F-100: Blitz and Rising run on the 60 Hz match clock of 2 Players (play time only, pauses excluded).
  const soloRef = useRef<BattleGame | null>(null)
  const soloModeRef = useRef<SoloMode>('endless')
  const playMsRef = useRef(0)
  const [soloMode, setSoloMode] = useState<SoloMode>('endless')
  // F-102: the run's Blitz time and Rising pace (chosen on the start screen).
  const [soloChoice, setSoloChoice] = useState<{ blitzMinutes: BlitzMinutes; risingPace: RisingPaceChoice }>({ blitzMinutes: 2, risingPace: 'normal' })
  const soloChoiceRef = useRef(soloChoice)
  const [modePulse, setModePulse] = useState(0)
  const [scoreBlitz, setScoreBlitz] = useState<BlitzMinutes | null>(null)
  const [scoreRising, setScoreRising] = useState<RisingPaceChoice | null>(null)
  const [soloFrame, setSoloFrame] = useState(0)
  const [scoreSoloMode, setScoreSoloMode] = useState<SoloMode>('endless')
  const [scoreDuoMode, setScoreDuoMode] = useState<NetMode>('battle')
  // F-100: best, list and record are per 1 Player mode; Rising counts time survived.
  const modeList = modeRecords(highscores, soloMode, soloOption(soloMode, soloChoice))
  const bestScore = modeList.length ? modeList[0] : null
  // F-046: the rules of the running game (the ghost piece and the high-score label follow them).
  const [gameRules, setGameRules] = useState<PlayRules>(() => playRules(DEFAULT_RULES_CHOICE))
  const gameRulesRef = useRef(gameRules)
  const gameOverAtRef = useRef(0)
  const audioRef = useRef<BricksAudio | null>(null)

  useLayoutEffect(() => {
    const viewChanged = previousViewRef.current !== view
    previousViewRef.current = view
    if (view !== 'game' && viewChanged) {
      document.querySelector<HTMLElement>('.shell h1')?.focus()
    }
  }, [view])

  useLayoutEffect(() => {
    if (view !== 'game') return
    const dialog = document.querySelector<HTMLElement>('.game-overlay [role="dialog"]')
    // Game over starts on its heading so Space presses meant for the last piece do nothing (B-014).
    if (dialog && !dialog.contains(document.activeElement)) (game.status === 'gameOver' ? dialog.querySelector<HTMLElement>('h1') : focusableControls(dialog)[0])?.focus()

    function containTab(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Tab') return
      const scope = document.querySelector<HTMLElement>('.game-overlay [role="dialog"]')
        ?? document.querySelector<HTMLElement>('main.game-shell')
      if (!scope) return
      const focusable = focusableControls(scope)
      if (!focusable.length) {
        if (scope.matches('main.game-shell')) event.preventDefault()
        return
      }
      // Cancel native navigation before it can move focus into browser chrome and trigger blur/pause.
      event.preventDefault()
      const activeIndex = focusable.indexOf(document.activeElement as HTMLElement)
      const nextIndex = activeIndex === -1
        ? (event.shiftKey ? focusable.length - 1 : 0)
        : (activeIndex + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length
      focusable[nextIndex].focus()
    }

    document.addEventListener('keydown', containTab, true)
    return () => document.removeEventListener('keydown', containTab, true)
  }, [game.status, view])

  function saveUsername(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = draft.trim()
    if (cleanName.length < 2 || cleanName.length > 16) return
    let saveFailed = false
    try { localStorage.setItem(USERNAME_KEY, cleanName) } catch { saveFailed = true }
    setCapture(null)
    setGamepadCapture(null)
    setUsername(cleanName)
    usernameRef.current = cleanName
    setView(view === 'welcome' && cloudflareLink() ? 'multiplayer' : 'menu')
    setNotice(saveFailed ? 'Your browser could not save this name. You can still continue.' : '')
  }

  /** Game over opens with focus on its heading, not on Play Again, so held or repeated
   *  Space presses meant for the last piece cannot restart (B-006, B-014). Enter or a tap restarts. */
  // F-080 (owner, 2026-11-30, Q1 and Q2 with recommendations): back goes back inside the game.
  const multiplayerBack: MutableRefObject<(() => boolean) | null> = useRef(null)
  const VIEW_DEPTH: Record<View, number> = { welcome: 0, menu: 0, settings: 1, highScores: 1, multiplayer: 1, game: 1, layout: 2, watch: 1 }
  useBackNavigation(VIEW_DEPTH[view], () => {
    if (view === 'game') {
      // Q1: a running game pauses; while paused nothing happens, so a game is never lost by accident.
      if (game.status === 'playing') { apply('pause'); return true }
      if (game.status === 'paused') return true
      audioRef.current?.leaveGame(); setCapture(null); setGamepadCapture(null); setView('menu'); return false
    }
    // Q2: in 2 Players back does what the screen's own buttons do (leave the room, ask before leaving a match).
    if (view === 'multiplayer') { if (multiplayerBack.current?.()) return true; setView('menu'); return false }
    if (view === 'watch') { stopWatching(); return false }
    if (view === 'layout') { setView('settings'); return false }
    if (view === 'settings') { setCapture(null); setGamepadCapture(null); setShowAllSettings(false); setView('menu'); return false }
    if (view === 'highScores') { setView('menu'); return false }
    return false
  })

  function startWatching(code: string) {
    history.replaceState(history.state, '', `${location.pathname}${location.search}#watch=${code}`)
    setWatchCode(code); setView('watch')
  }
  function stopWatching() {
    if (watchLinkCode()) history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    setWatchCode(null); setView(username ? 'menu' : 'welcome')
  }

  function playAgain() {
    if (performance.now() - gameOverAtRef.current >= GAME_OVER_INPUT_GUARD_MS) beginGame()
  }

  function beginGame(chosen?: SoloMode, settings: SinglePlayerSettings = singlePlayer) {
    // B-045: 1 Player is always open (owner, 2026-11-25), so it starts at once without asking a server.
    const audio = audioRef.current ?? new BricksAudio(personal)
    audioRef.current = audio
    audio.unlock()
    setGameAnnouncement('')
    const rules = playRules(singlePlayer.rules)
    gameRulesRef.current = rules
    setGameRules(rules)
    const mode = typeof chosen === 'string' ? chosen : singlePlayer.mode
    // F-106 Zen: the speed stays at the starting level.
    const fresh = createGame({ startLevel: singlePlayer.startLevel, hardDropEnabled: personal.hardDropEnabled, holdEnabled: rules.hold, rules: engineRules(rules), steadySpeed: mode === 'zen' })
    soloModeRef.current = mode
    setSoloMode(mode)
    playMsRef.current = 0
    setSoloFrame(0)
    const choice = { blitzMinutes: settings.blitzMinutes, risingPace: settings.risingPace }
    soloChoiceRef.current = choice
    setSoloChoice(choice)
    soloRef.current = mode === 'endless' || mode === 'zen' ? null : new BattleGame(fresh, fresh.randomizer.seed, 'guest', soloOptions(mode, choice))
    audio.beginGame(personal)
    // F-106: Zen's music stays calm (no danger build-up) until it has its own track.
    if (mode !== 'zen') audio.setDanger(fresh.board)
    runIdRef.current = makeRunId()
    setGameSession((session) => session + 1)
    setResultRank(null)
    setIsNewRecord(false)
    gameRef.current = fresh
    setGame(fresh)
    setView('game')
    setNotice('')
  }

  function commitGame(next: GameState, events: readonly GameEvent[] = []) {
    const previous = gameRef.current
    if (next === previous) return
    gameRef.current = next
    setGame(next)
    audioRef.current?.handleEvents(events)
    if (events.some((event) => event.type === 'linesCleared')) {
      const effect = lineClearEffect(previous, next, ++effectIdRef.current)
      if (effect) { setClearFx(effect); window.setTimeout(() => setClearFx((current) => current?.id === effect.id ? null : current), 450) }
    }
    if (events.some((event) => event.type === 'hardDropped')) setThump(++effectIdRef.current)
    if (events.some((event) => event.type === 'levelChanged')) setLevelUp(++effectIdRef.current)
    const announcements = events.flatMap((event) => {
      if (event.type === 'linesCleared') return [`${event.count} ${event.count === 1 ? 'line' : 'lines'} cleared.`]
      if (event.type === 'levelChanged') return [`Level ${event.to}.`]
      if (event.type === 'paused') return ['Game paused.']
      if (event.type === 'resumed') return ['Game resumed.']
      if (event.type === 'gameOver') return [soloRef.current?.ending === 'time' ? `Time's up. Final score ${next.score.toLocaleString()}.` : soloModeRef.current === 'rising' ? `Game over. Survived ${elapsedText(soloRef.current?.endedFrame ?? 0)}.` : `Game over. Final score ${next.score.toLocaleString()}.`]
      return []
    })
    if (announcements.length) setGameAnnouncement(announcements.join(' '))
    if (soloModeRef.current !== 'zen' && events.some((event) => event.type === 'locked' || event.type === 'linesCleared')) audioRef.current?.setDanger(next.board)
    if (previous.status !== 'gameOver' && next.status === 'gameOver' && soloModeRef.current === 'zen') {
      // F-106: Zen keeps no High Scores.
      gameOverAtRef.current = performance.now()
      setResultRank(null); setIsNewRecord(false)
    } else if (previous.status !== 'gameOver' && next.status === 'gameOver') {
      gameOverAtRef.current = performance.now()
      const result = addHighscore(highscoresRef.current, {
        id: runIdRef.current,
        username: usernameRef.current || 'Player',
        score: next.score,
        level: next.level,
        lines: next.lines,
        rules: rulesLabel(gameRulesRef.current),
        achievedAt: new Date().toISOString(),
        mode: soloModeRef.current,
        option: soloOption(soloModeRef.current, soloChoiceRef.current),
        ...(soloModeRef.current === 'rising' ? { frames: soloRef.current?.endedFrame ?? soloRef.current?.frame ?? 0 } : {}),
      })
      highscoresRef.current = [...result.records]
      setHighscores([...result.records])
      setResultRank(result.rank)
      setIsNewRecord(result.isNewRecord)
      try { localStorage.setItem(HIGHSCORES_KEY, serializeHighscores(result.records)) }
      catch { setNotice('Your browser could not save this score.') }
    }
  }

  /** Returns true when the piece locked (B-044: a swipe then stops). */
  function apply(action: GameAction): boolean {
    if (!actionAllowed(action, personal.dropMode)) return false
    const transition = soloRef.current ? soloRef.current.action(action) : dispatch(gameRef.current, action)
    commitGame(transition.state, transition.events)
    return transition.events.some(event => event.type === 'locked')
  }

  function savePersonal(next: PersonalSettings) {
    setPersonal(next)
    audioRef.current?.updateSettings(next)
    try { localStorage.setItem(PERSONAL_KEY, JSON.stringify(next)) }
    catch { setNotice('Your browser could not save this setting.') }
  }

  function saveSinglePlayer(next: SinglePlayerSettings) {
    setSinglePlayer(next)
    try { localStorage.setItem(SINGLE_PLAYER_KEY, JSON.stringify(next)) }
    catch { setNotice('Your browser could not save this setting.') }
  }

  function resetKeyboardBindings() {
    setCapture(null)
    setCaptureError('')
    const defaults = { ...DEFAULT_BINDINGS, second: { ...DEFAULT_BINDINGS.second } }
    setBindings(defaults)
    bindingsRef.current = defaults
    try { localStorage.setItem(CONTROLS_KEY, JSON.stringify(defaults)) }
    catch { setNotice('Your browser could not save this setting.') }
  }

  function resetGamepadBindings() {
    setGamepadCapture(null)
    setGamepadCaptureError('')
    const defaults = { ...DEFAULT_GAMEPAD_BINDINGS }
    setGamepadBindings(defaults)
    gamepadBindingsRef.current = defaults
    try { localStorage.setItem(GAMEPAD_CONTROLS_KEY, JSON.stringify(defaults)) }
    catch { setNotice('Your browser could not save this setting.') }
  }

  function updateControllerStatus(status: string) {
    if (controllerStatusRef.current === status) return
    controllerStatusRef.current = status
    setControllerStatus(status)
    if (status.startsWith('Gamepad connected')) setUsedController(true)
  }

  useEffect(() => {
    const check = () => {
      const pad = connectedGamepads()[0]
      updateControllerStatus(pad ? `Gamepad connected${pad.mapping ? ` · ${pad.mapping}` : ''}` : 'No controller detected')
    }
    const timer = window.setInterval(check, 600)
    window.addEventListener('gamepadconnected', check)
    window.addEventListener('gamepaddisconnected', check)
    check()
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('gamepadconnected', check)
      window.removeEventListener('gamepaddisconnected', check)
    }
  }, [])

  useEffect(() => {
    if (view !== 'settings' || !gamepadCapture) return
    let frame = 0
    const pressedBefore = new Set<string>()
    const poll = () => {
      const pads = connectedGamepads()
      let captured: number | null = null
      const pressedNow = new Set<string>()
      for (const pad of pads) {
        for (let index = 0; index < pad.buttons.length; index++) {
          const button = pad.buttons[index]
          if (!button.pressed && button.value < 0.55) continue
          const key = `${pad.index}:${index}`
          pressedNow.add(key)
          if (captured === null && !pressedBefore.has(key)) captured = index
        }
      }
      pressedBefore.clear()
      for (const key of pressedNow) pressedBefore.add(key)
      if (captured !== null) {
        try {
          const next = remapGamepadButton(gamepadBindingsRef.current, gamepadCapture, captured)
          setGamepadBindings(next)
          gamepadBindingsRef.current = next
          localStorage.setItem(GAMEPAD_CONTROLS_KEY, JSON.stringify(next))
          setGamepadCapture(null)
          setGamepadCaptureError('')
        } catch (error) {
          setGamepadCaptureError(error instanceof Error ? error.message : 'This controller button cannot be assigned.')
        }
      }
      frame = requestAnimationFrame(poll)
    }
    frame = requestAnimationFrame(poll)
    return () => cancelAnimationFrame(frame)
  }, [gamepadCapture, view])

  // F-100: Blitz's time and Rising's clock are drawn a few times a second.
  useEffect(() => {
    if (view !== 'game' || soloMode === 'endless') return
    const timer = setInterval(() => setSoloFrame(soloRef.current?.frame ?? 0), 200)
    return () => clearInterval(timer)
  }, [view, soloMode])

  // F-103: Blitz's last ten seconds tick (higher in the last three); in Rising a soft tick says a row is due.
  const soloTickSecond = view === 'game' && soloMode === 'blitz' && game.status === 'playing' ? Math.ceil((blitzFrames(soloChoice.blitzMinutes) - soloFrame) / 60) : null
  const heardSoloSecond = useRef<number | null>(null)
  useEffect(() => {
    if (soloTickSecond === null || soloTickSecond === heardSoloSecond.current) return
    heardSoloSecond.current = soloTickSecond
    if (soloTickSecond >= 1 && soloTickSecond <= 10) audioRef.current?.cue(soloTickSecond <= 3 ? 'countdownTickHigh' : 'countdownTick')
  }, [soloTickSecond])
  const soloRisen = view === 'game' && soloMode === 'rising' ? soloRef.current?.received ?? 0 : 0
  const heardSoloRise = useRef(soloRisen)
  useEffect(() => {
    if (soloRisen > heardSoloRise.current && game.status === 'playing') audioRef.current?.cue('risingTick')
    heardSoloRise.current = soloRisen
  }, [soloRisen, game.status])

  // F-056: the player's key repeat settings, for keyboard, controller and touch buttons.
  const repeat = useMemo(() => repeatTiming(personal.repeatDelay, personal.repeatSpeed), [personal.repeatDelay, personal.repeatSpeed])
  useEffect(() => {
    if (view !== 'game') return
    let frame = 0
    let previous = 0
    const held = new HeldInputs(repeat)
    let previousPadActions = new Set<InputAction>()
    let previousPadIndex: number | null = null
    const stopRepeats = () => held.clear()
    const onKeyDown = (event: KeyboardEvent) => {
      const action = event.code === 'Escape' ? 'pause' : actionForCode(bindingsRef.current, event.code)
      if (!action) return
      if (action !== 'pause' && gameRef.current.status !== 'playing') return
      event.preventDefault()
      if (event.repeat) return
      if (action === 'pause') {
        if (gameRef.current.status === 'paused') apply('resume')
        else if (gameRef.current.status === 'playing') apply('pause')
        stopRepeats()
        return
      }
      if (gameRef.current.status !== 'playing') return
      apply(action as GameAction)
      if (isRepeatable(action)) held.press(event.code, action, performance.now())
    }
    const onKeyUp = (event: KeyboardEvent) => held.release(event.code)
    const onVisibility = () => {
      previous = 0
      if (document.hidden && gameRef.current.status === 'playing') apply('pause')
      stopRepeats()
    }
    const onBlur = () => {
      previous = 0
      stopRepeats()
      if (gameRef.current.status === 'playing') apply('pause')
    }
    const pollGamepad = (now: number) => {
      const pad = connectedGamepads()[0]
      updateControllerStatus(pad ? `Gamepad connected${pad.mapping ? ` · ${pad.mapping}` : ''}` : 'No controller detected')
      const actions = pad ? gamepadActions(pad, gamepadBindingsRef.current) : new Set<InputAction>()
      if (pad?.index !== previousPadIndex) {
        held.clearSource('pad:')
        previousPadActions = new Set()
        previousPadIndex = pad?.index ?? null
      }
      for (const action of previousPadActions) if (!actions.has(action)) held.release(`pad:${action}`)
      for (const action of actions) {
        const wasDown = previousPadActions.has(action)
        if (action === 'pause') {
          if (!wasDown) {
            if (gameRef.current.status === 'paused') apply('resume')
            else if (gameRef.current.status === 'playing') apply('pause')
            stopRepeats()
          }
        } else if (gameRef.current.status === 'playing') {
          if (!wasDown) {
            apply(action)
            if (isRepeatable(action)) held.press(`pad:${action}`, action, now)
          }
        }
      }
      previousPadActions = actions
    }
    const tick = (now: number) => {
      pollGamepad(now)
      if (previous && gameRef.current.status === 'playing') {
        const solo = soloRef.current
        let transition
        playMsRef.current += now - previous
        if (solo) {
          transition = solo.advanceTo(Math.floor(playMsRef.current * 60 / 1000))
          // Blitz ends at its time without a top-out; it still sounds and saves like a game over.
          if (solo.ending === 'time' && gameRef.current.status === 'playing') transition = { ...transition, events: [...transition.events, { type: 'gameOver' as const }] }
        } else transition = advanceGame(gameRef.current, now - previous)
        if (transition.events.length) commitGame(transition.state, transition.events)
        else gameRef.current = transition.state
        for (const action of held.due(now)) apply(action)
      }
      previous = now
      frame = requestAnimationFrame(tick)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [view, gameSession, repeat])

  useEffect(() => {
    if (view !== 'settings' || !capture) return
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault()
      try {
        const next = remapKey(bindingsRef.current, capture.action, event.code, capture.slot)
        setBindings(next)
        bindingsRef.current = next
        localStorage.setItem(CONTROLS_KEY, JSON.stringify(next))
        setCapture(null)
        setCaptureError('')
      } catch (error) {
        setCaptureError(error instanceof Error ? error.message : 'This key cannot be assigned.')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [capture, view])

  if (view === 'welcome') return <main className="shell welcome-shell">
    <section className="welcome-card" aria-labelledby="welcome-title">
      <Brand hero />
      <h1 id="welcome-title" tabIndex={-1}>Enter your name</h1>
      <form className="name-form" autoComplete="off" data-1p-ignore onSubmit={saveUsername}>
        <label htmlFor="player-name">Player name</label>
        {/* B-042: not a login field, so password managers leave it alone. */}
        <div className="name-field"><input autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" enterKeyHint="done" autoFocus id="player-name" name="player-name" maxLength={16} minLength={2} onChange={(event) => setDraft(event.target.value)} required value={draft} /><span className="name-count" aria-hidden="true">{draft.length}/16</span></div>
        <span className="field-hint">2–16 characters</span>
        {notice && <p className="notice" role="status" key={notice}>{notice}</p>}
        <button className="button button-primary" type="submit">Continue</button>
      </form>
    </section>
  </main>

  if (view === 'multiplayer') return <LoadErrorBoundary onBack={() => setView('menu')}><Suspense fallback={<LoadingScreen />}><NetMultiplayer preferences={{ personal, bindings, gamepadBindings }} username={username} onBack={() => setView('menu')} onWatch={startWatching} backRef={multiplayerBack} /></Suspense></LoadErrorBoundary>

  if (view === 'watch' && watchCode) return <LoadErrorBoundary onBack={stopWatching}><Suspense fallback={<LoadingScreen />}><NetWatch key={watchCode} code={watchCode} colors={personal.blockColors} onBack={stopWatching} /></Suspense></LoadErrorBoundary>
  const showKeyboardSettings = !touchScreen || finePointer || showAllSettings || usedKeyboard
  const showControllerSettings = !touchScreen || finePointer || showAllSettings || usedController
  const standardPad = !controllerStatus.startsWith('Gamepad connected') || controllerStatus.endsWith('standard')
  const settingsSections: [string, string][] = [['personal', 'Personal'], ['1-player', '1 Player'], ['display', 'Display'], ['audio', 'Audio'], ...((touchScreen || showAllSettings) ? [['touch', 'Touch']] as [string, string][] : []), ['controls', 'Controls'], ...(showKeyboardSettings ? [['keyboard', 'Keyboard']] as [string, string][] : []), ...(showControllerSettings ? [['controller', 'Controller']] as [string, string][] : []), ['privacy', 'Privacy']]
  if (view === 'settings') return <main className="shell" ref={settingsRef}>
    <SubpageBar title="Settings" onBack={() => { setCapture(null); setGamepadCapture(null); setShowAllSettings(false); setView('menu') }} />
    <section className="settings-card">
      {/* F-070: Shift-click on Settings shows every setting for this visit. */}
      {showAllSettings && <p className="notice settings-all" role="status">Showing all settings</p>}
      {/* F-091: jump to a section instead of scrolling the whole page. */}
      <nav className="settings-jump" aria-label="Settings sections">{settingsSections.map(([id, label]) => <button key={id} type="button" onClick={() => document.getElementById(`settings-${id}`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })}>{label}</button>)}</nav>
      <h2 className="settings-heading" id="settings-personal">Personal</h2>
      <form className="name-form" autoComplete="off" data-1p-ignore onSubmit={saveUsername}>
        <label htmlFor="settings-player-name">Player name</label>
        {/* B-042: not a login field, so password managers leave it alone. */}
        <input autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" enterKeyHint="done" id="settings-player-name" name="player-name" maxLength={16} minLength={2} onChange={(event) => setDraft(event.target.value)} required value={draft} />
        <span className="field-hint">2–16 characters</span>
        {/* F-091: the name is saved with Enter or this button, which only appears when the name has changed. */}
        {draft.trim() !== username && <button className="back-button name-save" type="submit">Save Name</button>}
      </form>
      <h2 className="settings-heading" id="settings-1-player">1 Player</h2>
      <span className="setting-label">Rules</span>
      <Segmented label="Rules" value={singlePlayer.rules.preset} options={[{ value: 'modern', label: 'Modern' }, { value: 'classic', label: 'Classic' }, { value: 'custom', label: 'Custom' }]} onChange={(preset) => saveSinglePlayer({ ...singlePlayer, rules: preset === 'custom' && singlePlayer.rules.preset !== 'custom' ? { preset, custom: playRules(singlePlayer.rules) } : { ...singlePlayer.rules, preset } })} />
      {singlePlayer.rules.preset === 'custom'
        ? <div className="settings-appear"><div className="setting-group">{RULE_KEYS.map((key) => <label className="toggle-row" key={key}><span>{RULE_LABELS[key]}</span><input checked={singlePlayer.rules.custom[key]} onChange={(event) => saveSinglePlayer({ ...singlePlayer, rules: { preset: 'custom', custom: { ...singlePlayer.rules.custom, [key]: event.target.checked } } })} type="checkbox" /></label>)}</div></div>
        : <span className="field-hint rules-summary" key={singlePlayer.rules.preset}>{singlePlayer.rules.preset === 'modern' ? '7-bag, wall kicks, lock delay, 3 next pieces, hold, ghost piece and pieces above the board.' : 'As the original NES game.'}</span>}
      <div className="setting-group">
        <Stepper label="Starting level" value={singlePlayer.startLevel} min={0} max={19} lowerLabel="Lower starting level" raiseLabel="Raise starting level" onChange={(startLevel) => saveSinglePlayer({ ...singlePlayer, startLevel })} />
      </div>
      <h2 className="settings-heading" id="settings-display">Display</h2>
      <span className="setting-label">Block colors</span>
      <Segmented label="Block colors" value={personal.blockColors} options={[{ value: 'level', label: 'Retro' }, { value: 'tones', label: 'Tones' }, { value: 'classic', label: 'Vivid' }]} onChange={(blockColors) => savePersonal({ ...personal, blockColors })} />
      <ColorPreview colors={personal.blockColors} level={singlePlayer.startLevel} />
      <h2 className="settings-heading" id="settings-audio">Audio</h2>
      <div className="setting-group">
      <label className="toggle-row"><span>Music</span><input checked={personal.musicEnabled} onChange={(event) => savePersonal({ ...personal, musicEnabled: event.target.checked })} type="checkbox" /></label>
      <label className="audio-volume"><span>Music volume</span><input aria-label="Music volume" max="100" min="0" onChange={(event) => savePersonal({ ...personal, musicVolume: Number(event.target.value) })} type="range" value={personal.musicVolume} /><output>{personal.musicVolume}%</output></label>
      <label className="toggle-row"><span>Sound effects</span><input checked={personal.effectsEnabled} onChange={(event) => savePersonal({ ...personal, effectsEnabled: event.target.checked })} type="checkbox" /></label>
      <label className="audio-volume"><span>Effects volume</span><input aria-label="Effects volume" max="100" min="0" onChange={(event) => savePersonal({ ...personal, effectsVolume: Number(event.target.value) })} type="range" value={personal.effectsVolume} /><output>{personal.effectsVolume}%</output></label>
      </div>
      {/* F-078: sound sets for moving, rotating and hard dropping, to try out which suits best. */}
      <span className="setting-label">Sound set</span>
      <Segmented label="Sound set" value={personal.soundSet} options={[{ value: 'original', label: 'Original' }, { value: 'muted', label: 'Muted' }, { value: 'soft', label: 'Soft' }]} onChange={(soundSet) => {
        const next = { ...personal, soundSet }
        savePersonal(next)
        const audio = audioRef.current ?? new BricksAudio(next)
        audioRef.current = audio
        audio.unlock(); audio.updateSettings(next); audio.previewSoundSet()
      }} />
      {/* F-069: touch controls together, only on devices with a touch screen (F-068). */}
      {(touchScreen || showAllSettings) && <>
      <h2 className="settings-heading" id="settings-touch">Touch controls</h2>
      {/* F-094 (owner, 2026-12-17): one touch system; swiping always works and the buttons can be hidden. */}
      <div className="setting-group">
      <label className="toggle-row"><span>Show buttons</span><input checked={personal.mobileControlMethod === 'dpad'} onChange={(event) => savePersonal({ ...personal, mobileControlMethod: event.target.checked ? 'dpad' : 'swipe' })} type="checkbox" /></label>
      </div>
      <p className="setting-hint">Swiping on the game screen always works: drag to move, tap to rotate.</p>
      {personal.mobileControlMethod === 'dpad' && <div className="settings-appear">
        <span className="setting-label">Rotate buttons</span>
        <Segmented label="Rotate buttons" value={personal.rotateButtons} options={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]} onChange={(rotateButtons) => savePersonal({ ...personal, rotateButtons })} />
        {personal.rotateButtons === 'two' && playRules(singlePlayer.rules).hold && <div className="settings-appear">
          <span className="setting-label">Hold button</span>
          <Segmented label="Hold button" value={personal.holdPlacement} options={[{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }]} onChange={(holdPlacement) => savePersonal({ ...personal, holdPlacement })} />
        </div>}
        <TouchPreview rotateButtons={personal.rotateButtons} dropMode={personal.dropMode} leftHanded={personal.leftHandedControls} holdEnabled={playRules(singlePlayer.rules).hold} holdPlacement={personal.holdPlacement} />
        <button className="back-button layout-edit-button" type="button" onClick={() => setView('layout')}>Edit Layout</button>
      </div>}
      {/* These two only concern the buttons, so they show only while the buttons are shown (owner, 2026-12-18). */}
      {personal.mobileControlMethod === 'dpad' && <div className="setting-group settings-appear">
      <label className="toggle-row"><span>Left-handed layout</span><input checked={personal.leftHandedControls} onChange={(event) => savePersonal({ ...personal, leftHandedControls: event.target.checked })} type="checkbox" /></label>
      <label className="toggle-row"><span>Hide touch controls when a controller is connected</span><input checked={personal.hideTouchControlsWhenController} onChange={(event) => savePersonal({ ...personal, hideTouchControlsWhenController: event.target.checked })} type="checkbox" /></label>
      </div>}
      </>}
      {/* F-069: controls for every device (touch, keyboard and controller). */}
      <h2 className="settings-heading" id="settings-controls">Controls</h2>
      <span className="setting-label">Drop</span>
      <Segmented label="Drop" value={personal.dropMode} options={[{ value: 'drop', label: 'Drop' }, { value: 'hard', label: 'Hard drop' }, { value: 'both', label: 'Both' }]} onChange={(dropMode) => savePersonal({ ...personal, dropMode, hardDropEnabled: hardDropAllowed(dropMode) })} />
      <span className="setting-label">Repeat delay</span>
      <Segmented label="Repeat delay" value={personal.repeatDelay} options={[{ value: 'short', label: 'Short' }, { value: 'normal', label: 'Normal' }, { value: 'long', label: 'Long' }]} onChange={(repeatDelay) => savePersonal({ ...personal, repeatDelay })} />
      <span className="setting-label">Repeat speed</span>
      <Segmented label="Repeat speed" value={personal.repeatSpeed} options={[{ value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }]} onChange={(repeatSpeed) => savePersonal({ ...personal, repeatSpeed })} />
      {showKeyboardSettings && <>
      <h2 className="settings-heading" id="settings-keyboard">Keyboard</h2>
      <div className="binding-list">{INPUT_ACTIONS.map((action) => <div className="binding-row" key={action}>
        <span>{ACTION_LABELS[action]}</span>
        {/* F-065: a first and an optional second key per action. */}
        <span className="binding-keys">
          <button className="key-button" aria-label={`${ACTION_LABELS[action]}: ${keyLabel(bindings[action])}`} onClick={() => { setCapture({ action, slot: 0 }); setCaptureError('') }}>{capture?.action === action && capture.slot === 0 ? 'Press a key…' : <KeyName code={bindings[action]} />}</button>
          <span className="second-key">
            <button className={`key-button${bindings.second[action] ? '' : ' key-empty'}`} aria-label={`${ACTION_LABELS[action]}, second key: ${bindings.second[action] ? keyLabel(bindings.second[action]) : 'none'}`} onClick={() => { setCapture({ action, slot: 1 }); setCaptureError('') }}>{capture?.action === action && capture.slot === 1 ? 'Press a key…' : bindings.second[action] ? <KeyName code={bindings.second[action]!} /> : '+'}</button>
            {bindings.second[action] && !(capture?.action === action && capture.slot === 1) && <button className="key-clear" aria-label={`Remove the second key for ${ACTION_LABELS[action].toLowerCase()}`} onClick={() => { const next = clearSecondKey(bindings, action); setBindings(next); bindingsRef.current = next; try { localStorage.setItem(CONTROLS_KEY, JSON.stringify(next)) } catch { setNotice('Your browser could not save this setting.') } }}><CrossIcon /></button>}
          </span>
        </span>
      </div>)}</div>
      {captureError && <p className="notice" role="status" key={captureError}>{captureError}</p>}
      {capture && <button className="back-button cancel-capture" onClick={() => { setCapture(null); setCaptureError('') }}>Cancel</button>}
      <button className="back-button reset-button" onClick={() => setConfirmReset('keyboard')}>Reset Keyboard Controls</button>
      </>}
      {showControllerSettings && <>
      <h2 className="settings-heading" id="settings-controller">Controller</h2>
      <p className="controller-status">{controllerStatus}</p>
      <div className="binding-list">{INPUT_ACTIONS.map((action) => <div className="binding-row" key={action}>
        <span>{ACTION_LABELS[action]}</span>
        <button className="key-button" onClick={() => { setGamepadCapture(action); setGamepadCaptureError('') }}>{gamepadCapture === action ? 'Press a button…' : gamepadButtonLabel(gamepadBindings[action], standardPad)}</button>
      </div>)}</div>
      {gamepadCaptureError && <p className="notice" role="status" key={gamepadCaptureError}>{gamepadCaptureError}</p>}
      {gamepadCapture && <button className="back-button cancel-capture" onClick={() => { setGamepadCapture(null); setGamepadCaptureError('') }}>Cancel</button>}
      <button className="back-button reset-button" onClick={() => setConfirmReset('controller')}>Reset Controller Controls</button>
      </>}
      <h2 className="settings-heading" id="settings-connection">Connection</h2>
      <ConnectionComparison />
      <ScreenSettings />
      {confirmReset && createPortal(<div className="game-overlay" onKeyDown={event => { if (event.key === 'Escape') setConfirmReset(null) }}><div className="overlay-card" role="dialog" aria-modal="true" aria-labelledby="reset-title">
        <h1 id="reset-title">{confirmReset === 'keyboard' ? 'Reset keyboard controls?' : 'Reset controller controls?'}</h1>
        <p>Your own {confirmReset === 'keyboard' ? 'keys go' : 'buttons go'} back to the standard ones.</p>
        <button className="button button-primary" onClick={() => { if (confirmReset === 'keyboard') resetKeyboardBindings(); else resetGamepadBindings(); setConfirmReset(null) }}>Reset</button>
        <button className="overlay-link" autoFocus onClick={() => setConfirmReset(null)}>Cancel</button>
      </div></div>, document.body)}
      <h2 className="settings-heading" id="settings-privacy">Privacy</h2>
      <ul className="privacy-list">
        <li>Saved on this device only: player name, settings, high scores, match results and the last room code. Nothing is used for ads or tracking, and there is no analytics.</li>
        <li>2 Players keeps your player name and the room's settings in a room on Cloudflare in the EU, deleted 24 hours after the last player left. Game data goes to the other player through the room.</li>
        <li>Cloudflare and GitHub Pages see your IP address when you connect.</li>
        <ScreenPrivacy />
        <li>Clear your browser data to remove what is saved on this device.</li>
      </ul>
      {/* The build this device runs (owner, 2026-12-18): shows at a glance whether a new version has arrived. */}
      <p className="app-version">Version {__APP_VERSION__}</p>
      {notice && <p className="notice" role="status" key={notice}>{notice}</p>}
    </section>
  </main>

  // F-061: the player's own touch-control layout, edited on a copy of the 1 Player screen.
  if (view === 'layout') return <LayoutEditor personal={personal} holdEnabled={playRules(singlePlayer.rules).hold} onDone={(customLayout) => { savePersonal({ ...personal, customLayout }); setView('settings') }} />

  const listBlitz = scoreBlitz ?? singlePlayer.blitzMinutes
  const listRising = scoreRising ?? singlePlayer.risingPace
  const scoreList = modeRecords(highscores, scoreSoloMode, soloOption(scoreSoloMode, { blitzMinutes: listBlitz, risingPace: listRising }))
  if (view === 'highScores') return <main className="shell">
    <SubpageBar title="High Scores" onBack={() => setView('menu')} />
    <section className="settings-card score-list-page">
      <div className="score-tabs" role="tablist" aria-label="High Scores" style={{ '--n': SCORE_TABS.length, '--i': Math.max(0, SCORE_TABS.findIndex(tab => tab.id === scoreTab)) } as CSSProperties}>
        <span className="seg-thumb" aria-hidden="true" />
        {SCORE_TABS.map(tab => <button key={tab.id} role="tab" id={`score-tab-${tab.id}`} aria-selected={scoreTab === tab.id} aria-controls="score-panel" tabIndex={scoreTab === tab.id ? 0 : -1} className={scoreTab === tab.id ? 'active' : ''} onClick={() => setScoreTab(tab.id)} onKeyDown={event => {
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
          event.preventDefault()
          const next = SCORE_TABS[(SCORE_TABS.findIndex(t => t.id === tab.id) + (event.key === 'ArrowRight' ? 1 : SCORE_TABS.length - 1)) % SCORE_TABS.length]
          setScoreTab(next.id)
          document.getElementById(`score-tab-${next.id}`)?.focus()
        }}>{tab.label}</button>)}
      </div>
      <div id="score-panel" role="tabpanel" aria-labelledby={`score-tab-${scoreTab}`}>
        {scoreTab === 'single'
          ? <Segmented label="1 Player mode" value={scoreSoloMode} options={LISTED_SOLO_MODES.map(mode => ({ value: mode, label: SOLO_LABEL[mode] }))} onChange={setScoreSoloMode} />
          : <Segmented label="2 Players mode" value={scoreDuoMode} options={DUO_MODES.map(mode => ({ value: mode, label: MODE_LABEL[mode] }))} onChange={setScoreDuoMode} />}
        {/* F-102: Blitz and Rising have a list per time or pace; it opens on the one you play. */}
        {scoreTab === 'single' && scoreSoloMode === 'blitz' && <Segmented label="Blitz time" value={String(listBlitz) as '2' | '3' | '5'} options={BLITZ_MINUTES.map(minutes => ({ value: String(minutes) as '2' | '3' | '5', label: `${minutes} min` }))} onChange={value => setScoreBlitz(Number(value) as BlitzMinutes)} />}
        {scoreTab === 'single' && scoreSoloMode === 'rising' && <Segmented label="Rising pace" value={listRising} options={RISING_PACES.map(pace => ({ value: pace, label: PACE_LABEL[pace] }))} onChange={setScoreRising} />}
        <div className="score-mode-list">
        {scoreTab === 'single' ? (scoreList.length === 0
          ? <EmptyScores><button className="button button-primary" onClick={() => { const next = { ...singlePlayer, mode: scoreSoloMode, blitzMinutes: listBlitz, risingPace: listRising }; saveSinglePlayer(next); beginGame(scoreSoloMode, next) }}>Play {SOLO_LABEL[scoreSoloMode]}</button></EmptyScores>
          : <HighscoreTable records={scoreList} mode={scoreSoloMode} />)
          : <MultiplayerHighscores mode={scoreDuoMode} onPlay={() => setView('multiplayer')} />}
        </div>
      </div>
    </section>
  </main>

  // F-100: Blitz's time left and Rising's rows, from the run's own clock.
  const blitzLeft = blitzFrames(soloChoice.blitzMinutes) - soloFrame
  const risen = soloRef.current?.received ?? 0
  const lastRise = risingFrame(risen, soloChoice.risingPace), nextRise = risingFrame(risen + 1, soloChoice.risingPace)
  if (view === 'game') return <>
    <main ref={gameScreen} className={`shell game-shell${personal.customLayout && personal.mobileControlMethod === 'dpad' ? ' layout-custom' : ''}`} style={personal.customLayout && personal.mobileControlMethod === 'dpad' ? { '--board-scale': personal.customLayout.board } as CSSProperties : undefined} inert={game.status === 'paused' || game.status === 'gameOver'}>
    <header className="topbar game-topbar"><Brand compact /><button className="mobile-pause-button" aria-label="Pause" onClick={() => apply('pause')} tabIndex={-1} type="button"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg></button></header>
    <section className="game-layout" aria-label="Single-player game">
      <aside className="game-side game-stats">
        {soloMode === 'rising' ? <>
          {/* F-100 Rising: the time survived is the main number; the rows box shows the way to the next row. */}
          <div className="solo-hot"><span>Time</span><strong>{elapsedText(Math.max(soloFrame, soloRef.current?.frame ?? 0))}</strong></div>
          <div><span>Risen</span><strong>{soloRef.current?.applied ?? 0}</strong><span className="race-bar" role="img" aria-label={`Next row in ${Math.max(0, Math.ceil((nextRise - soloFrame) / 60))} s`}><i style={{ width: `${Math.min(100, Math.max(0, (soloFrame - lastRise) / Math.max(1, nextRise - lastRise) * 100))}%` }} /></span></div>
        </> : <>
          <div><span>Score</span><strong>{game.score.toLocaleString()}</strong></div>
          {soloMode === 'blitz'
            ? <div className="solo-hot"><span>Time</span><strong aria-label={`Time left ${clockText(blitzLeft)}`} className={blitzLeft <= 600 ? 'ending' : undefined}>{clockText(blitzLeft)}</strong></div>
            : <div className={levelUp ? 'level-up' : undefined} key={`level-${levelUp}`}><span>Level</span><strong>{String(game.level).padStart(2, '0')}</strong></div>}
        </>}
        <div><span>Lines</span><strong>{game.lines}</strong></div>
      </aside>
      <Playfield game={game} ghost={gameRules.ghost} colors={personal.blockColors} clear={clearFx} thump={thump} swipeMode onSwipe={apply} swipeArea={gameScreen} />
      <aside className="game-side next-panel"><div className="next-box"><span>Next</span><PiecePreview type={game.next} level={game.level} colors={personal.blockColors} /><NextQueue queue={game.queue} level={game.level} colors={personal.blockColors} /></div>{game.holdEnabled && <HoldBox type={game.held} level={game.level} colors={personal.blockColors} enabled={game.status === 'playing' && !game.holdUsed} onHold={() => apply('hold')} />}{soloMode === 'rising' && <RisingCard seconds={Math.max(0, Math.ceil((nextRise - soloFrame) / 60))} risen={risen} run={RISING_HOLE_RUN} waiting={soloRef.current?.pending ?? 0} />}</aside>
    </section>
    {(!personal.hideTouchControlsWhenController || !controllerStatus.startsWith('Gamepad connected')) && <TouchControls method={personal.mobileControlMethod} buttonSize={72} leftHanded={personal.leftHandedControls} rotateButtons={personal.rotateButtons} holdPlacement={personal.holdPlacement} repeat={repeat} custom={personal.customLayout} holdEnabled={game.holdEnabled} holdAvailable={!game.holdUsed} dropMode={personal.dropMode} enabled={game.status === 'playing'} apply={apply} />}
    {/* F-092: under the board only when a controller is connected; Settings shows the full status. */}
    <p className="controller-status" aria-live="polite">{controllerStatus.startsWith('Gamepad connected') ? controllerStatus : ''}</p>
    <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{gameAnnouncement}</p>
    <p className="control-hint" aria-label="Keyboard controls"><KeyName code={bindings.moveLeft} /> <KeyName code={bindings.moveRight} /> Move · {softDropAllowed(personal.dropMode) && <><KeyName code={bindings.softDrop} /> Soft drop · </>}<KeyName code={bindings.rotateCounterclockwise} /> <KeyName code={bindings.rotateClockwise} /> Rotate · {hardDropAllowed(personal.dropMode) ? <><KeyName code={bindings.hardDrop} /> Hard drop</> : 'Hard drop off'}{game.holdEnabled && <> · <KeyName code={bindings.hold} /> Hold</>} · <KeyName code={bindings.pause} /> / Esc Pause</p>
    </main>
    {game.status === 'paused' && createPortal(<div className="game-overlay"><section className="overlay-card pause-card choices" role="dialog" aria-modal="true" aria-labelledby="overlay-title" ref={pauseChoices}><h1 id="overlay-title">Paused</h1>
      <p className="pause-stats">Score <b>{game.score.toLocaleString()}</b> · Level <b>{String(game.level).padStart(2, '0')}</b> · Lines <b>{game.lines}</b></p>
      <div className="pause-audio">
        <label className="toggle-row"><span>Music</span><input checked={personal.musicEnabled} onChange={(event) => savePersonal({ ...personal, musicEnabled: event.target.checked })} type="checkbox" /></label>
        <label className="toggle-row"><span>Sound effects</span><input checked={personal.effectsEnabled} onChange={(event) => savePersonal({ ...personal, effectsEnabled: event.target.checked })} type="checkbox" /></label>
      </div>
      <div className="pause-actions"><button className="secondary-card" data-choice onClick={() => beginGame()}>Restart</button><button className="secondary-card" data-choice onClick={() => { audioRef.current?.leaveGame(); setView('menu') }}>Main Menu</button></div>
      {/* F-066: Resume at the bottom, highlighted when the dialog opens. */}
      <button className="button button-primary" autoFocus data-choice data-choice-default onClick={() => apply('resume')}>Resume</button>
    </section></div>, document.body)}
    {game.status === 'gameOver' && createPortal(<div className="game-overlay"><section className="overlay-card result-card choices" role="dialog" aria-modal="true" aria-labelledby="overlay-title" ref={gameOverChoices}>
      <header className="result-card-head"><h1 id="overlay-title" tabIndex={-1}>{soloRef.current?.ending === 'time' ? "Time's up" : 'Game over'}</h1>{isNewRecord ? <p className="record-badge">New record</p> : resultRank ? <p className="record-badge rank">#{resultRank} on your list</p> : null}</header>
      {notice && <p className="notice" role="status" key={notice}>{notice}</p>}
      {soloMode === 'zen'
        ? <div className="final-score"><span>Score</span><strong>{game.score.toLocaleString()}</strong></div>
        : soloMode === 'rising'
        ? <div className="final-score"><span>Time survived · {PACE_LABEL[soloChoice.risingPace]}</span><strong>{elapsedText(soloRef.current?.endedFrame ?? 0)}</strong></div>
        : <div className="final-score"><span>{soloMode === 'blitz' ? `Score in ${soloChoice.blitzMinutes} minutes` : 'Final score'}</span><strong>{game.score.toLocaleString()}</strong></div>}
      {soloMode === 'zen' ? <div className="result-stats"><div><span>Level</span><strong>{String(game.level).padStart(2, '0')}</strong></div><div><span>Lines</span><strong>{game.lines}</strong></div><div><span>Played</span><strong>{elapsedText(Math.floor(playMsRef.current * 60 / 1000))}</strong></div></div> : <>
      <div className="result-stats">{soloMode === 'rising' ? <div><span>Score</span><strong>{game.score.toLocaleString()}</strong></div> : <div><span>Level</span><strong>{String(game.level).padStart(2, '0')}</strong></div>}<div><span>Lines</span><strong>{game.lines}</strong></div><div><span>Best</span><strong className={bestScore && soloMode !== 'rising' && bestScore.score >= 1_000_000 ? 'long' : undefined}>{bestScore === null ? '—' : soloMode === 'rising' ? elapsedText(bestScore.frames ?? 0) : bestScore.score.toLocaleString()}</strong></div></div>
      <HighscoreTable records={modeList.slice(0, 5)} compact highlight={runIdRef.current} mode={soloMode} /></>}
      <button className="button button-primary" data-choice data-choice-default onClick={playAgain}>Play Again</button><button className="secondary-card" data-choice onClick={() => { audioRef.current?.leaveGame(); setCapture(null); setGamepadCapture(null); setView('menu') }}>Main Menu</button></section></div>, document.body)}
  </>

  return <main className="shell menu-shell choices" ref={menuChoices}>
    <header className="topbar menu-topbar"><button className="player-name player-name-button" aria-label="Change player name" onClick={() => { setShowAllSettings(false); setDraft(username); setView('settings') }}>Playing as <strong>{username}</strong></button><div className="menu-tools">{canFullscreen && <button aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} aria-pressed={isFullscreen} className="settings-button fullscreen-button" data-fullscreen-toggle data-choice="4" onClick={() => void toggleFullscreen()}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{isFullscreen ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg></button>}<button aria-label="Open personal settings" className="settings-button" data-choice="5" onClick={(event) => { setShowAllSettings(event.shiftKey); setDraft(username); setView('settings') }}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2.2" fill="currentColor" /><circle cx="15" cy="17" r="2.2" fill="currentColor" /></svg><span>Settings</span></button></div></header>
    <section className="menu-content">
      <div className="hero-copy" ref={heroCopy}><Brand hero /><h1 tabIndex={-1}>Make room for one more</h1><ScreenPairing /></div>
      <div className="menu-actions" aria-label="Main menu">
        <button className="mode-card single-player" aria-label="1 Player" aria-describedby="solo-mode-name" data-choice="1" data-choice-default onClick={() => beginGame()}><span className="mode-copy"><strong>1 Player</strong><small><SwapText id="solo-mode-name" text={soloTitle(singlePlayer)} /></small></span>{modePulse > 0 && <span key={modePulse} className="mode-pulse" aria-hidden="true" />}</button>
        {/* F-100: the 1 Player mode, remembered; the button above starts it at once. F-102: the chosen Blitz or
            Rising changes its time or pace when it is tapped again; the button's text slides to the new choice. */}
        <SoloModeRow value={singlePlayer.mode} options={SOLO_MODES.map(mode => ({ value: mode, label: SOLO_LABEL[mode], choice: mode === 'blitz' ? `${singlePlayer.blitzMinutes} min` : mode === 'rising' ? PACE_LABEL[singlePlayer.risingPace] : undefined }))}
          onSelect={(mode) => saveSinglePlayer({ ...singlePlayer, mode })}
          onCycle={(mode) => { saveSinglePlayer(mode === 'blitz' ? { ...singlePlayer, blitzMinutes: BLITZ_MINUTES[(BLITZ_MINUTES.indexOf(singlePlayer.blitzMinutes) + 1) % BLITZ_MINUTES.length] } : { ...singlePlayer, risingPace: RISING_PACES[(RISING_PACES.indexOf(singlePlayer.risingPace) + 1) % RISING_PACES.length] }); setModePulse(value => value + 1) }} />
        {/* F-075: offline 2 Players cannot host or join; since F-098 (Q1) it opens for practice against the computer. */}
        <button className="mode-card" data-choice="2" onClick={() => setView('multiplayer')}><span className="mode-copy"><strong>2 Players</strong>{!online && <small>Practice only offline</small>}</span></button>
        <button className="secondary-card menu-secondary" data-choice="3" onClick={() => { setScoreBlitz(null); setScoreRising(null); setScoreSoloMode(singlePlayer.mode === 'zen' ? 'endless' : singlePlayer.mode); setView('highScores') }}>High Scores</button>
        {notice && <p className="notice menu-notice" role="status">{notice}</p>}
      </div>
    </section>
  </main>
}

function focusableControls(scope: HTMLElement): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(
    'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
  )).filter((control) => control.offsetWidth > 0 || control.offsetHeight > 0)
}

/** F-100: 2 Players' modes in High Scores, Battle first as in the lobby. */
const DUO_MODES = NET_MODES
/** F-100: 1 Player's modes as the menu and High Scores name them. */
const SOLO_LABEL: Record<SoloMode, string> = { endless: 'Endless', blitz: 'Blitz', rising: 'Rising', zen: 'Zen' }
const PACE_LABEL: Record<RisingPaceChoice, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' }
/** F-102: what the 1 Player button starts, e.g. "Blitz · 3 min". */
function soloTitle(settings: SinglePlayerSettings): string {
  return settings.mode === 'blitz' ? `Blitz · ${settings.blitzMinutes} min` : settings.mode === 'rising' ? `Rising · ${PACE_LABEL[settings.risingPace]}` : SOLO_LABEL[settings.mode]
}

function HighscoreTable({ records, compact = false, highlight, mode = 'endless' }: { records: readonly HighscoreRecord[]; compact?: boolean; highlight?: string; mode?: SoloMode }) {
  const rising = mode === 'rising'
  return <table className={`score-cards${compact ? ' compact' : ''}`} aria-label={`1 Player ${SOLO_LABEL[mode]} highscores`}>
    <thead className="visually-hidden"><tr><th>#</th><th>Player</th><th>{rising ? 'Score, lines and rules' : 'Level, lines and rules'}</th><th>{rising ? 'Time survived' : 'Score'}</th></tr></thead>
    <tbody>{records.map((record, index) => <tr key={record.id} className={record.id === highlight ? 'own' : undefined}><td className="rank">{index + 1}</td><td className="name">{record.username}</td><td className="meta">{rising ? `${record.score.toLocaleString()}\u00a0pts` : `Level\u00a0${String(record.level).padStart(2, '0')}`} · {record.lines} lines<span className="meta-sep"> · </span><span className={`rules-tag ${record.rules}`}>{record.rules === 'modern' ? 'Modern' : record.rules === 'custom' ? 'Custom' : 'Classic'}</span></td><td className="value">{rising ? elapsedText(record.frames ?? 0) : record.score.toLocaleString()}</td></tr>)}</tbody>
  </table>
}

function Brand({ compact = false, hero = false }: { compact?: boolean; hero?: boolean }) {
  return <span className={`brand${compact ? ' brand-compact' : ''}${hero ? ' brand-hero' : ''}`} role="img" aria-label="Bricks">
    {'BRICKS'.split('').map((letter, index) => <span aria-hidden="true" className="brand-tile" key={index}>{letter}</span>)}
  </span>
}

export default App
