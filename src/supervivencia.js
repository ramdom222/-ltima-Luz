// Dificultad, rasgos, hora del día y cielo.
// ---------- survival: difficulty, traits, day/night, hunger, loot, saves ----------
let gameMode = 'waves'; // game mode: waves | surv
const DIFF = {
  facil: { n: 'Fácil', zs: 0.85, zd: 0.6, pop: 0.7, loot: 1.4, hun: 0.7 },
  normal: { n: 'Normal', zs: 1, zd: 1, pop: 1, loot: 1, hun: 1 },
  dificil: { n: 'Difícil', zs: 1.12, zd: 1.3, pop: 1.35, loot: 0.75, hun: 1.2 },
  pesadilla: { n: 'Pesadilla', zs: 1.25, zd: 1.6, pop: 1.7, loot: 0.55, hun: 1.45 },
};
const TRAITS = [
  { id: 'atleta', n: 'Atleta', d: 'Andas y corres un 15 % más rápido', c: 4, fx: m => (m.spd *= 1.15) },
  {
    id: 'pulso',
    n: 'Buen pulso',
    d: 'Menos dispersión y +15 % de daño',
    c: 5,
    fx: m => {
      m.spread *= 0.6;
      m.dmg *= 1.15;
    },
  },
  { id: 'piel', n: 'Piel curtida', d: 'Recibes un 25 % menos de daño', c: 5, fx: m => (m.taken *= 0.75) },
  { id: 'buho', n: 'Ojos de búho', d: 'La noche te parece menos oscura', c: 3, fx: m => (m.night *= 0.5) },
  { id: 'rebus', n: 'Rebuscador', d: 'Encuentras más cosas en las cajas', c: 3, fx: m => (m.loot *= 1.4) },
  { id: 'manos', n: 'Manos rápidas', d: 'Recargas un 35 % más rápido', c: 3, fx: m => (m.reload *= 0.65) },
  { id: 'frugal', n: 'Come poco', d: 'Te entra hambre más despacio', c: 2, fx: m => (m.hun *= 0.7) },
  { id: 'sigilo', n: 'Pisada suave', d: 'Los zombies tardan más en verte', c: 3, fx: m => (m.detect *= 0.7) },
  { id: 'patoso', n: 'Patoso', d: 'Vas un 12 % más lento', c: -3, fx: m => (m.spd *= 0.88) },
  { id: 'tembl', n: 'Pulso tembloroso', d: 'Tus disparos se abren más', c: -3, fx: m => (m.spread *= 1.6) },
  { id: 'fragil', n: 'Frágil', d: 'Recibes un 30 % más de daño', c: -4, fx: m => (m.taken *= 1.3) },
  { id: 'lobo', n: 'Hambre de lobo', d: 'Te entra hambre más rápido', c: -3, fx: m => (m.hun *= 1.45) },
  { id: 'miope', n: 'Miope', d: 'La niebla te parece más espesa', c: -2, fx: m => (m.fog *= 1.5) },
  { id: 'ruido', n: 'Ruidoso', d: 'Los zombies te notan desde más lejos', c: -3, fx: m => (m.detect *= 1.35) },
  { id: 'manaza', n: 'Manazas', d: 'Recargas un 40 % más despacio', c: -2, fx: m => (m.reload *= 1.4) },
  {
    id: 'fuerte',
    n: 'Fuerte',
    d: 'Golpeas un 30 % más fuerte y cargas 5 kg más',
    c: 4,
    fx: m => {
      m.mel *= 1.3;
      m.carry += 5;
    },
  },
  {
    id: 'debil',
    n: 'Débil',
    d: 'Golpeas un 25 % más flojo y cargas 4 kg menos',
    c: -3,
    fx: m => {
      m.mel *= 0.75;
      m.carry -= 4;
    },
  },
];
const START_PTS = 4;
const DAY_LENGTH = 480; // a full day lasts 8 real minutes
function traitMods(ids) {
  const m = { spd: 1, spread: 1, dmg: 1, taken: 1, night: 1, loot: 1, reload: 1, hun: 1, detect: 1, fog: 1, mel: 1, carry: 0 };
  (ids || []).forEach(id => {
    const t = TRAITS.find(x => x.id === id);
    if (t) t.fx(m);
  });
  return m;
}
let survival = null; // survival state: {slot,seed,diff,traits,clock,saveT}
const dayOf = () => Math.floor(survival.clock) + 1;
function nightness() {
  if (gameMode !== 'surv') return 0;
  const f = survival.clock % 1;
  const h = f * 24;
  if (h >= 7 && h < 19) return 0;
  if (h >= 21 || h < 5) return 1;
  return h >= 19 ? (h - 19) / 2 : 1 - (h - 5) / 2;
}
function clockText() {
  const f = survival.clock % 1;
  const mins = Math.floor(f * 1440);
  return `${String((mins / 60) | 0).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}
const DAY_FOG = new T.Color(0x1c2636);
const tmpC = new T.Color();
const SKY_DAY = new T.Color(0x86aed4);
const SKY_DUSK = new T.Color(0xd98a5a);
const SUN_DUSK = new T.Color(0xffb070);
const SUN_DAY = new T.Color(0xfff2d8);
const SKY_NIGHT = new T.Color(0x070a12);
const sky = new T.Group();
scene.add(sky);
const sunMesh = new T.Mesh(new T.SphereGeometry(5, 16, 12), new T.MeshBasicMaterial({ color: 0xfff2c0, fog: false }));
sky.add(sunMesh);
const moonMesh = new T.Mesh(new T.SphereGeometry(3.2, 16, 12), new T.MeshBasicMaterial({ color: 0xdfe6ff, fog: false }));
sky.add(moonMesh);
const starMat = new T.PointsMaterial({
  color: 0xffffff,
  size: 0.9,
  sizeAttenuation: true,
  fog: false,
  transparent: true,
  opacity: 0,
  depthWrite: false,
});
{
  const a = [];
  for (let i = 0; i < 600; i++) {
    const u = Math.random() * 6.283;
    const v = Math.acos(Math.random() * 0.95);
    a.push(Math.cos(u) * Math.sin(v) * 135, Math.cos(v) * 135, Math.sin(u) * Math.sin(v) * 135);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  sky.add(new T.Points(g, starMat));
}
let lastPhase = -1;
let indoor = 0;
function applyLight() {
  const sv = gameMode === 'surv';
  const N = nightness() * (sv ? player.m.night : 1);
  sky.visible = sv;
  if (!sv) {
    hemi.intensity = 0.9;
    moon.intensity = 0.55;
    moon.color.setHex(0x9aa8d0);
    scene.background.copy(DAY_FOG);
    scene.fog.color.copy(DAY_FOG);
    scene.fog.density = 0.024;
    flash.intensity = 1.7;
    return 0;
  }
  const h = (survival.clock % 1) * 24;
  const ang = ((h - 6) / 12) * Math.PI;
  const el = Math.sin(ang);
  const warm = Math.max(0, 1 - Math.abs(el) / 0.5) * (1 - N * 0.6);
  tmpC
    .copy(SKY_DAY)
    .lerp(SKY_DUSK, warm * 0.8)
    .lerp(SKY_NIGHT, N);
  scene.background.copy(tmpC);
  scene.fog.color.copy(tmpC);
  scene.fog.density = openWorld ? (0.0042 + 0.034 * N * N + 0.004 * N) * player.m.fog : (0.019 + 0.03 * N) * player.m.fog;
  if (openWorld) openWorld.baseView = Math.max(150, Math.min(isMobile() ? 470 : 560, 2.3 / scene.fog.density));
  hemi.color.setHex(0xbcd0ea);
  hemi.intensity = 1.05 - 0.85 * N;
  if (el > -0.05) {
    moon.color.copy(SUN_DAY).lerp(SUN_DUSK, warm);
    moon.intensity = Math.max(0.15, 0.95 * Math.min(1, el * 2.5 + 0.2)) * (1 - N) + 0.1 * N;
    moon.position.set(Math.cos(ang) * -60, Math.max(8, el * 70), 18);
  } else {
    moon.color.setHex(0x8a9ad0);
    moon.intensity = 0.13;
    moon.position.set(-20, 40, 10);
  }
  sky.position.copy(cam.position);
  sunMesh.position.set(Math.cos(ang) * -120, el * 110, 30);
  sunMesh.visible = el > -0.08;
  sunMesh.material.color.copy(SUN_DAY).lerp(SUN_DUSK, warm);
  moonMesh.position.set(Math.cos(ang) * 120, -el * 110, -30);
  moonMesh.visible = el < 0.1;
  starMat.opacity = Math.max(0, N - 0.3) * 1.2;
  const ins = player && !player.car && insideHouse(player.x, player.z) >= 0 ? 1 : 0;
  indoor += (ins - indoor) * 0.08;
  hemi.intensity *= 1 - 0.5 * indoor;
  moon.intensity *= 1 - 0.75 * indoor;
  flash.intensity = 0.3 + N * 2 + indoor * 0.35 * (1 - N);
  const ph = h >= 6 && h < 7 ? 0 : h >= 19 && h < 20 ? 1 : -1;
  if (ph !== lastPhase) {
    if (ph === 0 && lastPhase !== -2 && state === 'play') {
      say('Amanece. Los zombis se calman un poco', 2);
    }
    if (ph === 1 && state === 'play') {
      say('Anochece. De noche hay más zombis y ven peor, pero tú también', 2.4);
    }
    lastPhase = ph;
  }
  return N;
}
