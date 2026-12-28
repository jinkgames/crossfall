// Cache one complete release, shared by all arena and challenge links.
// Keep invitations, request bodies, player data and other apps out of this cache.
const scope = self.registration.scope
const prefix = 'crossfall:' + scope + ':'
const release = prefix + '@version'
const home = new URL('./', scope).href
const files = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'].map(
  (path) => new URL(path, scope).href,
)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(release)
      .then((cache) => cache.addAll(files.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== release) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  const page = request.mode === 'navigate' && (url.href === home || url.href === home + 'index.html')
  if (page) {
    event.respondWith(
      (async () => {
        const response = await fetch(request).catch(() => null)
        if (response?.status === 200 && !response.redirected) {
          const copy = response.clone()
          event.waitUntil(
            caches.open(release).then((cache) => cache.put(home, copy)).catch(() => {}),
          )
        }
        if (response && response.status < 500) return response
        return (await caches.match(home, { cacheName: release })) || response || Response.error()
      })(),
    )
  } else if (files.includes(url.href) && url.href !== home) {
    event.respondWith(caches.match(url.href, { cacheName: release }).then((hit) => hit || fetch(request)))
  }
})
