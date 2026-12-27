import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'

// Run `pnpm build` first. These tests execute the emitted service worker handlers
// for both the Customer PWA (dist/customer) and Staff PWA (dist/staff).
const origin = 'https://app.laundrymoe.test'
const keyOf = (request) => new URL(typeof request === 'string' ? request : request.url, origin).href
const listFiles = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const path = `${directory}/${entry.name}`
  return entry.isDirectory() ? listFiles(path) : [path]
})

function workerHarness(distDir) {
  const dist = resolve(distDir)
  const worker = readFileSync(resolve(dist, 'sw.js'), 'utf8')
  const handlers = new Map()
  const stores = new Map()
  const installed = []
  const network = []
  let claims = 0
  let skipped = 0
  let fetcher = async () => new Response('network response')
  const cache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const values = stores.get(name)
    return {
      async addAll(urls) {
        for (const url of urls) {
          const path = resolve(dist, '.' + url + (url.endsWith('/') ? 'index.html' : ''))
          assert.ok(existsSync(path), `Precache file must exist: ${distDir}${url}`)
          installed.push(url)
          values.set(keyOf(url), new Response(readFileSync(path)))
        }
      },
      async put(request, response) { values.set(keyOf(request), response) },
    }
  }
  const caches = {
    async open(name) { return cache(name) },
    async keys() { return [...stores.keys()] },
    async delete(name) { return stores.delete(name) },
    async match(request) {
      for (const values of stores.values()) {
        const response = values.get(keyOf(request))
        if (response) return response.clone()
      }
    },
  }
  const self = {
    location: { origin },
    clients: { async claim() { claims++ } },
    async skipWaiting() { skipped++ },
    addEventListener(name, handler) { handlers.set(name, handler) },
  }
  runInNewContext(worker, {
    self, caches, URL, Response,
    fetch: async (request) => { network.push(request); return fetcher(request) },
  }, { filename: `${distDir}/sw.js` })

  async function dispatch(name, fields = {}) {
    const waits = []
    let response
    const event = {
      ...fields,
      waitUntil(promise) { waits.push(promise) },
      respondWith(promise) { response = Promise.resolve(promise) },
    }
    assert.ok(handlers.has(name), `Worker must register ${name}`)
    handlers.get(name)(event)
    const result = response ? await response : undefined
    await Promise.all(waits)
    return { intercepted: response !== undefined, response: result }
  }
  return {
    dist, dispatch, stores, installed, network, caches,
    setFetch(fn) { fetcher = fn },
    get claims() { return claims },
    get skipped() { return skipped },
  }
}

function request(path, options = {}) {
  return { url: new URL(path, origin).href, method: 'GET', mode: 'cors', ...options }
}

test('customer PWA precaches complete shell, local font and onboarding illustrations', async () => {
  const h = workerHarness('dist/customer')
  await h.dispatch('install')
  const required = ['/', '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest']
  const bundled = listFiles(resolve(h.dist, 'assets')).map((file) => '/' + file.slice(h.dist.length + 1))
  assert.deepEqual([...h.installed].sort(), [...required, ...bundled].sort())
  assert.ok(bundled.some((file) => /\.woff2$/.test(file)), 'Local variable font must be emitted and cached')
  assert.ok(bundled.some((file) => /\.webp$/.test(file)), 'Generated raster illustrations must be emitted and cached')
  for (const name of ['welcome-illustration', 'hero']) {
    assert.ok(bundled.some((file) => file.startsWith(`/assets/${name}-`) && file.endsWith('.webp')), `${name} illustration must be cached`)
  }
  assert.equal(h.stores.size, 1)
  assert.match([...h.stores.keys()][0], /^laundrymoe-customer-shell-/)
})

test('staff PWA precaches isolated staff shell with distinct cache prefix and noindex', async () => {
  const h = workerHarness('dist/staff')
  await h.dispatch('install')
  const html = readFileSync(resolve(h.dist, 'index.html'), 'utf8')
  const manifest = JSON.parse(readFileSync(resolve(h.dist, 'manifest.webmanifest'), 'utf8'))
  assert.match(html, /noindex/)
  assert.equal(manifest.name, 'LaundryMoe Staf')
  assert.equal(h.stores.size, 1)
  assert.match([...h.stores.keys()][0], /^laundrymoe-staff-shell-/)
})

test('activation removes older application shells, preserves unrelated caches and claims clients', async () => {
  const h = workerHarness('dist/customer')
  h.stores.set('laundrymoe-customer-shell-previous', new Map())
  h.stores.set('unrelated-site-shell', new Map())
  await h.dispatch('install')
  const current = [...h.stores.keys()].find((name) => name.startsWith('laundrymoe-customer-shell-') && name !== 'laundrymoe-customer-shell-previous')
  await h.dispatch('activate')
  assert.equal(h.stores.has('laundrymoe-customer-shell-previous'), false)
  assert.equal(h.stores.has('unrelated-site-shell'), true)
  assert.equal(h.stores.has(current), true)
  assert.equal(h.claims, 1)
})

test('only an explicit SKIP_WAITING update message activates the waiting worker', async () => {
  const h = workerHarness('dist/customer')
  await h.dispatch('message', { data: { type: 'OTHER' } })
  await h.dispatch('message', {})
  assert.equal(h.skipped, 0)
  await h.dispatch('message', { data: { type: 'SKIP_WAITING' } })
  assert.equal(h.skipped, 1)
})

test('navigation falls back to app shell when offline', async () => {
  const h = workerHarness('dist/customer')
  await h.dispatch('install')
  const online = await h.dispatch('fetch', { request: request('/orders/123', { mode: 'navigate' }) })
  assert.equal(online.intercepted, true)
  assert.equal(await online.response.text(), 'network response')
  h.setFetch(async () => { throw new TypeError('offline') })
  for (const url of ['/', '/orders/123']) {
    const offline = await h.dispatch('fetch', { request: request(url, { mode: 'navigate' }) })
    assert.equal(await offline.response.text(), readFileSync(resolve(h.dist, 'index.html'), 'utf8'))
  }
  const empty = workerHarness('dist/customer')
  empty.setFetch(async () => { throw new TypeError('offline') })
  const unavailable = await empty.dispatch('fetch', { request: request('/', { mode: 'navigate' }) })
  assert.equal(unavailable.response.type, 'error')
})

test('same-origin icons, font and raster assets remain available from cache while offline', async () => {
  const h = workerHarness('dist/customer')
  await h.dispatch('install')
  h.setFetch(async () => { throw new TypeError('offline') })
  const samples = [
    '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest',
    h.installed.find((path) => path.endsWith('.woff2')),
    h.installed.find((path) => path.endsWith('.webp')),
    ...['welcome-illustration', 'hero'].map((name) => h.installed.find((path) => path.startsWith(`/assets/${name}-`) && path.endsWith('.webp'))),
  ]
  for (const path of samples) {
    assert.ok(path)
    const result = await h.dispatch('fetch', { request: request(path) })
    assert.equal(result.intercepted, true, path)
    assert.equal(result.response.ok, true, path)
    assert.ok((await result.response.arrayBuffer()).byteLength > 0, path)
  }
  assert.equal(h.network.length, 0)
})

test('new successful same-origin assets are cached, but unsuccessful responses are not', async () => {
  const h = workerHarness('dist/customer')
  await h.dispatch('install')
  const asset = request('/assets/new-version.webp')
  const first = await h.dispatch('fetch', { request: asset })
  assert.equal(await first.response.text(), 'network response')
  assert.equal(h.network.length, 1)
  h.setFetch(async () => { throw new TypeError('offline') })
  const second = await h.dispatch('fetch', { request: asset })
  assert.equal(await second.response.text(), 'network response')
  assert.equal(h.network.length, 1)
  h.setFetch(async () => new Response('missing', { status: 404 }))
  await h.dispatch('fetch', { request: request('/assets/missing.webp') })
  assert.equal(await h.caches.match(request('/assets/missing.webp')), undefined)
})

test('API, webhooks, media, external origins, non-GET requests and unrelated paths bypass both workers', async () => {
  for (const distDir of ['dist/customer', 'dist/staff']) {
    const h = workerHarness(distDir)
    for (const req of [
      request('/api/v1/orders'),
      request('/api/v1/staff/orders'),
      request('/webhooks/doku/notifications'),
      request('/media/customer-photo.png'),
      request('/uploads/media/receipt.png'),
      request('https://tiles.example/map.pbf'),
      request('/assets/photo.webp', { method: 'POST' }),
      request('/assets/photo.webp', { method: 'PUT' }),
      request('/healthz'),
    ]) {
      const result = await h.dispatch('fetch', { request: req })
      assert.equal(result.intercepted, false, `${distDir} ${req.method} ${req.url}`)
    }
    assert.equal(h.network.length, 0)
    assert.equal(h.stores.size, 0)
  }
})
