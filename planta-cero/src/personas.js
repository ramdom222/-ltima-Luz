// Personas esculpidas con campos de distancia (músculo y hueso suavizados, sin cubos), con esqueleto y ropa.
import * as THREE from '../three.module.min.js';
import { uniMundo } from './pasillo.js';
import { limita } from './utiles.js';

const H = {
  pelvis: 0,
  espalda: 1,
  pecho: 2,
  cuello: 3,
  cabeza: 4,
  brazoI: 5,
  anteI: 6,
  manoI: 7,
  brazoD: 8,
  anteD: 9,
  manoD: 10,
  musloI: 11,
  piernaI: 12,
  pieI: 13,
  musloD: 14,
  piernaD: 15,
  pieD: 16,
};
const HUESOS = [
  [-1, 0, 0.95, 0],
  [0, 0, 1.12, 0],
  [1, 0, 1.28, 0],
  [2, 0, 1.45, -0.012],
  [3, 0, 1.545, 0],
  [2, 0.18, 1.395, -0.01],
  [5, 0.245, 1.13, -0.01],
  [6, 0.283, 0.89, 0.03],
  [2, -0.18, 1.395, -0.01],
  [8, -0.245, 1.13, -0.01],
  [9, -0.283, 0.89, 0.03],
  [0, 0.09, 0.93, 0],
  [11, 0.1, 0.5, 0.01],
  [12, 0.106, 0.08, -0.02],
  [0, -0.09, 0.93, 0],
  [14, -0.1, 0.5, 0.01],
  [15, -0.106, 0.08, -0.02],
];
const ss = (a, b, x) => {
  x = limita((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx;
  y -= cy;
  z -= cz;
  const a = x / rx;
  const b = y / ry;
  const c = z / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const d = a / rx;
  const e = b / ry;
  const f = c / rz;
  const k1 = Math.sqrt(d * d + e * e + f * f);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const px = x - ax;
  const py = y - ay;
  const pz = z - az;
  const t = limita((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  const qx = px - dx * t;
  const qy = py - dy * t;
  const qz = pz - dz * t;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t);
};
const smin = (a, b, k) => {
  const h = k - Math.abs(a - b);
  return h > 0 ? Math.min(a, b) - (h * h) / (4 * k) : Math.min(a, b);
};
const smax = (a, b, k) => -smin(-a, -b, k);
const rug = (x, y, z) =>
  Math.sin(x * 1.0 + Math.sin(y * 1.7 + z)) *
  Math.sin(y * 1.3 + Math.sin(z * 1.1 + x * 0.7)) *
  Math.sin(z * 1.2 + Math.sin(x * 1.9));

// Convierte el volumen en malla (surface nets) saltándose los bloques vacíos
function mallar(f, [x0, y0, z0], [x1, y1, z1], h, pinta, pesos) {
  const nx = Math.ceil((x1 - x0) / h) + 1;
  const ny = Math.ceil((y1 - y0) / h) + 1;
  const nz = Math.ceil((z1 - z0) / h) + 1;
  const V = new Float32Array(nx * ny * nz);
  const B = 6;
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) {
    for (let j = 0; j < ny; j += B) {
      for (let i = 0; i < nx; i += B) {
        const d = f(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h);
        const lejos = Math.abs(d) > B * h * 1.5;
        for (let c = k; c < Math.min(nz, k + B); c++) {
          for (let b = j; b < Math.min(ny, j + B); b++)
            for (let a = i; a < Math.min(nx, i + B); a++) V[at(a, b, c)] = lejos ? d : f(x0 + a * h, y0 + b * h, z0 + c * h);
        }
      }
    }
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1);
  const P = [];
  const N = [];
  const C = [];
  const I = [];
  const SI = [];
  const SW = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        for (let c = 0; c < 8; c++) if (V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) m |= 1 << c;
        if (m === 0 || m === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (let a = 0; a < 8; a++) {
          for (const s of [1, 2, 4]) {
            if (a & s) continue;
            const b = a | s;
            if (((m >> a) & 1) === ((m >> b) & 1)) continue;
            const va = V[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
            const vb = V[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
            const t = va / (va - vb);
            sx += (a & 1) + (s === 1 ? t : 0);
            sy += ((a >> 1) & 1) + (s === 2 ? t : 0);
            sz += (a >> 2) + (s === 4 ? t : 0);
            n++;
          }
        }
        let x = x0 + (i + sx / n) * h;
        let y = y0 + (j + sy / n) * h;
        let z = z0 + (k + sz / n) * h;
        const e = h * 0.6;
        let gx;
        let gy;
        let gz;
        for (let r = 0; r < 2; r++) {
          gx = f(x + e, y, z) - f(x - e, y, z);
          gy = f(x, y + e, z) - f(x, y - e, z);
          gz = f(x, y, z + e) - f(x, y, z - e);
          const l = Math.hypot(gx, gy, gz) || 1;
          gx /= l;
          gy /= l;
          gz /= l;
          if (!r) {
            const d = limita(f(x, y, z), -h * 0.5, h * 0.5);
            x -= gx * d;
            y -= gy * d;
            z -= gz * d;
          }
        }
        let o = 0;
        for (const s of [0.012, 0.035]) o += limita((s - f(x + gx * s, y + gy * s, z + gz * s)) / s);
        const ao = 1 - 0.42 * o;
        idx[at(i, j, k)] = P.length / 3;
        P.push(x, y, z);
        N.push(gx, gy, gz);
        const c = pinta ? pinta(x, y, z, gz) : [1, 1, 1];
        C.push(c[0] * ao, c[1] * ao, c[2] * ao);
        const w = pesos(x, y, z);
        SI.push(...w[0]);
        SW.push(...w[1]);
      }
    }
  }
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const a = V[at(i, j, k)] < 0;
        const q = (b, p, r, s, t) => {
          if (a === b) return;
          if (a) I.push(p, r, s, p, s, t);
          else I.push(p, s, r, p, t, s);
        };
        q(V[at(i + 1, j, k)] < 0, idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)]);
        q(V[at(i, j + 1, k)] < 0, idx[at(i - 1, j, k - 1)], idx[at(i - 1, j, k)], idx[at(i, j, k)], idx[at(i, j, k - 1)]);
        q(V[at(i, j, k + 1)] < 0, idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(P, 3));
  g.setAttribute('normal', F(N, 3));
  g.setAttribute('color', F(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', F(SW, 4));
  g.setIndex(I);
  return g;
}

// Partes del cuerpo (lado izquierdo; el derecho es su espejo): [hueso, función, suavizado]
const PARTES = [
  [H.pelvis, (x, y, z) => elip(x, y, z, 0, 0.955, -0.008, 0.158, 0.115, 0.108), 0.06],
  [H.espalda, (x, y, z) => elip(x, y, z, 0, 1.12, 0.002, 0.135, 0.15, 0.094), 0.06],
  [H.pecho, (x, y, z) => elip(x, y, z, 0, 1.29, -0.008, 0.155, 0.165, 0.108), 0.06],
  [H.pecho, (x, y, z) => cap(x, y, z, 0.025, 1.44, -0.02, 0.155, 1.388, -0.012, 0.046, 0.05), 0.06],
  [H.cuello, (x, y, z) => cap(x, y, z, 0, 1.42, -0.018, 0, 1.555, 0.006, 0.056, 0.05), 0.035],
  [H.brazoI, (x, y, z) => cap(x, y, z, 0.182, 1.392, -0.01, 0.245, 1.13, -0.01, 0.05, 0.037), 0.03],
  [H.anteI, (x, y, z) => cap(x, y, z, 0.245, 1.13, -0.01, 0.281, 0.905, 0.026, 0.038, 0.024), 0.02],
  [H.musloI, (x, y, z) => cap(x, y, z, 0.088, 0.92, -0.002, 0.1, 0.5, 0.01, 0.083, 0.052), 0.04],
  [
    H.piernaI,
    (x, y, z) =>
      smin(
        cap(x, y, z, 0.1, 0.5, 0.01, 0.106, 0.09, -0.018, 0.05, 0.034),
        elip(x, y, z, 0.104, 0.36, -0.032, 0.044, 0.11, 0.04),
        0.04,
      ),
    0.03,
  ],
  [H.pieI, (x, y, z) => smax(cap(x, y, z, 0.108, 0.045, -0.035, 0.124, 0.028, 0.135, 0.04, 0.032), -y, 0.01), 0.03],
  [H.musloI, (x, y, z) => cap(x, y, z, 0.086, 0.9, -0.002, 0.1, 0.5, 0.01, 0.058, 0.047), 0.03],
]; // muslo fino, para que no asome bajo la bata
const LADO = { 5: 8, 6: 9, 7: 10, 11: 14, 12: 15, 13: 16 };
function cuerpo(partes, infla) {
  return (x, y, z) => {
    const a = Math.abs(x);
    let d = 9;
    for (const i of partes) d = smin(d, PARTES[i][1](a, y, z) - infla, PARTES[i][2]);
    return d;
  };
}
function pesosDe(partes) {
  return (x, y, z) => {
    const a = Math.abs(x);
    const ds = partes.map(i => PARTES[i][1](a, y, z));
    const m = Math.min(...ds);
    const w = {};
    partes.forEach((i, k) => {
      const b = x < 0 ? (LADO[PARTES[i][0]] ?? PARTES[i][0]) : PARTES[i][0];
      w[b] = (w[b] || 0) + Math.exp(-(ds[k] - m) * 85);
    });
    return cuatro(w);
  };
}
function cuatro(w) {
  const e = Object.entries(w)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  while (e.length < 4) e.push([0, 0]);
  const s = e.reduce((a, b) => a + b[1], 0);
  return [e.map(b => +b[0]), e.map(b => b[1] / s)];
}

// Cabeza. tipo: 0 y 1 dos caras distintas, 2 sin rostro, 3 sonrisa imposible
const OJO = [0.0315, 1.637, 0.0745];
function cabeza(tipo) {
  const fem = tipo === 1;
  const sin = tipo === 2;
  const son = tipo === 3;
  const ch = fem ? 0.9 : 1;
  const my = 1.5785;
  return (X, y, z) => {
    const x = Math.abs(X);
    const as = X * 0.012 * (y - 1.6);
    let d = elip(x, y, z, 0, 1.672, -0.012, 0.0765, 0.09, 0.098);
    d = smin(d, elip(x, y, z, 0, 1.605, 0.022, 0.058 * ch, 0.078, 0.068), 0.035);
    d = smin(d, cap(x, y, z, 0.012, 1.547, 0.07 - as, 0.05 * ch, 1.575, 0.012, 0.016, 0.014), 0.034);
    d = smin(d, cap(x, y, z, 0, 1.45, -0.016, 0, 1.56, 0.0, 0.051, 0.049), 0.03);
    d = smin(d, elip(x, y, z, 0.046 * ch, 1.61, 0.055, 0.02, 0.014, 0.02), 0.026);
    // orejas
    {
      const ex = x - 0.077;
      const ey = y - 1.628;
      const ez = z + 0.012;
      const u = ez * 0.95 + ey * 0.22;
      const v = ey;
      const r = Math.hypot(u / 0.75, v);
      let o = Math.hypot(r - 0.021, ex + u * 0.35 - 0.004) - 0.0055;
      o = smin(o, elip(ex, v, u, -0.001, -0.002, 0.002, 0.006, 0.02, 0.012), 0.008);
      d = smin(d, o, 0.008);
    }
    if (sin) return d + 0.0016 * rug(x * 60, y * 140, z * 60) * ss(0.03, 0.08, z);
    d = smin(d, cap(x, y, z, 0.012, 1.6555, 0.083, 0.044, 1.657, 0.066, fem ? 0.008 : 0.0115, 0.008), 0.018);
    d = smax(d, -elip(x, y, z, 0.031, 1.638, 0.101, 0.019, 0.0125, 0.019), 0.015);
    // nariz
    d = smin(d, cap(x, y, z, 0, 1.647, 0.083, 0, 1.611, 0.1085, 0.0075, 0.0095), 0.014);
    d = smin(d, elip(x, y, z, 0.0105, 1.6065, 0.0965, 0.0075, 0.0065, 0.009), 0.007);
    d = smax(d, -elip(x, y, z, 0.0062, 1.6005, 0.1035, 0.0032, 0.0045, 0.0055), 0.003);
    // surco, mejilla y labios
    d = smax(d, -cap(x, y, z, 0.018, 1.605, 0.098, 0.034, 1.573, 0.085, 0.002, 0.002), 0.012);
    if (son) {
      const cy = 1.566 + x * x * 17;
      const zc = 0.0905 - x * x * 9.5;
      const b = Math.hypot(Math.max(x - 0.056, 0), y - cy, (z - zc) * 0.55) - 0.0125 * (1 - x * x * 160);
      d = smin(d, Math.abs(b) - 0.002, 0.006);
      d = smax(d, -b, 0.004);
    } else {
      const ar = x * x * 9;
      d = smin(d, elip(x, y, z, 0, my + 0.0055, 0.0875 - ar, 0.0225, 0.0052, 0.0085), 0.006);
      d = smin(d, elip(x, y, z, 0, my - 0.006, 0.0862 - ar, 0.02, 0.0062, 0.0085), 0.006);
      d = smax(d, -cap(x, y, z, 0, my, 0.0975 - ar, 0.023, my - 0.0008, 0.088 - ar, 0.0016, 0.001), 0.003);
    }
    // párpados con su abertura
    {
      const o = elip(x, y, z, OJO[0], OJO[1], OJO[2], 0.015, 0.0146, 0.0146);
      d = smin(d, o, 0.006);
      const ey = y - (OJO[1] - 0.0002 + (x - OJO[0]) * 0.06);
      const ab = fem ? 0.005 : 0.0043;
      d = smax(d, -elip(x, ey, z, OJO[0], 0, OJO[2] + 0.012, 0.0124, ab, 0.014), 0.0016);
    }
    return d;
  };
}
const pintaCara = tipo => (x, y, z) => {
  const a = Math.abs(x);
  const oj = Math.exp(-((a - 0.031) ** 2) * 2600 - (y - 1.631) ** 2 * 5200) * ss(0.05, 0.07, z);
  const nar = Math.exp(-(a * a) * 5000 - (y - 1.607) ** 2 * 5000) * ss(0.08, 0.1, z);
  const or = ss(0.07, 0.08, a);
  if (tipo === 2) return [0.95, 0.9, 0.86];
  let r = 1;
  let g = 1;
  let b = 1;
  const mix = (R, G, B, k) => {
    r += (R - r) * k;
    g += (G - g) * k;
    b += (B - b) * k;
  };
  mix(0.6, 0.42, 0.46, oj * 0.45);
  mix(1, 0.72, 0.66, nar * 0.5);
  mix(1, 0.7, 0.62, or * 0.45);
  if (tipo === 3) {
    const cy = 1.566 + a * a * 17;
    const q = Math.abs(y - cy) < 0.013 * (1 - a * a * 120) && a < 0.058 && z > 0.04 && z < 0.0875 - a * a * 9.5;
    if (q) return [0.16, 0.015, 0.015];
    mix(0.6, 0.1, 0.08, Math.exp(-((y - cy) ** 2) * 9000) * (1 - ss(0.055, 0.07, a)) * ss(0.03, 0.06, z) * 0.7);
  }
  return [r, g, b];
};

function mano(x, y, z) {
  // cuelga relajada, con la palma hacia el cuerpo
  const X = Math.abs(x);
  let d = cap(X, y, z, 0.281, 0.905, 0.026, 0.287, 0.865, 0.034, 0.024, 0.022);
  d = smin(d, elip(X, y, z, 0.29, 0.838, 0.043, 0.0135, 0.043, 0.036), 0.016);
  const D = [
    [-0.026, 0.066, 0.0072],
    [-0.0095, 0.076, 0.0078],
    [0.0085, 0.08, 0.008],
    [0.026, 0.073, 0.0078],
  ];
  for (const [o, l, r] of D) {
    const zz = 0.047 + o;
    const ax = 0.291;
    const ay = 0.808 + Math.abs(o) * 0.15;
    const bx = 0.289;
    const by = ay - l * 0.48;
    const cx = 0.276;
    const cy = by - l * 0.3;
    const ex = 0.261;
    const ey = cy - l * 0.2;
    let q = cap(X, y, z, ax, ay, zz, bx, by, zz + 0.004, r * 1.08, r);
    q = smin(q, cap(X, y, z, bx, by, zz + 0.004, cx, cy, zz + 0.006, r, r * 0.88), 0.004);
    q = smin(q, cap(X, y, z, cx, cy, zz + 0.006, ex, ey, zz + 0.005, r * 0.88, r * 0.72), 0.004);
    d = smin(d, q, 0.005);
  }
  let p = cap(X, y, z, 0.284, 0.862, 0.062, 0.274, 0.828, 0.088, 0.012, 0.0098);
  p = smin(p, cap(X, y, z, 0.274, 0.828, 0.088, 0.266, 0.8, 0.094, 0.0095, 0.0078), 0.004);
  return smin(d, p, 0.012);
}
const falda = (x, y, z) => {
  const t = 1.04 - y;
  const a = Math.atan2(z, x);
  const pl = 1 + 0.055 * Math.sin(a * 9 + Math.sin(a * 2) * 2) * limita(t * 2.4);
  const rx = (0.184 + t * 0.1) * pl;
  const rz = (0.13 + t * 0.17) * pl;
  const k = Math.hypot(x / rx, z / rz);
  return (k - 1) * Math.min(rx, rz) * 0.9;
};
const arruga = (x, y, z, f, k) => k * rug(x * f, y * f * 1.25, z * f + 2);

export function crearGeometrias(q = 1, qc = q) {
  const T = [0, 1, 2, 3, 4, 5, 6];
  const G = {};
  const pC = pesosDe([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const pTop = pesosDe([0, 1, 2, 3, 4, 5, 6]);
  const pP = pesosDe([0, 7, 8, 9]);
  const pCab = (x, y) => {
    const t = ss(1.49, 1.55, y);
    return cuatro({ [H.cabeza]: t, [H.cuello]: 1 - t });
  };
  const pMano = x => [
    [x < 0 ? H.manoD : H.manoI, 0, 0, 0],
    [1, 0, 0, 0],
  ];
  const pFalda = (x, y, z) => {
    if (y > 1.03 || (y > 0.9 && Math.abs(x) > 0.214)) return pTop(x, y, z);
    const t = limita((1.02 - y) / 0.3) * 0.94;
    const l = ss(-0.09, 0.09, x);
    return cuatro({ [H.pelvis]: 1 - t, [H.musloI]: t * l, [H.musloD]: t * (1 - l) });
  };
  const hh = 0.0088 * q;
  const pasos = [
    () => {
      const f = cuerpo([3, 4, 5, 6, 10, 8, 9], 0);
      G.cuerpo = mallar(f, [-0.36, -0.02, -0.14], [0.36, 1.555, 0.2], hh, null, pC);
    },
    () => {
      G.manos = mallar(mano, [-0.33, 0.68, -0.01], [0.33, 0.895, 0.12], 0.0036 * q, null, pMano);
    },
    ...[0, 1, 2, 3].map(t => () => {
      G['cara' + t] = mallar(cabeza(t), [-0.1, 1.49, -0.125], [0.1, 1.775, 0.135], 0.0023 * qc, pintaCara(t), pCab);
    }),
    () => {
      const b = cuerpo([0, 1, 2, 3, 4], 0.013);
      const br = cuerpo([3, 5], 0.015);
      G.bata = mallar(
        (x, y, z) => {
          const w = arruga(x, y, z, 26, 0.0035);
          let d = smax(
            smin(b(x, y, z), smax(falda(x, y, z), y - 1.06, 0.05), 0.05) + w,
            0.56 - y + 0.008 * Math.sin(x * 40),
            0.006,
          );
          d = smin(d, smax(br(x, y, z) + w, 1.19 - y, 0.006), 0.018);
          return smax(d, -elip(x, y, z, 0, 1.49, 0.035, 0.082, 0.06, 0.09), 0.008);
        },
        [-0.34, 0.5, -0.27],
        [0.34, 1.47, 0.27],
        hh,
        null,
        pFalda,
      );
    },
    () => {
      const b = cuerpo(T, 0.011);
      G.camisa = mallar(
        (x, y, z) => {
          let d = b(x, y, z) + arruga(x, y, z, 30, 0.0035);
          d = Math.max(d, 0.86 - y);
          if (Math.abs(x) > 0.2) d = Math.max(d, 0.925 - y);
          return smax(d, -elip(x, y, z, 0, 1.5, 0.035, 0.07, 0.055, 0.085), 0.006);
        },
        [-0.35, 0.84, -0.17],
        [0.35, 1.48, 0.17],
        hh,
        null,
        pTop,
      );
    },
    () => {
      const b = cuerpo([0, 1, 2, 3, 4], 0.021);
      const br = cuerpo([3, 5, 6], 0.019);
      const a = (x, y, z) => {
        const w = arruga(x, y, z, 22, 0.004);
        const d = smax(smin(b(x, y, z), smax(falda(x, y, z) + 0.004, y - 1.06, 0.05), 0.05) + w, 0.62 - y, 0.006);
        return smin(d, smax(br(x, y, z) + w, 0.915 - y, 0.006), 0.016);
      };
      G.abrigo = mallar(
        (x, y, z) => {
          let d = a(x, y, z);
          const an = 0.012 + ss(1.02, 1.44, y) * 0.055 + ss(1.0, 0.62, y) * 0.045;
          d = smax(d, -Math.max(Math.abs(x) - an, 0.0 - z), 0.004);
          return smax(d, -elip(x, y, z, 0, 1.5, 0.02, 0.072, 0.055, 0.09), 0.006);
        },
        [-0.36, 0.58, -0.25],
        [0.36, 1.49, 0.25],
        hh,
        null,
        pFalda,
      );
    },
    () => {
      const b = cuerpo([0, 7, 8], 0.015);
      G.pantalon = mallar(
        (x, y, z) => {
          let d = b(x, y, z);
          const a = Math.abs(x);
          d =
            smin(d, cap(a, y, z, 0.103, 0.42, -0.004, 0.108, 0.06, -0.012, 0.064, 0.062), 0.03) +
            arruga(x, y, z, 24, 0.005) * (1 + ss(0.3, 0.1, y));
          return Math.max(d, 0.055 - y, y - 1.03);
        },
        [-0.2, 0.03, -0.15],
        [0.2, 1.05, 0.15],
        hh,
        null,
        pP,
      );
    },
    () => {
      G.zapatos = mallar(
        (x, y, z) => {
          const a = Math.abs(x);
          let d = PARTES[9][1](a, y, z) - 0.011;
          d = smin(d, cap(a, y, z, 0.108, 0.05, -0.03, 0.107, 0.1, -0.022, 0.05, 0.048), 0.02);
          d = Math.max(d, y - 0.105 + 0.1 * (z + 0.02) * 0.3);
          return smax(d, 0.0 - y, 0.008);
        },
        [-0.19, -0.01, -0.1],
        [0.19, 0.12, 0.2],
        0.007 * q,
        (x, y) => (y < 0.018 ? [0.25, 0.25, 0.25] : [1, 1, 1]),
        pP,
      );
    },
    () => {
      const c = cabeza(0);
      const hebra = (x, y, z) =>
        0.0011 * Math.sin(Math.atan2(x, z + 0.02) * 46 + Math.sin(y * 60) * 1.4) +
        0.0013 * Math.sin(Math.atan2(x, z + 0.02) * 23 + y * 40);
      const linea = (x, y, z) => {
        const a = Math.abs(x);
        return z > 0.0 ? 1.705 - ss(0.03, 0.075, a) * 0.05 - y - ss(0.05, 0.0, z) * 0.03 : 1.6 - y;
      };
      G.pelo0 = mallar(
        (x, y, z) => {
          let d = elip(x, y, z, 0, 1.676, -0.014, 0.083, 0.094, 0.105) + hebra(x, y, z) * 1.2;
          d = smax(d, linea(x, y, z), 0.008);
          return Math.max(d, -(c(x, y, z) + 0.004));
        },
        [-0.105, 1.56, -0.14],
        [0.105, 1.785, 0.11],
        0.0036 * q,
        null,
        pCab,
      );
    },
    () => {
      const c = cabeza(1);
      const hebra = (x, y, z) =>
        0.0013 * Math.sin(Math.atan2(x, z + 0.02) * 40 + Math.sin(y * 30) * 1.6) +
        0.0016 * Math.sin(Math.atan2(x, z + 0.02) * 19 + y * 25);
      G.pelo1 = mallar(
        (x, y, z) => {
          const a = Math.abs(x);
          let d = elip(x, y, z, 0, 1.674, -0.016, 0.086, 0.097, 0.107);
          d = smin(d, elip(x, y, z, 0, 1.55, -0.055, 0.1, 0.17, 0.062), 0.05);
          d = smin(d, cap(a, y, z, 0.078, 1.66, 0.02, 0.088, 1.42, 0.035, 0.02, 0.013), 0.03);
          d += hebra(x, y, z);
          const fr = Math.min(0.01 + (1.722 - y) * 1.05, 0.064);
          d = smax(d, Math.min(fr - a, 1.722 - y, (z - 0.015) * 1.0), 0.006);
          d = Math.max(d, 1.4 + 0.02 * Math.sin(x * 90) - y);
          return Math.max(d, -(c(x, y, z) + 0.004));
        },
        [-0.135, 1.38, -0.15],
        [0.135, 1.79, 0.12],
        0.0042 * q,
        null,
        (_x, y) => {
          const t = ss(1.42, 1.56, y);
          return cuatro({ [H.cabeza]: t, [H.pecho]: (1 - t) * 0.6, [H.cuello]: (1 - t) * 0.4 });
        },
      );
    },
  ];
  return { pasos, G };
}

// Material con poros, manchas y arrugas que siguen al cuerpo aunque se mueva
function carne(color, o) {
  const m = new THREE.MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: o.r ?? 0.6,
    metalness: 0,
    side: o.doble ? THREE.DoubleSide : THREE.FrontSide,
  });
  const u = (m.userData.u = {
    uManchas: { value: o.manchas ?? 0.3 },
    uGrano: { value: o.grano ?? 90 },
    uRel: { value: o.rel ?? 0.0006 },
    uRojo: { value: new THREE.Color(o.rojo ?? 0x3a2414) },
    uDib: { value: o.dib ?? 0 },
    uCara: { value: -1 },
    uBarba: { value: 0 },
    uCeja: { value: new THREE.Color(0x120c08) },
    uPelo: { value: o.pelo ?? 0 },
  });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { tRuido: uniMundo.tRuido });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nprecision highp sampler3D; varying vec3 vR; uniform sampler3D tRuido; uniform float uManchas,uGrano,uRel,uDib; uniform vec3 uRojo,uCeja; uniform float uCara,uBarba,uPelo;',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `#include <roughnessmap_fragment>
        float n1=texture(tRuido,vR*1.7).r, n2=texture(tRuido,vR*7.).g, n3=texture(tRuido,vR*uGrano*.3).b;
        diffuseColor.rgb*=.80+.28*n2+.14*n3; float man=smoothstep(.62-uManchas*.3,.80-uManchas*.2,n1*.6+n2*.4); diffuseColor.rgb=mix(diffuseColor.rgb,uRojo,man*uManchas); roughnessFactor*=.85+.35*n3;
        if(uPelo>0.){ float an=atan(vR.x,vR.z+.02); float h1=texture(tRuido,vec3(an*3.1,vR.y*.55,.2)).b, h2=texture(tRuido,vec3(an*7.3,vR.y*.9,.7)).b; diffuseColor.rgb*=.25+1.5*h1*h2*1.5; roughnessFactor=.38+.4*h2; }
        // rasgos de la cara dibujados píxel a píxel, para que aguanten de cerca
        if(uCara>-.5&&vR.y>1.5&&vR.z>.035){ float a=abs(vR.x), y=vR.y; float hebra=texture(tRuido,vec3(vR.x*34.,y*16.+a*30.,.3)).b, fino=texture(tRuido,vR*22.).b;
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,.93,.88),smoothstep(.45,.7,n2)*.6); diffuseColor.rgb*=.90+.2*fino;
          if(uCara!=1.){
            float yb=1.6600+.0035*sin(clamp((a-.012)/.040,0.,1.)*2.7)-.0045*smoothstep(.036,.054,a), gr=.0036*(1.-.65*smoothstep(.026,.054,a)); float ce=(1.-smoothstep(gr*.55,gr*1.25,abs(y-yb)+(hebra-.5)*.0022))*smoothstep(.009,.015,a)*(1.-smoothstep(.049,.056,a)); diffuseColor.rgb=mix(diffuseColor.rgb,uCeja*.6,ce*.9);
            vec2 q=vec2((a-.0315)/.0126,(y-1.6368-(a-.0315)*.06)/.0049); float e=length(q); float linea=smoothstep(1.55,1.05,e); diffuseColor.rgb=mix(diffuseColor.rgb,q.y>0.?vec3(.035,.02,.016):vec3(.30,.11,.09),linea*(q.y>0.?.9:.6)); float oj=smoothstep(3.6,1.4,length(q*vec2(1.,.62)+vec2(0.,.55)))*(1.-linea); diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.55,.60),oj*.6);
            float na=1.-smoothstep(.55,1.15,length(vec2((a-.0064)/.0042,(y-1.6012)/.0036))); diffuseColor.rgb*=1.-.85*na;
          }
          if(uCara==0.){ float b=clamp(a/.0245,0.,1.), sup=.0072*(1.-b*b)*(1.-.18*exp(-a*a*90000.)), inf=.0082*(1.-b*b); float d=y-1.5785; float lab=(d>0.?1.-smoothstep(sup*.8,sup*1.1+.0004,d):1.-smoothstep(inf*.8,inf*1.1+.0004,-d))*step(a,.0245); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.40,.40),lab); roughnessFactor=mix(roughnessFactor,.36,lab); diffuseColor.rgb*=1.-.88*(1.-smoothstep(.0005,.0014,abs(d+.0006*cos(a*160.))))*(1.-smoothstep(.021,.027,a)); }
          float bar=uBarba*smoothstep(1.612,1.590,y+.35*max(0.,.03-a))*smoothstep(.42,.62,fino*.6+hebra*.4); diffuseColor.rgb*=1.-.5*bar;
        }
        if(uDib>0.){ vec2 g=vec2(vR.x+(vR.z>0.?0.:.5),vR.y)*38.; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.24),(1.-smoothstep(.10,.16,length(f)))*uDib); }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        { float hh=(texture(tRuido,vR*uGrano*.34).b*.6+texture(tRuido,vR*uGrano*.1).g*1.6)*uRel; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1)*faceDirection; vec3 gr=sign(det)*(dFdx(hh)*R1+dFdy(hh)*R2); normal=normalize(abs(det)*normal-gr); }`,
      );
  };
  m.customProgramCacheKey = () => 'carne';
  return m;
}
function ojoTex(tipo) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = tipo === 'negro' ? '#020202' : '#d8cfc4';
  g.fillRect(0, 0, 256, 128);
  const cx = 64;
  const cy = 64; // u=.25 mira hacia +Z en la esfera de three
  if (tipo !== 'negro') {
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(150,40,34,${Math.random() * 0.35})`;
      g.beginPath();
      const a = Math.random() * 6.3;
      g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 50);
      g.quadraticCurveTo(cx + Math.cos(a + 0.2) * 26, cy + Math.sin(a + 0.1) * 36, cx + Math.cos(a) * 19, cy + Math.sin(a) * 28);
      g.stroke();
    }
    const e = (r, f) => {
      g.fillStyle = f;
      g.beginPath();
      g.ellipse(cx, cy, r * 0.5, r, 0, 0, 7);
      g.fill();
    };
    e(27, '#1c1712');
    e(25, tipo === 'blanco' ? '#cfd8d4' : tipo);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.283;
      g.strokeStyle = `rgba(20,14,8,${0.15 + Math.random() * 0.4})`;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 10);
      g.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 24);
      g.stroke();
    }
    e(tipo === 'blanco' ? 4 : 11, '#040303');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PIELES = [0xbd937d, 0xa1765e, 0xc6a390, 0x70503f, 0xb18772];
const PELOS = [0x120c08, 0x2a1a0e, 0x4a4742, 0x3b2413];
const IRIS = ['#5a3a20', '#4a6470', '#50603a', '#3c2616'];
export class Persona {
  constructor(G) {
    this.raiz = new THREE.Group();
    this.h = HUESOS.map(() => new THREE.Bone());
    HUESOS.forEach(([p, x, y, z], i) => {
      const b = this.h[i];
      const q = p < 0 ? [0, 0, 0, 0] : HUESOS[p];
      b.position.set(x - q[1], y - q[2], z - q[3]);
      if (p >= 0) this.h[p].add(b);
    });
    this.raiz.add(this.h[0]);
    this.raiz.updateMatrixWorld(true);
    this.esq = new THREE.Skeleton(this.h);
    this.m = {};
    this.G = G;
    this.piel = carne(PIELES[0], { r: 0.52, manchas: 0.22, rojo: 0x6a3428, grano: 420, rel: 0.00022 });
    this.mPelo = carne(PELOS[0], { pelo: 1, r: 0.5, manchas: 0, grano: 160, rel: 0.0003 });
    this.telaA = carne(0x9fb4bb, { r: 0.92, manchas: 0.45, grano: 260, rel: 0.0007, doble: true });
    this.telaB = carne(0x33383f, { r: 0.92, manchas: 0.4, grano: 260, rel: 0.0007, doble: true });
    this.telaC = carne(0x9c9c93, { r: 0.9, manchas: 0.5, grano: 260, rel: 0.0007, doble: true });
    this.cuero = carne(0x17130f, { r: 0.45, manchas: 0.3, grano: 200, rel: 0.0005 });
    const mat = {
      cuerpo: this.piel,
      manos: this.piel,
      cara0: this.piel,
      cara1: this.piel,
      cara2: this.piel,
      cara3: this.piel,
      bata: this.telaA,
      camisa: this.telaA,
      abrigo: this.telaC,
      pantalon: this.telaB,
      zapatos: this.cuero,
      pelo0: this.mPelo,
      pelo1: this.mPelo,
    };
    for (const k in mat) {
      const s = new THREE.SkinnedMesh(G[k], mat[k]);
      s.bind(this.esq, new THREE.Matrix4());
      s.castShadow = s.receiveShadow = true;
      s.frustumCulled = false;
      this.raiz.add(s);
      this.m[k] = s;
    }
    this.ojoTex = {};
    this.mOjo = new THREE.MeshStandardMaterial({ roughness: 0.06, color: 0xffffff, emissive: 0x000000 });
    this.ojos = [-1, 1].map(s => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.0128, 24, 16), this.mOjo);
      o.position.set(s * OJO[0], OJO[1] - 1.545, OJO[2]);
      this.h[4].add(o);
      return o;
    });
    // dientes de la sonrisa
    this.dientes = new THREE.Group();
    const mD = new THREE.MeshStandardMaterial({ color: 0xb8a982, roughness: 0.3 });
    for (const f of [0, 1]) {
      for (let i = -9; i <= 9; i++) {
        const x = i * 0.0056;
        const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.0026, 0.0065 * (1 - x * x * 130), 3, 6), mD);
        const y = 1.566 + x * x * 17 + (f ? -0.0052 : 0.0052) * (1 - x * x * 130);
        d.position.set(x, y - 1.545, 0.0815 - x * x * 9.5);
        d.scale.z = 0.7;
        this.dientes.add(d);
      }
    }
    this.h[4].add(this.dientes);
    this.rest = this.h.map(b => b.position.clone());
    this.fase = 0;
    this.t = 0;
    this.raiz.visible = false;
  }
  configura(c) {
    // c: ropa, cara, pelo, piel, iris, anomalia
    this.c = c;
    const v = {};
    const cara = c.anomalia === 'sinrostro' ? 2 : c.anomalia === 'sonrisa' ? 3 : c.cara;
    v['cara' + cara] = v.cuerpo = v.manos = 1;
    v['pelo' + c.pelo] = 1;
    if (c.ropa === 'paciente') {
      v.bata = 1;
    } else {
      v.camisa = v.pantalon = v.zapatos = 1;
      if (c.ropa === 'medico') v.abrigo = 1;
    }
    for (const k in this.m) {
      this.m[k].visible = !!v[k];
      this.m[k].castShadow = c.anomalia !== 'sombra';
      this.m[k].layers.set(c.anomalia === 'sombra' ? 1 : 0);
    }
    this.telaA.color.set(
      {
        paciente: 0x93a9ae,
        medico: 0x53686f,
        enfermero: [0x4b6660, 0x4a5868][c.tono & 1],
        visita: [0x57332f, 0x4b4a3b, 0x343c4a, 0x6e665b][c.tono & 3],
      }[c.ropa],
    );
    this.telaB.color.set(c.ropa === 'enfermero' ? [0x4b6660, 0x4a5868][c.tono & 1] : 0x2a2d33);
    this.telaA.userData.u.uDib.value = c.ropa === 'paciente' ? 0.55 : 0;
    this.piel.color.set(PIELES[c.piel]);
    if (c.anomalia === 'sinrostro') this.piel.color.lerp(new THREE.Color(0xb9ada0), 0.5);
    this.mPelo.color.set(PELOS[c.tonoPelo]).multiplyScalar(1.5);
    const uc = this.piel.userData.u;
    uc.uCara.value = cara === 2 ? 1 : cara === 3 ? 2 : 0;
    uc.uBarba.value = cara === 0 || cara === 3 ? (c.tono & 1 ? 0.9 : 0.3) : 0;
    uc.uCeja.value.set(PELOS[c.tonoPelo]);
    const k = c.anomalia === 'negros' ? 'negro' : c.anomalia === 'brillo' ? 'blanco' : IRIS[c.iris];
    this.mOjo.map = this.ojoTex[k] ||= ojoTex(k);
    this.mOjo.color.setScalar(c.anomalia === 'negros' ? 0.02 : 0.8);
    this.mOjo.needsUpdate = true;
    this.ojos.forEach(o => {
      o.visible = cara !== 2;
      o.castShadow = false;
      o.layers.set(c.anomalia === 'sombra' ? 1 : 0);
    });
    this.dientes.visible = cara === 3;
    this.h.forEach((b, i) => {
      b.position.copy(this.rest[i]);
      b.scale.set(1, 1, 1);
      b.rotation.set(0, 0, 0);
    });
    if (c.anomalia === 'brazos') for (const i of [5, 6, 8, 9]) this.h[i].scale.y = 1.36;
    if (c.anomalia === 'cuello') {
      this.h[4].position.y += 0.19;
      this.h[4].position.x += 0.02;
    }
    this.alto = c.alto || 1;
    this.raiz.scale.setScalar(this.alto);
    this.fase = c.fase || 0;
    this.raiz.visible = true;
    this.raiz.rotation.set(0, 0, 0);
    this.brillo(0);
  }
  brillo(k) {
    this.mOjo.emissive.setRGB(0.8 * k, k, 0.85 * k);
  }
  // vel en m/s; mira: giro de la cabeza; modo: anda, gatea, ataca
  anima(dt, vel, modo = 'anda', extra = {}) {
    const h = this.h;
    const c = this.c;
    const an = c.anomalia;
    this.t += dt;
    const t = this.t;
    const R = (i, x, y = 0, z = 0) => h[i].rotation.set(x, y, z);
    const cojo = c.cojo ? 1 : 0;
    this.fase += (dt * vel * 4.35) / this.alto;
    const f = this.fase;
    const k = limita(vel / 0.75);
    const res = Math.sin(t * 1.7) * 0.012;
    if (modo === 'gatea') {
      const s = Math.sin(f * 1.25);
      const q = Math.cos(f * 1.25);
      h[0].position.set(0, 0.5 + 0.02 * Math.abs(s), 0);
      R(0, 1.28, s * 0.1, 0);
      R(1, 0.1, 0, s * 0.06);
      R(2, -0.06, s * 0.1, 0);
      R(3, -0.55);
      R(4, -0.85, Math.sin(t * 5.1) * 0.12, Math.sin(t * 3.3) * 0.25);
      R(5, -1.5 + s * 0.42, 0, 0.5);
      R(6, -0.18 - Math.max(0, q) * 0.5);
      R(7, -0.9);
      R(8, -1.5 - s * 0.42, 0, -0.5);
      R(9, -0.18 - Math.max(0, -q) * 0.5);
      R(10, -0.9);
      R(11, -1.95 - s * 0.32, 0, 0.42);
      R(12, 1.95 + 0.2 * q);
      R(13, 0.5);
      R(14, -1.95 + s * 0.32, 0, -0.42);
      R(15, 1.95 - 0.2 * q);
      R(16, 0.5);
      return;
    }
    const L = [];
    const pierna = (m, p, i, g, d) => {
      const s = Math.sin(g);
      const am = d ? 0.24 : 0.4;
      const th = -s * am * k + 0.02;
      const kn = Math.max(0, Math.sin(g + 1.95)) ** 1.6 * (d ? 0.35 : 0.85) * k + 0.06;
      R(m, th, 0, i ? 0.015 : -0.015);
      R(p, kn);
      R(p + 1, -(th + kn) * 0.75 + Math.max(0, -s) * 0.22 * k);
      L.push(0.43 * Math.cos(th) + 0.42 * Math.cos(th + kn));
    };
    pierna(11, 12, 1, f, 0);
    pierna(14, 15, 0, f + Math.PI, cojo);
    const flota = an === 'flota' && modo !== 'ataca';
    h[0].position.set(0.018 * Math.sin(f) * k, 0.02 + 0.08 + Math.max(...L) + (flota ? 0.17 + 0.02 * Math.sin(t * 1.3) : 0), 0);
    if (flota) {
      R(11, 0.04);
      R(12, 0.16);
      R(13, 0.75);
      R(14, -0.02);
      R(15, 0.22);
      R(16, 0.8);
    }
    R(0, 0.02 + cojo * 0.05, Math.sin(f) * 0.07 * k, Math.cos(f) * 0.02 * k + cojo * 0.05 * Math.sin(f));
    R(1, 0.03 + res + (c.encorvado || 0) * 0.16, -Math.sin(f) * 0.05 * k);
    R(2, 0.02 + res + (c.encorvado || 0) * 0.16, -Math.sin(f) * 0.06 * k);
    const br = flota ? 0 : k;
    R(5, Math.sin(f) * 0.34 * br + 0.04, 0, -0.1);
    R(6, -0.22 - Math.max(0, -Math.sin(f)) * 0.25 * br);
    R(7, 0, 0.1);
    R(8, -Math.sin(f) * 0.34 * br + 0.04, 0, 0.1);
    R(9, -0.22 - Math.max(0, Math.sin(f)) * 0.25 * br);
    R(10, 0, -0.1);
    if (c.herido && modo === 'anda') {
      R(5, -0.75, 0, 0.28);
      R(6, -1.55, 0.9, 0);
    } // se sujeta el costado
    if (extra.saluda) {
      const w = limita(extra.saluda);
      R(8, -2.3 * w, 0, -0.25 * w + 0.1);
      R(9, -0.5 - 0.2 * Math.sin(t * 7) * w, 0, 0.3 * Math.sin(t * 7) * w);
    }
    R(3, 0.02 - (c.encorvado || 0) * 0.15);
    R(4, (c.encorvado || 0) * -0.08 + Math.sin(t * 0.9) * 0.02, (extra.mira || 0) + Math.sin(t * 0.6) * 0.04, 0);
    if (an === 'alreves') {
      h[3].rotation.y = 1.15;
      h[4].rotation.y = 1.95;
    }
    if (an === 'cuello') {
      R(3, 0.16, 0, 0.3 * Math.sin(t * 0.8));
      R(4, 0.05, 0, -0.5);
    }
    if (an === 'brazos') {
      R(5, 0.02, 0, -0.13);
      R(8, 0.02, 0, 0.13);
      R(6, -0.08);
      R(9, -0.08);
    }
    if (an === 'sonrisa' || an === 'brillo') h[4].rotation.z = 0.14;
    if (an === 'espasmo' && (extra.tic || 0) > 0) {
      const j = () => (Math.random() - 0.5) * extra.tic;
      h[4].rotation.set(j() * 1.2, j() * 1.6, j() * 1.7);
      h[2].rotation.z += j() * 0.6;
      h[5].rotation.x += j() * 2;
      h[8].rotation.x += j() * 2;
      h[1].rotation.y += j() * 0.7;
    }
    if (modo === 'ataca') {
      const j = Math.sin(t * 47) * 0.05;
      R(1, 0.22);
      R(2, 0.15);
      R(3, -0.1);
      R(4, -0.12 + j, an === 'alreves' ? 0 : j, 0.16 + j * 1.5);
      if (an !== 'alreves') h[3].rotation.y = 0;
      R(5, -1.75, 0, -0.12 + j);
      R(6, -0.55);
      R(7, 0.5);
      R(8, -1.75, 0, 0.12 - j);
      R(9, -0.55);
      R(10, 0.5);
    }
  }
}

// Mano enguantada con la linterna, lo único que se ve de quien juega
export function crearManoLinterna(q = 1) {
  const g = new THREE.Group();
  const r = 0.021;
  const f = (x, y, z) => {
    let d = elip(x, y, z, 0.03, -0.012, 0.012, 0.022, 0.034, 0.044);
    d = smin(d, cap(x, y, z, 0.038, -0.02, 0.05, 0.075, -0.085, 0.22, 0.031, 0.04), 0.03);
    for (let i = 0; i < 4; i++) {
      const c = -0.03 + i * 0.0205;
      const a = r + 0.0085;
      let p = [0.036, 0.012];
      let e = 9;
      for (let k = 1; k <= 5; k++) {
        const t = 0.45 + k * 0.62;
        const n = [Math.cos(t) * a, Math.sin(t) * a];
        e = smin(e, cap(x, y, z, p[0], p[1], c, n[0], n[1], c - 0.002, 0.0098, 0.0092), 0.003);
        p = n;
      }
      d = smin(d, e, 0.005);
    }
    d = smin(d, cap(x, y, z, 0.02, -0.03, 0.028, -0.012, -0.031, -0.012, 0.012, 0.01), 0.009);
    return d + 0.0007 * rug(x * 160, y * 160, z * 160);
  };
  const geo = mallar(f, [-0.05, -0.15, -0.06], [0.13, 0.06, 0.25], 0.0042 * q, null, () => [
    [0, 0, 0, 0],
    [1, 0, 0, 0],
  ]);
  geo.deleteAttribute('skinIndex');
  geo.deleteAttribute('skinWeight');
  const guante = carne(0x5a625f, { r: 0.55, manchas: 0.4, grano: 300, rel: 0.0005 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x6a7074, roughness: 0.42, metalness: 0.55 });
  g.add(new THREE.Mesh(geo, guante));
  const perf = [
    [0.0, 0.075],
    [0.019, 0.075],
    [0.0205, 0.07],
    [0.0205, -0.05],
    [0.022, -0.055],
    [0.031, -0.085],
    [0.031, -0.115],
    [0.0285, -0.115],
    [0.0285, -0.108],
    [0, -0.106],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const tubo = new THREE.Mesh(new THREE.LatheGeometry(perf.reverse(), 28), metal);
  tubo.rotation.x = Math.PI / 2;
  g.add(tubo);
  metal.side = THREE.DoubleSide;
  for (let i = 0; i < 9; i++) {
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.0207, 0.0011, 5, 24), metal);
    a.position.z = -0.045 + i * 0.004;
    g.add(a);
  }
  g.traverse(o => {
    o.layers.set(1);
    o.frustumCulled = false;
  });
  return g;
}
export { PIELES, H };
