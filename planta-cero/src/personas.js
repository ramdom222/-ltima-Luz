// Personas esculpidas con campos de distancia (músculo y hueso suavizados, sin cubos), con esqueleto y ropa.
import * as THREE from '../three.module.min.js';
import { uniMundo } from './pasillo.js';

const H = { pelvis: 0, espalda: 1, pecho: 2, cuello: 3, cabeza: 4, brazoI: 5, anteI: 6, manoI: 7, brazoD: 8, anteD: 9, manoD: 10, musloI: 11, piernaI: 12, pieI: 13, musloD: 14, piernaD: 15, pieD: 16 };
const HUESOS = [[-1, 0, .95, 0], [0, 0, 1.12, 0], [1, 0, 1.28, 0], [2, 0, 1.45, -.012], [3, 0, 1.545, 0], [2, .18, 1.395, -.01], [5, .245, 1.13, -.01], [6, .283, .89, .03], [2, -.18, 1.395, -.01], [8, -.245, 1.13, -.01], [9, -.283, .89, .03], [0, .09, .93, 0], [11, .1, .5, .01], [12, .106, .08, -.02], [0, -.09, .93, 0], [14, -.1, .5, .01], [15, -.106, .08, -.02]];
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const a = x / rx, b = y / ry, c = z / rz, k0 = Math.sqrt(a * a + b * b + c * c), d = a / rx, e = b / ry, f = c / rz, k1 = Math.sqrt(d * d + e * e + f * f); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az, t = cl((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t); };
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : Math.min(a, b); }, smax = (a, b, k) => -smin(-a, -b, k);
const rug = (x, y, z) => Math.sin(x * 1.0 + Math.sin(y * 1.7 + z)) * Math.sin(y * 1.3 + Math.sin(z * 1.1 + x * .7)) * Math.sin(z * 1.2 + Math.sin(x * 1.9));

// Convierte el volumen en malla (surface nets) saltándose los bloques vacíos
function mallar(f, [x0, y0, z0], [x1, y1, z1], h, pinta, pesos) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, V = new Float32Array(nx * ny * nz), B = 6, at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h), lejos = Math.abs(d) > B * h * 1.5;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[at(a, b, c)] = lejos ? d : f(x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], I = [], SI = [], SW = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) if (V[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) { if (a & s) continue; const b = a | s; if ((m >> a & 1) === (m >> b & 1)) continue; const va = V[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], vb = V[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))], t = va / (va - vb); sx += (a & 1) + (s === 1 ? t : 0); sy += (a >> 1 & 1) + (s === 2 ? t : 0); sz += (a >> 2) + (s === 4 ? t : 0); n++; }
    let x = x0 + (i + sx / n) * h, y = y0 + (j + sy / n) * h, z = z0 + (k + sz / n) * h; const e = h * .6; let gx, gy, gz;
    for (let r = 0; r < 2; r++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const d = cl(f(x, y, z), -h * .5, h * .5); x -= gx * d; y -= gy * d; z -= gz * d; } }
    let o = 0; for (const s of [.012, .035]) o += cl((s - f(x + gx * s, y + gy * s, z + gz * s)) / s); const ao = 1 - .42 * o;
    idx[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz); const c = pinta ? pinta(x, y, z, gz) : [1, 1, 1]; C.push(c[0] * ao, c[1] * ao, c[2] * ao);
    const w = pesos(x, y, z); SI.push(...w[0]); SW.push(...w[1]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = V[at(i, j, k)] < 0; const q = (b, p, r, s, t) => { if (a === b) return; if (a) I.push(p, r, s, p, s, t); else I.push(p, s, r, p, t, s); };
    q(V[at(i + 1, j, k)] < 0, idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)]);
    q(V[at(i, j + 1, k)] < 0, idx[at(i - 1, j, k - 1)], idx[at(i - 1, j, k)], idx[at(i, j, k)], idx[at(i, j, k - 1)]);
    q(V[at(i, j, k + 1)] < 0, idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)]);
  }
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('color', F(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', F(SW, 4)); g.setIndex(I); return g;
}

// Partes del cuerpo (lado izquierdo; el derecho es su espejo): [hueso, función, suavizado]
const PARTES = [
  [H.pelvis, (x, y, z) => elip(x, y, z, 0, .955, -.008, .158, .115, .108), .06], [H.espalda, (x, y, z) => elip(x, y, z, 0, 1.12, .002, .135, .15, .094), .06],
  [H.pecho, (x, y, z) => elip(x, y, z, 0, 1.29, -.008, .155, .165, .108), .06], [H.pecho, (x, y, z) => cap(x, y, z, .025, 1.44, -.02, .155, 1.388, -.012, .046, .050), .06],
  [H.cuello, (x, y, z) => cap(x, y, z, 0, 1.42, -.018, 0, 1.555, .006, .056, .05), .035],
  [H.brazoI, (x, y, z) => cap(x, y, z, .182, 1.392, -.01, .245, 1.13, -.01, .05, .037), .03], [H.anteI, (x, y, z) => cap(x, y, z, .245, 1.13, -.01, .281, .905, .026, .038, .024), .02],
  [H.musloI, (x, y, z) => cap(x, y, z, .088, .92, -.002, .1, .5, .01, .083, .052), .04], [H.piernaI, (x, y, z) => smin(cap(x, y, z, .1, .5, .01, .106, .09, -.018, .05, .034), elip(x, y, z, .104, .36, -.032, .044, .11, .04), .04), .03],
  [H.pieI, (x, y, z) => smax(cap(x, y, z, .108, .045, -.035, .124, .028, .135, .04, .032), -y, .01), .03],
  [H.musloI, (x, y, z) => cap(x, y, z, .086, .90, -.002, .1, .5, .01, .058, .047), .03]]; // muslo fino, para que no asome bajo la bata
const LADO = { 5: 8, 6: 9, 7: 10, 11: 14, 12: 15, 13: 16 };
function cuerpo(partes, infla) { return (x, y, z) => { const a = Math.abs(x); let d = 9; for (const i of partes) d = smin(d, PARTES[i][1](a, y, z) - infla, PARTES[i][2]); return d; }; }
function pesosDe(partes) {
  return (x, y, z) => { const a = Math.abs(x), ds = partes.map(i => PARTES[i][1](a, y, z)), m = Math.min(...ds), w = {}; partes.forEach((i, k) => { const b = x < 0 ? LADO[PARTES[i][0]] ?? PARTES[i][0] : PARTES[i][0]; w[b] = (w[b] || 0) + Math.exp(-(ds[k] - m) * 85); }); return cuatro(w); };
}
function cuatro(w) { const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const s = e.reduce((a, b) => a + b[1], 0); return [e.map(b => +b[0]), e.map(b => b[1] / s)]; }

// Cabeza. tipo: 0 y 1 dos caras distintas, 2 sin rostro, 3 sonrisa imposible
const OJO = [.0315, 1.637, .0745];
function cabeza(tipo) {
  const fem = tipo === 1, sin = tipo === 2, son = tipo === 3, ch = fem ? .9 : 1, my = 1.5785;
  return (X, y, z) => {
    const x = Math.abs(X), as = X * .012 * (y - 1.6);
    let d = elip(x, y, z, 0, 1.672, -.012, .0765, .09, .098); d = smin(d, elip(x, y, z, 0, 1.605, .022, .058 * ch, .078, .068), .035); d = smin(d, cap(x, y, z, .012, 1.547, .070 - as, .05 * ch, 1.575, .012, .016, .014), .034);
    d = smin(d, cap(x, y, z, 0, 1.45, -.016, 0, 1.56, .0, .051, .049), .03); d = smin(d, elip(x, y, z, .046 * ch, 1.610, .055, .02, .014, .02), .026);
    // orejas
    { const ex = x - .077, ey = y - 1.628, ez = z + .012, u = ez * .95 + ey * .22, v = ey, r = Math.hypot(u / .75, v); let o = Math.hypot(r - .021, ex + u * .35 - .004) - .0055; o = smin(o, elip(ex, v, u, -.001, -.002, .002, .006, .02, .012), .008); d = smin(d, o, .008); }
    if (sin) return d + .0016 * rug(x * 60, y * 140, z * 60) * ss(.03, .08, z);
    d = smin(d, cap(x, y, z, .012, 1.6555, .083, .044, 1.657, .066, fem ? .008 : .0115, .008), .018);
    d = smax(d, -elip(x, y, z, .031, 1.638, .101, .019, .0125, .019), .015);
    // nariz
    d = smin(d, cap(x, y, z, 0, 1.647, .083, 0, 1.611, .1085, .0075, .0095), .014); d = smin(d, elip(x, y, z, .0105, 1.6065, .0965, .0075, .0065, .009), .007); d = smax(d, -elip(x, y, z, .0062, 1.6005, .1035, .0032, .0045, .0055), .003);
    // surco, mejilla y labios
    d = smax(d, -cap(x, y, z, .018, 1.605, .098, .034, 1.573, .085, .002, .002), .012);
    if (son) { const cy = 1.566 + x * x * 17, zc = .0905 - x * x * 9.5; let b = Math.hypot(Math.max(x - .056, 0), (y - cy), (z - zc) * .55) - (.0125 * (1 - x * x * 160)); d = smin(d, Math.abs(b) - .002, .006); d = smax(d, -b, .004); }
    else { const ar = x * x * 9; d = smin(d, elip(x, y, z, 0, my + .0055, .0875 - ar, .0225, .0052, .0085), .006); d = smin(d, elip(x, y, z, 0, my - .0060, .0862 - ar, .02, .0062, .0085), .006); d = smax(d, -cap(x, y, z, 0, my, .0975 - ar, .023, my - .0008, .088 - ar, .0016, .0010), .003); }
    // párpados con su abertura
    { const o = elip(x, y, z, OJO[0], OJO[1], OJO[2], .0150, .0146, .0146); d = smin(d, o, .006); const ey = y - (OJO[1] - .0002 + (x - OJO[0]) * .06), ab = (fem ? .0050 : .0043); d = smax(d, -elip(x, ey, z, OJO[0], 0, OJO[2] + .012, .0124, ab, .014), .0016); }
    return d;
  };
}
const pintaCara = tipo => (x, y, z) => { const a = Math.abs(x), oj = Math.exp(-((a - .031) ** 2) * 2600 - (y - 1.631) ** 2 * 5200) * ss(.05, .07, z), nar = Math.exp(-(a * a) * 5000 - (y - 1.607) ** 2 * 5000) * ss(.08, .1, z), or = ss(.07, .08, a);
  if (tipo === 2) return [.95, .9, .86]; let r = 1, g = 1, b = 1; const mix = (R, G, B, k) => { r += (R - r) * k; g += (G - g) * k; b += (B - b) * k; }; mix(.6, .42, .46, oj * .45); mix(1, .72, .66, nar * .5); mix(1, .7, .62, or * .45);
  if (tipo === 3) { const cy = 1.566 + a * a * 17, q = Math.abs(y - cy) < .013 * (1 - a * a * 120) && a < .058 && z > .04 && z < .0875 - a * a * 9.5; if (q) return [.16, .015, .015]; mix(.6, .1, .08, Math.exp(-((y - cy) ** 2) * 9000) * (1 - ss(.055, .07, a)) * ss(.03, .06, z) * .7); } return [r, g, b]; };

function mano(x, y, z) { // cuelga relajada, con la palma hacia el cuerpo
  const X = Math.abs(x); let d = cap(X, y, z, .281, .905, .026, .287, .865, .034, .024, .022); d = smin(d, elip(X, y, z, .290, .838, .043, .0135, .043, .036), .016);
  const D = [[-.026, .066, .0072], [-.0095, .076, .0078], [.0085, .080, .0080], [.026, .073, .0078]];
  for (const [o, l, r] of D) { const zz = .047 + o, ax = .291, ay = .808 + Math.abs(o) * .15, bx = .289, by = ay - l * .48, cx = .276, cy = by - l * .30, ex = .261, ey = cy - l * .2; let q = cap(X, y, z, ax, ay, zz, bx, by, zz + .004, r * 1.08, r); q = smin(q, cap(X, y, z, bx, by, zz + .004, cx, cy, zz + .006, r, r * .88), .004); q = smin(q, cap(X, y, z, cx, cy, zz + .006, ex, ey, zz + .005, r * .88, r * .72), .004); d = smin(d, q, .005); }
  let p = cap(X, y, z, .284, .862, .062, .274, .828, .088, .012, .0098); p = smin(p, cap(X, y, z, .274, .828, .088, .266, .800, .094, .0095, .0078), .004); return smin(d, p, .012);
}
const falda = (x, y, z) => { const t = 1.04 - y, a = Math.atan2(z, x), pl = 1 + .055 * Math.sin(a * 9 + Math.sin(a * 2) * 2) * cl(t * 2.4), rx = (.184 + t * .10) * pl, rz = (.130 + t * .17) * pl, k = Math.hypot(x / rx, z / rz); return (k - 1) * Math.min(rx, rz) * .9; };
const arruga = (x, y, z, f, k) => k * rug(x * f, y * f * 1.25, z * f + 2);

export function crearGeometrias(q = 1, qc = q) {
  const T = [0, 1, 2, 3, 4, 5, 6], G = {}, pC = pesosDe([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), pTop = pesosDe([0, 1, 2, 3, 4, 5, 6]), pP = pesosDe([0, 7, 8, 9]);
  const pCab = (x, y) => { const t = ss(1.49, 1.55, y); return cuatro({ [H.cabeza]: t, [H.cuello]: 1 - t }); }, pMano = x => [[x < 0 ? H.manoD : H.manoI, 0, 0, 0], [1, 0, 0, 0]];
  const pFalda = (x, y, z) => { if (y > 1.03 || (y > .9 && Math.abs(x) > .214)) return pTop(x, y, z); const t = cl((1.02 - y) / .30) * .94, l = ss(-.09, .09, x); return cuatro({ [H.pelvis]: 1 - t, [H.musloI]: t * l, [H.musloD]: t * (1 - l) }); };
  const caja = (a, b) => [a, b], hh = .0088 * q;
  const pasos = [
    () => { const f = cuerpo([3, 4, 5, 6, 10, 8, 9], 0); G.cuerpo = mallar(f, [-.36, -.02, -.14], [.36, 1.555, .2], hh, null, pC); },
    () => { G.manos = mallar(mano, [-.33, .68, -.01], [.33, .895, .12], .0036 * q, null, pMano); },
    ...[0, 1, 2, 3].map(t => () => { G['cara' + t] = mallar(cabeza(t), [-.1, 1.49, -.125], [.1, 1.775, .135], .0023 * qc, pintaCara(t), pCab); }),
    () => { const b = cuerpo([0, 1, 2, 3, 4], .013), br = cuerpo([3, 5], .015); G.bata = mallar((x, y, z) => { const w = arruga(x, y, z, 26, .0035); let d = smax(smin(b(x, y, z), smax(falda(x, y, z), y - 1.06, .05), .05) + w, .56 - y + .008 * Math.sin(x * 40), .006); d = smin(d, smax(br(x, y, z) + w, 1.19 - y, .006), .018); return smax(d, -elip(x, y, z, 0, 1.49, .035, .082, .06, .09), .008); }, [-.34, .5, -.27], [.34, 1.47, .27], hh, null, pFalda); },
    () => { const b = cuerpo(T, .011); G.camisa = mallar((x, y, z) => { let d = b(x, y, z) + arruga(x, y, z, 30, .0035); d = Math.max(d, .86 - y); if (Math.abs(x) > .2) d = Math.max(d, .925 - y); return smax(d, -elip(x, y, z, 0, 1.5, .035, .07, .055, .085), .006); }, [-.35, .84, -.17], [.35, 1.48, .17], hh, null, pTop); },
    () => { const b = cuerpo([0, 1, 2, 3, 4], .021), br = cuerpo([3, 5, 6], .019), a = (x, y, z) => { const w = arruga(x, y, z, 22, .004), d = smax(smin(b(x, y, z), smax(falda(x, y, z) + .004, y - 1.06, .05), .05) + w, .62 - y, .006); return smin(d, smax(br(x, y, z) + w, .915 - y, .006), .016); };
      G.abrigo = mallar((x, y, z) => { let d = a(x, y, z); const an = .012 + ss(1.02, 1.44, y) * .055 + ss(1.0, .62, y) * .045; d = smax(d, -Math.max(Math.abs(x) - an, .0 - z), .004); return smax(d, -elip(x, y, z, 0, 1.5, .02, .072, .055, .09), .006); }, [-.36, .58, -.25], [.36, 1.49, .25], hh, null, pFalda); },
    () => { const b = cuerpo([0, 7, 8], .015); G.pantalon = mallar((x, y, z) => { let d = b(x, y, z); const a = Math.abs(x); d = smin(d, cap(a, y, z, .103, .42, -.004, .108, .06, -.012, .064, .062), .03) + arruga(x, y, z, 24, .005) * (1 + ss(.3, .1, y)); return Math.max(d, .055 - y, y - 1.03); }, [-.2, .03, -.15], [.2, 1.05, .15], hh, null, pP); },
    () => { G.zapatos = mallar((x, y, z) => { const a = Math.abs(x); let d = PARTES[9][1](a, y, z) - .011; d = smin(d, cap(a, y, z, .108, .05, -.03, .107, .1, -.022, .05, .048), .02); d = Math.max(d, y - .105 + .1 * (z + .02) * .3); return smax(d, .0 - y, .008); }, [-.19, -.01, -.1], [.19, .12, .2], .007 * q, (x, y) => y < .018 ? [.25, .25, .25] : [1, 1, 1], pP); },
    () => { const c = cabeza(0), hebra = (x, y, z) => .0011 * Math.sin(Math.atan2(x, z + .02) * 46 + Math.sin(y * 60) * 1.4) + .0013 * Math.sin(Math.atan2(x, z + .02) * 23 + y * 40);
      const linea = (x, y, z) => { const a = Math.abs(x); return z > .0 ? 1.705 - ss(.03, .075, a) * .05 - y - ss(.05, .0, z) * .03 : 1.60 - y; };
      G.pelo0 = mallar((x, y, z) => { let d = elip(x, y, z, 0, 1.676, -.014, .083, .094, .105) + hebra(x, y, z) * 1.2; d = smax(d, linea(x, y, z), .008); return Math.max(d, -(c(x, y, z) + .004)); }, [-.105, 1.56, -.14], [.105, 1.785, .11], .0036 * q, null, pCab); },
    () => { const c = cabeza(1), hebra = (x, y, z) => .0013 * Math.sin(Math.atan2(x, z + .02) * 40 + Math.sin(y * 30) * 1.6) + .0016 * Math.sin(Math.atan2(x, z + .02) * 19 + y * 25);
      G.pelo1 = mallar((x, y, z) => { const a = Math.abs(x); let d = elip(x, y, z, 0, 1.674, -.016, .086, .097, .107); d = smin(d, elip(x, y, z, 0, 1.55, -.055, .1, .17, .062), .05); d = smin(d, cap(a, y, z, .078, 1.66, .02, .088, 1.42, .035, .02, .013), .03); d += hebra(x, y, z); const fr = Math.min(.010 + (1.722 - y) * 1.05, .064); d = smax(d, Math.min(fr - a, 1.722 - y, (z - .015) * 1.0), .006); d = Math.max(d, 1.40 + .02 * Math.sin(x * 90) - y); return Math.max(d, -(c(x, y, z) + .004)); }, [-.135, 1.38, -.15], [.135, 1.79, .12], .0042 * q, null, (x, y, z) => { const t = ss(1.42, 1.56, y); return cuatro({ [H.cabeza]: t, [H.pecho]: (1 - t) * .6, [H.cuello]: (1 - t) * .4 }); }); },
  ];
  return { pasos, G };
}

// Material con poros, manchas y arrugas que siguen al cuerpo aunque se mueva
function carne(color, o) {
  const m = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: o.r ?? .6, metalness: 0, side: o.doble ? THREE.DoubleSide : THREE.FrontSide });
  const u = m.userData.u = { uManchas: { value: o.manchas ?? .3 }, uGrano: { value: o.grano ?? 90 }, uRel: { value: o.rel ?? .0006 }, uRojo: { value: new THREE.Color(o.rojo ?? 0x3a2414) }, uDib: { value: o.dib ?? 0 }, uCara: { value: -1 }, uBarba: { value: 0 }, uCeja: { value: new THREE.Color(0x120c08) }, uPelo: { value: o.pelo ?? 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { tRuido: uniMundo.tRuido });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D; varying vec3 vR; uniform sampler3D tRuido; uniform float uManchas,uGrano,uRel,uDib; uniform vec3 uRojo,uCeja; uniform float uCara,uBarba,uPelo;')
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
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
        if(uDib>0.){ vec2 g=vec2(vR.x+(vR.z>0.?0.:.5),vR.y)*38.; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.24),(1.-smoothstep(.10,.16,length(f)))*uDib); }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { float hh=(texture(tRuido,vR*uGrano*.34).b*.6+texture(tRuido,vR*uGrano*.1).g*1.6)*uRel; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1)*faceDirection; vec3 gr=sign(det)*(dFdx(hh)*R1+dFdy(hh)*R2); normal=normalize(abs(det)*normal-gr); }`); };
  m.customProgramCacheKey = () => 'carne'; return m;
}
function ojoTex(tipo) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = tipo === 'negro' ? '#020202' : '#d8cfc4'; g.fillRect(0, 0, 256, 128); const cx = 64, cy = 64; // u=.25 mira hacia +Z en la esfera de three
  if (tipo !== 'negro') { for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(150,40,34,${Math.random() * .35})`; g.beginPath(); const a = Math.random() * 6.3; g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 50); g.quadraticCurveTo(cx + Math.cos(a + .2) * 26, cy + Math.sin(a + .1) * 36, cx + Math.cos(a) * 19, cy + Math.sin(a) * 28); g.stroke(); }
    const e = (r, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(cx, cy, r * .5, r, 0, 0, 7); g.fill(); }; e(27, '#1c1712'); e(25, tipo === 'blanco' ? '#cfd8d4' : tipo); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; g.strokeStyle = `rgba(20,14,8,${.15 + Math.random() * .4})`; g.beginPath(); g.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 10); g.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 24); g.stroke(); } e(tipo === 'blanco' ? 4 : 11, '#040303'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

const PIELES = [0xbd937d, 0xa1765e, 0xc6a390, 0x70503f, 0xb18772], PELOS = [0x120c08, 0x2a1a0e, 0x4a4742, 0x3b2413], IRIS = ['#5a3a20', '#4a6470', '#50603a', '#3c2616'];
export class Persona {
  constructor(G) {
    this.raiz = new THREE.Group(); this.h = HUESOS.map(() => new THREE.Bone()); HUESOS.forEach(([p, x, y, z], i) => { const b = this.h[i], q = p < 0 ? [0, 0, 0, 0] : HUESOS[p]; b.position.set(x - q[1], y - q[2], z - q[3]); if (p >= 0) this.h[p].add(b); });
    this.raiz.add(this.h[0]); this.raiz.updateMatrixWorld(true); this.esq = new THREE.Skeleton(this.h); this.m = {}; this.G = G;
    this.piel = carne(PIELES[0], { r: .52, manchas: .22, rojo: 0x6a3428, grano: 420, rel: .00022 }); this.mPelo = carne(PELOS[0], { pelo: 1, r: .5, manchas: 0, grano: 160, rel: .0003 }); this.telaA = carne(0x9fb4bb, { r: .92, manchas: .45, grano: 260, rel: .0007, doble: true }); this.telaB = carne(0x33383f, { r: .92, manchas: .4, grano: 260, rel: .0007, doble: true }); this.telaC = carne(0x9c9c93, { r: .9, manchas: .5, grano: 260, rel: .0007, doble: true }); this.cuero = carne(0x17130f, { r: .45, manchas: .3, grano: 200, rel: .0005 });
    const mat = { cuerpo: this.piel, manos: this.piel, cara0: this.piel, cara1: this.piel, cara2: this.piel, cara3: this.piel, bata: this.telaA, camisa: this.telaA, abrigo: this.telaC, pantalon: this.telaB, zapatos: this.cuero, pelo0: this.mPelo, pelo1: this.mPelo };
    for (const k in mat) { const s = new THREE.SkinnedMesh(G[k], mat[k]); s.bind(this.esq, new THREE.Matrix4()); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.raiz.add(s); this.m[k] = s; }
    this.ojoTex = {}; this.mOjo = new THREE.MeshStandardMaterial({ roughness: .06, color: 0xffffff, emissive: 0x000000 }); this.ojos = [-1, 1].map(s => { const o = new THREE.Mesh(new THREE.SphereGeometry(.0128, 24, 16), this.mOjo); o.position.set(s * OJO[0], OJO[1] - 1.545, OJO[2]); this.h[4].add(o); return o; });
    // dientes de la sonrisa
    this.dientes = new THREE.Group(); const mD = new THREE.MeshStandardMaterial({ color: 0xb8a982, roughness: .3 }); for (const f of [0, 1]) for (let i = -9; i <= 9; i++) { const x = i * .0056, d = new THREE.Mesh(new THREE.CapsuleGeometry(.0026, .0065 * (1 - x * x * 130), 3, 6), mD); const y = 1.566 + x * x * 17 + (f ? -.0052 : .0052) * (1 - x * x * 130); d.position.set(x, y - 1.545, .0815 - x * x * 9.5); d.scale.z = .7; this.dientes.add(d); } this.h[4].add(this.dientes);
    this.rest = this.h.map(b => b.position.clone()); this.fase = 0; this.t = 0; this.raiz.visible = false;
  }
  configura(c) { // c: ropa, cara, pelo, piel, iris, anomalia
    this.c = c; const v = {}; const cara = c.anomalia === 'sinrostro' ? 2 : c.anomalia === 'sonrisa' ? 3 : c.cara; v['cara' + cara] = v.cuerpo = v.manos = 1; v['pelo' + c.pelo] = 1;
    if (c.ropa === 'paciente') v.bata = 1; else { v.camisa = v.pantalon = v.zapatos = 1; if (c.ropa === 'medico') v.abrigo = 1; }
    for (const k in this.m) { this.m[k].visible = !!v[k]; this.m[k].castShadow = c.anomalia !== 'sombra'; this.m[k].layers.set(c.anomalia === 'sombra' ? 1 : 0); }
    this.telaA.color.set({ paciente: 0x93a9ae, medico: 0x53686f, enfermero: [0x4b6660, 0x4a5868][c.tono & 1], visita: [0x57332f, 0x4b4a3b, 0x343c4a, 0x6e665b][c.tono & 3] }[c.ropa]); this.telaB.color.set(c.ropa === 'enfermero' ? [0x4b6660, 0x4a5868][c.tono & 1] : 0x2a2d33); this.telaA.userData.u.uDib.value = c.ropa === 'paciente' ? .55 : 0;
    this.piel.color.set(PIELES[c.piel]); if (c.anomalia === 'sinrostro') this.piel.color.lerp(new THREE.Color(0xb9ada0), .5); this.mPelo.color.set(PELOS[c.tonoPelo]).multiplyScalar(1.5); const uc = this.piel.userData.u; uc.uCara.value = cara === 2 ? 1 : cara === 3 ? 2 : 0; uc.uBarba.value = cara === 0 || cara === 3 ? (c.tono & 1 ? .9 : .3) : 0; uc.uCeja.value.set(PELOS[c.tonoPelo]);
    const k = c.anomalia === 'negros' ? 'negro' : c.anomalia === 'brillo' ? 'blanco' : IRIS[c.iris]; this.mOjo.map = this.ojoTex[k] ||= ojoTex(k); this.mOjo.color.setScalar(c.anomalia === 'negros' ? .02 : .8); this.mOjo.needsUpdate = true; this.ojos.forEach(o => { o.visible = cara !== 2; o.castShadow = false; o.layers.set(c.anomalia === 'sombra' ? 1 : 0); }); this.dientes.visible = cara === 3;
    this.h.forEach((b, i) => { b.position.copy(this.rest[i]); b.scale.set(1, 1, 1); b.rotation.set(0, 0, 0); });
    if (c.anomalia === 'brazos') for (const i of [5, 6, 8, 9]) this.h[i].scale.y = 1.36; if (c.anomalia === 'cuello') { this.h[4].position.y += .19; this.h[4].position.x += .02; }
    this.alto = c.alto || 1; this.raiz.scale.setScalar(this.alto); this.fase = c.fase || 0; this.raiz.visible = true; this.raiz.rotation.set(0, 0, 0); this.brillo(0);
  }
  brillo(k) { this.mOjo.emissive.setRGB(.8 * k, k, .85 * k); }
  // vel en m/s; mira: giro de la cabeza; modo: anda, gatea, ataca
  anima(dt, vel, modo = 'anda', extra = {}) {
    const h = this.h, c = this.c, an = c.anomalia; this.t += dt; const t = this.t, R = (i, x, y = 0, z = 0) => h[i].rotation.set(x, y, z), cojo = c.cojo ? 1 : 0;
    this.fase += dt * vel * 4.35 / this.alto; const f = this.fase, k = cl(vel / .75), res = Math.sin(t * 1.7) * .012;
    if (modo === 'gatea') {
      const s = Math.sin(f * 1.25), q = Math.cos(f * 1.25); h[0].position.set(0, .50 + .02 * Math.abs(s), 0); R(0, 1.28, s * .1, 0); R(1, .10, 0, s * .06); R(2, -.06, s * .1, 0); R(3, -.55); R(4, -.85, Math.sin(t * 5.1) * .12, Math.sin(t * 3.3) * .25);
      R(5, -1.5 + s * .42, 0, .50); R(6, -.18 - Math.max(0, q) * .5); R(7, -.9); R(8, -1.5 - s * .42, 0, -.50); R(9, -.18 - Math.max(0, -q) * .5); R(10, -.9);
      R(11, -1.95 - s * .32, 0, .42); R(12, 1.95 + .2 * q); R(13, .5); R(14, -1.95 + s * .32, 0, -.42); R(15, 1.95 - .2 * q); R(16, .5); return;
    }
    const L = [], pierna = (m, p, i, g, d) => { const s = Math.sin(g), am = d ? .24 : .40, th = -s * am * k + .02, kn = (Math.max(0, Math.sin(g + 1.95)) ** 1.6 * (d ? .35 : .85) * k + .06); R(m, th, 0, i ? .015 : -.015); R(p, kn); R(p + 1, -(th + kn) * .75 + Math.max(0, -s) * .22 * k); L.push(.43 * Math.cos(th) + .42 * Math.cos(th + kn)); };
    pierna(11, 12, 1, f, 0); pierna(14, 15, 0, f + Math.PI, cojo);
    const flota = an === 'flota' && modo !== 'ataca'; h[0].position.set(.018 * Math.sin(f) * k, .02 + .08 + Math.max(...L) + (flota ? .17 + .02 * Math.sin(t * 1.3) : 0), 0);
    if (flota) { R(11, .04); R(12, .16); R(13, .75); R(14, -.02); R(15, .22); R(16, .8); }
    R(0, .02 + cojo * .05, Math.sin(f) * .07 * k, Math.cos(f) * .02 * k + cojo * .05 * Math.sin(f)); R(1, .03 + res + (c.encorvado || 0) * .16, -Math.sin(f) * .05 * k); R(2, .02 + res + (c.encorvado || 0) * .16, -Math.sin(f) * .06 * k);
    const br = flota ? 0 : k; R(5, Math.sin(f) * .34 * br + .04, 0, -.10); R(6, -.22 - Math.max(0, -Math.sin(f)) * .25 * br); R(7, 0, .1); R(8, -Math.sin(f) * .34 * br + .04, 0, .10); R(9, -.22 - Math.max(0, Math.sin(f)) * .25 * br); R(10, 0, -.1);
    if (c.herido && modo === 'anda') { R(5, -.75, 0, .28); R(6, -1.55, .9, 0); } // se sujeta el costado
    if (extra.saluda) { const w = cl(extra.saluda); R(8, -2.3 * w, 0, -.25 * w + .1); R(9, -.5 - .2 * Math.sin(t * 7) * w, 0, .3 * Math.sin(t * 7) * w); }
    R(3, .02 - (c.encorvado || 0) * .15); R(4, (c.encorvado || 0) * -.08 + Math.sin(t * .9) * .02, (extra.mira || 0) + Math.sin(t * .6) * .04, 0);
    if (an === 'alreves') { h[3].rotation.y = 1.15; h[4].rotation.y = 1.95; } if (an === 'cuello') { R(3, .16, 0, .30 * Math.sin(t * .8)); R(4, .05, 0, -.5); }
    if (an === 'brazos') { R(5, .02, 0, -.13); R(8, .02, 0, .13); R(6, -.08); R(9, -.08); } if (an === 'sonrisa' || an === 'brillo') h[4].rotation.z = .14;
    if (an === 'espasmo' && (extra.tic || 0) > 0) { const j = () => (Math.random() - .5) * extra.tic; h[4].rotation.set(j() * 1.2, j() * 1.6, j() * 1.7); h[2].rotation.z += j() * .6; h[5].rotation.x += j() * 2; h[8].rotation.x += j() * 2; h[1].rotation.y += j() * .7; }
    if (modo === 'ataca') { const j = Math.sin(t * 47) * .05; R(1, .22); R(2, .15); R(3, -.1); R(4, -.12 + j, an === 'alreves' ? 0 : j, .16 + j * 1.5); if (an !== 'alreves') h[3].rotation.y = 0; R(5, -1.75, 0, -.12 + j); R(6, -.55); R(7, .5); R(8, -1.75, 0, .12 - j); R(9, -.55); R(10, .5); }
  }
}

// Mano enguantada con la linterna, lo único que se ve de quien juega
export function crearManoLinterna(q = 1) {
  const g = new THREE.Group(), r = .021, f = (x, y, z) => { let d = elip(x, y, z, .030, -.012, .012, .022, .034, .044); d = smin(d, cap(x, y, z, .038, -.02, .05, .075, -.085, .22, .031, .040), .03);
    for (let i = 0; i < 4; i++) { const c = -.030 + i * .0205, a = r + .0085; let p = [.036, .012]; let e = 9; for (let k = 1; k <= 5; k++) { const t = .45 + k * .62, n = [Math.cos(t) * a, Math.sin(t) * a]; e = smin(e, cap(x, y, z, p[0], p[1], c, n[0], n[1], c - .002, .0098, .0092), .003); p = n; } d = smin(d, e, .005); }
    d = smin(d, cap(x, y, z, .02, -.03, .028, -.012, -.031, -.012, .012, .010), .009); return d + .0007 * rug(x * 160, y * 160, z * 160); };
  const geo = mallar(f, [-.05, -.15, -.06], [.13, .06, .25], .0042 * q, null, () => [[0, 0, 0, 0], [1, 0, 0, 0]]); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
  const guante = carne(0x5a625f, { r: .55, manchas: .4, grano: 300, rel: .0005 }), metal = new THREE.MeshStandardMaterial({ color: 0x6a7074, roughness: .42, metalness: .55 }); g.add(new THREE.Mesh(geo, guante));
  const perf = [[.0, .075], [.019, .075], [.0205, .07], [.0205, -.05], [.022, -.055], [.031, -.085], [.031, -.115], [.0285, -.115], [.0285, -.108], [0, -.106]].map(([a, b]) => new THREE.Vector2(a, b)), tubo = new THREE.Mesh(new THREE.LatheGeometry(perf.reverse(), 28), metal); tubo.rotation.x = Math.PI / 2; g.add(tubo); metal.side = THREE.DoubleSide;
  for (let i = 0; i < 9; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(.0207, .0011, 5, 24), metal); a.position.z = -.045 + i * .004; g.add(a); }
  g.traverse(o => { o.layers.set(1); o.frustumCulled = false; }); return g;
}
export { PIELES, H };
