// Only explicit page saves go into the pack. Never intercept posts or analytics.
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    req.headers.has('range')
  )
    return
  const page = req.mode === 'navigate'
  if (!page && !/^\/(?:_astro|peak|ml)\//.test(url.pathname)) return
  event.respondWith(
    fetch(req).catch(async () => {
      const pack = await caches.open('jl-pack-v1')
      const saved = await pack.match(
        page ? url.pathname.replace(/\/$/, '') || '/' : req,
      )
      return (
        saved ||
        (page && (await pack.match('/offline.html'))) ||
        Response.error()
      )
    }),
  )
})
