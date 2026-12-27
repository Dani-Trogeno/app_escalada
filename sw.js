// Red primero (para recibir cambios del plan al momento); caché si no hay conexión
const CACHE = 'escalada-v26';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/logic.js', 'js/anim.js', 'js/timer.js', 'js/sync.js', 'js/config.js',
  'data/exercises.json', 'data/plan.json', 'data/registro.json', 'data/pesos.json', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const sdk = url.href.startsWith('https://www.gstatic.com/firebasejs/');
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !sdk)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
