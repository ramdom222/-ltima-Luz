// La mansión: salas, paredes con huecos, muebles, luces y por dónde se puede andar.
import * as THREE from '../three.module.min.js';
import { Lote, caja, cil, bola, aro, torno, pano, lamina, brilla, resplandor } from './obra.js';
import { textura, cuadro, azar, simbolo } from './dibujos.js';
import { abierta } from './reglas.js';

export const SOT = -3.2;
export const SALAS = {
  celda: { n: 'Celda', x: [-3, 2.2], z: [15, 19], y: SOT, h: 2.6, pared: 'piedra', suelo: 'losa', techo: 'cal', tono: 0xb0aaa0 },
  sotano: { n: 'Sótano', x: [-4, 4], z: [10, 15], y: SOT, h: 2.6, pared: 'piedra', suelo: 'losa', techo: 'cal', tono: 0xc0b8aa },
  escalera: { n: 'Escalera', x: [-1, 1], z: [4, 10], y: SOT, h: 6.1, pared: 'piedra', techo: 'cal', tono: 0xb8b0a4 },
  vestibulo: {
    n: 'Vestíbulo',
    x: [-5, 5],
    z: [-6, 4],
    y: 0,
    h: 5,
    pared: 'damasco',
    suelo: 'parquet',
    techo: 'cal',
    zocalo: 1.15,
    tonoPared: 0xc83a34,
  },
  biblioteca: {
    n: 'Biblioteca',
    x: [-13, -5],
    z: [-4, 4],
    y: 0,
    h: 3.9,
    pared: 'damasco',
    suelo: 'parquet',
    techo: 'cal',
    zocalo: 1.05,
    tonoPared: 0x6f9c72,
  },
  despacho: {
    n: 'Despacho',
    x: [-12, -6],
    z: [-9.5, -4],
    y: 0,
    h: 3.1,
    pared: 'damasco',
    suelo: 'parquet',
    techo: 'cal',
    zocalo: 1.05,
    tonoPared: 0x6888ba,
  },
  cocina: { n: 'Cocina', x: [5, 12.5], z: [-3.5, 3.5], y: 0, h: 3.1, pared: 'azulejo', suelo: 'damero', techo: 'cal' },
  bodega: {
    n: 'Bodega',
    x: [5.6, 12],
    z: [-9.5, -3.5],
    y: 0,
    h: 2.7,
    pared: 'piedra',
    suelo: 'losa',
    techo: 'cal',
    tono: 0xc4b49c,
  },
};
// Huecos: [sala A, lado de A, sala B, lado de B, eje, posición de la línea, centro, ancho, alto, condición]
const HUECOS = [
  ['celda', 'n', 'sotano', 's', 'z', 15, -0.4, 3.4, 2.2, s => s.hecho.celda, [0.3, 1]],
  ['sotano', 'n', 'escalera', 's', 'z', 10, 0, 1.1, 2.15, s => abierta(s, 'hierro')],
  ['escalera', 'n', 'vestibulo', 's', 'z', 4, 0, 1.4, 2.4],
  ['vestibulo', 'o', 'biblioteca', 'e', 'x', -5, 0, 1.5, 2.5],
  ['vestibulo', 'e', 'cocina', 'o', 'x', 5, 0, 1.2, 2.25],
  ['biblioteca', 'n', 'despacho', 's', 'z', -4, -9, 1.2, 2.1, s => abierta(s, 'estante')],
  ['cocina', 'n', 'bodega', 's', 'z', -3.5, 10.4, 1.1, 2.1, s => abierta(s, 'bodega')],
];
export const R = 0.28;
export function alturaSuelo(x, z) {
  return z >= 10 ? SOT : z > 4 ? (SOT * (z - 4)) / 6 : 0;
}
export function salaDe(x, z) {
  for (const k in SALAS) {
    const s = SALAS[k];
    if (x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1]) return k;
  }
  return '';
}
const muros = [];
export const murosCaso = []; // muebles que cortan el paso: [x0, x1, z0, z1]. Los segundos dependen de la partida
export function libre(x, z, s) {
  let ok = false;
  for (const k in SALAS) {
    const q = SALAS[k];
    if (x > q.x[0] + R && x < q.x[1] - R && z > q.z[0] + R && z < q.z[1] - R) {
      ok = true;
      break;
    }
  }
  if (!ok) {
    for (const [, , , , eje, pos, c, w, , cond, paso] of HUECOS) {
      if (cond && !cond(s)) continue;
      const [cc, ww] = paso || [c, w];
      const a = eje === 'z' ? x : z;
      const b = eje === 'z' ? z : x;
      if (Math.abs(a - cc) < ww / 2 - R * 0.8 && Math.abs(b - pos) < R + 0.12) {
        ok = true;
        break;
      }
    }
  }
  const toca = m => (!m[4] || m[4](s)) && x > m[0] - R && x < m[1] + R && z > m[2] - R && z < m[3] + R;
  return ok && !muros.some(toca) && !murosCaso.some(toca);
}
const topa = (x0, x1, z0, z1) => muros.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);

function levanta(k) {
  const s = SALAS[k];
  const l = new Lote();
  const W = s.x[1] - s.x[0];
  const D = s.z[1] - s.z[0];
  const cx = (s.x[0] + s.x[1]) / 2;
  const cz = (s.z[0] + s.z[1]) / 2;
  const tono = s.tono || 0xffffff;
  const tp = s.tonoPared || tono;
  if (s.suelo) l.pon(pano(W, D, s.suelo, tono, { du: cx, dv: -cz }), cx, s.y, cz, -Math.PI / 2);
  l.pon(pano(W, D, s.techo, tono, { rin: 0.8 }), cx, s.y + s.h, cz, Math.PI / 2);
  const lado = {
    n: [cx, s.z[0], 0, W],
    s: [cx, s.z[1], Math.PI, W],
    o: [s.x[0], cz, Math.PI / 2, D],
    e: [s.x[1], cz, -Math.PI / 2, D],
  };
  for (const d in lado) {
    const [px, pz, ry, L] = lado[d];
    const hs = [];
    for (const [a, la, b, lb, eje, , c, w, h] of HUECOS) {
      if ((a === k && la === d) || (b === k && lb === d)) {
        const base = k === 'escalera' && d === 'n' ? -SOT : 0;
        hs.push({ c: (eje === 'z' ? c - cx : c - cz) * (d === 'n' || d === 'e' ? 1 : -1), w, h, base });
      }
    }
    const g = new Lote();
    const t = (x0, x1, y0, y1, bordes) => {
      if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
      g.pon(
        pano(x1 - x0, y1 - y0, s.pared, tp, { du: (x0 + x1) / 2, dv: (y0 + y1) / 2, ...bordes }),
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        0,
      );
    };
    hs.sort((a, b) => a.c - b.c);
    let x = -L / 2;
    const zoc = (x0, x1) => {
      // panelado de madera, rodapié y moldura
      const H = s.zocalo;
      const w = x1 - x0;
      if (w < 0.02) return;
      const m = (x0 + x1) / 2;
      if (!H) {
        if (k === 'cocina') g.pon(caja(w, 0.1, 0.03, 'madera', 0x6a5a48), m, 0.05, 0.02);
        return;
      }
      g.pon(caja(w, H, 0.03, 'madera', 0xb09a8c), m, H / 2, 0.02)
        .pon(caja(w, 0.16, 0.055, 'madera', 0x8a7468), m, 0.08, 0.033)
        .pon(caja(w, 0.06, 0.08, 'madera', 0xa08878, 0.012), m, H, 0.045)
        .pon(caja(w, 0.03, 0.05, 'madera', 0x907868), m, H - 0.06, 0.03);
      const n = Math.max(1, Math.round(w / 0.72));
      const p = w / n;
      if (p > 0.3) {
        for (let i = 0; i < n; i++) {
          const c = x0 + p * (i + 0.5);
          const a = p - 0.2;
          const b = H - 0.4;
          for (const [ww, hh, xx, yy] of [
            [a, 0.025, 0, b / 2],
            [a, 0.025, 0, -b / 2],
            [0.025, b, a / 2, 0],
            [0.025, b, -a / 2, 0],
          ])
            g.pon(caja(ww, hh, 0.022, 'madera', 0xc4aa98), c + xx, 0.2 + (H - 0.28) / 2 + yy, 0.038);
        }
      }
    };
    for (const q of hs) {
      const a = q.c - q.w / 2;
      const b = q.c + q.w / 2;
      t(x, a, 0, s.h, { de: 0, iz: x === -L / 2 });
      zoc(x, a);
      t(a, b, q.base + q.h, s.h, { iz: 0, de: 0, ab: 0 });
      if (q.base) t(a, b, 0, q.base, { iz: 0, de: 0 });
      const fino = s.pared === 'damasco' || s.pared === 'azulejo';
      const mt = fino ? 'madera' : 'piedra';
      const col = fino ? 0xa89080 : 0x9a9488;
      const an = fino ? 0.13 : 0.16;
      for (const sx of [-1, 1]) {
        g.pon(
          caja(an, q.h + an, 0.09, mt, col, fino ? 0.012 : 0),
          q.c + sx * (q.w / 2 + an / 2 - 0.01),
          q.base + (q.h + an) / 2,
          0.035,
        ).pon(caja(0.03, q.h, 0.1, mt, 0x8a7a70), q.c + sx * (q.w / 2 + 0.012), q.base + q.h / 2, -0.05);
      }
      g.pon(caja(q.w + an * 2 + 0.06, an, 0.12, mt, col, fino ? 0.015 : 0), q.c, q.base + q.h + an / 2, 0.04).pon(
        caja(q.w, 0.03, 0.1, mt, 0x807068),
        q.c,
        q.base + q.h + 0.012,
        -0.05,
      );
      if (q.base === 0 && k !== 'escalera') g.pon(caja(q.w, 0.02, 0.12, mt, 0x6a5a50), q.c, 0.002, -0.05);
      x = b;
    }
    t(x, L / 2, 0, s.h, { iz: !hs.length });
    zoc(x, L / 2);
    if (s.pared === 'damasco') {
      g.pon(caja(L, 0.1, 0.1, 'cal', 0xd8c8a8, 0.02), 0, s.h - 0.05, 0.055).pon(
        caja(L, 0.05, 0.16, 'cal', 0xc8b898, 0.015),
        0,
        s.h - 0.13,
        0.085,
      );
    }
    l.lote(g, px, s.y, pz, ry);
  }
  return l;
}
const luz = (sala, x, y, z, color, fuerza, o = {}) => ({
  sala,
  p: new THREE.Vector3(x, y, z),
  color: new THREE.Color(color),
  fuerza,
  tiembla: 0,
  si: () => true,
  ...o,
});

function butaca(t = 0x8a1f1c) {
  const l = new Lote();
  l.pon(caja(0.72, 0.2, 0.66, 'cuero', t, 0.06), 0, 0.4, 0.02)
    .pon(caja(0.76, 0.16, 0.7, 'madera', 0x8a6a58), 0, 0.26, 0)
    .pon(caja(0.74, 0.86, 0.16, 'cuero', t, 0.06), 0, 0.88, -0.32, -0.14);
  for (const s of [-1, 1]) {
    l.pon(caja(0.14, 0.34, 0.66, 'cuero', t, 0.055), s * 0.4, 0.52, 0).pon(
      caja(0.08, 0.42, 0.24, 'cuero', t, 0.035),
      s * 0.38,
      1.02,
      -0.24,
      -0.14,
    );
    for (const z of [-0.28, 0.28]) l.pon(cil(0.03, 0.018, 0.2, 'madera', 0x7a5a48, 10), s * 0.32, 0.1, z);
  }
  for (let i = 0; i < 9; i++)
    l.pon(bola(0.012, 'laton', 0xffffff, 6), ((i % 3) - 1) * 0.19, 0.72 + ((i / 3) | 0) * 0.2, -0.21 - ((i / 3) | 0) * 0.028);
  return l;
}
function mesa(w, d, h, t = 0xb08c78) {
  const l = new Lote();
  l.pon(caja(w, 0.05, d, 'madera', t, 0.012), 0, h - 0.025, 0).pon(
    caja(w - 0.12, 0.1, d - 0.12, 'madera', 0x907060),
    0,
    h - 0.1,
    0,
  );
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      l.pon(
        torno(
          [
            [0.02, 0],
            [0.035, 0.04],
            [0.025, h * 0.3],
            [0.045, h * 0.5],
            [0.03, h * 0.62],
            [0.045, h - 0.12],
          ],
          'madera',
          0x8a6a5a,
          10,
        ),
        x * (w / 2 - 0.09),
        0,
        z * (d / 2 - 0.09),
      );
    }
  }
  return l;
}
const LOMOS = [0x6a1f1c, 0x24402e, 0x1f3050, 0x5a4020, 0x3a2030, 0x7a5a2c, 0x2c2a28, 0x4a1a14];
export function libros(l, w, y, z, s, prof = 0.2, x0 = 0, alto = 0.28) {
  const r = azar(s);
  let x = -w / 2;
  while (x < w / 2 - 0.05) {
    const g = 0.024 + r() * 0.034;
    const h = alto * (0.7 + r() * 0.3);
    if (r() > 0.955) {
      x += 0.07;
      continue;
    }
    const t = LOMOS[(r() * 8) | 0];
    l.pon(caja(g - 0.003, h, prof * (0.8 + r() * 0.2), 'cuero', t), x0 + x + g / 2, y + h / 2, z, 0, 0, r() > 0.95 ? 0.08 : 0);
    if (r() > 0.45) {
      for (const k of [0.16, 0.8])
        l.pon(caja(g - 0.002, 0.008, 0.004, 'laton', 0xffffff), x0 + x + g / 2, y + h * k, z + prof / 2 + 0.001);
    }
    x += g;
  }
}
export function estanteria(w, h, s, { hueco = null } = {}) {
  const l = new Lote();
  const t = 0x9a7c6a;
  for (const x of [-1, 1]) l.pon(caja(0.06, h, 0.32, 'madera', t), x * (w / 2 - 0.03), h / 2, 0.16);
  l.pon(caja(w, h, 0.02, 'madera', 0x5a4238), 0, h / 2, 0.01)
    .pon(caja(w + 0.1, 0.1, 0.38, 'madera', t, 0.02), 0, h + 0.04, 0.18)
    .pon(caja(w, 0.12, 0.32, 'madera', t), 0, 0.06, 0.16);
  const n = Math.round((h - 0.12) / 0.38);
  const p = (h - 0.12) / n;
  for (let i = 0; i < n; i++) {
    const y = 0.12 + i * p;
    l.pon(caja(w - 0.1, 0.025, 0.3, 'madera', 0xa08270), 0, y + 0.012, 0.16);
    if (i !== hueco) libros(l, w - 0.14, y + 0.026, 0.16, s * 13 + i * 7 + 1, 0.2, 0, p - 0.06);
  }
  return l;
}
export function marco(w, h, s, prof = 0.04) {
  const l = new Lote();
  const b = 0.07;
  for (const [ww, hh, x, y] of [
    [w + b * 2, b, 0, h / 2 + b / 2],
    [w + b * 2, b, 0, -h / 2 - b / 2],
    [b, h, w / 2 + b / 2, 0],
    [b, h, -w / 2 - b / 2, 0],
  ])
    l.pon(caja(ww, hh, prof, 'laton', 0xc8a878, 0.015), x, y, prof / 2);
  const g = l.malla();
  const c = lamina(w, h, typeof s === 'number' ? textura(256, ((256 * h) / w) | 0, (c, W, H) => cuadro(c, W, H, s)) : s, {
    rug: 0.5,
  });
  c.position.z = 0.012;
  g.add(c);
  return g;
}
function vela(l, x, y, z) {
  l.pon(cil(0.018, 0.02, 0.1, 'liso', 0xe8dcc0, 10), x, y + 0.05, z);
}
export function tonel(r = 0.38, h = 0.95) {
  const l = new Lote();
  l.pon(
    torno(
      [
        [0, 0],
        [r * 0.82, 0],
        [r * 0.94, h * 0.2],
        [r, h * 0.5],
        [r * 0.94, h * 0.8],
        [r * 0.82, h],
        [0, h],
      ],
      'madera',
      0xb08a70,
      22,
    ),
  );
  for (const y of [0.08, 0.27, 0.73, 0.92])
    l.pon(aro(r * (0.86 + 0.14 * Math.sin(y * Math.PI)), 0.014, 'hierro'), 0, h * y, 0, Math.PI / 2);
  return l;
}

export function construye(esc) {
  const luces = [];
  const anim = [];
  const cosas = {};
  const sinS = new Lote(); // pantallas de lámpara: no hacen sombra, porque la luz está dentro
  const lotes = {};
  for (const k in SALAS) lotes[k] = levanta(k);
  const { celda: C, sotano: S, escalera: X, vestibulo: V, biblioteca: B, despacho: D, cocina: K, bodega: G } = lotes;
  const mete = (o, x, y, z, ry = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    esc.add(o);
    return o;
  };
  const llama = (x, y, z, t = 0.16) => {
    const s = resplandor(0xffa040, t, 0.95);
    const h = resplandor(0xff7a20, t * 4, 0.28);
    s.position.set(x, y, z);
    h.position.copy(s.position);
    s.scale.set(t * 0.55, t, 1);
    esc.add(s, h);
    anim.push(T => {
      const k = 1 + Math.sin(T * 11 + x * 7) * 0.07 + Math.sin(T * 23 + z * 5) * 0.05;
      s.scale.set(t * 0.55 * (2 - k), t * k, 1);
    });
  };

  // ---- celda ----
  C.pon(caja(1.9, 0.08, 0.8, 'madera', 0x8a7868), -2, SOT + 0.42, 18.5)
    .pon(caja(1.84, 0.12, 0.74, 'tela', 0x8a8270, 0.04), -2, SOT + 0.52, 18.5)
    .pon(caja(0.4, 0.1, 0.5, 'tela', 0xa8a08a, 0.04), -2.6, SOT + 0.62, 18.5)
    .pon(caja(1, 0.05, 0.78, 'tela', 0x4a4238, 0.02), -1.6, SOT + 0.6, 18.5);
  for (const x of [-2.85, -1.15])
    for (const z of [18.2, 18.82]) C.pon(caja(0.07, 0.4, 0.07, 'madera', 0x7a6858), x, SOT + 0.2, z);
  topa(-2.95, -1.05, 18.1, 19);
  C.pon(cil(0.15, 0.12, 0.28, 'hierro', 0xffffff, 16), 1.75, SOT + 0.14, 18.55).lote(
    mesa(0.7, 0.45, 0.62, 0x9a8878),
    1.8,
    SOT,
    16.5,
    Math.PI / 2,
  );
  topa(1.55, 2.2, 16.1, 16.9);
  vela(C, 1.85, SOT + 0.62, 16.4);
  llama(1.85, SOT + 0.76, 16.4, 0.12);
  C.pon(cil(0.05, 0.055, 0.015, 'laton', 0xffffff, 14), 1.85, SOT + 0.628, 16.4);
  luces.push(luz('celda', 1.6, SOT + 1.15, 16.45, 0xffa25a, 9, { tiembla: 0.12 }));
  // cadena con la argolla abierta: explica que ya te has soltado
  for (let i = 0; i < 9; i++) {
    C.pon(
      aro(0.03, 0.008, 'hierro'),
      -0.95 + Math.sin(i * 1.3) * 0.03 + i * 0.02,
      SOT + 1 - i * 0.11 < SOT + 0.02 ? SOT + 0.02 : SOT + 1 - i * 0.11,
      18.94 - i * 0.012,
      i % 2 ? Math.PI / 2 : 0,
      i,
      0,
    );
  }
  // reja fija a los lados de la puerta (la puerta es parte del puzle)
  for (let i = 0; i < 15; i++) {
    const x = -2.1 + i * 0.243;
    if (x > -0.2 && x < 0.8) continue;
    S.pon(cil(0.017, 0.017, 2.2, 'hierro', 0xffffff, 8), x, SOT + 1.1, 15);
  }
  for (const y of [0.12, 1.1, 2.12])
    S.pon(caja(1.92, 0.05, 0.035, 'hierro'), -1.16, SOT + y, 15).pon(caja(0.5, 0.05, 0.035, 'hierro'), 1.05, SOT + y, 15);
  for (const x of [-0.2, 0.8]) S.pon(caja(0.05, 2.2, 0.06, 'hierro'), x, SOT + 1.1, 15);

  // ---- sótano ----
  const caldera = new Lote();
  caldera
    .pon(cil(0.55, 0.55, 1.3, 'hierro', 0xffffff, 26), 0, 0.95, 0)
    .pon(bola(0.55, 'hierro', 0xffffff, 26), 0, 1.6, 0)
    .pon(cil(0.6, 0.6, 0.12, 'hierro', 0xc0b0a0, 26), 0, 0.3, 0)
    .pon(cil(0.12, 0.12, 1, 'hierro', 0xffffff, 14), 0, 2.3, 0)
    .pon(caja(0.42, 0.34, 0.1, 'negro', 0xffffff, 0.02), 0, 0.85, 0.53);
  for (const y of [0.5, 1.2]) caldera.pon(aro(0.56, 0.02, 'cobre'), 0, y, 0, Math.PI / 2);
  for (const x of [-0.4, 0.4]) caldera.pon(cil(0.05, 0.06, 0.3, 'hierro', 0xffffff, 10), x, 0.15, 0);
  S.lote(caldera, 3.1, SOT, 11.1, -Math.PI / 4);
  topa(2.4, 4, 10, 11.8);
  {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.05), brilla(0xff6a1a, 1.6));
    r.position.set(3.1 - 0.59 * 0.707, SOT + 0.82, 11.1 + 0.59 * 0.707);
    r.rotation.y = -Math.PI / 4;
    esc.add(r);
  }
  for (const y of [2.42, 2.28])
    S.pon(cil(0.045, 0.045, 7.8, 'cobre', 0xa09080, 12), 0, SOT + y, 12.6 + (y - 2.3) * 3, 0, 0, Math.PI / 2);
  S.lote(mesa(1.5, 0.6, 0.85, 0x9a8470), -3.3, SOT, 12.6, Math.PI / 2);
  topa(-4, -3, 11.85, 13.35);
  S.pon(caja(0.5, 0.6, 0.5, 'madera', 0x9a8470), -3.6, SOT + 0.3, 14.5).pon(
    caja(0.42, 0.4, 0.42, 'madera', 0x8a7460),
    -3.62,
    SOT + 0.8,
    14.52,
    0,
    0.3,
  );
  topa(-4, -3.3, 14.2, 15);
  sinS.pon(cil(0.09, 0.02, 0.1, 'hierro', 0xffffff, 14), 0, SOT + 2.46, 12.4);
  {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), brilla(0xffd9a0, 1.5));
    b.position.set(0, SOT + 2.38, 12.4);
    const h = resplandor(0xffc070, 0.9, 0.5);
    h.position.copy(b.position);
    esc.add(b, h);
  }
  luces.push(luz('sotano', 0, SOT + 2.2, 12.4, 0xffcf95, 17));
  luces.push(luz('sotano', 2.5, SOT + 0.85, 11.8, 0xff7430, 3.5, { tiembla: 0.2 }));

  // ---- escalera ----
  for (let i = 0; i < 18; i++) {
    const z = 10 - (i + 0.5) / 3;
    const y = SOT + ((i + 1) * 3.2) / 18;
    X.pon(caja(2, y - SOT, 0.3334, 'losa', 0xc0b8a8), 0, SOT + (y - SOT) / 2, z);
  }
  for (const x of [-0.94]) X.pon(cil(0.025, 0.025, 6.8, 'laton', 0xc0a080, 10), x, SOT / 2 + 0.95, 7, -Math.PI / 2 + 0.49, 0, 0);
  X.pon(caja(0.12, 0.22, 0.06, 'laton'), 0.97, 0.1, 6.4, 0, -Math.PI / 2);
  vela(X, 0.86, 0.12, 6.4);
  llama(0.86, 0.28, 6.4, 0.13);
  X.pon(caja(0.2, 0.015, 0.06, 'laton'), 0.9, 0.11, 6.4);
  luces.push(luz('escalera', 0.7, 0.5, 6.4, 0xffa860, 9, { tiembla: 0.1, si: s => abierta(s, 'hierro') }));

  // ---- vestíbulo ----
  const alf = (w, d, s, redonda) => {
    const t = textura(1024, redonda ? 1024 : ((1024 * d) / w) | 0, (c, W, H) => alfombra(c, W, H, s, redonda));
    const o = lamina(w, d, t, { rug: 1, alfa: redonda });
    if (redonda) {
      o.geometry = new THREE.CircleGeometry(w / 2, 48);
      o.material.transparent = false;
      o.material.depthWrite = true;
    }
    o.rotation.x = -Math.PI / 2;
    o.material.polygonOffset = true;
    o.material.polygonOffsetFactor = -2;
    return o;
  };
  {
    const a = alf(6.6, 2.4, 3);
    a.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    a.position.set(0, 0.012, -1.4);
    esc.add(a);
  }
  V.lote(mesa(1.3, 0.42, 0.82), 4.7, 0, -3.4, Math.PI / 2);
  topa(4.4, 5, -4.1, -2.7);
  V.pon(
    torno(
      [
        [0.0, 0],
        [0.07, 0],
        [0.03, 0.04],
        [0.1, 0.16],
        [0.12, 0.24],
        [0.05, 0.34],
        [0.07, 0.38],
      ],
      'cobre',
      0xffffff,
    ),
    4.7,
    0.82,
    -3.4,
  );
  const r2 = azar(8);
  for (let i = 0; i < 9; i++) {
    V.pon(
      cil(0.003, 0.004, 0.4, 'mate', 0x4a3a28, 5),
      4.7 + (r2() - 0.5) * 0.1,
      1.35,
      -3.4 + (r2() - 0.5) * 0.1,
      (r2() - 0.5) * 0.8,
      0,
      (r2() - 0.5) * 0.8,
    );
  }
  // reloj de pie: marca el tiempo que queda
  const reloj = new Lote();
  reloj
    .pon(caja(0.56, 0.5, 0.34, 'madera', 0xa08070, 0.02), 0, 0.25, 0)
    .pon(caja(0.42, 1.1, 0.26, 'madera', 0xa08070), 0, 1.05, 0)
    .pon(caja(0.56, 0.56, 0.34, 'madera', 0xa08070, 0.02), 0, 1.86, 0)
    .pon(caja(0.64, 0.08, 0.4, 'madera', 0x8a6a5a, 0.02), 0, 2.18, 0)
    .pon(caja(0.26, 0.8, 0.02, 'negro'), 0, 1.05, 0.125)
    .pon(aro(0.2, 0.014, 'laton'), 0, 1.86, 0.175);
  V.lote(reloj, -3.6, 0, -5.75);
  topa(-3.95, -3.25, -6, -5.5);
  {
    const e = lamina(
      0.4,
      0.4,
      textura(256, 256, c => {
        c.fillStyle = '#e8dcc0';
        c.beginPath();
        c.arc(128, 128, 126, 0, 7);
        c.fill();
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          c.fillStyle = '#2a1a0c';
          c.save();
          c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104);
          c.rotate(a);
          c.fillRect(-3, -12, 6, i % 3 ? 14 : 26);
          c.restore();
        }
        c.fillStyle = 'rgba(140,20,14,.75)';
        c.beginPath();
        c.moveTo(128, 128);
        c.arc(128, 128, 74, -Math.PI / 2 - 0.5, -Math.PI / 2);
        c.fill();
      }),
      { alfa: true },
    );
    mete(e, -3.6, 1.86, -5.575);
    const ag = (w, l) => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), brilla(0x140c06));
      m.position.y = l * 0.42;
      g.add(m);
      g.position.set(-3.6, 1.86, -5.572);
      esc.add(g);
      return g;
    };
    cosas.aguja = ag(0.016, 0.19);
    const pen = new THREE.Group();
    const pm = new Lote()
      .pon(cil(0.004, 0.004, 0.6, 'laton', 0xffffff, 6), 0, -0.3, 0)
      .pon(cil(0.075, 0.075, 0.015, 'laton'), 0, -0.62, 0, Math.PI / 2)
      .malla();
    pen.add(pm);
    pen.position.set(-3.6, 1.42, -5.6);
    esc.add(pen);
    anim.push(T => {
      pen.rotation.z = Math.sin(T * Math.PI) * 0.13;
    });
  }
  // lámpara de araña
  {
    const l = new Lote();
    l.pon(cil(0.012, 0.012, 1.5, 'laton', 0xffffff, 8), 0, 0.9, 0)
      .pon(
        torno(
          [
            [0, -0.2],
            [0.05, -0.16],
            [0.03, -0.08],
            [0.12, 0],
            [0.05, 0.1],
            [0.09, 0.16],
            [0.02, 0.26],
          ],
          'laton',
        ),
        0,
        0,
        0,
      )
      .pon(aro(0.62, 0.016, 'laton'), 0, 0.02, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const x = Math.cos(a) * 0.62;
      const z = Math.sin(a) * 0.62;
      l.pon(cil(0.009, 0.009, 0.62, 'laton', 0xffffff, 6), x / 2, 0, z / 2, 0, -a, Math.PI / 2).pon(
        cil(0.045, 0.02, 0.03, 'laton', 0xffffff, 12),
        x,
        0.05,
        z,
      );
      vela(l, x, 0.06, z);
      llama(x, 3.6, z - 1, 0.13);
    }
    sinS.lote(l, 0, 3.4, -1);
  }
  luces.push(
    luz('vestibulo', 0, 3.15, -1, 0xffb870, 40, { tiembla: 0.04, si: s => abierta(s, 'hierro') }),
    luz('vestibulo', 0, 2.6, -4.7, 0xffb068, 7, { si: s => abierta(s, 'hierro') }),
  );
  for (const x of [-1.75, 1.75]) {
    V.pon(caja(0.1, 0.3, 0.04, 'laton', 0xffffff, 0.01), x, 1.95, -5.97).pon(
      cil(0.05, 0.02, 0.04, 'laton', 0xffffff, 12),
      x,
      1.98,
      -5.87,
    );
    vela(V, x, 2, -5.87);
    llama(x, 2.16, -5.87, 0.15);
  }
  // ventanas con luna
  for (const [x, z, ry, w, h, sala, y] of [
    [-3.1 - 0.0, -5.985, 0, 0.0, 0, 'vestibulo', 0],
    [-12.985, 0, Math.PI / 2, 1.3, 2, 'biblioteca', 2],
    [9, 3.485, Math.PI, 1.3, 1.05, 'cocina', 1.75],
    [3.3, -5.985, 0, 1.1, 2.3, 'vestibulo', 2.3],
  ]) {
    if (!w) continue;
    const g = new THREE.Group();
    const v = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: textura(256, ((256 * h) / w) | 0, noche) }),
    );
    g.add(v);
    const l = new Lote();
    for (let i = 0; i <= 2; i++) l.pon(caja(0.05, h, 0.06, 'madera', 0x8a6a5a), ((i - 1) * w) / 2, 0, 0.03);
    for (let i = 0; i <= 3; i++) l.pon(caja(w + 0.05, 0.045, 0.06, 'madera', 0x8a6a5a), 0, -h / 2 + (i * h) / 3, 0.03);
    if (sala !== 'cocina') {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          l.pon(
            cil(0.05, 0.06, h + 0.5, 'tela', sala === 'biblioteca' ? 0x3a5a44 : 0x7a1a18, 8),
            s * (w / 2 + 0.02 + i * 0.075),
            -0.1,
            0.09 + (i % 2) * 0.03,
          );
        }
      }
      l.pon(cil(0.022, 0.022, w + 1.1, 'laton', 0xffffff, 10), 0, h / 2 + 0.16, 0.12, 0, 0, Math.PI / 2);
    }
    g.add(l.malla());
    mete(g, x, y, z, ry);
  }

  // ---- biblioteca ----
  for (const [x, z, ry, w, s] of [
    [-12.2, -4, 0, 1.5, 2],
    [-6.4, -4, 0, 1.6, 4],
    [-12.2, 4, Math.PI, 1.5, 5],
    [-6, 4, Math.PI, 1.7, 6],
  ]) {
    B.lote(estanteria(w, 2.7, s), x, 0, z, ry);
    topa(x - w / 2, x + w / 2, z, z + (ry ? -0.36 : 0.36));
  }
  // chimenea en el lado sur
  {
    const l = new Lote();
    for (const s of [-1, 1]) {
      l.pon(caja(0.3, 1.15, 0.4, 'piedra', 0xd8ccb8, 0.02), s * 0.85, 0.575, 0.2).pon(
        caja(0.36, 0.1, 0.46, 'piedra', 0xe0d4c0, 0.02),
        s * 0.85,
        1.1,
        0.21,
      );
    }
    l.pon(caja(2.3, 0.12, 0.56, 'madera', 0x9a7a68, 0.02), 0, 1.24, 0.26)
      .pon(caja(1.6, 0.24, 0.34, 'piedra', 0xd0c4b0), 0, 1.06, 0.17)
      .pon(caja(1.4, 1, 0.02, 'piedra', 0x3a322c), 0, 0.5, 0.02)
      .pon(caja(2.2, 0.05, 0.8, 'losa', 0x9a9288), 0, 0.025, 0.4);
    for (let i = 0; i < 4; i++) {
      l.pon(
        cil(0.06, 0.055, 0.75, 'madera', 0x4a3a30, 10),
        (i - 1.5) * 0.06,
        0.14 + (i % 2) * 0.1,
        0.22 + (i % 2) * 0.05,
        0,
        i * 0.25 - 0.3,
        Math.PI / 2,
      );
    }
    B.lote(l, -9, 0, 4, Math.PI);
    topa(-10.15, -7.85, 3.3, 4);
    vela(B, -9.9, 1.3, 3.72);
    vela(B, -9.75, 1.3, 3.76);
    llama(-9.9, 1.46, 3.72, 0.12);
    llama(-9.75, 1.46, 3.76, 0.12);
    const f = [];
    for (let i = 0; i < 7; i++) {
      const s = resplandor([0xff5a10, 0xff8a20, 0xffc050][i % 3], 0.5, 0.75);
      f.push(s);
      esc.add(s);
    }
    anim.push(T =>
      f.forEach((s, i) => {
        const k = (T * (0.9 + i * 0.07) + i * 0.37) % 1;
        s.position.set(-9 + Math.sin(i * 2.4 + T) * 0.2 * (1 - k * 0.5), 0.2 + k * 0.55, 3.76);
        s.scale.set(0.34 * (1 - k * 0.6), 0.5 * (1 - k * 0.4), 1);
        s.material.opacity = 0.85 * Math.sin(k * Math.PI);
      }),
    );
  }
  luces.push(luz('biblioteca', -9, 0.75, 3.1, 0xff8434, 20, { tiembla: 0.22 }), luz('biblioteca', -7.1, 1.55, 0.9, 0xffc27a, 15));
  {
    const a = alf(4.2, 4.2, 5, true);
    a.position.set(-9, 0.013, 0.7);
    esc.add(a);
  }
  B.lote(butaca(), -10.3, 0, 1.5, 2.25);
  topa(-10.75, -9.85, 1.05, 1.95);
  B.lote(butaca(), -7.7, 0, 1.7, -2.3);
  topa(-8.15, -7.25, 1.25, 2.15);
  B.lote(mesa(0.95, 0.6, 0.62), -9, 0, 0.75);
  topa(-9.48, -8.52, 0.45, 1.05); // mesa baja: aquí hay un tomo
  B.lote(mesa(0.5, 0.5, 0.75), -7.1, 0, 0.6);
  topa(-7.35, -6.85, 0.35, 0.85);
  B.pon(
    torno(
      [
        [0.09, 0],
        [0.1, 0.02],
        [0.025, 0.05],
        [0.02, 0.3],
        [0.03, 0.34],
      ],
      'laton',
    ),
    -7.1,
    0.75,
    0.6,
  );
  {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.17, 0.2, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xd8904a, side: 2 }),
    );
    p.position.set(-7.1, 1.18, 0.6);
    esc.add(p);
    const h = resplandor(0xffa850, 0.9, 0.35);
    h.position.copy(p.position);
    esc.add(h);
  }
  B.lote(mesa(1.2, 0.7, 0.78), -12.35, 0, 0, Math.PI / 2);
  topa(-12.75, -11.95, -0.6, 0.6);
  libros(B, 0.3, 0.78, 0, 77, 0.2, -12.4, 0.02);
  B.pon(caja(0.3, 0.05, 0.22, 'cuero', LOMOS[0]), -12.4, 0.805, -0.35, 0, 0.3).pon(
    caja(0.28, 0.045, 0.2, 'cuero', LOMOS[2]),
    -12.4,
    0.852,
    -0.34,
    0,
    0.1,
  );
  // marcas de arrastre en el suelo y luz bajo la estantería falsa
  {
    const m = lamina(
      2.6,
      0.5,
      textura(512, 100, (c, w) => {
        c.strokeStyle = 'rgba(20,10,4,.55)';
        for (const y of [22, 74]) {
          for (let k = 0; k < 5; k++) {
            c.lineWidth = 2 + k;
            c.globalAlpha = 0.4;
            c.beginPath();
            c.moveTo(20, y + k * 2 - 4);
            c.lineTo(w - 10 - k * 14, y + k * 2 - 4);
            c.stroke();
          }
        }
      }),
      { alfa: true, rug: 0.9 },
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(-9.6, 0.008, -3.72);
    esc.add(m);
  }

  // ---- despacho ----
  D.lote(estanteria(1.3, 2.5, 9), -11.3, 0, -9.5);
  topa(-11.95, -10.65, -9.5, -9.1);
  D.lote(estanteria(1.2, 2.5, 10), -6.7, 0, -9.5);
  topa(-7.3, -6.1, -9.5, -9.1);
  D.lote(mesa(1.2, 0.65, 0.78, 0xa07c68), -11.55, 0, -6.6, Math.PI / 2);
  topa(-11.95, -11.2, -7.25, -5.95);
  D.lote(butaca(0x2c3a2c), -10.7, 0, -6.6, Math.PI / 2 + Math.PI);
  topa(-11.1, -10.3, -7, -6.2);
  {
    const a = alf(2.6, 1.9, 7);
    a.position.set(-8.7, 0.012, -6.7);
    esc.add(a);
  }
  D.pon(
    torno(
      [
        [0.08, 0],
        [0.09, 0.02],
        [0.015, 0.05],
        [0.012, 0.34],
      ],
      'laton',
    ),
    -11.65,
    0.78,
    -7,
  );
  sinS.pon(cil(0.05, 0.07, 0.3, 'laton', 0x4a9a60, 14), -11.6, 1.14, -7, Math.PI / 2);
  {
    const h = resplandor(0xffd890, 0.8, 0.4);
    h.position.set(-11.55, 1.08, -7);
    esc.add(h);
  }
  luces.push(luz('despacho', -11.2, 1.25, -6.9, 0xffc888, 9), luz('despacho', -8.6, 2.6, -7.4, 0xffc890, 17));
  sinS
    .pon(cil(0.01, 0.01, 0.4, 'laton', 0xffffff, 6), -8.6, 2.92, -7.4)
    .pon(cil(0.06, 0.2, 0.14, 'laton', 0x50806a, 20), -8.6, 2.7, -7.4);

  // ---- cocina ----
  {
    const l = new Lote();
    l.pon(caja(2.3, 0.8, 0.6, 'madera', 0x9aa088, 0.01), 0, 0.42, 0.3).pon(
      caja(2.36, 0.05, 0.66, 'losa', 0xd0ccc0, 0.01),
      0,
      0.87,
      0.32,
    );
    for (let i = 0; i < 4; i++) {
      l.pon(caja(0.5, 0.62, 0.02, 'madera', 0xb4b8a0, 0.008), -0.86 + i * 0.575, 0.44, 0.605).pon(
        bola(0.017, 'laton', 0xffffff, 10),
        -0.68 + i * 0.575,
        0.6,
        0.63,
      );
    }
    K.lote(l, 12.5, 0, 0, -Math.PI / 2);
    topa(11.8, 12.5, -1.2, 1.2);
  }
  {
    const l = new Lote();
    l.pon(caja(1.1, 0.9, 0.7, 'negro', 0xffffff, 0.02), 0, 0.45, 0.35)
      .pon(caja(1.14, 0.04, 0.74, 'hierro', 0xffffff, 0.008), 0, 0.92, 0.36)
      .pon(caja(1.1, 0.5, 0.3, 'negro', 0xffffff, 0.02), 0, 1.55, 0.15)
      .pon(cil(0.09, 0.09, 1.4, 'negro', 0xffffff, 14), 0.3, 2.4, 0.18)
      .pon(caja(0.6, 0.36, 0.02, 'hierro', 0xffffff, 0.01), -0.12, 0.52, 0.71)
      .pon(cil(0.012, 0.012, 0.5, 'laton', 0xffffff, 8), -0.12, 0.74, 0.74, 0, 0, Math.PI / 2);
    for (const [x, z] of [
      [-0.28, 0.2],
      [0.28, 0.2],
      [-0.28, 0.52],
      [0.28, 0.52],
    ])
      l.pon(aro(0.11, 0.008, 'negro'), x, 0.945, z, Math.PI / 2);
    l.pon(cil(0.15, 0.14, 0.2, 'cobre', 0xffffff, 22), 0.28, 1.05, 0.24);
    K.lote(l, 7.6, 0, 3.5, Math.PI);
    topa(7, 8.2, 2.75, 3.5);
  }
  K.lote(mesa(1.9, 0.9, 0.8, 0xc8b098), 8.5, 0, -0.4);
  topa(7.55, 9.45, -0.85, 0.05);
  for (const [x, z] of [
    [8, 0.5],
    [9, -1.3],
  ]) {
    K.pon(cil(0.17, 0.17, 0.04, 'madera', 0xb09880, 16), x, 0.5, z);
    for (let i = 0; i < 3; i++)
      K.pon(cil(0.018, 0.015, 0.5, 'madera', 0x9a8068, 8), x + Math.cos(i * 2.1) * 0.12, 0.24, z + Math.sin(i * 2.1) * 0.12);
    topa(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
  }
  for (let i = 0; i < 5; i++) {
    const x = 7.7 + i * 0.4;
    const r = 0.09 + (i % 3) * 0.03;
    K.pon(cil(0.006, 0.006, 0.3, 'hierro', 0xffffff, 6), x, 2.42, -0.4).pon(
      cil(r, r * 0.9, 0.1, 'cobre', 0xffffff, 18),
      x,
      2.2,
      -0.4,
    );
  }
  K.pon(cil(0.014, 0.014, 2.1, 'hierro', 0xffffff, 8), 8.5, 2.56, -0.4, 0, 0, Math.PI / 2);
  for (const x of [7.5, 9.5]) K.pon(cil(0.006, 0.006, 0.55, 'hierro', 0xffffff, 6), x, 2.83, -0.4);
  sinS
    .pon(cil(0.05, 0.16, 0.12, 'cobre', 0xffffff, 20), 9.8, 2.6, 0.6)
    .pon(cil(0.006, 0.006, 0.45, 'hierro', 0xffffff, 6), 9.8, 2.88, 0.6);
  {
    const h = resplandor(0xffd090, 0.7, 0.5);
    h.position.set(9.8, 2.5, 0.6);
    esc.add(h);
  }
  luces.push(luz('cocina', 9.8, 2.35, 0.6, 0xffce94, 15), luz('cocina', 7.7, 1.4, 2.6, 0xff8a40, 2.5, { tiembla: 0.2 }));
  K.lote(estanteria(1.2, 2, 12), 5.9, 0, -3.5);
  topa(5.3, 6.5, -3.5, -3.1);

  // ---- bodega ----
  G.lote(mesa(0.9, 0.6, 0.8, 0x9a8470), 6.2, 0, -8.7, Math.PI / 2);
  topa(5.9, 6.5, -9.2, -8.2);
  G.pon(cil(0.035, 0.035, 0.22, 'vidrio', 0x1c3a24, 14), 6.25, 0.91, -8.4).pon(
    cil(0.012, 0.02, 0.08, 'vidrio', 0x1c3a24, 10),
    6.25,
    1.06,
    -8.4,
  );
  vela(G, 6.05, 0.8, -9);
  llama(6.05, 0.96, -9, 0.13);
  luces.push(luz('bodega', 8.6, 2.25, -6.2, 0xffb870, 20), luz('bodega', 6.4, 1.3, -8.8, 0xff9c50, 4, { tiembla: 0.15 }));
  sinS.pon(caja(0.12, 0.2, 0.12, 'hierro'), 8.6, 2.52, -6.2);
  {
    const h = resplandor(0xffb060, 0.8, 0.5);
    h.position.set(8.6, 2.4, -6.2);
    esc.add(h);
  }
  for (const z of [-8.2, -4.8]) G.pon(caja(6.4, 0.2, 0.22, 'madera', 0x7a6658), 8.8, 2.6, z);

  esc.add(sinS.malla(false));
  for (const k in lotes) {
    const g = lotes[k].malla();
    g.name = k;
    g.traverse(o => {
      if (o.isMesh) o.material.shadowSide = THREE.DoubleSide;
    });
    esc.add(g);
    cosas[k] = g;
  }
  topa(5.6, 6.75, -7.8, -4.1);
  return { luces, anim, cosas };
}
// ---- dibujos propios de la casa ----
export function picto(c, n, x, y, r, color) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 0.13;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  if (n === 'bombilla') {
    c.arc(0, -0.25, 0.55, 0.8, Math.PI - 0.8, true);
    c.lineTo(-0.22, 0.5);
    c.lineTo(0.22, 0.5);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(-0.2, 0.7);
    c.lineTo(0.2, 0.7);
    c.moveTo(-0.12, 0.88);
    c.lineTo(0.12, 0.88);
    c.stroke();
  } else if (n === 'libro') {
    c.moveTo(0, -0.5);
    c.quadraticCurveTo(-0.45, -0.8, -0.9, -0.55);
    c.lineTo(-0.9, 0.55);
    c.quadraticCurveTo(-0.45, 0.3, 0, 0.6);
    c.quadraticCurveTo(0.45, 0.3, 0.9, 0.55);
    c.lineTo(0.9, -0.55);
    c.quadraticCurveTo(0.45, -0.8, 0, -0.5);
    c.lineTo(0, 0.6);
    c.stroke();
  } else if (n === 'olla') {
    c.rect(-0.65, -0.25, 1.3, 0.9);
    c.moveTo(-0.85, -0.25);
    c.lineTo(0.85, -0.25);
    c.moveTo(-0.65, 0.05);
    c.lineTo(-0.92, 0.05);
    c.moveTo(0.65, 0.05);
    c.lineTo(0.92, 0.05);
    c.moveTo(-0.5, -0.45);
    c.quadraticCurveTo(0, -0.85, 0.5, -0.45);
    c.closePath();
    c.stroke();
  } else if (n === 'llavero') {
    c.moveTo(-1, -0.6);
    c.lineTo(1, -0.6);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const q = -0.8 + i * 0.4;
      c.beginPath();
      c.moveTo(q, -0.6);
      c.lineTo(q, -0.35);
      c.stroke();
      c.beginPath();
      c.arc(q, -0.2, 0.13, 0, 7);
      c.moveTo(q, -0.07);
      c.lineTo(q, 0.5);
      c.lineTo(q + 0.14, 0.5);
      c.stroke();
    }
  } else if (n === 'polea') {
    c.arc(0, -0.4, 0.42, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(0, -0.4, 0.08, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-0.42, -0.4);
    c.lineTo(-0.42, 0.4);
    c.moveTo(0.42, -0.4);
    c.lineTo(0.42, 0.3);
    c.stroke();
    c.strokeRect(-0.72, 0.4, 0.6, 0.45);
    c.beginPath();
    c.moveTo(0.42, 0.3);
    c.lineTo(0.2, 0.85);
    c.lineTo(0.64, 0.85);
    c.closePath();
    c.fill();
  } else if (n === 'racimo') {
    for (const [a, b] of [
      [-0.4, -0.1],
      [0, -0.1],
      [0.4, -0.1],
      [-0.2, 0.24],
      [0.2, 0.24],
      [0, 0.58],
    ]) {
      c.beginPath();
      c.arc(a, b, 0.19, 0, 7);
      c.fill();
    }
    c.beginPath();
    c.moveTo(0, -0.3);
    c.quadraticCurveTo(0.05, -0.7, 0.35, -0.85);
    c.stroke();
  } else if (n === 'tonel') {
    c.ellipse(0, 0, 0.8, 0.8, 0, 0, 7);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, 0.6, 0.6, 0, 0, 7);
    c.moveTo(-0.2, -0.56);
    c.lineTo(-0.2, 0.56);
    c.moveTo(0.2, -0.56);
    c.lineTo(0.2, 0.56);
    c.stroke();
  }
  c.restore();
}
function noche(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0c1626');
  g.addColorStop(1, '#2a4258');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#b8cede';
  c.beginPath();
  c.arc(w * 0.68, h * 0.26, w * 0.08, 0, 7);
  c.fill();
  const r = azar(4);
  c.strokeStyle = '#060a10';
  const rama = (x, y, a, l, n) => {
    const X = x + Math.cos(a) * l;
    const Y = y + Math.sin(a) * l;
    c.lineWidth = n * 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
    if (n > 1) for (let i = 0; i < 3; i++) rama(X, Y, a + (r() - 0.5) * 1.5, l * (0.6 + r() * 0.2), n - 1);
  };
  rama(w * 0.25, h, -1.45, h * 0.26, 5);
  rama(w * 0.9, h, -1.7, h * 0.16, 4);
}
function alfombra(c, w, h, s, redonda) {
  const r = azar(s * 17);
  c.fillStyle = '#5c0f12';
  c.fillRect(0, 0, w, h);
  if (redonda) {
    for (const [q, k] of [
      [0.49, '#2a0a0a'],
      [0.47, '#b08040'],
      [0.46, '#3a0c10'],
      [0.4, '#b08040'],
      [0.39, '#6a1216'],
      [0.2, '#b08040'],
      [0.19, '#3a0c10'],
    ]) {
      c.fillStyle = k;
      c.beginPath();
      c.arc(w / 2, h / 2, w * q, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      c.save();
      c.translate(w / 2 + Math.cos(a) * w * 0.43, h / 2 + Math.sin(a) * w * 0.43);
      c.rotate(a);
      c.fillStyle = i % 2 ? '#c09050' : '#8a2a20';
      c.beginPath();
      c.ellipse(0, 0, 22, 12, 0, 0, 7);
      c.fill();
      c.restore();
    }
    simbolo(c, 'rosa', w / 2, h / 2 + 14, w * 0.11, '#c09050', 0.1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      simbolo(c, 'sol', w / 2 + Math.cos(a) * w * 0.295, h / 2 + Math.sin(a) * w * 0.295, 26, '#93402a');
    }
  } else {
    for (const [m, k] of [
      [14, '#b08040'],
      [22, '#2c0a0c'],
      [74, '#b08040'],
      [82, '#66131a'],
    ]) {
      c.fillStyle = k;
      c.fillRect(m, m, w - m * 2, h - m * 2);
    }
    for (let x = 48; x < w - 30; x += 46) {
      for (const y of [48, h - 48]) {
        c.fillStyle = '#a8743c';
        c.beginPath();
        c.moveTo(x - 16, y);
        c.lineTo(x, y - 14);
        c.lineTo(x + 16, y);
        c.lineTo(x, y + 14);
        c.fill();
      }
    }
    for (let y = 94; y < h - 60; y += 46) {
      for (const x of [48, w - 48]) {
        c.fillStyle = '#a8743c';
        c.beginPath();
        c.moveTo(x - 14, y);
        c.lineTo(x, y - 16);
        c.lineTo(x + 14, y);
        c.lineTo(x, y + 16);
        c.fill();
      }
    }
    for (let x = 160; x < w - 100; x += 120)
      for (let y = 140; y < h - 90; y += 110) simbolo(c, 'rosa', x, y + 8, 34, '#94482c', 0.1);
  }
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '255,200,150' : '0,0,0'},${r() * 0.1})`;
    c.fillRect(r() * w, r() * h, 2, 5);
  }
}
