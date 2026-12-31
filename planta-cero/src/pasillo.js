// El pasillo del hospital y la cabina del ascensor. Medidas en metros; el pasillo se aleja hacia -Z.
import * as THREE from '../three.module.min.js';

export const ANCHO = 2.9;
export const ALTO = 2.7;
export const LARGO = 34;
export const HUECO = { x0: -1.05, x1: 0.55, alto: 2.2 };
export const uniMundo = {
  tRuido: { value: null },
  tReflejo: { value: null },
  uMatRef: { value: new THREE.Matrix4() },
  uSemilla: { value: new THREE.Vector3() },
  uTinte: { value: new THREE.Color(1, 1, 1) },
  uAgua: { value: 0 },
  uT: { value: 0 },
  uRefl: { value: 1 },
};

// Añade a un material el desgaste que depende del sitio del pasillo, y en el suelo el agua
function desgastar(mat, tipo) {
  mat.defines = { ...mat.defines, ['ES_' + tipo]: '' };
  mat.customProgramCacheKey = () => 'desgaste' + tipo;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniMundo);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN; varying vec4 vRef; uniform mat4 uMatRef;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n vec4 wp4=modelMatrix*vec4(transformed,1.); vWP=wp4.xyz; vWN=mat3(modelMatrix)*objectNormal; vRef=uMatRef*wp4;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
      precision highp sampler3D; varying vec3 vWP,vWN; varying vec4 vRef; uniform sampler3D tRuido; uniform sampler2D tReflejo; uniform vec3 uSemilla,uTinte; uniform float uAgua,uT,uRefl;
      float esq(float d){ return 1.-.62*exp(-max(d,0.)*7.)-.2*exp(-max(d,0.)*28.); }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `#include <roughnessmap_fragment>
      float charco=0., humedo=0.; {
        vec3 n=abs(normalize(vWN)), q=vWP+uSemilla; float cav=texelRoughness.r;
        diffuseColor.rgb*=mix(1.,cav,.85);
        // oclusión marcada en las esquinas entre suelo, techo y paredes
        float o=1.; if(vWP.z<.05){ o*=mix(esq(vWP.y),1.,n.y); o*=mix(esq(${ALTO.toFixed(2)}-vWP.y),1.,n.y); o*=mix(esq(${(ANCHO / 2).toFixed(3)}-abs(vWP.x)),1.,n.x); o*=mix(esq(${LARGO.toFixed(1)}+vWP.z),1.,n.z); }
        diffuseColor.rgb*=o;
        #ifndef ES_SUELO
          float a=texture(tRuido,q*vec3(.13,.09,.13)).r, b=texture(tRuido,q*.55).g, c=texture(tRuido,q*vec3(1.9,.12,1.9)).r;
          float suc=smoothstep(.45,.72,a*.6+b*.4)*.75+smoothstep(.5,.8,c)*smoothstep(.4,.6,a)*.5; suc=clamp(suc,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb*uTinte,diffuseColor.rgb*vec3(.24,.19,.13),suc);
          float moja=smoothstep(.52,.62,texture(tRuido,q*vec3(.21,.05,.21)+.3).r); roughnessFactor=mix(roughnessFactor,.2,moja*.65*n.x); diffuseColor.rgb*=1.-.4*moja*n.x;
        #else
          float a=texture(tRuido,vec3(q.x*.17,.31,q.z*.12)).r, b=texture(tRuido,vec3(q.x*.6,.7,q.z*.6)).g, alt=texelRoughness.a;
          float niv=.5+(a*.72+b*.28-.5)*1.55-(alt-.66)*.30+uAgua+.05*smoothstep(.6,1.4,abs(vWP.x)); if(vWP.z>.0) niv=0.;
          humedo=smoothstep(.44,.56,niv); charco=smoothstep(.565,.585,niv);
          diffuseColor.rgb*=uTinte*mix(1.,.40,humedo)*mix(1.,.45,charco); roughnessFactor=mix(mix(roughnessFactor,.24,humedo*.8),.035,charco);
        #endif
      }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        #ifdef ES_SUELO
          vec3 onda=vec3(0.); for(int i=0;i<3;i++){ vec2 g=vec2(i==0?-.5:i==1?.75:.1, i==0?-4.2:i==1?-9.6:-15.3); vec2 d=vWP.xz-g; float r=length(d), t=fract(uT*.42+float(i)*.37); float w=sin((r-t*1.5)*52.)*exp(-abs(r-t*1.5)*9.)*(1.-t); onda+=vec3(d.x,0.,d.y)/max(r,.02)*w*.10; }
          normal=normalize(mix(normal,normalize(nonPerturbedNormal+(viewMatrix*vec4(onda,0.)).xyz),charco));
        #endif`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        #ifdef ES_SUELO
          { vec3 V=normalize(vViewPosition); float nv=clamp(dot(normal,V),0.,1.), F=.06+.94*pow(1.-nv,4.); vec3 dn=normal-nonPerturbedNormal; vec2 uvr=vRef.xy/vRef.w+dn.xy*.09;
            float lod=mix(4.6,.0,charco)+(1.-humedo)*1.2; vec3 r=min(textureLod(tReflejo,uvr,lod).rgb,vec3(12.)); outgoingLight+=r*F*mix(.30,1.9,max(charco,humedo*.45))*uRefl; }
        #endif
        #include <opaque_fragment>`,
      );
  };
  return mat;
}

export function crearMateriales(tex) {
  const std = (t, o = {}) =>
    new THREE.MeshStandardMaterial({
      map: t.map,
      normalMap: t.normalMap,
      roughnessMap: t.orm,
      metalnessMap: t.orm,
      roughness: 1,
      metalness: 1,
      vertexColors: true,
      ...o,
    });
  const d = (n, t, o) => desgastar(std(t, o), n);
  return {
    pared: d('PARED', tex.pared),
    suelo: d('SUELO', tex.suelo),
    techo: d('TECHO', tex.techo),
    metal: d('METAL', tex.metal),
    acero: d('ACERO', tex.acero),
    hormigon: d('HORM', tex.hormigon),
    tela: d('TELA', tex.tela),
    cromo: new THREE.MeshStandardMaterial({ color: 0x8d8f90, roughness: 0.28, metalness: 1, vertexColors: true }),
    goma: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8, metalness: 0, vertexColors: true }),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x1b2420, roughness: 0.12, metalness: 0.1, vertexColors: true }),
  };
}
const METROS = {
  pared: [4, 2.7],
  suelo: [4, 4],
  techo: [2.4, 2.4],
  metal: [2, 2],
  acero: [1.5, 1.5],
  tela: [0.5, 0.5],
  hormigon: [2, 2],
};

// Junta muchas piezas en una sola malla por material, para que el móvil no sufra
class Lote {
  constructor(mats) {
    this.m = mats;
    this.g = {};
    this.M = new THREE.Matrix4();
  }
  mete(mat, geo, m4, color = 0xffffff, uvMundo = false, desfase = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p0 = g.attributes.position;
    const n0 = g.attributes.normal;
    const met = METROS[mat] || [1, 1];
    const c = new THREE.Color(color);
    const l = (this.g[mat] ||= { p: [], n: [], u: [], c: [] });
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let i = 0; i < p0.count; i++) {
      p.fromBufferAttribute(p0, i);
      n.fromBufferAttribute(n0, i);
      const lp = p.clone();
      const ln = n.clone();
      p.applyMatrix4(m4);
      n.applyMatrix3(nm).normalize();
      const a = uvMundo ? p : lp;
      const b = uvMundo ? n : ln;
      const ax = Math.abs(b.x);
      const ay = Math.abs(b.y);
      const az = Math.abs(b.z);
      let u;
      let v;
      if (ax > ay && ax > az) {
        u = a.z;
        v = a.y;
      } else if (ay > az) {
        u = a.x;
        v = a.z;
      } else {
        u = a.x;
        v = a.y;
      }
      l.p.push(p.x, p.y, p.z);
      l.n.push(n.x, n.y, n.z);
      l.u.push(u / met[0] + desfase, v / met[1] + desfase * 0.7);
      l.c.push(c.r, c.g, c.b);
    }
  }
  caja(mat, x, y, z, w, h, d, color, o = {}) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z);
    if (o.en) m.premultiply(o.en);
    this.mete(mat, new THREE.BoxGeometry(w, h, d), m, color, o.mundo, o.des ?? x * 0.37 + z * 0.23);
  }
  tubo(mat, pts, r, color, en, seg = 6) {
    const v = pts.map(p => new THREE.Vector3(...p));
    const c = v.length === 2 ? new THREE.LineCurve3(...v) : new THREE.CatmullRomCurve3(v);
    this.mete(mat, new THREE.TubeGeometry(c, v.length === 2 ? 1 : v.length * 6, r, seg), en || new THREE.Matrix4(), color);
  }
  malla(padre, sombra = true) {
    for (const k in this.g) {
      const l = this.g[k];
      const g = new THREE.BufferGeometry();
      const f = a => new THREE.Float32BufferAttribute(a, 3);
      g.setAttribute('position', f(l.p));
      g.setAttribute('normal', f(l.n));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2));
      g.setAttribute('color', f(l.c));
      const m = new THREE.Mesh(g, this.m[k]);
      m.castShadow = m.receiveShadow = sombra;
      m.name = k;
      padre.add(m);
    }
    this.g = {};
    return padre;
  }
}
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const en = (x, y, z, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

export function lienzo(w, h, fn, emis) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  fn(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial(
    emis
      ? { color: 0x050505, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emis, roughness: 0.3 }
      : { map: t, roughness: 0.55 },
  );
  m.userData.pinta = f => {
    g.clearRect(0, 0, w, h);
    f(g, w, h);
    t.needsUpdate = true;
  };
  return m;
}
const ensucia = (g, w, h, n = 60) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${40 + Math.random() * 40},${28 + Math.random() * 26},12,${Math.random() * 0.16})`;
    g.beginPath();
    g.ellipse(Math.random() * w, Math.random() * h, Math.random() * w * 0.16, Math.random() * h * 0.22, Math.random() * 3, 0, 7);
    g.fill();
  }
};

const PUERTAS = [
  // lado, z del centro, apertura (0 cerrada), color, rótulo
  [-1, -3.1, 0, 0x7d9488, 'CONSULTA 1'],
  [1, -5.0, 0.62, 0x7d9488, 'CURAS'],
  [-1, -7.6, 0, 0x8d8468, 'RAYOS X'],
  [1, -9.9, 0, 0x7d9488, 'SALA 4'],
  [-1, -12.1, 0.95, 0x7d9488, 'SALA 5'],
  [1, -14.6, 0, 0x8d8468, 'ARCHIVO'],
  [-1, -16.9, 0, 0x7d9488, 'SALA 7'],
  [1, -19.4, 0.4, 0x7d9488, 'SALA 8'],
  [-1, -21.8, 0, 0x8d8468, 'FARMACIA'],
  [1, -24.6, 0, 0x7d9488, 'SALA 10'],
  [-1, -27.2, 0.7, 0x7d9488, 'SALA 11'],
];

function camilla(L, m4, manta) {
  const c = (mat, x, y, z, w, h, d, col, o = {}) => L.caja(mat, x, y, z, w, h, d, col, { ...o, en: m4 });
  const t = (a, r = 0.014, mat = 'cromo', col = 0xffffff) => L.tubo(mat, a, r, col, m4, 8);
  c('metal', 0, 0.62, 0, 0.66, 0.05, 1.9, 0x9aa39c);
  const col = new THREE.BoxGeometry(0.62, 0.11, 1.84, 8, 2, 20);
  const p = col.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    p.setXYZ(
      i,
      x * (1 - (0.05 * Math.abs(y)) / 0.05),
      y + (y > 0 ? -0.03 * Math.exp(-(x * x * 14 + z * z * 2)) - 0.012 * Math.sin(z * 9 + x * 5) : 0),
      z,
    );
  }
  col.computeVertexNormals();
  L.mete('tela', col, m4.clone().multiply(en(0, 0.705, 0)), 0x9fa08c);
  if (manta) {
    const s = new THREE.PlaneGeometry(0.95, 1.15, 26, 30);
    s.rotateX(-Math.PI / 2);
    const q = s.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i);
      const z = q.getZ(i);
      const f = Math.max(0, Math.abs(x) - 0.32);
      q.setXYZ(
        i,
        Math.sign(x) * Math.min(Math.abs(x), 0.33 + f * 0.16),
        0.775 -
          f * 1.9 +
          0.014 * Math.sin(x * 17 + z * 7) +
          0.012 * Math.sin(z * 23 - x * 9) +
          (Math.abs(x) < 0.3 ? 0.05 * Math.exp(-x * x * 20) : 0),
        z + 0.3 + f * 0.12 * Math.sin(x * 3),
      );
    }
    s.computeVertexNormals();
    L.mete('tela', s, m4, 0xb4b8a8);
  }
  L.mete('tela', new THREE.SphereGeometry(1, 14, 10).scale(0.24, 0.055, 0.16), m4.clone().multiply(en(0, 0.79, -0.72)), 0xb8b9a8);
  for (const x of [-0.34, 0.34]) {
    t([
      [x, 0.86, -0.55],
      [x, 0.86, 0.5],
    ]);
    for (const z of [-0.55, -0.2, 0.15, 0.5]) {
      t(
        [
          [x, 0.64, z],
          [x, 0.86, z],
        ],
        0.008,
      );
    }
  }
  for (const z of [-0.93, 0.93]) {
    t(
      [
        [-0.3, 0.62, z],
        [-0.3, 0.98, z],
        [0.3, 0.98, z],
        [0.3, 0.62, z],
      ],
      0.014,
    );
  }
  for (const x of [-0.27, 0.27]) {
    for (const z of [-0.78, 0.78]) {
      t(
        [
          [x, 0.6, z],
          [x, 0.14, z],
        ],
        0.018,
      );
      L.mete(
        'goma',
        new THREE.TorusGeometry(0.055, 0.02, 8, 14).rotateY(Math.PI / 2),
        m4.clone().multiply(en(x, 0.075, z, 0.5 * x + z)),
      );
    }
  }
  t([
    [-0.27, 0.25, -0.78],
    [-0.27, 0.25, 0.78],
  ]);
  t([
    [0.27, 0.25, -0.78],
    [0.27, 0.25, 0.78],
  ]);
  t([
    [-0.27, 0.3, 0],
    [0.27, 0.3, 0],
  ]);
}
function sillaRuedas(L, m4) {
  const t = (a, r = 0.011) => L.tubo('cromo', a, r, 0xffffff, m4, 7);
  const c = (mat, x, y, z, w, h, d, col, rx) => L.caja(mat, x, y, z, w, h, d, col, { en: m4, rx });
  for (const x of [-0.27, 0.27]) {
    L.mete(
      'goma',
      new THREE.TorusGeometry(0.29, 0.016, 8, 32).rotateY(Math.PI / 2),
      m4.clone().multiply(en(x * 1.08, 0.305, -0.05)),
    );
    L.mete(
      'cromo',
      new THREE.TorusGeometry(0.25, 0.007, 6, 28).rotateY(Math.PI / 2),
      m4.clone().multiply(en(x * 1.2, 0.305, -0.05)),
    );
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI) / 9;
      t(
        [
          [x * 1.08, 0.305 + Math.sin(a) * 0.28, -0.05 + Math.cos(a) * 0.28],
          [x * 1.08, 0.305 - Math.sin(a) * 0.28, -0.05 - Math.cos(a) * 0.28],
        ],
        0.0025,
      );
    }
    L.mete(
      'goma',
      new THREE.TorusGeometry(0.065, 0.015, 6, 14).rotateY(Math.PI / 2),
      m4.clone().multiply(en(x * 0.9, 0.08, 0.36, 0.5)),
    );
    t([
      [x, 0.48, 0.3],
      [x, 0.48, -0.2],
      [x, 0.95, -0.27],
      [x, 0.97, -0.4],
    ]);
    t([
      [x, 0.48, 0.25],
      [x * 0.9, 0.1, 0.36],
    ]);
    t([
      [x, 0.7, -0.2],
      [x, 0.7, 0.18],
      [x, 0.48, 0.22],
    ]);
    c('goma', x, 0.715, 0, 0.05, 0.03, 0.28);
    c('acero', x * 0.5, 0.1, 0.52, 0.16, 0.012, 0.14, 0xffffff, 0.2);
    t([
      [x * 0.8, 0.45, 0.3],
      [x * 0.6, 0.12, 0.46],
    ]);
  }
  c('tela', 0, 0.47, 0.04, 0.5, 0.025, 0.42, 0x23252a, 0.05);
  c('tela', 0, 0.72, -0.23, 0.5, 0.4, 0.02, 0x23252a, -0.14);
}
function gotero(L, m4) {
  L.tubo(
    'cromo',
    [
      [0, 0.1, 0],
      [0, 1.95, 0],
    ],
    0.011,
    0xffffff,
    m4,
    8,
  );
  L.tubo(
    'cromo',
    [
      [-0.12, 1.9, 0],
      [0, 1.97, 0],
      [0.12, 1.9, 0],
    ],
    0.006,
    0xffffff,
    m4,
  );
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    L.tubo(
      'cromo',
      [
        [0, 0.13, 0],
        [Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24],
      ],
      0.012,
      0xffffff,
      m4,
    );
    L.mete('goma', new THREE.SphereGeometry(0.028, 8, 6), m4.clone().multiply(en(Math.cos(a) * 0.25, 0.03, Math.sin(a) * 0.25)));
  }
  L.mete(
    'vidrio',
    new THREE.SphereGeometry(1, 12, 10).scale(0.055, 0.1, 0.022),
    m4.clone().multiply(en(0.12, 1.77, 0)),
    0xffffff,
  );
  L.tubo(
    'vidrio',
    [
      [0.12, 1.67, 0],
      [0.15, 1.2, 0.05],
      [0.05, 0.8, 0.1],
      [0.2, 0.5, 0.1],
      [0.3, 0.02, 0.2],
    ],
    0.003,
    0xffffff,
    m4,
    5,
  );
}
function sillas(L, m4, n) {
  for (let i = 0; i < n; i++) {
    const x = i * 0.54;
    L.caja('metal', x, 0.44, 0, 0.46, 0.035, 0.42, 0x4b6a72, { en: m4, rx: 0.06 });
    L.caja('metal', x, 0.68, -0.21, 0.46, 0.36, 0.03, 0x4b6a72, { en: m4, rx: -0.16 });
  }
  L.tubo(
    'cromo',
    [
      [-0.25, 0.39, 0],
      [n * 0.54 - 0.29, 0.39, 0],
    ],
    0.02,
    0xffffff,
    m4,
  );
  for (const x of [0, (n - 1) * 0.54]) {
    L.tubo(
      'cromo',
      [
        [x, 0.39, 0],
        [x, 0.02, 0.2],
      ],
      0.015,
      0xffffff,
      m4,
    );
    L.tubo(
      'cromo',
      [
        [x, 0.39, 0],
        [x, 0.02, -0.2],
      ],
      0.015,
      0xffffff,
      m4,
    );
    L.tubo(
      'cromo',
      [
        [x, 0.4, -0.1],
        [x, 0.85, -0.24],
      ],
      0.014,
      0xffffff,
      m4,
    );
  }
}

export function crearPasillo(mats) {
  const raiz = new THREE.Group();
  const R = azar(4242);
  const X = ANCHO / 2;
  const fijo = new Lote(mats);
  const suelos = [];
  // paredes con huecos para las puertas
  const cuad = (mat, x, y0, y1, z0, z1, lado) => {
    const g = new THREE.PlaneGeometry(z0 - z1, y1 - y0);
    g.rotateY((-lado * Math.PI) / 2);
    fijo.mete(mat, g, en(x, (y0 + y1) / 2, (z0 + z1) / 2), 0xffffff, true);
  };
  const AP = 0.98;
  const AH = 2.08;
  const rotulos = [];
  for (const lado of [-1, 1]) {
    let z = 0;
    const mias = PUERTAS.filter(p => p[0] === lado);
    for (const [, pz, ab, col, txt] of mias) {
      const a = pz + AP / 2;
      const b = pz - AP / 2;
      cuad('pared', lado * X, 0, ALTO, z, a, lado);
      cuad('pared', lado * X, AH, ALTO, a, b, lado);
      fijo.caja('metal', lado * (X - 0.012), 0.1, (z + a) / 2, 0.024, 0.13, z - a - 0.12, 0x3b463f);
      fijo.caja('metal', lado * (X - 0.055), 0.93, (z + a) / 2, 0.03, 0.15, z - a - 0.22, 0x6e5238);
      fijo.caja('goma', lado * (X - 0.02), 0.93, (z + a) / 2, 0.05, 0.05, z - a - 0.26);
      z = b;
      // marco
      for (const q of [a + 0.035, b - 0.035])
        fijo.caja('metal', lado * (X + 0.04), AH / 2 + 0.035, q, 0.17, AH + 0.07, 0.07, 0x59645c);
      fijo.caja('metal', lado * (X + 0.04), AH + 0.035, pz, 0.17, 0.07, AP, 0x59645c);
      // hueco oscuro de la habitación, cerrado por detrás
      for (const q of [a, b]) fijo.caja('hormigon', lado * (X + 0.75), AH / 2, q + (q === a ? 0.03 : -0.03), 1.4, AH, 0.05);
      fijo.caja('pared', lado * (X + 1.45), AH / 2, pz, 0.05, AH, AP + 0.1, 0x777777, { mundo: true });
      fijo.caja('hormigon', lado * (X + 0.75), AH + 0.02, pz, 1.4, 0.04, AP);
      // hoja de la puerta
      const m = en(lado * (X + 0.09), 0, b, 0).multiply(new THREE.Matrix4().makeRotationY(lado * ab * 1.25));
      const h = (mat, x, y, zz, w, hh, d, c) => fijo.caja(mat, x, y, zz, w, hh, d, c, { en: m, des: pz * 0.31 });
      h('metal', 0, AH / 2, AP / 2, 0.045, AH - 0.01, AP - 0.015, col);
      h('acero', -lado * 0.024, 0.17, AP / 2, 0.004, 0.3, AP - 0.08, 0xffffff);
      h('vidrio', -lado * 0.021, 1.55, AP / 2 + 0.1, 0.012, 0.5, 0.22, 0xffffff);
      for (const s of [-0.125, 0.125]) h('metal', -lado * 0.026, 1.55, AP / 2 + 0.1 + s, 0.014, 0.54, 0.03, 0x59645c);
      for (const s of [-0.265, 0.265]) h('metal', -lado * 0.026, 1.55 + s, AP / 2 + 0.1, 0.014, 0.03, 0.28, 0x59645c);
      fijo.tubo(
        'cromo',
        [
          [-lado * 0.02, 1.03, AP - 0.09],
          [-lado * 0.07, 1.03, AP - 0.09],
          [-lado * 0.072, 1.03, AP - 0.2],
        ],
        0.011,
        0xffffff,
        m,
        8,
      );
      h('cromo', -lado * 0.025, 1.02, AP - 0.09, 0.008, 0.2, 0.045);
      rotulos.push([lado, pz - AP / 2 - 0.3, txt]);
    }
    cuad('pared', lado * X, 0, ALTO, z, -LARGO, lado);
    fijo.caja('metal', lado * (X - 0.012), 0.1, (z - LARGO) / 2, 0.024, 0.13, LARGO + z, 0x3b463f);
    fijo.caja('metal', lado * (X - 0.055), 0.93, (z - LARGO) / 2, 0.03, 0.15, LARGO + z - 0.3, 0x6e5238);
  }
  // fondo con doble puerta batiente
  {
    const g = new THREE.PlaneGeometry(ANCHO, ALTO);
    fijo.mete('pared', g, en(0, ALTO / 2, -LARGO), 0xffffff, true);
    for (const s of [-1, 1]) {
      fijo.caja('metal', s * 0.52, 1.05, -LARGO + 0.05, 1, 2.1, 0.06, 0x77897f);
      fijo.mete(
        'vidrio',
        new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24).rotateX(Math.PI / 2),
        en(s * 0.5, 1.55, -LARGO + 0.085),
      );
      fijo.mete('cromo', new THREE.TorusGeometry(0.175, 0.02, 8, 24), en(s * 0.5, 1.55, -LARGO + 0.09));
      fijo.caja('acero', s * 0.52, 0.2, -LARGO + 0.085, 0.9, 0.36, 0.006);
    }
  }
  // suelo
  {
    const g = new THREE.PlaneGeometry(ANCHO + 0.3, LARGO + 0.1);
    g.rotateX(-Math.PI / 2);
    const L = new Lote(mats);
    L.mete('suelo', g, en(0, 0, -LARGO / 2), 0xffffff, true);
    const gr = new THREE.Group();
    L.malla(gr);
    raiz.add(gr);
    suelos.push(gr);
    const s2 = new Lote(mats);
    for (const [l, pz] of PUERTAS) s2.caja('hormigon', l * (X + 0.8), -0.02, pz, 1.4, 0.04, AP + 0.05, 0x777777);
    const g2 = new THREE.Group();
    s2.malla(g2);
    raiz.add(g2);
    suelos.push(g2);
  }
  // falso techo: placas sueltas, algunas caídas
  const falta = (i, j) => {
    const h = Math.abs(Math.sin(i * 12.99 + j * 78.2) * 43758.5) % 1;
    return h > 0.88 || (i > 11 && i < 15 && j === 2);
  };
  const PL = 0.6;
  const ncol = 5;
  const x0 = (-ncol * PL) / 2;
  for (let i = 0; i * PL < LARGO; i++) {
    for (let j = 0; j < ncol; j++) {
      const x = x0 + (j + 0.5) * PL;
      const z = -(i + 0.5) * PL;
      if (falta(i, j)) continue;
      const cae = R() > 0.95;
      fijo.caja(
        'techo',
        x,
        ALTO + 0.012 - (cae ? 0.1 : R() * 0.006),
        z,
        PL - 0.012,
        0.02,
        PL - 0.012,
        new THREE.Color().setScalar(0.72 + R() * 0.28),
        { rz: cae ? 0.3 : (R() - 0.5) * 0.012, rx: cae ? 0.12 : 0, des: R() },
      );
    }
  }
  for (let j = 0; j <= ncol; j++) fijo.caja('metal', x0 + j * PL, ALTO - 0.002, -LARGO / 2, 0.024, 0.02, LARGO, 0x9b9a8c);
  for (let i = 0; i * PL <= LARGO; i++) fijo.caja('metal', 0, ALTO - 0.002, -i * PL, ANCHO, 0.02, 0.024, 0x9b9a8c);
  fijo.caja('hormigon', 0, ALTO + 0.65, -LARGO / 2, ANCHO + 0.2, 0.05, LARGO, 0x444444);
  for (const s of [-1, 1]) fijo.caja('hormigon', s * (X + 0.06), ALTO + 0.32, -LARGO / 2, 0.05, 0.7, LARGO, 0x555555);
  // tuberías, conductos y cables
  fijo.tubo(
    'metal',
    [
      [-0.7, ALTO + 0.28, 0],
      [-0.7, ALTO + 0.28, -LARGO],
    ],
    0.1,
    0x8a8878,
    null,
    14,
  );
  fijo.tubo(
    'metal',
    [
      [0.35, ALTO + 0.4, 0],
      [0.35, ALTO + 0.4, -LARGO],
    ],
    0.045,
    0x7a3a2c,
    null,
    10,
  );
  for (const s of [0, 0.085]) {
    fijo.tubo(
      'metal',
      [
        [X - 0.06 - s, ALTO - 0.09, 0],
        [X - 0.06 - s, ALTO - 0.09, -LARGO],
      ],
      0.032,
      s ? 0x6a7a74 : 0x8a5f43,
      null,
      12,
    );
  }
  for (let z = -1.5; z > -LARGO; z -= 2.6) fijo.caja('metal', X - 0.1, ALTO - 0.09, z, 0.19, 0.09, 0.03, 0x555b55);
  const cable = (x, z, l, dx, dz) =>
    fijo.tubo(
      'goma',
      [
        [x, ALTO + 0.3, z],
        [x + dx * 0.2, ALTO - l * 0.4, z + dz * 0.2],
        [x + dx * 0.6, ALTO - l * 0.9, z + dz * 0.5],
        [x + dx, ALTO - l, z + dz],
        [x + dx * 1.15, ALTO - l * 0.82, z + dz * 1.1],
      ],
      0.007,
      0xffffff,
    );
  cable(0.6, -8, 1, 0.1, 0.1);
  cable(0.65, -8.1, 0.7, -0.12, 0.08);
  cable(-0.9, -13.2, 1.15, 0.1, -0.1);
  cable(0.1, -17.8, 0.6, 0.2, 0);
  fijo.tubo(
    'goma',
    [
      [-0.6, ALTO + 0.2, -10.6],
      [-0.5, ALTO - 0.35, -11],
      [-0.3, ALTO - 0.45, -11.5],
      [-0.1, ALTO + 0.2, -12],
    ],
    0.009,
    0xffffff,
  );
  // luminarias apagadas; la del fondo cuelga y parpadea
  const FLU = new THREE.Vector3(0.05, 2.36, -21.4);
  const lampara = (L, m4) => {
    L.caja('metal', 0, 0.04, 0, 0.3, 0.07, 1.28, 0xb5b5a4, { en: m4 });
    for (const s of [-0.07, 0.07]) L.caja('metal', s * 2.05, 0.0, 0, 0.01, 0.06, 1.28, 0xb5b5a4, { en: m4 });
  };
  for (const z of [-2.7, -6.9, -11.1, -15.9, -27, -31]) {
    lampara(fijo, en(0.05, ALTO - 0.05, z));
    for (const s of [-0.06, 0.06]) {
      fijo.tubo(
        'vidrio',
        [
          [0.05 + s, ALTO - 0.055, z - 0.58],
          [0.05 + s, ALTO - 0.055, z + 0.58],
        ],
        0.013,
        0xffffff,
        null,
        8,
      );
    }
  }
  const mF = en(FLU.x, FLU.y, FLU.z, 0, 0.17, 0.06);
  lampara(fijo, mF);
  fijo.tubo(
    'goma',
    [
      [0.05, 2.9, -22.0],
      [0.05, 2.48, -21.95],
    ],
    0.005,
    0xffffff,
  );
  fijo.tubo(
    'goma',
    [
      [0.05, 2.9, -20.8],
      [0.06, 2.32, -20.85],
    ],
    0.005,
    0xffffff,
  );
  const matTubo = new THREE.MeshStandardMaterial({ color: 0x223033, emissive: 0xcdeeff, emissiveIntensity: 0, roughness: 0.3 });
  for (const s of [-0.06, 0.06]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.18, 10).rotateX(Math.PI / 2), matTubo);
    t.applyMatrix4(mF.clone().multiply(en(s, -0.012, 0)));
    raiz.add(t);
  }
  // rótulos de las puertas
  for (const [lado, z, txt] of rotulos) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.15, 0.34),
      lienzo(256, 112, (g, w, h) => {
        g.fillStyle = '#c9cdbd';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1f4a40';
        g.fillRect(0, 0, w, 26);
        g.fillStyle = '#22302b';
        g.font = '600 40px "Barlow Condensed",Arial Narrow,sans-serif';
        g.textAlign = 'center';
        g.fillText(txt, w / 2, 82, w - 20);
        ensucia(g, w, h);
      }),
    );
    m.position.set(lado * (X - 0.008), 1.6, z);
    if (lado > 0) m.rotation.y = Math.PI;
    m.receiveShadow = true;
    raiz.add(m);
  }
  // cartel colgante de la planta
  const cartel = lienzo(768, 160, () => {});
  const cg = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.31, 0.05),
    [mats.metal, mats.metal, mats.metal, mats.metal, cartel, cartel].map((m, i) =>
      i < 4 ? new THREE.MeshStandardMaterial({ color: 0x333a36, roughness: 0.6 }) : m,
    ),
  );
  cg.position.set(-0.1, 2.33, -4.3);
  cg.rotation.z = -0.035;
  cg.castShadow = cg.receiveShadow = true;
  raiz.add(cg);
  fijo.tubo(
    'cromo',
    [
      [-0.7, 2.5, -4.3],
      [-0.7, 2.75, -4.3],
    ],
    0.005,
  );
  fijo.tubo(
    'cromo',
    [
      [0.5, 2.45, -4.3],
      [0.5, 2.75, -4.3],
    ],
    0.005,
  );
  // escombros y papeles
  for (let i = 0; i < 90; i++) {
    const c = i % 3;
    const z = [-8.2, -13.3, -18.4][c] + (R() - 0.5) * 2.1;
    const x = [0.75, -0.95, 0.85][c] + (R() - 0.5) * 0.8;
    const s = 0.015 + R() * R() * 0.09;
    if (Math.abs(x) > X - 0.05) continue;
    fijo.caja(R() > 0.5 ? 'techo' : 'hormigon', x, s * 0.3, z, s * (1 + R()), s * 0.6, s * (1 + R()), 0xb0a898, {
      ry: R() * 6,
      rx: R() * 0.5,
      rz: R() * 0.4,
      des: R(),
    });
  }
  fijo.caja('techo', 0.82, 0.07, -8.4, 0.56, 0.02, 0.5, 0xffffff, { rx: 0.18, ry: 0.5, rz: 0.16 });
  fijo.caja('techo', -0.95, 0.1, -13.2, 0.5, 0.02, 0.58, 0xffffff, { rx: -0.1, ry: 1.2, rz: 0.3 });
  const mPap = lienzo(128, 180, (g, w, h) => {
    g.fillStyle = '#b9b39c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4a4a44';
    for (let y = 22; y < h - 14; y += 9) g.fillRect(12, y, 40 + Math.random() * 62, 2.5);
    g.fillRect(12, 10, 60, 5);
    ensucia(g, w, h, 26);
  });
  mPap.side = THREE.DoubleSide;
  const gp = new THREE.PlaneGeometry(0.21, 0.297, 4, 5);
  {
    const p = gp.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 * Math.pow(Math.abs(p.getX(i) + p.getY(i)) * 4, 2));
    gp.computeVertexNormals();
    gp.rotateX(-Math.PI / 2);
  }
  const pap = new THREE.InstancedMesh(gp, mPap, 34);
  const mm = new THREE.Matrix4();
  for (let i = 0; i < 34; i++) {
    mm.copy(en((R() - 0.5) * 2.4, 0.006 + R() * 0.004, -1.2 - R() * 24, R() * 6.3));
    pap.setMatrixAt(i, mm);
  }
  pap.receiveShadow = true;
  pap.frustumCulled = false;
  raiz.add(pap);
  // armario del extintor
  fijo.caja('metal', -X + 0.08, 1.25, -5.4, 0.16, 0.62, 0.34, 0x571a14);
  fijo.caja('vidrio', -X + 0.163, 1.27, -5.4, 0.006, 0.48, 0.24);
  fijo.malla(raiz);
  // decorado que cambia de una planta a otra
  const variantes = [
    L => {
      camilla(L, en(0.93, 0, -6.9, 0.07), true);
      gotero(L, en(1.1, 0, -5.75, 1));
      sillaRuedas(L, en(-0.85, 0, -10.2, 2.2));
    },
    L => {
      sillas(L, en(-1.1, 0, -9.4, Math.PI / 2), 3);
      camilla(L, en(-0.93, 0, -14.6, -0.14), false);
      gotero(L, en(1.05, 0, -3.6, 0.4));
    },
    L => {
      sillaRuedas(L, en(0.75, 0, -7.3, -0.7));
      camilla(L, en(0.88, 0, -12.4, 0.22), true);
      gotero(L, en(-1.0, 0.22, -5.0, 0.1, 1.45, 0));
    },
    L => {
      sillas(L, en(1.12, 0, -8.2, -Math.PI / 2), 3);
      sillaRuedas(L, en(-0.3, 0, -17.5, 0.15));
      camilla(L, en(-0.95, 0, -10.2, 0.06), true);
    },
  ].map(f => {
    const L = new Lote(mats);
    const g = new THREE.Group();
    f(L);
    L.malla(g);
    g.visible = false;
    raiz.add(g);
    return g;
  });
  // choques: x, z, medio ancho, medio largo
  const choques = [
    [
      [0.93, -6.9, 0.4, 1],
      [1.1, -5.75, 0.22, 0.22],
      [-0.85, -10.2, 0.4, 0.4],
    ],
    [
      [-1.1, -9.9, 0.3, 0.9],
      [-0.93, -14.6, 0.45, 1.05],
      [1.05, -3.6, 0.22, 0.22],
    ],
    [
      [0.75, -7.3, 0.42, 0.42],
      [0.88, -12.4, 0.48, 1.05],
      [-1.0, -4.3, 0.2, 0.9],
    ],
    [
      [1.12, -7.7, 0.3, 0.9],
      [-0.3, -17.5, 0.4, 0.45],
      [-0.95, -10.2, 0.4, 1],
    ],
  ];
  return { raiz, suelos, variantes, choques, cartel, matTubo, FLU };
}

export function crearAscensor(mats) {
  const raiz = new THREE.Group();
  const L = new Lote(mats);
  const { x0, x1, alto } = HUECO;
  const W = 1.2;
  const F = 2.6;
  const A = 2.45;
  const cx = (x0 + x1) / 2;
  // frente hacia el pasillo
  const X = ANCHO / 2;
  const frente = (a, b, c, d) => {
    const g = new THREE.PlaneGeometry(b - a, d - c);
    g.rotateY(Math.PI);
    L.mete('pared', g, en((a + b) / 2, (c + d) / 2, -0.1), 0xffffff, true);
  };
  frente(-X, x0, 0, ALTO);
  frente(x1, X, 0, ALTO);
  frente(x0, x1, alto, ALTO);
  for (const x of [x0 - 0.03, x1 + 0.03]) L.caja('acero', x, alto / 2 + 0.03, -0.02, 0.06, alto + 0.06, 0.22);
  L.caja('acero', cx, alto + 0.03, -0.02, x1 - x0, 0.06, 0.22);
  // cabina: paneles de acero con molduras
  for (const s of [-1, 1]) {
    L.caja('acero', s * (W + 0.03), A / 2, F / 2 + 0.1, 0.06, A, F, 0xc9c4b8);
    for (let i = 0; i < 4; i++) {
      for (const [y, h] of [
        [0.5, 0.72],
        [1.62, 1.2],
      ])
        L.caja('acero', s * (W - 0.006), y, 0.55 + i * 0.6, 0.014, h, 0.52, 0xffffff);
    }
    L.tubo(
      'cromo',
      [
        [s * (W - 0.07), 0.95, 0.35],
        [s * (W - 0.07), 0.95, 2.45],
      ],
      0.018,
      0xffffff,
      null,
      10,
    );
    for (const z of [0.5, 1.4, 2.3]) {
      L.tubo(
        'cromo',
        [
          [s * W, 0.95, z],
          [s * (W - 0.07), 0.95, z],
        ],
        0.01,
      );
    }
  }
  L.caja('acero', 0, A / 2, F + 0.1, W * 2, A, 0.06, 0xc9c4b8);
  for (let i = 0; i < 4; i++) {
    for (const [y, h] of [
      [0.5, 0.72],
      [1.62, 1.2],
    ])
      L.caja('acero', -0.9 + i * 0.6, y, F + 0.064, 0.52, h, 0.014);
  }
  L.tubo(
    'cromo',
    [
      [-1, 0.95, F],
      [1, 0.95, F],
    ],
    0.018,
    0xffffff,
    null,
    10,
  );
  L.caja('metal', 0, A + 0.03, F / 2 + 0.1, W * 2, 0.06, F, 0x6b6a60);
  L.caja('metal', 0, A - 0.02, 1.3, 1.3, 0.05, 0.5, 0xa09d8c);
  L.caja('vidrio', 0, A - 0.05, 1.3, 1.1, 0.012, 0.36);
  for (const [a, b] of [
    [-W, x0],
    [x1, W],
  ])
    L.caja('acero', (a + b) / 2, A / 2, 0.16, b - a, A, 0.08, 0xb7a88e);
  L.caja('acero', cx, (alto + A) / 2, 0.16, x1 - x0, A - alto, 0.08, 0xb7a88e);
  L.malla(raiz);
  const LS = new Lote(mats);
  const suelo = new THREE.Group();
  LS.caja('metal', 0, -0.02, F / 2 + 0.1, W * 2, 0.04, F, 0x35332f);
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 14; j++) {
      LS.caja('acero', -1.12 + j * 0.172 + (i % 2) * 0.086, 0.001, 0.22 + i * 0.092, 0.07, 0.006, 0.014, 0x8a8578, {
        ry: i % 2 ? 0.78 : -0.78,
      });
    }
  }
  LS.caja('acero', cx, -0.008, 0.02, x1 - x0, 0.02, 0.28);
  for (const z of [-0.04, 0.0, 0.04]) LS.caja('goma', cx, 0.003, z, x1 - x0, 0.002, 0.012);
  LS.malla(suelo);
  raiz.add(suelo);
  // puertas correderas
  const hojas = [-1, 1].map(s => {
    const g = new THREE.Group();
    const H = new Lote(mats);
    const w = (x1 - x0) / 2;
    H.caja('acero', 0, alto / 2, 0, w, alto, 0.035, 0xb5a68c);
    for (const z of [-0.02, 0.02]) {
      H.caja('acero', 0, 0.5, z, w - 0.16, 0.7, 0.012);
      H.caja('acero', -s * 0, 1.95, z, w - 0.16, 0.3, 0.012);
      H.caja('vidrio', 0, 1.35, z * 1.02, 0.3, 0.7, 0.008);
      for (const q of [-0.165, 0.165]) H.caja('metal', q, 1.35, z * 1.1, 0.03, 0.76, 0.012, 0x4a4238);
      for (const q of [-0.365, 0.365]) H.caja('metal', 0, 1.35 + q, z * 1.1, 0.3, 0.03, 0.012, 0x4a4238);
    }
    H.caja('goma', -s * (w / 2 - 0.006), alto / 2, 0, 0.014, alto, 0.04);
    H.malla(g);
    raiz.add(g);
    return { g, cerrada: cx + (s * w) / 2, abierta: cx + s * w * 1.5 };
  });
  // cuadro de mandos, a la derecha de la puerta y mirando hacia dentro
  const px = (x1 + W) / 2;
  const panel = new THREE.Group();
  panel.position.set(px, 0, 0.205);
  raiz.add(panel);
  const P = new Lote(mats);
  P.caja('metal', 0, 1.42, 0, 0.44, 1.14, 0.02, 0x2b1d18);
  for (const x of [-0.21, 0.21])
    for (const y of [0.88, 1.96]) P.mete('cromo', new THREE.SphereGeometry(0.011, 8, 6), en(x * 0.95, y, 0.012));
  P.mete('cromo', new THREE.TorusGeometry(0.118, 0.016, 10, 36), en(0, 1.24, 0.012));
  for (let i = 0; i < 6; i++) P.caja('goma', 0, 0.96 + i * 0.018, 0.011, 0.2, 0.006, 0.004);
  P.malla(panel);
  const matPant = lienzo(256, 160, () => {}, 1.5);
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), matPant);
  pant.position.set(0, 1.82, 0.013);
  panel.add(pant);
  const matBot = lienzo(
    256,
    256,
    (g, w) => {
      const d = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2);
      d.addColorStop(0, '#ff3a26');
      d.addColorStop(0.75, '#c41208');
      d.addColorStop(1, '#500400');
      g.fillStyle = d;
      g.fillRect(0, 0, w, w);
      g.fillStyle = '#ffe3d8';
      g.font = '700 50px "Barlow Condensed",Arial Narrow,sans-serif';
      g.textAlign = 'center';
      g.fillText('CERRAR', w / 2, 178);
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(w / 2 + s * 12, 98);
        g.lineTo(w / 2 + s * 50, 70);
        g.lineTo(w / 2 + s * 50, 126);
      }
      g.fill();
    },
    1.6,
  );
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.108, 0.035, 36).rotateX(Math.PI / 2), [
    new THREE.MeshStandardMaterial({ color: 0x400500, emissive: 0x500500, roughness: 0.3 }),
    matBot,
    matBot,
  ]);
  boton.geometry.computeBoundingSphere();
  {
    const u = boton.geometry.attributes.uv;
    const p = boton.geometry.attributes.position;
    const n = boton.geometry.attributes.normal;
    for (let i = 0; i < u.count; i++) if (n.getZ(i) > 0.9) u.setXY(i, p.getX(i) / 0.2 + 0.5, p.getY(i) / 0.2 + 0.5);
  }
  boton.position.set(0, 1.24, 0.025);
  panel.add(boton);
  const testigos = [];
  const gT = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14).rotateX(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(
      gT,
      new THREE.MeshStandardMaterial({ color: 0x2c2a26, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.35 }),
    );
    m.position.set(-0.13 + (i % 5) * 0.065, 1.62 - ((i / 5) | 0) * 0.065, 0.014);
    panel.add(m);
    testigos.push(m.material);
  }
  let ab = 0;
  const abre = v => {
    ab = v;
    for (const h of hojas) h.g.position.set(h.cerrada + (h.abierta - h.cerrada) * v, 0, 0.045);
  };
  abre(0);
  return {
    raiz,
    suelo,
    hojas,
    abre,
    get abierto() {
      return ab;
    },
    boton,
    matBot,
    matPant,
    testigos,
    panelX: px,
  };
}
