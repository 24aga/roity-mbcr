// Service worker: deixa o app abrir offline.
// A cada atualização publicada, mude VERSION aqui E o ?v= dos arquivos no index.html (os dois com o mesmo número).
const VERSION = 'mbcr-v2.14.1';
const FILES = ['./', './index.html', './css/app.css', './js/template.js', './js/howto.js', './js/termos.js', './js/cnaes.js', './js/store.js', './js/map.js', './js/sync.js', './js/app.js', './js/leads.js', './js/extra.js', './js/plan.js', './js/drag.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo-white.png', './icons/logo-black.png', './icons/symbol-white.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(/\.(js|css)$/.test(f) ? f + '?v=' + VERSION.slice(6) : f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'mbcr-fonts').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// rede primeiro (pega atualizações), cache se estiver offline
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // fontes do Google: guarda no aparelho para funcionar offline
  if (e.request.method === 'GET' && (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com')) {
    e.respondWith(caches.open('mbcr-fonts').then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // no-cache: sempre confere com o servidor, para não misturar versões (o GitHub manda guardar por 10 min)
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (!r.ok) return r; const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
