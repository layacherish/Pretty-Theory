/* Pretty Theory update worker. Private member data is never cached. */
self.addEventListener("install", () => {
  // Intentionally no precache of authenticated pages, messages, or private photos.
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("message", event => {
  if (event.data === "PRETTY_THEORY_SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  // Network-only: the app always checks the live website and never caches member data.
  event.respondWith(fetch(event.request));
});
