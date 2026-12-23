const CACHE_NAME = "cheers-v5-network-first";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./js/app.js",
  "./js/auth.js",
  "./js/db.js",
  "./js/firebase-config.js",
  "./js/utils/alcohol.js",
  "./js/utils/exportData.js",
  "./js/data/changelogData.js",
  "./js/ui/shared.js",
  "./js/ui/log.js",
  "./js/ui/stats.js",
  "./js/ui/clan.js",
  "./js/ui/badges.js",
  "./js/ui/bosses.js",
  "./js/ui/levels.js",
  "./js/ui/persona.js",
  "./js/ui/wallet.js",
  "./js/ui/wrapped.js",
  "./js/ui/wrappedData.js",
  "./js/ui/yearlyPersonas.js"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const url of ASSETS) {
        try {
          await cache.add(url);
        } catch (error) {
          console.warn(`[SW] Skipped caching: ${url}`, error);
        }
      }
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = req.url;
  // Never intercept Firebase/Firestore/Auth/Google Fonts API calls
  if (
    url.includes("firestore.googleapis.com") ||
    url.includes("identitytoolkit.googleapis.com") ||
    url.includes("securetoken.googleapis.com") ||
    url.includes("firebase") ||
    url.includes("googleapis.com")
  ) {
    return;
  }

  // Network-first for app assets so users always get fresh code when online,
  // with cache fallback when offline.
  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response && response.ok && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return response;
      })
      .catch(() => caches.match(req))
  );
});
