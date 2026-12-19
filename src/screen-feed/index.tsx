/**
 * F-083: an external screen beside the player (ADR 0013). Everything for it is in this folder; the
 * game uses only the exports below. Built without VITE_SCREEN_FEED_URL every export is a no-op and the
 * rest of the folder is left out of the bundle. To remove the feature: delete this folder, its imports
 * (main.tsx, App.tsx, net/NetLiveGame.tsx) and the `define` in vite.config.ts.
 */
import { useEffect, useMemo, useState } from 'react'
import type { ReactElement } from 'react'
import { forgetToken, readPairingLink, saveToken, savedToken } from './pairing.ts'
import { ScreenFeed } from './sender.ts'
import type { ScreenSummary } from './format.ts'

export { matchSummary, soloSummary, stackHeight } from './format.ts'
export type { FeedPlayer, FeedStatus, ScreenSummary } from './format.ts'

const FEED_URL = __SCREEN_FEED_URL__
let pairedNow = false

/** Called once at start-up: a pairing link (#screen=…) is stored; the caller then clears the address. */
function takePairingLink(hash: string = location.hash) {
  const token = readPairingLink(hash)
  if (token) { saveToken(token); pairedNow = true }
}

/** Sends the game's summary while it runs; `null` means the game was left or is not shown. */
function useFeed(summary: ScreenSummary | null) {
  const [token] = useState(savedToken)
  const feed = useMemo(() => token ? new ScreenFeed(FEED_URL, token) : null, [token])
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
  </>
}

function Privacy() {
  return <li>A screen you connect with its QR code gets a short summary of each game while you play (player names, scores and pieces).</li>
}

/** The start screen says once that a screen was just connected. */
function PairedNotice() {
  const [shown] = useState(() => { const value = pairedNow; pairedNow = false; return value })
  return shown ? <p className="notice" role="status">Screen connected.</p> : null
}

const none = () => null
export const takeScreenPairing: (hash?: string) => void = FEED_URL ? takePairingLink : () => {}
export const useScreenFeed: (summary: ScreenSummary | null) => void = FEED_URL ? useFeed : () => {}
export const ScreenSettings: () => ReactElement | null = FEED_URL ? Settings : none
export const ScreenPrivacy: () => ReactElement | null = FEED_URL ? Privacy : none
export const ScreenPairedNotice: () => ReactElement | null = FEED_URL ? PairedNotice : none
