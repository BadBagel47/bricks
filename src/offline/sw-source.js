// F-075: Bricks' service worker. The build prepends `self.BRICKS_OFFLINE = { version, files }`.
// The first online visit stores the whole game; later starts open from the stored copy, also
// offline. A new version installs in the background and is used the next time the app opens
// (the page asks a waiting worker to take over at start-up, see src/offline/register.ts).
const { version, files } = self.BRICKS_OFFLINE
const CACHE = `bricks-${version}`
const scope = new URL(self.registration.scope)
const stored = new Set(files.map(file => new URL(file, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(files.map(file => new Request(new URL(file, scope), { cache: 'reload' })))))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('bricks-') && key !== CACHE).map(key => caches.delete(key)))))
})

self.addEventListener('message', event => {
  if (event.data === 'activate') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  // Opening the game (any address in its folder) answers with the stored page.
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(new URL('./', scope).href)).then(page => page ?? fetch(request)))
    return
  }
  url.search = ''
  if (!stored.has(url.href)) return
  event.respondWith(caches.open(CACHE).then(cache => cache.match(url.href)).then(file => file ?? fetch(request)))
})
