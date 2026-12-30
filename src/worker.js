// Vite substitutes the version and the night shift asset list at build time.
const version = 'cyber-hero-demo-ten-__VERSION__';
const files = JSON.parse('__FILES__');
const urls = new Set(files.map(path => new URL(path, self.location.origin).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== version && (key === 'cyber-hero-v1' || key.startsWith('cyber-hero-demo-'))) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const home = request.mode === 'navigate' && ['/', '/index.html', '/play'].includes(url.pathname);
  if (!home && !urls.has(request.url)) return;
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(home ? '/' : request, { ignoreVary: true })) || fetch(request)));
});

self.addEventListener('message', event => {
  if (event.data !== 'check-pulse' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    const stored = new Set((await cache.keys()).map(request => request.url));
    if ([...urls].every(url => stored.has(url))) {
      event.ports[0].postMessage('pulse-ready');
    }
  })());
});
