const CACHE = "eth-shell-v2";
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("eth-shell-") && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Never cache instructor pages, API responses, or authenticated file downloads.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api") || url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;
  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok && !/no-store|private/i.test(response.headers.get("Cache-Control") || "")) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
      }
      return response;
    }).catch(() => caches.match(request)),
  );
});
