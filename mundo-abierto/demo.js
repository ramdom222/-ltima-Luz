// demo.js: paseo de prueba por el mundo. No forma parte del sistema; enseña cómo se usa.
import { ChunkManager } from './chunkManager.js';
import { WORLD } from './biomesConfig.js';

const T = window.THREE;
const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(70, 1, 0.1, 1600);
camera.rotation.order = 'YXZ';
scene.fog = new T.Fog(0, 100, 600);
const sun = new T.DirectionalLight(0xffffff, 1);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
sun.position.set(-0.7, 0.55, 0.45);
scene.add(sun, hemi);
const dome = new T.Mesh(
  new T.SphereGeometry(1200, 24, 16),
  new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }),
);
dome.renderOrder = -1;
dome.frustumCulled = false;
scene.add(dome);

const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const saved = window.claude?.hot?.data;
const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: -0.05, fly: false, run: false };
const orbit = { pitch: 0.55, dist: 75 }; // cámara de Isla Mansa: gira alrededor de un punto del suelo
const orbital = () => world.generator.profile.view === 'perspectiva';
const state = { seed: saved?.seed ?? 'rocio', profile: saved?.profile ?? 'ultimaLuz' };
const world = new ChunkManager({ THREE: T, scene, viewDistance: touch ? 460 : 620, ...state });

function dress() {
  // cielo, niebla y luces del estilo
  const s = world.generator.profile.sky;
  const a = new T.Color(s.horizon);
  const b = new T.Color(s.top);
  const c = new T.Color();
  scene.fog.color.copy(a);
  scene.background = a;
  sun.color.set(s.sun);
  sun.intensity = s.sunIntensity;
  hemi.color.set(s.ambientSky);
  hemi.groundColor.set(s.ambientGround);
  hemi.intensity = s.ambientIntensity;
  const p = dome.geometry.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.copy(a).lerp(b, Math.min(1, Math.max(0, p.getY(i) / 1200 - 0.04) * 1.9));
    c.toArray(col, i * 3);
  }
  dome.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
}
let hintTimer;
function help() {
  hint(
    orbital()
      ? touch
        ? 'Un dedo gira, dos dedos mueven y acercan'
        : 'Arrastra para girar, rueda para acercar, WASD o Mayús + arrastrar para moverte'
      : touch
        ? 'Izquierda para andar, derecha para mirar'
        : 'WASD para andar, arrastra o usa las flechas para mirar, Mayús para correr, V para volar',
  );
}
const base = document.createElement('canvas');
base.width = base.height = 200;
function drawMap() {
  // un color por cada 10 m, con sombreado por altura
  const g = base.getContext('2d');
  const img = g.createImageData(200, 200);
  const w = world.generator;
  let prev = 0;
  for (let j = 0; j < 200; j++) {
    for (let i = 0; i < 200; i++) {
      const s = w.sample((i + 0.5) * 10 - 1000, (j + 0.5) * 10 - 1000);
      const k = (j * 200 + i) * 4;
      const l = s.height > 0 ? Math.min(1.35, Math.max(0.65, 1 + (s.height - prev) * 0.06)) : 1;
      prev = s.height;
      for (let q = 0; q < 3; q++) img.data[k + q] = ((s.color >> (16 - q * 8)) & 255) * l;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
function start(place) {
  dress();
  drawMap();
  Object.assign(me, place || world.generator.findSpawn());
  me.y = Math.max(world.groundAt(me.x, me.z), -1);
  $('seed').value = state.seed;
  document.body.classList.toggle('orbital', orbital());
  resize();
  help();
  document.querySelectorAll('[data-style]').forEach(b => b.setAttribute('aria-pressed', b.dataset.style === state.profile));
}
function change(next) {
  Object.assign(state, next);
  world.setWorld(state);
  start(next.seed === undefined ? { x: me.x, z: me.z } : null);
}
window.claude?.hot?.snapshot(() => ({ ...state, me }));

// ---------- controles ----------
const keys = new Set();
const stick = { id: null, x: 0, y: 0 };
const look = { id: null };
const hint = (t, ms = 7000) => {
  $('hint').textContent = t;
  $('hint').style.opacity = 1;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    $('hint').style.opacity = 0;
  }, ms);
};
const toggle = (k, id) => {
  me[k] = !me[k];
  $(id).setAttribute('aria-pressed', me[k]);
  if (k === 'fly')
    hint(me.fly ? (touch ? 'Mira hacia arriba y avanza para subir' : 'Volando: Espacio sube, C baja') : 'A pie', 3000);
};
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') {
    if (e.key === 'Enter') {
      e.target.blur();
      $('go').click();
    }
    return;
  }
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyV' && !e.repeat) toggle('fly', 'fly');
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const view = $('view');
const fingers = new Map();
const zoom = k => {
  orbit.dist = Math.max(18, Math.min(480, orbit.dist * k));
};
function pan(dx, dy) {
  // desplaza el centro; más rápido cuanto más lejos
  const k = orbit.dist * 0.0011;
  const s = Math.sin(me.yaw);
  const c = Math.cos(me.yaw);
  me.x -= (dx * c + dy * s) * k;
  me.z -= (-dx * s + dy * c) * k;
}
view.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    if (orbital()) zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.003));
  },
  { passive: false },
);
view.addEventListener('contextmenu', e => e.preventDefault());
view.addEventListener('pointerdown', e => {
  document.activeElement?.blur();
  view.setPointerCapture(e.pointerId);
  if (orbital()) {
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    return;
  }
  if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && stick.id === null) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`;
    $('stick').firstChild.style.transform = '';
  } else if (look.id === null) {
    Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY });
  }
});
view.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId);
  if (f) {
    const dx = e.clientX - f[0];
    const dy = e.clientY - f[1];
    if (fingers.size === 1) {
      if (e.shiftKey) pan(dx, dy);
      else turn(dx * 0.005, -dy * 0.004);
      f[0] = e.clientX;
      f[1] = e.clientY;
      return;
    }
    const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
    const before = Math.hypot(f[0] - other[0], f[1] - other[1]);
    f[0] = e.clientX;
    f[1] = e.clientY;
    pan(dx / 2, dy / 2);
    zoom(before / (Math.hypot(f[0] - other[0], f[1] - other[1]) || 1));
    return;
  }
  if (e.pointerId === stick.id) {
    const x = (e.clientX - stick.ox) / 50;
    const y = (e.clientY - stick.oy) / 50;
    const l = Math.max(1, Math.hypot(x, y));
    stick.x = x / l;
    stick.y = y / l;
    $('stick').firstChild.style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`;
  } else if (e.pointerId === look.id) {
    turn((e.clientX - look.x) * 0.005, (e.clientY - look.y) * 0.005);
    look.x = e.clientX;
    look.y = e.clientY;
  }
});
const release = e => {
  fingers.delete(e.pointerId);
  if (e.pointerId === stick.id) {
    stick.id = null;
    stick.x = stick.y = 0;
    $('stick').style.display = 'none';
  }
  if (e.pointerId === look.id) look.id = null;
};
view.addEventListener('pointerup', release);
view.addEventListener('pointercancel', release);
function turn(dx, dy) {
  me.yaw -= dx;
  if (orbital()) {
    orbit.pitch = Math.max(0.12, Math.min(1.4, orbit.pitch - dy));
    return;
  }
  me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - dy));
}
$('run').onclick = () => toggle('run', 'run');
$('fly').onclick = () => toggle('fly', 'fly');
$('go').onclick = () => change({ seed: $('seed').value.trim() || 'rocio' });
$('dice').onclick = () => change({ seed: String(Math.floor(Math.random() * 1e6)) });
document.querySelectorAll('[data-style]').forEach(b => {
  b.onclick = () => change({ profile: b.dataset.style });
});
$('toggle').onclick = () => $('toggle').setAttribute('aria-expanded', document.body.classList.toggle('open'));

function move(dt) {
  const on = (...c) => (c.some(k => keys.has(k)) ? 1 : 0);
  turn((on('ArrowRight', 'KeyE') - on('ArrowLeft', 'KeyQ')) * dt * 1.9, (on('ArrowDown') - on('ArrowUp')) * dt * 1.2);
  let f = on('KeyW') - on('KeyS') - stick.y;
  let s = on('KeyD') - on('KeyA') + stick.x;
  const l = Math.max(1, Math.hypot(f, s));
  const fast = me.run || on('ShiftLeft', 'ShiftRight');
  f /= l;
  s /= l;
  if (orbital()) {
    const k = dt * 650;
    pan(-s * k, f * k);
  }
  const v = orbital() ? 0 : (me.fly ? (fast ? 90 : 35) : fast ? 11 : 5) * dt;
  const sin = Math.sin(me.yaw);
  const cos = Math.cos(me.yaw);
  const flat = me.fly ? Math.cos(me.pitch) : 1;
  me.x += (-sin * f * flat + cos * s) * v;
  me.z += (-cos * f * flat - sin * s) * v;
  const edge = WORLD.size / 2 - 5;
  me.x = Math.max(-edge, Math.min(edge, me.x));
  me.z = Math.max(-edge, Math.min(edge, me.z));
  if (!me.fly && !orbital()) world.collide(me, 0.4, me.y);
  const ground = Math.max(world.groundAt(me.x, me.z), -1); // en agua profunda se nada
  if (me.fly && !orbital())
    me.y = Math.min(320, Math.max(ground, me.y + (f * Math.sin(me.pitch) + on('Space') - on('KeyC')) * v));
  else me.y += (ground - me.y) * Math.min(1, dt * 14);
}

// ---------- panel ----------
const fmt = n => Math.round(n).toLocaleString('es-ES');
let fps = 60;
let panelIn = 0;
function panel() {
  const s = world.stats;
  const i = renderer.info.render;
  const rows = [
    ['FPS', Math.round(fps)],
    ['Chunks cargados', `${s.loaded} de 100`],
    ['Chunks en pantalla', s.visible],
    ['Objetos cargados', fmt(s.instances)],
    ['Llamadas de dibujo', i.calls],
    ['Triángulos', fmt(i.triangles)],
    ['Calidad automática', `${Math.round(world.quality * 100)} %`],
  ];
  $('stats').replaceChildren(
    ...rows.flatMap(([a, b]) => {
      const t = document.createElement('dt');
      const d = document.createElement('dd');
      t.textContent = a;
      d.textContent = b;
      return [t, d];
    }),
  );
  $('where').textContent = world.biomeAt(me.x, me.z).name;
  const g = $('mini').getContext('2d');
  const P = v => (v + 1000) / 10;
  g.drawImage(base, 0, 0);
  g.fillStyle = '#0009';
  for (let cz = 0; cz < 10; cz++)
    for (let cx = 0; cx < 10; cx++) if (!world.chunkAt(cx * 200 - 900, cz * 200 - 900)) g.fillRect(cx * 20, cz * 20, 20, 20);
  g.save();
  g.translate(P(me.x), P(me.z));
  g.rotate(-me.yaw);
  g.fillStyle = '#fff';
  g.strokeStyle = '#000';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, -8);
  g.lineTo(5, 6);
  g.lineTo(0, 3);
  g.lineTo(-5, 6);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

let ratio = 0;
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = orbital() ? (innerWidth < innerHeight ? 48 : 33) : innerWidth < innerHeight ? 80 : 70;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', resize);
start(saved?.me);
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.05, real);
  last = now;
  if (real > 0) fps += (1 / real - fps) * 0.06;
  move(dt);
  const orb = orbital();
  if (orb) {
    const r = Math.cos(orbit.pitch) * orbit.dist;
    const x = me.x + Math.sin(me.yaw) * r;
    const z = me.z + Math.cos(me.yaw) * r;
    camera.position.set(x, Math.max(me.y + Math.sin(orbit.pitch) * orbit.dist, world.groundAt(x, z) + 2), z);
    camera.lookAt(me.x, me.y + 2, me.z);
  } else {
    camera.position.set(me.x, me.y + 1.7, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0);
  }
  dome.position.copy(camera.position);
  world.update(camera, dt, orb ? me : camera.position);
  if (!world.stats.pending) world.keepFrameRate(real);
  const want = Math.min(devicePixelRatio, 0.8 + 0.95 * world.quality);
  if (Math.abs(want - ratio) > 0.05) {
    ratio = want;
    renderer.setPixelRatio(ratio);
  }
  const back = orb ? orbit.dist : 0;
  scene.fog.far = world.viewDistance + back * 0.7;
  scene.fog.near = world.viewDistance * 0.25 + back;
  renderer.render(scene, camera);
  if ((panelIn -= dt) <= 0) {
    panelIn = 0.25;
    panel();
  }
}
requestAnimationFrame(frame);
window.demo = { world, me, orbit, renderer, change };
