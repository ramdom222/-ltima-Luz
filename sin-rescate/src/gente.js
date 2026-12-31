// Los demás jugadores: una figura sencilla con nombre que anda, se para y mira donde mira esa persona.
import * as THREE from '../three.module.min.js';
import { Lote, caja, cil, bola, torno } from './obra.js';
import { textura, texto } from './dibujos.js';

export const COLORES = [0xb8862e, 0x2f7f86, 0x8a3f6a, 0x5a7f3a], CSS = ['#e0b050', '#5cc0c8', '#d078a8', '#98c468'];
const PIEL = [0xc99a78, 0x8a5a40, 0xd8b090, 0x6a4230], PELO = [0x2a1a10, 0x14100e, 0x6a4020, 0x1c1410];
export function persona(i, nombre) {
  const g = new THREE.Group(), c = COLORES[i % 4], piel = PIEL[i % 4], pelo = PELO[i % 4]; const cu = new Lote();
  cu.pon(torno([[0, .92], [.15, .92], [.165, 1.02], [.15, 1.15], [.19, 1.34], [.17, 1.44], [.07, 1.5], [0, 1.5]], 'tela', c, 20)).pon(cil(.05, .055, .1, 'liso', piel, 14), 0, 1.52, 0).pon(torno([[0, 0], [.055, .01], [.082, .07], [.098, .15], [.092, .22], [.055, .275], [0, .285]], 'liso', piel, 20), 0, 1.55, .005).pon(caja(.02, .04, .03, 'liso', piel, .006), 0, 1.69, -.1).pon(torno([[.1, .1], [.108, .16], [.1, .24], [.06, .295], [0, .305]], 'mate', pelo, 20), 0, 1.55, .014); for (const s of [-1, 1]) cu.pon(bola(.012, 'liso', 0x14100c, 8), s * .034, 1.71, -.088).pon(bola(.02, 'liso', piel, 8), s * .096, 1.69, .01);
  const cm = cu.malla(); g.add(cm); const miembro = (x, y, l, r, m, t, pie) => { const p = new THREE.Group(); p.position.set(x, y, 0); const k = new Lote(); k.pon(cil(r, r * .8, l, m, t, 12), 0, -l / 2, 0); if (pie) k.pon(caja(.09, .07, .24, 'cuero', 0x2a1a12, .02), 0, -l - .02, -.05); else k.pon(bola(.043, 'liso', piel, 10), 0, -l - .02, 0); p.add(k.malla()); g.add(p); return p; };
  const pi = [-1, 1].map(s => miembro(s * .085, .93, .84, .078, 'tela', 0x3a3a44, 1)), br = [-1, 1].map(s => miembro(s * .215, 1.4, .56, .052, 'tela', c, 0)); br.forEach((b, k) => b.rotation.z = (k ? 1 : -1) * .1);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(512, 96, (x, w, h) => { x.shadowColor = '#000'; x.shadowBlur = 12; texto(x, nombre, w / 2, h / 2, 62, CSS[i % 4]); }), transparent: true, depthWrite: false })); sp.scale.set(.9, .17, 1); sp.position.y = 2.05; g.add(sp);
  g.traverse(o => { o.raycast = () => { }; }); const d = { g, x: 0, y: 0, z: 0, a: 0, foco: 0, f: 0, v: 0, ya: false };
  d.mueve = (dt, T) => { if (!d.ya) { g.position.set(d.x, d.y, d.z); g.rotation.y = d.a; d.ya = true; } const k = Math.min(1, dt * 9), dx = d.x - g.position.x, dz = d.z - g.position.z; g.position.x += dx * k; g.position.y += (d.y - g.position.y) * k; g.position.z += dz * k; let r = (d.a - g.rotation.y) % 6.2832; if (r > Math.PI) r -= 6.2832; if (r < -Math.PI) r += 6.2832; g.rotation.y += r * k; const vel = Math.min(1, Math.hypot(dx, dz) * 5); d.v += (vel - d.v) * k; d.f += dt * 8.5 * (.3 + d.v); const s = Math.sin(d.f) * .55 * d.v; pi[0].rotation.x = s; pi[1].rotation.x = -s; br[0].rotation.x = -s * .8 + (d.foco ? 1.1 : 0); br[1].rotation.x = s * .8 + (d.foco ? 1.25 + Math.sin(T * 5) * .08 : 0); cm.position.y = Math.abs(Math.cos(d.f)) * .02 * d.v; };
  d.quita = () => { g.removeFromParent(); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }; return d;
}
