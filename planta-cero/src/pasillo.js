// El pasillo del hospital y la cabina del ascensor. Medidas en metros; el pasillo se aleja hacia -Z.
import * as THREE from '../three.module.min.js';

export const ANCHO = 2.9, ALTO = 2.7, LARGO = 34, HUECO = { x0: -1.05, x1: .55, alto: 2.2 };
export const uniMundo = { tRuido: { value: null }, tReflejo: { value: null }, uMatRef: { value: new THREE.Matrix4() }, uSemilla: { value: new THREE.Vector3() }, uTinte: { value: new THREE.Color(1, 1, 1) }, uAgua: { value: 0 }, uT: { value: 0 }, uRefl: { value: 1 } };

// Añade a un material el desgaste que depende del sitio del pasillo, y en el suelo el agua
function desgastar(mat, tipo) {
  mat.defines = { ...mat.defines, ['ES_' + tipo]: '' }; mat.customProgramCacheKey = () => 'desgaste' + tipo;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniMundo);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN; varying vec4 vRef; uniform mat4 uMatRef;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wp4=modelMatrix*vec4(transformed,1.); vWP=wp4.xyz; vWN=mat3(modelMatrix)*objectNormal; vRef=uMatRef*wp4;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      precision highp sampler3D; varying vec3 vWP,vWN; varying vec4 vRef; uniform sampler3D tRuido; uniform sampler2D tReflejo; uniform vec3 uSemilla,uTinte; uniform float uAgua,uT,uRefl;
      float esq(float d){ return 1.-.62*exp(-max(d,0.)*7.)-.2*exp(-max(d,0.)*28.); }`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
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
      }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        #ifdef ES_SUELO
          vec3 onda=vec3(0.); for(int i=0;i<3;i++){ vec2 g=vec2(i==0?-.5:i==1?.75:.1, i==0?-4.2:i==1?-9.6:-15.3); vec2 d=vWP.xz-g; float r=length(d), t=fract(uT*.42+float(i)*.37); float w=sin((r-t*1.5)*52.)*exp(-abs(r-t*1.5)*9.)*(1.-t); onda+=vec3(d.x,0.,d.y)/max(r,.02)*w*.10; }
          normal=normalize(mix(normal,normalize(nonPerturbedNormal+(viewMatrix*vec4(onda,0.)).xyz),charco));
        #endif`)
      .replace('#include <opaque_fragment>', /* glsl */`
        #ifdef ES_SUELO
          { vec3 V=normalize(vViewPosition); float nv=clamp(dot(normal,V),0.,1.), F=.06+.94*pow(1.-nv,4.); vec3 dn=normal-nonPerturbedNormal; vec2 uvr=vRef.xy/vRef.w+dn.xy*.09;
            float lod=mix(4.6,.0,charco)+(1.-humedo)*1.2; vec3 r=min(textureLod(tReflejo,uvr,lod).rgb,vec3(12.)); outgoingLight+=r*F*mix(.30,1.9,max(charco,humedo*.45))*uRefl; }
        #endif
        #include <opaque_fragment>`);
  };
  return mat;
}

export function crearMateriales(tex) {
  const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, vertexColors: true, ...o });
  const d = (n, t, o) => desgastar(std(t, o), n);
  return {
    pared: d('PARED', tex.pared), suelo: d('SUELO', tex.suelo), techo: d('TECHO', tex.techo), metal: d('METAL', tex.metal), acero: d('ACERO', tex.acero),
    hormigon: d('HORM', tex.hormigon), tela: d('TELA', tex.tela),
    cromo: new THREE.MeshStandardMaterial({ color: 0x8d8f90, roughness: .28, metalness: 1, vertexColors: true }),
    goma: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .8, metalness: 0, vertexColors: true }),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x1b2420, roughness: .12, metalness: .1, vertexColors: true }),
  };
}
const METROS = { pared: [4, 2.7], suelo: [4, 4], techo: [2.4, 2.4], metal: [2, 2], acero: [1.5, 1.5], tela: [.5, .5], hormigon: [2, 2] };

// Junta muchas piezas en una sola malla por material, para que el móvil no sufra
class Lote {
  constructor(mats) { this.m = mats; this.g = {}; this.M = new THREE.Matrix4(); }
  mete(mat, geo, m4, color = 0xffffff, uvMundo = false, desfase = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p0 = g.attributes.position, n0 = g.attributes.normal, met = METROS[mat] || [1, 1], c = new THREE.Color(color);
    const l = this.g[mat] ||= { p: [], n: [], u: [], c: [] }, p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let i = 0; i < p0.count; i++) {
      p.fromBufferAttribute(p0, i); n.fromBufferAttribute(n0, i); const lp = p.clone(), ln = n.clone(); p.applyMatrix4(m4); n.applyMatrix3(nm).normalize();
      const a = uvMundo ? p : lp, b = uvMundo ? n : ln, ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
      let u, v; if (ax > ay && ax > az) { u = a.z; v = a.y; } else if (ay > az) { u = a.x; v = a.z; } else { u = a.x; v = a.y; }
      l.p.push(p.x, p.y, p.z); l.n.push(n.x, n.y, n.z); l.u.push(u / met[0] + desfase, v / met[1] + desfase * .7); l.c.push(c.r, c.g, c.b);
    }
  }
  caja(mat, x, y, z, w, h, d, color, o = {}) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z); if (o.en) m.premultiply(o.en);
    this.mete(mat, new THREE.BoxGeometry(w, h, d), m, color, o.mundo, o.des ?? (x * .37 + z * .23));
  }
  tubo(mat, pts, r, color, en, seg = 6) {
    const v = pts.map(p => new THREE.Vector3(...p)), c = v.length === 2 ? new THREE.LineCurve3(...v) : new THREE.CatmullRomCurve3(v);
    this.mete(mat, new THREE.TubeGeometry(c, v.length === 2 ? 1 : v.length * 6, r, seg), en || new THREE.Matrix4(), color);
  }
  malla(padre, sombra = true) {
    for (const k in this.g) { const l = this.g[k], g = new THREE.BufferGeometry(); const f = a => new THREE.Float32BufferAttribute(a, 3);
      g.setAttribute('position', f(l.p)); g.setAttribute('normal', f(l.n)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2)); g.setAttribute('color', f(l.c));
      const m = new THREE.Mesh(g, this.m[k]); m.castShadow = m.receiveShadow = sombra; m.name = k; padre.add(m); }
    this.g = {}; return padre;
  }
}
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const en = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

export function lienzo(w, h, fn, emis) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial(emis ? { color: 0x050505, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emis, roughness: .3 } : { map: t, roughness: .55 }); m.userData.pinta = f => { g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; }; return m;
}
const ensucia = (g, w, h, n = 60) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${40 + Math.random() * 40},${28 + Math.random() * 26},12,${Math.random() * .16})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, Math.random() * w * .16, Math.random() * h * .22, Math.random() * 3, 0, 7); g.fill(); } };

const PUERTAS = [ // lado, z del centro, apertura (0 cerrada), color, rótulo
  [-1, -3.1, 0, 0x7d9488, 'CONSULTA 1'], [1, -5.0, .62, 0x7d9488, 'CURAS'], [-1, -7.6, 0, 0x8d8468, 'RAYOS X'], [1, -9.9, 0, 0x7d9488, 'SALA 4'], [-1, -12.1, .95, 0x7d9488, 'SALA 5'],
  [1, -14.6, 0, 0x8d8468, 'ARCHIVO'], [-1, -16.9, 0, 0x7d9488, 'SALA 7'], [1, -19.4, .4, 0x7d9488, 'SALA 8'], [-1, -21.8, 0, 0x8d8468, 'FARMACIA'], [1, -24.6, 0, 0x7d9488, 'SALA 10'], [-1, -27.2, .7, 0x7d9488, 'SALA 11']];

function camilla(L, m4, manta) {
  const c = (mat, x, y, z, w, h, d, col, o = {}) => L.caja(mat, x, y, z, w, h, d, col, { ...o, en: m4 }), t = (a, r = .014, mat = 'cromo', col = 0xffffff) => L.tubo(mat, a, r, col, m4, 8);
  c('metal', 0, .62, 0, .66, .05, 1.9, 0x9aa39c); const col = new THREE.BoxGeometry(.62, .11, 1.84, 8, 2, 20), p = col.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 - .05 * Math.abs(y) / .05), y + (y > 0 ? -.03 * Math.exp(-(x * x * 14 + z * z * 2)) - .012 * Math.sin(z * 9 + x * 5) : 0), z); } col.computeVertexNormals(); L.mete('tela', col, m4.clone().multiply(en(0, .705, 0)), 0x9fa08c);
  if (manta) { const s = new THREE.PlaneGeometry(.95, 1.15, 26, 30); s.rotateX(-Math.PI / 2); const q = s.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), f = Math.max(0, Math.abs(x) - .32); q.setXYZ(i, Math.sign(x) * Math.min(Math.abs(x), .33 + f * .16), .775 - f * 1.9 + .014 * Math.sin(x * 17 + z * 7) + .012 * Math.sin(z * 23 - x * 9) + (Math.abs(x) < .3 ? .05 * Math.exp(-x * x * 20) : 0), z + .3 + f * .12 * Math.sin(x * 3)); } s.computeVertexNormals(); L.mete('tela', s, m4, 0xb4b8a8); }
  L.mete('tela', new THREE.SphereGeometry(1, 14, 10).scale(.24, .055, .16), m4.clone().multiply(en(0, .79, -.72)), 0xb8b9a8);
  for (const x of [-.34, .34]) { t([[x, .86, -.55], [x, .86, .5]]); for (const z of [-.55, -.2, .15, .5]) t([[x, .64, z], [x, .86, z]], .008); }
  for (const z of [-.93, .93]) t([[-.3, .62, z], [-.3, .98, z], [.3, .98, z], [.3, .62, z]], .014);
  for (const x of [-.27, .27]) for (const z of [-.78, .78]) { t([[x, .6, z], [x, .14, z]], .018); L.mete('goma', new THREE.TorusGeometry(.055, .02, 8, 14).rotateY(Math.PI / 2), m4.clone().multiply(en(x, .075, z, .5 * x + z))); }
  t([[-.27, .25, -.78], [-.27, .25, .78]]); t([[.27, .25, -.78], [.27, .25, .78]]); t([[-.27, .3, 0], [.27, .3, 0]]);
}
function sillaRuedas(L, m4) {
  const t = (a, r = .011) => L.tubo('cromo', a, r, 0xffffff, m4, 7), c = (mat, x, y, z, w, h, d, col, rx) => L.caja(mat, x, y, z, w, h, d, col, { en: m4, rx });
  for (const x of [-.27, .27]) { L.mete('goma', new THREE.TorusGeometry(.29, .016, 8, 32).rotateY(Math.PI / 2), m4.clone().multiply(en(x * 1.08, .305, -.05))); L.mete('cromo', new THREE.TorusGeometry(.25, .007, 6, 28).rotateY(Math.PI / 2), m4.clone().multiply(en(x * 1.2, .305, -.05)));
    for (let i = 0; i < 9; i++) { const a = i * Math.PI / 9; t([[x * 1.08, .305 + Math.sin(a) * .28, -.05 + Math.cos(a) * .28], [x * 1.08, .305 - Math.sin(a) * .28, -.05 - Math.cos(a) * .28]], .0025); }
    L.mete('goma', new THREE.TorusGeometry(.065, .015, 6, 14).rotateY(Math.PI / 2), m4.clone().multiply(en(x * .9, .08, .36, .5))); t([[x, .48, .3], [x, .48, -.2], [x, .95, -.27], [x, .97, -.4]]); t([[x, .48, .25], [x * .9, .1, .36]]); t([[x, .7, -.2], [x, .7, .18], [x, .48, .22]]); c('goma', x, .715, 0, .05, .03, .28); c('acero', x * .5, .1, .52, .16, .012, .14, 0xffffff, .2); t([[x * .8, .45, .3], [x * .6, .12, .46]]); }
  c('tela', 0, .47, .04, .5, .025, .42, 0x23252a, .05); c('tela', 0, .72, -.23, .5, .4, .02, 0x23252a, -.14);
}
function gotero(L, m4) {
  L.tubo('cromo', [[0, .1, 0], [0, 1.95, 0]], .011, 0xffffff, m4, 8); L.tubo('cromo', [[-.12, 1.9, 0], [0, 1.97, 0], [.12, 1.9, 0]], .006, 0xffffff, m4);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; L.tubo('cromo', [[0, .13, 0], [Math.cos(a) * .24, .07, Math.sin(a) * .24]], .012, 0xffffff, m4); L.mete('goma', new THREE.SphereGeometry(.028, 8, 6), m4.clone().multiply(en(Math.cos(a) * .25, .03, Math.sin(a) * .25))); }
  L.mete('vidrio', new THREE.SphereGeometry(1, 12, 10).scale(.055, .1, .022), m4.clone().multiply(en(.12, 1.77, 0)), 0xffffff); L.tubo('vidrio', [[.12, 1.67, 0], [.15, 1.2, .05], [.05, .8, .1], [.2, .5, .1], [.3, .02, .2]], .003, 0xffffff, m4, 5);
}
function sillas(L, m4, n) { for (let i = 0; i < n; i++) { const x = i * .54; L.caja('metal', x, .44, 0, .46, .035, .42, 0x4b6a72, { en: m4, rx: .06 }); L.caja('metal', x, .68, -.21, .46, .36, .03, 0x4b6a72, { en: m4, rx: -.16 }); }
  L.tubo('cromo', [[-.25, .39, 0], [n * .54 - .29, .39, 0]], .02, 0xffffff, m4); for (const x of [0, (n - 1) * .54]) { L.tubo('cromo', [[x, .39, 0], [x, .02, .2]], .015, 0xffffff, m4); L.tubo('cromo', [[x, .39, 0], [x, .02, -.2]], .015, 0xffffff, m4); L.tubo('cromo', [[x, .4, -.1], [x, .85, -.24]], .014, 0xffffff, m4); } }

export function crearPasillo(mats) {
  const raiz = new THREE.Group(), R = azar(4242), X = ANCHO / 2, fijo = new Lote(mats), suelos = [];
  // paredes con huecos para las puertas
  const cuad = (mat, x, y0, y1, z0, z1, lado) => { const g = new THREE.PlaneGeometry(z0 - z1, y1 - y0); g.rotateY(-lado * Math.PI / 2); fijo.mete(mat, g, en(x, (y0 + y1) / 2, (z0 + z1) / 2), 0xffffff, true); };
  const AP = .98, AH = 2.08, rotulos = [];
  for (const lado of [-1, 1]) {
    let z = 0; const mias = PUERTAS.filter(p => p[0] === lado);
    for (const [, pz, ab, col, txt] of mias) {
      const a = pz + AP / 2, b = pz - AP / 2; cuad('pared', lado * X, 0, ALTO, z, a, lado); cuad('pared', lado * X, AH, ALTO, a, b, lado);
      fijo.caja('metal', lado * (X - .012), .1, (z + a) / 2, .024, .13, z - a - .12, 0x3b463f); fijo.caja('metal', lado * (X - .055), .93, (z + a) / 2, .03, .15, z - a - .22, 0x6e5238); fijo.caja('goma', lado * (X - .02), .93, (z + a) / 2, .05, .05, z - a - .26);
      z = b;
      // marco
      for (const q of [a + .035, b - .035]) fijo.caja('metal', lado * (X + .04), AH / 2 + .035, q, .17, AH + .07, .07, 0x59645c); fijo.caja('metal', lado * (X + .04), AH + .035, pz, .17, .07, AP, 0x59645c);
      // hueco oscuro de la habitación, cerrado por detrás
      for (const q of [a, b]) fijo.caja('hormigon', lado * (X + .75), AH / 2, q + (q === a ? .03 : -.03), 1.4, AH, .05); fijo.caja('pared', lado * (X + 1.45), AH / 2, pz, .05, AH, AP + .1, 0x777777, { mundo: true }); fijo.caja('hormigon', lado * (X + .75), AH + .02, pz, 1.4, .04, AP);
      // hoja de la puerta
      const m = en(lado * (X + .09), 0, b, 0).multiply(new THREE.Matrix4().makeRotationY(lado * ab * 1.25)), h = (mat, x, y, zz, w, hh, d, c) => fijo.caja(mat, x, y, zz, w, hh, d, c, { en: m, des: pz * .31 });
      h('metal', 0, AH / 2, AP / 2, .045, AH - .01, AP - .015, col); h('acero', -lado * .024, .17, AP / 2, .004, .3, AP - .08, 0xffffff); h('vidrio', -lado * .021, 1.55, AP / 2 + .1, .012, .5, .22, 0xffffff);
      for (const s of [-.125, .125]) h('metal', -lado * .026, 1.55, AP / 2 + .1 + s, .014, .54, .03, 0x59645c); for (const s of [-.265, .265]) h('metal', -lado * .026, 1.55 + s, AP / 2 + .1, .014, .03, .28, 0x59645c);
      fijo.tubo('cromo', [[-lado * .02, 1.03, AP - .09], [-lado * .07, 1.03, AP - .09], [-lado * .072, 1.03, AP - .2]], .011, 0xffffff, m, 8); h('cromo', -lado * .025, 1.02, AP - .09, .008, .2, .045);
      rotulos.push([lado, pz - AP / 2 - .3, txt]);
    }
    cuad('pared', lado * X, 0, ALTO, z, -LARGO, lado); fijo.caja('metal', lado * (X - .012), .1, (z - LARGO) / 2, .024, .13, LARGO + z, 0x3b463f); fijo.caja('metal', lado * (X - .055), .93, (z - LARGO) / 2, .03, .15, LARGO + z - .3, 0x6e5238);
  }
  // fondo con doble puerta batiente
  { const g = new THREE.PlaneGeometry(ANCHO, ALTO); fijo.mete('pared', g, en(0, ALTO / 2, -LARGO), 0xffffff, true); for (const s of [-1, 1]) { fijo.caja('metal', s * .52, 1.05, -LARGO + .05, 1, 2.1, .06, 0x77897f); fijo.mete('vidrio', new THREE.CylinderGeometry(.17, .17, .03, 24).rotateX(Math.PI / 2), en(s * .5, 1.55, -LARGO + .085)); fijo.mete('cromo', new THREE.TorusGeometry(.175, .02, 8, 24), en(s * .5, 1.55, -LARGO + .09)); fijo.caja('acero', s * .52, .2, -LARGO + .085, .9, .36, .006); } }
  // suelo
  { const g = new THREE.PlaneGeometry(ANCHO + .3, LARGO + .1); g.rotateX(-Math.PI / 2); const L = new Lote(mats); L.mete('suelo', g, en(0, 0, -LARGO / 2), 0xffffff, true); const gr = new THREE.Group(); L.malla(gr); raiz.add(gr); suelos.push(gr); const s2 = new Lote(mats); for (const [l, pz] of PUERTAS) s2.caja('hormigon', l * (X + .8), -.02, pz, 1.4, .04, AP + .05, 0x777777); const g2 = new THREE.Group(); s2.malla(g2); raiz.add(g2); suelos.push(g2); }
  // falso techo: placas sueltas, algunas caídas
  const falta = (i, j) => { const h = Math.abs(Math.sin(i * 12.99 + j * 78.2) * 43758.5) % 1; return h > .88 || (i > 11 && i < 15 && j === 2); };
  const PL = .6, ncol = 5, x0 = -ncol * PL / 2;
  for (let i = 0; i * PL < LARGO; i++) for (let j = 0; j < ncol; j++) {
    const x = x0 + (j + .5) * PL, z = -(i + .5) * PL; if (falta(i, j)) continue; const cae = R() > .95;
    fijo.caja('techo', x, ALTO + .012 - (cae ? .1 : R() * .006), z, PL - .012, .02, PL - .012, new THREE.Color().setScalar(.72 + R() * .28), { rz: cae ? .3 : (R() - .5) * .012, rx: cae ? .12 : 0, des: R() });
  }
  for (let j = 0; j <= ncol; j++) fijo.caja('metal', x0 + j * PL, ALTO - .002, -LARGO / 2, .024, .02, LARGO, 0x9b9a8c); for (let i = 0; i * PL <= LARGO; i++) fijo.caja('metal', 0, ALTO - .002, -i * PL, ANCHO, .02, .024, 0x9b9a8c);
  fijo.caja('hormigon', 0, ALTO + .65, -LARGO / 2, ANCHO + .2, .05, LARGO, 0x444444); for (const s of [-1, 1]) fijo.caja('hormigon', s * (X + .06), ALTO + .32, -LARGO / 2, .05, .7, LARGO, 0x555555);
  // tuberías, conductos y cables
  fijo.tubo('metal', [[-.7, ALTO + .28, 0], [-.7, ALTO + .28, -LARGO]], .1, 0x8a8878, null, 14); fijo.tubo('metal', [[.35, ALTO + .4, 0], [.35, ALTO + .4, -LARGO]], .045, 0x7a3a2c, null, 10);
  for (const s of [0, .085]) fijo.tubo('metal', [[X - .06 - s, ALTO - .09, 0], [X - .06 - s, ALTO - .09, -LARGO]], .032, s ? 0x6a7a74 : 0x8a5f43, null, 12); for (let z = -1.5; z > -LARGO; z -= 2.6) fijo.caja('metal', X - .1, ALTO - .09, z, .19, .09, .03, 0x555b55);
  const cable = (x, z, l, dx, dz) => fijo.tubo('goma', [[x, ALTO + .3, z], [x + dx * .2, ALTO - l * .4, z + dz * .2], [x + dx * .6, ALTO - l * .9, z + dz * .5], [x + dx, ALTO - l, z + dz], [x + dx * 1.15, ALTO - l * .82, z + dz * 1.1]], .007, 0xffffff);
  cable(.6, -8, 1, .1, .1); cable(.65, -8.1, .7, -.12, .08); cable(-.9, -13.2, 1.15, .1, -.1); cable(.1, -17.8, .6, .2, 0);
  fijo.tubo('goma', [[-.6, ALTO + .2, -10.6], [-.5, ALTO - .35, -11], [-.3, ALTO - .45, -11.5], [-.1, ALTO + .2, -12]], .009, 0xffffff);
  // luminarias apagadas; la del fondo cuelga y parpadea
  const FLU = new THREE.Vector3(.05, 2.36, -21.4), lampara = (L, m4) => { L.caja('metal', 0, .04, 0, .3, .07, 1.28, 0xb5b5a4, { en: m4 }); for (const s of [-.07, .07]) L.caja('metal', s * 2.05, .0, 0, .01, .06, 1.28, 0xb5b5a4, { en: m4 }); };
  for (const z of [-2.7, -6.9, -11.1, -15.9, -27, -31]) { lampara(fijo, en(.05, ALTO - .05, z)); for (const s of [-.06, .06]) fijo.tubo('vidrio', [[.05 + s, ALTO - .055, z - .58], [.05 + s, ALTO - .055, z + .58]], .013, 0xffffff, null, 8); }
  const mF = en(FLU.x, FLU.y, FLU.z, 0, .17, .06); lampara(fijo, mF); fijo.tubo('goma', [[.05, 2.9, -22.0], [.05, 2.48, -21.95]], .005, 0xffffff); fijo.tubo('goma', [[.05, 2.9, -20.8], [.06, 2.32, -20.85]], .005, 0xffffff);
  const matTubo = new THREE.MeshStandardMaterial({ color: 0x223033, emissive: 0xcdeeff, emissiveIntensity: 0, roughness: .3 }); for (const s of [-.06, .06]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.18, 10).rotateX(Math.PI / 2), matTubo); t.applyMatrix4(mF.clone().multiply(en(s, -.012, 0))); raiz.add(t); }
  // rótulos de las puertas
  for (const [lado, z, txt] of rotulos) { const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .15, .34), lienzo(256, 112, (g, w, h) => { g.fillStyle = '#c9cdbd'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4a40'; g.fillRect(0, 0, w, 26); g.fillStyle = '#22302b'; g.font = '600 40px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.fillText(txt, w / 2, 82, w - 20); ensucia(g, w, h); })); m.position.set(lado * (X - .008), 1.6, z); if (lado > 0) m.rotation.y = Math.PI; m.receiveShadow = true; raiz.add(m); }
  // cartel colgante de la planta
  const cartel = lienzo(768, 160, () => {}), cg = new THREE.Mesh(new THREE.BoxGeometry(1.5, .31, .05), [mats.metal, mats.metal, mats.metal, mats.metal, cartel, cartel].map((m, i) => i < 4 ? new THREE.MeshStandardMaterial({ color: 0x333a36, roughness: .6 }) : m)); cg.position.set(-.1, 2.33, -4.3); cg.rotation.z = -.035; cg.castShadow = cg.receiveShadow = true; raiz.add(cg); fijo.tubo('cromo', [[-.7, 2.5, -4.3], [-.7, 2.75, -4.3]], .005); fijo.tubo('cromo', [[.5, 2.45, -4.3], [.5, 2.75, -4.3]], .005);
  // escombros y papeles
  for (let i = 0; i < 90; i++) { const c = i % 3, z = [-8.2, -13.3, -18.4][c] + (R() - .5) * 2.1, x = [.75, -.95, .85][c] + (R() - .5) * .8, s = .015 + R() * R() * .09; if (Math.abs(x) > X - .05) continue; fijo.caja(R() > .5 ? 'techo' : 'hormigon', x, s * .3, z, s * (1 + R()), s * .6, s * (1 + R()), 0xb0a898, { ry: R() * 6, rx: R() * .5, rz: R() * .4, des: R() }); }
  fijo.caja('techo', .82, .07, -8.4, .56, .02, .5, 0xffffff, { rx: .18, ry: .5, rz: .16 }); fijo.caja('techo', -.95, .1, -13.2, .5, .02, .58, 0xffffff, { rx: -.1, ry: 1.2, rz: .3 });
  const mPap = lienzo(128, 180, (g, w, h) => { g.fillStyle = '#b9b39c'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4a44'; for (let y = 22; y < h - 14; y += 9) g.fillRect(12, y, 40 + Math.random() * 62, 2.5); g.fillRect(12, 10, 60, 5); ensucia(g, w, h, 26); }); mPap.side = THREE.DoubleSide; const gp = new THREE.PlaneGeometry(.21, .297, 4, 5); { const p = gp.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .02 * Math.pow(Math.abs(p.getX(i) + p.getY(i)) * 4, 2)); gp.computeVertexNormals(); gp.rotateX(-Math.PI / 2); }
  const pap = new THREE.InstancedMesh(gp, mPap, 34), mm = new THREE.Matrix4(); for (let i = 0; i < 34; i++) { mm.copy(en((R() - .5) * 2.4, .006 + R() * .004, -1.2 - R() * 24, R() * 6.3)); pap.setMatrixAt(i, mm); } pap.receiveShadow = true; pap.frustumCulled = false; raiz.add(pap);
  // armario del extintor
  fijo.caja('metal', -X + .08, 1.25, -5.4, .16, .62, .34, 0x571a14); fijo.caja('vidrio', -X + .163, 1.27, -5.4, .006, .48, .24);
  fijo.malla(raiz);
  // decorado que cambia de una planta a otra
  const variantes = [
    L => { camilla(L, en(.93, 0, -6.9, .07), true); gotero(L, en(1.1, 0, -5.75, 1)); sillaRuedas(L, en(-.85, 0, -10.2, 2.2)); },
    L => { sillas(L, en(-1.1, 0, -9.4, Math.PI / 2), 3); camilla(L, en(-.93, 0, -14.6, -.14), false); gotero(L, en(1.05, 0, -3.6, .4)); },
    L => { sillaRuedas(L, en(.75, 0, -7.3, -.7)); camilla(L, en(.88, 0, -12.4, .22), true); gotero(L, en(-1.0, .22, -5.0, .1, 1.45, 0)); },
    L => { sillas(L, en(1.12, 0, -8.2, -Math.PI / 2), 3); sillaRuedas(L, en(-.3, 0, -17.5, .15)); camilla(L, en(-.95, 0, -10.2, .06), true); },
  ].map(f => { const L = new Lote(mats), g = new THREE.Group(); f(L); L.malla(g); g.visible = false; raiz.add(g); return g; });
  // choques: x, z, medio ancho, medio largo
  const choques = [[[.93, -6.9, .4, 1], [1.1, -5.75, .22, .22], [-.85, -10.2, .4, .4]], [[-1.1, -9.9, .3, .9], [-.93, -14.6, .45, 1.05], [1.05, -3.6, .22, .22]], [[.75, -7.3, .42, .42], [.88, -12.4, .48, 1.05], [-1.0, -4.3, .2, .9]], [[1.12, -7.7, .3, .9], [-.3, -17.5, .4, .45], [-.95, -10.2, .4, 1]]];
  return { raiz, suelos, variantes, choques, cartel, matTubo, FLU };
}

export function crearAscensor(mats) {
  const raiz = new THREE.Group(), L = new Lote(mats), { x0, x1, alto } = HUECO, W = 1.2, F = 2.6, A = 2.45, cx = (x0 + x1) / 2;
  // frente hacia el pasillo
  const X = ANCHO / 2; const frente = (a, b, c, d) => { const g = new THREE.PlaneGeometry(b - a, d - c); g.rotateY(Math.PI); L.mete('pared', g, en((a + b) / 2, (c + d) / 2, -.1), 0xffffff, true); }; frente(-X, x0, 0, ALTO); frente(x1, X, 0, ALTO); frente(x0, x1, alto, ALTO);
  for (const x of [x0 - .03, x1 + .03]) L.caja('acero', x, alto / 2 + .03, -.02, .06, alto + .06, .22); L.caja('acero', cx, alto + .03, -.02, x1 - x0, .06, .22);
  // cabina: paneles de acero con molduras
  for (const s of [-1, 1]) { L.caja('acero', s * (W + .03), A / 2, F / 2 + .1, .06, A, F, 0xc9c4b8); for (let i = 0; i < 4; i++) for (const [y, h] of [[.5, .72], [1.62, 1.2]]) L.caja('acero', s * (W - .006), y, .55 + i * .6, .014, h, .52, 0xffffff); L.tubo('cromo', [[s * (W - .07), .95, .35], [s * (W - .07), .95, 2.45]], .018, 0xffffff, null, 10); for (const z of [.5, 1.4, 2.3]) L.tubo('cromo', [[s * W, .95, z], [s * (W - .07), .95, z]], .01); }
  L.caja('acero', 0, A / 2, F + .1, W * 2, A, .06, 0xc9c4b8); for (let i = 0; i < 4; i++) for (const [y, h] of [[.5, .72], [1.62, 1.2]]) L.caja('acero', -.9 + i * .6, y, F + .064, .52, h, .014); L.tubo('cromo', [[-1, .95, F], [1, .95, F]], .018, 0xffffff, null, 10);
  L.caja('metal', 0, A + .03, F / 2 + .1, W * 2, .06, F, 0x6b6a60); L.caja('metal', 0, A - .02, 1.3, 1.3, .05, .5, 0xa09d8c); L.caja('vidrio', 0, A - .05, 1.3, 1.1, .012, .36);
  for (const [a, b] of [[-W, x0], [x1, W]]) L.caja('acero', (a + b) / 2, A / 2, .16, b - a, A, .08, 0xb7a88e); L.caja('acero', cx, (alto + A) / 2, .16, x1 - x0, A - alto, .08, 0xb7a88e);
  L.malla(raiz);
  const LS = new Lote(mats), suelo = new THREE.Group(); LS.caja('metal', 0, -.02, F / 2 + .1, W * 2, .04, F, 0x35332f); for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) LS.caja('acero', -1.12 + j * .172 + (i % 2) * .086, .001, .22 + i * .092, .07, .006, .014, 0x8a8578, { ry: i % 2 ? .78 : -.78 }); LS.caja('acero', cx, -.008, .02, x1 - x0, .02, .28); for (const z of [-.04, .0, .04]) LS.caja('goma', cx, .003, z, x1 - x0, .002, .012); LS.malla(suelo); raiz.add(suelo);
  // puertas correderas
  const hojas = [-1, 1].map(s => { const g = new THREE.Group(), H = new Lote(mats), w = (x1 - x0) / 2; H.caja('acero', 0, alto / 2, 0, w, alto, .035, 0xb5a68c); for (const z of [-.02, .02]) { H.caja('acero', 0, .5, z, w - .16, .7, .012); H.caja('acero', -s * 0, 1.95, z, w - .16, .3, .012); H.caja('vidrio', 0, 1.35, z * 1.02, .3, .7, .008); for (const q of [-.165, .165]) H.caja('metal', q, 1.35, z * 1.1, .03, .76, .012, 0x4a4238); for (const q of [-.365, .365]) H.caja('metal', 0, 1.35 + q, z * 1.1, .3, .03, .012, 0x4a4238); } H.caja('goma', -s * (w / 2 - .006), alto / 2, 0, .014, alto, .04); H.malla(g); raiz.add(g); return { g, cerrada: cx + s * w / 2, abierta: cx + s * w * 1.5 }; });
  // cuadro de mandos, a la derecha de la puerta y mirando hacia dentro
  const px = (x1 + W) / 2, panel = new THREE.Group(); panel.position.set(px, 0, .205); raiz.add(panel);
  const P = new Lote(mats); P.caja('metal', 0, 1.42, 0, .44, 1.14, .02, 0x2b1d18); for (const x of [-.21, .21]) for (const y of [.88, 1.96]) P.mete('cromo', new THREE.SphereGeometry(.011, 8, 6), en(x * .95, y, .012)); P.mete('cromo', new THREE.TorusGeometry(.118, .016, 10, 36), en(0, 1.24, .012)); for (let i = 0; i < 6; i++) P.caja('goma', 0, .96 + i * .018, .011, .2, .006, .004); P.malla(panel);
  const matPant = lienzo(256, 160, () => {}, 1.5), pant = new THREE.Mesh(new THREE.PlaneGeometry(.32, .2), matPant); pant.position.set(0, 1.82, .013); panel.add(pant);
  const matBot = lienzo(256, 256, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2); d.addColorStop(0, '#ff3a26'); d.addColorStop(.75, '#c41208'); d.addColorStop(1, '#500400'); g.fillStyle = d; g.fillRect(0, 0, w, w); g.fillStyle = '#ffe3d8'; g.font = '700 50px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.fillText('CERRAR', w / 2, 178); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(w / 2 + s * 12, 98); g.lineTo(w / 2 + s * 50, 70); g.lineTo(w / 2 + s * 50, 126); } g.fill(); }, 1.6);
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(.1, .108, .035, 36).rotateX(Math.PI / 2), [new THREE.MeshStandardMaterial({ color: 0x400500, emissive: 0x500500, roughness: .3 }), matBot, matBot]); boton.geometry.computeBoundingSphere(); { const u = boton.geometry.attributes.uv, p = boton.geometry.attributes.position, n = boton.geometry.attributes.normal; for (let i = 0; i < u.count; i++) if (n.getZ(i) > .9) u.setXY(i, p.getX(i) / .2 + .5, p.getY(i) / .2 + .5); } boton.position.set(0, 1.24, .025); panel.add(boton);
  const testigos = [], gT = new THREE.CylinderGeometry(.014, .014, .012, 14).rotateX(Math.PI / 2); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(gT, new THREE.MeshStandardMaterial({ color: 0x2c2a26, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .35 })); m.position.set(-.13 + (i % 5) * .065, 1.62 - (i / 5 | 0) * .065, .014); panel.add(m); testigos.push(m.material); }
  let ab = 0; const abre = v => { ab = v; for (const h of hojas) h.g.position.set(h.cerrada + (h.abierta - h.cerrada) * v, 0, .045); }; abre(0);
  return { raiz, suelo, hojas, abre, get abierto() { return ab; }, boton, matBot, matPant, testigos, panelX: px };
}
