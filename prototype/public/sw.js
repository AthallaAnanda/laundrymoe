const CACHE = 'laundrymoe-shell-v3-redesign';
const SHELL = ['/', '/app/', '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest'];
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('laundrymoe-shell-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.includes('/media/')) return;
  if (request.mode === 'navigate') {
    const shell = url.pathname === '/' || url.pathname === '/index.html' ? '/' : '/app/';
    event.respondWith(fetch(request).catch(() => caches.match(shell).then((response) => response || Response.error())));
  } else if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/wilun/') || ['/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest'].includes(url.pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy))); }
      return response;
    })));
  }
});
