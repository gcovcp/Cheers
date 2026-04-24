const CACHE_NAME = "cheers-v4-relative-testing";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./js/app.js",        // <--- Note the dot
  "./js/auth.js",
  "./js/db.js",
  "./js/ui/shared.js",
  "./js/ui/log.js",
  "./js/ui/stats.js",
  "./js/ui/clan.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      console.log("[SW] Starting asset caching...");
      
      // Cache files one by one to identify which one is missing
      for (const url of ASSETS) {
        try {
          const ok = await cache.add(url);
        } catch (error) {
          console.error(`[SW] ❌ FAILED to find file: ${url}`, error);
        }
      }
      console.log("[SW] Caching complete (check console for errors)");
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Simple cache-first strategy
  if (event.request.url.includes("firestore")) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});