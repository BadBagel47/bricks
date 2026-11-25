/**
 * F-075: offline play. Registers the service worker in the published game (not in development
 * or the admin Worker's /play/ copy). A version that was downloaded during an earlier visit
 * takes over when the app opens (owner Q1: a new version is used the next time it opens), with
 * one quick reload before anything is shown.
 */
export function registerOffline(win: Window = window, enabled = Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD)): void {
  const nav = win.navigator
  if (!enabled || !('serviceWorker' in nav) || win.location.pathname.startsWith('/play/')) return
  const RELOADED = 'bricks.offline-reloaded'
  nav.serviceWorker.register('./sw.js').then(registration => {
    const waiting = registration.waiting
    if (!waiting || !nav.serviceWorker.controller) return
    // At most one reload per start-up, even if the new worker never takes over.
    try { if (Date.now() - Number(win.sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return; win.sessionStorage.setItem(RELOADED, String(Date.now())) } catch { /* Reload once anyway. */ }
    nav.serviceWorker.addEventListener('controllerchange', () => win.location.reload(), { once: true })
    waiting.postMessage('activate')
  }).catch(() => { /* Without a service worker the game still works online. */ })
}
