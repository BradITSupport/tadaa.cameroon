/* Tadaa Service Worker : network-first partout, cache = fallback hors-ligne.
   IMPORTANT : les chunks /_next/ changent à chaque build — les servir
   depuis un cache périmé provoquait des erreurs d'hydratation React. */
const CACHE = "tadaa-v3";
const ASSETS = ["/", "/compte", "/blog", "/legal", "/manifest.webmanifest", "/icon.svg", "/icon-maskable.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  // API : toujours réseau (données fraîches)
  if (url.pathname.startsWith("/api/")) return;

  const cacheable = e.request.mode === "navigate" || url.pathname.startsWith("/_next/") || url.pathname.startsWith("/icon");
  if (!cacheable) return;

  // Network-first : le réseau gagne toujours, le cache ne sert qu'en fallback.
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/")))
  );
});
