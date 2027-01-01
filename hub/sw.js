// Game Comot dulu duduk di alamat ini. Service worker ini gantikan yang lama, bersihkan cache lama, lalu buang diri.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('comot-')) await caches.delete(k);
  await self.registration.unregister();
})()));
