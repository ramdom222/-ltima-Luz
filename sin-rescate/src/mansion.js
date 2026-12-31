// La mansión: salas, paredes con huecos, muebles, luces y por dónde se puede andar.
import * as THREE from '../three.module.min.js';
import { Lote, caja, cil, bola, aro, torno, pano, lamina, brilla, resplandor, mueve, conSala } from './obra.js';
import { textura, cuadro, azar, simbolo, texto, papel, rayas } from './dibujos.js';
import { CORTES, CELDA, NOTA_LLAVES, LINEAS, pistas } from './reglas.js';

export const SOT = -3.2;
export const SALAS = {
  celda: { n: 'Celda', x: [-3, 2.2], z: [15, 19], y: SOT, h: 2.6, pared: 'piedra', suelo: 'losa', techo: 'cal', tono: 0xb0aaa0 },
  sotano: { n: 'Sótano', x: [-4, 4], z: [10, 15], y: SOT, h: 2.6, pared: 'piedra', suelo: 'losa', techo: 'cal', tono: 0xc0b8aa },
  escalera: { n: 'Escalera', x: [-1, 1], z: [4, 10], y: SOT, h: 6.1, pared: 'piedra', techo: 'cal', tono: 0xb8b0a4 },
  vestibulo: { n: 'Vestíbulo', x: [-5, 5], z: [-6, 4], y: 0, h: 5, pared: 'damasco', suelo: 'parquet', techo: 'cal', zocalo: 1.15, tonoPared: 0xc83a34 },
  biblioteca: { n: 'Biblioteca', x: [-13, -5], z: [-4, 4], y: 0, h: 3.9, pared: 'damasco', suelo: 'parquet', techo: 'cal', zocalo: 1.05, tonoPared: 0x6f9c72 },
  despacho: { n: 'Despacho', x: [-12, -6], z: [-9.5, -4], y: 0, h: 3.1, pared: 'damasco', suelo: 'parquet', techo: 'cal', zocalo: 1.05, tonoPared: 0x6888ba },
  cocina: { n: 'Cocina', x: [5, 12.5], z: [-3.5, 3.5], y: 0, h: 3.1, pared: 'azulejo', suelo: 'damero', techo: 'cal' },
  bodega: { n: 'Bodega', x: [5.6, 12], z: [-9.5, -3.5], y: 0, h: 2.7, pared: 'piedra', suelo: 'losa', techo: 'cal', tono: 0xc4b49c },
};
// Huecos: [sala A, lado de A, sala B, lado de B, eje, posición de la línea, centro, ancho, alto, condición]
const HUECOS = [
  ['celda', 'n', 'sotano', 's', 'z', 15, -.4, 3.4, 2.2, s => s.hecho.celda, [.3, 1]],
  ['sotano', 'n', 'escalera', 's', 'z', 10, 0, 1.1, 2.15, s => s.hecho.fusibles],
  ['escalera', 'n', 'vestibulo', 's', 'z', 4, 0, 1.4, 2.4],
  ['vestibulo', 'o', 'biblioteca', 'e', 'x', -5, 0, 1.5, 2.5],
  ['vestibulo', 'e', 'cocina', 'o', 'x', 5, 0, 1.2, 2.25],
  ['biblioteca', 'n', 'despacho', 's', 'z', -4, -9, 1.2, 2.1, s => s.hecho.libros],
  ['cocina', 'n', 'bodega', 's', 'z', -3.5, 10.4, 1.1, 2.1, s => s.objetos.bodega === 2],
];
export const R = .28;
export function alturaSuelo(x, z) { return z >= 10 ? SOT : z > 4 ? SOT * (z - 4) / 6 : 0; }
export function salaDe(x, z) { for (const k in SALAS) { const s = SALAS[k]; if (x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1]) return k; } return ''; }
export const muros = []; // muebles que cortan el paso: [x0, x1, z0, z1]
export function libre(x, z, s) {
  let ok = false; for (const k in SALAS) { const q = SALAS[k]; if (x > q.x[0] + R && x < q.x[1] - R && z > q.z[0] + R && z < q.z[1] - R) { ok = true; break; } }
  if (!ok) for (const [, , , , eje, pos, c, w, , cond, paso] of HUECOS) { if (cond && !cond(s)) continue; const [cc, ww] = paso || [c, w], a = eje === 'z' ? x : z, b = eje === 'z' ? z : x; if (Math.abs(a - cc) < ww / 2 - R * .8 && Math.abs(b - pos) < R + .12) { ok = true; break; } }
  return ok && !muros.some(m => (!m[4] || m[4](s)) && x > m[0] - R && x < m[1] + R && z > m[2] - R && z < m[3] + R);
}
const topa = (x0, x1, z0, z1) => muros.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);

function levanta(k) {
  const s = SALAS[k], l = new Lote(), W = s.x[1] - s.x[0], D = s.z[1] - s.z[0], cx = (s.x[0] + s.x[1]) / 2, cz = (s.z[0] + s.z[1]) / 2, tono = s.tono || 0xffffff, tp = s.tonoPared || tono;
  if (s.suelo) l.pon(pano(W, D, s.suelo, tono, { du: cx, dv: -cz }), cx, s.y, cz, -Math.PI / 2);
  l.pon(pano(W, D, s.techo, tono, { rin: .8 }), cx, s.y + s.h, cz, Math.PI / 2);
  const lado = { n: [cx, s.z[0], 0, W], s: [cx, s.z[1], Math.PI, W], o: [s.x[0], cz, Math.PI / 2, D], e: [s.x[1], cz, -Math.PI / 2, D] };
  for (const d in lado) {
    const [px, pz, ry, L] = lado[d], hs = [];
    for (const [a, la, b, lb, eje, , c, w, h] of HUECOS) if (a === k && la === d || b === k && lb === d) { const base = k === 'escalera' && d === 'n' ? -SOT : 0; hs.push({ c: (eje === 'z' ? c - cx : c - cz) * (d === 'n' || d === 'e' ? 1 : -1), w, h, base }); }
    const g = new Lote(), t = (x0, x1, y0, y1, bordes) => { if (x1 - x0 < .01 || y1 - y0 < .01) return; g.pon(pano(x1 - x0, y1 - y0, s.pared, tp, { du: (x0 + x1) / 2, dv: (y0 + y1) / 2, ...bordes }), (x0 + x1) / 2, (y0 + y1) / 2, 0); };
    hs.sort((a, b) => a.c - b.c); let x = -L / 2;
    const zoc = (x0, x1) => { // panelado de madera, rodapié y moldura
      const H = s.zocalo, w = x1 - x0; if (w < .02) return; const m = (x0 + x1) / 2; if (!H) { if (k === 'cocina') g.pon(caja(w, .1, .03, 'madera', 0x6a5a48), m, .05, .015); return; }
      g.pon(caja(w, H, .03, 'madera', 0xb09a8c), m, H / 2, .015).pon(caja(w, .16, .055, 'madera', 0x8a7468), m, .08, .027).pon(caja(w, .06, .08, 'madera', 0xa08878, .012), m, H, .04).pon(caja(w, .03, .05, 'madera', 0x907868), m, H - .06, .025);
      const n = Math.max(1, Math.round(w / .72)), p = w / n; if (p > .3) for (let i = 0; i < n; i++) { const c = x0 + p * (i + .5), a = p - .2, b = H - .4; for (const [ww, hh, xx, yy] of [[a, .025, 0, b / 2], [a, .025, 0, -b / 2], [.025, b, a / 2, 0], [.025, b, -a / 2, 0]]) g.pon(caja(ww, hh, .022, 'madera', 0xc4aa98), c + xx, .2 + (H - .28) / 2 + yy, .038); }
    };
    for (const q of hs) {
      const a = q.c - q.w / 2, b = q.c + q.w / 2; t(x, a, 0, s.h, { de: 0, iz: x === -L / 2 }); zoc(x, a); t(a, b, q.base + q.h, s.h, { iz: 0, de: 0, ab: 0 }); if (q.base) t(a, b, 0, q.base, { iz: 0, de: 0 });
      const fino = s.pared === 'damasco' || s.pared === 'azulejo', mt = fino ? 'madera' : 'piedra', col = fino ? 0xa89080 : 0x9a9488, an = fino ? .13 : .16;
      for (const sx of [-1, 1]) g.pon(caja(an, q.h + an, .09, mt, col, fino ? .012 : 0), q.c + sx * (q.w / 2 + an / 2 - .01), q.base + (q.h + an) / 2, .035).pon(caja(.03, q.h, .1, mt, 0x8a7a70), q.c + sx * (q.w / 2 + .012), q.base + q.h / 2, -.05);
      g.pon(caja(q.w + an * 2 + .06, an, .12, mt, col, fino ? .015 : 0), q.c, q.base + q.h + an / 2, .04).pon(caja(q.w, .03, .1, mt, 0x807068), q.c, q.base + q.h + .012, -.05); if (q.base === 0 && k !== 'escalera') g.pon(caja(q.w, .02, .12, mt, 0x6a5a50), q.c, .002, -.05); x = b;
    }
    t(x, L / 2, 0, s.h, { iz: !hs.length }); zoc(x, L / 2);
    if (s.pared === 'damasco') g.pon(caja(L, .1, .1, 'cal', 0xd8c8a8, .02), 0, s.h - .05, .05).pon(caja(L, .05, .16, 'cal', 0xc8b898, .015), 0, s.h - .13, .04);
    l.lote(g, px, s.y, pz, ry);
  }
  return l;
}
const luz = (sala, x, y, z, color, fuerza, o = {}) => ({ sala, p: new THREE.Vector3(x, y, z), color: new THREE.Color(color), fuerza, tiembla: 0, si: () => true, ...o });

function butaca(t = 0x8a1f1c) { const l = new Lote(); l.pon(caja(.72, .2, .66, 'cuero', t, .06), 0, .4, .02).pon(caja(.76, .16, .7, 'madera', 0x8a6a58), 0, .26, 0).pon(caja(.74, .86, .16, 'cuero', t, .06), 0, .88, -.32, -.14); for (const s of [-1, 1]) { l.pon(caja(.14, .34, .66, 'cuero', t, .055), s * .4, .52, 0).pon(caja(.08, .42, .24, 'cuero', t, .035), s * .38, 1.02, -.24, -.14); for (const z of [-.28, .28]) l.pon(cil(.03, .018, .2, 'madera', 0x7a5a48, 10), s * .32, .1, z); } for (let i = 0; i < 9; i++) l.pon(bola(.012, 'laton', 0xffffff, 6), (i % 3 - 1) * .19, .72 + (i / 3 | 0) * .2, -.21 - (i / 3 | 0) * .028); return l; }
function mesa(w, d, h, t = 0xb08c78) { const l = new Lote(); l.pon(caja(w, .05, d, 'madera', t, .012), 0, h - .025, 0).pon(caja(w - .12, .1, d - .12, 'madera', 0x907060), 0, h - .1, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) l.pon(torno([[.02, 0], [.035, .04], [.025, h * .3], [.045, h * .5], [.03, h * .62], [.045, h - .12]], 'madera', 0x8a6a5a, 10), x * (w / 2 - .09), 0, z * (d / 2 - .09)); return l; }
const LOMOS = [0x6a1f1c, 0x24402e, 0x1f3050, 0x5a4020, 0x3a2030, 0x7a5a2c, 0x2c2a28, 0x4a1a14];
export function libros(l, w, y, z, s, prof = .2, x0 = 0, alto = .28) { const r = azar(s); let x = -w / 2; while (x < w / 2 - .05) { const g = .024 + r() * .034, h = alto * (.7 + r() * .3); if (r() > .955) { x += .07; continue; } const t = LOMOS[r() * 8 | 0]; l.pon(caja(g - .003, h, prof * (.8 + r() * .2), 'cuero', t), x0 + x + g / 2, y + h / 2, z, 0, 0, r() > .95 ? .08 : 0); if (r() > .45) for (const k of [.16, .8]) l.pon(caja(g - .002, .008, .004, 'laton', 0xffffff), x0 + x + g / 2, y + h * k, z + prof / 2 + .001); x += g; } }
export function estanteria(w, h, s, { hueco = null } = {}) { const l = new Lote(), t = 0x9a7c6a; for (const x of [-1, 1]) l.pon(caja(.06, h, .32, 'madera', t), x * (w / 2 - .03), h / 2, .16); l.pon(caja(w, h, .02, 'madera', 0x5a4238), 0, h / 2, .01).pon(caja(w + .1, .1, .38, 'madera', t, .02), 0, h + .04, .18).pon(caja(w, .12, .32, 'madera', t), 0, .06, .16); const n = Math.round((h - .12) / .38), p = (h - .12) / n; for (let i = 0; i < n; i++) { const y = .12 + i * p; l.pon(caja(w - .1, .025, .3, 'madera', 0xa08270), 0, y + .012, .16); if (i !== hueco) libros(l, w - .14, y + .026, .16, s * 13 + i * 7 + 1, .2, 0, p - .06); } return l; }
function marco(w, h, s, prof = .04) { const l = new Lote(), b = .07; for (const [ww, hh, x, y] of [[w + b * 2, b, 0, h / 2 + b / 2], [w + b * 2, b, 0, -h / 2 - b / 2], [b, h, w / 2 + b / 2, 0], [b, h, -w / 2 - b / 2, 0]]) l.pon(caja(ww, hh, prof, 'laton', 0xc8a878, .015), x, y, prof / 2); const g = l.malla(); const c = lamina(w, h, typeof s === 'number' ? textura(256, 256 * h / w | 0, (c, W, H) => cuadro(c, W, H, s)) : s, { rug: .5 }); c.position.z = .012; g.add(c); return g; }
function vela(l, x, y, z) { l.pon(cil(.018, .02, .1, 'liso', 0xe8dcc0, 10), x, y + .05, z); }
function tonel(r = .38, h = .95) { const l = new Lote(); l.pon(torno([[0, 0], [r * .82, 0], [r * .94, h * .2], [r, h * .5], [r * .94, h * .8], [r * .82, h], [0, h]], 'madera', 0xb08a70, 22)); for (const y of [.08, .27, .73, .92]) l.pon(aro(r * (.86 + .14 * Math.sin(y * Math.PI)), .014, 'hierro'), 0, h * y, 0, Math.PI / 2); return l; }

export function construye(esc) {
  const luces = [], anim = [], cosas = {}, papeles = {}, sinS = new Lote(); // pantallas de lámpara: no hacen sombra, porque la luz está dentro
  const lotes = {}; for (const k in SALAS) lotes[k] = levanta(k);
  const { celda: C, sotano: S, escalera: X, vestibulo: V, biblioteca: B, despacho: D, cocina: K, bodega: G } = lotes; const mete = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; esc.add(o); return o; };
  const llama = (x, y, z, t = .16) => { const s = resplandor(0xffa040, t, .95), h = resplandor(0xff7a20, t * 4, .28); s.position.set(x, y, z); h.position.copy(s.position); s.scale.set(t * .55, t, 1); esc.add(s, h); anim.push(T => { const k = 1 + Math.sin(T * 11 + x * 7) * .07 + Math.sin(T * 23 + z * 5) * .05; s.scale.set(t * .55 * (2 - k), t * k, 1); }); };

  // ---- celda ----
  C.pon(caja(1.9, .08, .8, 'madera', 0x8a7868), -2, SOT + .42, 18.5).pon(caja(1.84, .12, .74, 'tela', 0x8a8270, .04), -2, SOT + .52, 18.5).pon(caja(.4, .1, .5, 'tela', 0xa8a08a, .04), -2.6, SOT + .62, 18.5).pon(caja(1, .05, .78, 'tela', 0x4a4238, .02), -1.6, SOT + .6, 18.5); for (const x of [-2.85, -1.15]) for (const z of [18.2, 18.82]) C.pon(caja(.07, .4, .07, 'madera', 0x7a6858), x, SOT + .2, z); topa(-2.95, -1.05, 18.1, 19);
  C.pon(cil(.15, .12, .28, 'hierro', 0xffffff, 16), 1.75, SOT + .14, 18.55).lote(mesa(.7, .45, .62, 0x9a8878), 1.8, SOT, 16.5, Math.PI / 2); topa(1.55, 2.2, 16.1, 16.9); vela(C, 1.85, SOT + .62, 16.4); llama(1.85, SOT + .76, 16.4, .12); C.pon(cil(.05, .055, .015, 'laton', 0xffffff, 14), 1.85, SOT + .628, 16.4);
  luces.push(luz('celda', 1.6, SOT + 1.15, 16.45, 0xffa25a, 9, { tiembla: .12 }));
  for (const [n, x, y, z, rx, ry, w] of [['ojo', 2.19, SOT + 1.5, 17.7, 0, -Math.PI / 2, .7], ['sol', -.2, SOT + 1.35, 18.99, 0, Math.PI, .72], ['llave', -2.99, SOT + 1.4, 16.5, 0, Math.PI / 2, .66], ['luna', .55, SOT + .006, 16.9, -Math.PI / 2, 0, .74]]) { const o = lamina(w, w * 1.15, textura(384, 440, (c, W, H) => rayas(c, W, H, CELDA.rayas[n], n)), { alfa: true, rug: 1 }); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.renderOrder = 1; esc.add(o); }
  // cadena con la argolla abierta: explica que ya te has soltado
  for (let i = 0; i < 9; i++) C.pon(aro(.03, .008, 'hierro'), -.95 + Math.sin(i * 1.3) * .03 + i * .02, SOT + 1 - i * .11 < SOT + .02 ? SOT + .02 : SOT + 1 - i * .11, 18.94 - i * .012, i % 2 ? Math.PI / 2 : 0, i, 0);
  // reja fija a los lados de la puerta (la puerta es parte del puzle)
  for (let i = 0; i < 15; i++) { const x = -2.1 + i * .243; if (x > -.2 && x < .8) continue; S.pon(cil(.017, .017, 2.2, 'hierro', 0xffffff, 8), x, SOT + 1.1, 15); } for (const y of [.12, 1.1, 2.12]) S.pon(caja(1.92, .05, .035, 'hierro'), -1.16, SOT + y, 15).pon(caja(.5, .05, .035, 'hierro'), 1.05, SOT + y, 15); for (const x of [-.2, .8]) S.pon(caja(.05, 2.2, .06, 'hierro'), x, SOT + 1.1, 15);

  // ---- sótano ----
  const caldera = new Lote(); caldera.pon(cil(.55, .55, 1.3, 'hierro', 0xffffff, 26), 0, .95, 0).pon(bola(.55, 'hierro', 0xffffff, 26), 0, 1.6, 0).pon(cil(.6, .6, .12, 'hierro', 0xc0b0a0, 26), 0, .3, 0).pon(cil(.12, .12, 1, 'hierro', 0xffffff, 14), 0, 2.3, 0).pon(caja(.42, .34, .1, 'negro', 0xffffff, .02), 0, .85, .53); for (const y of [.5, 1.2]) caldera.pon(aro(.56, .02, 'cobre'), 0, y, 0, Math.PI / 2); for (const x of [-.4, .4]) caldera.pon(cil(.05, .06, .3, 'hierro', 0xffffff, 10), x, .15, 0);
  S.lote(caldera, 3.1, SOT, 11.1, -Math.PI / 4); topa(2.4, 4, 10, 11.8); { const r = new THREE.Mesh(new THREE.PlaneGeometry(.3, .05), brilla(0xff6a1a, 1.6)); r.position.set(3.1 - .59 * .707, SOT + .82, 11.1 + .59 * .707); r.rotation.y = -Math.PI / 4; esc.add(r); }
  for (const [x, z, l] of [[2.6, 12.6, 5.2]]) for (const y of [2.42, 2.28]) S.pon(cil(.045, .045, 7.8, 'cobre', 0xa09080, 12), 0, SOT + y, z + (y - 2.3) * 3, 0, 0, Math.PI / 2);
  S.lote(mesa(1.5, .6, .85, 0x9a8470), -3.3, SOT, 12.6, Math.PI / 2); topa(-4, -3, 11.85, 13.35); S.pon(caja(.5, .6, .5, 'madera', 0x9a8470), -3.6, SOT + .3, 14.5).pon(caja(.42, .4, .42, 'madera', 0x8a7460), -3.62, SOT + .8, 14.52, 0, .3); topa(-4, -3.3, 14.2, 15);
  sinS.pon(cil(.09, .02, .1, 'hierro', 0xffffff, 14), 0, SOT + 2.46, 12.4); { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), brilla(0xffd9a0, 1.5)); b.position.set(0, SOT + 2.38, 12.4); const h = resplandor(0xffc070, .9, .5); h.position.copy(b.position); esc.add(b, h); }
  luces.push(luz('sotano', 0, SOT + 2.2, 12.4, 0xffcf95, 17)); luces.push(luz('sotano', 2.5, SOT + .85, 11.8, 0xff7430, 3.5, { tiembla: .2 }));
  papeles.consumo = lamina(.62, .8, textura(496, 640, (c, w, h) => { papel(c, w, h, 21, '#d6caa6'); texto(c, 'Consumo de cada línea', w / 2, 62, 42, '#3a2716'); LINEAS.forEach((l, i) => { picto(c, l.nombre, w * .3, 190 + i * 150, 50, '#3a2716'); texto(c, l.pide + ' A', w * .68, 194 + i * 150, 84, '#7a1c12'); }); texto(c, 'Dos fusibles por línea', w / 2, h - 42, 32, '#3a2716', { peso: 400 }); }), { rug: .9 }); mete(papeles.consumo, 3.985, SOT + 1.5, 12.75, -Math.PI / 2);
  const cajaH = new Lote(); cajaH.pon(caja(.46, .16, .22, 'hierro', 0xc04030, .01), 0, .08, 0).pon(caja(.46, .02, .2, 'hierro', 0xc04030), 0, .25, -.15, -1.1).pon(cil(.012, .012, .3, 'hierro', 0xffffff, 8), 0, .34, -.18, 0, 0, Math.PI / 2); S.lote(cajaH, -3.35, SOT + .85, 12.7, Math.PI / 2);
  // cables de los tres colores: del cuadro hacia arriba
  for (const [i, c] of [0xa03020, 0x3a6a40, 0x30508a].entries()) S.pon(cil(.013, .013, .85, 'liso', c, 8), -2.46 + i * .26, SOT + 2.2, 10.05);

  // ---- escalera ----
  for (let i = 0; i < 18; i++) { const z = 10 - (i + .5) / 3, y = SOT + (i + 1) * 3.2 / 18; X.pon(caja(2, y - SOT, .3334, 'losa', 0xc0b8a8), 0, SOT + (y - SOT) / 2, z); } for (const x of [-.94]) X.pon(cil(.025, .025, 6.8, 'laton', 0xc0a080, 10), x, SOT / 2 + .95, 7, -Math.PI / 2 + .49, 0, 0);
  X.pon(caja(.12, .22, .06, 'laton'), .97, .1, 6.4, 0, -Math.PI / 2); vela(X, .86, .12, 6.4); llama(.86, .28, 6.4, .13); X.pon(caja(.2, .015, .06, 'laton'), .9, .11, 6.4); luces.push(luz('escalera', .7, .5, 6.4, 0xffa860, 9, { tiembla: .1, si: s => s.hecho.fusibles }));

  // ---- vestíbulo ----
  const alf = (w, d, s, redonda) => { const t = textura(1024, redonda ? 1024 : 1024 * d / w | 0, (c, W, H) => alfombra(c, W, H, s, redonda)); const o = lamina(w, d, t, { rug: 1, alfa: redonda }); if (redonda) { o.geometry = new THREE.CircleGeometry(w / 2, 48); o.material.transparent = false; o.material.depthWrite = true; } o.rotation.x = -Math.PI / 2; o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2; return o; };
  { const a = alf(6.6, 2.4, 3); a.rotation.set(-Math.PI / 2, 0, Math.PI / 2); a.position.set(0, .012, -1.4); esc.add(a); }
  for (const [x, z, ry, w, h, s] of [[-4.96, -3.6, Math.PI / 2, .9, 1.2, 1], [-4.96, 2.5, Math.PI / 2, .8, 1, 3], [4.96, -3.4, -Math.PI / 2, 1.3, .9, 2], [4.96, 2.4, -Math.PI / 2, .8, 1.05, 5], [-3, 3.96, Math.PI, 1.1, .8, 4]]) mete(marco(w, h, s), x, 2.3, z, ry);
  V.lote(mesa(1.3, .42, .82), 4.7, 0, -3.4, Math.PI / 2); topa(4.4, 5, -4.1, -2.7); V.pon(torno([[.0, 0], [.07, 0], [.03, .04], [.1, .16], [.12, .24], [.05, .34], [.07, .38]], 'cobre', 0xffffff), 4.7, .82, -3.4); const r2 = azar(8); for (let i = 0; i < 9; i++) V.pon(cil(.003, .004, .4, 'mate', 0x4a3a28, 5), 4.7 + (r2() - .5) * .1, 1.35, -3.4 + (r2() - .5) * .1, (r2() - .5) * .8, 0, (r2() - .5) * .8);
  // reloj de pie: marca el tiempo que queda
  const reloj = new Lote(); reloj.pon(caja(.56, .5, .34, 'madera', 0xa08070, .02), 0, .25, 0).pon(caja(.42, 1.1, .26, 'madera', 0xa08070), 0, 1.05, 0).pon(caja(.56, .56, .34, 'madera', 0xa08070, .02), 0, 1.86, 0).pon(caja(.64, .08, .4, 'madera', 0x8a6a5a, .02), 0, 2.18, 0).pon(caja(.26, .8, .02, 'negro'), 0, 1.05, .125).pon(aro(.2, .014, 'laton'), 0, 1.86, .175); V.lote(reloj, -3.6, 0, -5.75); topa(-3.95, -3.25, -6, -5.5);
  { const e = lamina(.4, .4, textura(256, 256, (c, w) => { c.fillStyle = '#e8dcc0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillStyle = '#2a1a0c'; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-3, -12, 6, i % 3 ? 14 : 26); c.restore(); } c.fillStyle = 'rgba(140,20,14,.75)'; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 74, -Math.PI / 2 - .5, -Math.PI / 2); c.fill(); }), { alfa: true }); mete(e, -3.6, 1.86, -5.575); const ag = (w, l) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), brilla(0x140c06)); m.position.y = l * .42; g.add(m); g.position.set(-3.6, 1.86, -5.572); esc.add(g); return g; }; cosas.aguja = ag(.016, .19); const pen = new THREE.Group(); const pm = new Lote().pon(cil(.004, .004, .6, 'laton', 0xffffff, 6), 0, -.3, 0).pon(cil(.075, .075, .015, 'laton'), 0, -.62, 0, Math.PI / 2).malla(); pen.add(pm); pen.position.set(-3.6, 1.42, -5.6); esc.add(pen); anim.push(T => { pen.rotation.z = Math.sin(T * Math.PI) * .13; }); }
  // lámpara de araña
  { const l = new Lote(); l.pon(cil(.012, .012, 1.5, 'laton', 0xffffff, 8), 0, .9, 0).pon(torno([[0, -.2], [.05, -.16], [.03, -.08], [.12, 0], [.05, .1], [.09, .16], [.02, .26]], 'laton'), 0, 0, 0).pon(aro(.62, .016, 'laton'), 0, .02, 0, Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * .62, z = Math.sin(a) * .62; l.pon(cil(.009, .009, .62, 'laton', 0xffffff, 6), x / 2, 0, z / 2, 0, -a, Math.PI / 2).pon(cil(.045, .02, .03, 'laton', 0xffffff, 12), x, .05, z); vela(l, x, .06, z); llama(x, 3.6, z - 1, .13); } sinS.lote(l, 0, 3.4, -1); }
  luces.push(luz('vestibulo', 0, 3.15, -1, 0xffb870, 40, { tiembla: .04, si: s => s.hecho.fusibles }), luz('vestibulo', 0, 2.6, -4.7, 0xffb068, 7, { si: s => s.hecho.fusibles }));
  for (const x of [-1.75, 1.75]) { V.pon(caja(.1, .3, .04, 'laton', 0xffffff, .01), x, 1.95, -5.97).pon(cil(.05, .02, .04, 'laton', 0xffffff, 12), x, 1.98, -5.87); vela(V, x, 2, -5.87); llama(x, 2.16, -5.87, .15); }
  // ventanas con luna
  for (const [x, z, ry, w, h, sala, y] of [[-3.1 - .0, -5.985, 0, .0, 0, 'vestibulo', 0], [-12.985, 0, Math.PI / 2, 1.3, 2, 'biblioteca', 2], [9, 3.485, Math.PI, 1.3, 1.05, 'cocina', 1.75], [3.3, -5.985, 0, 1.1, 2.3, 'vestibulo', 2.3]]) { if (!w) continue; const g = new THREE.Group(); const v = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textura(256, 256 * h / w | 0, noche) })); g.add(v); const l = new Lote(); for (let i = 0; i <= 2; i++) l.pon(caja(.05, h, .06, 'madera', 0x8a6a5a), (i - 1) * w / 2, 0, .03); for (let i = 0; i <= 3; i++) l.pon(caja(w + .05, .045, .06, 'madera', 0x8a6a5a), 0, -h / 2 + i * h / 3, .03); if (sala !== 'cocina') { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) l.pon(cil(.05, .06, h + .5, 'tela', sala === 'biblioteca' ? 0x3a5a44 : 0x7a1a18, 8), s * (w / 2 + .02 + i * .075), -.1, .09 + (i % 2) * .03); l.pon(cil(.022, .022, w + 1.1, 'laton', 0xffffff, 10), 0, h / 2 + .16, .12, 0, 0, Math.PI / 2); } g.add(l.malla()); mete(g, x, y, z, ry); }

  // ---- biblioteca ----
  for (const [x, z, ry, w, s] of [[-12.2, -4, 0, 1.5, 2], [-6.4, -4, 0, 1.6, 4], [-12.2, 4, Math.PI, 1.5, 5], [-6, 4, Math.PI, 1.7, 6]]) { B.lote(estanteria(w, 2.7, s), x, 0, z, ry); topa(x - w / 2, x + w / 2, z, z + (ry ? -.36 : .36)); }
  // chimenea en el lado sur
  { const l = new Lote(); for (const s of [-1, 1]) l.pon(caja(.3, 1.15, .4, 'piedra', 0xd8ccb8, .02), s * .85, .575, .2).pon(caja(.36, .1, .46, 'piedra', 0xe0d4c0, .02), s * .85, 1.1, .21); l.pon(caja(2.3, .12, .56, 'madera', 0x9a7a68, .02), 0, 1.24, .26).pon(caja(1.6, .24, .34, 'piedra', 0xd0c4b0), 0, 1.06, .17).pon(caja(1.4, 1, .02, 'piedra', 0x3a322c), 0, .5, .02).pon(caja(2.2, .05, .8, 'losa', 0x9a9288), 0, .025, .4); for (let i = 0; i < 4; i++) l.pon(cil(.06, .055, .75, 'madera', 0x4a3a30, 10), (i - 1.5) * .06, .14 + (i % 2) * .1, .22 + (i % 2) * .05, 0, i * .25 - .3, Math.PI / 2); B.lote(l, -9, 0, 4, Math.PI); topa(-10.15, -7.85, 3.3, 4); vela(B, -9.9, 1.3, 3.72); vela(B, -9.75, 1.3, 3.76); llama(-9.9, 1.46, 3.72, .12); llama(-9.75, 1.46, 3.76, .12);
    const f = []; for (let i = 0; i < 7; i++) { const s = resplandor([0xff5a10, 0xff8a20, 0xffc050][i % 3], .5, .75); f.push(s); esc.add(s); } anim.push(T => f.forEach((s, i) => { const k = (T * (.9 + i * .07) + i * .37) % 1; s.position.set(-9 + Math.sin(i * 2.4 + T) * .2 * (1 - k * .5), .2 + k * .55, 3.76); s.scale.set(.34 * (1 - k * .6), .5 * (1 - k * .4), 1); s.material.opacity = .85 * Math.sin(k * Math.PI); })); }
  luces.push(luz('biblioteca', -9, .75, 3.1, 0xff8434, 20, { tiembla: .22 }), luz('biblioteca', -7.1, 1.55, .9, 0xffc27a, 15));
  { const a = alf(4.2, 4.2, 5, true); a.position.set(-9, .013, .7); esc.add(a); } B.lote(butaca(), -10.3, 0, 1.5, 2.25); topa(-10.75, -9.85, 1.05, 1.95); B.lote(butaca(), -7.7, 0, 1.7, -2.3); topa(-8.15, -7.25, 1.25, 2.15);
  B.lote(mesa(.95, .6, .62), -9, 0, .75); topa(-9.48, -8.52, .45, 1.05); // mesa baja: aquí hay un tomo
  B.lote(mesa(.5, .5, .75), -7.1, 0, .6); topa(-7.35, -6.85, .35, .85); B.pon(torno([[.09, 0], [.1, .02], [.025, .05], [.02, .3], [.03, .34]], 'laton'), -7.1, .75, .6); { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .17, .2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8904a, side: 2 })); p.position.set(-7.1, 1.18, .6); esc.add(p); const h = resplandor(0xffa850, .9, .35); h.position.copy(p.position); esc.add(h); }
  B.lote(mesa(1.2, .7, .78), -12.35, 0, 0, Math.PI / 2); topa(-12.75, -11.95, -.6, .6); libros(B, .3, .78, 0, 77, .2, -12.4, .02); B.pon(caja(.3, .05, .22, 'cuero', LOMOS[0]), -12.4, .805, -.35, 0, .3).pon(caja(.28, .045, .2, 'cuero', LOMOS[2]), -12.4, .852, -.34, 0, .1);
  cosas.marcoMontes = mete(marco(1.7, 1, textura(1024, 602, montes)), -9, 2.1, 3.96, Math.PI);
  papeles.normas1 = hoja(0); papeles.normas1.position.set(-12.3, .786, .22); papeles.normas1.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + .12); esc.add(papeles.normas1);
  // marcas de arrastre en el suelo y luz bajo la estantería falsa
  { const m = lamina(2.6, .5, textura(512, 100, (c, w, h) => { c.strokeStyle = 'rgba(20,10,4,.55)'; for (const y of [22, 74]) for (let k = 0; k < 5; k++) { c.lineWidth = 2 + k; c.globalAlpha = .4; c.beginPath(); c.moveTo(20, y + k * 2 - 4); c.lineTo(w - 10 - k * 14, y + k * 2 - 4); c.stroke(); } }), { alfa: true, rug: .9 }); m.rotation.x = -Math.PI / 2; m.position.set(-9.6, .008, -3.72); esc.add(m); }

  // ---- despacho ----
  D.lote(mesa(1.9, .85, .78, 0xa07c68), -9, 0, -8.98); topa(-9.95, -8.05, -9.5, -8.5); D.lote(estanteria(1.3, 2.5, 9), -11.3, 0, -9.5); topa(-11.95, -10.65, -9.5, -9.1); D.lote(estanteria(1.2, 2.5, 10), -6.7, 0, -9.5); topa(-7.3, -6.1, -9.5, -9.1);
  D.lote(mesa(1.2, .65, .78, 0xa07c68), -11.55, 0, -6.6, Math.PI / 2); topa(-11.95, -11.2, -7.25, -5.95); D.lote(butaca(0x2c3a2c), -10.7, 0, -6.6, Math.PI / 2 + Math.PI); topa(-11.1, -10.3, -7, -6.2); { const a = alf(2.6, 1.9, 7); a.position.set(-8.7, .012, -6.7); esc.add(a); }
  D.pon(torno([[.08, 0], [.09, .02], [.015, .05], [.012, .34]], 'laton'), -11.65, .78, -7); sinS.pon(cil(.05, .07, .3, 'laton', 0x4a9a60, 14), -11.6, 1.14, -7, Math.PI / 2); { const h = resplandor(0xffd890, .8, .4); h.position.set(-11.55, 1.08, -7); esc.add(h); } luces.push(luz('despacho', -11.2, 1.25, -6.9, 0xffc888, 9), luz('despacho', -8.6, 2.6, -7.4, 0xffc890, 17));
  sinS.pon(cil(.01, .01, .4, 'laton', 0xffffff, 6), -8.6, 2.92, -7.4).pon(cil(.06, .2, .14, 'laton', 0x50806a, 20), -8.6, 2.7, -7.4);
  papeles.normas2 = hoja(1); papeles.normas2.position.set(-11.5, .786, -6.45); papeles.normas2.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - .1); esc.add(papeles.normas2); mete(marco(.9, 1.1, 7), -11.96, 2, -5, Math.PI / 2); mete(marco(1.1, .8, 6), -7, 2, -4.04, Math.PI);

  // ---- cocina ----
  { const l = new Lote(); l.pon(caja(2.3, .8, .6, 'madera', 0x9aa088, .01), 0, .42, .3).pon(caja(2.36, .05, .66, 'losa', 0xd0ccc0, .01), 0, .87, .32); for (let i = 0; i < 4; i++) l.pon(caja(.5, .62, .02, 'madera', 0xb4b8a0, .008), -.86 + i * .575, .44, .605).pon(bola(.017, 'laton', 0xffffff, 10), -.68 + i * .575, .6, .63); K.lote(l, 12.5, 0, 0, -Math.PI / 2); topa(11.8, 12.5, -1.2, 1.2); }
  { const l = new Lote(); l.pon(caja(1.1, .9, .7, 'negro', 0xffffff, .02), 0, .45, .35).pon(caja(1.14, .04, .74, 'hierro', 0xffffff, .008), 0, .92, .36).pon(caja(1.1, .5, .3, 'negro', 0xffffff, .02), 0, 1.55, .15).pon(cil(.09, .09, 1.4, 'negro', 0xffffff, 14), .3, 2.4, .18).pon(caja(.6, .36, .02, 'hierro', 0xffffff, .01), -.12, .52, .71).pon(cil(.012, .012, .5, 'laton', 0xffffff, 8), -.12, .74, .74, 0, 0, Math.PI / 2); for (const [x, z] of [[-.28, .2], [.28, .2], [-.28, .52], [.28, .52]]) l.pon(aro(.11, .008, 'negro'), x, .945, z, Math.PI / 2); l.pon(cil(.15, .14, .2, 'cobre', 0xffffff, 22), .28, 1.05, .24); K.lote(l, 7.6, 0, 3.5, Math.PI); topa(7, 8.2, 2.75, 3.5); }
  K.lote(mesa(1.9, .9, .8, 0xc8b098), 8.5, 0, -.4); topa(7.55, 9.45, -.85, .05); for (const [x, z] of [[8, .5], [9, -1.3]]) { K.pon(cil(.17, .17, .04, 'madera', 0xb09880, 16), x, .5, z); for (let i = 0; i < 3; i++) K.pon(cil(.018, .015, .5, 'madera', 0x9a8068, 8), x + Math.cos(i * 2.1) * .12, .24, z + Math.sin(i * 2.1) * .12); topa(x - .15, x + .15, z - .15, z + .15); }
  for (let i = 0; i < 5; i++) { const x = 7.7 + i * .4, r = .09 + (i % 3) * .03; K.pon(cil(.006, .006, .3, 'hierro', 0xffffff, 6), x, 2.42, -.4).pon(cil(r, r * .9, .1, 'cobre', 0xffffff, 18), x, 2.2, -.4); } K.pon(cil(.014, .014, 2.1, 'hierro', 0xffffff, 8), 8.5, 2.56, -.4, 0, 0, Math.PI / 2); for (const x of [7.5, 9.5]) K.pon(cil(.006, .006, .55, 'hierro', 0xffffff, 6), x, 2.83, -.4);
  sinS.pon(cil(.05, .16, .12, 'cobre', 0xffffff, 20), 9.8, 2.6, .6).pon(cil(.006, .006, .45, 'hierro', 0xffffff, 6), 9.8, 2.88, .6); { const h = resplandor(0xffd090, .7, .5); h.position.set(9.8, 2.5, .6); esc.add(h); } luces.push(luz('cocina', 9.8, 2.35, .6, 0xffce94, 15), luz('cocina', 7.7, 1.4, 2.6, 0xff8a40, 2.5, { tiembla: .2 }));
  K.lote(estanteria(1.2, 2, 12), 5.9, 0, -3.5); topa(5.3, 6.5, -3.5, -3.1);

  // ---- bodega ----
  G.lote(mesa(.9, .6, .8, 0x9a8470), 6.2, 0, -8.7, Math.PI / 2); topa(5.9, 6.5, -9.2, -8.2); G.pon(cil(.035, .035, .22, 'vidrio', 0x1c3a24, 14), 6.25, .91, -8.4).pon(cil(.012, .02, .08, 'vidrio', 0x1c3a24, 10), 6.25, 1.06, -8.4); vela(G, 6.05, .8, -9); llama(6.05, .96, -9, .13); luces.push(luz('bodega', 8.6, 2.25, -6.2, 0xffb870, 20), luz('bodega', 6.4, 1.3, -8.8, 0xff9c50, 4, { tiembla: .15 })); sinS.pon(caja(.12, .2, .12, 'hierro'), 8.6, 2.52, -6.2); { const h = resplandor(0xffb060, .8, .5); h.position.set(8.6, 2.4, -6.2); esc.add(h); }
  for (const z of [-8.2, -4.8]) G.pon(caja(6.4, .2, .22, 'madera', 0x7a6658), 8.8, 2.6, z);
  papeles.ejemplo = lamina(.5, .56, textura(500, 560, ejemplo), { rug: .9 }); papeles.ejemplo.position.set(6.22, .806, -8.78); papeles.ejemplo.rotation.set(-Math.PI / 2, 0, Math.PI / 2); esc.add(papeles.ejemplo);

  esc.add(sinS.malla(false)); for (const k in lotes) { const g = lotes[k].malla(); g.name = k; g.traverse(o => { if (o.isMesh) o.material.shadowSide = THREE.DoubleSide; }); esc.add(g); cosas[k] = g; }
  return { luces, anim, cosas, papeles, tonel };
}
// ---- dibujos propios de la casa ----
export function picto(c, n, x, y, r, color) {
  c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = c.fillStyle = color; c.lineWidth = .13; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (n === 'bombilla') { c.arc(0, -.25, .55, .8, Math.PI - .8, true); c.lineTo(-.22, .5); c.lineTo(.22, .5); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-.2, .7); c.lineTo(.2, .7); c.moveTo(-.12, .88); c.lineTo(.12, .88); c.stroke(); }
  else if (n === 'libro') { c.moveTo(0, -.5); c.quadraticCurveTo(-.45, -.8, -.9, -.55); c.lineTo(-.9, .55); c.quadraticCurveTo(-.45, .3, 0, .6); c.quadraticCurveTo(.45, .3, .9, .55); c.lineTo(.9, -.55); c.quadraticCurveTo(.45, -.8, 0, -.5); c.lineTo(0, .6); c.stroke(); }
  else if (n === 'olla') { c.rect(-.65, -.25, 1.3, .9); c.moveTo(-.85, -.25); c.lineTo(.85, -.25); c.moveTo(-.65, .05); c.lineTo(-.92, .05); c.moveTo(.65, .05); c.lineTo(.92, .05); c.moveTo(-.5, -.45); c.quadraticCurveTo(0, -.85, .5, -.45); c.closePath(); c.stroke(); }
  else if (n === 'llavero') { c.moveTo(-1, -.6); c.lineTo(1, -.6); c.stroke(); for (let i = 0; i < 5; i++) { const q = -.8 + i * .4; c.beginPath(); c.moveTo(q, -.6); c.lineTo(q, -.35); c.stroke(); c.beginPath(); c.arc(q, -.2, .13, 0, 7); c.moveTo(q, -.07); c.lineTo(q, .5); c.lineTo(q + .14, .5); c.stroke(); } }
  else if (n === 'polea') { c.arc(0, -.4, .42, 0, 7); c.stroke(); c.beginPath(); c.arc(0, -.4, .08, 0, 7); c.fill(); c.beginPath(); c.moveTo(-.42, -.4); c.lineTo(-.42, .4); c.moveTo(.42, -.4); c.lineTo(.42, .3); c.stroke(); c.strokeRect(-.72, .4, .6, .45); c.beginPath(); c.moveTo(.42, .3); c.lineTo(.2, .85); c.lineTo(.64, .85); c.closePath(); c.fill(); }
  else if (n === 'racimo') { for (const [a, b] of [[-.4, -.1], [0, -.1], [.4, -.1], [-.2, .24], [.2, .24], [0, .58]]) { c.beginPath(); c.arc(a, b, .19, 0, 7); c.fill(); } c.beginPath(); c.moveTo(0, -.3); c.quadraticCurveTo(.05, -.7, .35, -.85); c.stroke(); }
  else if (n === 'tonel') { c.ellipse(0, 0, .8, .8, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, 0, .6, .6, 0, 0, 7); c.moveTo(-.2, -.56); c.lineTo(-.2, .56); c.moveTo(.2, -.56); c.lineTo(.2, .56); c.stroke(); }
  c.restore();
}
function hoja(n) { const o = lamina(.42, .56, textura(480, 640, (c, w, h) => paginaNormas(c, w, h, n)), { rug: .95 }); return o; }
export function paginaNormas(c, w, h, n) { papel(c, w, h, 31 + n, '#dccfa8'); picto(c, 'llavero', w / 2, h * .17, w * .24, '#3a2716'); texto(c, `Hoja ${n + 1} de 2`, w / 2, h * .32, w * .072, '#7a1c12'); let y = h * .42; for (const t of n ? NOTA_LLAVES.slice(3) : NOTA_LLAVES.slice(0, 3)) y = texto(c, t, w * .1, y, w * .078, '#2c1c0e', { al: 'left', ancho: w * .8, peso: 400 }) + h * .035; }
function ejemplo(c, w, h) { // un botellero de 4 x 4 ya resuelto, para entender los números sin explicarlos con palabras
  papel(c, w, h, 41, '#d8caa2'); picto(c, 'tonel', w * .13, h * .13, 42, '#3a2716'); const g = [[1, 1, 0, 1], [1, 1, 1, 1], [0, 1, 0, 0], [1, 0, 0, 1]], q = w * .17, x0 = w * .27, y0 = h * .3; c.lineWidth = 4;
  g.forEach((f, y) => { texto(c, pistas(f).join(' '), x0 - 16, y0 + q * (y + .5), 40, '#7a1c12', { al: 'right' }); f.forEach((v, x) => { c.strokeStyle = '#3a2716'; c.strokeRect(x0 + x * q, y0 + y * q, q, q); if (v) { c.fillStyle = '#24583a'; c.beginPath(); c.arc(x0 + (x + .5) * q, y0 + (y + .5) * q, q * .34, 0, 7); c.fill(); } }); });
  for (let x = 0; x < 4; x++) { const p = pistas(g.map(f => f[x])); p.forEach((v, i) => texto(c, String(v), x0 + q * (x + .5), y0 - 28 - (p.length - 1 - i) * 42, 40, '#7a1c12')); }
}
const perfil = CORTES; // el mismo trazo que llevan los libros
export function montes(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c2a3c'); g.addColorStop(.6, '#8a5a3c'); g.addColorStop(1, '#2a1a10'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e0b878'; c.beginPath(); c.arc(w * .84, h * .17, h * .06, 0, 7); c.fill();
  const y = v => h * (.92 - v * .8), curva = () => { c.beginPath(); c.moveTo(0, y(perfil[0])); for (let i = 0; i < 7; i++) { const a = i / 7 * w, b = (i + 1) / 7 * w, m = (a + b) / 2; c.bezierCurveTo(m, y(perfil[i]), m, y(perfil[i + 1]), b, y(perfil[i + 1])); } }; curva(); c.lineTo(w, h); c.lineTo(0, h); c.fillStyle = '#1d2c22'; c.fill(); curva(); c.strokeStyle = '#e8bc58'; c.lineWidth = h * .022; c.stroke();
}
function noche(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c1626'); g.addColorStop(1, '#2a4258'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#b8cede'; c.beginPath(); c.arc(w * .68, h * .26, w * .08, 0, 7); c.fill(); const r = azar(4); c.strokeStyle = '#060a10'; const rama = (x, y, a, l, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.lineWidth = n * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (n > 1) for (let i = 0; i < 3; i++) rama(X, Y, a + (r() - .5) * 1.5, l * (.6 + r() * .2), n - 1); }; rama(w * .25, h, -1.45, h * .26, 5); rama(w * .9, h, -1.7, h * .16, 4); }
function alfombra(c, w, h, s, redonda) {
  const r = azar(s * 17); c.fillStyle = '#5c0f12'; c.fillRect(0, 0, w, h); if (redonda) { for (const [q, k] of [[.49, '#2a0a0a'], [.47, '#b08040'], [.46, '#3a0c10'], [.4, '#b08040'], [.39, '#6a1216'], [.2, '#b08040'], [.19, '#3a0c10']]) { c.fillStyle = k; c.beginPath(); c.arc(w / 2, h / 2, w * q, 0, 7); c.fill(); } for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; c.save(); c.translate(w / 2 + Math.cos(a) * w * .43, h / 2 + Math.sin(a) * w * .43); c.rotate(a); c.fillStyle = i % 2 ? '#c09050' : '#8a2a20'; c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, 7); c.fill(); c.restore(); } simbolo(c, 'rosa', w / 2, h / 2 + 14, w * .11, '#c09050', .1); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; simbolo(c, 'sol', w / 2 + Math.cos(a) * w * .295, h / 2 + Math.sin(a) * w * .295, 26, '#93402a'); } }
  else { for (const [m, k] of [[14, '#b08040'], [22, '#2c0a0c'], [74, '#b08040'], [82, '#66131a']]) { c.fillStyle = k; c.fillRect(m, m, w - m * 2, h - m * 2); } for (let x = 48; x < w - 30; x += 46) for (const y of [48, h - 48]) { c.fillStyle = '#a8743c'; c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x, y - 14); c.lineTo(x + 16, y); c.lineTo(x, y + 14); c.fill(); } for (let y = 94; y < h - 60; y += 46) for (const x of [48, w - 48]) { c.fillStyle = '#a8743c'; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x, y - 16); c.lineTo(x + 14, y); c.lineTo(x, y + 16); c.fill(); } for (let x = 160; x < w - 100; x += 120) for (let y = 140; y < h - 90; y += 110) simbolo(c, 'rosa', x, y + 8, 34, '#94482c', .1); }
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,200,150' : '0,0,0'},${r() * .1})`; c.fillRect(r() * w, r() * h, 2, 5); }
}
