// Dibujos en lienzo: símbolos, placas con texto, cuadros y papeles. Ninguna imagen es descargada.
import * as THREE from '../three.module.min.js';

export const LETRA = '"Grenze", Georgia, serif', CIFRA = '"Times New Roman", "Noto Serif", Tinos, serif'; // las cifras, con una letra de números altos
const T = Math.PI * 2;
// Cada símbolo cabe en un círculo de radio 1.
const F = {
  luna(c) { c.arc(0, 0, .85, .9, 5.4); c.arc(.38, -.02, .68, 5.05, 1.25, true); c.closePath(); c.fill(); },
  sol(c) { c.arc(0, 0, .42, 0, T); c.fill(); for (let i = 0; i < 8; i++) { const a = i * T / 8; c.beginPath(); c.moveTo(Math.cos(a - .16) * .54, Math.sin(a - .16) * .54); c.lineTo(Math.cos(a) * .95, Math.sin(a) * .95); c.lineTo(Math.cos(a + .16) * .54, Math.sin(a + .16) * .54); c.fill(); } },
  ojo(c) { c.moveTo(-.95, 0); c.quadraticCurveTo(0, -.95, .95, 0); c.quadraticCurveTo(0, .95, -.95, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, .3, 0, T); c.fill(); },
  llave(c) { c.arc(0, -.55, .32, 0, T); c.stroke(); c.beginPath(); c.moveTo(0, -.23); c.lineTo(0, .92); c.moveTo(0, .84); c.lineTo(.4, .84); c.moveTo(0, .52); c.lineTo(.32, .52); c.stroke(); },
  corona(c) { c.moveTo(-.85, .3); c.lineTo(-.9, -.55); c.lineTo(-.42, -.1); c.lineTo(0, -.8); c.lineTo(.42, -.1); c.lineTo(.9, -.55); c.lineTo(.85, .3); c.closePath(); c.fill(); c.fillRect(-.85, .45, 1.7, .25); },
  cuervo(c) { c.moveTo(-.98, -.3); c.lineTo(-.55, -.5); c.quadraticCurveTo(-.3, -.78, -.02, -.42); c.quadraticCurveTo(.35, -.2, .98, .62); c.lineTo(.42, .4); c.quadraticCurveTo(-.1, .6, -.42, .1); c.quadraticCurveTo(-.55, -.12, -.55, -.24); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.05, .4); c.lineTo(-.12, .92); c.moveTo(.18, .42); c.lineTo(.16, .92); c.stroke(); },
  rosa(c) { for (let i = 0; i < 5; i++) { const a = i * T / 5 - T / 4; c.beginPath(); c.arc(Math.cos(a) * .4, Math.sin(a) * .4 - .2, .34, 0, T); c.stroke(); } c.beginPath(); c.arc(0, -.2, .2, 0, T); c.fill(); c.beginPath(); c.moveTo(0, .5); c.lineTo(0, .98); c.stroke(); },
  torre(c) { c.moveTo(-.5, .92); c.lineTo(-.4, -.3); c.lineTo(-.62, -.3); c.lineTo(-.62, -.88); c.lineTo(-.3, -.88); c.lineTo(-.3, -.64); c.lineTo(-.14, -.64); c.lineTo(-.14, -.88); c.lineTo(.14, -.88); c.lineTo(.14, -.64); c.lineTo(.3, -.64); c.lineTo(.3, -.88); c.lineTo(.62, -.88); c.lineTo(.62, -.3); c.lineTo(.4, -.3); c.lineTo(.5, .92); c.closePath(); c.fill(); },
  copa(c) { c.moveTo(-.62, -.85); c.lineTo(.62, -.85); c.quadraticCurveTo(.6, .12, .1, .2); c.lineTo(.1, .66); c.lineTo(.46, .9); c.lineTo(-.46, .9); c.lineTo(-.1, .66); c.lineTo(-.1, .2); c.quadraticCurveTo(-.6, .12, -.62, -.85); c.fill(); },
  ancla(c) { c.arc(0, -.68, .2, 0, T); c.moveTo(0, -.48); c.lineTo(0, .85); c.moveTo(-.4, -.24); c.lineTo(.4, -.24); c.moveTo(-.8, .2); c.quadraticCurveTo(-.7, .82, 0, .86); c.quadraticCurveTo(.7, .82, .8, .2); c.stroke(); },
  pez(c) { c.moveTo(-.95, 0); c.quadraticCurveTo(-.3, -.8, .4, -.06); c.lineTo(.92, -.5); c.lineTo(.78, 0); c.lineTo(.92, .5); c.lineTo(.4, .06); c.quadraticCurveTo(-.3, .8, -.95, 0); c.fill(); },
  barco(c) { c.moveTo(-.9, .35); c.lineTo(.9, .35); c.lineTo(.55, .85); c.lineTo(-.55, .85); c.closePath(); c.fill(); c.beginPath(); c.moveTo(.04, -.92); c.lineTo(.72, .18); c.lineTo(.04, .18); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.1, -.6); c.lineTo(-.62, .18); c.lineTo(-.1, .18); c.closePath(); c.fill(); },
};
export function simbolo(c, n, x, y, r, color, grosor = .13) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = color; c.lineWidth = grosor; c.lineCap = c.lineJoin = 'round'; c.beginPath(); F[n](c); c.restore(); }

export function lienzo(w, h, pinta) { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d'); pinta(c, w, h); return e; }
let aniso = 4; export const ponAniso = n => { aniso = n; };
export function textura(w, h, pinta) { const t = new THREE.CanvasTexture(lienzo(w, h, pinta)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
export function texto(c, txt, x, y, px, color, { peso = 600, al = 'center', ancho = 0, alto = 1.25, fuente = /^[\d ]+$/.test(txt) ? CIFRA : LETRA } = {}) {
  c.font = `${peso} ${px}px ${fuente}`; c.fillStyle = color; c.textAlign = al; c.textBaseline = 'middle'; if (!ancho) { c.fillText(txt, x, y); return y; }
  let l = ''; for (const p of txt.split(' ')) { const n = l ? l + ' ' + p : p; if (c.measureText(n).width > ancho && l) { c.fillText(l, x, y); y += px * alto; l = p; } else l = n; } c.fillText(l, x, y); return y + px * alto;
}
export function azar(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function papel(c, w, h, s = 5, tono = '#d9c79c') {
  c.fillStyle = tono; c.fillRect(0, 0, w, h); const r = azar(s); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${90 + r() * 40},${60 + r() * 30},20,${r() * .05})`; const q = r() * w * .16; c.beginPath(); c.ellipse(r() * w, r() * h, q, q * (.4 + r()), r() * 3, 0, T); c.fill(); }
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .72); g.addColorStop(0, 'rgba(70,40,10,0)'); g.addColorStop(1, 'rgba(60,32,8,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
// Rayas de quien estuvo antes en la celda: de cinco en cinco, la quinta tacha el grupo.
export function rayas(c, w, h, n, sim) {
  const r = azar(n * 97 + 3), linea = (x1, y1, x2, y2) => { for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(232,222,200,${.45 + k * .2})`; c.lineWidth = 7 - k * 2; c.beginPath(); c.moveTo(x1 + r() * 4, y1 + r() * 6); c.lineTo((x1 + x2) / 2 + r() * 7 - 3, (y1 + y2) / 2); c.lineTo(x2 + r() * 4, y2 - r() * 6); c.stroke(); } };
  c.lineCap = 'round'; simbolo(c, sim, w * .5, h * .27, h * .19, '#e8dec8', .12);
  const grupos = [Math.min(n, 5), Math.max(0, n - 5)].filter(Boolean), paso = 34, an = g => (Math.min(g, 4) - 1) * paso; let tot = grupos.reduce((a, g) => a + an(g), 0) + (grupos.length - 1) * 70, x = w / 2 - tot / 2;
  for (const g of grupos) { for (let i = 0; i < Math.min(g, 4); i++) linea(x + i * paso, h * .58, x + i * paso, h * .88); if (g === 5) linea(x - 18, h * .84, x + 3 * paso + 18, h * .62); x += an(g) + 70; }
}
// Plano de la finca: el camino pasa por los cuatro dibujos de la ruta; los otros cuatro quedan fuera.
const PASOS = [[.2, .4], [.52, .24], [.6, .62], [.86, .36]], FUERA = [[.2, .74], [.8, .13], [.36, .6], [.84, .84]];
const CAMINO = [[.08, .92], [.08, .58], [.2, .4], [.3, .13], [.52, .24], [.42, .42], [.6, .62], [.74, .7], [.72, .46], [.86, .36], [.94, .24], [.94, .06]];
const casaYverja = (c, L, a, b) => { const p = v => v * L; c.fillStyle = '#3a2716'; c.beginPath(); c.moveTo(p(a[0] - .05), p(a[1] + .01)); c.lineTo(p(a[0]), p(a[1] - .05)); c.lineTo(p(a[0] + .05), p(a[1] + .01)); c.closePath(); c.fill(); c.fillRect(p(a[0] - .035), p(a[1] + .01), p(.07), p(.05)); c.lineWidth = L * .008; c.strokeStyle = '#3a2716'; c.beginPath(); for (let i = 0; i < 4; i++) { const x = b[0] - .055 + i * .036; c.moveTo(p(x), p(b[1] - .045)); c.lineTo(p(x), p(b[1] + .015)); } c.moveTo(p(b[0] - .07), p(b[1] - .015)); c.lineTo(p(b[0] + .07), p(b[1] - .015)); c.stroke(); };
const cuadricula = (c, L) => { papel(c, L, L, 11, '#e2d3ab'); c.strokeStyle = 'rgba(70,48,24,.28)'; c.lineWidth = L * .003; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(L * i / 8, 0); c.lineTo(L * i / 8, L); c.moveTo(0, L * i / 8); c.lineTo(L, L * i / 8); c.stroke(); } };
const curva = l => new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
export function planoFinca(c, L, ruta, otros) { cuadricula(c, L); c.strokeStyle = '#a3251a'; c.lineWidth = L * .019; c.beginPath(); curva(CAMINO).getSpacedPoints(120).forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x * L, q.y * L)); c.stroke(); casaYverja(c, L, [.08, .92], [.94, .06]); ruta.forEach((k, i) => { c.fillStyle = '#e2d3ab'; c.beginPath(); c.arc(PASOS[i][0] * L, PASOS[i][1] * L, L * .062, 0, T); c.fill(); simbolo(c, k, PASOS[i][0] * L, PASOS[i][1] * L, L * .05, '#24150a'); }); otros.forEach((k, i) => simbolo(c, k, FUERA[i][0] * L, FUERA[i][1] * L, L * .05, '#24150a')); }
// Plano del jardín: el camino está partido en láminas; `que` es 'base' o el número de lámina.
export const TINTA = ['#a3251a', '#1c5a86', '#3c7030', '#b07a10'];
export function jardin(c, L, p, que) {
  const cv = curva(p.c), N = p.k * 4; if (que === 'base') { cuadricula(c, L); const q = cv.getSpacedPoints(60); for (const [x, y] of p.arb) if (q.every(v => Math.hypot(v.x - x, v.y - y) > .07) && x > .05 && x < .95 && y > .05 && y < .95) { c.fillStyle = '#8a9a62'; c.beginPath(); c.arc(x * L, y * L, L * .032, 0, T); c.fill(); c.fillStyle = '#6a7a48'; c.beginPath(); c.arc(x * L, y * L, L * .016, 0, T); c.fill(); } casaYverja(c, L, [.08, .92], [.93, .07]); return; }
  for (let i = que; i < N; i += p.k) { c.strokeStyle = TINTA[que]; c.lineWidth = L * .024; c.lineCap = 'butt'; c.beginPath(); for (let j = 0; j <= 12; j++) { const q = cv.getPointAt((i + j / 12) / N); c[j ? 'lineTo' : 'moveTo'](q.x * L, q.y * L); } c.stroke(); }
}
export const TINTAS = [0xc23a2a, 0x2f7fb8, 0x5a9a45, 0xd09a28];
export function placa(c, w, h, datos, fondo = true) {
  if (fondo) { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#a87c3c'); g.addColorStop(.5, '#d9b06a'); g.addColorStop(1, '#8a6028'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#4a3010'; c.lineWidth = w * .012; c.strokeRect(w * .03, h * .04, w * .94, h * .92); }
  Object.entries(datos).forEach(([k, v], i) => { const x = w * (i % 2 ? .72 : .28), y = h * (i < 2 ? .3 : .72); simbolo(c, k, x - w * .08, y, h * .14, '#2b1a06'); texto(c, String(v), x + w * .09, y + h * .01, h * .3, '#2b1a06'); });
}
// Retratos y paisajes de adorno.
export function cuadro(c, w, h, s) {
  const r = azar(s * 31 + 7), t = r(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `hsl(${25 + t * 25},30%,${14 + t * 8}%)`); g.addColorStop(1, '#0d0906'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (s % 2) { // retrato
    const cx = w / 2, cy = h * .4, q = w * .15, piel = ['#b98d68', '#8a5b3e', '#c9a283'][s % 3]; c.fillStyle = ['#2b1414', '#14202b', '#1d2416'][s % 3]; c.beginPath(); c.moveTo(w * .08, h); c.quadraticCurveTo(w * .14, h * .66, cx - q * .5, h * .6); c.lineTo(cx + q * .5, h * .6); c.quadraticCurveTo(w * .86, h * .66, w * .92, h); c.fill();
    c.fillStyle = piel; c.fillRect(cx - q * .42, cy + q * .8, q * .84, h * .13); c.beginPath(); c.moveTo(cx - q * .7, h * .62); c.lineTo(cx, h * .74); c.lineTo(cx + q * .7, h * .62); c.fillStyle = '#d8cfbd'; c.fill(); c.fillStyle = piel; c.beginPath(); c.ellipse(cx, cy, q, q * 1.32, 0, 0, T); c.fill();
    c.fillStyle = '#1c120c'; c.beginPath(); c.ellipse(cx, cy - q * .72, q * 1.1, q * .82, 0, Math.PI, T); c.fill(); c.fillStyle = 'rgba(20,8,2,.45)'; c.beginPath(); c.ellipse(cx + q * .55, cy + q * .1, q * .55, q * 1.2, 0, 0, T); c.fill();
    c.fillStyle = '#120a06'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(cx + k * q * .4, cy - q * .05, q * .15, q * .07, 0, 0, T); c.fill(); c.fillRect(cx + k * q * .4 - q * .2, cy - q * .3, q * .4, q * .06); } c.fillRect(cx - q * .25, cy + q * .7, q * .5, q * .06); c.fillStyle = 'rgba(60,30,14,.6)'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + q * .16, cy + q * .4); c.lineTo(cx - q * .04, cy + q * .42); c.fill();
  } else { c.fillStyle = '#c98f4b'; c.beginPath(); c.arc(w * (.3 + t * .4), h * .36, w * .05, 0, T); c.fill(); for (let k = 0; k < 4; k++) { c.fillStyle = `hsl(${40 + k * 18},28%,${19 - k * 4}%)`; c.beginPath(); c.moveTo(0, h); let y = h * (.5 + k * .1); for (let x = 0; x <= w; x += w / 12) { y += (r() - .5) * h * .09; c.lineTo(x, y); } c.lineTo(w, h); c.fill(); } }
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() > .5 ? '255,220,160' : '0,0,0'},${r() * .06})`; c.fillRect(r() * w, r() * h, 1 + r() * w * .05, 1 + r() * 2); }
}
