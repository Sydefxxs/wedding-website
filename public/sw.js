/*
 * Keeps the pages guests need on the day working with a weak signal or none.
 * Pages: always try the network first, so times and news stay fresh. After 4 seconds, show the saved copy.
 * Site files (scripts, styles, fonts): their names change with every update, so a saved one is always right.
 * Never touched: the dashboard, the studio, the password page, the shared day plan, and anything that sends data.
 */
const PAGES = 'pages-v1'
const FILES = 'files-v1'
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '')
const KEEP = ['/', '/today', '/schedule', '/faq', '/es', '/es/today', '/es/schedule', '/es/faq']
const SKIP = /^\/(dashboard|studio|api|enter|plan)(\/|$)/
const WAIT_MS = 4000
const MAX_FILES = 250
const MAX_PAGES = 40

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== PAGES && n !== FILES).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

// The same page with or without a trailing slash or ?tags is one saved copy
const pageKey = (url) => self.location.origin + (url.pathname.replace(/\/$/, '') || '/')
const isPage = (res) => res.ok && !res.redirected && (res.headers.get('content-type') || '').includes('text/html')

async function put(name, key, res, max) {
  const cache = await caches.open(name)
  await cache.put(key, res)
  const keys = await cache.keys()
  // Oldest first, but the pages needed on the day always stay
  const extra = keys.filter((r) => name !== PAGES || !KEEP.includes(new URL(r.url).pathname.slice(BASE.length) || '/'))
  await Promise.all(extra.slice(0, Math.max(0, keys.length - max)).map((r) => cache.delete(r)))
}

/** Saves the important pages plus the scripts, styles and fonts they use. Sent by the site once per visit. */
async function saveAll() {
  const files = await caches.open(FILES)
  for (const path of KEEP) {
    try {
      const url = new URL(BASE + path, self.location.origin)
      const res = await fetch(url, { credentials: 'same-origin' })
      if (!isPage(res)) continue
      const html = await res.clone().text()
      await put(PAGES, pageKey(url), res, MAX_PAGES)
      for (const file of new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) || [])) {
        const at = BASE + file.replace(/&amp;/g, '&')
        if (!(await files.match(at))) await files.add(at).catch(() => {})
      }
    } catch {
      return // no signal: try again on the next visit
    }
  }
}
self.addEventListener('message', (event) => {
  if (event.data === 'save-pages') event.waitUntil(saveAll())
})

const late = (ms) => new Promise((resolve) => setTimeout(resolve, ms, null))

async function page(event, url) {
  const key = pageKey(url)
  const network = fetch(event.request).then((res) => {
    if (isPage(res)) event.waitUntil(put(PAGES, key, res.clone(), MAX_PAGES))
    return res
  })
  const saved = await caches.match(key, { cacheName: PAGES })
  if (!saved) return network
  const res = await Promise.race([network.catch(() => null), late(WAIT_MS)])
  // The host answering with an error is no better than no signal
  if (res && res.status < 500) return res
  event.waitUntil(network.catch(() => {}))
  return saved
}

/** Moving between pages loads data instead of a full page. If that's too slow, fail it: the site then opens the saved page. */
async function pageData(event, url) {
  const saved = await caches.match(pageKey(url), { cacheName: PAGES })
  if (!saved) return fetch(event.request)
  const res = await Promise.race([fetch(event.request).catch(() => null), late(WAIT_MS)])
  return res || Response.error()
}

async function file(event, fresh) {
  const saved = await caches.match(event.request, { cacheName: FILES })
  if (saved && !fresh) return saved
  try {
    const res = await fetch(event.request)
    if (res.ok && !res.redirected) event.waitUntil(put(FILES, event.request, res.clone(), MAX_FILES))
    return res
  } catch (err) {
    if (saved) return saved
    throw err
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return
  const path = url.pathname.slice(BASE.length) || '/'
  if (SKIP.test(path)) return
  if (request.mode === 'navigate') return event.respondWith(page(event, url))
  if (path.startsWith('/_next/static/')) return event.respondWith(file(event, false))
  if (path.startsWith('/_next/image') || path.startsWith('/photos/') || path.startsWith('/placeholders/')) return event.respondWith(file(event, true))
  if (request.headers.get('rsc')) return event.respondWith(pageData(event, url))
})
