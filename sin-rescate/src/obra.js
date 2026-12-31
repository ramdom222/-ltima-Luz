// Taller: materiales, piezas y fusión de la geometría fija para dibujar cada sala con pocas llamadas.
import * as THREE from '../three.module.min.js';

// Cada luz tiene su sala: fuera de esa caja se apaga, para que no atraviese paredes en calidad baja.
export const NLUZ = 5;
export const uSala = { value: Array.from({ length: NLUZ * 2 }, () => new THREE.Vector3()) };
export const uMargen = { value: Array(NLUZ).fill(0.5) };
{
  const c = THREE.ShaderChunk;
  const viejo = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  if (!c.lights_fragment_begin.includes(viejo)) throw new Error('Esta versión de three.js no es la esperada');
  c.lights_fragment_begin = c.lights_fragment_begin.replace(
    viejo,
    viejo + ' directLight.color *= enSala( UNROLLED_LOOP_INDEX );',
  );
}
const CAB = `uniform vec3 uSala[${NLUZ * 2}]; uniform float uMargen[${NLUZ}];
float enSala(int i){ vec3 p=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; vec3 d=max(max(uSala[i*2]-p,p-uSala[i*2+1]),0.); return 1.-smoothstep(uMargen[i]*.3,uMargen[i],length(d)); }
`;
export function conSala(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uSala = uSala;
    s.uniforms.uMargen = uMargen;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_physical_pars_fragment>',
      '#include <lights_physical_pars_fragment>\n' + CAB,
    );
  };
  m.customProgramCacheKey = () => 'sala';
  return m;
}
let tex = null;
const mats = {};
export function ponTexturas(t) {
  tex = t;
}
// nombre de textura + variante: 'metal' de latón, de hierro...
const AJ = {
  madera: { envMapIntensity: 0.5 },
  parquet: { envMapIntensity: 0.55 },
  laton: { t: 'metal', color: 0xd09a4a },
  hierro: { t: 'metal', color: 0x4d4a48 },
  cobre: { t: 'metal', color: 0xb86a42 },
  plata: { t: 'metal', color: 0xcfd2d6 },
  negro: { t: 'metal', color: 0x232120 },
  barniz: { t: 'madera', roughness: 0.6 },
  cal: { t: 'yeso' },
  vidrio: { sin: 1, roughness: 0.06, metalness: 0, envMapIntensity: 1.6 },
  liso: { sin: 1, roughness: 0.55 },
  mate: { sin: 1, roughness: 0.95 },
};
export function mat(n) {
  if (mats[n]) return mats[n];
  const { t = n, sin, color = 0xffffff, ...r } = AJ[n] || {};
  const m = new THREE.MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: 1,
    metalness: sin ? 0 : 1,
    envMapIntensity: 0.8,
    ...r,
  });
  if (!sin) {
    const x = tex[t];
    m.map = x.map;
    m.normalMap = x.normalMap;
    m.roughnessMap = m.metalnessMap = m.aoMap = x.orm;
    m.userData.metros = x.metros;
  }
  m.userData.comun = true;
  return (mats[n] = conSala(m));
}
const metros = n => mat(n).userData.metros || [1, 1];
const cc = new THREE.Color();
function tinta(g, tono, fn) {
  const p = g.attributes.position;
  const a = new Float32Array(p.count * 3);
  cc.set(tono);
  for (let i = 0; i < p.count; i++) {
    const k = fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : 1;
    a[i * 3] = cc.r * k;
    a[i * 3 + 1] = cc.g * k;
    a[i * 3 + 2] = cc.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
let sem = 1;
const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
// Caja con las coordenadas de textura en metros y la veta a lo largo de la cara. `b` = bisel.
export function caja(w, h, d, n = 'madera', tono = 0xffffff, b = 0) {
  let g;
  if (b) {
    const s = new THREE.Shape();
    const x = w / 2 - b;
    const y = h / 2 - b;
    s.moveTo(-x, -y);
    s.lineTo(x, -y);
    s.lineTo(x, y);
    s.lineTo(-x, y);
    g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.001, d - 2 * b),
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: b > 0.03 ? 3 : 1,
      curveSegments: 1,
    });
    g.translate(0, 0, -(d - 2 * b) / 2);
    g.deleteAttribute('uv');
  } else {
    g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  }
  const p = g.attributes.position;
  const q = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const [mu, mv] = metros(n);
  const dim = [w, h, d];
  const ou = az();
  const ov = az();
  for (let i = 0; i < p.count; i++) {
    const N = [Math.abs(q.getX(i)), Math.abs(q.getY(i)), Math.abs(q.getZ(i))];
    const e = N[0] > N[1] && N[0] > N[2] ? 0 : N[1] > N[2] ? 1 : 2;
    let [a, c] = [
      [2, 1],
      [0, 2],
      [0, 1],
    ][e];
    if (dim[a] > dim[c]) [a, c] = [c, a];
    const P = [p.getX(i), p.getY(i), p.getZ(i)];
    uv[i * 2] = P[a] / mu + ou;
    uv[i * 2 + 1] = P[c] / mv + ov;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.userData.m = n;
  return tinta(g, tono);
}
function escalaUV(g, n, a, b) {
  if (g.index) g = g.toNonIndexed();
  const u = g.attributes.uv;
  const [mu, mv] = metros(n);
  for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * a) / mu, (u.getY(i) * b) / mv);
  g.userData.m = n;
  return g;
}
export const cil = (r1, r2, h, n = 'laton', tono = 0xffffff, s = 20) =>
  tinta(escalaUV(new THREE.CylinderGeometry(r1, r2, h, s), n, r2 * 6.28, h), tono);
export const bola = (r, n = 'laton', tono = 0xffffff, s = 18) =>
  tinta(escalaUV(new THREE.SphereGeometry(r, s, (s * 0.7) | 0), n, r * 6.28, r * 3.14), tono);
export const aro = (r, t, n = 'laton', tono = 0xffffff, arco = Math.PI * 2) =>
  tinta(escalaUV(new THREE.TorusGeometry(r, t, 10, 36, arco), n, r * 6.28, t * 6.28), tono);
export const torno = (pts, n = 'madera', tono = 0xffffff, s = 24) =>
  tinta(
    escalaUV(
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(...p)),
        s,
      ),
      n,
      0.3,
      0.3,
    ),
    tono,
  );
export function forma(puntos, d, n = 'laton', tono = 0xffffff, b = 0.002) {
  const s = puntos instanceof THREE.Shape ? puntos : new THREE.Shape(puntos.map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 14 });
  return tinta(escalaUV(g, n, 1, 1), tono);
}
// Plano con sombreado de rincón: se oscurece hacia los bordes que se le digan.
export function pano(w, h, n, tono = 0xffffff, { rin = 0.5, ab = 1, ar = 1, iz = 1, de = 1, du = 0, dv = 0 } = {}) {
  const g = new THREE.PlaneGeometry(
    w,
    h,
    Math.max(2, Math.min(24, (w * 3) | 0)),
    Math.max(2, Math.min(18, (h * 3) | 0)),
  ).toNonIndexed();
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const [mu, mv] = metros(n);
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + du) / mu, (p.getY(i) + dv) / mv);
  g.userData.m = n;
  const s = (d, on) => (on ? 1 - 0.55 * Math.exp((-Math.max(0, d) / rin) * 2.2) : 1);
  return tinta(g, tono, (x, y) => s(y + h / 2, ab) * s(h / 2 - y, ar) * s(x + w / 2, iz) * s(w / 2 - x, de));
}
export function une(gs) {
  let n = 0;
  for (const g of gs) n += g.attributes.position.count;
  const o = new THREE.BufferGeometry();
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ]) {
    const a = new Float32Array(n * s);
    let i = 0;
    for (const g of gs) {
      a.set(g.attributes[k].array, i);
      i += g.attributes[k].array.length;
    }
    o.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  return o;
}
const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V1 = new THREE.Vector3();
const V2 = new THREE.Vector3();
export function mueve(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1) {
  if (g.index) {
    const m = g.userData;
    g = g.toNonIndexed();
    g.userData = m;
  }
  return g.applyMatrix4(M4.compose(V1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V2.setScalar(e)));
}
// Junta piezas de muchos materiales y las convierte en una malla por material.
export class Lote {
  constructor() {
    this.m = {};
  }
  pon(g, x, y, z, rx, ry, rz) {
    g = mueve(g, x, y, z, rx, ry, rz);
    (this.m[g.userData.m] ||= []).push(g);
    return this;
  }
  // mete otro lote entero, movido
  lote(l, x, y, z, ry = 0) {
    for (const k in l.m) {
      for (const g of l.m[k]) {
        const c = g.clone();
        c.userData = { m: k };
        this.pon(c, x, y, z, 0, ry, 0);
      }
    }
    return this;
  }
  malla(sombra = true) {
    const g = new THREE.Group();
    for (const k in this.m) {
      const o = new THREE.Mesh(une(this.m[k]), mat(k));
      o.castShadow = o.receiveShadow = sombra;
      g.add(o);
    }
    return g;
  }
}
export function pieza(...gs) {
  const l = new Lote();
  gs.forEach(g => l.pon(g));
  return l.malla();
}
// Superficie con un lienzo pintado: papeles, placas, cuadros.
export function lamina(w, h, t, { rug = 0.8, metal = 0, brillo = 0, alfa = false } = {}) {
  const m = conSala(
    new THREE.MeshStandardMaterial({ map: t, roughness: rug, metalness: metal, transparent: alfa, envMapIntensity: 0.6 }),
  );
  if (alfa) m.depthWrite = false;
  if (brillo) {
    m.emissive.set(0xffffff);
    m.emissiveMap = t;
    m.emissiveIntensity = brillo;
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.receiveShadow = true;
  return o;
}
export function brilla(color, k = 1) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
}
let halo;
export function resplandor(color, t, op = 0.6) {
  halo ||= (() => {
    const e = document.createElement('canvas');
    e.width = e.height = 128;
    const c = e.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, 'rgba(255,255,255,.42)');
    g.addColorStop(0.55, 'rgba(255,255,255,.09)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(e);
  })();
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo,
      color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: op,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(t);
  s.raycast = () => {};
  return s;
}
