// Guarda el juego para que abra rápido y funcione sin conexión. Al cambiar algún archivo, sube el número.
const CACHE = 'planta-cero-v5';
const FILES = [
  './',
  'index.html',
  'estilo.css',
  'three.module.min.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'apple-touch-icon.png',
  ...[
    'barlow-latin-400',
    'barlow-latin-500',
    'barlow-condensed-latin-500',
    'barlow-condensed-latin-600',
    'barlow-condensed-latin-700',
  ].map(n => `letras/${n}-normal.woff2`),
  ...['juego', 'texturas', 'render', 'pasillo', 'personas', 'sonido', 'utiles', 'datos', 'instalar'].map(n => `src/${n}.js`),
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('planta-cero') && k !== CACHE).map(k => caches.delete(k)))),
  );
  self.clients.claim();
});
// primero internet, para tener siempre la última versión; sin conexión, lo guardado
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok) {
          const c = r.clone();
          caches.open(CACHE).then(k => k.put(e.request, c));
        }
        return r;
      })
      .catch(() =>
        caches
          .open(CACHE)
          .then(k => k.match(e.request, { ignoreSearch: true }))
          .then(r => r || Response.error()),
      ),
  );
});
