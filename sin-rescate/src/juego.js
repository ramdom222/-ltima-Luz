// Une todo: luces, cámara, controles, partida, pantallas y red.
import * as THREE from '../three.module.min.js';
import { crearTexturas } from './texturas.js';
import { ponTexturas, uSala, uMargen, NLUZ, resplandor } from './obra.js';
import { construye, SALAS, libre, alturaSuelo, salaDe } from './mansion.js';
import { emblema, pintaNota, TAM } from './papeles.js';
import { ventana, DIBUJO } from './portada.js';
import { crea } from './puzles.js';
import { persona, CSS } from './gente.js';
import { Sala, limpia, CORTE } from './red.js';
import { Sonido } from './sonido.js';
import { simbolo, planoFinca, placa, ponAniso, texto } from './dibujos.js';
import * as reglas from './reglas.js';
import { $, url, enlace, DENTRO, guarda, lee, boton, nodo } from './utiles.js';
import './instalar.js';

const ajustes = { brillo: 1.15, sens: 1, vol: 0.8, cal: 'auto', min: 60, dif: 1, nombre: '', ...lee('ajustes', {}) };
const TACTIL = matchMedia('(pointer:coarse)').matches;
let tactil = TACTIL;
document.body.classList.toggle('tactil', tactil);
const CALIDADES = {
  alta: { px: 2, som: [1024, 1024, 1024, 1024], tex: 1 },
  media: { px: 1.5, som: [512, 512, 0, 0], tex: 0.5 },
  baja: { px: 1, som: [0, 0, 0, 0], tex: 0.5 },
};
const nombreCalidad = CALIDADES[url.get('calidad')]
  ? url.get('calidad')
  : ajustes.cal !== 'auto' && CALIDADES[ajustes.cal]
    ? ajustes.cal
    : lee('lento', 0)
      ? 'baja'
      : TACTIL
        ? 'media'
        : 'alta';
const calidad = CALIDADES[nombreCalidad];

const renderer = new THREE.WebGLRenderer({ canvas: $('escena'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = calidad.som[0] > 0;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
let resolucion = Math.min(devicePixelRatio, calidad.px);
const escena = new THREE.Scene();
escena.background = new THREE.Color(0x050302);
const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 40);
cam.rotation.order = 'YXZ';
const sonido = new Sonido();
sonido.vol = ajustes.vol;
function ajustaTamano() {
  renderer.setPixelRatio(resolucion);
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
}
addEventListener('resize', ajustaTamano);
ajustaTamano();

// ---------- estado ----------
let S = reglas.nuevo(0, 0, 1);
let casa;
let mecanismos;
let modo = 'carga';
let pausa = false;
let foco = null;
let mano = null;
let sala = null;
let miNumero = 0;
let cambioSombra = 0;
const jugador = { x: -0.6, z: 17.3, a: 0, b: 0, vx: 0, vz: 0, paso: 0 };
const ui = {
  get mano() {
    return mano;
  },
  set mano(v) {
    mano = v;
  },
  get foco() {
    return foco?.id;
  },
};
const otros = new Map();
const marcas = [];
// ---------- ranuras: cada partida empezada ocupa una, sola o en grupo ----------
const RANURAS = 6;
const ranuras = Array.from({ length: RANURAS }, (_, i) => {
  const g = lee('ranuras', [])?.[i];
  return g && reglas.vale(g.s) && g.s.fin !== 'libre' ? g : null;
});
let ranura = -1;
let grupo = false;
const hueco = () => ranuras.findIndex(g => !g);
const ponRanura = (i, g) => {
  if (i < 0) return;
  ranuras[i] = g;
  guarda('ranuras', ranuras);
};

// una luz floja que acompaña al jugador y se acerca a lo que mira de cerca
const luzPropia = new THREE.PointLight(0xffe2bc, 0, 5, 1.6);
escena.add(luzPropia);
uSala.value[NLUZ * 2 - 2].setScalar(-99);
uSala.value[NLUZ * 2 - 1].setScalar(99);
// ---------- luces: cuatro focos que se reparten entre los puntos de luz más cercanos ----------
const focos = Array.from({ length: NLUZ - 1 }, (_, i) => {
  const l = new THREE.PointLight(0xffffff, 0, 16, 2);
  if (calidad.som[i]) {
    l.castShadow = true;
    l.shadow.mapSize.setScalar(calidad.som[i]);
    l.shadow.bias = -0.003;
    l.shadow.normalBias = 0.025;
    l.shadow.camera.near = 0.08;
    l.shadow.radius = 3;
  }
  uMargen.value[i] = calidad.som[i] ? 3 : 0.7;
  escena.add(l);
  return { l, q: null, k: 0 };
});
escena.add(new THREE.HemisphereLight(0xffd8b0, 0x6a5248, 0.75));
function reparte(dt, T) {
  const s = salaDe(cam.position.x, cam.position.z);
  const v = casa.luces.filter(q => q.si(S));
  const d = q => q.p.distanceTo(cam.position);
  const mias = v.filter(q => q.sala === s).slice(0, 2);
  const otras = v.filter(q => !mias.includes(q) && d(q) < 13).sort((a, b) => d(a) - d(b));
  const quiero = [mias[0], mias[1], otras[0], otras[1]];
  focos.forEach((f, i) => {
    const w = quiero[i] || null;
    if (f.q !== w) {
      f.k -= dt * 7;
      if (f.k <= 0) {
        f.k = 0;
        f.q = w;
        if (w) {
          f.l.position.copy(w.p);
          f.l.color.copy(w.color);
          const c = SALAS[w.sala];
          uSala.value[i * 2].set(c.x[0] - 0.1, c.y - 0.2, c.z[0] - 0.1);
          uSala.value[i * 2 + 1].set(c.x[1] + 0.1, c.y + c.h + 0.1, c.z[1] + 0.1);
          renderer.shadowMap.needsUpdate = true;
        }
      }
    } else {
      f.k = Math.min(1, f.k + dt * 5);
    }
    f.l.intensity = f.q
      ? f.q.fuerza * f.k * (1 + f.q.tiembla * (Math.sin(T * 9.1 + i) * 0.5 + Math.sin(T * 17.3) * 0.35 + Math.sin(T * 5.7) * 0.3))
      : 0;
  });
  if (foco && camK > 0.3) {
    v2.set(-foco.w * 0.32, (foco.cy || 0) + foco.h * 0.45, 0.75).applyMatrix4(foco.g.matrixWorld);
    luzPropia.position.lerp(v2, Math.min(1, dt * 5));
  } else {
    luzPropia.position.copy(cam.position);
  }
  luzPropia.intensity += ((modo === 'menu' ? 0 : foco ? 1.5 : 0.5) - luzPropia.intensity) * Math.min(1, dt * 4);
  if (cambioSombra > 0) {
    cambioSombra -= dt;
    renderer.shadowMap.needsUpdate = true;
  }
}

// ---------- avisos y mochila ----------
let tAviso;
function aviso(t, seg = 0) {
  if (!t) return;
  $('aviso').textContent = t;
  $('aviso').classList.add('ve');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => $('aviso').classList.remove('ve'), (seg || Math.max(2.6, t.length * 0.062)) * 1000);
}
const cosas = () => reglas.caso(S).cosas;
const ICONO = {
  placa: c => {
    c.fillStyle = '#c4a468';
    c.fillRect(8, 18, 72, 52);
    texto(c, '1 9', 44, 45, 38, '#241205');
  },
  sol: c => {
    c.fillStyle = '#dcb25e';
    c.beginPath();
    c.arc(50, 44, 36, Math.PI / 2, Math.PI * 1.5);
    c.fill();
    simbolo(c, 'sol', 34, 44, 14, '#241205');
  },
  luna: c => {
    c.fillStyle = '#d4d8de';
    c.beginPath();
    c.arc(38, 44, 36, -Math.PI / 2, Math.PI / 2);
    c.fill();
    simbolo(c, 'luna', 54, 44, 14, '#241205');
  },
  plano: c => {
    c.fillStyle = '#e2d3ab';
    c.fillRect(10, 10, 68, 68);
    c.strokeStyle = '#a3251a';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(18, 70);
    c.lineTo(30, 34);
    c.lineTo(48, 52);
    c.lineTo(70, 18);
    c.stroke();
  },
};
const llevas = () => {
  const o = S.objetos;
  const c = cosas();
  return Object.keys(o).filter(
    k => c[k] && (c[k].de ? !S.hecho[c[k].de] : k === 'sol' ? !S.medalla[0] : k === 'luna' ? !S.medalla[1] : o[k] === 1),
  );
};
let bolsaAntes = '';
function bolsa() {
  const N = cosas();
  const todas = llevas().filter(n => !foco || !N[n].de || N[n].de === foco.id);
  const l = todas.filter((n, i) => !N[n].de || todas.findIndex(m => N[m].de === N[n].de) === i);
  const k = todas.join() + l.join();
  if (k === bolsaAntes) return;
  bolsaAntes = k;
  $('bolsa').replaceChildren(
    ...l.map(n => {
      const b = document.createElement('button');
      const c = document.createElement('canvas');
      const x = c.getContext('2d');
      c.width = c.height = 88;
      b.title = N[n].n;
      b.setAttribute('aria-label', N[n].n);
      if (ICONO[n]) {
        ICONO[n](x);
      } else {
        x.fillStyle = N[n].de ? '#4a3222' : '#8e2320';
        x.fillRect(4, 4, 80, 80);
        emblema(x, N[n].de || n, 44, 46, 28, '#f0cf88');
      }
      const u = N[n].de ? todas.filter(m => N[m].de === N[n].de) : [n];
      if (u.length > 1) {
        x.fillStyle = '#dcb25e';
        x.fillRect(56, 56, 28, 28);
        texto(x, String(u.length), 70, 71, 26, '#241205');
      }
      b.append(c);
      b.onclick = () => (u.length > 1 ? aviso(u.map(m => N[m].d).join(' '), 5) : ensena(n));
      return b;
    }),
  );
}
function ensena(n) {
  const c = reglas.caso(S);
  if (n === 'placa') papel('Placa de los números', 900, 660, (x, w, h) => placa(x, w, h, c.placa));
  else if (n === 'plano') papel('Plano de la finca', 1000, 1000, (x, w) => planoFinca(x, w, c.ruta, c.otros));
  else aviso(c.cosas[n].d);
}
function papel(t, w, h, f) {
  $('papelTit').textContent = t;
  const c = $('papel');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  abre('dPapel');
  sonido.toca('papel');
}
function nota(k) {
  if (!S.notas[k]) actua({ t: 'nota', i: k });
  const [w, h] = TAM(k);
  const c = reglas.caso(S);
  papel(c.cosas[k].n, w * 1.5, h * 1.5, x => {
    x.scale(1.5, 1.5);
    pintaNota(x, w, h, k, c);
  });
}

// ---------- acciones: en solitario o de anfitrión se aplican aquí; si no, se piden ----------
function actua(a) {
  if (sala && !sala.anfitrion) {
    sala.actua(a);
    return;
  }
  aplica(a, miNumero);
}
function aplica(a, quien) {
  const r = reglas.actua(S, a);
  if (!r) return;
  r.q = quien;
  sala?.estado(S, r);
  efecto(r);
  if (a.t === 'sinreloj') juega(null, { ...jugador });
  salva();
}
function efecto(r) {
  if (!r) return;
  mecanismos.efecto(r);
  const mio = r.q === miNumero;
  if (mio || r.hecho || salaDe(jugador.x, jugador.z) === salaDe(otros.get(r.q)?.x, otros.get(r.q)?.z)) sonido.toca(r.son);
  if (r.puerta) cambioSombra = 3.2;
  if (mio && r.txt) aviso(r.txt);
  const quien = sala && !mio ? sala.gente.find(g => g.id === r.q)?.n : '';
  if (r.objeto) {
    const u = cosas()[r.objeto];
    aviso(quien ? `${quien} ha cogido: ${u.n.toLowerCase()}.` : u.d);
  } else if (r.puerta && quien) {
    aviso(`${quien}: ${r.txt}`);
  }
  if (r.hecho) {
    cambioSombra = 3.2;
    if (r.hecho === 'puerta') return;
    const T = {
      celda: 'El candado se abre. La reja está libre.',
      tarros: 'La carga iguala al contrapeso y el montaplatos sube. Baja con algo dentro.',
      botellas: 'El tonel se abre. No tiene vino.',
    };
    const p = foco?.id === r.hecho;
    setTimeout(() => {
      if (p && foco?.id === r.hecho) suelta();
    }, 1700);
    aviso(
      quien
        ? `${quien} ha resuelto: ${reglas.caso(S).nom[r.hecho].n.toLowerCase()}.`
        : T[r.hecho] || 'El mecanismo cede y se abre el cajón de abajo.',
      5,
    );
  }
}
function salva() {
  if ((modo !== 'juego' && modo !== 'fin') || ranura < 0 || (sala && !sala.anfitrion)) return;
  ponRanura(
    ranura,
    S.fin === 'libre'
      ? null
      : {
          s: S,
          j: { x: jugador.x, z: jugador.z, a: jugador.a },
          sala: grupo ? sala?.cod || ranuras[ranura]?.sala || '' : '',
          gente: sala ? sala.gente.map(g => g.n) : ranuras[ranura]?.gente || [],
          f: Date.now(),
        },
  );
  if (S.fin === 'libre') ranura = -1;
}
let tSalva = 0;

// ---------- mirar de cerca ----------
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
let camK = 1;
const desde = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 66 };
const ojos = () => v1.set(jugador.x, alturaSuelo(jugador.x, jugador.z) + 1.62, jugador.z);
const vivo = () => modo === 'juego' && !pausa && !document.querySelector('dialog[open]');
function parte() {
  desde.p.copy(cam.position);
  desde.q.copy(cam.quaternion);
  desde.f = cam.fov;
  camK = 0;
}
function enfoca(id) {
  foco = mecanismos.puz[id];
  mano = null;
  parte();
  document.body.classList.add('foco');
  $('bVolver').hidden = false;
  botones();
  $('accion').textContent = '';
  if (document.pointerLockElement) {
    sueltaRaton = true;
    document.exitPointerLock();
  }
}
function suelta(raton) {
  if (!foco) return;
  foco = null;
  mano = null;
  parte();
  document.body.classList.remove('foco');
  $('bVolver').hidden = true;
  botones();
  $('accion').textContent = '';
  if (raton) captura();
}
const fovBase = () => (cam.aspect < 1 ? 76 : 66);
function camara(dt) {
  let f = fovBase();
  if (foco) {
    const p = foco;
    const fv = cam.aspect < 1 ? 74 : 46;
    const t = Math.tan((fv * Math.PI) / 360);
    const d = Math.max((p.h * 1.3) / 2 / t, (p.w * 1.07) / 2 / (t * cam.aspect)) + p.d;
    f = fv;
    p.g.updateWorldMatrix(true, false);
    v1.set(0, (p.cy || 0) - p.h * 0.05, d).applyMatrix4(p.g.matrixWorld);
    v2.set(0, (p.cy || 0) - p.h * 0.05, 0).applyMatrix4(p.g.matrixWorld);
    m1.lookAt(v1, v2, cam.up);
    q1.setFromRotationMatrix(m1);
  } else {
    ojos();
    v1.y += Math.sin(jugador.paso * 2) * 0.018 * Math.min(1, Math.hypot(jugador.vx, jugador.vz));
    q1.setFromEuler(new THREE.Euler(jugador.b, jugador.a, 0, 'YXZ'));
  }
  camK = Math.min(1, camK + dt * 2.6);
  const k = camK * camK * (3 - 2 * camK);
  if (camK < 1) {
    cam.position.lerpVectors(desde.p, v1, k);
    cam.quaternion.slerpQuaternions(desde.q, q1, k);
    cam.fov = desde.f + (f - desde.f) * k;
  } else {
    cam.position.copy(v1);
    cam.quaternion.copy(q1);
    cam.fov = f;
  }
  cam.updateProjectionMatrix();
}

// ---------- tocar cosas ----------
const rayo = new THREE.Raycaster();
const puntero = new THREE.Vector2();
function apunta(x = 0, y = 0) {
  rayo.setFromCamera(puntero.set(x, y), cam);
  const l = mecanismos.zonas.filter(z => z.si(S) && (foco ? z.de === foco.id : z.de === null) && (foco || casa));
  const sa = SALAS[salaDe(jugador.x, jugador.z)] || SALAS.vestibulo;
  for (const h of rayo.intersectObjects(
    l.map(z => z.m),
    false,
  )) {
    if (!foco) {
      if (h.distance > 2.9) return null;
      h.object.getWorldPosition(v2);
      if (v2.x < sa.x[0] - 0.45 || v2.x > sa.x[1] + 0.45 || v2.z < sa.z[0] - 0.45 || v2.z > sa.z[1] + 0.45) continue;
    }
    return { z: h.object.userData.zona, p: h.object.parent.worldToLocal(h.point.clone()) };
  }
  return null;
}
function usa(x, y) {
  const h = apunta(x, y);
  if (!h) return false;
  const r = h.z.acc(S, ui, h.p);
  if (!r) {
    sonido.toca('clic');
    return true;
  }
  if (r.enfoca) {
    enfoca(r.enfoca);
  } else if (r.nota) {
    nota(r.nota);
  } else if (r.item) {
    ensena(r.item);
  } else if (r.di) {
    aviso(r.di);
    sonido.toca(r.son || 'clic');
  } else {
    actua(r);
  }
  return true;
}
let pinta = null;
function pintaBot(x, y) {
  const h = apunta(x, y);
  const r = h?.z.acc(S, ui, h.p);
  const q = r?.a;
  if (q?.t !== 'bot') return;
  const b = S.e.botellas.b;
  const k = q.i * 7 + q.j;
  if (pinta.v === null) pinta.v = 1 - b[q.i][q.j];
  if (pinta.ya.has(k)) return;
  pinta.ya.add(k);
  if (b[q.i][q.j] !== pinta.v) actua(r);
}
function senala() {
  if (!sala) return;
  rayo.setFromCamera(puntero.set(0, 0), cam);
  const h = rayo.intersectObjects(
    Object.keys(SALAS).map(k => casa.cosas[k]),
    true,
  )[0];
  if (!h) return;
  const p = h.point
    .addScaledVector(rayo.ray.direction, -0.1)
    .toArray()
    .map(v => +v.toFixed(2));
  sala.marca(p);
  marca(miNumero, p);
}
function marca(id, p) {
  const s = resplandor(CSS[id % 4], 0.7, 1);
  s.position.fromArray(p);
  s.material.depthTest = false;
  s.renderOrder = 20;
  escena.add(s);
  marcas.push({ s, t: 0 });
  sonido.toca('llega');
  if (id !== miNumero)
    aviso(`${sala?.gente.find(g => g.id === id)?.n || 'Alguien'} señala algo en: ${SALAS[salaDe(p[0], p[2])]?.n || 'la casa'}.`);
}

// ---------- controles ----------
const teclas = {};
const lienzo = $('escena');
const dedos = new Map();
let sueltaRaton = false;
let joy = null;
const raton = { x: 0, y: 0 };
const aNormal = e => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
function captura() {
  if (tactil || document.pointerLockElement) return;
  try {
    const p = lienzo.requestPointerLock();
    p?.catch?.(() => {});
  } catch {
    /* se puede jugar arrastrando */
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) {
    if (foco || !vivo()) {
      sueltaRaton = true;
      document.exitPointerLock();
    }
  } else {
    if (!sueltaRaton && vivo() && !foco) ponPausa(true);
    sueltaRaton = false;
  }
});
const ponTactil = v => {
  if (tactil !== v) {
    tactil = v;
    document.body.classList.toggle('tactil', v);
    botones();
  }
};
function gira(dx, dy, k) {
  jugador.a -= dx * k * ajustes.sens;
  jugador.b = Math.max(-1.45, Math.min(1.45, jugador.b - dy * k * ajustes.sens));
}
lienzo.addEventListener('pointerdown', e => {
  sonido.arranca();
  if (!vivo()) return;
  ponTactil(e.pointerType !== 'mouse');
  if (e.button === 2) return foco && suelta(true);
  if (document.pointerLockElement) return void usa();
  try {
    lienzo.setPointerCapture(e.pointerId);
  } catch {
    /* el puntero ya se había soltado */
  }
  const d = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), m: false };
  dedos.set(e.pointerId, d);
  if (foco?.id === 'botellas') {
    pinta = { v: null, ya: new Set() };
    pintaBot(...aNormal(e));
    d.pinta = true;
  } else if (!foco && tactil && !joy && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.38) {
    d.joy = true;
    joy = d;
  }
});
lienzo.addEventListener('pointermove', e => {
  [raton.x, raton.y] = aNormal(e);
  if (document.pointerLockElement) {
    if (vivo()) gira(Math.max(-150, Math.min(150, e.movementX)), Math.max(-150, Math.min(150, e.movementY)), 0.0021);
    return;
  }
  const d = dedos.get(e.pointerId);
  if (!d) return;
  const dx = e.clientX - d.x;
  const dy = e.clientY - d.y;
  d.x = e.clientX;
  d.y = e.clientY;
  if (Math.hypot(d.x - d.x0, d.y - d.y0) > 9) d.m = true;
  if (d.pinta) {
    pintaBot(...aNormal(e));
  } else if (d.joy) {
    if (d.m) {
      const j = $('joy');
      j.classList.add('on');
      j.style.left = d.x0 + 'px';
      j.style.top = d.y0 + 'px';
      const l = Math.min(1, 46 / Math.hypot(d.x - d.x0, d.y - d.y0));
      $('joyP').style.transform = `translate(${(d.x - d.x0) * l}px,${(d.y - d.y0) * l}px)`;
    }
  } else if (!foco && vivo()) {
    gira(dx, dy, e.pointerType === 'mouse' ? 0.0035 : 0.0052);
  }
});
const alza = e => {
  const d = dedos.get(e.pointerId);
  if (!d) return;
  dedos.delete(e.pointerId);
  if (d.joy) {
    joy = null;
    $('joy').classList.remove('on');
    $('joyP').style.transform = '';
  }
  if (d.pinta) {
    pinta = null;
    return;
  }
  if (e.type === 'pointerup' && !d.m && performance.now() - d.t < 500 && vivo())
    if (!usa(...aNormal(e)) && !foco && e.pointerType === 'mouse') captura();
};
lienzo.addEventListener('pointerup', alza);
lienzo.addEventListener('pointercancel', alza);
lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
  const k = e.code;
  if (modo !== 'juego') return;
  if (k === 'Tab' && (vivo() || $('dCuaderno').open)) {
    e.preventDefault();
    if (vivo()) cuaderno();
    else $('dCuaderno').close();
    return;
  }
  if (!vivo()) {
    if (k === 'KeyP' && pausa) ponPausa(false);
    return;
  }
  if (e.repeat) return;
  teclas[k] = 1;
  ponTactil(false);
  if (k === 'KeyE' || k === 'Space' || k === 'Enter') {
    if (e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (foco) usa(raton.x, raton.y);
    else usa();
  } else if (k === 'KeyQ' || k === 'Escape') {
    if (foco) suelta(k === 'KeyQ');
    else if (k === 'Escape') ponPausa(true);
  } else if (k === 'KeyF') {
    senala();
  } else if (k === 'KeyH') {
    pistas();
  } else if (k === 'KeyP') {
    ponPausa(true);
  }
});
addEventListener('keyup', e => {
  delete teclas[e.code];
});
addEventListener('blur', () => {
  for (const k in teclas) delete teclas[k];
});
function anda(dt) {
  let f = 0;
  let l = 0;
  if (vivo() && !foco) {
    f = (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0) + (teclas.ArrowUp ? 1 : 0) - (teclas.ArrowDown ? 1 : 0);
    l = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0);
    const g = (teclas.ArrowLeft ? 1 : 0) - (teclas.ArrowRight ? 1 : 0);
    jugador.a += g * dt * 2 * ajustes.sens;
    if (joy?.m) {
      const dx = joy.x - joy.x0;
      const dy = joy.y - joy.y0;
      const m = Math.max(46, Math.hypot(dx, dy));
      l = dx / m;
      f = -dy / m;
    }
  }
  const n = Math.max(1, Math.hypot(f, l));
  const v = (teclas.ShiftLeft || teclas.ShiftRight ? 3.7 : 2.5) / n;
  const s = Math.sin(jugador.a);
  const c = Math.cos(jugador.a);
  const tx = (-s * f + c * l) * v;
  const tz = (-c * f - s * l) * v;
  const k = Math.min(1, dt * 10);
  jugador.vx += (tx - jugador.vx) * k;
  jugador.vz += (tz - jugador.vz) * k;
  const ax = jugador.x;
  const az = jugador.z;
  const x = jugador.x + jugador.vx * dt;
  const z = jugador.z + jugador.vz * dt;
  if (libre(x, jugador.z, S)) jugador.x = x;
  else jugador.vx = 0;
  if (libre(jugador.x, z, S)) jugador.z = z;
  else jugador.vz = 0;
  const p0 = jugador.paso;
  jugador.paso += Math.hypot(jugador.x - ax, jugador.z - az) * 2.1;
  if (Math.floor(p0 / Math.PI) !== Math.floor(jugador.paso / Math.PI))
    sonido.paso(!/vesti|biblio|despa/.test(salaDe(jugador.x, jugador.z)));
}

// ---------- pantallas ----------
const abre = i => {
  const d = $(i);
  if (d.open) return;
  if (document.pointerLockElement) {
    sueltaRaton = true;
    document.exitPointerLock();
  }
  d.showModal();
  d.scrollTop = 0;
};
document.querySelectorAll('[data-abre]').forEach(b => (b.onclick = () => abre(b.dataset.abre)));
document.querySelectorAll('[data-cierra]').forEach(b => (b.onclick = () => b.closest('dialog').close()));
for (const i of ['dPista', 'dCuaderno', 'dPapel']) {
  $(i).addEventListener('close', () => {
    if (vivo() && !foco) captura();
  });
}

function ponPausa(v) {
  if (modo !== 'juego' || S.fin) return;
  pausa = v;
  $('pausa').hidden = !v;
  $('pInvita').hidden = !sala?.anfitrion;
  $('pausaTxt').textContent = sala
    ? 'El reloj sigue corriendo para los demás.'
    : S.reloj
      ? 'El reloj está parado.'
      : 'La casa sigue en silencio.';
  if (v && document.pointerLockElement) {
    sueltaRaton = true;
    document.exitPointerLock();
  }
  if (!v && !foco) captura();
}
$('bPausa').onclick = () => ponPausa(true);
$('sigue').onclick = () => ponPausa(false);
$('salir').onclick = () => {
  salva();
  alMenu();
};
$('finMenu').onclick = () => alMenu();
$('bVolver').onclick = () => suelta();
$('bUsar').onclick = () => usa();
$('bMarca').onclick = senala;
$('bPista').onclick = () => pistas();
$('bCuaderno').onclick = () => cuaderno();
$('pInvita').onclick = () => abre('dSala');
$('finSigue').onclick = () => actua({ t: 'sinreloj' });
function pistas() {
  const ab = reglas.abiertos(S);
  const nom = reglas.caso(S).nom;
  const cu = reglas.coste(S).pista / 60;
  $('pistaTxt').textContent = S.reloj
    ? `La primera pista de cada puzle es gratis. La segunda y la tercera cuestan ${cu > 1 ? 'dos minutos' : 'un minuto'} cada una.`
    : 'Van de menos a más clara. La tercera explica la solución.';
  $('pistas').replaceChildren(
    ...ab.map(k => {
      const d = document.createElement('div');
      const n = S.pistas[k] || 0;
      const t = n ? reglas.pistasDe(S, k) : [];
      d.append(nodo('h3', `${nom[k].n} (${SALAS[nom[k].sala].n})`));
      for (let i = 0; i < n; i++) d.append(nodo('p', `${i + 1}. ${t[i]}`));
      if (n < 3) {
        d.append(
          boton(
            ['Dame un empujón', 'Dime por dónde ir', 'Explícame la solución'][n] +
              (n && S.reloj ? ` (${cu} ${cu > 1 ? 'minutos' : 'minuto'})` : ''),
            () => actua({ t: 'pista', i: k }),
          ),
        );
      }
      return d;
    }),
  );
  abre('dPista');
}
function cuaderno() {
  const b = $('cuaderno');
  const sec = (t, ...h) => {
    const d = document.createElement('div');
    d.append(nodo('h3', t), ...h);
    return d;
  };
  const chips = l => {
    const d = document.createElement('div');
    d.className = 'chips';
    d.append(...l);
    return d;
  };
  const l = llevas();
  const c = reglas.caso(S);
  const n = Object.keys(c.cosas).filter(k => S.notas[k]);
  const h = Object.keys(c.nom).filter(k => S.hecho[k]);
  b.replaceChildren(
    sec('Dónde estás', nodo('p', SALAS[salaDe(jugador.x, jugador.z)]?.n || '')),
    sec(
      'Lo que llevas',
      l.length
        ? chips(
            l.map(k =>
              boton(c.cosas[k].n, () => {
                $('dCuaderno').close();
                ensena(k);
              }),
            ),
          )
        : nodo('p', 'Nada.'),
    ),
    sec(
      'Papeles leídos',
      n.length
        ? chips(
            n.map(k =>
              boton(c.cosas[k].n, () => {
                $('dCuaderno').close();
                nota(k);
              }),
            ),
          )
        : nodo('p', 'Ninguno.'),
    ),
    sec('Por resolver', ...reglas.abiertos(S).map(k => nodo('p', `${c.nom[k].n}, en: ${SALAS[c.nom[k].sala].n.toLowerCase()}`))),
    sec(`Resueltos: ${h.length} de ${c.total}`, ...h.map(k => nodo('p', c.nom[k].n))),
    sec('Dificultad', nodo('p', reglas.DIF[S.dif].n)),
  );
  abre('dCuaderno');
}
const hora = s => {
  s = Math.max(0, Math.ceil(s));
  const h = (s / 3600) | 0;
  const m = ((s % 3600) / 60) | 0;
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
};
function botones() {
  $('bUsar').hidden = !tactil || !!foco;
  $('bMarca').hidden = !sala || !tactil || !!foco;
}
function final() {
  modo = 'fin';
  suelta();
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (document.pointerLockElement) {
    sueltaRaton = true;
    document.exitPointerLock();
  }
  pausa = false;
  $('pausa').hidden = true;
  const g = S.fin === 'libre';
  $('finTit').textContent = g ? 'Libre' : 'Ha vuelto';
  $('finSub').textContent = g
    ? `${sala ? 'Habéis salido' : 'Has salido'} por la puerta principal y la verja está abierta. Dificultad: ${reglas.DIF[S.dif].n.toLowerCase()}. La próxima casa será distinta.`
    : 'Se oye el coche en la entrada. Si queréis, la casa os deja terminar sin reloj.';
  if (!g && !sala) $('finSub').textContent = 'Se oye el coche en la entrada. Si quieres, puedes terminar sin reloj.';
  const p = Object.values(S.pistas).reduce((a, b) => a + b, 0);
  $('finDatos').replaceChildren(
    ...[
      [hora(S.usado), 'de juego'],
      [`${Object.keys(S.hecho).length} de ${reglas.caso(S).total}`, 'puzles'],
      [p, p === 1 ? 'pista' : 'pistas'],
      [S.ruido, S.ruido === 1 ? 'ruido' : 'ruidos'],
    ].map(([a, b]) => {
      const d = document.createElement('div');
      d.append(nodo('b', String(a)), b);
      return d;
    }),
  );
  $('finSigue').hidden = g;
  $('hud').hidden = true;
  $('fin').hidden = false;
  $('finOtra').hidden = !g || !!sala;
  if (g) {
    salva();
    const l = lee('hechas', []);
    l.push({ dif: S.dif, usado: Math.round(S.usado), pistas: p, min: S.min, f: Date.now() });
    guarda('hechas', l.slice(-60));
    sonido.toca('coge');
  } else {
    sonido.toca('campana');
  }
}
// Monta la casa de la partida: cada semilla tiene la suya
let montada = '';
let montando = false;
const pausaCorta = ms => new Promise(r => setTimeout(r, ms));
async function monta() {
  const k = S.sem + '/' + S.dif;
  if (montada === k) return;
  montando = true;
  $('estadoCarga').textContent = 'Escondiendo las pistas';
  $('barra').style.width = '35%';
  $('carga').hidden = false;
  await pausaCorta(40);
  mecanismos?.quita();
  mecanismos = crea(escena, casa, reglas.caso(S));
  montada = k;
  mecanismos.mueve(S, 0.016, 0, ui);
  $('barra').style.width = '80%';
  await pausaCorta(20);
  ojos();
  cam.position.copy(v1);
  try {
    await Promise.race([renderer.compileAsync(escena, cam), pausaCorta(6000)]);
  } catch {
    /* si no se puede preparar antes, se hace al dibujar */
  }
  $('carga').hidden = true;
  montando = false;
}
async function juega(nueva, donde) {
  const s0 = sala;
  if (nueva) S = nueva;
  await monta();
  if (s0 !== sala && !sala) return; // la sala se ha cerrado mientras se preparaba la casa
  modo = 'juego';
  pausa = false;
  foco = null;
  mano = null;
  Object.assign(jugador, { x: -0.6 + (sala ? miNumero * 0.55 : 0), z: 17.3, a: 0, b: -0.05, vx: 0, vz: 0 }, donde || {});
  if (sala && !donde && S.hecho.celda)
    Object.assign(
      jugador,
      reglas.abierta(S, 'hierro') ? { x: miNumero * 0.6 - 0.9, z: 1.5 } : { x: miNumero * 0.6 - 0.9, z: 13 },
    );
  if (!libre(jugador.x, jugador.z, S)) Object.assign(jugador, { x: -0.6, z: 17.3 });
  document.body.classList.remove('foco');
  $('bVolver').hidden = true;
  for (const i of ['menu', 'pausa', 'fin']) $(i).hidden = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  $('hud').hidden = false;
  camK = 1;
  bolsaAntes = '?';
  $('bolsa').replaceChildren();
  cambioSombra = 3;
  botones();
  equipo();
  sonido.arranca();
  captura();
  if (!S.usado) {
    aviso(
      S.reloj
        ? `Estás en una celda. El secuestrador vuelve en ${S.min} minutos.`
        : 'Estás en una celda. De momento no hay nadie en la casa.',
      6,
    );
  }
  salva();
}
function alMenu() {
  salva();
  ranura = -1;
  grupo = false;
  pendiente = null;
  if (sala) {
    sala.cierra();
    sala = null;
  }
  for (const o of otros.values()) o.quita?.();
  otros.clear();
  miNumero = 0;
  modo = 'menu';
  pausa = false;
  foco = null;
  document.body.classList.remove('foco');
  for (const i of ['hud', 'pausa', 'fin']) $(i).hidden = true;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (document.pointerLockElement) {
    sueltaRaton = true;
    document.exitPointerLock();
  }
  $('menu').hidden = false;
  portada();
}

// ---------- duración, salas ----------
let creando = false;
let minutos = ajustes.min;
let dificultad = reglas.DIF[ajustes.dif] ? ajustes.dif : 1;
let pendiente = null;
const difTxt = d => `${reglas.DIF[d].t} Recomendado: ${reglas.DIF[d].min} minutos en solitario, menos si sois varios.`;
function tiempos() {
  $('difs').replaceChildren(
    ...reglas.DIF.map((d, i) => {
      const b = boton(d.n, () => {
        dificultad = i;
        minutos = d.min;
        tiempos();
      });
      b.setAttribute('aria-pressed', i === dificultad);
      return b;
    }),
  );
  $('difTxt').textContent = difTxt(dificultad);
  const otro = !reglas.DURACIONES.includes(minutos);
  $('tiempos').replaceChildren(
    ...[...reglas.DURACIONES, -1].map(m => {
      const b = boton(m > 0 ? m + ' min' : m ? 'Otro' : 'Sin reloj', () => {
        minutos = m < 0 ? +$('otro').value || 50 : m;
        if (m < 0 && reglas.DURACIONES.includes(minutos)) minutos = 50;
        tiempos();
      });
      b.setAttribute('aria-pressed', m < 0 ? otro : m === minutos);
      return b;
    }),
  );
  $('otroL').hidden = !otro;
  if (otro && document.activeElement !== $('otro')) $('otro').value = minutos;
  $('tiempoTxt').textContent = minutos ? '' : 'Sin reloj no hay penalizaciones.';
  $('nomL1').hidden = !creando;
  $('empieza').textContent = creando ? 'Crear la sala' : 'Empezar';
  $('errCrea').textContent = '';
}
$('otro').oninput = () => {
  minutos = Math.max(reglas.MIN_MAX[0], Math.min(reglas.MIN_MAX[1], Math.round(+$('otro').value) || 50));
};
const pide = c => {
  if (hueco() < 0) return partidas('Las seis ranuras están ocupadas. Borra una para empezar otra partida.');
  creando = c;
  $('nombre1').value = ajustes.nombre;
  tiempos();
  abre('dTiempo');
};
$('mSolo').onclick = () => pide(false);
$('mCrea').onclick = () => pide(true);
$('mPartidas').onclick = () => partidas();
$('finOtra').onclick = () => {
  alMenu();
  pide(false);
};
const casaNueva = () => {
  const v = lee('vistos', []);
  const sem = reglas.semillaNueva(dificultad, v);
  const s = reglas.nuevo(minutos, dificultad, sem);
  guarda('vistos', [reglas.caso(s).orden, ...v].slice(0, 3));
  return s;
};
// ---------- partidas guardadas ----------
const cuando = f => {
  const d = Math.floor((Date.now() - f) / 60000);
  return d < 2
    ? 'ahora mismo'
    : d < 60
      ? `hace ${d} minutos`
      : d < 1440
        ? `hace ${Math.round(d / 60)} h`
        : new Date(f).toLocaleDateString('es', { day: 'numeric', month: 'long' });
};
function partidas(txt = '') {
  $('parTxt').textContent = txt;
  $('ranuras').replaceChildren(
    ...ranuras.map((g, i) => {
      const li = document.createElement('li');
      if (!g) {
        li.className = 'vacia';
        li.append(nodo('span', `Ranura ${i + 1}, libre`));
        return li;
      }
      const s = g.s;
      const c = reglas.caso(s);
      const d = document.createElement('div');
      const bs = document.createElement('div');
      bs.className = 'fila';
      d.append(
        nodo('h3', `${g.sala ? 'En grupo' : 'En solitario'}, ${reglas.DIF[s.dif].n.toLowerCase()}`),
        nodo(
          'p',
          `${Object.keys(s.hecho).length} de ${c.total} puzles. ${s.reloj ? 'Quedan ' + hora(s.resta) : 'Sin reloj'}. ${cuando(g.f)[0].toUpperCase() + cuando(g.f).slice(1)}.${g.gente?.length > 1 ? ' Con ' + g.gente.slice(1).join(', ') + '.' : ''}`,
        ),
      );
      const sigue = () => {
        ranura = i;
        grupo = false;
        g.sala = '';
        juega(g.s, { x: +g.j?.x || 0, z: +g.j?.z || 0, a: +g.j?.a || 0 });
      };
      const bor = boton('Borrar', () => {
        if (bor.dataset.ya) {
          ponRanura(i, null);
          partidas();
          portada();
        } else {
          bor.dataset.ya = 1;
          bor.textContent = 'Toca otra vez para borrar';
        }
      });
      if (g.sala && !DENTRO) {
        bs.append(
          boton('Reabrir la sala', e => reabre(i, e.target), 'pri'),
          boton('Seguir en solitario', sigue),
        );
      } else {
        bs.append(boton('Seguir', sigue, 'pri'));
      }
      bs.append(bor);
      li.append(d, bs);
      return li;
    }),
  );
  const h = lee('hechas', []);
  $('parHechas').textContent = h.length
    ? `Casas superadas: ${h.length}. ${reglas.DIF.map((q, k) => {
        const l = h.filter(x => x.dif === k);
        return l.length ? `${q.n}: ${l.length}, mejor tiempo ${hora(Math.min(...l.map(x => x.usado)))}` : '';
      })
        .filter(Boolean)
        .join('. ')}.`
    : '';
  abre('dPartidas');
}
async function reabre(i, b) {
  const g = ranuras[i];
  b.disabled = true;
  b.textContent = 'Abriendo';
  const s = new Sala(eventosSala, opPeer);
  try {
    await s.crea(ajustes.nombre || 'Anfitrión', limpia(g.sala));
    pendiente = { i, g };
    enSala(s);
    if (s.cod !== limpia(g.sala)) $('salaDatos').textContent += ' El código ha cambiado: manda el enlace nuevo.';
  } catch (e) {
    s.cierra();
    b.disabled = false;
    b.textContent = 'Reabrir la sala';
    $('parTxt').textContent = error(e);
  }
}
function enSala(s) {
  sala = s;
  miNumero = 0;
  s.lista();
  $('cod').textContent = s.cod;
  for (const d of ['dTiempo', 'dPartidas']) $(d).close();
  const d = pendiente ? pendiente.g.s : { dif: dificultad, min: minutos };
  $('salaDatos').textContent =
    `${reglas.DIF[d.dif].n}, ${d.min ? d.min + ' minutos' : 'sin reloj'}.${pendiente ? ` Resueltos: ${Object.keys(d.hecho).length} de ${reglas.caso(d).total}.` : ''}`;
  $('salaYa').textContent = pendiente ? 'Seguir la partida' : 'Empezar la partida';
  $('salaYa').hidden = $('salaNo').hidden = false;
  abre('dSala');
}
const ERR = {
  network: 'No hay conexión con el servidor que junta a los jugadores. Prueba dentro de un rato.',
  'server-error': 'El servidor que junta a los jugadores no responde. Prueba dentro de un rato.',
  'socket-error': 'Se ha cortado la conexión. Vuelve a probar.',
  tiempo: 'El servidor que junta a los jugadores tarda demasiado. Prueba dentro de un rato.',
  'peer-unavailable': 'No hay ninguna sala con ese código. Comprueba que quien la creó tiene el juego abierto.',
  llena: 'La sala ya tiene cuatro personas.',
  version: 'No tenéis la misma versión del juego. Recargad la página los dos.',
  sinpaso:
    'La sala existe, pero los dispositivos no consiguen conectarse. Suele pasar con algunas redes móviles: probad con wifi.',
  'browser-incompatible': 'Este navegador no permite conectarse con otros jugadores.',
};
const error = e => ERR[e.type] || 'No se ha podido conectar. Vuelve a probar.';
const opPeer = url.has('servidor')
  ? { host: 'localhost', port: +url.get('servidor'), path: '/', key: 'peerjs', config: { iceServers: [] } }
  : undefined;
const eventosSala = {
  estado(s, e) {
    if (!reglas.vale(s)) return;
    const antes = S.fin;
    S = s;
    if (montando) return;
    if (modo === 'menu' || montada !== s.sem + '/' + s.dif) {
      juega();
      return;
    }
    if (e) efecto(e);
    if (antes === 'tarde' && !S.fin && modo === 'fin') juega(null, { ...jugador });
    refresca();
  },
  accion(a, q) {
    if (modo === 'juego' || modo === 'fin') aplica(a, q);
  },
  entra(id) {
    sonido.toca('llega');
    const n = sala.gente.find(g => g.id === id)?.n;
    if (modo === 'juego' || montando) {
      aviso(`${n} ha entrado en la casa.`);
      sala.estado(S);
      sala.pos(miPos());
    }
  },
  sale(g) {
    if (g) aviso(`${g.n} se ha ido.`);
  },
  gente(l) {
    for (const [id, o] of otros) {
      if (!l.some(g => g.id === id)) {
        o.quita?.();
        otros.delete(id);
      }
    }
    for (const g of l) {
      if (g.id !== miNumero && !otros.has(g.id)) {
        const o = persona(g.id, g.n);
        o.g.visible = false;
        escena.add(o.g);
        otros.set(g.id, o);
      }
    }
    for (const i of ['lista', 'lista2']) {
      $(i).replaceChildren(
        ...[0, 1, 2, 3].map(k =>
          ventana(
            l.find(g => g.id === k),
            miNumero,
            CSS[k],
          ),
        ),
      );
    }
    equipo();
  },
  pos(id, p) {
    const o = otros.get(id);
    if (!o) return;
    [o.x, o.y, o.z, o.a, o.foco] = p;
    o.g.visible = true;
  },
  marca,
  cae() {
    const m0 = montando;
    sala = null;
    for (const o of otros.values()) o.quita?.();
    otros.clear();
    miNumero = 0;
    grupo = false;
    if (m0) {
      pausaCorta(300).then(alMenu);
      return;
    }
    if (modo === 'juego') {
      ranura = ranuras.findIndex(g => g && !g.sala && g.s.sem === S.sem && g.s.dif === S.dif);
      if (ranura < 0) ranura = hueco();
      aviso(
        ranura < 0
          ? 'Se ha cortado la sala. Puedes seguir por tu cuenta, pero no hay ranuras libres para guardar.'
          : 'Se ha cortado la sala. Sigues por tu cuenta desde aquí.',
        7,
      );
      equipo();
      botones();
      salva();
    } else if (modo === 'menu') {
      alMenu();
      abre('dEntra');
      $('errEntra').textContent = 'Quien creó la sala la ha cerrado.';
    }
  },
};
function equipo() {
  const l = sala?.gente || [];
  $('equipo').replaceChildren(
    ...(l.length > 1 ? l.filter(g => g.id !== miNumero) : []).map(g => {
      const e = nodo('span', g.n);
      e.style.color = CSS[g.id];
      return e;
    }),
  );
}
$('empieza').onclick = async () => {
  ajustes.min = minutos;
  ajustes.dif = dificultad;
  if (!creando) {
    guarda('ajustes', ajustes);
    ranura = hueco();
    grupo = false;
    $('dTiempo').close();
    juega(casaNueva());
    return;
  }
  const b = $('empieza');
  ajustes.nombre = $('nombre1').value.trim().slice(0, 14);
  guarda('ajustes', ajustes);
  b.disabled = true;
  b.textContent = 'Creando la sala';
  $('errCrea').textContent = '';
  const s = new Sala(eventosSala, opPeer);
  try {
    await s.crea(ajustes.nombre || 'Anfitrión');
    pendiente = null;
    enSala(s);
  } catch (e) {
    s.cierra();
    $('errCrea').textContent = error(e);
  }
  b.disabled = false;
  b.textContent = 'Crear la sala';
};
addEventListener('pagehide', () => {
  salva();
  sala?.cierra();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) salva();
  else sala?.despierta();
});
$('salaYa').onclick = () => {
  if (modo === 'juego') return $('dSala').close();
  grupo = true;
  const p = pendiente;
  pendiente = null;
  ranura = p ? p.i : hueco();
  juega(p ? p.g.s : casaNueva(), p ? { x: +p.g.j?.x || 0, z: +p.g.j?.z || 0, a: +p.g.j?.a || 0 } : undefined);
  sala.estado(S);
  $('salaYa').textContent = 'Volver a la partida';
  $('salaNo').hidden = true;
};
$('salaNo').onclick = () => alMenu();
$('esperaNo').onclick = () => alMenu();
$('dSala').addEventListener('cancel', e => {
  if (modo !== 'juego') {
    e.preventDefault();
    alMenu();
  }
});
$('dEspera').addEventListener('cancel', e => {
  e.preventDefault();
  alMenu();
});
$('comparte').onclick = async () => {
  const u = enlace + '?sala=' + sala.cod;
  const t = `Te espero en Sin Rescate. Sala ${sala.cod}.`;
  try {
    if (navigator.share && tactil) return await navigator.share({ title: 'Sin Rescate', text: t, url: u });
    await navigator.clipboard.writeText(u);
    $('comparte').textContent = 'Enlace copiado';
  } catch (e) {
    if (e.name !== 'AbortError') $('comparte').textContent = u;
  }
  setTimeout(() => ($('comparte').textContent = 'Compartir el enlace'), 6000);
};
const entrar = c => {
  $('codIn').value = c || '';
  $('nombre2').value = ajustes.nombre;
  $('errEntra').textContent = '';
  abre('dEntra');
};
$('mEntra').onclick = () => entrar();
$('entraYa').onclick = async () => {
  const c = limpia($('codIn').value);
  const b = $('entraYa');
  if (c.length !== 6) {
    $('errEntra').textContent = 'El código tiene seis letras o números.';
    return;
  }
  ajustes.nombre = $('nombre2').value.trim().slice(0, 14);
  guarda('ajustes', ajustes);
  b.disabled = true;
  b.textContent = 'Entrando';
  $('errEntra').textContent = '';
  const s = (sala = new Sala(eventosSala, opPeer));
  const abierto = () => $('dEntra').open;
  try {
    const id = await s.entra(c, ajustes.nombre || 'Jugador');
    if (sala !== s) return s.cierra();
    miNumero = id;
    eventosSala.gente(s.gente);
    if (modo !== 'juego') {
      $('dEntra').close();
      abre('dEspera');
    } else {
      Object.assign(jugador, { x: jugador.x + id * 0.4 });
      if (!libre(jugador.x, jugador.z, S)) jugador.x -= id * 0.4;
    }
  } catch (e) {
    s.cierra();
    if (sala === s) sala = null;
    if (abierto()) $('errEntra').textContent = error(e);
  }
  b.disabled = false;
  b.textContent = 'Entrar';
};
$('dEntra').addEventListener('close', () => {
  if (sala && !sala.anfitrion && !miNumero && modo === 'menu') {
    sala.cierra();
    sala = null;
  }
});

// ---------- ajustes ----------
for (const [i, k, f] of [
  ['ajBrillo', 'brillo', v => (renderer.toneMappingExposure = v)],
  ['ajSens', 'sens'],
  ['ajVol', 'vol', v => sonido.volumen(v)],
]) {
  $(i).value = ajustes[k];
  f?.(ajustes[k]);
  $(i).oninput = e => {
    ajustes[k] = +e.target.value;
    f?.(ajustes[k]);
    guarda('ajustes', ajustes);
  };
}
$('ajCal').value = ajustes.cal;
$('ajCal').onchange = e => {
  ajustes.cal = e.target.value;
  guarda('ajustes', ajustes);
  guarda('lento', 0);
  $('ajNota').textContent = 'La calidad cambia al volver a abrir el juego.';
};

// ---------- bucle ----------
const miPos = () => [
  +jugador.x.toFixed(2),
  +alturaSuelo(jugador.x, jugador.z).toFixed(2),
  +jugador.z.toFixed(2),
  +jugador.a.toFixed(2),
  foco ? 1 : 0,
];
let ultimo = 0;
let tiempo = 0;
let proximaPos = 0;
let posAntes = '';
let lentos = 0;
let cuenta = 0;
let proximoHud = 0;
const avisados = new Set();
let abiertoAntes = '';
function refresca() {
  bolsa();
  if ($('dPista').open) {
    const k = JSON.stringify([S.pistas, Object.keys(S.hecho)]);
    if (k !== abiertoAntes) {
      abiertoAntes = k;
      pistas();
    }
  }
}
function hud() {
  const r = $('reloj');
  r.textContent = S.reloj ? hora(S.resta) : '';
  r.classList.toggle('poco', S.reloj && S.resta < 300);
  $('lugar').textContent = SALAS[salaDe(jugador.x, jugador.z)]?.n || '';
  refresca();
  if (S.reloj && S.resta > 598) avisados.clear();
  if (S.reloj) {
    for (const [m, t] of [
      [600, 'Quedan diez minutos.'],
      [300, 'Quedan cinco minutos.'],
      [60, 'Queda un minuto. Se oye un motor a lo lejos.'],
    ]) {
      if (S.resta <= m && S.resta > m - 5 && !avisados.has(m) && S.min * 60 > m + 30) {
        avisados.add(m);
        aviso(t, 5);
        sonido.toca('campana');
      }
    }
  }
  casa.cosas.aguja.rotation.z = S.reloj ? (S.resta / 3600) * Math.PI * 2 : 0.3;
  if (!foco && vivo()) {
    const h = apunta();
    $('mira').classList.toggle('on', !!h);
    $('accion').textContent = h ? h.z.txt : '';
  } else if (foco && !tactil) {
    const h = apunta(raton.x, raton.y);
    lienzo.style.cursor = h ? 'pointer' : '';
    $('accion').textContent = h ? h.z.txt : '';
  }
}
// el tiempo va por el reloj real; el anfitrión sigue contando aunque su pestaña esté detrás
let tReloj = performance.now();
let nEnv = 0;
setInterval(() => {
  const a = performance.now();
  const d = Math.min(5, (a - tReloj) / 1000);
  tReloj = a;
  if (modo !== 'juego') return;
  if (sala ? !sala.anfitrion : pausa || document.hidden) {
    if (sala && !S.fin) {
      S.usado += d;
      if (S.reloj) S.resta = Math.max(0, S.resta - d);
    }
    return;
  }
  reglas.pasa(S, d);
  if (S.fin === 'tarde') sala?.estado(S);
  else if (sala && ++nEnv % 12 === 0) sala.estado(S);
  if (++tSalva % 20 === 0) salva();
}, 250);
let tFin = 0;
function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (ms - ultimo) / 1000 || 0.016);
  const real = (ms - ultimo) / 1000;
  ultimo = ms;
  if (document.hidden || modo === 'menu' || montando) return;
  tiempo += dt;
  if (modo === 'juego' && !S.fin && real > 0.034 && real < 0.5) {
    if (++lentos > 150 && resolucion > 0.75) {
      lentos = 0;
      resolucion *= 0.8;
      ajustaTamano();
      if (resolucion < 1) guarda('lento', 1);
    }
  } else if (lentos > 0) {
    lentos -= 0.5;
  }
  if (!pausa) anda(dt);
  camara(dt);
  mecanismos.mueve(S, dt, tiempo, ui);
  for (const f of casa.anim) f(tiempo);
  for (const o of otros.values()) o.mueve(dt, tiempo);
  for (let i = marcas.length; i--;) {
    const m = marcas[i];
    m.t += dt;
    m.s.scale.setScalar(0.5 + 0.25 * Math.sin(m.t * 8));
    if (m.t > 6) {
      m.s.removeFromParent();
      marcas.splice(i, 1);
    }
  }
  if (modo === 'juego') {
    if ((proximoHud += dt) > 0.1) {
      proximoHud = 0;
      hud();
    }
    if (S.fin) {
      if ((tFin += dt) > (S.fin === 'libre' ? 3 : 0.3)) {
        tFin = 0;
        final();
      } else if (S.fin === 'libre' && foco && tFin > 0.9) {
        suelta();
      }
    } else {
      tFin = 0;
    }
    if (sala && (proximaPos += dt) > 0.11) {
      proximaPos = 0;
      const p = miPos();
      const k = p.join();
      if (k !== posAntes || ++cuenta % 20 === 0) {
        posAntes = k;
        sala.pos(p);
      }
    }
  }
  if (!pausa) sonido.lumbre?.(Math.max(0, 1 - Math.hypot(jugador.x + 9, jugador.z - 3.6) / 6));
  reparte(dt, tiempo);
  renderer.render(escena, cam);
}

// ---------- portada: la fachada de la casa, con una ventana para cada cosa ----------
for (const [i, k] of [
  ['mSolo', 'preso'],
  ['mCrea', 'grupo'],
  ['mEntra', 'puerta'],
  ['mPartidas', 'estante'],
  ['mComo', 'papel'],
  ['mAjustes', 'engranaje'],
  ['instalar', 'baja'],
])
  $(i).insertAdjacentHTML('afterbegin', DIBUJO(k));
function portada() {
  const n = ranuras.filter(Boolean).length;
  $('nPart').textContent = n ? `Partidas (${n})` : 'Partidas';
  $('mPartidas').classList.toggle('luz', n > 0);
}

// ---------- carga ----------
async function carga() {
  const paso = (t, v) => {
    $('estadoCarga').textContent = t;
    $('barra').style.width = v + '%';
    return new Promise(r => setTimeout(r, 0));
  };
  await paso('Encendiendo las velas', 4);
  await Promise.all([400, 600].map(p => document.fonts.load(`${p} 20px Grenze`, 'aé19'))).catch(() => {});
  const an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  ponAniso(an);
  const { pasos, salida } = crearTexturas(renderer, calidad.tex, an);
  for (let i = 0; i < pasos.length; i++) {
    pasos[i]();
    await paso('Barnizando la madera', 8 + (i / pasos.length) * 40);
  }
  ponTexturas(salida);
  {
    const e = new THREE.Scene();
    const b = (w, h, x, y, z, c, k) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    e.background = new THREE.Color(0x1a100a);
    b(2, 2, 3, 2, -3, 0xffa050, 9);
    b(1.2, 1.2, -4, 1, 2, 0xff8030, 8);
    b(1.5, 2.5, -2, 1.5, -4, 0x5080b0, 2.5);
    b(6, 6, 0, -4, 0, 0x4a2814, 0.6);
    b(3, 0.6, 0, 4, 1, 0xffd0a0, 5);
    const g = new THREE.PMREMGenerator(renderer);
    escena.environment = g.fromScene(e, 0.03).texture;
    escena.environmentIntensity = 0.42;
  }
  await paso('Colgando los cuadros', 55);
  casa = construye(escena);
  await paso('Cerrando las puertas', 78);
  await paso('Apagando la luz del pasillo', 90);
  cam.position.set(-9, 1.7, -2.4);
  cam.lookAt(-9, 1.2, 3);
  reparte(0.016, 0);
  try {
    await renderer.compileAsync(escena, cam);
  } catch {
    /* si no se puede preparar antes, se hace al dibujar */
  }
  alMenu();
  $('mCrea').hidden = $('mEntra').hidden = DENTRO;
  $('carga').hidden = true;
  requestAnimationFrame(cuadro);
  const c = limpia(url.get('sala'));
  if (c && !DENTRO) entrar(c);
}
if (url.has('prueba')) {
  window.__juego = {
    CORTE,
    get montando() {
      return montando;
    },
    get ranuras() {
      return ranuras;
    },
    sinPintar() {
      renderer.render = () => {
        escena.updateMatrixWorld();
        cam.updateMatrixWorld();
      };
    },
    get S() {
      return S;
    },
    set S(v) {
      S = v;
    },
    ju: jugador,
    ui,
    cam,
    R: reglas,
    ren: renderer,
    focos,
    get mec() {
      return mecanismos;
    },
    get casa() {
      return casa;
    },
    get modo() {
      return modo;
    },
    get foco() {
      return foco;
    },
    get sala() {
      return sala;
    },
    otros,
    actua,
    aplica: a => aplica(a, miNumero),
    juega,
    enfoca,
    suelta,
    apunta,
    salaDe,
    libre,
    THREE,
  };
}
carga().catch(e => {
  console.error(e);
  $('estadoCarga').textContent =
    'No se ha podido preparar el juego en este dispositivo. Recarga la página para intentarlo otra vez.';
});
