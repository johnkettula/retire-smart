// RetireSmart Service Worker
// Network-first: always try to get the newest files from the server,
// and fall back to the cached copy only when offline.
const CACHE = 'retiresmart-v2';

self.addEventListener('install', function(e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function(cache) {
      return cache.addAll(['/', '/app.js']);
    })
  );
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function(response) {
      // Save a fresh copy for offline use
      if (response.status === 200) {
        var clone = response.clone();
        caches.open(CACHE).then(function(cache) { cache.put(e.request, clone); });
      }
      return response;
    }).catch(function() {
      // Offline: use the cached copy (index.html for page loads)
      return caches.match(e.request).then(function(cached) {
        return cached || (e.request.mode === 'navigate' ? caches.match('/') : undefined);
      });
    })
  );
});
