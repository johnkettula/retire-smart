// RetireSmart Service Worker
// Network-first: always try to get the newest files from the server,
// and fall back to the cached copy only when offline.
const CACHE = "retiresmart-v3";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["/"])));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((response) => {
        // Save a fresh copy for offline use
        if (response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(e.request, clone));
        }
        return response;
      })
      .catch(() =>
        // Offline: use the cached copy (index page for page loads)
        caches
          .match(e.request)
          .then((cached) => cached || (e.request.mode === "navigate" ? caches.match("/") : undefined))
      )
  );
});
