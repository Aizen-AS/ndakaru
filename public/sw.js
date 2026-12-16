// Service worker minimal : rend Ndakaru installable et garde la coquille
// de l'application pour un démarrage rapide. Les données (Supabase) ne
// sont jamais mises en cache.
const CACHE = 'ndakaru-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  // Réseau d'abord, copie de secours si hors ligne
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok) {
          const copie = rep.clone()
          caches.open(CACHE).then((c) => c.put(req, copie))
        }
        return rep
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/'))),
  )
})
