// Guarda el juego en el móvil para que abra rápido y funcione sin conexión.
const CACHE = 'ultima-luz-v17';
// los archivos de src/, en el mismo orden que en index.html
const CODIGO = [
  'escena',
  'mundo',
  'mapas',
  'construir-mundo',
  'sonido',
  'datos',
  'arma',
  'zombis',
  'partida',
  'controles',
  'tactil',
  'menus',
  'acciones',
  'tutorial',
  'paso',
  'caminos',
  'mapa',
  'habilidades',
  'necesidades',
  'mochila',
  'autobus',
  'casas-piezas',
  'casas',
  'sentidos',
  'refugio',
  'coches',
  'supervivencia',
  'botin',
  'guardado',
  'mover-zombis',
  'pantalla',
  'inicio',
];
const FILES = [
  './',
  'index.html',
  'estilo.css',
  'three.min.js',
  ...CODIGO.map(n => `src/${n}.js`),
  'mundo-abierto/chunkManager.js',
  'mundo-abierto/worldGenerator.js',
  'mundo-abierto/settlements.js',
  'mundo-abierto/biomesConfig.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'apple-touch-icon.png',
];
function guarda(peticion, res) {
  if (res.ok) {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(peticion, copia));
  }
  return res;
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ultima-luz') && k !== CACHE).map(k => caches.delete(k)))),
  );
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // los otros juegos de la misma web se guardan solos: aquí no se tocan ni se sustituyen por Última Luz
  if (/\/(isla-mansa|planta-cero|sin-rescate)(\/|$)/.test(u.pathname)) return;
  const propio = u.origin === location.origin;
  // la página, su estilo y su código se piden primero a internet para que sean siempre de la misma versión;
  // sin conexión se usa lo guardado
  if (
    e.request.mode === 'navigate' ||
    (propio && /(\/|\.html|\.css|\/sw\.js|\/(src|mundo-abierto)\/[^/]+\.js)$/.test(u.pathname))
  ) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then(res => guarda(e.request, res))
        .catch(() =>
          caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())),
        ),
    );
    return;
  }
  // lo demás (motor 3D, iconos, letra) no cambia: primero lo guardado
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => (propio ? guarda(e.request, res) : res))));
});
