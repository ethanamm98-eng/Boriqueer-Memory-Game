const CACHE = "boricuir-memory-v6-complete-favicon-metadata";
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/favicon.ico", "/favicon-32x32.png", "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png", "/boricuir-link-preview.png", "/brand/boricuir-clean-brand.svg", "/brand/boricuir-clean-brand.png", "/brand/sexkul-footer-logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.location.origin)) return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/cards-v2/") || url.pathname.startsWith("/images/") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/sound-effects/") || url.pathname.startsWith("/songs/")) {
    event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => { const copy = response.clone(); void caches.open(CACHE).then((cache) => cache.put(event.request, copy)); return response; })));
    return;
  }
  event.respondWith(fetch(event.request).then((response) => { const copy = response.clone(); void caches.open(CACHE).then((cache) => cache.put(event.request, copy)); return response; }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("/index.html"))));
});

