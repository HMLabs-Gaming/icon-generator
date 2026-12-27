const cacheName = 'hmlabs-icons-v1'
const root = new URL('./', self.location)
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const page = await fetch(root, {cache:'reload'})
    const html = await page.clone().text()
    const assets = new Set()
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = new URL(match[1],root)
      if (url.href.startsWith(root.href)) assets.add(url.href)
    }
    assets.add(new URL('ag-psd-LICENSE.txt',root).href)
    await cache.addAll(assets)
    await cache.put(root,page)
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(root.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(event.request)
      if (response.ok) await cache.put(event.request,response.clone())
      return response
    } catch {
      return (await cache.match(event.request)) || (event.request.mode === 'navigate' && await cache.match(root)) || Response.error()
    }
  })())
})
