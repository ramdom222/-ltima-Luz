// Tubería de imagen: reflejo de los charcos, escena en HDR, oclusión ambiental, niebla volumétrica, bloom y ACES Filmic.
import * as THREE from '../three.module.min.js';

// Sombras suaves de contacto (PCSS): nítidas junto al objeto y difusas al alejarse, como con una linterna de verdad.
export function instalarSombras(muestras) {
  const c = THREE.ShaderChunk;
  const ini = c.shadowmap_pars_fragment.indexOf('float getShadow(');
  const corte = c.shadowmap_pars_fragment.indexOf('#if NUM_POINT_LIGHT_SHADOWS > 0', ini);
  const fin = corte > 0 ? c.shadowmap_pars_fragment.slice(corte) : '#endif';
  c.shadowmap_pars_fragment =
    c.shadowmap_pars_fragment.slice(0, ini) +
    /* glsl */ `
  float linZ(float z){ return ${CERCA.toFixed(3)}*${LEJOS.toFixed(1)}/(${LEJOS.toFixed(1)}-z*(${(LEJOS - CERCA).toFixed(3)})); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    if(shadowCoord.w<=0.) return 1.;
    vec3 p=shadowCoord.xyz/shadowCoord.w; p.z+=shadowBias;
    if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
    float zr=linZ(p.z), giro=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float luz=shadowRadius*.01, busca=clamp(luz*(1.-${CERCA.toFixed(3)}/zr)*.55,.001,.035), zb=0., nb=0.;
    for(int i=0;i<${muestras >> 1};i++){ float r=sqrt((float(i)+.5)/${(muestras >> 1).toFixed(1)}), t=float(i)*2.39996+giro; float z=linZ(unpackRGBAToDepth(texture2D(shadowMap,p.xy+vec2(cos(t),sin(t))*r*busca))); if(z<zr-.012){ zb+=z; nb+=1.; } }
    if(nb<.5) return 1.;
    zb/=nb; float pen=clamp(luz*(zr-zb)/zb/zr*1.7,.9/shadowMapSize.x,.04), s=0.;
    for(int i=0;i<${muestras};i++){ float r=sqrt((float(i)+.5)/${muestras.toFixed(1)}), t=float(i)*2.39996+giro; s+=step(p.z,unpackRGBAToDepth(texture2D(shadowMap,p.xy+vec2(cos(t),sin(t))*r*pen))); }
    return mix(1.,s/${muestras.toFixed(1)},shadowIntensity);
  }
` +
    fin;
}
export const CERCA = 0.12;
export const LEJOS = 36;

const VERT = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const CAB = 'precision highp float; precision highp sampler3D; in vec2 vUv; out vec4 sal;\n';

export class Tuberia {
  constructor(renderer, ruido, cal) {
    this.r = renderer;
    this.cal = cal;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.tri.frustumCulled = false;
    this.esc = new THREE.Scene();
    this.esc.add(this.tri);
    const u = v => ({ value: v });
    const pase = (frag, uniforms) =>
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: VERT,
        fragmentShader: CAB + frag,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });
    const M = () => new THREE.Matrix4();
    const V = () => new THREE.Vector3();
    this.com = {
      tProf: u(null),
      uInv: u(M()),
      uProyInv: u(M()),
      uProy: u(M()),
      uCam: u(V()),
      uT: u(0),
      uTam: u(new THREE.Vector2()),
    };
    const POS =
      'uniform sampler2D tProf; uniform mat4 uInv,uProyInv,uProy; uniform vec3 uCam; uniform float uT; uniform vec2 uTam;\nvec3 mundo(vec2 v,float z){ vec4 p=uInv*vec4(vec3(v,z)*2.-1.,1.); return p.xyz/p.w; }\nvec3 vista(vec2 v){ vec4 p=uProyInv*vec4(vec3(v,texture(tProf,v).r)*2.-1.,1.); return p.xyz/p.w; }\n';
    this.mAO = pase(
      POS +
        /* glsl */ `
      void main(){ float z=texture(tProf,vUv).r; if(z>=1.){ sal=vec4(1.); return; } vec3 p=vista(vUv); vec2 e=1./uTam;
        vec3 dx1=vista(vUv+vec2(e.x,0))-p, dx2=p-vista(vUv-vec2(e.x,0)), dy1=vista(vUv+vec2(0,e.y))-p, dy2=p-vista(vUv-vec2(0,e.y));
        vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2, abs(dy1.z)<abs(dy2.z)?dy1:dy2));
        ivec2 b=ivec2(gl_FragCoord.xy)&3; float gir=float((b.x*4+b.y*7+b.x*b.y*3)&15)/16.; float oc=0., R=.42;
        for(int i=0;i<${cal.ao};i++){ float k=(float(i)+gir+.2)/${cal.ao.toFixed(1)}, t=(float(i)+gir)*2.39996*2.; vec2 o=vec2(cos(t),sin(t))*k*R; vec2 v=vUv+o*vec2(uProy[0][0],uProy[1][1])*.5/max(-p.z,.3);
          vec3 q=vista(clamp(v,.001,.999))-p; float d2=dot(q,q); oc+=max(0.,dot(q,n)-.012+.004*p.z)/(d2+.01)*pow(max(0.,1.-d2/(R*R*1.6)),2.)*.42; }
        sal=vec4(pow(clamp(1.-oc/${cal.ao.toFixed(1)}*2.3,0.,1.),1.35)); }`,
      { ...this.com },
    );
    this.luz = {
      tSombra: u(null),
      uMatLuz: u(M()),
      uPos: u(V()),
      uDir: u(V()),
      uInt: u(0),
      uCos: u(new THREE.Vector2()),
      tRuido: u(ruido),
      uFlu: u(V()),
      uFluInt: u(0),
      uDens: u(1),
      uTono: u(new THREE.Color(1, 0.9, 0.74)),
      uPuerta: u(1),
    };
    this.mNiebla = pase(
      '#include <packing>\n' +
        POS +
        /* glsl */ `
      uniform sampler2D tSombra; uniform mat4 uMatLuz; uniform vec3 uPos,uDir,uFlu,uTono; uniform float uInt,uFluInt,uDens,uPuerta; uniform vec2 uCos; uniform sampler3D tRuido;
      float dens(vec3 p){ float n=texture(tRuido,p*vec3(.11,.17,.11)+vec3(uT*.006,-uT*.004,uT*.012)).r, n2=texture(tRuido,p*.37+vec3(-uT*.013,uT*.008,uT*.02)).g;
        float jir=smoothstep(.30,.72,n*.68+n2*.32); float baja=exp(-max(p.y,0.)*2.6); float dentro=smoothstep(.5,-.9,p.z);
        return uDens*(.012+.06*jir*jir+baja*(.02+.17*jir))*mix(.12,1.,dentro); }
      void main(){ float z=texture(tProf,vUv).r; vec3 f=mundo(vUv,z), d=f-uCam; float L=length(d); d/=L; L=min(L,26.);
        ivec2 b=ivec2(gl_FragCoord.xy)&3; int bay[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float j=(float(bay[b.y*4+b.x])+.5)/16.;
        vec3 acu=vec3(0.); float T=1., ant=0.; const int N=${cal.niebla};
        for(int i=0;i<N;i++){ float a=(float(i)+1.)/float(N), t=L*pow(a,1.45); float tm=mix(ant,t,j); float dt=t-ant; ant=t; vec3 p=uCam+d*tm; float s=dens(p);
          vec3 l=p-uPos; float ld=length(l), ca=dot(l/ld,uDir); float cono=smoothstep(uCos.x,uCos.y,ca); cono=cono*.55+.45*pow(cono,3.);
          float lum=0.; if(cono>.001&&uInt>0.){ vec4 q=uMatLuz*vec4(p,1.); q.xyz/=q.w; float vis=step(q.z-.0004,unpackRGBAToDepth(texture(tSombra,q.xy))); float g=dot(d,-l/ld); float fase=.55+.45*pow(max(0.,-g),3.); lum=uInt*cono*vis*fase/(ld*ld*.7+2.6); }
          vec3 li=uTono*lum; float fd=length(p-uFlu); li+=vec3(.62,.92,1.)*uFluInt/(fd*fd+.35); li+=vec3(.010,.014,.016)*.35;
          float ex=exp(-s*dt); acu+=T*(1.-ex)*li; T*=ex; }
        sal=vec4(acu,T); }`,
      { ...this.com, ...this.luz },
    );
    this.mDesen = pase(
      POS +
        /* glsl */ `uniform sampler2D tA; void main(){ vec2 e=1./uTam; float z0=vista(vUv).z; vec4 s=vec4(0.); float w=0.;
      for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec2 v=vUv+(vec2(x,y)+.5)*e; float k=exp(-abs(vista(v).z-z0)*4./(1.+abs(z0)*.12)); s+=texture(tA,v)*k; w+=k; } sal=w>.001?s/w:texture(tA,vUv); }`,
      { ...this.com, tA: u(null) },
    );
    this.mMezcla = pase(
      POS +
        /* glsl */ `uniform sampler2D tC,tAO,tN; void main(){ vec3 c=texture(tC,vUv).rgb; float ao=0., w=0., z0=vista(vUv).z; vec4 n=vec4(0.); vec2 g=floor(vUv*uTam-.5)+.5, fr=vUv*uTam-g;
      for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1), v=(g+o)/uTam; float k=(i%2==0?1.-fr.x:fr.x)*(i<2?1.-fr.y:fr.y)+.02; k*=exp(-abs(vista(v).z-z0)*6./(.4+abs(z0)*.15))+1e-4; ao+=k*texture(tAO,v).r; n+=k*texture(tN,v); w+=k; } ao/=w; n/=w; float l=dot(c,vec3(.33));
      ao=mix(ao,1.,smoothstep(1.5,6.,l)); sal=vec4(min(c*ao*n.a+n.rgb,vec3(80.)),1.); }`,
      { ...this.com, tC: u(null), tAO: u(null), tN: u(null) },
    );
    this.mBaja = pase(
      /* glsl */ `uniform sampler2D tA; uniform vec2 uPx; uniform float uPrim; void main(){ vec3 s=vec3(0.); float w=0.;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 c=texture(tA,vUv+vec2(x,y)*uPx*1.2).rgb; float k=(x==0?2.:1.)*(y==0?2.:1.); if(uPrim>0.) { float l=max(c.r,max(c.g,c.b)); k/=1.+l*.25; c*=smoothstep(.75,2.4,l); } s+=c*k; w+=k; } sal=vec4(s/w,1.); }`,
      { tA: u(null), uPx: u(new THREE.Vector2()), uPrim: u(0) },
    );
    this.mSube = pase(
      /* glsl */ `uniform sampler2D tA; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=texture(tA,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.); sal=vec4(s/16.,1.); }`,
      { tA: u(null), uPx: u(new THREE.Vector2()) },
    );
    this.mSube.blending = THREE.CustomBlending;
    this.mSube.blendSrc = THREE.OneFactor;
    this.mSube.blendDst = THREE.OneFactor;
    this.mSube.transparent = true;
    this.fin = { tA: u(null), tB: u(null), uExp: u(1), uT: this.com.uT, uGolpe: u(0), uPx: u(new THREE.Vector2()), uNegro: u(0) };
    this.mFin = pase(
      /* glsl */ `uniform sampler2D tA,tB; uniform float uExp,uT,uGolpe,uNegro; uniform vec2 uPx;
      vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        c=I*(c*uExp/.6); vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.4329510)+.238081; return clamp(O*(a/b),0.,1.); }
      float lu(vec3 c){ c=c/(1.+c); return dot(c,vec3(.3,.6,.1)); }
      vec3 leeAA(vec2 v){ vec3 m=texture(tA,v).rgb;
        #ifdef FXAA
        float a=lu(texture(tA,v+vec2(-1,-1)*uPx).rgb), b=lu(texture(tA,v+vec2(1,-1)*uPx).rgb), c=lu(texture(tA,v+vec2(-1,1)*uPx).rgb), d=lu(texture(tA,v+vec2(1,1)*uPx).rgb), e=lu(m), mn=min(e,min(min(a,b),min(c,d))), mx=max(e,max(max(a,b),max(c,d)));
        if(mx-mn<max(.02,mx*.1)) return m; vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.01),-6.,6.)*uPx;
        return .5*(texture(tA,v-dir*.166).rgb+texture(tA,v+dir*.166).rgb);
        #else
        return m;
        #endif
      }
      void main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 v=vUv; if(uGolpe>0.) v+=c*(-.10*uGolpe)*(1.+.4*sin(uT*70.));
        vec2 ab=c*r2*(.006+.05*uGolpe); vec3 col=leeAA(v); col.r=mix(col.r,texture(tA,v+ab).r,.8); col.b=mix(col.b,texture(tA,v-ab).b,.8);
        col+=texture(tB,v).rgb*.075; col*=1.-.9*smoothstep(.12,.72,r2*1.25); col=aces(col); col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*vec3(1.,.12,.08),uGolpe*.55);
        col=mix(col*12.92,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));
        float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*731.,vec2(12.9898,78.233)))*43758.5453)-.5; col+=g*.032*(1.-.6*dot(col,vec3(.33))); sal=vec4(col*(1.-uNegro),1.); }`,
      this.fin,
    );
    if (!cal.msaa) this.mFin.defines = { FXAA: '' };
    this.rt = {};
  }
  tam(w, h) {
    for (const k in this.rt) {
      [].concat(this.rt[k]).forEach(t => {
        t.depthTexture?.dispose();
        t.dispose();
      });
    }
    const hf = (w, h, x = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        ...x,
      });
    const a = this.rt;
    a.esc = hf(w, h, { depthBuffer: true, samples: this.cal.msaa });
    a.esc.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const q = this.cal.medio;
    a.ao1 = hf(w * q, h * q);
    a.ao2 = hf(w * q, h * q);
    a.n1 = hf(w * q, h * q);
    a.n2 = hf(w * q, h * q);
    a.mez = hf(w, h);
    a.bl = [];
    let bw = w / 2;
    let bh = h / 2;
    for (let i = 0; i < 6 && bh > 6; i++) {
      a.bl.push(hf(bw, bh));
      bw /= 2;
      bh /= 2;
    }
    this.com.uTam.value.set(a.ao1.width, a.ao1.height);
    this.fin.uPx.value.set(1 / w, 1 / h);
    this.w = w;
    this.h = h;
  }
  pasa(mat, rt, borra = true) {
    this.tri.material = mat;
    const ac = this.r.autoClear;
    this.r.autoClear = borra;
    this.r.setRenderTarget(rt);
    this.r.render(this.esc, this.cam);
    this.r.autoClear = ac;
  }
  dibuja(escena, camara, linterna, t) {
    const a = this.rt;
    const c = this.com;
    const l = this.luz;
    this.r.shadowMap.needsUpdate = true;
    this.r.setRenderTarget(a.esc);
    this.r.render(escena, camara);
    c.tProf.value = a.esc.depthTexture;
    c.uProy.value.copy(camara.projectionMatrix);
    c.uProyInv.value.copy(camara.projectionMatrixInverse);
    c.uInv.value.multiplyMatrices(camara.matrixWorld, camara.projectionMatrixInverse);
    c.uCam.value.setFromMatrixPosition(camara.matrixWorld);
    c.uT.value = t;
    if (linterna.shadow.map) l.tSombra.value = linterna.shadow.map.texture;
    l.uMatLuz.value.copy(linterna.shadow.matrix);
    this.pasa(this.mAO, a.ao1);
    this.mDesen.uniforms.tA.value = a.ao1.texture;
    this.pasa(this.mDesen, a.ao2);
    this.pasa(this.mNiebla, a.n1);
    this.mDesen.uniforms.tA.value = a.n1.texture;
    this.pasa(this.mDesen, a.n2);
    const m = this.mMezcla.uniforms;
    m.tC.value = a.esc.texture;
    m.tAO.value = a.ao2.texture;
    m.tN.value = a.n2.texture;
    this.pasa(this.mMezcla, a.mez);
    let ant = a.mez;
    a.bl.forEach((b, i) => {
      const n = this.mBaja.uniforms;
      n.tA.value = ant.texture;
      n.uPx.value.set(1 / ant.width, 1 / ant.height);
      n.uPrim.value = i ? 0 : 1;
      this.pasa(this.mBaja, b);
      ant = b;
    });
    for (let i = a.bl.length - 1; i > 0; i--) {
      const n = this.mSube.uniforms;
      n.tA.value = a.bl[i].texture;
      n.uPx.value.set(1 / a.bl[i].width, 1 / a.bl[i].height);
      this.pasa(this.mSube, a.bl[i - 1], false);
    }
    this.fin.tA.value = a.mez.texture;
    this.fin.tB.value = a.bl[0].texture;
    this.pasa(this.mFin, null);
  }
}

// Reflejo real del pasillo en los charcos: se dibuja la escena vista desde debajo del suelo.
export class Espejo {
  constructor(px) {
    this.rt = new THREE.WebGLRenderTarget(px, px, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cam = new THREE.PerspectiveCamera();
    this.matriz = new THREE.Matrix4();
    this.plano = new THREE.Plane();
    this.q = new THREE.Vector4();
  }
  dibuja(r, escena, cam, ocultos) {
    const c = this.cam;
    cam.updateMatrixWorld();
    const S = new THREE.Matrix4().makeScale(1, -1, 1); // reflejo en y=0; se invierte también X local para no cambiar el sentido de las caras
    c.matrixAutoUpdate = false;
    c.matrixWorldAutoUpdate = false;
    c.matrixWorld.multiplyMatrices(S, cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(1, -1, 1));
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(cam.projectionMatrix);
    this.matriz
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    // recorte oblicuo: nada de lo que está bajo el suelo sale en el reflejo
    this.plano.set(new THREE.Vector3(0, 1, 0), 0.003).applyMatrix4(c.matrixWorldInverse);
    const p = c.projectionMatrix.elements;
    const q = this.q;
    const pl = new THREE.Vector4(this.plano.normal.x, this.plano.normal.y, this.plano.normal.z, this.plano.constant);
    q.set((Math.sign(pl.x) + p[8]) / p[0], (Math.sign(pl.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    pl.multiplyScalar(2 / pl.dot(q));
    p[2] = pl.x;
    p[6] = pl.y;
    p[10] = pl.z + 1;
    p[14] = pl.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    ocultos.forEach(o => (o.visible = false));
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt);
    r.render(escena, c);
    ocultos.forEach(o => (o.visible = true));
  }
}
