// Guarda Isla Mansa en el dispositivo para que abra rápido y funcione sin conexión.
// Al publicar cambios, sube el número de versión.
const CACHE = 'isla-mansa-app-v14';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // solo borra versiones viejas de este juego: otras apps de la misma web tienen su propia caché
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('isla-mansa-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return res; };
  const stored = () => caches.match(e.request, { ignoreSearch: true });
  // la página se pide primero a internet para tener la última versión; si no hay conexión, tarda más de 3 s o llega un error, se abre la guardada
  if (e.request.mode === 'navigate') {
    const saved = () => stored().then(r => r || caches.match('index.html')), net = fetch(e.request, { cache: 'no-store' }).then(res => { if (!res.ok) return res; const copy = res.clone(); return caches.open(CACHE).then(c => c.put(e.request, copy)).then(() => res, () => res); });
    e.waitUntil(net.catch(() => {}));
    const good = net.then(res => res.ok ? res : saved().then(r => r || res), () => saved().then(r => r || Response.error()));
    const late = new Promise(ok => setTimeout(() => saved().then(r => r && ok(r), () => {}), 3000));
    e.respondWith(Promise.race([good, late]));
  }
  else e.respondWith(stored().then(r => r || fetch(e.request).then(keep)));
});
