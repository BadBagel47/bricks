/**
 * F-083: an external screen beside the player (ADR 0013). Everything for it is in this folder; the
 * game uses only the exports below. Built without VITE_SCREEN_FEED_URL every export is a no-op and the
 * rest of the folder is left out of the bundle. To remove the feature: delete this folder, its imports
 * (main.tsx, App.tsx, net/NetLiveGame.tsx) and the `define` in vite.config.ts.
 */
import { useEffect, useMemo, useState } from 'react'
import type { ReactElement } from 'react'
import { reducedMotion } from '../ui/motion.ts'
import { forgetToken, readPairingLink, resultText, saveResult, saveToken, savedResult, savedToken } from './pairing.ts'
import { ScreenFeed } from './sender.ts'
import type { ScreenSummary } from './format.ts'

export { matchSummary, pieceColors, soloSummary, stackHeight } from './format.ts'
export type { FeedPlayer, FeedStatus, ScreenSummary } from './format.ts'

const FEED_URL = __SCREEN_FEED_URL__
/** A pairing link waits here until the player confirms it (a link from someone else must not connect silently). */
let pendingToken: string | null = null
const recordResult = (status: number) => saveResult({ at: Date.now(), status })

/** Called once at start-up: a pairing link (#screen=…) is kept for confirmation; the caller then clears the address. */
function takePairingLink(hash: string = location.hash) {
  pendingToken = readPairingLink(hash)
}

/** Sends the game's summary while it runs; `null` means the game was left or is not shown. */
function useFeed(summary: ScreenSummary | null) {
  // The pairing is read when a game starts, so a screen connected (or removed) since the page opened counts.
  const active = summary !== null
  const token = useMemo(() => active ? savedToken() : null, [active])
  const feed = useMemo(() => token ? new ScreenFeed(FEED_URL, token, undefined, undefined, recordResult) : null, [token])
  useEffect(() => () => feed?.end(), [feed])
  useEffect(() => { if (feed) { if (summary) feed.update(summary); else feed.end() } }, [feed, summary])
}

/** Settings: shown only once a screen is paired. */
function Settings() {
  const [token, setToken] = useState(savedToken)
  if (!token) return null
  return <>
    <h2 className="settings-heading" id="settings-screen">Screen</h2>
    <div className="setting-group"><div className="toggle-row"><span>Screen connected</span><button className="back-button" type="button" onClick={() => { forgetToken(); setToken(null) }}>Remove</button></div></div>
    {/* Owner, 2026-12-19: shows where the summaries stop if the screen shows nothing. */}
    <p className="setting-hint" role="status">{resultText(savedResult())}</p>
  </>
}

function Privacy() {
  return <li>A screen you connect with its QR code gets a short summary of each game while you play (player names, scores and pieces).</li>
}

/** The start screen asks before a screen from a pairing link is connected, then says it is connected. */
function PairingConfirm() {
  const [token, setToken] = useState(() => { const value = pendingToken; pendingToken = null; return value })
  // B-061: the confirmation is a badge in the lobby's Ready style under the headline (it follows the headline's
  // alignment: centred on phones, left on wide screens) that fades after about four seconds.
  const [connected, setConnected] = useState<'shown' | 'fading' | null>(null)
  useEffect(() => {
    if (connected !== 'shown') return
    const timer = setTimeout(() => setConnected(reducedMotion() ? null : 'fading'), 4000)
    return () => clearTimeout(timer)
  }, [connected])
  if (connected) return <p role="status" style={{ margin: '8px 0 0', opacity: connected === 'fading' ? 0 : 1, transition: 'opacity .4s' }} onTransitionEnd={() => setConnected(null)}>
    <span className="lobby-state ready"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>Screen connected</span>
  </p>
  if (!token) return null
  return <div className="game-overlay screen-confirm"><div className="overlay-card" role="dialog" aria-modal="true" aria-labelledby="screen-confirm-title">
    <h1 id="screen-confirm-title">Connect this screen?</h1>
    <p>It gets a short summary of your games: player names, scores and pieces.</p>
    <button className="button button-primary" autoFocus onClick={() => { saveToken(token); setToken(null); setConnected('shown') }}>Connect</button>
    <button className="overlay-link" onClick={() => setToken(null)}>Cancel</button>
  </div></div>
}

const none = () => null
export const takeScreenPairing: (hash?: string) => void = FEED_URL ? takePairingLink : () => {}
export const useScreenFeed: (summary: ScreenSummary | null) => void = FEED_URL ? useFeed : () => {}
export const ScreenSettings: () => ReactElement | null = FEED_URL ? Settings : none
export const ScreenPrivacy: () => ReactElement | null = FEED_URL ? Privacy : none
export const ScreenPairing: () => ReactElement | null = FEED_URL ? PairingConfirm : none
