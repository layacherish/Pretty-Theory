/* Pretty Theory update worker. Private member data is never cached. */
self.addEventListener("install", () => {
  // Intentionally no precache of authenticated pages, messages, or private photos.
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("message", event => {
  if (event.data === "PRETTY_THEORY_SKIP_WAITING") self.skipWaiting();
});
/* No fetch cache: all requests reach the latest deployed site. */
