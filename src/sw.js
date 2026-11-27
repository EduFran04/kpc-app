const VERSION = 'kpc-2026-11-27-compartido';

self.addEventListener('install', (event) => {
  event.waitUntil(Promise.resolve(VERSION));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
