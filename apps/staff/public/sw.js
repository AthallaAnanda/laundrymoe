const CACHE = 'laundrymoe-staff-shell-v1';
const SHELL = ['/', '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest'];
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('laundrymoe-staff-shell-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
// Staff PWA never caches operational API responses or private proof media.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/webhooks/') ||
    url.pathname.includes('/media/')
  ) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/').then((response) => response || Response.error())));
  } else if (
    url.pathname.startsWith('/assets/') ||
    ['/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest'].includes(url.pathname)
  ) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
      }
      return response;
    })));
  }
});
