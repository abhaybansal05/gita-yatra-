/* Keeps a copy of the whole game so it opens without the internet. The newest version is always tried first. */
'use strict';
const CACHE = 'gita-yatra-5';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/fonts.css', 'css/style.css',
  'js/core.js', 'js/words.js', 'js/quiz.js', 'js/scene.js', 'js/speech.js', 'js/sound.js', 'js/app.js', 'data/chapters.js',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png',
  'assets/fonts/anek-devanagari-devanagari.woff2', 'assets/fonts/anek-devanagari-latin-ext.woff2', 'assets/fonts/anek-devanagari-latin.woff2',
  'assets/fonts/tiro-sanskrit-devanagari.woff2', 'assets/fonts/tiro-sanskrit-latin-ext.woff2', 'assets/fonts/tiro-sanskrit-latin.woff2',
];
for (let n = 1; n <= 18; n++) FILES.push(`data/chapter-${String(n).padStart(2, '0')}.js`);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('gita-yatra-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(request.url.split(/[?#]/)[0], r.clone()); return r; });
    if (!saved) return fresh;
    // On a very slow connection the saved copy is used after four seconds.
    return Promise.race([fresh.catch(() => saved), new Promise((done) => { setTimeout(() => done(saved), 4000); })]);
  })());
});
