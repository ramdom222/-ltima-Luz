// Los mecanismos en 3D. Cada función monta el suyo sobre un tablero de 1,24 x 1,04 m centrado en `g`, mirando hacia +z.
// K trae la ayuda común: K.zona (pieza que se toca), K.cada (se llama en cada fotograma con el estado del puzle) y K.tiene.
import * as THREE from '../three.module.min.js';
import { Lote, caja, cil, bola, aro, torno, forma, lamina, brilla, resplandor, conSala } from './obra.js';
import { textura, simbolo, texto, papel, jardin, TINTAS, azar } from './dibujos.js';
import { picto } from './mansion.js';
import { TIPOS, rayo, agua, DIBUJOS } from './tipos.js';
import { escudo, VENTANAS } from './papeles.js';

const PI = Math.PI;
const seq = n => Array.from({ length: n }, (_, i) => i);
export const lerp = (a, b, k) => a + (b - a) * k;
export const mete = (g, o, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z);
  g.add(o);
  return o;
};
export const M = (...p) => {
  const l = new Lote();
  p.forEach(a => (Array.isArray(a) ? l.pon(...a) : l.pon(a)));
  return l.malla();
};
const LATON = '#c4a468';
const chapa = (w, h, f, o = {}) =>
  lamina(
    w,
    h,
    textura(Math.round(w * 1000), Math.round(h * 1000), (c, W, H) => {
      c.fillStyle = o.f || LATON;
      c.fillRect(0, 0, W, H);
      f(c, W, H);
    }),
    { rug: 0.5, metal: 0.2, ...o },
  );
const chispa = (color = 0x60ff80, r = 0.011) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 14), brilla(color));
  m.visible = false;
  return m;
};
const rotulo = (g, t, w, y, px = 40, h = 0.06) =>
  mete(
    g,
    chapa(w, h, (c, W, H) => texto(c, t, W / 2, H * 0.54, px, '#24140a')),
    0,
    y,
    0.012,
  );
const bulbo = (r = 0.016) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), brilla(0x3a2410));

// ---------- ruedas de números ----------
let atlas;
export function rueda(r, w) {
  atlas = textura(1000, 128, (c, W, h) => {
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#c4a260' : '#ceae70';
      c.fillRect(i * 100, 0, 100, h);
      texto(c, String(i), i * 100 + 50, h * 0.54, 104, '#1d1208');
    }
  });
  const m0 = lamina(1, 1, atlas, { rug: 0.45, metal: 0.3 }).material;
  const g = new THREE.Group();
  const ps = [];
  const us = [];
  const ns = [];
  const lado = 2 * r * Math.tan(PI / 10);
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    const o = new THREE.PlaneGeometry(w, lado).toNonIndexed();
    const u = o.attributes.uv;
    for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / 10);
    o.rotateX(-a);
    o.translate(0, Math.sin(a) * r, Math.cos(a) * r);
    ps.push(...o.attributes.position.array);
    us.push(...u.array);
    ns.push(...o.attributes.normal.array);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3));
  const m = new THREE.Mesh(o, m0);
  m.castShadow = true;
  g.add(m, M([cil(r * 0.96, r * 0.96, w + 0.006, 'laton', 0x9a8060, 20), 0, 0, 0, 0, 0, PI / 2]));
  return g;
}
const flecha = (x, y, z, arr, t) => {
  const s = new THREE.Shape();
  s.moveTo(-t, 0);
  s.lineTo(t, 0);
  s.lineTo(0, t * 0.95 * (arr ? 1 : -1));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), brilla(0xf0cf88, 0.85));
  m.material.side = 2;
  m.position.set(x, y, z);
  return m;
};
// `zona` y `cada` se pasan aparte porque también las usan el candado y la puerta principal
export function ruedas(g, zona, cada, jugada, valores, xs, y, z, r, w) {
  const rs = xs.map((x, i) => {
    const q = rueda(r, w);
    mete(g, q, x, y, z);
    g.add(flecha(x, y + r + 0.018, z + r * 0.7, 1, w * 0.32), flecha(x, y - r - 0.018, z + r * 0.7, 0, w * 0.32));
    zona(g, w * 1.25, r * 2.2, 0.08, x, y + r * 1.02, z + r, () => jugada(i, 1), 'Subir');
    zona(g, w * 1.25, r * 2.2, 0.08, x, y - r * 1.2, z + r, () => jugada(i, -1), 'Bajar');
    return q;
  });
  cada((v, dt) =>
    rs.forEach((q, i) => {
      let d = ((valores(v)[i] * PI) / 5 - q.rotation.x) % (2 * PI);
      if (d > PI) d -= 2 * PI;
      if (d < -PI) d += 2 * PI;
      q.rotation.x += d * Math.min(1, dt * 14);
    }),
  );
}

// ---------- piezas sueltas ----------
const engrana = (z, u, num = true) => {
  const r = z * u;
  const n = z * 4;
  const s = new THREE.Shape();
  const R = r + u * 0.16;
  const q = r - u * 0.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const b = (PI * 2) / n;
    for (const [k, rr] of [
      [0, q],
      [0.22, q],
      [0.32, R],
      [0.66, R],
      [0.78, q],
    ]) {
      const t = a + b * k;
      s[i || k ? 'lineTo' : 'moveTo'](Math.cos(t) * rr, Math.sin(t) * rr);
    }
  }
  s.closePath();
  const o = new THREE.Group();
  o.add(
    M(
      [forma(s, 0.02, 'laton', z % 2 ? 0xffffff : 0xd8c0a0, 0.001)],
      [cil(r * 0.3, r * 0.3, 0.032, 'hierro', 0xffffff, 18), 0, 0, 0.012, PI / 2],
    ),
  );
  if (num) {
    const e = lamina(
      r * 0.9,
      r * 0.9,
      textura(128, 128, c => {
        c.fillStyle = '#efe2bf';
        c.beginPath();
        c.arc(64, 64, 63, 0, 7);
        c.fill();
        texto(c, String(n), 64, 68, 76, '#24140a');
      }),
      { alfa: true },
    );
    mete(o, e, 0, 0, 0.0295);
  }
  return o;
};
const tramo = (f, q, t = 0xffffff) => {
  const l = new Lote();
  const R = q * 0.13;
  const brazos = { r: [0, 2], c: [0, 1], t: [0, 1, 2] }[f];
  for (const k of brazos) {
    const a = PI / 2 - (k * PI) / 2;
    l.pon(cil(R, R, q * 0.5, 'cobre', t, 16), Math.cos(a) * q * 0.25, Math.sin(a) * q * 0.25, 0, 0, 0, a - PI / 2).pon(
      cil(R * 1.35, R * 1.35, q * 0.09, 'cobre', 0xd8b090, 16),
      Math.cos(a) * q * 0.43,
      Math.sin(a) * q * 0.43,
      0,
      0,
      0,
      a - PI / 2,
    );
  }
  l.pon(bola(R * 1.22, 'cobre', t, 16));
  const o = new THREE.Group();
  o.add(l.malla());
  return o;
};
const tomoDe = (p, i) => {
  const an = 0.098;
  const H = 0.44;
  const o = M([caja(an - 0.004, H, 0.2, 'cuero', 0x24553a, 0.006), 0, 0, -0.1]);
  const e = lamina(
    an - 0.008,
    H - 0.012,
    textura(100, 460, (c, w, h) => {
      const q = c.createLinearGradient(0, 0, w, 0);
      q.addColorStop(0, '#0e2418');
      q.addColorStop(0.5, '#24553a');
      q.addColorStop(1, '#0c2015');
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#b8923e';
      for (const y of [10, h - 16]) c.fillRect(0, y, w, 5);
      const a = (1 - p.c[i]) * h;
      const b = (1 - p.c[i + 1]) * h;
      for (const [k, gr] of [
        ['#6a4a14', 18],
        ['#f0c860', 12],
      ]) {
        c.strokeStyle = k;
        c.lineWidth = gr;
        c.beginPath();
        c.moveTo(-4, a);
        c.bezierCurveTo(w / 2, a, w / 2, b, w + 4, b);
        c.stroke();
      }
    }),
    { rug: 0.5 },
  );
  mete(o, e, 0, 0, 0.003);
  return o;
};
const tarroDe = (p, i) => {
  const [n, t] = TIPOS.tarros.COSAS[p.c[i]];
  const o = M(
    [
      torno(
        [
          [0, 0],
          [0.055, 0],
          [0.058, 0.01],
          [0.058, 0.12],
          [0.045, 0.14],
          [0.045, 0.15],
        ],
        'liso',
        t,
        22,
      ),
    ],
    [cil(0.05, 0.05, 0.022, 'madera', 0xb08a68, 20), 0, 0.16, 0],
  );
  mete(
    o,
    lamina(
      0.096,
      0.05,
      textura(240, 125, (c, w, h) => {
        papel(c, w, h, i + 60, '#efe6cc');
        texto(c, n, w / 2, h * 0.54, n.length > 6 ? 54 : 70, '#2a180a');
      }),
      { rug: 0.9 },
    ),
    0,
    0.07,
    0.0595,
  );
  return o;
};
const azulejo = (p, i, q) => {
  const o = M([caja(q - 0.006, q - 0.006, 0.022, 'liso', 0xd8c8a0, 0.003)]);
  const x = i % 3;
  const y = (i / 3) | 0;
  mete(
    o,
    lamina(
      q - 0.012,
      q - 0.012,
      textura(256, 256, (c, w) => {
        c.translate(-x * w, -y * w);
        escudo(c, w * 3, p);
      }),
      { rug: 0.25 },
    ),
    0,
    0,
    0.0115,
  );
  return o;
};
const tumba = (o, y = 0, z = 0) => {
  const g = new THREE.Group();
  o.rotation.x = -PI / 2;
  o.position.set(0, y, z);
  g.add(o);
  return g;
};
// La pieza tal como se encuentra, apoyada en y = 0
export const PIEZA = {
  fusibles: p => {
    const g = new THREE.Group();
    p.caja.forEach((i, k) => {
      const f = fusible(p.v[i]);
      f.rotation.set(-PI / 2, 0, k ? 0.3 : -0.2);
      f.position.set(k ? 0.07 : -0.07, 0.04, 0);
      g.add(f);
    });
    return g;
  },
  libros: (p, i) => {
    const o = tumba(tomoDe(p, p.sueltos[i]), 0.21);
    o.children[0].rotation.z = 0.35;
    return o;
  },
  espejos: () => tumba(M([aro(0.055, 0.01, 'laton')], [cil(0.05, 0.05, 0.012, 'vidrio', 0xa0d0e0, 24), 0, 0, 0, PI / 2]), 0.015),
  tarros: (p, i) => tarroDe(p, i + 3),
  laminas: p => {
    const g = new THREE.Group();
    g.add(
      M(
        ...seq(p.k).map(k => [
          cil(0.026, 0.026, 0.3, 'liso', TINTAS[k], 16),
          0,
          k > 1 ? 0.07 : 0.028,
          (k % 2 ? 0.03 : -0.03) + (k > 1 ? 0.004 : 0),
          0,
          0,
          PI / 2,
        ]),
        [aro(0.055, 0.006, 'cobre'), 0, 0.045, 0, 0, PI / 2],
      ),
    );
    return g;
  },
  tuberias: (p, i) => tumba(tramo(p.f[p.falta[i]], 0.2), 0.03),
  escudo: p => tumba(azulejo(p, 8, 0.2), 0.013),
  engranajes: (p, i) => tumba(engrana(p.g[p.falta[i]], 0.017), 0.004),
};
const fusible = a => {
  const f = M(
    [cil(0.036, 0.036, 0.1, 'liso', 0xe6dcc0, 18)],
    [cil(0.039, 0.039, 0.032, 'laton', 0xffffff, 18), 0, 0.062, 0],
    [cil(0.039, 0.039, 0.032, 'laton', 0xffffff, 18), 0, -0.062, 0],
  );
  mete(
    f,
    lamina(
      0.066,
      0.066,
      textura(132, 132, (c, w, h) => {
        c.fillStyle = '#e8dfc4';
        c.fillRect(0, 0, w, h);
        texto(c, String(a), w / 2, h * 0.55, 108, '#7a140c');
      }),
      { rug: 0.6 },
    ),
    0,
    0,
    0.037,
  );
  return f;
};

export const MEC = {
  fusibles(g, p, K) {
    const xs = [-0.28, 0, 0.28];
    const ys = [0.17, -0.05];
    const l = new Lote();
    l.pon(caja(1.1, 0.02, 0.1, 'hierro', 0x909888), 0, -0.4, 0.07);
    for (const x of xs) {
      for (const y of ys) {
        l.pon(caja(0.12, 0.2, 0.02, 'negro', 0xffffff, 0.006), x, y, 0.02)
          .pon(caja(0.06, 0.02, 0.05, 'cobre'), x, y + 0.085, 0.04)
          .pon(caja(0.06, 0.02, 0.05, 'cobre'), x, y - 0.085, 0.04);
      }
    }
    g.add(l.malla());
    mete(
      g,
      chapa(
        0.94,
        0.13,
        (c, w, h) => TIPOS.fusibles.LINEAS.forEach((q, i) => picto(c, q, w / 2 + xs[i] * 1000, h * 0.52, 46, '#24180c')),
        { f: '#d8d0b4', metal: 0 },
      ),
      0,
      0.42,
      0.014,
    );
    mete(
      g,
      chapa(0.9, 0.055, (c, w, h) => texto(c, `Huecos de arriba: máximo ${p.tope} A`, w / 2, h * 0.55, 42, '#f4e6c8'), {
        f: '#8c1f16',
        metal: 0,
      }),
      0,
      0.315,
      0.014,
    );
    const lu = xs.map(x => mete(g, bulbo(), x + 0.1, 0.42, 0.03));
    const hay = (S, i) => !p.caja.includes(i) || K.tiene(S, 0);
    const fs = p.v.map((a, i) => {
      const f = fusible(a);
      g.add(f);
      K.zona(
        f,
        0.13,
        0.2,
        0.06,
        0,
        0,
        0.02,
        (S, ui) => {
          const h = S.e.fusibles.h.indexOf(i);
          if (ui.mano !== null && ui.mano !== i && h >= 0) {
            const m = ui.mano;
            ui.mano = null;
            return { a: { i: m, j: h } };
          }
          if (h >= 0) {
            ui.mano = null;
            return { a: { i, j: -1 } };
          }
          ui.mano = ui.mano === i ? null : i;
          return ui.mano === null ? null : { di: `Fusible de ${a} A. Toca el hueco donde va.` };
        },
        `Fusible de ${a} A`,
        S => hay(S, i),
      );
      return f;
    });
    seq(6).forEach(j =>
      K.zona(
        g,
        0.17,
        0.21,
        0.02,
        xs[j % 3],
        ys[(j / 3) | 0],
        0.04,
        (S, ui) => {
          if (ui.mano === null) return { di: 'Elige antes un fusible de la bandeja.' };
          const i = ui.mano;
          ui.mano = null;
          return { a: { i, j } };
        },
        'Hueco',
      ),
    );
    K.cada((e, dt, T, ui, S) => {
      fs.forEach((f, i) => {
        const j = e.h.indexOf(i);
        f.visible = hay(S, i);
        const sel = K.mira(ui) && ui.mano === i;
        const k = Math.min(1, dt * 12);
        f.position.set(
          lerp(f.position.x, j >= 0 ? xs[j % 3] : -0.44 + i * 0.176, k),
          lerp(f.position.y, j >= 0 ? ys[(j / 3) | 0] : -0.3 + (sel ? 0.03 : 0), k),
          lerp(f.position.z, j >= 0 ? 0.08 : 0.075 + (sel ? 0.05 : 0), k),
        );
      });
      p.pide.forEach((q, n) => {
        const a = e.h[n];
        const b = e.h[n + 3];
        lu[n].material.color.setHex(a !== null && b !== null && p.v[a] + p.v[b] === q ? 0x60ff70 : 0x40140a);
      });
    });
  },
  libros(g, p, K) {
    const n = p.n;
    const an = 0.098;
    const H = 0.44;
    const x0 = (-(n - 1) / 2) * an;
    const b = new THREE.Group();
    mete(g, b, 0, 0.02, 0.235);
    g.add(
      M(
        [caja(1.16, 0.04, 0.26, 'madera', 0xb08c78, 0.005), 0, -0.225, 0.13],
        [caja(1.16, 0.04, 0.26, 'madera', 0xb08c78, 0.005), 0, 0.285, 0.13],
        ...[-1, 1].map(s => [
          caja(0.58 - (n * an) / 2 - 0.05, 0.48, 0.24, 'madera', 0x8a6a5a, 0.008),
          (s * (0.58 + (n * an) / 2 + 0.05)) / 2,
          0.03,
          0.12,
        ]),
      ),
    );
    for (const [s, v] of [
      [-1, p.c[0]],
      [1, p.c[n]],
    ])
      b.add(M([caja(0.045, 0.03, 0.012, 'laton', 0xffe0a0, 0.004), s * ((n * an) / 2 + 0.032), (v - 0.5) * H, 0.012]));
    const bs = seq(n).map(i => {
      const o = tomoDe(p, i);
      b.add(o);
      o.userData.p = mete(o, chispa(), 0, -H / 2 + 0.045, 0.006);
      return o;
    });
    seq(n).forEach(j =>
      K.zona(
        b,
        an,
        H,
        0.05,
        x0 + j * an,
        0,
        0.02,
        (S, ui) => {
          const l = S.e.libros.l;
          const q = l[j];
          if (ui.mano !== null && l[ui.mano] === -1) ui.mano = null;
          if (ui.mano === null) {
            if (q >= 0) {
              ui.mano = j;
              return { di: 'Toca otro libro para cambiarlos de sitio.' };
            }
            const s = [0, 1].find(k => K.tiene(S, k) && !l.includes(p.sueltos[k]));
            return s === undefined ? { di: 'Aquí falta un libro verde como estos.', son: 'no' } : { a: { t: 'pon', i: s, j } };
          }
          const i = ui.mano;
          ui.mano = null;
          return i === j ? null : { a: { i, j } };
        },
        'Libro verde',
      ),
    );
    rotulo(g, 'Que la línea no se rompa', 0.7, -0.4, 48, 0.09);
    K.cada((e, dt, T, ui, S) =>
      bs.forEach((o, i) => {
        const j = e.l.indexOf(i);
        o.visible = j >= 0;
        if (j < 0) return;
        const k = Math.min(1, dt * 10);
        const u = o.userData;
        if (!u.ya) {
          o.position.x = x0 + j * an;
          u.ya = 1;
        }
        o.position.x = lerp(o.position.x, x0 + j * an, k);
        o.position.z = lerp(o.position.z, K.mira(ui) && ui.mano === j ? 0.07 : 0, k);
        u.p.visible = S.pistas.libros >= 3 && i === j;
      }),
    );
  },
  llaves(g, p, K) {
    const n = p.k.length;
    const q = n > 5 ? 0.18 : 0.2;
    const xs = seq(n).map(i => (i - (n - 1) / 2) * q);
    const HY = 0.24;
    const l = new Lote();
    l.pon(caja(1.12, 0.02, 0.1, 'madera', 0xa08070), 0, -0.42, 0.05).pon(
      caja(1.12, 0.015, 0.1, 'madera', 0xa08070),
      0,
      -0.14,
      0.05,
    );
    for (const x of xs) {
      l.pon(cil(0.008, 0.008, 0.06, 'laton', 0xffffff, 8), x, HY, 0.03, PI / 2).pon(
        bola(0.013, 'laton', 0xffffff, 10),
        x,
        HY,
        0.065,
      );
    }
    g.add(l.malla());
    rotulo(g, 'Cada una en su gancho', 0.62, 0.43, 48, 0.09);
    mete(
      g,
      chapa(1.16, 0.8, () => {}, { f: '#8f8468', rug: 1, metal: 0 }),
      0,
      -0.03,
      0.004,
    );
    const col = {
      hierro: ['hierro', 0xc8b8a8],
      cobre: ['cobre', 0xffffff],
      latón: ['laton', 0xffffff],
      plata: ['plata', 0xffffff],
      negra: ['negro', 0xffffff],
      hueso: ['liso', 0xe8dcc0],
    };
    const lados = { hierro: 0, cobre: 4, latón: 3, plata: 6, negra: 5, hueso: 8 };
    const ks = p.k.map((t, i) => {
      const [m, c] = col[t];
      const l = new Lote();
      const N = lados[t];
      if (!N) {
        l.pon(aro(0.03, 0.008, m, c), 0, -0.03, 0);
      } else {
        for (let k = 0; k < N; k++) {
          const a = (k * 2 * PI) / N + (N === 4 ? PI / 4 : PI / 2);
          const b = a + (2 * PI) / N;
          const r = 0.036;
          l.pon(
            caja(2 * r * Math.sin(PI / N) + 0.01, 0.014, 0.014, m, c),
            ((Math.cos(a) + Math.cos(b)) * r) / 2,
            ((Math.sin(a) + Math.sin(b)) * r) / 2 - 0.03,
            0,
            0,
            0,
            (a + b) / 2 + PI / 2,
          );
        }
      }
      l.pon(cil(0.0085, 0.0085, 0.14, m, c, 10), 0, -0.13, 0)
        .pon(caja(0.04, 0.014, 0.012, m, c), 0.024, -0.19, 0)
        .pon(caja(0.03, 0.014, 0.012, m, c), 0.018, -0.165, 0);
      const o = l.malla();
      mete(
        o,
        lamina(
          0.165,
          0.066,
          textura(300, 120, (c, w, h) => {
            c.fillStyle = '#e2d6b2';
            c.fillRect(0, 0, w, h);
            texto(c, t, w / 2, h * 0.52, 92, '#2a180a');
          }),
          { rug: 0.9 },
        ),
        0,
        -0.1,
        0.016,
      );
      g.add(o);
      const nom = 'Llave ' + (t === 'negra' ? '' : 'de ') + t;
      K.zona(
        o,
        0.17,
        0.24,
        0.05,
        0,
        -0.1,
        0.02,
        (S, ui) => {
          const h = S.e.llaves.g.indexOf(i);
          if (ui.mano !== null && ui.mano !== i && h >= 0) {
            const m = ui.mano;
            ui.mano = null;
            return { a: { i: m, j: h } };
          }
          if (h >= 0 && ui.mano === i) {
            ui.mano = null;
            return { a: { i, j: -1 } };
          }
          ui.mano = i;
          return { di: nom + '. Toca un gancho.' };
        },
        nom,
      );
      return o;
    });
    xs.forEach((x, j) =>
      K.zona(
        g,
        q * 0.95,
        0.36,
        0.02,
        x,
        0.13,
        0.03,
        (S, ui) => {
          if (ui.mano === null) return { di: 'Elige antes una llave.' };
          const i = ui.mano;
          ui.mano = null;
          return { a: { i, j } };
        },
        'Gancho',
      ),
    );
    K.cada((e, dt, T, ui) =>
      ks.forEach((o, i) => {
        const j = e.g.indexOf(i);
        const sel = K.mira(ui) && ui.mano === i;
        const k = Math.min(1, dt * 11);
        o.position.set(
          lerp(o.position.x, xs[j >= 0 ? j : i], k),
          lerp(o.position.y, (j >= 0 ? HY : -0.17) + (sel ? 0.02 : 0), k),
          lerp(o.position.z, sel ? 0.13 : 0.065, k),
        );
      }),
    );
  },
  espejos(g, p, K) {
    const q = 0.152;
    const W = 6;
    const H = 5;
    const px = x => (x - 2.5) * q;
    const py = y => (2 - y) * q - 0.08;
    const Z = 0.05;
    const l = new Lote();
    l.pon(caja(W * q + 0.03, H * q + 0.03, 0.02, 'negro', 0x8a8a90), 0, -0.08, 0.008);
    for (let i = 0; i <= W; i++) l.pon(caja(0.003, H * q, 0.004, 'laton', 0x807050), px(i) - q / 2, -0.08, 0.02);
    for (let i = 0; i <= H; i++) l.pon(caja(W * q, 0.003, 0.004, 'laton', 0x807050), 0, py(i) + q / 2, 0.02);
    p.g.forEach((f, y) =>
      [...f].forEach((c, x) => {
        if (c === '#') l.pon(caja(q * 0.92, q * 0.92, 0.07, 'piedra', 0xb0a898, 0.008), px(x), py(y), 0.045);
      }),
    );
    const ex = px(0) - q * 0.88;
    const sx = px(5) + q * 0.82;
    const ey = py(p.entra);
    const sy = py(p.sale);
    l.pon(cil(0.035, 0.03, 0.07, 'laton', 0xffffff, 16), ex - 0.02, ey, Z, 0, 0, PI / 2)
      .pon(aro(0.034, 0.006, 'laton'), ex + 0.035, ey, Z, 0, PI / 2)
      .pon(cil(0.03, 0.045, 0.06, 'laton', 0xffffff, 16), sx, sy, Z, 0, 0, PI / 2);
    g.add(l.malla());
    const bom = p.o.map((_, i) => mete(g, bulbo(0.018), (i - (p.o.length - 1) / 2) * 0.09, 0.43, 0.02));
    rotulo(g, '', 0.5, 0.43);
    const cr = p.o.map(([x, y]) =>
      mete(
        g,
        new THREE.Mesh(
          new THREE.OctahedronGeometry(0.036),
          conSala(
            new THREE.MeshStandardMaterial({
              color: 0x9ad0e8,
              roughness: 0.08,
              metalness: 0,
              emissive: 0x9ad8ff,
              emissiveIntensity: 0.05,
              flatShading: true,
              envMapIntensity: 1.5,
            }),
          ),
        ),
        px(x),
        py(y),
        Z,
      ),
    );
    const no = { di: 'La lámpara está encendida, pero la luz sale borrosa. En el soporte falta una pieza redonda.', son: 'no' };
    const lente = S => (S.e.espejos.lente ? { di: 'La lente está en su sitio.' } : K.tiene(S, 0) ? { a: { t: 'lente' } } : no);
    const es = p.m.map(([x, y], i) => {
      const o = M(
        [caja(0.142, 0.016, 0.06, 'plata', 0xffffff, 0.003)],
        [cil(0.024, 0.028, 0.03, 'laton', 0xffffff, 14), 0, 0, -0.03, PI / 2],
      );
      mete(g, o, px(x), py(y), Z);
      o.rotation.z = PI / 4;
      o.userData.p = mete(g, chispa(), px(x) + q * 0.37, py(y) + q * 0.37, 0.03);
      K.zona(
        g,
        q * 0.97,
        q * 0.97,
        0.06,
        px(x),
        py(y),
        Z,
        S => (S.e.espejos.lente ? { a: { t: 'g', i } } : lente(S)),
        'Girar el espejo',
      );
      return o;
    });
    K.zona(g, 0.15, 0.2, 0.12, ex, ey, Z, lente, 'Soporte de la lente');
    const len = mete(
      g,
      M(
        [aro(0.034, 0.006, 'laton'), 0, 0, 0, 0, PI / 2],
        [cil(0.031, 0.031, 0.008, 'vidrio', 0xa0d0e0, 20), 0, 0, 0, 0, 0, PI / 2],
      ),
      ex + 0.035,
      ey,
      Z,
    );
    mete(g, resplandor(0xffe0a0, 0.22, 0.8), ex + 0.02, ey, Z + 0.02);
    const dif = mete(g, resplandor(0xffd080, 0.5, 0.35), ex + 0.13, ey, Z + 0.02);
    const mr = brilla(0xffe6a8, 1.4);
    const hz = seq(60).map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.009, 0.009), mr);
      g.add(m);
      return m;
    });
    let antes = '';
    K.cada((e, dt, T, ui, S) => {
      es.forEach((o, i) => {
        o.rotation.z = lerp(o.rotation.z, e.g[i] ? -PI / 4 : PI / 4, Math.min(1, dt * 14));
        o.userData.p.visible = S.pistas.espejos >= 3 && p.real[i] && e.g[i] === p.sol[i];
      });
      const on = !!e.lente;
      len.visible = on;
      dif.visible = !on;
      const c = on + e.g.join('');
      if (c === antes) return;
      antes = c;
      const r = rayo(p, e.g);
      hz.forEach((m, i) => {
        const a = r.camino[i];
        const b = r.camino[i + 1];
        m.visible = on && !!b;
        if (!m.visible) return;
        const f = b[0] < 0 || b[0] >= W || b[1] < 0 || b[1] >= H || p.g[b[1]][b[0]] === '#' ? 0.5 : 1;
        const X = px(a[0]);
        const Y = py(a[1]);
        const dx = (px(b[0]) - X) * f;
        const dy = (py(b[1]) - Y) * f;
        const s0 = i ? 0 : 0.4;
        m.position.set(X + (dx * (1 + s0)) / 2, Y + (dy * (1 + s0)) / 2, Z);
        m.scale.x = q * f * (1 - s0);
        m.rotation.z = dy ? PI / 2 : 0;
      });
      let nn = 0;
      p.o.forEach(([x, y], i) => {
        const v = on && r.toca.has(x + ',' + y);
        nn += v;
        cr[i].material.emissiveIntensity = v ? 1.6 : 0.05;
      });
      bom.forEach((b, i) => b.material.color.setHex(i < nn ? 0xffd870 : 0x40301a));
    });
  },
  tarros(g, p, K) {
    const MY = -0.352;
    const XB = -0.105;
    const XM = 0.345;
    const l = new Lote();
    l.pon(
      torno(
        [
          [0.1, 0],
          [0.12, 0.02],
          [0.05, 0.05],
          [0.045, 0.2],
          [0.06, 0.23],
        ],
        'hierro',
        0xc04838,
        24,
      ),
      XB,
      MY,
      0.16,
    )
      .pon(cil(0.185, 0.185, 0.03, 'hierro', 0xc04838, 36), XB, MY + 0.34, 0.16, PI / 2)
      .pon(aro(0.185, 0.011, 'laton'), XB, MY + 0.34, 0.178)
      .pon(caja(0.38, 0.012, 0.2, 'laton', 0xffffff, 0.004), XB, MY + 0.55, 0.16)
      .pon(cil(0.02, 0.02, 0.08, 'hierro', 0xffffff, 10), XB, MY + 0.51, 0.16);
    for (const x of [-0.09, 0.09]) l.pon(aro(0.07, 0.003, 'negro'), XB + x, MY + 0.558, 0.16, PI / 2);
    l.pon(caja(0.36, 0.02, 0.16, 'madera', 0xb8b098), -0.52, MY + 0.28, 0)
      .pon(caja(0.02, 0.1, 0.1, 'madera', 0xb8b098), -0.65, MY + 0.22, -0.02)
      .pon(caja(0.02, 0.1, 0.1, 'madera', 0xb8b098), -0.39, MY + 0.22, -0.02)
      .pon(caja(0.56, 0.05, 0.16, 'madera', 0xb8b098), XM, 0.36, 0)
      .pon(caja(0.05, 0.72, 0.16, 'madera', 0xb8b098), XM - 0.255, 0, 0)
      .pon(caja(0.05, 0.72, 0.16, 'madera', 0xb8b098), XM + 0.255, 0, 0)
      .pon(caja(0.46, 0.7, 0.02, 'negro'), XM, 0, -0.09);
    g.add(l.malla());
    mete(
      g,
      chapa(0.17, 0.13, (c, w, h) => picto(c, 'polea', w / 2, h / 2, 50, '#24140a')),
      XM,
      0.46,
      0.02,
    );
    const m0 = p.min;
    const ang = v => 2.3 - (v < m0 ? 0 : 0.5 + ((v - m0) / 10) * 4.1);
    mete(
      g,
      lamina(
        0.34,
        0.34,
        textura(400, 400, c => {
          c.fillStyle = '#ece4cc';
          c.beginPath();
          c.arc(200, 200, 198, 0, 7);
          c.fill();
          c.strokeStyle = '#a8281a';
          c.lineWidth = 26;
          c.beginPath();
          c.arc(200, 200, 166, -(ang(0) + 0.12), -ang(m0) + 0.12, false);
          c.stroke();
          for (let v = m0; v <= m0 + 10; v++) {
            const a = ang(v);
            const x = Math.cos(a);
            const y = -Math.sin(a);
            c.strokeStyle = '#24140a';
            c.lineWidth = 6;
            c.beginPath();
            c.moveTo(200 + x * 188, 200 + y * 188);
            c.lineTo(200 + x * 168, 200 + y * 168);
            c.stroke();
            texto(c, String(v), 200 + x * 134, 200 + y * 134, 50, '#24140a');
          }
          texto(c, 'kg', 200, 262, 40, '#24140a');
        }),
        { alfa: true },
      ),
      XB,
      MY + 0.34,
      0.177,
    );
    const ag = new THREE.Group();
    const am = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.008, 0.003), brilla(0x1a0c06));
    am.position.x = 0.05;
    ag.add(am);
    mete(g, ag, XB, MY + 0.34, 0.181);
    const ban = mete(g, new THREE.Group(), XM, -0.3, 0.03);
    ban.add(
      M(
        [caja(0.44, 0.02, 0.24, 'madera', 0xc0a088, 0.004)],
        ...[-0.14, 0, 0.14].map(x => [aro(0.06, 0.003, 'negro'), x, 0.012, 0.03, PI / 2]),
      ),
    );
    mete(
      g,
      M([cil(0.012, 0.012, 0.2, 'hierro', 0xffffff, 10), 0, 0.1, 0], [bola(0.03, 'liso', 0xb02a1a), 0, 0.21, 0]),
      XM + 0.34,
      0.02,
      0.06,
    );
    g.add(M([caja(0.09, 0.16, 0.06, 'hierro', 0xffffff, 0.008), XM + 0.34, 0, 0.02]));
    const N = i => TIPOS.tarros.COSAS[p.c[i]][0];
    const hay = (S, i) => i < 3 || K.tiene(S, i - 3);
    const peso = e => e.b.reduce((a, i) => a + p.v[i], 0);
    const marca = e => (peso(e) >= m0 ? `La báscula marca ${peso(e)} kg.` : 'La aguja no sale de la zona roja.');
    const ts = seq(5).map(i => {
      const o = tarroDe(p, i);
      g.add(o);
      K.zona(
        o,
        0.13,
        0.2,
        0.13,
        0,
        0.09,
        0,
        (S, ui) => {
          const e = S.e.tarros;
          if (e.b.includes(i) || e.m.includes(i)) {
            ui.mano = null;
            return { a: { i, j: 0 } };
          }
          ui.mano = ui.mano === i ? null : i;
          return ui.mano === null ? null : { di: `${N(i)}. Toca la báscula o el montaplatos.` };
        },
        'Tarro: ' + N(i),
        S => hay(S, i),
      );
      return o;
    });
    const pon = j => (S, ui) => {
      if (ui.mano === null) return j === 1 && S.e.tarros.b.length ? { di: marca(S.e.tarros) } : { di: 'Elige antes un tarro.' };
      const i = ui.mano;
      ui.mano = null;
      return { a: { i, j } };
    };
    K.zona(g, 0.42, 0.66, 0.16, XB, MY + 0.4, 0.12, pon(1), 'Báscula');
    K.zona(g, 0.46, 0.6, 0.04, XM, 0, 0, pon(2), 'Montaplatos');
    K.zona(g, 0.16, 0.34, 0.12, XM + 0.34, 0.06, 0.08, () => ({ a: { t: 'sube' } }), 'Tirar de la palanca');
    let av = 0;
    const an = mete(g, new THREE.Group(), XM, -0.27, 0.1);
    K.cada((e, dt, T, ui, S) => {
      ts.forEach((o, i) => {
        o.visible = hay(S, i);
        const b = e.b.indexOf(i);
        const m = e.m.indexOf(i);
        const sel = K.mira(ui) && ui.mano === i;
        const k = Math.min(1, dt * 11);
        const [x, y, z] =
          b >= 0
            ? [XB - 0.09 + b * 0.18, MY + 0.558, 0.16]
            : m >= 0
              ? [XM - 0.14 + m * 0.14, ban.position.y + 0.012, 0.06]
              : [
                  i < 2 ? -0.6 + i * 0.16 : -0.665 + (i - 2) * 0.15,
                  MY + (i < 2 ? 0.292 : 0) + (sel ? 0.05 : 0),
                  i < 2 ? 0.02 : 0.34,
                ];
        o.position.set(lerp(o.position.x, x, k), lerp(o.position.y, y, k), lerp(o.position.z, z, k));
      });
      const q = peso(e);
      ag.rotation.z = lerp(ag.rotation.z || 2.3, ang(q) + (q ? Math.sin(T * 9) * 0.006 : 0), dt * 5);
      if (S.hecho.tarros) {
        av = Math.min(1, av + dt * 0.5);
        if (av > 0.5) e.m.forEach(i => (ts[i].visible = false));
      }
      ban.position.y = -0.3 + Math.sin(av * PI) * 0.6;
      an.visible = av >= 1;
    });
    return { ancla: an, w: 1.64, h: 1.02, cy: 0.03 };
  },
  botellas(g, p, K) {
    const q = 0.112;
    const n = 7;
    const X0 = -0.235;
    const Y0 = 0.235;
    const l = new Lote();
    l.pon(caja(n * q + 0.02, n * q + 0.02, 0.02, 'negro', 0x8a7060), X0 + q * 3, Y0 - q * 3, 0.01);
    for (let i = 0; i <= n; i++) {
      l.pon(caja(0.01, n * q, 0.2, 'madera', 0xb08c70), X0 + (i - 0.5) * q, Y0 - q * 3, 0.11).pon(
        caja(n * q, 0.01, 0.2, 'madera', 0xb08c70),
        X0 + q * 3,
        Y0 - (i - 0.5) * q,
        0.11,
      );
    }
    g.add(l.malla());
    const num = (w, h, f) => chapa(w, h, f, { f: '#d8caa2', rug: 0.9, metal: 0 });
    mete(
      g,
      num(0.2, n * q, (c, W, H) =>
        p.f.forEach((l, i) => texto(c, l.join(' '), W / 2, (H * (i + 0.53)) / n, l.length > 2 ? 60 : 82, '#7a1c12')),
      ),
      X0 - q / 2 - 0.105,
      Y0 - q * 3,
      0.2,
    );
    mete(
      g,
      num(n * q, 0.2, (c, W, H) =>
        p.c.forEach((l, i) =>
          l.forEach((v, k) =>
            texto(
              c,
              String(v),
              (W * (i + 0.5)) / n,
              H * (l.length === 1 ? 0.75 : l.length === 2 ? (k ? 0.75 : 0.3) : 0.2 + k * 0.31),
              l.length > 2 ? 58 : 80,
              '#7a1c12',
            ),
          ),
        ),
      ),
      X0 + q * 3,
      Y0 + q / 2 + 0.105,
      0.2,
    );
    const bg = new THREE.CylinderGeometry(0.043, 0.046, 0.14, 18);
    bg.rotateX(PI / 2);
    const cg = new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12);
    cg.rotateX(PI / 2);
    const bm = new THREE.InstancedMesh(
      bg,
      conSala(new THREE.MeshStandardMaterial({ color: 0x1f5a34, roughness: 0.12, emissive: 0x0a2412, envMapIntensity: 1.8 })),
      49,
    );
    const cm = new THREE.InstancedMesh(cg, conSala(new THREE.MeshStandardMaterial({ color: 0xd0392a, roughness: 0.6 })), 49);
    bm.frustumCulled = cm.frustumCulled = false;
    g.add(bm, cm);
    const m4 = new THREE.Matrix4();
    let an = '';
    K.cada(e => {
      const c = e.b.map(f => f.join('')).join('');
      if (c === an) return;
      an = c;
      e.b.forEach((f, y) =>
        f.forEach((v, x) => {
          const k = y * 7 + x;
          const s = v ? 1 : 0.0001;
          m4.makeScale(s, s, s).setPosition(X0 + x * q, Y0 - y * q, 0.13);
          bm.setMatrixAt(k, m4);
          m4.makeScale(s, s, s).setPosition(X0 + x * q, Y0 - y * q, 0.21);
          cm.setMatrixAt(k, m4);
        }),
      );
      bm.instanceMatrix.needsUpdate = cm.instanceMatrix.needsUpdate = true;
    });
    K.zona(
      g,
      n * q,
      n * q,
      0.05,
      X0 + q * 3,
      Y0 - q * 3,
      0.19,
      (S, ui, v) => {
        const x = Math.round((v.x - X0) / q);
        const y = Math.round((Y0 - v.y) / q);
        return x >= 0 && x < 7 && y >= 0 && y < 7 ? { a: { t: 'bot', i: y, j: x } } : null;
      },
      'Hueco del botellero',
    );
    // los toneles, en la pared de al lado, unidos por una tubería
    const E = K.mundo;
    const ancla = new THREE.Group();
    E.add(
      M(
        [cil(0.022, 0.022, 2.9, 'cobre', 0xffffff, 10), 6.95, 2.2, -9.42, 0, 0, PI / 2],
        [cil(0.022, 0.022, 5, 'cobre', 0xffffff, 10), 5.68, 2.2, -6.95, PI / 2],
        ...p.t.map((_, i) => [cil(0.018, 0.018, 1.5, 'cobre', 0xffffff, 10), 5.68, 1.45, -7.35 + i * 0.92]),
      ),
    );
    p.t.forEach((k, i) => {
      const f = new THREE.Group();
      const tapa = new THREE.Group();
      f.position.set(6.7, 0.44, -7.35 + i * 0.92);
      f.rotation.y = PI / 2;
      E.add(f);
      f.add(tapa);
      const d = lamina(
        0.62,
        0.62,
        textura(384, 384, (c, w) => {
          const r = azar(i + 3);
          c.beginPath();
          c.arc(192, 192, 190, 0, 7);
          c.clip();
          for (let x = 0; x < w; x += 48) {
            c.fillStyle = `hsl(26,38%,${22 + r() * 9}%)`;
            c.fillRect(x, 0, 47, w);
          }
          const a = 32;
          c.fillStyle = '#e8c47a';
          DIBUJOS[k].forEach((l, y) =>
            [...l].forEach((v, x) => {
              if (+v) c.fillRect(192 + (x - 3.5) * a, 178 + (y - 3.5) * a, a - 2, a - 2);
            }),
          );
        }),
        { alfa: true, rug: 0.7 },
      );
      d.material.depthWrite = true;
      d.material.alphaTest = 0.5;
      d.material.transparent = false;
      tapa.add(d);
      mete(
        tapa,
        M(
          [cil(0.018, 0.018, 0.09, 'laton', 0xffffff, 10), 0, 0, 0.04, PI / 2],
          [caja(0.07, 0.015, 0.015, 'laton'), 0, 0.02, 0.07],
        ),
        0,
        -0.25,
        0,
      );
      K.zona(
        f,
        0.74,
        0.74,
        0.12,
        0,
        0,
        0.05,
        S =>
          TIPOS.botellas.bien(p, S.e.botellas)
            ? { a: { t: 'tonel', i } }
            : { di: 'El grifo está bloqueado. Una tubería de cobre lo une al botellero.', son: 'no' },
        'Abrir el tonel',
        null,
        true,
      );
      if (k === p.k) {
        mete(f, new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), brilla(0x050302)), 0, 0, -0.004);
        mete(f, ancla, 0, -0.12, 0.06);
        K.cada((e, dt, T, ui, S) => {
          const v = S.hecho.botellas ? 1 : 0;
          tapa.position.y = lerp(tapa.position.y, v * -0.34, dt * 3);
          tapa.position.z = lerp(tapa.position.z, v * 0.16, dt * 3);
          tapa.rotation.x = lerp(tapa.rotation.x, v * -0.5, dt * 3);
        });
      }
    });
    return { ancla, d: 0.22 };
  },
  laminas(g, p, K) {
    const L = 0.8;
    const CY = 0.085;
    mete(
      g,
      lamina(
        L,
        L,
        textura(900, 900, (c, w) => jardin(c, w, p, 'base')),
        { rug: 0.9, brillo: 0.16 },
      ),
      0,
      CY,
      0.01,
    );
    const gx = k => (k - (p.k - 1) / 2) * 0.26;
    const no = {
      di: 'El plano está a medias: hay una casa y una verja, pero ningún camino. Las pinzas de colores están vacías.',
      son: 'no',
    };
    const hs = seq(p.k).map(k => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(L, L),
        new THREE.MeshBasicMaterial({
          map: textura(900, 900, (c, w) => {
            c.fillStyle = 'rgba(225,238,240,.07)';
            c.fillRect(0, 0, w, w);
            jardin(c, w, p, k);
          }),
          transparent: true,
          depthWrite: false,
        }),
      );
      m.renderOrder = 2 + k;
      mete(g, m, 0, CY, 0.016 + k * 0.004);
      m.userData.a = p.ini[k];
      g.add(M([caja(0.1, 0.03, 0.03, 'liso', TINTAS[k], 0.006), gx(k), CY + L / 2 + 0.012, 0.03]));
      const b = new THREE.Group();
      b.add(M([cil(0.066, 0.07, 0.03, 'liso', TINTAS[k], 28), 0, 0, 0, PI / 2], [aro(0.07, 0.008, 'laton'), 0, 0, 0.012]));
      mete(
        b,
        lamina(
          0.1,
          0.1,
          textura(128, 128, c => {
            c.strokeStyle = c.fillStyle = '#fff8e8';
            c.lineWidth = 13;
            c.beginPath();
            c.arc(64, 64, 36, -2.6, 1.6);
            c.stroke();
            c.beginPath();
            c.moveTo(82, 100);
            c.lineTo(38, 108);
            c.lineTo(58, 74);
            c.fill();
          }),
          { alfa: true, brillo: 0.4 },
        ),
        0,
        0,
        0.02,
      );
      mete(g, b, gx(k), -0.42, 0.03);
      K.zona(
        g,
        0.2,
        0.18,
        0.06,
        gx(k),
        -0.42,
        0.04,
        S => (S.e.laminas.puestas ? { a: { t: 'g', i: k } } : K.tiene(S, 0) ? { a: { t: 'pon' } } : no),
        'Girar la lámina ' + TIPOS.laminas.COL[k],
      );
      return { m, b };
    });
    K.zona(
      g,
      L,
      L,
      0.03,
      0,
      CY,
      0.03,
      S =>
        S.e.laminas.puestas ? { di: 'Gira cada lámina con el botón de su color.' } : K.tiene(S, 0) ? { a: { t: 'pon' } } : no,
      'Plano del jardín',
    );
    K.cada((e, dt) =>
      hs.forEach(({ m, b }, k) => {
        m.visible = !!e.puestas;
        const u = m.userData;
        let o = e.g[k];
        while (o < u.a - 0.5) o += 4;
        u.a = lerp(u.a, o, Math.min(1, dt * 7));
        if (u.a > 4 && o >= 4 && Math.abs(o - u.a) < 0.01) u.a -= 4;
        m.rotation.z = (-u.a * PI) / 2;
        b.rotation.z = m.rotation.z;
      }),
    );
  },
  retratos(g, p, K) {
    const n = p.s.length;
    const fi = n > 4 ? 3 : 2;
    const w = 0.3;
    const h = 0.36;
    const ms = p.s.map((s, i) => {
      const q = p.sitio[i];
      const f = (q / fi) | 0;
      const en = Math.min(fi, n - f * fi);
      const x = ((q % fi) - (en - 1) / 2) * 0.385;
      const y = 0.3 - f * 0.41 + (f ? 0 : -0.005);
      const o = new THREE.Group();
      mete(g, o, x, y - 0.005, 0.02);
      const l = new Lote();
      const b = 0.03;
      for (const [a, c, X, Y] of [
        [w + b, b, 0, h / 2],
        [w + b, b, 0, -h / 2],
        [b, h, w / 2, 0],
        [b, h, -w / 2, 0],
      ])
        l.pon(caja(a, c, 0.04, 'laton', 0xc8a878, 0.006), X, Y, 0.015);
      o.add(l.malla());
      mete(
        o,
        lamina(
          w,
          h,
          textura(300, 360, (c, W, H) => cara(c, W, H, i * 7 + p.na[i])),
          { rug: 0.5 },
        ),
        0,
        0,
        0.008,
      );
      mete(
        o,
        chapa(0.11, 0.11, (c, W, H) => simbolo(c, s, W / 2, H / 2, W * 0.38, '#24140a')),
        0,
        -h / 2 + 0.055,
        0.02,
      );
      const lu = mete(o, bulbo(0.013), w / 2 - 0.02, h / 2 - 0.02, 0.03);
      K.zona(o, w + 0.04, h + 0.04, 0.08, 0, 0, 0.03, () => ({ a: { i } }), 'Empujar el retrato');
      return { o, lu };
    });
    rotulo(g, 'Del que nació primero al que nació el último', 1.1, -0.44, 50, 0.09);
    K.cada((e, dt) =>
      ms.forEach(({ o, lu }, i) => {
        const v = e.l.includes(i);
        o.position.z = lerp(o.position.z, v ? -0.01 : 0.02, Math.min(1, dt * 10));
        lu.material.color.setHex(v ? 0x60ff70 : 0x3a2410);
      }),
    );
  },
  reloj(g, p, K) {
    const CY = 0.12;
    const R = 0.34;
    g.add(M([aro(R + 0.015, 0.02, 'laton'), 0, CY, 0.02], [cil(R, R, 0.012, 'liso', 0xe8dcc0, 44), 0, CY, 0.008, PI / 2]));
    mete(
      g,
      lamina(
        R * 2,
        R * 2,
        textura(680, 680, (c, w) => {
          const m = w / 2;
          c.fillStyle = '#ecdfc0';
          c.beginPath();
          c.arc(m, m, m - 2, 0, 7);
          c.fill();
          c.fillStyle = '#24140a';
          for (let i = 0; i < 60; i++) {
            const a = (i * PI) / 30;
            c.save();
            c.translate(m + Math.sin(a) * m * 0.93, m - Math.cos(a) * m * 0.93);
            c.rotate(a);
            c.fillRect(-2, -8, i % 5 ? 3 : 7, i % 5 ? 14 : 26);
            c.restore();
          }
          for (let i = 1; i < 13; i++) {
            const a = (i * PI) / 6;
            texto(c, String(i), m + Math.sin(a) * m * 0.75, m - Math.cos(a) * m * 0.75 + 4, 68, '#24140a');
          }
        }),
        { alfa: true },
      ),
      0,
      CY,
      0.016,
    );
    const ag = (w, l, z, c) => {
      const a = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.006), brilla(c));
      m.position.y = l * 0.42;
      a.add(m);
      return mete(g, a, 0, CY, z);
    };
    const hh = ag(0.028, R * 0.52, 0.022, 0x1a0c06);
    const mm = ag(0.016, R * 0.82, 0.03, 0x7a1c12);
    g.add(M([cil(0.02, 0.02, 0.02, 'laton', 0xffffff, 16), 0, CY, 0.034, PI / 2]));
    const bot = (x, d, t, tx) => {
      const o = mete(
        g,
        chapa(0.15, 0.1, (c, w, h) => texto(c, t, w / 2, h * 0.56, 62, '#fff3dc', { fuente: 'Grenze' }), {
          f: '#7a1f1c',
          metal: 0,
        }),
        x,
        -0.32,
        0.02,
      );
      g.add(M([caja(0.16, 0.11, 0.02, 'laton', 0xffffff, 0.004), x, -0.32, 0.006]));
      K.zona(g, 0.165, 0.15, 0.06, x, -0.32, 0.03, () => ({ a: { d } }), tx);
      return o;
    };
    bot(-0.46, -60, '−1 h', 'Una hora menos');
    bot(-0.29, 60, '+1 h', 'Una hora más');
    bot(0.29, -5, '−5', 'Cinco minutos menos');
    bot(0.46, 5, '+5', 'Cinco minutos más');
    mete(
      g,
      chapa(0.36, 0.1, () => {}, { f: '#24140a' }),
      0,
      -0.32,
      0.012,
    );
    const dig = document.createElement('canvas');
    dig.width = 360;
    dig.height = 100;
    const dt0 = new THREE.CanvasTexture(dig);
    dt0.colorSpace = THREE.SRGBColorSpace;
    mete(g, new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.094), new THREE.MeshBasicMaterial({ map: dt0 })), 0, -0.32, 0.02);
    let an = -1;
    rotulo(g, `Hora de: ${p.q.toLowerCase()}`, 1.1, -0.44, 56, 0.09);
    K.cada((e, dt) => {
      const a = (-e.t / 720) * PI * 2;
      const b = (-(e.t % 60) / 60) * PI * 2;
      for (const [o, v] of [
        [hh, a],
        [mm, b],
      ]) {
        let d = (v - o.rotation.z) % (2 * PI);
        if (d > PI) d -= 2 * PI;
        if (d < -PI) d += 2 * PI;
        o.rotation.z += d * Math.min(1, dt * 9);
      }
      if (an !== e.t) {
        an = e.t;
        const c = dig.getContext('2d');
        c.fillStyle = '#1a0f08';
        c.fillRect(0, 0, 360, 100);
        texto(c, `${(e.t / 60) | 0 || 12}:${String(e.t % 60).padStart(2, '0')}`, 180, 56, 86, '#f0cf88', {
          fuente: '"Times New Roman", Tinos, serif',
        });
        dt0.needsUpdate = true;
      }
    });
  },
  tuberias(g, p, K) {
    const q = Math.min(1 / p.w, 0.8 / p.h);
    const X = i => ((i % p.w) - (p.w - 1) / 2) * q;
    const Y = i => ((p.h - 1) / 2 - ((i / p.w) | 0)) * q + 0.02;
    const l = new Lote();
    l.pon(caja(p.w * q + 0.02, p.h * q + 0.02, 0.012, 'negro', 0x8a8a8a), 0, 0.02, 0.006);
    for (let i = 0; i < p.f.length; i++)
      l.pon(caja(q - 0.008, q - 0.008, 0.01, 'hierro', p.falta.includes(i) ? 0x504840 : 0xb0a8a0, 0.002), X(i), Y(i), 0.016);
    const bx = (p.w * q) / 2 + 0.04;
    for (const [s, f] of [
      [-1, p.a],
      [1, p.b],
    ]) {
      const y = Y(f * p.w);
      l.pon(cil(q * 0.13, q * 0.13, 0.1, 'cobre', 0xffffff, 16), s * bx, y, 0.05, 0, 0, PI / 2).pon(
        aro(q * 0.16, 0.012, 'laton'),
        s * (bx - 0.03),
        y,
        0.05,
        0,
        PI / 2,
      );
    }
    g.add(l.malla());
    const azul = brilla(0x4ab8ff, 1.1);
    const ga = i => mete(g, new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.006), azul), i, 0, 0);
    const e0 = ga(-bx);
    const e1 = ga(bx);
    e0.position.set(-bx, Y(p.a * p.w), 0.05 + q * 0.13);
    e1.position.set(bx, Y(p.b * p.w), 0.05 + q * 0.13);
    const ts = p.f.map((f, i) => {
      const o = mete(g, tramo(f, q * 0.97), X(i), Y(i), 0.05);
      const a = new THREE.Group();
      for (const k of { r: [0, 2], c: [0, 1], t: [0, 1, 2] }[f]) {
        const t = PI / 2 - (k * PI) / 2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(q * 0.5, 0.016, 0.006), azul);
        m.position.set(Math.cos(t) * q * 0.25, Math.sin(t) * q * 0.25, q * 0.165);
        m.rotation.z = t;
        a.add(m);
      }
      o.add(a);
      o.userData = { a, r: 0 };
      const u = p.sol[i] === null ? null : mete(g, chispa(), X(i) + q * 0.4, Y(i) + q * 0.4, 0.03);
      o.userData.p = u;
      K.zona(g, q * 0.97, q * 0.97, 0.1, X(i), Y(i), 0.05, () => ({ a: { i } }), 'Girar el tramo');
      return o;
    });
    rotulo(g, 'De la entrada a la salida', 0.7, -0.44, 48, 0.09);
    K.cada((e, dt, T, ui, S) => {
      const hay = TIPOS.tuberias.hay(p, { tiene: i => K.tiene(S, i) });
      const v = agua(p, e, hay);
      e1.visible = v.ok;
      ts.forEach((o, i) => {
        const u = o.userData;
        o.visible = hay(i);
        if (!u.ya) {
          u.r = e.g[i];
          u.ya = 1;
        }
        let t = e.g[i];
        while (t < u.r - 0.5) t += 4;
        u.r = lerp(u.r, t, Math.min(1, dt * 12));
        if (u.r > 4 && Math.abs(t - u.r) < 0.01) u.r -= 4;
        o.rotation.z = (-u.r * PI) / 2;
        u.a.visible = v.vis.has(i);
        if (u.p) u.p.visible = S.pistas.tuberias >= 3 && (e.g[i] - p.sol[i]) % (p.f[i] === 'r' ? 2 : 4) === 0;
      });
    });
  },
  caja(g, p, K) {
    const n = p.s.length;
    const q = 0.24;
    const xs = seq(n).map(i => (i - (n - 1) / 2) * q);
    g.add(
      M(
        [caja(1.12, 0.92, 0.05, 'hierro', 0x8a9088, 0.01), 0, 0.02, 0.02],
        ...[-1, 1].flatMap(a => [-1, 1].map(b => [bola(0.026, 'laton', 0xffffff, 12), a * 0.5, 0.02 + b * 0.4, 0.045])),
        ...[-0.2, 0.24].map(y => [caja(0.05, 0.16, 0.05, 'hierro', 0xc0c0b0, 0.006), -0.58, y, 0.04]),
      ),
    );
    mete(
      g,
      chapa(n * q + 0.04, 0.19, (c, w, h) => p.s.forEach((s, i) => simbolo(c, s, w / 2 + xs[i] * 1000, h / 2, 68, '#24140a'))),
      0,
      0.26,
      0.048,
    );
    ruedas(
      g,
      K.zona,
      f => K.cada((e, dt) => f(e, dt)),
      (i, j) => ({ a: { i, j } }),
      e => e.r,
      xs,
      0.0,
      0.05,
      0.085,
      0.12,
    );
    const v = mete(
      g,
      M(
        [aro(0.075, 0.012, 'laton')],
        ...[0, 1, 2].map(i => [cil(0.007, 0.007, 0.15, 'laton', 0xffffff, 8), 0, 0, 0, 0, 0, (i * PI) / 3]),
        [cil(0.02, 0.02, 0.05, 'laton', 0xffffff, 14), 0, 0, 0, PI / 2],
      ),
      0,
      -0.31,
      0.075,
    );
    K.cada((e, dt) => (v.rotation.z = lerp(v.rotation.z, e.r.reduce((a, b) => a + b, 0) * 0.35, dt * 6)));
    K.zona(
      g,
      0.2,
      0.2,
      0.08,
      0,
      -0.31,
      0.07,
      () => ({ di: 'El volante no gira. Faltan los números de las ruedas.', son: 'no' }),
      'Volante',
    );
  },
  campanas(g, p, K) {
    const n = p.s.length;
    const q = 1.12 / n;
    const xs = seq(n).map(i => (i - (n - 1) / 2) * q);
    const tonos = ['#c8483a', '#3a86b8', '#d0a030', '#5a9a50', '#a06ab0', '#d8d0c0'];
    mete(
      g,
      chapa(
        1.16,
        0.5,
        (c, w, h) => {
          c.lineCap = 'round';
          for (const [an, f] of [
            [17, () => '#0c0806'],
            [9, i => tonos[i]],
          ]) {
            p.cable.forEach((b, i) => {
              const a = w / 2 + xs[b] * 1000;
              const z = w / 2 + xs[i] * 1000;
              c.strokeStyle = f(i);
              c.lineWidth = an;
              c.beginPath();
              c.moveTo(a, 0);
              c.bezierCurveTo(a, h * (0.42 + (i % 3) * 0.1), z, h * (0.42 + ((i + 1) % 3) * 0.1), z, h);
              c.stroke();
            });
          }
        },
        { f: '#2c1c14', rug: 0.9, metal: 0 },
      ),
      0,
      -0.02,
      0.008,
    );
    const cs = p.s.map((s, i) => {
      const c = new THREE.Group();
      mete(g, c, xs[i], 0.43, 0.06);
      c.add(
        M(
          [
            torno(
              [
                [0.062, 0],
                [0.058, 0.012],
                [0.04, 0.035],
                [0.034, 0.07],
                [0.012, 0.09],
                [0.01, 0.1],
              ],
              'laton',
              0xffffff,
              22,
            ),
            0,
            -0.1,
            0,
          ],
          [bola(0.014, 'hierro', 0xffffff, 10), 0, -0.1, 0],
        ),
      );
      mete(
        g,
        chapa(0.11, 0.09, (x, w, h) => simbolo(x, s, w / 2, h / 2, 37, '#24140a')),
        xs[i],
        0.278,
        0.02,
      );
      return c;
    });
    const ts = xs.map((x, i) => {
      const o = M(
        [cil(0.006, 0.006, 0.07, 'laton', 0xffffff, 8), 0, 0.05, 0],
        [
          torno(
            [
              [0, 0],
              [0.03, 0.01],
              [0.036, 0.04],
              [0.012, 0.075],
              [0, 0.08],
            ],
            'liso',
            tonos[i],
            16,
          ),
          0,
          -0.06,
          0,
        ],
      );
      mete(g, o, x, -0.33, 0.05);
      K.zona(g, q * 0.92, 0.24, 0.1, x, -0.34, 0.05, () => ({ a: { i } }), 'Tirar del tirador');
      return o;
    });
    const lu = p.o.map((_, i) => mete(g, bulbo(0.013), (i - (p.o.length - 1) / 2) * 0.07, -0.47, 0.02));
    const t = {};
    const s = {};
    K.efecto(r => {
      if (r.suena !== undefined) {
        t[r.suena] = 1;
        s[p.cable.indexOf(r.suena)] = 1;
      }
    });
    K.cada((e, dt, T) => {
      cs.forEach((c, i) => {
        t[i] = Math.max(0, (t[i] || 0) - dt * 0.8);
        c.rotation.z = Math.sin(T * 26) * 0.4 * (t[i] || 0);
      });
      ts.forEach((o, i) => {
        s[i] = Math.max(0, (s[i] || 0) - dt * 3);
        o.position.y = -0.33 - 0.04 * Math.sin((s[i] || 0) * PI);
      });
      lu.forEach((b, i) => b.material.color.setHex(i < e.l ? 0x60ff70 : 0x3a2410));
    });
  },
  escudo(g, p, K) {
    const q = 0.29;
    const X = i => ((i % 3) - 1) * q;
    const Y = i => (1 - ((i / 3) | 0)) * q + 0.05;
    const l = new Lote();
    l.pon(caja(q * 3 + 0.03, q * 3 + 0.03, 0.012, 'negro', 0x8a7a68), 0, 0.05, 0.006);
    for (const [w, h, x, y] of [
      [q * 3 + 0.07, 0.03, 0, 0.5],
      [q * 3 + 0.07, 0.03, 0, -0.4],
      [0.03, q * 3 + 0.03, q * 1.5 + 0.02, 0.05],
      [0.03, q * 3 + 0.03, -q * 1.5 - 0.02, 0.05],
    ])
      l.pon(caja(w, h, 0.05, 'laton', 0xd8c090, 0.005), x, y, 0.02);
    g.add(l.malla());
    const ts = seq(9).map(k => {
      const o = azulejo(p, k, q);
      g.add(o);
      o.userData.p = mete(o, chispa(), q * 0.42, q * 0.42, 0.014);
      return o;
    });
    seq(9).forEach(i => K.zona(g, q * 0.98, q * 0.98, 0.04, X(i), Y(i), 0.035, () => ({ a: { i } }), 'Azulejo'));
    rotulo(g, 'Falta un azulejo', 0.5, -0.46, 40, 0.06);
    K.cada((e, dt, T, ui, S) =>
      ts.forEach((o, k) => {
        const i = e.a.indexOf(k);
        const u = o.userData;
        o.visible = k < 8 || !!e.puesta;
        if (!u.ya) {
          u.ya = 1;
          o.position.set(X(i), Y(i), 0.026);
        }
        const v = Math.min(1, dt * 14);
        o.position.x = lerp(o.position.x, X(i), v);
        o.position.y = lerp(o.position.y, Y(i), v);
        u.p.visible = S.pistas.escudo >= 3 && i === k;
      }),
    );
  },
  engranajes(g, p, K) {
    const u = p.u;
    const n = p.sol.length;
    const CY = 0.19;
    const esc = 0.62;
    const Z = i => 0.022 + (i % 2) * 0.001;
    g.add(
      M(
        [caja(1.16, 0.02, 0.12, 'madera', 0xa08070), 0, -0.49, 0.06],
        [caja(1.16, 0.64, 0.012, 'hierro', 0x9a9488, 0.003), 0, 0.19, 0.006],
        ...p.e.map(e => [cil(0.012, 0.012, 0.06, 'hierro', 0xffffff, 12), e[0], e[1] + CY, 0.03, PI / 2]),
      ),
    );
    const fijo = (z, k) => mete(g, engrana(z, u), p.e[k][0], p.e[k][1] + CY, Z(k));
    const a = fijo(p.r0, 0);
    const b = fijo(p.r1, n + 1);
    for (const [k, t] of [
      [0, 'motor'],
      [n + 1, 'cajón'],
    ]) {
      const [x, y] = p.e[k];
      const r = (k ? p.r1 : p.r0) * u;
      const ar = y > -0.05;
      mete(
        g,
        chapa(0.12, 0.04, (c, w, h) => texto(c, t, w / 2, h * 0.54, 34, '#fff3dc'), { f: '#7a1f1c', metal: 0 }),
        Math.max(-0.5, Math.min(0.5, x)),
        Math.max(-0.1, Math.min(0.49, y + CY + (ar ? 1 : -1) * (r + 0.035))),
        0.06,
      );
    }
    const tot = p.g.reduce((s, z) => s + z, 0);
    const hueco = (1.12 - tot * 2 * u * esc) / p.g.length;
    let x = -0.56;
    const base = p.g.map(z => {
      const r = z * u * esc;
      x += hueco / 2 + r;
      const q = x;
      x += r + hueco / 2;
      return [q, -0.31];
    });
    const fa = i => p.falta.indexOf(i);
    const hay = (S, i) => fa(i) < 0 || K.tiene(S, fa(i));
    const gs = p.g.map((z, i) => {
      const o = engrana(z, u);
      g.add(o);
      o.scale.setScalar(esc);
      K.zona(
        o,
        z * u * 1.9,
        z * u * 1.9,
        0.05,
        0,
        0,
        0.02,
        (S, ui) => {
          const k = S.e.engranajes.x.indexOf(i);
          if (k >= 0) {
            ui.mano = null;
            return { a: { i, j: -1 } };
          }
          ui.mano = ui.mano === i ? null : i;
          return ui.mano === null ? null : { di: `Engranaje de ${z * 4} dientes. Toca un eje.` };
        },
        `Engranaje de ${z * 4} dientes`,
        S => hay(S, i),
      );
      return o;
    });
    p.sol.forEach((_, j) =>
      K.zona(
        g,
        0.13,
        0.13,
        0.02,
        p.e[j + 1][0],
        p.e[j + 1][1] + CY,
        0.05,
        (S, ui) => {
          if (ui.mano === null) return { di: 'Elige antes un engranaje de abajo.' };
          const i = ui.mano;
          ui.mano = null;
          return { a: { i, j } };
        },
        'Eje',
      ),
    );
    const aros = p.sol.map((_, j) =>
      mete(
        g,
        new THREE.Mesh(new THREE.RingGeometry(0.02, 0.028, 24), brilla(0xe0c080)),
        p.e[j + 1][0],
        p.e[j + 1][1] + CY,
        0.016,
      ),
    );
    let giro = 0;
    K.cada((e, dt, T, ui, S) => {
      giro += dt * 1.6;
      a.rotation.z = (giro / p.r0) * 3;
      let vel = 1;
      let corre = true;
      let rp = p.r0;
      p.sol.forEach((_, j) => {
        const k = e.x[j];
        aros[j].visible = k === null;
        if (k === null) {
          corre = false;
          return;
        }
        const r = p.g[k];
        corre = corre && Math.abs(rp + r - p.D[j]) < 0.01;
        rp = r;
        vel = -vel;
        if (corre) gs[k].rotation.z = (giro / r) * 3 * vel;
      });
      if (corre && Math.abs(rp + p.r1 - p.D[n]) < 0.01) b.rotation.z = ((-vel * giro) / p.r1) * 3;
      gs.forEach((o, i) => {
        o.visible = hay(S, i);
        const k = e.x.indexOf(i);
        const sel = K.mira(ui) && ui.mano === i;
        const [X, Y] = k >= 0 ? [p.e[k + 1][0], p.e[k + 1][1] + CY] : base[i];
        const v = Math.min(1, dt * 11);
        o.position.set(
          lerp(o.position.x, X, v),
          lerp(o.position.y, Y + (sel ? 0.02 : 0), v),
          lerp(o.position.z, k >= 0 ? Z(k + 1) : 0.05 + (sel ? 0.06 : 0), v),
        );
        o.scale.setScalar(lerp(o.scale.x, k >= 0 ? 1 : esc, v));
      });
    });
  },
  jarras(g, p, K) {
    const xs = [-0.36, 0.06, 0.4];
    const H = c => 0.16 + (c / p.c[0]) * 0.34;
    const R = c => 0.075 + (c / p.c[0]) * 0.065;
    const Y0 = -0.3;
    const Z = 0.16;
    g.add(M([caja(1.18, 0.035, 0.32, 'madera', 0xb08c78, 0.006), 0, Y0 - 0.02, 0.16]));
    const agu = conSala(
      new THREE.MeshStandardMaterial({ color: 0x3a90c8, roughness: 0.1, transparent: true, opacity: 0.8, emissive: 0x0c3a58 }),
    );
    const vid = conSala(
      new THREE.MeshStandardMaterial({
        color: 0xd8ecf0,
        roughness: 0.06,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: 2,
        envMapIntensity: 2,
      }),
    );
    const js = p.c.map((c, i) => {
      const o = mete(g, new THREE.Group(), xs[i], Y0, Z);
      const h = H(c);
      const r = R(c);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 1, 28), agu);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), vid);
      v.position.y = h / 2;
      v.renderOrder = 3;
      o.add(w, v);
      o.add(
        M(
          [aro(r, 0.006, 'laton'), 0, h, 0, PI / 2],
          [aro(r, 0.009, 'laton'), 0, 0.006, 0, PI / 2],
          [aro(h * 0.22, 0.009, 'laton', 0xffffff, PI), r - 0.004, h * 0.55, 0, 0, 0, -PI / 2],
        ),
      );
      mete(
        g,
        chapa(0.17, 0.1, (x, W, q) => texto(x, `${c} L`, W / 2, q * 0.55, 78, '#24140a')),
        xs[i],
        Y0 - 0.085,
        0.325,
      );
      K.zona(
        o,
        r * 2.3,
        h + 0.14,
        r * 2,
        0,
        h / 2,
        0,
        (S, ui) => {
          const e = S.e.jarras;
          if (ui.mano === null) {
            if (!e.v[i]) return { di: `La jarra de ${c} litros está vacía.` };
            ui.mano = i;
            return { di: `Jarra de ${c} litros. Tiene ${e.v[i]}. Toca otra para verter el agua.` };
          }
          const m = ui.mano;
          ui.mano = null;
          return m === i ? null : { a: { i: m, j: i } };
        },
        `Jarra de ${c} litros`,
      );
      return { o, w, h, c };
    });
    rotulo(g, 'Mide el agua de la receta en una jarra', 1, 0.42, 50, 0.09);
    K.cada((e, dt, T, ui) =>
      js.forEach(({ o, w, h, c }, i) => {
        const v = Math.max(0.001, (e.v[i] / c) * (h - 0.02));
        w.scale.y = lerp(w.scale.y, v, Math.min(1, dt * 5));
        w.position.y = w.scale.y / 2 + 0.006;
        w.visible = w.scale.y > 0.006;
        const sel = K.mira(ui) && ui.mano === i;
        o.position.y = lerp(o.position.y, Y0 + (sel ? 0.05 : 0), Math.min(1, dt * 10));
      }),
    );
  },
  luces(g, p, K) {
    const V = VENTANAS[p.n];
    const xs = seq(p.n).map(i => (i - (p.n - 1) / 2) * (1.1 / p.n));
    mete(
      g,
      chapa(
        1.1,
        0.52,
        (c, w, h) => {
          c.fillStyle = '#3d5273';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#8a6a55';
          c.beginPath();
          c.moveTo(w * 0.08, h * 0.22);
          c.lineTo(w * 0.22, h * 0.03);
          c.lineTo(w * 0.78, h * 0.03);
          c.lineTo(w * 0.92, h * 0.22);
          c.fill();
          c.fillRect(w * 0.12, h * 0.22, w * 0.76, h * 0.78);
        },
        { rug: 0.9, metal: 0 },
      ),
      0,
      0.23,
      0.008,
    );
    const lu = V.map(([a, b]) => {
      const x = a * 0.27;
      const y = 0.17 + b * 0.1;
      g.add(M([caja(0.15, 0.15, 0.02, 'laton', 0xc0a880, 0.004), x, y, 0.015]));
      const m = mete(g, new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), brilla(0x100c08)), x, y, 0.03);
      const h = mete(g, resplandor(0xffc860, 0.34, 0), x, y, 0.05);
      return { m, h };
    });
    const ps = xs.map((x, i) => {
      mete(
        g,
        chapa(0.155, 0.13, (c, w, h) => {
          V.forEach(([a, b], k) => {
            c.fillStyle = (p.m[i] >> k) & 1 ? '#a3541a' : 'rgba(40,20,8,.16)';
            c.strokeStyle = '#24140a';
            c.lineWidth = 3;
            c.beginPath();
            c.rect(w / 2 + a * 45 - 15, h / 2 - b * 26 - 15, 30, 30);
            c.fill();
            if ((p.m[i] >> k) & 1) c.stroke();
          });
        }),
        x,
        -0.4,
        0.014,
      );
      g.add(M([caja(0.09, 0.14, 0.03, 'hierro', 0xffffff, 0.005), x, -0.22, 0.012]));
      const o = mete(
        g,
        M(
          [cil(0.012, 0.016, 0.1, 'laton', 0xffffff, 12), 0, 0.045, 0.02, 0.5],
          [bola(0.02, 'liso', 0xb02a1a, 12), 0, 0.09, 0.045],
        ),
        x,
        -0.22,
        0.02,
      );
      K.zona(g, 1.05 / p.n, 0.36, 0.08, x, -0.3, 0.05, () => ({ a: { i } }), `Interruptor ${i + 1}`);
      return o;
    });
    K.cada((e, dt) => {
      lu.forEach(({ m, h }, i) => {
        const v = (e.l >> i) & 1;
        m.material.color.setHex(v ? 0xffd880 : 0x14100c);
        h.material.opacity = lerp(h.material.opacity, v ? 0.6 : 0, dt * 10);
      });
      ps.forEach((o, i) => {
        const v = (e.p >> i) & 1;
        o.rotation.x = lerp(o.rotation.x, v ? -0.3 : 1.9, Math.min(1, dt * 14));
      });
    });
  },
  estatuas(g, p, K) {
    const q = 0.27;
    const X = x => (x - 1) * q;
    const Y = y => (1 - y) * q;
    mete(
      g,
      chapa(
        1,
        1,
        (c, w) => {
          c.fillStyle = '#3a2418';
          c.fillRect(0, 0, w, w);
          for (let a = 0; a < 3; a++) {
            for (let b = 0; b < 3; b++) {
              c.fillStyle = (a + b) % 2 ? '#a07a50' : '#c8a878';
              c.fillRect(w / 2 + (a - 1.5) * 270, w / 2 + (b - 1.5) * 270, 270, 270);
            }
          }
          texto(c, 'Norte', w / 2, 52, 60, '#e8c878');
          texto(c, 'Sur', w / 2, w - 46, 60, '#e8c878');
          for (const [t, x, r] of [
            ['Oeste', 46, -PI / 2],
            ['Este', w - 46, PI / 2],
          ]) {
            c.save();
            c.translate(x, w / 2);
            c.rotate(r);
            texto(c, t, 0, 0, 60, '#e8c878');
            c.restore();
          }
        },
        { rug: 0.7, metal: 0 },
      ),
      0,
      0,
      0.008,
    );
    const fs = p.s.map((s, i) => {
      const [x, y] = p.si[i];
      const o = mete(g, new THREE.Group(), X(x), Y(y), 0.012);
      const gi = new THREE.Group();
      o.add(gi);
      const t = new THREE.Shape();
      t.moveTo(-0.05, 0.07);
      t.lineTo(0, 0.128);
      t.lineTo(0.05, 0.07);
      t.closePath();
      gi.add(
        M([cil(0.085, 0.092, 0.03, 'laton', 0xffffff, 30), 0, 0, 0.015, PI / 2], [forma(t, 0.024, 'laton', 0xffd8a0), 0, 0, 0]),
      );
      const f = new THREE.Mesh(new THREE.ShapeGeometry(t), brilla(0xb02a1a));
      f.position.z = 0.0275;
      gi.add(f);
      mete(
        o,
        lamina(
          0.15,
          0.15,
          textura(160, 160, c => {
            c.fillStyle = '#ecdfc0';
            c.beginPath();
            c.arc(80, 80, 78, 0, 7);
            c.fill();
            simbolo(c, s, 80, 80, 50, '#24140a');
          }),
          { alfa: true },
        ),
        0,
        0,
        0.032,
      );
      K.zona(o, q * 0.95, q * 0.95, 0.06, 0, 0, 0.03, () => ({ a: { i } }), 'Girar la figura');
      return gi;
    });
    K.cada((e, dt) =>
      fs.forEach((o, i) => {
        let d = ((-e.g[i] * PI) / 2 - o.rotation.z) % (2 * PI);
        if (d > PI) d -= 2 * PI;
        if (d < -PI) d += 2 * PI;
        o.rotation.z += d * Math.min(1, dt * 10);
      }),
    );
  },
};
// Retrato sencillo, distinto en cada partida
function cara(c, w, h, s) {
  const r = azar(s * 31 + 7);
  r();
  const e = l => l[(r() * l.length) | 0];
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, e(['#4a3a28', '#2c3a34', '#3a2a34']));
  g.addColorStop(1, '#120c08');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const X = w / 2;
  const Y = h * 0.36;
  const q = w * 0.16;
  const pi = e(['#c79a74', '#96664a', '#d6b090', '#7a4c34']);
  const pe = e(['#1c120c', '#5a3418', '#8a8478', '#3a1c10']);
  const t = r() < 0.5;
  c.fillStyle = e(['#5a1c1c', '#1c2c44', '#2c3c24', '#3a2440']);
  c.beginPath();
  c.moveTo(w * 0.1, h);
  c.quadraticCurveTo(w * 0.16, h * 0.64, X - q * 0.5, h * 0.58);
  c.lineTo(X + q * 0.5, h * 0.58);
  c.quadraticCurveTo(w * 0.84, h * 0.64, w * 0.9, h);
  c.fill();
  if (t) {
    c.fillStyle = pe;
    c.beginPath();
    c.ellipse(X, Y + q * 0.4, q * 1.35, q * 1.9, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = pi;
  c.fillRect(X - q * 0.4, Y + q, q * 0.8, h * 0.11);
  c.beginPath();
  c.ellipse(X, Y, q, q * 1.3, 0, 0, 7);
  c.fill();
  c.fillStyle = pe;
  c.beginPath();
  c.ellipse(X, Y - q * 0.75, q * 1.12, q * 0.8, 0, PI, 7);
  c.fill();
  if (!t && r() < 0.6) {
    c.beginPath();
    c.ellipse(X, Y + q * 0.95, q * 0.75, q * 0.5, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = '#140a06';
  for (const k of [-1, 1]) {
    c.beginPath();
    c.ellipse(X + k * q * 0.4, Y - q * 0.05, q * 0.13, q * 0.08, 0, 0, 7);
    c.fill();
    c.fillRect(X + k * q * 0.4 - q * 0.2, Y - q * 0.32, q * 0.4, q * 0.07);
  }
  c.fillRect(X - q * 0.26, Y + q * 0.68, q * 0.52, q * 0.07);
}
