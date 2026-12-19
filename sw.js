/* hálózat-először service worker: mindig a friss verziót kéri, offline a gyorsítótárból szolgál ki */
const C = 'dmatek-v2';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(['./', 'index.html', 'style.css', 'app.js', 'algos.js', 'graphs.js', 'data.js', 'lessons.js', 'glossary.js', 'gen.js', 'learn.js', 'icon.svg']))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
