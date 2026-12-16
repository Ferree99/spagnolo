// Cache dell'app per l'uso offline (lezioni, flashcard e traduttore offline funzionano senza rete; l'AI no).
const V = 'es-tf-v16';
const FILES = ['./', './index.html', './content.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // cancella solo le vecchie versioni dell'app, NON il traduttore offline scaricato (transformers-cache)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('es-tf-') && k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // AI e modelli: gestiti a parte
  if (u.pathname.includes('/vendor/')) { // librerie pesanti del traduttore offline: prima la cache
    e.respondWith(caches.open('es-vendor').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  // rete prima (così gli aggiornamenti arrivano subito), cache se offline
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(ca => ca.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
