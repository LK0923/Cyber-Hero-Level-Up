self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('cyber-hero-v1').then((cache) => cache.addAll(['/', '/manifest.webmanifest']))
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Only cache same-origin resources (assets, code, audio, translations)
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        // Fetch in background to update cache (Stale-While-Revalidate style)
        fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            caches.open('cyber-hero-v1').then((cache) => cache.put(event.request, response));
          }
        }).catch(() => { /* ignore offline errors */ });
        return cached;
      }
      
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200) return response;
        const responseToCache = response.clone();
        caches.open('cyber-hero-v1').then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      });
    })
  );
});
