// Lo primero de todo: página, guardado de ajustes, cámara, luces y texturas.
const $ = id => document.getElementById(id);
const canvas = $('c');
const wrap = $('wrap');
const overlay = $('ov');
const overlayTitle = $('ovT');
const overlayText = $('ovP');
const goBtn = $('go');
const tutorialBtn = $('tutB');
const skipBtn = $('skip');
if (!window.THREE) {
  $('ovP').textContent = 'No se pudo cargar el motor 3D. Recarga la página.';
  throw new Error('no three');
}
const T = THREE;
// private windows can block localStorage: the game then plays the same, without remembering
const storage = {
  get(key, ifBlocked = null) {
    try {
      return localStorage.getItem(key);
    } catch {
      return ifBlocked;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
};
let mapW = 80;
let mapD = 60; // map size in metres, centred on 0
let viewW = 960;
let viewH = 600;

// ---------- renderer & scene ----------
const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
const scene = new T.Scene();
scene.background = new T.Color(0x1c2636);
scene.fog = new T.FogExp2(0x1c2636, 0.024);
const cam = new T.PerspectiveCamera(72, 16 / 10, 0.05, 160);
cam.rotation.order = 'YXZ';
scene.add(cam);
const hemi = new T.HemisphereLight(0x8a9cc0, 0x2a3320, 0.9);
scene.add(hemi);
const moon = new T.DirectionalLight(0x9aa8d0, 0.55);
moon.position.set(-20, 40, 10);
scene.add(moon);
const flash = new T.SpotLight(0xfff1d0, 1.7, 45, 0.5, 0.5, 1);
cam.add(flash);
flash.position.set(0.15, -0.1, 0);
const flashTarget = new T.Object3D();
cam.add(flashTarget);
flashTarget.position.set(0, 0, -1);
flash.target = flashTarget;
const muzzle = new T.PointLight(0xffc870, 0, 12, 2);
cam.add(muzzle);
muzzle.position.set(0.25, -0.15, -0.9);

function resize() {
  const fs = (document.fullscreenElement || document.webkitFullscreenElement) === wrap || document.body.classList.contains('mob');
  viewW = wrap.clientWidth;
  viewH = fs
    ? wrap.clientHeight
    : Math.max(
        300,
        Math.round(
          Math.min(document.body.classList.contains('mob') ? window.innerHeight - 12 : window.innerHeight * 0.72, viewW * 0.62),
        ),
      );
  renderer.setSize(viewW, viewH, false);
  canvas.style.height = viewH + 'px';
  cam.aspect = viewW / viewH;
  cam.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize);
ro.observe(wrap);
resize();
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---------- textures ----------
function canvasTex(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
