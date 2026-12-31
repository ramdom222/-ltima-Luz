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
  // Madera barnizada: la veta corre a lo largo de V
  madera: {
    metros: [1, 2],
    px: [1024, 2048],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float o=fbm(uv,vec2(5,2),6), f=fbm(uv,vec2(90,4),5), g=fbm(uv+.3,vec2(240,16),3);
  float v=sin((uv.x*9.+o*2.6)*6.2831)*.5+.5; v=mix(v,f,.55); vec3 a=rgb(66.,33.,17.), b=rgb(122.,68.,36.); s.c=mix(a,b,v)*(.72+.5*g); s.c*=1.-.35*ss(.6,.75,fbm(uv+.6,vec2(3,2),6));
  s.h=.0008*g+.0004*v; s.r=.3+.25*g+.12*o; s.m=0.; return s; }`,
  },
  parquet: {
    metros: [1.8, 1.8],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 m=uv*6., q=floor(m), f=fract(m); bool h=mod(q.x+q.y,2.)<.5; vec2 t=h?f:f.yx; float tab=floor(t.y*4.), ty=fract(t.y*4.); float id=h21(q*7.+tab+3.);
  vec2 k=h?uv:uv.yx; float ve=fbm(k+id*.37,vec2(6,120),5), fi=fbm(k+id*.61,vec2(18,260),3); vec3 c=mix(rgb(92.,52.,28.),rgb(150.,92.,50.),id*.7+.3*ve); s.c=c*(.6+.55*fi+.2*ve);
  float j=min(min(ty,1.-ty)*.075,min(t.x,1.-t.x)*.3); float ju=1.-ss(.0008,.0028,j); s.c*=1.-.8*ju; float us=fbm(uv,vec2(4,4),6); s.h=.002*ss(.0,.005,j)+.0005*fi; s.r=.26+.3*us+.15*fi+.4*ju; s.m=0.; return s; }`,
  },
  // Papel pintado de damasco
  damasco: {
    metros: [1.2, 1.2],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
float pet(vec2 p,float a,float l,float w){ float c=cos(a),s=sin(a); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); p.y-=l; p.x/=w*(1.-.5*p.y/l); return length(vec2(p.x,p.y/l))-1.; }
float motivo(vec2 p){ p.x=abs(p.x); float d=pet(p,0.,.11,.05); d=min(d,pet(p-vec2(0.,-.02),-.75,.085,.034)); d=min(d,pet(p-vec2(0.,-.06),-1.45,.075,.028)); d=min(d,pet(p-vec2(0.,-.1),-2.2,.06,.024)); d=min(d,abs(length(p-vec2(0.,.02))-.2)/.012-1.); d=min(d,length(p-vec2(0.,-.17))/.028-1.); return d; }
S sup(vec2 uv){ S s; vec2 g=uv*2.; vec2 a=fract(g)-.5, b=fract(g+.5)-.5; float d=min(motivo(a),motivo(b)); float m=1.-ss(-.08,.08,d); float t=fbm(uv,vec2(180,180),3), l=fbm(uv,vec2(4,4),6), raya=fbm(uv,vec2(300,3),2);
  vec3 f=rgb(150.,146.,142.), o=rgb(214.,204.,186.); s.c=mix(f,o,m*.85)*(.75+.35*t+.12*raya); s.c*=1.-.4*ss(.55,.75,l); s.h=.0006*m+.0003*t; s.r=mix(.86,.5,m)+.1*l; s.m=0.; return s; }`,
  },
  piedra: {
    metros: [2, 2],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(4,4),7), g2=fbm(uv+.4,vec2(40,40),5), g3=fbm(uv,vec2(170,170),3); vec2 w=(vec2(g1,fbm(uv+.7,vec2(4,4),6))-.5)*.05; vec2 b=(uv+w)*vec2(4.,6.); b.x+=.5*mod(floor(b.y),2.)+.0; vec2 i=mod(floor(b),vec2(4.,6.)), f=fract(b); float id=h21(i+5.);
  vec2 e=min(f,1.-f)*vec2(.5,.333); float d=min(e.x,e.y)+.012*(g2-.5); float ju=1.-ss(.008,.03,d); s.c=mix(rgb(84.,78.,70.),rgb(122.,112.,98.),id)*(.5+.7*g2+.25*g3); s.c=mix(s.c,rgb(48.,44.,38.)*(.6+.8*g3),ju); s.c=mix(s.c,rgb(40.,46.,34.),.45*ss(.52,.7,g1));
  s.h=.016*ss(.0,.045,d)*(.7+.5*id)+.006*g2+.002*g3; s.r=.8+.15*g3-.25*ss(.5,.7,g1); s.m=0.; return s; }`,
  },
  losa: {
    metros: [2, 2],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float g1=fbm(uv,vec2(4,4),7), g2=fbm(uv+.4,vec2(50,50),5); vec2 b=uv*4., i=floor(b), f=fract(b), e=min(f,1.-f)*.5; float d=min(e.x,e.y), ju=1.-ss(.003,.009,d), id=h21(mod(i,4.)); s.c=mix(rgb(70.,66.,60.),rgb(104.,97.,86.),id)*(.55+.5*g2+.2*g1); s.c*=1.-.6*ju; s.h=.005*ss(0.,.014,d)+.002*g2; s.r=.55+.3*g2-.25*ss(.5,.68,g1); s.m=0.; return s; }`,
  },
  damero: {
    metros: [1.6, 1.6],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 b=uv*4., i=floor(b), f=fract(b), e=min(f,1.-f)*.4; float d=min(e.x,e.y), g=fbm(uv,vec2(5,5),7), v=fbm(uv+.2,vec2(30,30),5), ju=1.-ss(.0015,.004,d); float n=mod(i.x+i.y,2.); float vet=1.-ss(0.,.05,abs(fbm(uv+h21(i),vec2(7,7),6)-.5)); s.c=n<.5?rgb(196.,186.,166.)*(.8+.25*v)-vet*.12:rgb(30.,27.,26.)*(.8+.6*v)+vet*.03; s.c*=1.-.6*ju; s.c*=.75+.4*g; s.h=.002*ss(0.,.005,d); s.r=.18+.3*g+.5*ju; s.m=0.; return s; }`,
  },
  azulejo: {
    metros: [1.2, 1.2],
    px: [1024, 1024],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 b=uv*vec2(8.,16.); b.x+=.5*mod(floor(b.y),2.); vec2 i=mod(floor(b),vec2(8.,16.)), f=fract(b), e=min(f,1.-f)*vec2(.15,.075); float d=min(e.x,e.y), id=h21(i+2.), ju=1.-ss(.001,.003,d), g=fbm(uv,vec2(5,5),7); s.c=mix(rgb(168.,170.,150.),rgb(198.,196.,176.),id)*(.8+.25*g); s.c=mix(s.c,rgb(80.,70.,54.),ju); s.h=.003*ss(0.,.007,d)+.001*id; s.r=.14+.2*g+.6*ju; s.m=0.; return s; }`,
  },
  yeso: {
    metros: [2, 2],
    px: [512, 512],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float a=fbm(uv,vec2(4,4),7), b=fbm(uv,vec2(60,60),4); s.c=rgb(170.,156.,132.)*(.68+.3*a+.16*b); s.h=.001*b; s.r=.92; s.m=0.; return s; }`,
  },
  tela: {
    metros: [0.5, 0.5],
    px: [512, 512],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec2 f=fract(uv*90.); float h=mod(floor(uv.x*90.)+floor(uv.y*90.),2.)<.5?sin(f.x*3.14):sin(f.y*3.14); float a=fbm(uv,vec2(4,4),6), b=fbm(uv,vec2(90,90),3); s.c=vec3(.78+.3*a)*(.7+.3*h)*(.8+.3*b); s.h=.0004*h; s.r=.92; s.m=0.; return s; }`,
  },
  cuero: {
    metros: [0.5, 0.5],
    px: [512, 512],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; vec3 c=celdas(uv,vec2(56,56)); float e=ss(0.,.25,c.y-c.x), a=fbm(uv,vec2(4,4),6); s.c=vec3(.75+.35*a)*(.72+.28*e); s.h=.0005*e; s.r=.36+.3*a; s.m=0.; return s; }`,
  },
  metal: {
    metros: [0.8, 0.8],
    px: [512, 512],
    fuerza: 1,
    glsl: /* glsl */ `
S sup(vec2 uv){ S s; float a=fbm(uv,vec2(5,5),7), b=fbm(uv,vec2(50,50),4), r=fbm(uv,vec2(4,200),3); float p=ss(.5,.72,a*.7+b*.3); s.c=mix(vec3(.95),vec3(.42,.38,.33),p)*(.8+.25*b); s.h=.0004*b+.0002*r; s.r=.24+.3*a+.4*p; s.m=1.-.35*p; return s; }`,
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
