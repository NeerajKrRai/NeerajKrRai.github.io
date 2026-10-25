// Neeksha's Apps hub — service worker.
// IMPORTANT: this SW sits at the ORIGIN ROOT (scope "/"), which is shared with the
// sub-apps (/summer-bar/, /otakuchore/, …) that each have their OWN service worker.
// To avoid interfering with them, this handler ONLY touches the hub's own files and
// passes everything else straight through to the network / the app's own SW.
const CACHE = 'neeksha-hub-v1';
const ASSETS = [
  './', './index.html', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './fonts/PlayfairDisplay-var-latin.woff2', './fonts/DMSans-var-latin.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const p = url.pathname;
  const isHub = p === '/' || p === '/index.html' || p === '/manifest.json' ||
                p.startsWith('/icons/') || p.startsWith('/fonts/') || p === '/sw.js';
  if (!isHub) return; // sub-app paths: let the browser + that app's own SW handle it
  // network-first for the hub shell so updates land immediately, cache as offline fallback
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
