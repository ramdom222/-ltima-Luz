// Monta los puzles de una partida en las paredes que les han tocado, reparte lo suelto por la casa y pone las puertas.
// Se crea de nuevo para cada casa y `quita` lo recoge todo.
import * as THREE from '../three.module.min.js';
import { Lote, caja, cil, bola, aro, forma, lamina, resplandor } from './obra.js';
import { textura, simbolo, placa, planoFinca, azar, rayas } from './dibujos.js';
import { SOT, SALAS, murosCaso, marco, estanteria, tonel } from './mansion.js';
import { MEC, PIEZA, ruedas, mete, M, lerp } from './mecanismos.js';
import { emblema, pintaNota, TAM } from './papeles.js';
import * as R from './reglas.js';

const PI = Math.PI;
// Paredes: [x, z, giro]. La sala da la altura del suelo.
const PARED = {
  s1: [-2.2, 10, 0],
  s2: [-4, 10.95, PI / 2],
  s3: [4, 13.9, -PI / 2],
  v1: [-5, -3.6, PI / 2],
  v2: [-5, 2.5, PI / 2],
  v3: [5, 2.4, -PI / 2],
  v5: [-3, 4, PI],
  v6: [3, 4, PI],
  b1: [-5, -2.45, -PI / 2],
  b2: [-5, 2.45, -PI / 2],
  b3: [-13, 2.35, PI / 2],
  b4: [-13, -2.35, PI / 2],
  d1: [-9, -9.5, 0],
  d2: [-6, -6.8, -PI / 2],
  d3: [-12, -8.35, PI / 2],
  d4: [-7.2, -4, PI],
  k1: [8.3, -3.5, 0],
  k2: [11.1, 3.5, PI],
  k3: [5, 2.3, PI / 2],
  g1: [8.75, -9.5, 0],
  g2: [12, -6.4, -PI / 2],
  g3: [10.6, -9.5, 0],
  g4: [7.6, -3.5, PI],
};
// Sitios sueltos: [x, y, z, giro]. Los que empiezan por `p` en las reglas van colgados y el resto, apoyados.
const LUGAR = {
  ce1: [-1.5, SOT + 0.632, 18.42, PI],
  so1: [-3.3, SOT + 0.853, 12.22, PI / 2],
  so2: [-3.3, SOT + 0.853, 12.95, PI / 2],
  so3: [3.985, SOT + 1.5, 12.62, -PI / 2],
  so4: [-3.62, SOT + 1.003, 14.5, PI / 2],
  ve1: [4.7, 0.823, -3.87, -PI / 2],
  ve2: [4.7, 0.823, -2.96, -PI / 2],
  ve3: [-2.52, 1.56, -5.965, 0],
  bi1: [-12.3, 0.783, 0.2, PI / 2],
  bi2: [-9.23, 0.623, 0.75, PI],
  bi3: [-8.77, 0.623, 0.75, PI],
  bi4: [-8.6, 1.302, 3.7, PI],
  bi5: [-10.24, 0.505, 1.45, 2.25],
  de1: [-11.5, 0.783, -6.2, PI / 2],
  de2: [-11.5, 0.783, -6.65, PI / 2],
  de3: [-11.965, 1.62, -5, PI / 2],
  de4: [-10.66, 0.505, -6.6, -PI / 2],
  co1: [7.86, 0.803, -0.35, 0],
  co2: [8.42, 0.803, -0.35, 0],
  co3: [8.98, 0.803, -0.35, 0],
  co4: [5.025, 1.62, -2.42, PI / 2],
  co5: [7.38, 0.945, 3.12, PI],
  bo1: [6.2, 0.803, -8.72, PI / 2],
  bo2: [9, 1.55, -3.535, PI],
  bo3: [6.2, 0.815, -6.43, PI / 2],
  bo4: [6.2, 0.815, -4.59, PI / 2],
};
const RAYAS = [
  [2.19, SOT + 1.5, 17.7, 0, -PI / 2, 0.7],
  [-0.2, SOT + 1.35, 18.99, 0, PI, 0.72],
  [-2.99, SOT + 1.4, 16.2, 0, PI / 2, 0.66],
  [0.55, SOT + 0.006, 16.9, -PI / 2, 0, 0.74],
  [-2.99, SOT + 1.5, 17.4, 0, PI / 2, 0.68],
  [0.95, SOT + 1.5, 18.99, 0, PI, 0.68],
];
const chapita = (k, t = 0.15, f = '#c4a468') =>
  lamina(
    t,
    t,
    textura(160, 160, (c, w) => {
      c.fillStyle = f;
      c.fillRect(0, 0, w, w);
      c.strokeStyle = '#6a4a1c';
      c.lineWidth = 6;
      c.strokeRect(5, 5, w - 10, w - 10);
      emblema(c, k, w / 2, w * 0.52, w * 0.32, k === 'racimo' ? '#3a1030' : '#24140a');
    }),
    { rug: 0.5, metal: 0.2 },
  );

export function crea(esc, casa, caso) {
  const zonas = [];
  const puz = {};
  const mueven = [];
  const oyen = [];
  const mundo = new THREE.Group();
  const invis = new THREE.MeshBasicMaterial({ visible: false });
  const papeles = {};
  murosCaso.length = 0;
  esc.add(mundo);
  // zona que se puede tocar: `de` es el puzle que hay que estar mirando, o null si se toca andando
  const zona = (pa, de, w, h, d, x, y, z, acc, txt, si) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), invis);
    m.position.set(x, y, z);
    pa.add(m);
    const o = { m, de, acc, txt, si: si || (() => true) };
    m.userData.zona = o;
    zonas.push(o);
    return o;
  };
  const grupo = (x, y, z, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    mundo.add(g);
    return g;
  };
  const cadaVez = f => mueven.push(f);
  const nuevoP = (id, g, w, h, d, txt, extra = {}) => {
    puz[id] = { id, g, w, h, d, ...extra };
    const z = extra.zona || [w, h];
    zona(g, null, z[0], z[1], 0.3, 0, extra.cy || 0, 0.1, () => ({ enfoca: id }), txt, extra.si);
    return puz[id];
  };
  function media(k, r = 0.1) {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, k ? -PI / 2 : PI / 2, k ? PI / 2 : PI * 1.5);
    s.closePath();
    const o = M([forma(s, 0.014, k ? 'plata' : 'laton')]);
    const e = new THREE.Group();
    e.add(o);
    const t = lamina(
      r * 0.92,
      r * 0.92,
      textura(128, 128, (c, w, h) => simbolo(c, k ? 'luna' : 'sol', w / 2, h / 2, w * 0.44, '#1a0e04')),
      { alfa: true, rug: 0.6 },
    );
    mete(e, t, (k ? 1 : -1) * r * 0.46, 0, 0.018);
    return e;
  }

  // ---------- cosas y papeles ----------
  // Las cosas se construyen apoyadas en y = 0; colgadas o en un cajón se inclinan hacia quien mira.
  const tumbado = (o, y = 0.012) => {
    const g = new THREE.Group();
    o.rotation.x = -PI / 2;
    o.position.y = y;
    g.add(o);
    return g;
  };
  const COSA = {
    manivela: () =>
      tumbado(
        M(
          [cil(0.016, 0.016, 0.2, 'hierro', 0xffffff, 10), 0, 0, 0.015, 0, 0, PI / 2],
          [cil(0.014, 0.014, 0.09, 'hierro', 0xffffff, 10), 0.1, 0, 0.05, PI / 2],
          [caja(0.03, 0.03, 0.08, 'hierro'), -0.1, 0, 0.03],
        ),
      ),
    tirador: () =>
      tumbado(
        M(
          [cil(0.012, 0.012, 0.16, 'laton', 0xffffff, 12), 0, 0, 0.05, 0, 0, PI / 2],
          [cil(0.01, 0.01, 0.05, 'laton'), -0.07, 0, 0.025, PI / 2],
          [cil(0.01, 0.01, 0.05, 'laton'), 0.07, 0, 0.025, PI / 2],
        ),
      ),
    racimo: () =>
      tumbado(
        M(
          [aro(0.035, 0.008, 'cobre'), 0, 0.06, 0.01],
          [cil(0.008, 0.008, 0.13, 'cobre', 0xffffff, 10), 0, -0.035, 0.01],
          [caja(0.04, 0.014, 0.012, 'cobre'), 0.022, -0.09, 0.01],
        ),
      ),
    sol: () => tumbado(media(0)),
    luna: () => tumbado(media(1)),
    placa: () =>
      tumbado(
        lamina(
          0.3,
          0.22,
          textura(600, 440, (c, w, h) => placa(c, w, h, caso.placa)),
          { rug: 0.4, metal: 0.5 },
        ),
      ),
    plano: () =>
      tumbado(
        lamina(
          0.32,
          0.32,
          textura(512, 512, (c, w) => planoFinca(c, w, caso.ruta, caso.otros)),
          { rug: 0.9, brillo: 0.1 },
        ),
      ),
  };
  const pieza = q => {
    if (q.nota) {
      const [w, h] = TAM(q.id);
      const k = q.fija ? 0.2 : 0.36;
      const o = lamina(
        k,
        (k * h) / w,
        textura(w, h, (c, a, b) => pintaNota(c, a, b, q.id, caso)),
        { rug: 0.95, brillo: 0.08 },
      );
      papeles[q.id] = o;
      return tumbado(o, 0.006);
    }
    const g = q.de ? PIEZA[q.de](caso.P[q.de].p, q.i) : COSA[q.id]();
    const k = q.de || q.id;
    const o = new THREE.Group();
    o.add(g);
    if (k !== 'sol' && k !== 'luna' && k !== 'placa' && k !== 'plano') {
      const e = chapita(k, 0.075);
      e.rotation.x = -PI / 2;
      o.add(mete(new THREE.Group(), e, 0.14, 0.004, 0.09));
    }
    return o;
  };
  const coloca = (id, pa, x, y, z, ry, modo) => {
    // modo: 'mesa', 'pared' o 'cajon'
    const q = caso.cosas[id];
    const o = new THREE.Group();
    const g = pieza(q);
    o.add(g);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    if (modo === 'pared') g.rotation.x = PI / 2;
    else if (modo === 'cajon') g.rotation.x = 0.75;
    pa.add(o);
    const si = S => R.alcanza(S, id) && (!!q.nota || !S.objetos[id]);
    let v = null;
    if (q.nota) {
      zona(
        o,
        null,
        modo === 'pared' ? 0.5 : 0.42,
        modo === 'pared' ? 0.6 : 0.24,
        modo === 'pared' ? 0.14 : 0.46,
        0,
        modo === 'mesa' ? 0.04 : 0.02,
        0,
        () => ({ nota: id }),
        'Leer: ' + q.n,
        si,
      );
    } else {
      const s = resplandor(0xffdf9a, 0.32, 0.5);
      mete(o, s, 0, 0.07, 0.05);
      cadaVez((S, dt, T) => {
        s.material.opacity = 0.28 + 0.22 * Math.sin(T * 3 + x * 9);
      });
      zona(o, null, 0.36, 0.34, 0.36, 0, 0.1, 0, () => ({ t: 'coge', i: id }), 'Coger: ' + q.n.toLowerCase(), si);
    }
    cadaVez(S => {
      v = si(S);
      o.visible = q.nota && !caso.loc[id].cajon ? true : caso.loc[id].cajon ? v : !S.objetos[id];
    });
  };
  for (const id in caso.loc) {
    const l = caso.loc[id];
    if (!l.sitio) continue;
    const [x, y, z, a] = LUGAR[l.sitio];
    coloca(id, mundo, x, y, z, a, R.SITIOS[l.sitio][1] === 'p' ? 'pared' : 'mesa');
  }

  // ---------- celda ----------
  {
    const c = caso.celda;
    Object.entries(c.rayas).forEach(([k, n], i) => {
      const [x, y, z, rx, ry, w] = RAYAS[c.sitio[i]];
      const o = lamina(
        w,
        w * 1.15,
        textura(384, 440, (q, W, H) => rayas(q, W, H, n, k)),
        { alfa: true, rug: 1 },
      );
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, 0);
      o.renderOrder = 1;
      mundo.add(o);
    });
    const p = grupo(-0.2, SOT, 15);
    const l = new Lote();
    for (let i = 0; i < 5; i++) l.pon(cil(0.017, 0.017, 2.14, 'hierro', 0xffffff, 8), 0.1 + i * 0.2, 1.09, 0);
    for (const y of [0.1, 1.1, 2.08]) l.pon(caja(0.98, 0.06, 0.04, 'hierro'), 0.5, y, 0);
    p.add(l.malla());
    const g = new THREE.Group();
    g.position.set(0.5, 1.2, 0.07);
    p.add(g);
    g.add(
      M(
        [caja(0.44, 0.3, 0.06, 'laton', 0xb09468, 0.012), 0, 0, 0],
        [aro(0.09, 0.017, 'hierro', 0xffffff, PI), -0.1, 0.15, 0],
        [aro(0.09, 0.017, 'hierro', 0xffffff, PI), 0.1, 0.15, 0],
      ),
    );
    const xs = [-0.15, -0.05, 0.05, 0.15];
    mete(
      g,
      lamina(
        0.42,
        0.1,
        textura(840, 200, (q, w, h) => {
          q.fillStyle = '#a5844e';
          q.fillRect(0, 0, w, h);
          c.orden.forEach((k, i) => simbolo(q, k, w / 2 + xs[i] * 2000, h * 0.5, 74, '#1d1006'));
        }),
        { rug: 0.5, metal: 0.4 },
      ),
      0,
      0.094,
      0.032,
    );
    ruedas(
      g,
      (...a) => zona(a[0], 'celda', ...a.slice(1)),
      cadaVez,
      (i, j) => ({ t: 'celda', i, j }),
      S => S.celda,
      xs,
      -0.04,
      0.03,
      0.052,
      0.072,
    );
    nuevoP('celda', g, 0.5, 0.46, 0.1, 'Mirar el candado', { si: S => !S.hecho.celda, zona: [0.95, 1.2] });
    cadaVez((S, dt) => {
      p.rotation.y = lerp(p.rotation.y, S.hecho.celda ? 1.75 : 0, dt * 2.2);
    });
  }
  // ---------- las tres puertas ----------
  const abre = (pa, k, w, h, d, x, y, z, txt) =>
    zona(
      pa,
      null,
      w,
      h,
      d,
      x,
      y,
      z,
      S => (S.objetos[R.PUERTAS[k].cosa] === 1 ? { t: 'abre', i: k } : { di: R.PUERTAS[k].no, son: 'no' }),
      txt,
      S => !!S.hecho.celda && !R.abierta(S, k),
    );
  {
    const p = grupo(0, SOT, 9.95);
    p.add(
      M(
        [caja(1.2, 2.2, 0.07, 'hierro', 0xc0b0a0), 0, 1.1, 0],
        ...[0.35, 1.1, 1.85].map(y => [caja(1.1, 0.1, 0.1, 'hierro', 0x8a8078), 0, y, 0.01]),
        ...[-0.5, -0.17, 0.17, 0.5].flatMap(x => [0.35, 1.1, 1.85].map(y => [bola(0.02, 'hierro', 0xffffff, 8), x, y, 0.065])),
        [cil(0.04, 0.04, 0.03, 'laton', 0xffffff, 16), 0.4, 1.28, 0.05, PI / 2],
        [caja(0.03, 0.03, 0.01, 'negro'), 0.4, 1.28, 0.068],
      ),
    );
    mete(p, chapita('manivela', 0.16), 0.4, 1.5, 0.045);
    abre(p, 'hierro', 1.2, 2.2, 0.2, 0, 1.1, 0, 'Abrir la puerta de hierro');
    cadaVez((S, dt) => {
      p.position.x = lerp(p.position.x, R.abierta(S, 'hierro') ? 1.25 : 0, dt * 1.6);
    });
  }
  {
    const p = grupo(-9, 0, -3.97);
    p.add(estanteria(1.5, 2.45, 31).malla());
    p.add(M([caja(0.2, 0.34, 0.03, 'madera', 0xb08c78, 0.006), 0.58, 1.32, 0.335]));
    mete(p, chapita('tirador', 0.15), 0.58, 1.4, 0.352);
    const h = [-0.03, 0.03].map(x =>
      mete(p, M([cil(0.009, 0.009, 0.01, 'negro', 0xffffff, 10), 0, 0, 0, PI / 2]), 0.58 + x, 1.24, 0.352),
    );
    const t = COSA.tirador();
    t.rotation.x = PI / 2;
    mete(p, t, 0.58, 1.24, 0.34);
    abre(p, 'estante', 1.5, 2.3, 0.2, 0, 1.2, 0.25, 'Empujar la estantería');
    cadaVez((S, dt) => {
      const v = R.abierta(S, 'estante');
      t.visible = v;
      h.forEach(o => (o.visible = !v));
      p.position.x = lerp(p.position.x, v ? -10.47 : -9, dt * 1.3);
    });
    murosCaso.push(
      [-9.75, -8.25, -4, -3.6, S => !R.abierta(S, 'estante')],
      [-11.25, -9.7, -4, -3.6, S => R.abierta(S, 'estante')],
    );
  }
  {
    const p = grupo(9.85, 0, -3.47);
    const l = new Lote();
    for (let i = 0; i < 5; i++) l.pon(caja(0.218, 2.1, 0.06, 'madera', 0xa88a74, 0.004), 0.11 + i * 0.22, 1.05, 0);
    for (const y of [0.35, 1.75]) l.pon(caja(1.05, 0.1, 0.02, 'hierro'), 0.55, y, 0.04);
    l.pon(caja(0.12, 0.2, 0.02, 'laton', 0xffffff, 0.006), 0.95, 1.05, 0.04).pon(aro(0.04, 0.008, 'laton'), 0.95, 1.02, 0.06);
    p.add(l.malla());
    mete(p, chapita('racimo', 0.16), 0.9, 1.32, 0.042);
    abre(p, 'bodega', 1.1, 2.1, 0.2, 0.55, 1.05, 0.05, 'Abrir la puerta de la bodega');
    cadaVez((S, dt) => {
      p.rotation.y = lerp(p.rotation.y, R.abierta(S, 'bodega') ? 2.8 : 0, dt * 2);
    });
  }

  // ---------- los puzles, cada uno en su pared ----------
  const MAD = { sotano: 0x8a8078, cocina: 0x9aa088, bodega: 0x8a7460 };
  for (const id of caso.orden) {
    const q = caso.P[id];
    const suelto = q.puesto === 'k4';
    const Y = SALAS[q.sala].y;
    const [x, z, ry] = suelto ? [12.4, 0, -PI / 2] : PARED[q.puesto];
    const g = grupo(x + (suelto ? 0 : Math.sin(ry) * 0.1), Y + (suelto ? 1.25 : 1.47), z + (suelto ? 0 : Math.cos(ry) * 0.1), ry);
    const t = MAD[q.sala] || 0xb08c78;
    const on = [];
    const K = {
      mundo,
      tiene: (S, i) => !!S.objetos[`${id}.p${i}`],
      mira: u => u.foco === id,
      cada: f => on.push(f),
      efecto: f => oyen.push([id, f]),
      zona: (pa, w, h, d, a, b, c, acc, txt, si, libre) =>
        zona(
          pa,
          libre ? null : id,
          w,
          h,
          d,
          a,
          b,
          c,
          (S, ui, p) => {
            const r = acc(S, ui, p);
            return r?.a ? { t: 'm', k: id, a: r.a } : r;
          },
          txt,
          S => !S.hecho[id] && R.entra(S, q.sala) && (!si || si(S)),
        ),
    };
    if (!suelto) {
      const l = new Lote();
      l.pon(caja(1.24, 1.04, 0.05, 'madera', 0x7a5e50), 0, 0, -0.026);
      for (const [w, h, a, b] of [
        [1.32, 0.06, 0, 0.54],
        [1.32, 0.06, 0, -0.54],
        [0.06, 1.14, 0.64, 0],
        [0.06, 1.14, -0.64, 0],
      ])
        l.pon(caja(w, h, 0.12, 'madera', t, 0.01), a, b, 0);
      l.pon(caja(0.3, 0.2, 0.05, 'madera', t, 0.01), 0, 0.65, 0).pon(caja(0.92, 0.24, 0.16, 'madera', t, 0.01), 0, -0.69, -0.01);
      g.add(l.malla());
      mete(g, chapita(id, 0.16), 0, 0.66, 0.027);
    }
    const r = MEC[id](g, q.p, K) || {};
    cadaVez((S, dt, T, ui) => {
      const e = S.e[id];
      if (e) for (const f of on) f(e, dt, T, ui, S);
    });
    let an = r.ancla;
    if (!an) {
      const c = new THREE.Group();
      c.position.set(0, -0.69, 0);
      g.add(c);
      c.add(
        M(
          [caja(0.86, 0.18, 0.02, 'madera', 0xc8a890, 0.006), 0, 0, 0.08],
          [caja(0.82, 0.012, 0.22, 'madera', 0x8a6a5a), 0, -0.08, -0.03],
          [caja(0.012, 0.1, 0.22, 'madera', 0x8a6a5a), -0.41, -0.03, -0.03],
          [caja(0.012, 0.1, 0.22, 'madera', 0x8a6a5a), 0.41, -0.03, -0.03],
          [bola(0.02, 'laton'), 0, 0, 0.11],
        ),
      );
      an = new THREE.Group();
      mete(c, an, 0, -0.04, -0.03);
      cadaVez((S, dt) => {
        c.position.z = lerp(c.position.z, S.hecho[id] ? 0.24 : 0, dt * 2.6);
      });
      zona(
        g,
        id,
        0.86,
        0.18,
        0.05,
        0,
        -0.69,
        0.09,
        () => ({ di: 'El cajón está cerrado. Lo sujeta el mecanismo de arriba.', son: 'no' }),
        'Cajón',
        S => !S.hecho[id],
      );
    }
    (caso.premio[id] || []).forEach((k, i, l) => coloca(k, an, (i - (l.length - 1) / 2) * 0.36, 0, 0.02, 0, 'cajon'));
    nuevoP(id, g, r.w || 1.36, r.h || 1.24, r.d || 0.12, 'Mirar: ' + q.n.toLowerCase(), {
      cy: r.cy || 0.04,
      si: S => !S.hecho[id] && R.entra(S, q.sala),
    });
  }
  // el contrapeso, solo si hay montaplatos
  if (caso.P.tarros) {
    const c = grupo(5.12, 0, -1.5, PI / 2);
    c.add(
      M(
        [cil(0.012, 0.012, 1.35, 'madera', 0xd0b890, 8), 0, 2.3, 0.06],
        [cil(0.13, 0.14, 0.32, 'hierro', 0xffffff, 26), 0, 1.41, 0.06],
        [cil(0.04, 0.1, 0.1, 'hierro', 0xffffff, 20), 0, 1.61, 0.06],
        [aro(0.09, 0.02, 'laton'), 0, 2.98, 0.06],
      ),
    );
    const cu = M(
      [cil(0.01, 0.01, 7.2, 'madera', 0xd0b890, 6), 8.76, 3.05, -1.5, 0, 0, PI / 2],
      [aro(0.07, 0.018, 'laton'), 12.36, 3, -0.345],
      [cil(0.01, 0.01, 1.16, 'madera', 0xd0b890, 6), 12.36, 3.05, -0.92, PI / 2],
      [cil(0.01, 0.01, 1.35, 'madera', 0xd0b890, 6), 12.36, 2.33, -0.345],
    );
    cu.children.forEach(o => (o.castShadow = false));
    mundo.add(cu);
    coloca('tarros.n0', c, 0, 1.42, 0.206, 0, 'pared');
  }
  // cuadros en las paredes que quedan libres
  {
    const r = azar((caso.sem % 9973) + 5);
    const usa = new Set(caso.orden.map(k => caso.P[k].puesto));
    for (const k in PARED) {
      if (usa.has(k) || !/^[vbd]/.test(k)) continue;
      const [x, z, ry] = PARED[k];
      const w = 0.8 + r() * 0.5;
      const m = marco(w, w * (0.7 + r() * 0.5), 1 + ((r() * 40) | 0));
      m.position.set(x + Math.sin(ry) * 0.035, 2.02, z + Math.cos(ry) * 0.035);
      m.rotation.y = ry;
      mundo.add(m);
    }
  }
  // toneles de la bodega
  {
    const l = new Lote();
    for (let i = 0; i < 4; i++)
      for (const x of [0.03, 0.72]) l.pon(caja(0.08, 0.06, 0.56, 'madera', 0x6a5648), 5.85 + x, 0.03, -7.35 + i * 0.92);
    mundo.add(l.malla());
    for (let i = 0; i < 4; i++) {
      const b = tonel().malla();
      b.rotation.z = -PI / 2;
      b.position.set(5.72, 0.44, -7.35 + i * 0.92);
      mundo.add(b);
    }
  }

  // ---------- puerta principal ----------
  {
    const id = 'puerta';
    const PORM = 'Las ruedas no giran. Encima hay un hueco redondo partido en dos, con un sol y una luna.';
    const H = 2.9;
    const w = 1.12;
    const hojas = [-1, 1].map(s => {
      const p = grupo(s * w, 0, -5.94);
      const l = new Lote();
      l.pon(caja(w, H, 0.09, 'madera', 0xa07a64), (-s * w) / 2, H / 2, 0);
      for (const [y, h] of [
        [0.5, 0.62],
        [1.4, 0.8],
        [2.35, 0.72],
      ]) {
        l.pon(caja(w - 0.3, h, 0.03, 'madera', 0x7a5a4a, 0.012), (-s * w) / 2, y, 0.045);
        for (const [a, b, c, d] of [
          [w - 0.24, 0.04, 0, h / 2],
          [w - 0.24, 0.04, 0, -h / 2],
          [0.04, h, (w - 0.28) / 2, 0],
          [0.04, h, -(w - 0.28) / 2, 0],
        ])
          l.pon(caja(a, b, 0.05, 'madera', 0xc09a84, 0.008), (-s * w) / 2 + c, y + d, 0.05);
      }
      for (const y of [0.12, 1.02, 1.9, 2.8])
        for (let i = 0; i < 5; i++) l.pon(bola(0.02, 'hierro', 0xffffff, 8), -s * (0.12 + i * 0.22), y, 0.05);
      p.add(l.malla());
      return p;
    });
    mundo.add(
      (() => {
        const l = new Lote();
        for (const s of [-1, 1]) {
          l.pon(caja(0.24, H + 0.1, 0.16, 'madera', 0xb08a76, 0.02), s * (w + 0.12), H / 2, -5.93).pon(
            caja(0.3, 0.3, 0.2, 'madera', 0xa08070, 0.02),
            s * (w + 0.12),
            0.15,
            -5.92,
          );
        }
        l.pon(caja(2 * w + 0.7, 0.28, 0.2, 'madera', 0xb08a76, 0.03), 0, H + 0.14, -5.92).pon(
          caja(2 * w + 0.9, 0.08, 0.28, 'madera', 0xa07c68, 0.02),
          0,
          H + 0.3,
          -5.9,
        );
        return l.malla();
      })(),
    );
    const fu = lamina(
      0.9,
      0.2,
      textura(720, 160, (c, W, h) => {
        simbolo(c, 'sol', W * 0.2, h / 2, 56, '#e8c47a');
        simbolo(c, 'luna', W * 0.8, h / 2, 56, '#d8dce4');
        c.fillStyle = '#c4a468';
        c.fillRect(W * 0.32, h / 2 - 3, W * 0.36, 6);
      }),
      { alfa: true },
    );
    mete(mundo, fu, 0, H + 0.14, -5.815);
    const cielo = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * w, H),
      new THREE.MeshBasicMaterial({
        map: textura(256, 330, (c, W, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#24405e');
          g.addColorStop(0.7, '#8aa8bc');
          g.addColorStop(1, '#46585e');
          c.fillStyle = g;
          c.fillRect(0, 0, W, h);
          c.fillStyle = '#e8f0f4';
          c.beginPath();
          c.arc(W * 0.6, h * 0.26, 20, 0, 7);
          c.fill();
          c.fillStyle = '#1c2a2c';
          for (let i = 0; i < 9; i++) {
            c.beginPath();
            c.arc(i * 32, h * 0.74 + (i % 3) * 8, 26, 0, 7);
            c.fill();
          }
          c.fillRect(0, h * 0.78, W, h);
          c.fillStyle = '#9a9a88';
          c.beginPath();
          c.moveTo(W * 0.3, h);
          c.lineTo(W * 0.46, h * 0.76);
          c.lineTo(W * 0.56, h * 0.76);
          c.lineTo(W * 0.74, h);
          c.fill();
        }),
      }),
    );
    mete(mundo, cielo, 0, H / 2, -5.992);
    const sal = resplandor(0xb8d8f0, 6, 0);
    mete(mundo, sal, 0, 1.6, -5.6);
    const g = new THREE.Group();
    g.position.set(-w, 1.42, 0.06);
    hojas[1].add(g);
    const l = new Lote();
    l.pon(caja(1, 1.02, 0.04, 'hierro', 0xd0b898, 0.012), 0, 0, 0);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      l.pon(bola(0.022, 'laton', 0xffffff, 12), a * 0.45, b * 0.46, 0.02);
    l.pon(aro(0.15, 0.016, 'laton'), 0, 0.31, 0.025).pon(cil(0.146, 0.146, 0.01, 'negro', 0xffffff, 40), 0, 0.31, 0.017, PI / 2);
    g.add(l.malla());
    mete(
      g,
      lamina(
        0.28,
        0.28,
        textura(280, 280, c => {
          c.strokeStyle = 'rgba(210,180,110,.8)';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(140, 8);
          c.lineTo(140, 272);
          c.stroke();
          simbolo(c, 'sol', 76, 140, 44, 'rgba(210,180,110,.75)');
          simbolo(c, 'luna', 206, 140, 44, 'rgba(210,210,220,.75)');
        }),
        { alfa: true },
      ),
      0,
      0.31,
      0.0245,
    );
    const ms = [0, 1].map(k => {
      const m = media(k, 0.14);
      mete(g, m, 0, 0.31, 0.024);
      return m;
    });
    for (const k of [0, 1]) {
      zona(
        g,
        id,
        0.15,
        0.32,
        0.06,
        k ? 0.08 : -0.08,
        0.31,
        0.04,
        S =>
          S.medalla[k]
            ? { di: 'Esta mitad ya está puesta.' }
            : S.objetos[k ? 'luna' : 'sol']
              ? { t: 'medalla', i: k }
              : { di: PORM, son: 'no' },
        k ? 'Hueco de la luna' : 'Hueco del sol',
      );
    }
    const xs = [-0.27, -0.09, 0.09, 0.27];
    mete(
      g,
      lamina(
        0.94,
        0.16,
        textura(940, 160, (c, W, h) => {
          c.fillStyle = '#c4a468';
          c.fillRect(0, 0, W, h);
          const y = h * 0.5;
          c.strokeStyle = '#a3251a';
          c.lineWidth = 11;
          c.beginPath();
          c.moveTo(70, y);
          c.bezierCurveTo(140, y - 70, 180, y + 60, 200, y);
          for (let i = 0; i < 4; i++) {
            const x = W / 2 + xs[i] * 1000;
            c.lineTo(x, y + (i % 2 ? 22 : -22));
          }
          c.lineTo(W - 70, y);
          c.stroke();
          c.fillStyle = '#2a180a';
          c.beginPath();
          c.moveTo(14, y + 6);
          c.lineTo(46, y - 36);
          c.lineTo(78, y + 6);
          c.fill();
          c.fillRect(24, y + 6, 44, 34);
          c.lineWidth = 7;
          c.strokeStyle = '#2a180a';
          c.beginPath();
          for (let i = 0; i < 4; i++) {
            const x = W - 76 + i * 20;
            c.moveTo(x, y - 36);
            c.lineTo(x, y + 40);
          }
          c.moveTo(W - 84, y);
          c.lineTo(W - 8, y);
          c.stroke();
          for (let i = 0; i < 4; i++) {
            const x = W / 2 + xs[i] * 1000;
            c.fillStyle = '#ecd9a4';
            c.strokeStyle = '#2a180a';
            c.lineWidth = 5;
            c.beginPath();
            c.arc(x, y + (i % 2 ? 22 : -22), 26, 0, 7);
            c.fill();
            c.stroke();
          }
        }),
        { rug: 0.5, metal: 0.2 },
      ),
      0,
      0.06,
      0.024,
    );
    ruedas(
      g,
      (...a) => zona(a[0], id, ...a.slice(1)),
      cadaVez,
      (i, j) => ({ t: 'puerta', i, j }),
      S => S.puerta,
      xs,
      -0.17,
      0.035,
      0.078,
      0.105,
    );
    const re = M(...xs.map(x => [caja(0.14, 0.24, 0.02, 'hierro', 0xffffff, 0.004), x, -0.17, 0.145]));
    g.add(re);
    zona(
      g,
      id,
      0.8,
      0.3,
      0.03,
      0,
      -0.17,
      0.17,
      () => ({ di: PORM, son: 'no' }),
      'Ruedas',
      S => !(S.medalla[0] && S.medalla[1]),
    );
    const pal = new THREE.Group();
    pal.add(M([caja(0.4, 0.045, 0.03, 'laton', 0xffffff, 0.01)], [bola(0.035, 'laton'), 0.2, 0, 0.015]));
    mete(g, pal, 0, -0.41, 0.05);
    zona(
      g,
      id,
      0.6,
      0.14,
      0.1,
      0,
      -0.41,
      0.06,
      S => (S.medalla[0] && S.medalla[1] ? { t: 'tira' } : { di: PORM, son: 'no' }),
      'Tirar de la palanca',
    );
    cadaVez((S, dt) => {
      ms.forEach((m, k) => (m.visible = !!S.medalla[k]));
      re.position.y = lerp(re.position.y, S.medalla[0] && S.medalla[1] ? -0.6 : 0, dt * 2);
      re.visible = re.position.y > -0.3;
      const a = S.hecho.puerta ? 1.35 : 0;
      hojas.forEach((h, i) => {
        h.rotation.y = lerp(h.rotation.y, i ? -a : a, dt * 1.1);
      });
      pal.rotation.z = lerp(pal.rotation.z, S.hecho.puerta ? -0.5 : 0, dt * 4);
      sal.material.opacity = lerp(sal.material.opacity, S.hecho.puerta ? 0.8 : 0, dt);
    });
    nuevoP(id, g, 1.02, 1.06, 0.1, 'Mirar el cierre de la puerta principal', { si: S => !S.hecho.puerta, zona: [1.6, 2] });
  }
  mundo.updateMatrixWorld(true);
  const quita = () => {
    mundo.removeFromParent();
    murosCaso.length = 0;
    mundo.traverse(o => {
      o.geometry?.dispose?.();
      if (o.isInstancedMesh) o.dispose();
      const m = o.material;
      if (!m || m.userData.comun || (o.isSprite && !m.dispose)) return;
      if (!o.isSprite) for (const k of ['map', 'emissiveMap']) m[k]?.dispose();
      m.dispose();
    });
  };
  return {
    zonas,
    puz,
    papeles,
    caso,
    quita,
    efecto: r => {
      for (const [k, f] of oyen) if (r.k === k) f(r);
    },
    mueve: (S, dt, T, ui) => {
      for (const f of mueven) f(S, dt, T, ui);
    },
  };
}
