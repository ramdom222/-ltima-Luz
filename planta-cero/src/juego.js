import * as THREE from '../three.module.min.js';
import { crearTexturas, ruido3D } from './texturas.js';
import { Tuberia, Espejo, instalarSombras, CERCA, LEJOS } from './render.js';
import { crearMateriales, crearPasillo, crearAscensor, uniMundo, ANCHO, ALTO, LARGO, HUECO } from './pasillo.js';
import { crearGeometrias, Persona, crearManoLinterna } from './personas.js';
import { Sonido } from './sonido.js';
import { $, url, limita, azar, alguno, lerp, barajar, guarda } from './utiles.js';
import { CALIDADES, ANOMALIAS, FACIL, MEDIO, DIFICIL, FRASES, FRASES_RARAS, SECCIONES, MODOS } from './datos.js';
import './instalar.js';

const TACTIL = matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('tactil', TACTIL);
const ajustes = { calidad: 'auto', brillo: 1, sens: 1, volumen: 0.8, suave: false, ...guarda.lee('ajustes', {}) };
const calidad =
  CALIDADES[url.get('calidad') || (ajustes.calidad === 'auto' ? (TACTIL ? 'media' : 'alta') : ajustes.calidad)] ||
  CALIDADES.media;

// ---------- escena ----------
const lienzo = $('escena');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('estadoCarga').textContent =
    'Este navegador no puede mostrar gráficos 3D (WebGL 2). Prueba con otro navegador o actualízalo.';
  throw e;
}
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
instalarSombras(calidad.sombra);
const escena = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(68, 1, 0.04, 60);
escena.background = new THREE.Color(0);
cam.rotation.order = 'YXZ';
cam.layers.enable(1);
escena.add(cam);
const ruido = ruido3D();
uniMundo.tRuido.value = ruido;
const tuberia = new Tuberia(renderer, ruido, calidad);
const espejo = new Espejo(calidad.espejo);
uniMundo.tReflejo.value = espejo.rt.texture;
uniMundo.uMatRef.value = espejo.matriz;
// la linterna: un foco con el dibujo irregular de una bombilla de verdad
const CONO = [Math.cos(0.66), Math.cos(0.12)];
const foco = new THREE.SpotLight(0xffead0, 0, 34, 0.66, 0.5, 1.6);
foco.castShadow = true;
foco.shadow.mapSize.set(calidad.mapa, calidad.mapa);
foco.shadow.camera.near = CERCA;
foco.shadow.camera.far = LEJOS;
foco.shadow.bias = -0.00025;
foco.shadow.normalBias = 0.012;
foco.shadow.radius = 2.6;
foco.shadow.camera.layers.enable(1);
{
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [p, v] of [
    [0, 0.84],
    [0.16, 0.82],
    [0.3, 0.68],
    [0.46, 0.5],
    [0.64, 0.36],
    [0.8, 0.27],
    [0.86, 0.31],
    [0.93, 0.14],
    [1, 0],
  ])
    d.addColorStop(p, `rgb(${v * 255},${v * 250},${v * 240})`);
  g.fillStyle = d;
  g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 40; i++) {
    const r = 20 + Math.random() * 200;
    g.strokeStyle = `rgba(150,140,130,${Math.random() * 0.22})`;
    g.lineWidth = 1 + Math.random() * 6;
    g.beginPath();
    g.arc(256 + azar(-6, 6), 256 + azar(-6, 6), r, Math.random() * 6, Math.random() * 6 + 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  foco.map = t;
}
escena.add(foco, foco.target);
const rebote = new THREE.PointLight(0xffd9b0, 0, 9, 1.35);
const luzFlu = new THREE.PointLight(0xc4ebff, 0, 13, 1.7);
const luzRoja = new THREE.PointLight(0xff2a14, 0.1, 1.7, 1.6);
const luzMano = new THREE.PointLight(0xffdcb4, 0, 3.2, 1.1);
const base = new THREE.HemisphereLight(0x6f8a94, 0x2a241c, 0.1);
escena.add(rebote, luzFlu, luzRoja, luzMano, base);
const sonido = new Sonido();
let pasillo;
let ascensor;
let gente = [];
let manoLinterna;
let polvo;
let pilaMedidor;

// ---------- estado ----------
const partida = {
  modo: 'carga',
  planta: 15,
  vidas: 3,
  salvados: 0,
  bateria: 1,
  luz: true,
  fase: '',
  t: 0,
  visitas: [],
  plan: [],
  vistas: [],
  choques: [],
  golpe: 0,
  negro: 1,
  temblor: 0,
};
const jugador = { x: 0.05, z: 1.35, vx: 0, vz: 0, yaw: 0, pit: -0.03, paso: 0, alt: 1.62 };
const haz = { yaw: 0, pit: 0 };
const teclas = {};
const mando = { jx: 0, jy: 0 };
let fluorescente = 0;
let fluorescenteT = 0;
let fluorescenteM = 1;
let tiempo = 0;
let escalaDibujo = TACTIL && !url.has('fijo') ? 0.85 : 1;
let ataque = null;
let proximaGota = 2;
let proximoLatido = 0;
let bloqueo = false;

const pantalla = (n, llam = 0) =>
  ascensor.matPant.userData.pinta((g, w, h) => {
    g.fillStyle = '#0a0502';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff9a2e';
    g.textAlign = 'center';
    g.font = '700 128px "Barlow Condensed",Arial Narrow,sans-serif';
    g.fillText(String(n), w / 2, 112);
    g.font = '600 26px "Barlow Condensed",Arial Narrow,sans-serif';
    g.fillStyle = '#c86a1a';
    g.fillText(llam === 1 ? '1 LLAMADA' : llam ? llam + ' LLAMADAS' : 'SIN LLAMADAS', w / 2, 146);
  });
function vistePlanta(n) {
  const v = n % pasillo.variantes.length;
  pasillo.variantes.forEach((g, i) => (g.visible = i === v));
  partida.choques = pasillo.choques[v];
  uniMundo.uSemilla.value.set((n * 3.17) % 7, 0, (n * 5.31) % 11);
  uniMundo.uAgua.value = [0.115, 0.15, 0.08, 0.13][n % 4];
  const T = [
    [1, 1, 1],
    [0.88, 0.98, 1.02],
    [1.04, 0.97, 0.84],
    [0.86, 1.02, 0.92],
    [1.02, 0.88, 0.84],
  ][n % 5];
  uniMundo.uTinte.value.setRGB(...T);
  pasillo.cartel.userData.pinta((g, w, h) => {
    g.fillStyle = '#143b33';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d5d8c8';
    g.font = '700 118px "Barlow Condensed",Arial Narrow,sans-serif';
    g.textAlign = 'left';
    g.fillText(String(n), 26, 121);
    g.fillRect(160, 26, 4, h - 52);
    g.font = '600 66px "Barlow Condensed",Arial Narrow,sans-serif';
    g.fillText(SECCIONES[n] || 'SALAS', 192, 78, 550);
    g.font = '500 38px "Barlow Condensed",Arial Narrow,sans-serif';
    g.fillStyle = '#8fa79a';
    g.fillText('Salas 1 a 11', 192, 126);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(30,20,8,${Math.random() * 0.3})`;
      g.beginPath();
      g.ellipse(Math.random() * w, Math.random() * h, Math.random() * 70, Math.random() * 26, Math.random() * 3, 0, 7);
      g.fill();
    }
  });
  fluorescenteM = [1, 0.4, 0.7, 1.4][n % 4];
}
function aspecto(anomalia) {
  const cara = Math.random() < 0.5 ? 0 : 1;
  return {
    ropa: alguno(['paciente', 'paciente', 'medico', 'enfermero', 'visita']),
    cara,
    pelo: cara,
    piel: (Math.random() * 5) | 0,
    iris: (Math.random() * 4) | 0,
    tonoPelo: (Math.random() * 4) | 0,
    tono: (Math.random() * 4) | 0,
    alto: cara ? azar(0.92, 0.98) : azar(0.98, 1.06),
    encorvado: Math.random() < 0.3 ? azar(0.4, 1) : 0,
    cojo: Math.random() < 0.3,
    herido: Math.random() < 0.28,
    fase: Math.random() * 6,
    anomalia,
  };
}
function creaPlan(m) {
  // reparte las visitas: las primeras plantas enseñan, las últimas engañan
  const N = m.plantas;
  const plan = Array.from({ length: N }, () => []);
  const cola = barajar([...Array(m.humanos - 1).fill(''), ...Array(m.anomalias).fill('x')]);
  let i = 0;
  plan[0].push('');
  if (cola[0] !== 'x') {
    const k = cola.indexOf('x');
    [cola[0], cola[k]] = [cola[k], cola[0]];
  }
  const huecos = barajar([...Array(N - 3).keys()].map(k => k + 3));
  const dobles = new Set(huecos.slice(0, m.humanos + m.anomalias - N + 1));
  const vacia = huecos[huecos.length - 1];
  for (let p = 1; p < N; p++) {
    if (p === vacia) continue;
    const n = dobles.has(p) ? 2 : 1;
    for (let k = 0; k < n && i < cola.length; k++) plan[p].push(cola[i++]);
  }
  while (i < cola.length) {
    const p = plan.findIndex((v, q) => q > 2 && v.length < 2);
    plan[p < 0 ? N - 1 : p].push(cola[i++]);
  }
  let ult = '';
  return plan.map((v, p) =>
    v.map(q => {
      if (!q) return '';
      const s = p / N;
      const g = s < 0.3 ? FACIL : s < 0.6 ? [...FACIL, ...MEDIO] : [...MEDIO, ...DIFICIL, 'brillo'];
      let a;
      do a = alguno(g);
      while (a === ult);
      ult = a;
      return a;
    }),
  );
}

// ---------- partida ----------
function empezar(modo) {
  sonido.arranca();
  partida.explora = modo === 'explorar';
  partida.m = MODOS[modo] || MODOS.normal;
  partida.nombre = modo;
  Object.assign(partida, {
    planta: partida.explora ? 12 : partida.m.plantas,
    vidas: partida.m.vidas,
    salvados: 0,
    perdidos: 0,
    frenadas: 0,
    vistas: [],
    bateria: 1,
    luz: true,
    golpe: 0,
    modo: 'juego',
    i: 0,
  });
  partida.plan = partida.explora ? [] : creaPlan(partida.m);
  ataque = null;
  Object.assign(jugador, { x: 0.05, z: 1.35, yaw: 0, pit: -0.03, vx: 0, vz: 0 });
  gente.forEach(p => (p.raiz.visible = false));
  partida.visitas = [];
  $('menu').hidden = $('fin').hidden = $('pausa').hidden = true;
  $('hud').hidden = false;
  document.body.classList.toggle('explora', partida.explora);
  fijaRaton();
  hud();
  llegar();
  if (partida.explora) {
    aviso('Pasea sin peligro. Aquí no viene nadie.', 5);
  } else if (!guarda.lee('visto', false)) {
    aviso(
      TACTIL
        ? 'Alumbra a quien se acerque. Si es una persona, déjala entrar. Si no lo es, pulsa Cerrar. Con Acercar le ves la cara.'
        : 'Alumbra a quien se acerque. Si es una persona, déjala entrar. Si no lo es, pulsa el botón rojo o la E. Con la Q le ves la cara de cerca.',
      9,
    );
    guarda.pon('visto', true);
  }
}
function llegar() {
  partida.fase = 'abre';
  partida.t = 0;
  vistePlanta(partida.planta);
  const v = partida.explora ? [] : [...(partida.plan[partida.i] || [])].sort((a, b) => !!a - !!b);
  /* si coinciden, la persona llega antes */ partida.visitas = v.map((a, i) => {
    const p = gente[i];
    const c = aspecto(a);
    p.configura(c);
    p.raiz.visible = false;
    return {
      p,
      a,
      c,
      x: azar(-0.5, 0.5),
      z: azar(-24, -17) - i * 5,
      est: 'lejos',
      t: azar(0.5, 2.5) + i * azar(5, 9),
      v: a === 'gatea' ? 1.75 : a === 'flota' ? 0.95 : c.cojo ? 0.85 : azar(1.05, 1.4),
      pt: 0,
    };
  });
  pantalla(partida.planta, v.length);
  ascensor.testigos.forEach((m, i) => (m.emissiveIntensity = i < partida.salvados % 11 ? 1.4 : 0));
  sonido.viaje(false);
  sonido.timbre();
  setTimeout(() => sonido.puerta(), 500);
  const hay = !partida.explora && (partida.bateria < 0.45 || Math.random() < 0.35);
  pilaMedidor.visible = hay;
  if (hay) {
    pilaMedidor.position.set(azar(-1, 1), 0.03, azar(-7.5, -2.4));
    for (const [x, z, w, l] of partida.choques) {
      if (Math.abs(pilaMedidor.position.x - x) < w + 0.1 && Math.abs(pilaMedidor.position.z - z) < l + 0.1)
        pilaMedidor.position.x = -Math.sign(x) * 0.5;
    }
  }
  hud();
}
function cerrar() {
  if (partida.modo !== 'juego' || partida.fase !== 'abierto' || ataque) return;
  if (jugador.z < 0.3) {
    aviso('Vuelve al ascensor para cerrar.', 2);
    return;
  }
  partida.fase = 'cierra';
  partida.t = 0;
  sonido.boton();
  sonido.puerta();
  ascensor.boton.position.z = 0.012;
  setTimeout(() => (ascensor.boton.position.z = 0.025), 220);
}
function cerrada() {
  partida.fase = 'viaje';
  partida.t = 0;
  sonido.viaje(true);
  let txt = '';
  const dentro = partida.visitas.filter(v => v.a && v.z > 0.1);
  if (dentro.length) {
    ataca(dentro[0]);
    return;
  }
  for (const v of partida.visitas) {
    if (v.est === 'dentro' || v.salvo) continue;
    if (v.a) {
      partida.frenadas++;
      if (v.visto) {
        txt = 'Bien cerrado. ' + ANOMALIAS[v.a];
        if (!partida.vistas.includes(v.a)) partida.vistas.push(v.a);
      }
    } else {
      partida.perdidos++;
      txt = v.visto ? 'Era una persona. La has dejado atrás.' : txt || 'Has cerrado antes de que llegara alguien.';
      if (v.visto) sonido.mal();
    }
    v.p.raiz.visible = v.z > 0.1;
  }
  if (txt) aviso(txt, 4.2);
}
function ataca(v) {
  if (ataque) return;
  ataque = { v, t: 0 };
  sonido.grito();
  partida.golpe = ajustes.suave ? 0.25 : 1;
  partida.temblor = ajustes.suave ? 0.2 : 1;
  navigator.vibrate?.(ajustes.suave ? 60 : [80, 40, 260]);
  if (!partida.vistas.includes(v.a)) partida.vistas.push(v.a);
  v.p.raiz.visible = true;
}
function trasAtaque() {
  const v = ataque.v;
  ataque = null;
  partida.vidas--;
  v.p.raiz.visible = false;
  partida.visitas.forEach(q => {
    q.p.raiz.visible = false;
    if (!q.a && !q.salvo) partida.perdidos++;
  });
  partida.visitas = [];
  Object.assign(jugador, { x: 0.05, z: 1.35, yaw: 0, pit: 0 });
  ascensor.abre(0);
  partida.negro = 1;
  hud();
  if (partida.vidas <= 0) {
    terminar(false, 'No has salido del hospital', ANOMALIAS[v.a]);
    return;
  }
  partida.fase = 'viaje';
  partida.t = 0;
  sonido.viaje(true);
  aviso(ANOMALIAS[v.a] + (partida.vidas === 1 ? ' Te queda una vida.' : ` Te quedan ${partida.vidas} vidas.`), 5);
}
function siguiente() {
  partida.i++;
  partida.planta--;
  if (partida.explora) {
    if (partida.planta < 1) partida.planta = 15;
    llegar();
    return;
  }
  if (partida.i >= partida.m.plantas) {
    const ok = partida.salvados >= partida.m.meta;
    terminar(
      ok,
      ok ? 'Habéis llegado a la planta cero' : 'La puerta de abajo no se abre',
      ok
        ? 'Las puertas se abren y entra la luz de la calle.'
        : `Hacían falta ${partida.m.meta} personas y has traído ${partida.salvados}.`,
    );
    return;
  }
  llegar();
}
function terminar(ok, tit, sub) {
  partida.modo = 'fin';
  sonido.viaje(false);
  if (ok) sonido.salvado();

  document.exitPointerLock?.();
  $('hud').hidden = true;
  $('fin').hidden = false;
  $('finTit').textContent = tit;
  $('finSub').textContent = sub;
  $('finDatos').replaceChildren(
    ...[
      ['Personas a salvo', partida.salvados],
      ['Personas que dejaste atrás', partida.perdidos],
      ['Anomalías que no entraron', partida.frenadas],
    ].map(([a, b]) => {
      const d = document.createElement('div');
      const n = document.createElement('b');
      const s = document.createElement('span');
      n.textContent = b;
      s.textContent = a;
      d.append(n, s);
      return d;
    }),
  );
  const r = guarda.lee('record', {});
  if (partida.salvados > (r[partida.nombre] || 0)) {
    r[partida.nombre] = partida.salvados;
    guarda.pon('record', r);
  }
  $('otra').focus();
}
function salva(v) {
  v.salvo = true;
  partida.salvados++;
  sonido.salvado();
  hud();
}

let avisoQueda = 0;
function aviso(t, s = 3) {
  $('aviso').textContent = t;
  $('aviso').classList.add('ve');
  avisoQueda = s;
}
let subtituloQueda = 0;
function habla(t, s = 3.4) {
  $('sub').textContent = t;
  $('sub').classList.add('ve');
  subtituloQueda = s;
}
function hud() {
  $('vidas').replaceChildren(
    ...Array.from({ length: partida.m?.vidas || 3 }, (_, i) => {
      const s = document.createElement('i');
      s.className = i < partida.vidas ? 'v' : '';
      return s;
    }),
  );
  $('vidas').setAttribute('aria-label', partida.vidas + ' vidas');
  $('planta').textContent = partida.planta;
  $('salv').textContent = partida.salvados + ' / ' + (partida.m?.meta || 8);
}

function visitas(dt) {
  const L = foco.position;
  const D = new THREE.Vector3().subVectors(foco.target.position, L).normalize();
  const q = new THREE.Vector3();
  for (const v of partida.visitas) {
    if (ataque?.v === v || (partida.fase === 'viaje' && !v.salvo)) continue;
    const p = v.p;
    const r = p.raiz;
    let vel = 0;
    let mira = 0;
    v.t -= dt;
    q.set(v.x, 1.4, v.z).sub(L);
    const d = q.length();
    const luz = partida.luz && partida.bateria > 0.02 ? limita((q.dot(D) / d - 0.9) * 14) * limita(1.35 - d / 16) : 0;
    if (luz > 0.25) v.visto = true;
    if (v.est === 'lejos') {
      if (v.t < 0 && partida.fase === 'abierto') {
        v.est = 'anda';
        r.visible = true;
      }
    } else if (v.est === 'anda') {
      vel = v.v;
      const meta = v.a === 'gatea' ? 0.2 : -0.72;
      for (const [cx, cz, w, l] of partida.choques)
        if (v.z < cz + l + 0.3 && v.z > cz - l - 2 && Math.abs(v.x - cx) < w + 0.35) v.x += -Math.sign(cx || 1) * dt * 0.7;
      if (v.z > -4) v.x = lerp(v.x, -0.2, dt * 0.8);
      if (v.z >= meta) {
        v.est = v.a === 'gatea' ? 'entra' : 'espera';
        v.t = partida.m.espera;
        if (v.a !== 'gatea') habla(v.a ? alguno(FRASES_RARAS) : alguno(FRASES));
      }
    } else if (v.est === 'espera') {
      mira = limita(Math.atan2(jugador.x - v.x, jugador.z - v.z), -0.7, 0.7) * (v.a === 'alreves' ? 0 : 1);
      if (v.t < 0 && partida.fase === 'abierto') v.est = 'entra';
    } else if (v.est === 'entra') {
      vel = v.v * 0.8;
      const mx = (v.lado ??= jugador.x > 0 ? -0.72 : 0.66);
      if (v.z > 0.1) v.x = lerp(v.x, mx, dt * 2.2);
      if (v.z > 0.35 && !v.a && !v.salvo) salva(v);
      if (v.z > 0.55 && v.a) {
        ataca(v);
        continue;
      }
      if (v.z > 1.9) v.est = 'dentro';
    } else if (v.est === 'dentro') {
      r.rotation.y = lerp(r.rotation.y, Math.PI, dt * 2.5);
    }
    if (partida.fase === 'cierra' && v.z < 0.12 && v.z > -0.55) {
      v.z = Math.max(-0.6, v.z - dt * 1.8);
      vel = 0;
    }
    v.z += vel * dt;
    const dy = Math.hypot(jugador.x - v.x, jugador.z - v.z);
    if (v.a && dy < 0.75 && r.visible && v.est !== 'lejos') {
      ataca(v);
      continue;
    }
    if (!v.a && dy < 0.5) v.x += Math.sign(v.x - jugador.x || 1) * dt * 0.9;
    if (v.a === 'espasmo') {
      v.tp = (v.tp ?? 1.5) - dt;
      if (v.tp < 0) {
        v.tic = 0.28;
        v.tp = azar(1.2, 2.8);
      }
      v.tic = Math.max(0, (v.tic || 0) - dt);
    }
    r.position.set(v.x, 0, v.z);
    if (v.est !== 'dentro') r.rotation.y = v.est === 'entra' && v.z > 0.1 ? 0.5 * Math.sign(v.lado) : 0;
    p.anima(dt, vel, v.a === 'gatea' ? 'gatea' : 'anda', {
      mira,
      tic: v.tic ? 1 : 0,
      saluda: !v.a && !v.c.herido && v.est === 'anda' && v.z > -11 && v.z < -7 ? Math.min((v.z + 11) * 1.5, (-7 - v.z) * 1.5) : 0,
    });
    if (v.a === 'brillo') p.brillo(luz * 5);
    if (vel > 0 && v.a !== 'flota') {
      v.pt += vel * dt;
      if (v.pt > (v.a === 'gatea' ? 0.42 : 0.72)) {
        v.pt = 0;
        sonido.paso(limita(0.3 - (jugador.z - v.z) * 0.012, 0.02, 0.3), v.x * 0.4, true);
      }
    }
  }
}
function atacando(dt) {
  const { v } = ataque;
  const p = v.p;
  ataque.t += dt;
  const d = 0.58 + Math.max(0, 0.35 - ataque.t) * 2.2;
  const y = (haz.yaw = jugador.yaw);
  const a = p.alto;
  jugador.pit = lerp(jugador.pit, 0, dt * 12);
  p.raiz.scale.setScalar(a);
  p.anima(dt, 0, 'ataca');
  if (v.a === 'gatea') p.h[0].rotation.x += 0.1;
  p.raiz.position.set(
    jugador.x - Math.sin(y) * (d + 0.1),
    jugador.alt - 1.63 * a - (v.a === 'cuello' ? 0.13 : -0.03),
    jugador.z - Math.cos(y) * (d + 0.1),
  );
  p.raiz.rotation.y = y + (v.a === 'alreves' ? Math.PI : 0);
  if (v.a === 'alreves') {
    p.h[3].rotation.y = 1.2;
    p.h[4].rotation.y = 1.94;
  }
  if (v.a === 'brillo') p.brillo(3);
  if (ataque.t > (ajustes.suave ? 1 : 1.55)) trasAtaque();
}

// acercar la vista: busca la cara de la visita más próxima y la sigue hasta que mueves tú la mirada
const lupa = { on: false, k: 0, sigue: true };
const vCara = new THREE.Vector3();
function acerca(si) {
  if (si && (partida.modo !== 'juego' || ataque || partida.fase === 'viaje')) return;
  if (si !== lupa.on) {
    sonido.soplo(2200, 0.05, 0.05, { eco: 0.1 });
    lupa.sigue = true;
  }
  lupa.on = si;
  $('lupa').setAttribute('aria-pressed', si);
}
function enfoca(dt) {
  if (lupa.on && (partida.modo !== 'juego' || ataque || partida.fase === 'viaje')) acerca(false);
  lupa.k += ((lupa.on ? 1 : 0) - lupa.k) * (1 - Math.exp(-dt * 9));
  if (ataque || partida.modo !== 'juego') lupa.k = 0;
  const f = lerp(partida.fov, innerWidth < innerHeight ? 27 : 22, lupa.k);
  if (Math.abs(f - cam.fov) > 0.01) {
    cam.fov = f;
    cam.updateProjectionMatrix();
  }
  if (!lupa.on || !lupa.sigue) return;
  let mejor = null;
  let md = 12;
  for (const v of partida.visitas) {
    if (v.p.raiz.visible && !v.salvo && jugador.z - v.z > 0.4 && jugador.z - v.z < md) {
      md = jugador.z - v.z;
      mejor = v;
    }
  }
  if (!mejor) return;
  mejor.p.h[4].getWorldPosition(vCara);
  vCara.y += 0.07 * mejor.p.alto;
  const dx = vCara.x - jugador.x;
  const dy = vCara.y - jugador.alt;
  const dz = vCara.z - jugador.z;
  const q = 1 - Math.exp(-dt * 7);
  jugador.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - jugador.yaw), Math.cos(Math.atan2(-dx, -dz) - jugador.yaw)) * q;
  jugador.pit += (Math.atan2(dy, Math.hypot(dx, dz)) - jugador.pit) * q;
}
function mueve(dt) {
  const ox = jugador.x;
  const oz = jugador.z;
  if (!ataque) {
    let f = (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0) - mando.jy;
    let l = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0) + mando.jx;
    const m = Math.hypot(f, l);
    if (m > 1) {
      f /= m;
      l /= m;
    }
    jugador.yaw += ((teclas.ArrowLeft ? 1 : 0) - (teclas.ArrowRight ? 1 : 0)) * dt * 1.9 * ajustes.sens;
    jugador.pit = limita(
      jugador.pit + ((teclas.ArrowUp ? 1 : 0) - (teclas.ArrowDown ? 1 : 0)) * dt * 1.3 * ajustes.sens,
      -1.25,
      1.25,
    );
    const v = teclas.ShiftLeft || teclas.ShiftRight ? 2.9 : 1.75;
    const s = Math.sin(jugador.yaw);
    const c = Math.cos(jugador.yaw);
    const k = 1 - Math.exp(-dt * 9);
    jugador.vx += ((-s * f + c * l) * v - jugador.vx) * k;
    jugador.vz += ((-c * f - s * l) * v - jugador.vz) * k;
    jugador.x += jugador.vx * dt;
    jugador.z += jugador.vz * dt;
  }
  const pasa = ascensor.abierto > 0.75 && jugador.x > HUECO.x0 + 0.2 && jugador.x < HUECO.x1 - 0.2;
  const X = ANCHO / 2 - 0.32;
  if (oz >= 0.42) {
    if (jugador.z < 0.42 && !pasa) jugador.z = 0.42;
  } else if (oz <= -0.32) {
    if (jugador.z > -0.32 && !pasa) jugador.z = -0.32;
  } else {
    jugador.x = limita(jugador.x, HUECO.x0 + 0.2, HUECO.x1 - 0.2);
  }
  if (jugador.z > 0.42) {
    jugador.x = limita(jugador.x, -0.92, 0.92);
    jugador.z = Math.min(jugador.z, 2.35);
  } else if (jugador.z < -0.32) {
    jugador.x = limita(jugador.x, -X, X);
    jugador.z = Math.max(jugador.z, -LARGO + 0.7);
    for (const [cx, cz, w, l] of partida.choques || []) {
      const dx = jugador.x - cx;
      const dz = jugador.z - cz;
      const a = w + 0.24 - Math.abs(dx);
      const b = l + 0.24 - Math.abs(dz);
      if (a > 0 && b > 0) {
        if (a < b) jugador.x += a * Math.sign(dx || 1);
        else jugador.z += b * Math.sign(dz || 1);
      }
    }
    jugador.x = limita(jugador.x, -X, X);
  }
  const and = Math.hypot(jugador.x - ox, jugador.z - oz);
  jugador.paso += and;
  if (jugador.paso > 0.78) {
    jugador.paso = 0;
    sonido.paso(0.17, 0, jugador.z < 0 && Math.random() < 0.6);
  }
  if (pilaMedidor.visible && Math.hypot(jugador.x - pilaMedidor.position.x, jugador.z - pilaMedidor.position.z) < 0.6) {
    pilaMedidor.visible = false;
    partida.bateria = Math.min(1, partida.bateria + 0.5);
    sonido.pila();
    aviso('Pila recogida. Más batería para la linterna.', 2.5);
  }
}
function luces(dt, t) {
  // el fluorescente del fondo falla a tirones, como un cebador gastado
  fluorescenteT -= dt;
  if (fluorescenteT < 0) {
    const enc = fluorescente > 0.3;
    if (enc) {
      fluorescente = Math.random() < 0.5 ? 0 : 0.15;
      fluorescenteT = azar(0.03, 0.14);
    } else {
      fluorescente = azar(0.7, 1.1);
      fluorescenteT = Math.random() < 0.4 ? azar(0.6, 2.6) * fluorescenteM : azar(0.03, 0.12);
      if (Math.random() < 0.5) sonido.tic();
    }
  }
  const f = fluorescente * (0.93 + 0.07 * Math.sin(t * 310));
  pasillo.matTubo.emissiveIntensity = 0.15 + f * 17;
  luzFlu.position.copy(pasillo.FLU);
  luzFlu.position.y -= 0.12;
  luzFlu.intensity = f * 9;
  tuberia.luz.uFlu.value.copy(pasillo.FLU);
  tuberia.luz.uFluInt.value = f * 1.3 * ascensor.abierto;
  const dF = Math.hypot(jugador.x, jugador.z + 21.4);
  sonido.fluor(
    partida.modo === 'juego' ? ((f * 0.055) / (1 + dF * 0.16)) * (0.15 + 0.85 * ascensor.abierto) : 0,
    limita(-Math.sin(jugador.yaw) * -0.5, -1, 1),
  );
  if (partida.modo === 'juego' && partida.luz && !partida.explora) partida.bateria = Math.max(0, partida.bateria - dt / 500);
  let k = partida.luz ? limita(partida.bateria * 7) : 0;
  if (partida.luz && partida.bateria < 0.15 && Math.random() < 0.06) k *= 0.3;
  if (partida.fase === 'viaje' && partida.t > 1.1 && partida.t < 1.45) k *= Math.random() < 0.5 ? 0.1 : 0.6;
  if (ataque) k = Math.random() < 0.16 ? 0.1 : 1;
  partida.k = lerp(partida.k ?? 1, k, 1 - Math.exp(-dt * 40));
  const s = 1 - Math.exp(-dt * 13);
  haz.yaw += (jugador.yaw - haz.yaw) * s;
  haz.pit += (jugador.pit - haz.pit) * s;
  const b = Math.sin((jugador.paso / 0.78) * Math.PI) * 0.012;
  const e = new THREE.Euler(haz.pit - 0.02 + Math.sin(t * 0.9) * 0.004 + b * 0.5, haz.yaw + Math.sin(t * 0.7) * 0.005, 0, 'YXZ');
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(e);
  const pos = new THREE.Vector3(0.13, -0.09, -0.44)
    .applyEuler(new THREE.Euler(jugador.pit, jugador.yaw, 0, 'YXZ'))
    .add(cam.position);
  if (jugador.z > 0.4) {
    pos.x = limita(pos.x, -1.1, 1.1);
    if (ascensor.abierto < 0.5) pos.z = Math.max(pos.z, 0.3);
  }
  foco.position.copy(pos);
  dir.multiplyScalar(4.5).add(cam.position).sub(pos).normalize();
  foco.target.position.copy(pos).add(dir);
  foco.target.updateMatrixWorld();
  foco.updateMatrixWorld();
  const l = tuberia.luz;
  l.uPos.value.copy(pos);
  l.uDir.value.copy(dir);
  l.uCos.value.set(...CONO);
  // primer rebote de la luz: donde da el haz, la superficie ilumina un poco alrededor
  let cara = 1;
  let tm = 40;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const pr = (d, n, set) => {
    if (d > 0.05 && d < tm) {
      tm = d;
      [nx, ny, nz] = set;
    }
  };
  const dentro = pos.z > 0.1;
  const Xl = dentro ? 1.2 : ANCHO / 2;
  pr((Xl - pos.x) / dir.x, 0, [-1, 0, 0]);
  pr((-Xl - pos.x) / dir.x, 0, [1, 0, 0]);
  pr(-pos.y / dir.y, 0, [0, 1, 0]);
  pr((ALTO - pos.y) / dir.y, 0, [0, -1, 0]);
  if (dentro && (ascensor.abierto < 0.5 || dir.z > 0))
    pr(((dir.z < 0 ? 0.1 : 2.7) - pos.z) / dir.z, 0, [0, 0, Math.sign(-dir.z)]);
  for (const v of partida.visitas) {
    if (v.p.raiz.visible) {
      const dz = pos.z - v.z;
      if (dz > 0 && Math.abs(pos.x + dir.x * dz - v.x) < 0.45) {
        pr(dz, 0, [0, 0, 1]);
        cara = Math.min(cara, limita((dz + 1) / 6, 0.52, 1));
      }
    }
  }
  // la vista se acostumbra: de cerca el haz no quema la imagen
  partida.ojo = lerp(partida.ojo ?? 1, limita(Math.pow(tm / 5.5, 1.25), 0.045, 1.15) * cara, 1 - Math.exp(-dt * 7));
  foco.intensity = 150 * partida.k * partida.ojo;
  l.uInt.value = 7 * partida.k * lerp(0.35, 1, limita(partida.ojo));
  tm = Math.max(tm, 1.3);
  manoLinterna.visible = !ataque;
  rebote.position.set(pos.x + dir.x * tm + nx * 0.45, pos.y + dir.y * tm + ny * 0.45, pos.z + dir.z * tm + nz * 0.45);
  luzMano.position.set(0.02, 0.1, -0.34).applyEuler(cam.rotation).add(cam.position);
  luzMano.intensity = 0.02 + 0.09 * partida.k;
  rebote.intensity = partida.k * 3.4 * lerp(0.25, 1, limita(partida.ojo));
  luzRoja.position.set(ascensor.panelX, 1.24, 0.46);
  polvo.material.uniforms.uPos.value.copy(pos);
  polvo.material.uniforms.uDir.value.copy(dir);
  polvo.material.uniforms.uInt.value = partida.k;
  polvo.material.uniforms.uT.value = t;
}
function paso(dt) {
  tiempo += dt;
  const t = tiempo;
  uniMundo.uT.value = t;
  partida.t += dt;
  if (partida.modo === 'menu') {
    // la portada pasea sola por el pasillo
    ascensor.abre(1);
    const s = Math.sin(t * 0.11);
    jugador.x = 0.15 + s * 0.12;
    jugador.z = -1.1 - (1 + Math.sin(t * 0.07)) * 0.9;
    jugador.yaw = 0.05 + Math.sin(t * 0.23) * 0.1;
    jugador.pit = -0.13 + Math.sin(t * 0.31) * 0.05;
    partida.negro = Math.max(0, partida.negro - dt);
  }
  if (partida.modo === 'juego') {
    if (ataque) atacando(dt);
    mueve(dt);
    enfoca(dt);
    visitas(dt);
    if (partida.fase === 'abre') {
      const a = limita((partida.t - 0.5) / 1.3);
      ascensor.abre(a * a * (3 - 2 * a));
      if (a >= 1) partida.fase = 'abierto';
    } else if (partida.fase === 'cierra') {
      const a = limita(partida.t / 1.1);
      ascensor.abre(1 - a * a * (3 - 2 * a));
      if (a >= 1 && !ataque) cerrada();
    } else if (partida.fase === 'viaje' && !ataque) {
      partida.temblor = Math.max(partida.temblor, 0.055);
      if (partida.t > 1.25) partida.visitas.forEach(v => (v.p.raiz.visible = false));
      if (partida.t > 3.6) siguiente();
    }
    partida.negro = Math.max(0, partida.negro - dt * 1.4);
    proximaGota -= dt;
    if (proximaGota < 0) {
      sonido.gota();
      proximaGota = azar(1.2, 6);
    }
    let cerca = 99;
    for (const v of partida.visitas) if (v.p.raiz.visible && !v.salvo) cerca = Math.min(cerca, jugador.z - v.z);
    proximoLatido -= dt;
    if (cerca < 9 && proximoLatido < 0) {
      sonido.latido();
      proximoLatido = 0.5 + cerca * 0.075;
    }
    $('cierra').classList.toggle('on', partida.fase === 'abierto' && jugador.z > 0.2);
    const bt = Math.ceil(partida.bateria * 100);
    $('bat').style.setProperty('--b', bt + '%');
    $('bat').classList.toggle('baja', bt < 20);
    $('bat').setAttribute('aria-label', 'Batería ' + bt + ' %');
  }
  if ((avisoQueda -= dt) < 0) $('aviso').classList.remove('ve');
  if ((subtituloQueda -= dt) < 0) $('sub').classList.remove('ve');
  if (!ataque) partida.golpe = Math.max(0, partida.golpe - dt * 1.6);
  partida.temblor = Math.max(0, partida.temblor - dt * (ataque ? 0.3 : 1.6));
  const m = partida.temblor * partida.temblor * 0.05 + partida.temblor * 0.006;
  const cab = Math.sin((jugador.paso / 0.78) * Math.PI) * 0.028 * (1 - lupa.k * 0.8);
  cam.position.set(jugador.x + azar(-m, m), jugador.alt + cab + Math.sin(t * 1.3) * 0.004 + azar(-m, m), jugador.z + azar(-m, m));
  cam.rotation.set(jugador.pit + azar(-m, m), jugador.yaw + azar(-m, m), azar(-m, m) * 1.5);
  cam.updateMatrixWorld();
  manoLinterna.position.set(0.155 + lupa.k * 0.1, -0.135 + cab * 0.25 - lupa.k * 0.2, -0.33);
  manoLinterna.rotation.set(haz.pit - jugador.pit + 0.02, haz.yaw - jugador.yaw + 0.03, 0.06);
  pilaMedidor.rotation.y = t;
  pilaMedidor.children[1].material.emissiveIntensity = 1.2 + Math.sin(t * 5);
  luces(dt, t);
}
function dibuja() {
  const oc = [...pasillo.suelos, ascensor.suelo, manoLinterna];
  espejo.dibuja(renderer, escena, cam, oc);
  const f = tuberia.fin;
  f.uGolpe.value = partida.golpe;
  f.uNegro.value = partida.modo === 'carga' ? 0 : partida.negro;
  f.uExp.value = 0.92 * ajustes.brillo;
  tuberia.dibuja(escena, cam, foco, tiempo);
}
function medidas() {
  const w = innerWidth;
  const h = innerHeight;
  const d = Math.min(devicePixelRatio || 1, calidad.dpr) * escalaDibujo;
  renderer.setSize(Math.max(2, (w * d) | 0), Math.max(2, (h * d) | 0), false);
  tuberia.tam(Math.max(2, (w * d) | 0), Math.max(2, (h * d) | 0));
  cam.aspect = w / h;
  partida.fov = w < h ? 74 : 62;
  cam.fov = partida.fov;
  cam.updateProjectionMatrix();
}
let antes = 0;
let mediaT = 0;
let mediaN = 0;
let enfriando = 0;
function bucle(ahora) {
  requestAnimationFrame(bucle);
  const real = (ahora - antes) / 1000;
  antes = ahora;
  if (document.hidden || partida.modo === 'pausa') return;
  paso(Math.min(real, 0.05));
  dibuja();
  // si va lento baja la resolución, y la recupera cuando puede
  mediaT += real;
  mediaN++;
  if (mediaT > 1.6) {
    const ms = mediaT / mediaN;
    mediaT = mediaN = 0;
    if (enfriando-- <= 0 && !url.has('fijo')) {
      const n = ms > 0.0255 ? escalaDibujo * 0.85 : ms < 0.0135 ? escalaDibujo * 1.1 : escalaDibujo;
      const c = limita(n, 0.42, 1);
      if (Math.abs(c - escalaDibujo) > 0.02) {
        escalaDibujo = c;
        medidas();
        enfriando = ms > 0.0255 ? 0 : 4;
      }
    }
  }
}

// ---------- controles ----------
function fijaRaton() {
  if (TACTIL || !lienzo.requestPointerLock) return;
  try {
    lienzo.requestPointerLock()?.catch?.(() => {});
  } catch {
    /* sin captura se mira arrastrando */
  }
}
const gira = (dx, dy, k) => {
  if (partida.modo !== 'juego' || ataque) return;
  k *= ajustes.sens * lerp(1, 0.38, lupa.k);
  if (Math.abs(dx) + Math.abs(dy) > 1) lupa.sigue = false;
  jugador.yaw -= dx * k;
  jugador.pit = limita(jugador.pit - dy * k, -1.25, 1.25);
};
const alternaLinterna = () => {
  if (partida.modo !== 'juego') return;
  partida.luz = !partida.luz;
  sonido.clic();
  $('lint').setAttribute('aria-pressed', partida.luz);
};
function pausa(si) {
  if (si && partida.modo === 'juego') {
    partida.modo = 'pausa';
    $('pausa').hidden = false;
    for (const k in teclas) teclas[k] = 0;
    mando.jx = mando.jy = 0;
    document.exitPointerLock?.();
    sonido.c?.suspend?.();
    $('sigue').focus();
  } else if (!si && partida.modo === 'pausa') {
    partida.modo = 'juego';
    $('pausa').hidden = true;
    sonido.c?.resume?.();
    fijaRaton();
  }
}
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (partida.modo === 'juego') pausa(true);
    else if (partida.modo === 'pausa') pausa(false);
    return;
  }
  if (partida.modo !== 'juego') return;
  if (/^Arrow|Space/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  teclas[e.code] = 1;
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    cerrar();
  }
  if (e.code === 'KeyF') alternaLinterna();
  if (e.code === 'KeyQ') acerca(!lupa.on);
  if (/^Arrow/.test(e.code)) lupa.sigue = false;
});
addEventListener('keyup', e => {
  teclas[e.code] = 0;
});
document.addEventListener('pointerlockchange', () => {
  const l = document.pointerLockElement === lienzo;
  if (bloqueo && !l && partida.modo === 'juego') pausa(true);
  bloqueo = l;
});
document.addEventListener('mousemove', e => {
  if (bloqueo) gira(e.movementX, e.movementY, 0.0021);
});
addEventListener('blur', () => {
  for (const k in teclas) teclas[k] = 0;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausa(true);
});
const rayo = new THREE.Raycaster();
function apunta(x, y) {
  rayo.setFromCamera(new THREE.Vector2(x, y), cam);
  rayo.far = 2.2;
  return rayo.ray.distanceToPoint(ascensor.boton.getWorldPosition(new THREE.Vector3())) < 0.16 && jugador.z > 0.2;
}
const toques = {};
lienzo.addEventListener('pointerdown', e => {
  if (partida.modo !== 'juego') return;
  if (e.button === 2) {
    acerca(true);
    return;
  }
  if (bloqueo) {
    if (apunta(0, 0)) cerrar();
    return;
  }
  try {
    lienzo.setPointerCapture(e.pointerId);
  } catch {
    /* sin captura */
  }
  const izq = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.35;
  toques[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, izq, m: 0, t: performance.now() };
  if (izq) {
    const j = $('joy');
    j.style.left = e.clientX + 'px';
    j.style.top = e.clientY + 'px';
    j.classList.add('on');
  }
});
lienzo.addEventListener('pointermove', e => {
  const p = toques[e.pointerId];
  if (!p) return;
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.m += Math.abs(dx) + Math.abs(dy);
  p.x = e.clientX;
  p.y = e.clientY;
  if (p.izq) {
    let x = (p.x - p.x0) / 52;
    let y = (p.y - p.y0) / 52;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    mando.jx = x;
    mando.jy = y;
    $('joyP').style.transform = `translate(${x * 34}px,${y * 34}px)`;
  } else {
    gira(dx, dy, 0.0046);
  }
});
const suelta = e => {
  const p = toques[e.pointerId];
  if (!p) return;
  delete toques[e.pointerId];
  if (p.izq) {
    mando.jx = mando.jy = 0;
    $('joy').classList.remove('on');
    $('joyP').style.transform = '';
  } else if (p.m < 9 && performance.now() - p.t < 350) {
    if (apunta((p.x / innerWidth) * 2 - 1, 1 - (p.y / innerHeight) * 2)) cerrar();
    else if (e.pointerType === 'mouse') fijaRaton();
  }
};
lienzo.addEventListener('pointerup', suelta);
lienzo.addEventListener('pointercancel', suelta);
lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', e => {
  if (e.button === 2) acerca(false);
});
// responden al apoyar el dedo, también con el otro pulgar andando o mirando; el clic queda para el teclado
for (const [id, f] of [
  ['lupa', () => acerca(!lupa.on)],
  ['cierra', cerrar],
  ['lint', alternaLinterna],
]) {
  $(id).addEventListener('pointerdown', e => {
    if (e.button === 0) f();
  });
  $(id).addEventListener('click', e => {
    if (e.detail === 0) f();
  });
}
$('bPausa').onclick = () => pausa(true);
$('sigue').onclick = () => pausa(false);
const menu = () => {
  partida.modo = 'menu';
  ataque = null;
  partida.golpe = 0;
  partida.luz = true;
  partida.bateria = 1;
  gente.forEach(p => (p.raiz.visible = false));
  partida.visitas = [];
  partida.fase = '';
  sonido.c?.resume?.();
  sonido.viaje(false);
  pilaMedidor.visible = false;
  $('menu').hidden = false;
  $('fin').hidden = $('pausa').hidden = $('hud').hidden = true;
  vistePlanta(12);
  record();
};
$('salir').onclick = $('finMenu').onclick = menu;
$('otra').onclick = () => empezar(partida.nombre);
document.querySelectorAll('[data-modo]').forEach(b => (b.onclick = () => empezar(b.dataset.modo)));
const record = () => {
  const r = guarda.lee('record', {});
  $('record').textContent =
    r.normal || r.pesadilla
      ? 'Tu mejor turno: ' +
        [r.normal && r.normal + ' personas a salvo', r.pesadilla && r.pesadilla + ' en Pesadilla'].filter(Boolean).join(', ')
      : '';
};
document.querySelectorAll('[data-abre]').forEach(
  b =>
    (b.onclick = () => {
      const d = $(b.dataset.abre);
      d.showModal();
      d.scrollTop = 0;
    }),
);
document.querySelectorAll('dialog').forEach(d =>
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-cierra]')) d.close();
  }),
);
for (const [id, k] of [
  ['ajBrillo', 'brillo'],
  ['ajSens', 'sens'],
  ['ajVol', 'volumen'],
]) {
  $(id).value = ajustes[k];
  $(id).oninput = e => {
    ajustes[k] = +e.target.value;
    if (k === 'volumen') sonido.volumen(ajustes[k]);
    guarda.pon('ajustes', ajustes);
  };
}
$('ajSuave').checked = ajustes.suave;
const suave = () => (sonido.susto = ajustes.suave ? 0.3 : 1);
$('ajSuave').onchange = e => {
  ajustes.suave = e.target.checked;
  suave();
  guarda.pon('ajustes', ajustes);
};
suave();
sonido.vol = ajustes.volumen;
$('ajCal').value = ajustes.calidad;
$('ajCal').onchange = e => {
  ajustes.calidad = e.target.value;
  guarda.pon('ajustes', ajustes);
  $('ajNota').textContent = 'La calidad cambia la próxima vez que abras el juego.';
};
addEventListener('resize', () => {
  if (partida.modo !== 'carga') medidas();
});
lienzo.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  pausa(true);
  $('pausaTxt').textContent =
    'El dispositivo ha cerrado los gráficos. Recarga la página y, si se repite, baja la calidad en Ajustes.';
});

// ---------- carga ----------
async function carga() {
  await Promise.race([document.fonts?.load('700 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1800))]).catch(
    () => {},
  );
  const tx = crearTexturas(renderer, calidad.tex, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const gm = crearGeometrias(calidad.q, Math.min(calidad.q, 1.15));
  let mats;
  const pasos = [
    ...tx.pasos.map(f => ['Envejeciendo las paredes', f]),
    [
      'Encharcando el suelo',
      () => {
        mats = crearMateriales(tx.salida);
        pasillo = crearPasillo(mats);
        ascensor = crearAscensor(mats);
        escena.add(pasillo.raiz, ascensor.raiz);
      },
    ],
    ...gm.pasos.map(f => ['Buscando supervivientes', f]),
    [
      'Probando la linterna',
      () => {
        gente = [new Persona(gm.G), new Persona(gm.G)];
        gente.forEach(p => escena.add(p.raiz));
        manoLinterna = crearManoLinterna(calidad.q);
        cam.add(manoLinterna);
        pilaMedidor = new THREE.Group();
        const pc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.1, 16).rotateZ(Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0x8a6a1c, roughness: 0.35, metalness: 0.6 }),
        );
        const pl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0225, 0.0225, 0.02, 16).rotateZ(Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0, emissive: 0x7dff9a, emissiveIntensity: 1 }),
        );
        pc.castShadow = true;
        pilaMedidor.add(pc, pl);
        pilaMedidor.scale.setScalar(1.5);
        pilaMedidor.visible = false;
        escena.add(pilaMedidor);
        const n = 700;
        const a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) a.set([azar(-1.4, 1.4), azar(0.05, 2.6), Math.random()], i * 3);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(a, 3));
        polvo = new THREE.Points(
          g,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uPos: { value: new THREE.Vector3() },
              uDir: { value: new THREE.Vector3() },
              uInt: { value: 1 },
              uT: { value: 0 },
              uPx: { value: 1 },
            },
            vertexShader:
              'uniform vec3 uPos,uDir; uniform float uT,uInt,uPx; varying float vA; void main(){ vec3 p=position; p.x+=.12*sin(uT*.21+position.y*9.+position.z*40.); p.y=mod(p.y-uT*.013,2.6); p.z=uPos.z+.3-mod(position.z*7.+uT*.02,7.); vec3 l=p-uPos; float d=length(l); vA=uInt*smoothstep(.88,.99,dot(l/d,uDir))*smoothstep(.35,1.1,d)*smoothstep(6.5,2.,d)*(.4+.6*fract(position.z*91.)); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(uPx*.0036/-q.z,1.,6.); }',
            fragmentShader:
              'varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.9,.75)*vA*.55*smoothstep(.5,.1,r),1.); }',
          }),
        );
        polvo.frustumCulled = false;
        polvo.layers.set(1);
        escena.add(polvo);
      },
    ],
    [
      'Encendiendo el pasillo',
      () => {
        medidas();
        polvo.material.uniforms.uPx.value = tuberia.h;
        vistePlanta(12);
        pantalla(12);
        ascensor.abre(1);
        gente.forEach((p, i) => {
          p.configura(aspecto(''));
          p.raiz.position.set(0, 0, -5 - i);
          p.anima(0.01, 1);
        });
        paso(0.016);
        dibuja();
        gente.forEach(p => (p.raiz.visible = false));
      },
    ],
  ];
  for (let i = 0; i < pasos.length; i++) {
    $('estadoCarga').textContent = pasos[i][0];
    $('barra').style.width = (i / pasos.length) * 100 + '%';
    await new Promise(r => setTimeout(r, 12));
    pasos[i][1]();
  }
  $('carga').hidden = true;
  menu();
  antes = performance.now();
  if (!url.has('prueba')) requestAnimationFrame(bucle);
}
window.PLANTA_CERO = {
  J: partida,
  yo: jugador,
  haz,
  get gente() {
    return gente;
  },
  get asc() {
    return ascensor;
  },
  get pas() {
    return pasillo;
  },
  tub: tuberia,
  foco,
  cam,
  escena,
  renderer,
  empezar,
  cerrar,
  paso,
  dibuja,
  medidas,
  aspecto,
  menu,
  luces,
  zoom: acerca,
  uniMundo,
  ANOMALIAS,
};
carga().catch(e => {
  console.error(e);
  $('estadoCarga').textContent =
    'No se ha podido preparar el juego en este dispositivo. Recarga la página para intentarlo otra vez.';
});
