// Guarda el juego en el móvil para que abra rápido y funcione sin conexión.
const CACHE='ultima-luz-v16';
const FILES=['./','index.html','three.min.js','mundo-abierto/chunkManager.js','mundo-abierto/worldGenerator.js','mundo-abierto/settlements.js','mundo-abierto/biomesConfig.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ultima-luz')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  // los otros juegos de la misma web se guardan solos: aquí no se tocan ni se sustituyen por Última Luz
  if(/\/(isla-mansa|planta-cero|sin-rescate)(\/|$)/.test(u.pathname))return;
  // la página siempre se pide primero a internet para tener la última versión; sin conexión usa la guardada
  if(e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')||u.pathname.endsWith('sw.js')){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return res}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));return}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    if(res.ok&&new URL(e.request.url).origin===location.origin){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}
    return res}).catch(()=>caches.match('index.html'))));
});
