// Texturas PBR hechas por la propia tarjeta gráfica al arrancar (no hay ninguna imagen descargada).
// De cada superficie salen tres mapas: color, normales y "orm" (R oclusión, G rugosidad, B metal, A altura).
import * as THREE from '../three.module.min.js';

const RUIDO = /* glsl */ `
precision highp float; precision highp int;
in vec2 vUv; out vec4 sal;
uniform sampler2D tAltura; uniform vec2 uMetros, uTexel; uniform float uFuerza;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x), mix(h21(vec2(a.x,b.y)),h21(b),f.x), f.y); }
// ruido fractal que encaja consigo mismo al repetirse
float fbm(vec2 uv, vec2 k, int oct){ float s=0., a=.5, n=0.; for(int i=0;i<8;i++){ if(i>=oct) break;
  s+=a*vn(uv*k+float(i)*17., k); n+=a; a*=.52; k*=2.; } return s/n; }
vec3 celdas(vec2 uv, vec2 k){ vec2 p=uv*k, i=floor(p), f=fract(p); float a=9., b=9., id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), c=mod(i+g,k), o=h22(c+7.3); float d=length(g+o-f);
    if(d<a){ b=a; a=d; id=h21(c+2.1);} else if(d<b) b=d; } return vec3(a,b,id); }
float grietas(vec2 uv, vec2 k, float ancho){ vec2 w=(vec2(fbm(uv,k*2.,4),fbm(uv+.37,k*2.,4))-.5)*.9/k; vec3 c=celdas(uv+w,k); return 1.-smoothstep(0.,ancho,c.y-c.x); }
#define ss smoothstep
struct S { vec3 c; float h, r, m; };   // color lineal, altura en metros, rugosidad, metal
vec3 rgb(float r,float g,float b){ return pow(vec3(r,g,b)/255., vec3(2.2)); }
`;

const SUPERFICIES = {
  // Pared: azulejo hasta 1,40 m, pintura desconchada encima, regueros, óxido y moho
  pared: {
    metros: [4, 2.7],
    px: [2048, 2048],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 m=uv*uMetros; float zocalo=1.4;
  float g1=fbm(uv,vec2(5,4),7), g2=fbm(uv+.5,vec2(24,16),6), g3=fbm(uv+.2,vec2(160,108),4);
  float escurre=fbm(uv,vec2(90,2),4), escurre2=fbm(uv+.3,vec2(38,3),5);
  if(m.y<zocalo){
    vec2 q=m/.2, id=floor(q), f=fract(q); float az=h21(id+3.); vec2 e2=min(f,1.-f)*.2; float e=min(e2.x,e2.y);
    float junta=1.-ss(.0015,.0035,e), bisel=ss(.001,.010,e);
    vec2 inc=(h22(id)-.5)*.0035;
    s.h=.006*bisel+dot(f-.5,inc)+.0003*g2;
    vec3 base=mix(rgb(176.,190.,178.),rgb(150.,172.,160.),az*.8); base*=.86+.22*g2;
    s.c=base; s.r=.16+.2*g2+.12*g1; s.m=0.;
    float cra=grietas(uv+az*.13,vec2(9,6),.035)*step(.62,h21(id+11.))*ss(.42,.6,g1);
    s.h-=cra*.002; s.c*=1.-.75*cra; s.r+=cra*.4;
    float suelto=step(.935,h21(id+41.)+.10*ss(.5,.7,g1)); float borde=ss(.0,.012,e+.012*(g3-.5));
    float hueco=suelto*borde; vec3 mort=rgb(118.,106.,92.)*(.55+.8*g3);
    s.c=mix(s.c,mort,hueco); s.r=mix(s.r,.95,hueco); s.h=mix(s.h,-.008+.005*g3+.003*sin(m.y*420.),hueco);
    s.c=mix(s.c,rgb(58.,52.,42.)*(.6+.6*g3),junta*(1.-hueco)); s.r=mix(s.r,.95,junta);
    float mugre=ss(.45,.0,m.y+.25*(g1-.5))*.85+.55*ss(.52,.72,g1*.6+escurre2*.4)+.35*(1.-ss(.0,.02,e));
    mugre=clamp(mugre*(.45+g2),0.,1.);
    s.c=mix(s.c,rgb(52.,44.,30.)*(.5+g3),mugre*.82); s.r=mix(s.r,.8,mugre*.7);
  } else {
    float y=(m.y-zocalo)/1.3;
    float n=fbm(uv+.11,vec2(6,5),7)*.62+g2*.38; float umbral=.555-.085*y*y-.05*ss(.12,.0,y);
    float pel=ss(umbral,umbral+.006,n), labio=ss(umbral-.022,umbral,n)*(1.-pel), hondo=ss(umbral+.085,umbral+.10,n);
    vec3 pint=mix(rgb(142.,156.,140.),rgb(168.,172.,150.),g1); pint*=.82+.3*g2;
    s.c=pint; s.h=.0025+.0010*g2+.0005*g3+labio*.0032; s.r=.48+.22*g2; s.m=0.;
    vec3 yeso=mix(rgb(150.,138.,118.),rgb(112.,100.,84.),g2)*(.7+.5*g3);
    s.c=mix(s.c,yeso,pel); s.h=mix(s.h,.0004*g3,pel); s.r=mix(s.r,.93,pel);
    // debajo del yeso, ladrillo
    vec2 lb=vec2(m.x/.25,m.y/.075); lb.x+=.5*mod(floor(lb.y),2.); vec2 li=floor(lb), lf=fract(lb); vec2 le=min(lf,1.-lf)*vec2(.25,.075);
    float jl=1.-ss(.004,.008,min(le.x,le.y)+.004*(g3-.5)); vec3 lad=mix(rgb(112.,62.,44.),rgb(78.,42.,32.),h21(mod(li,vec2(16,99))))*(.6+.7*g3);
    s.c=mix(s.c,mix(lad,rgb(104.,96.,84.)*(.5+.5*g3),jl),hondo); s.h=mix(s.h,-.012-.006*jl+.003*g3,hondo);
    float cra=grietas(uv+.07,vec2(4,3),.018)*ss(.45,.62,g1); s.h-=.003*cra*(1.-pel); s.c*=1.-.7*cra;
    float moho=ss(.56,.74,fbm(uv+.77,vec2(9,7),7)+.20*ss(.6,1.,y)-.03); s.c=mix(s.c,rgb(30.,34.,24.)*(.5+g3),moho*.88); s.r=mix(s.r,.95,moho);
    // moldura
    float mol=ss(.055,.05,m.y-zocalo); s.c=mix(s.c,rgb(52.,78.,66.)*(.55+.6*g2),mol); s.h=mix(s.h,.014-.4*pow(abs(m.y-zocalo-.027)*.9,1.),mol); s.r=mix(s.r,.42,mol);
  }
  // regueros de agua sucia y óxido que caen desde el techo
  float reg=ss(.56,.78,escurre)*ss(.25,.75,escurre2)*ss(.1,1.6,m.y); s.c=mix(s.c,rgb(64.,46.,26.)*(.55+.5*g3),reg*.8); s.r=mix(s.r,.27,reg*.6);
  float ox=ss(.68,.8,escurre)*ss(.52,.66,g1); s.c=mix(s.c,rgb(110.,52.,20.),ox*.6);
  return s; }`,
    fuerza: 1.5,
  },

  suelo: {
    metros: [4, 4],
    px: [2048, 2048],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 m=uv*uMetros, q=m/.4, id=floor(q), f=fract(q); vec2 e2=min(f,1.-f)*.4; float e=min(e2.x,e2.y);
  float g1=fbm(uv,vec2(5),7), g2=fbm(uv+.4,vec2(28),6), g3=fbm(uv+.1,vec2(170),4), az=h21(id+5.);
  float par=mod(id.x+id.y,2.);
  vec3 a=mix(rgb(160.,158.,140.),rgb(138.,140.,124.),az), b=mix(rgb(62.,84.,76.),rgb(50.,68.,64.),az);
  s.c=mix(a,b,par)*(.78+.4*g2); vec3 veta=celdas(uv,vec2(300)); s.c*=.88+.24*veta.z;
  float junta=1.-ss(.0008,.0025,e); vec2 inc=(h22(id+1.)-.5)*.006;
  s.h=.012+dot(f-.5,inc)-.0032*junta+.0006*g2+.004*g1; s.r=.30+.28*g2; s.m=0.;
  float ray=ss(.80,.9,fbm(uv+.6,vec2(6,240),3))+ss(.82,.9,fbm(uv+.1,vec2(260,8),3)); s.r+=ray*.2; s.c*=1.-.14*ray;
  float cra=grietas(uv+.21,vec2(6),.028)*ss(.44,.6,g1); s.h-=cra*.004; s.c*=1.-.75*cra; s.r+=.3*cra;
  float roto=ss(.88,.89,h21(id+23.)+.10*ss(.45,.65,g1)-.0*e); float bo=ss(.0,.03,e+.05*(g2-.5)); roto*=bo;
  vec3 horm=rgb(98.,92.,82.)*(.5+.8*g3); s.c=mix(s.c,horm,roto); s.h=mix(s.h,.002+.004*g3,roto); s.r=mix(s.r,.92,roto);
  float mug=clamp(ss(.42,.75,g1)*.85+(1.-ss(.0,.035,e))*.45,0.,1.)*(.4+.8*g2); s.c=mix(s.c,rgb(46.,38.,26.)*(.5+.8*g3),mug*.9); s.r=mix(s.r,.82,mug*.75);
  return s; }`,
    fuerza: 1.4,
  },

  techo: {
    metros: [2.4, 2.4],
    px: [1024, 1024],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(4),6), g2=fbm(uv+.3,vec2(20),5), g3=fbm(uv,vec2(140),3);
  vec3 c=celdas(uv,vec2(130)); float poro=(1.-ss(.12,.3,c.x))*step(.35,c.z); vec3 c2=celdas(uv*vec2(1,1),vec2(60,34)); float fis=(1.-ss(.05,.22,c2.x+.3*(g3-.5)))*step(.4,c2.z);
  s.c=rgb(168.,162.,146.)*(.75+.35*g2); s.h=.002*g3-.0035*max(poro,fis); s.r=.94; s.m=0.; s.c*=1.-.6*max(poro,fis);
  float man=fbm(uv+.6,vec2(3),6); float an=ss(.52,.56,man), aro=an*(1.-ss(.56,.62,man)); s.c=mix(s.c,rgb(112.,84.,48.)*(.7+.4*g2),an*.55+aro*.4);
  float moho=ss(.6,.75,fbm(uv+.15,vec2(7),6)); s.c=mix(s.c,rgb(34.,34.,26.),moho*.8); return s; }`,
    fuerza: 1.6,
  },

  // Metal pintado: la pintura es blanca y se tiñe con el color del material
  metal: {
    metros: [2, 2],
    px: [1024, 1024],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(5),7), g2=fbm(uv+.3,vec2(26),6), g3=fbm(uv,vec2(180),3);
  float n=g1*.6+g2*.4; float pel=ss(.585,.592,n), labio=ss(.565,.585,n)*(1.-pel);
  s.c=vec3(.62)*(.75+.4*g2); s.h=.0012+.0003*g2+.0007*labio+.00012*g3; s.r=.34+.3*g2; s.m=0.;
  vec3 ox=mix(rgb(120.,58.,26.),rgb(58.,30.,18.),g2)*(.55+.9*g3);
  s.c=mix(s.c,ox*1.4,pel); s.h=mix(s.h,.0009*g3,pel); s.r=mix(s.r,.9,pel); s.m=mix(s.m,.25,pel);
  float reg=ss(.55,.8,fbm(uv+.2,vec2(60,2),4))*ss(.4,.65,g1); s.c=mix(s.c,rgb(98.,54.,26.),reg*.6); s.r=mix(s.r,.7,reg*.5);
  float mug=ss(.45,.8,fbm(uv+.8,vec2(8),6)); s.c*=1.-.65*mug; s.r=mix(s.r,.85,mug*.6); return s; }`,
    fuerza: 1.6,
  },

  acero: {
    metros: [1.5, 1.5],
    px: [1024, 1024],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(4),6), g2=fbm(uv+.3,vec2(22),6), cep=fbm(uv,vec2(3,420),3), g3=fbm(uv,vec2(200),2);
  s.c=vec3(.46,.45,.43)*(.8+.3*cep); s.h=.0002*cep; s.r=.30+.16*cep+.18*g2; s.m=1.;
  float ray=ss(.8,.86,fbm(uv+.2,vec2(200,5),3))+ss(.82,.88,fbm(uv+.7,vec2(9,150),3)); s.h-=.0003*ray; s.r+=.12*ray;
  float ox=ss(.55,.68,g1*.55+g2*.45); s.c=mix(s.c,mix(rgb(104.,56.,28.),rgb(50.,30.,20.),g3),ox); s.r=mix(s.r,.88,ox); s.m=mix(s.m,.15,ox); s.h+=.0006*ox*g3;
  float mug=ss(.45,.75,fbm(uv+.5,vec2(6),6)); s.c*=1.-.6*mug; s.r=mix(s.r,.8,mug*.6); s.m=mix(s.m,.5,mug*.5); return s; }`,
    fuerza: 1.5,
  },

  tela: {
    metros: [0.5, 0.5],
    px: [512, 512],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 q=uv*150.; float a=sin(q.x*6.2831), b=sin(q.y*6.2831), t=mod(floor(q.x)+floor(q.y),2.); float g=fbm(uv,vec2(6),6), g3=fbm(uv,vec2(60),4);
  s.h=.0006*mix(abs(a),abs(b),t)+.004*g; s.c=vec3(.6)*(.7+.4*g3)*(.85+.15*mix(abs(a),abs(b),t)); s.r=.95; s.m=0.;
  float man=ss(.52,.66,fbm(uv+.4,vec2(3),6)); s.c=mix(s.c,rgb(84.,62.,36.),man*.6); return s; }`,
    fuerza: 1,
  },

  hormigon: {
    metros: [2, 2],
    px: [512, 512],
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(5),7), g3=fbm(uv,vec2(60),4); float c=grietas(uv,vec2(4),.03);
  s.h=.01*g1+.004*g3-.006*c; s.c=rgb(112.,106.,96.)*(.45+.4*g1+.4*g3)*(1.-.6*c); s.r=.95; s.m=0.; return s; }`,
    fuerza: 1.5,
  },
};

export function crearTexturas(renderer, escala, aniso) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  tri.frustumCulled = false;
  const escena = new THREE.Scene();
  escena.add(tri);
  const vert = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const blanco = (w, h, tipo, espacio, mip) =>
    new THREE.WebGLRenderTarget(w, h, {
      type: tipo,
      colorSpace: espacio,
      depthBuffer: false,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      generateMipmaps: mip,
      minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      anisotropy: aniso,
    });
  const salida = {};
  const pasos = Object.entries(SUPERFICIES).map(([nombre, d]) => () => {
    const w = Math.max(256, (d.px[0] * escala) | 0);
    const h = Math.max(256, (d.px[1] * escala) | 0);
    const uni = {
      uMetros: { value: new THREE.Vector2(...d.metros) },
      uTexel: { value: new THREE.Vector2(1 / w, 1 / h) },
      uFuerza: { value: d.fuerza },
      tAltura: { value: null },
    };
    const pinta = (cuerpo, rt, con) => {
      const mat = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: uni,
        vertexShader: vert,
        fragmentShader: RUIDO + (con ? d.glsl : '') + cuerpo,
        depthTest: false,
        depthWrite: false,
      });
      tri.material = mat;
      renderer.setRenderTarget(rt);
      renderer.render(escena, cam);
      mat.dispose();
    };
    const alt = blanco(w, h, THREE.HalfFloatType, THREE.NoColorSpace, false);
    const color = blanco(w, h, THREE.UnsignedByteType, THREE.SRGBColorSpace, true);
    const orm = blanco(w, h, THREE.UnsignedByteType, THREE.NoColorSpace, true);
    const normal = blanco(w, h, THREE.UnsignedByteType, THREE.NoColorSpace, true);
    // la altura va en centímetros para aprovechar la precisión de 16 bits
    pinta('void main(){ S s=sup(vUv); sal=vec4(s.h*100.,s.r,s.m,1.); }', alt, true);
    uni.tAltura.value = alt.texture;
    pinta('void main(){ S s=sup(vUv); sal=vec4(clamp(s.c,0.,1.),1.); }', color, true);
    pinta(
      `void main(){ vec4 a=texture(tAltura,vUv); float o=0.; for(int i=0;i<16;i++){ float t=float(i)*2.4, r=(1.+float(i))*1.1; o+=clamp((texture(tAltura,vUv+vec2(cos(t),sin(t))*r*uTexel).r-a.r)*2.2,0.,1.);} 
      sal=vec4(1.-clamp(o/16.*2.5,0.,.85),clamp(a.g,.03,1.),a.b,clamp(a.r/2.,0.,1.)); }`,
      orm,
    );
    pinta(
      `void main(){ vec2 d=uTexel; float x=texture(tAltura,vUv+vec2(d.x,0)).r-texture(tAltura,vUv-vec2(d.x,0)).r, y=texture(tAltura,vUv+vec2(0,d.y)).r-texture(tAltura,vUv-vec2(0,d.y)).r;
      vec2 g=vec2(x,y)*.01/(2.*d*uMetros)*uFuerza; g=clamp(g,-2.5,2.5); sal=vec4(normalize(vec3(-g,1.))*.5+.5,1.); }`,
      normal,
    );
    uni.tAltura.value = null;
    alt.dispose();
    renderer.setRenderTarget(null);
    salida[nombre] = { map: color.texture, normalMap: normal.texture, orm: orm.texture, metros: d.metros };
  });
  return { pasos, salida };
}

// Ruido 3D que comparten la niebla, los charcos y el desgaste de las paredes
export function ruido3D(n = 32) {
  const base = new Float32Array(n * n * n);
  let s = 1234567;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < base.length; i++) base[i] = rnd();
  const d = new Uint8Array(n * n * n * 4);
  const at = (x, y, z) => base[((z % n) * n + (y % n)) * n + (x % n)];
  const lee = (x, y, z, k) => {
    // ruido con celdas de k vóxeles
    const X = x / k;
    const Y = y / k;
    const Z = z / k;
    const i = X | 0;
    const j = Y | 0;
    const l = Z | 0;
    const m = n / k;
    let r = 0;
    const s = t => t * t * (3 - 2 * t);
    const fx = s(X - i);
    const fy = s(Y - j);
    const fz = s(Z - l);
    for (let c = 0; c < 8; c++) {
      const a = c & 1;
      const b = (c >> 1) & 1;
      const e = c >> 2;
      r += at((i + a) % m, (j + b) % m, (l + e) % m) * (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (e ? fz : 1 - fz);
    }
    return r;
  };
  let p = 0;
  for (let z = 0; z < n; z++) {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const a = lee(x, y, z, 8);
        const b = lee(x, y, z, 4);
        const c = lee(x, y, z, 2);
        const e = at(x, y, z);
        d[p++] = 255 * (a * 0.55 + b * 0.28 + c * 0.17);
        d[p++] = 255 * (b * 0.55 + c * 0.3 + e * 0.15);
        d[p++] = 255 * (c * 0.6 + e * 0.4);
        d[p++] = 255 * e;
      }
    }
  }
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
