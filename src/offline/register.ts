/**
 * F-075: offline play. Registers the service worker in the published game (not in development
 * or the admin Worker's /play/ copy).
 *
 * B-048 (owner, 2026-11-26: "Ja, gör så"): a new version takes over as soon as it has been
 * downloaded and the player is on a screen without a game (start screen, settings, high
 * scores, name screen), with one quick reload; during a game or in 2 Players it waits until
 * the player is back on such a screen. A version found at start-up takes over at once. The
 * game also looks for a new version whenever it comes back to the foreground.
 */
const RELOADED = 'bricks.offline-reloaded'
let safe = false
let ready: { postMessage(message: string): void } | null = null
let activateNow: (() => void) | null = null

/** The app says whether a reload would interrupt nothing (no game, no 2 Players room). */
export function setUpdateSafe(value: boolean): void {
  safe = value
  activateNow?.()
}

export function registerOffline(win: Window = window, enabled = Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD)): void {
  const nav = win.navigator
  if (!enabled || !('serviceWorker' in nav) || win.location.pathname.startsWith('/play/')) return
  let reloading = false
  activateNow = () => {
    if (!safe || !ready || !nav.serviceWorker.controller) return
    // At most one reload every 15 seconds, even if the new worker never takes over.
    try { if (Date.now() - Number(win.sessionStorage.getItem(RELOADED) ?? 0) < 15_000) return; win.sessionStorage.setItem(RELOADED, String(Date.now())) } catch { /* Reload once anyway. */ }
    const worker = ready
    ready = null
    worker.postMessage('activate')
  }
  nav.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    win.location.reload()
  })
  nav.serviceWorker.register('./sw.js').then(registration => {
    const take = (worker: { postMessage(message: string): void } | null) => { if (worker) { ready = worker; activateNow?.() } }
    take(registration.waiting)
    registration.addEventListener?.('updatefound', () => {
      const installing = registration.installing
      installing?.addEventListener('statechange', () => { if (installing.state === 'installed') take(installing) })
    })
    win.document?.addEventListener?.('visibilitychange', () => {
      if (win.document.visibilityState === 'visible') void registration.update?.().catch(() => undefined)
    })
  }).catch(() => { /* Without a service worker the game still works online. */ })
}
