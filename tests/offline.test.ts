import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cacheVersion, precacheList } from '../src/offline/precache.ts'
import { registerOffline, setUpdateSafe } from '../src/offline/register.ts'

test('F-075: the offline copy holds every built file except the worker, CNAME and source maps', () => {
  const list = precacheList(['index.html', 'assets/index-abc.js', 'assets/index-abc.js.map', 'sw.js', 'CNAME', 'icon-192.png', '.well-known/x'])
  assert.deepEqual(list, ['./', './assets/index-abc.js', './icon-192.png', './index.html'])
  assert.notEqual(cacheVersion(list, 'a'), cacheVersion(list, 'b'), 'a changed page gives a new cache')
  assert.equal(cacheVersion(list, 'a'), cacheVersion([...list], 'a'))
})

function fakeWindow(waiting: boolean, path = '/') {
  const posted: string[] = []
  let reloads = 0
  const storage = new Map<string, string>()
  const listeners: Record<string, () => void> = {}
  const registrationListeners: Record<string, () => void> = {}
  const installing = { state: 'installing', listeners: {} as Record<string, () => void>, postMessage: (m: string) => posted.push(m), addEventListener(name: string, fn: () => void) { this.listeners[name] = fn } }
  const registration = {
    waiting: waiting ? { postMessage: (m: string) => posted.push(m) } : null,
    installing: null as typeof installing | null,
    addEventListener: (name: string, fn: () => void) => { registrationListeners[name] = fn },
    update: async () => undefined,
  }
  const win = {
    location: { pathname: path, reload: () => { reloads++ } },
    sessionStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v) } },
    navigator: { serviceWorker: { controller: {}, register: async () => registration, addEventListener: (name: string, fn: () => void) => { listeners[name] = fn } } },
  }
  /** A new version is found while the game is open and finishes downloading. */
  const newVersion = () => { registration.installing = installing; registrationListeners.updatefound?.(); installing.state = 'installed'; installing.listeners.statechange?.() }
  return { win: win as unknown as Window, posted, reloads: () => reloads, fire: (name: string) => listeners[name]?.(), newVersion, storage }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('B-048: a new version takes over on a screen without a game, with one reload; never mid-game, in development or /play/', async () => {
  // Found at start-up on the start screen: takes over at once.
  setUpdateSafe(true)
  const update = fakeWindow(true)
  registerOffline(update.win, true)
  await tick()
  assert.deepEqual(update.posted, ['activate'])
  update.fire('controllerchange')
  update.fire('controllerchange')
  assert.equal(update.reloads(), 1, 'one reload')
  // Downloaded during a game: waits until the player is back on the start screen.
  setUpdateSafe(false)
  const playing = fakeWindow(false)
  registerOffline(playing.win, true)
  await tick()
  playing.newVersion()
  assert.deepEqual(playing.posted, [], 'no reload during a game')
  setUpdateSafe(true)
  assert.deepEqual(playing.posted, ['activate'], 'takes over back on the start screen')
  // No new version: nothing happens.
  const none = fakeWindow(false)
  registerOffline(none.win, true)
  await tick()
  assert.deepEqual(none.posted, [])
  const dev = fakeWindow(true); registerOffline(dev.win, false)
  const admin = fakeWindow(true, '/play/'); registerOffline(admin.win, true)
  await tick()
  assert.deepEqual([...dev.posted, ...admin.posted], [])
  setUpdateSafe(false)
})
