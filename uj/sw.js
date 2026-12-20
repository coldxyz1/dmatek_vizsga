/* A /uj/ előnézet megszűnt: ez a service worker törli a saját gyorsítótárát és leiratkozik. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.delete('dmatek-v4').then(() => self.registration.unregister())));
