// Nilai versi dan senarai fail diisi oleh scripts/build.mjs
// Satu domain dikongsi semua challenge, jadi sentuh cache sendiri sahaja.
const PREFIX = 'cari-comot-';
const CACHE = PREFIX + __VERSION__;
const FILES = __FILES__;
const LIVE = /\/(version|announcements)\.json$|\/sw\.js$/; // jangan sekali-kali di-cache

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (LIVE.test(u.pathname)) return; // network sahaja
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put('./', copy))); } return r; }).catch(async () => (await caches.match('./')) || Response.error()));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); } return r; })));
});
