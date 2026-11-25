import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cacheVersion, precacheList } from '../src/offline/precache.ts'
import { registerOffline } from '../src/offline/register.ts'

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
  const registration = { waiting: waiting ? { postMessage: (m: string) => posted.push(m) } : null }
  const win = {
    location: { pathname: path, reload: () => { reloads++ } },
    sessionStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v) } },
    navigator: { serviceWorker: { controller: {}, register: async () => registration, addEventListener: (name: string, fn: () => void) => { listeners[name] = fn } } },
  }
  return { win: win as unknown as Window, posted, reloads: () => reloads, fire: (name: string) => listeners[name]?.() }
}

test('F-075: a version downloaded earlier takes over at start-up with one reload; never in development or /play/', async () => {
  const update = fakeWindow(true)
  registerOffline(update.win, true)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(update.posted, ['activate'])
  update.fire('controllerchange')
  assert.equal(update.reloads(), 1)
  registerOffline(update.win, true)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(update.posted, ['activate'], 'at most one reload per start-up')
  const none = fakeWindow(false)
  registerOffline(none.win, true)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual(none.posted, [])
  const dev = fakeWindow(true); registerOffline(dev.win, false)
  const admin = fakeWindow(true, '/play/'); registerOffline(admin.win, true)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.deepEqual([...dev.posted, ...admin.posted], [])
})
