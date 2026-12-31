// Habilidades, cortes de luz y agua, huerto y cocina.
// ---------- skills, utilities, cooking and crops ----------
const BAG_KEYS = ['ham', 'food', 'med', 'gas', 'water', 'emp', 'band', 'abx', 'plank', 'stove', 'dirty', 'seed', 'veg', 'stew'];
const SKILL_NAMES = { aim: 'Puntería', mel: 'Combate', snk: 'Sigilo', fit: 'Forma física', cook: 'Cocina' };
const XP_LEVELS = [30, 80, 160, 280, 450];
function skillLevel(k) {
  const x = player.sk ? player.sk[k] || 0 : 0;
  let n = 0;
  for (const t of XP_LEVELS) if (x >= t) n++;
  return n;
}
function gainXp(k, v) {
  if (gameMode !== 'surv') return;
  const o = skillLevel(k);
  player.sk[k] += v;
  const n = skillLevel(k);
  if (n > o) {
    say(`¡${SKILL_NAMES[k]} sube a nivel ${n}!`, 2);
    tone(500, 1000, 0.35, 0.07, 'triangle');
  }
}
const powerOffDay = () => (survival ? 3 + (survival.seed % 3) : 99);
const waterOffDay = () => (survival ? powerOffDay() + 1 + (survival.seed % 2) : 99);
const noPower = () => gameMode === 'surv' && !!survival && dayOf() >= powerOffDay();
const noWater = () => gameMode === 'surv' && !!survival && dayOf() >= waterOffDay();
function applyUtilities() {
  worldMats.bulb.color.setHex(noPower() ? 0x2a2a28 : 0xffd08a);
  worldMats.water.color.setHex(noWater() ? 0x4a5a32 : 0x3a78b8);
}
// crops
let crops = [];
const cropMat = new T.MeshPhongMaterial({ color: 0x3f7a2c });
const soilMat = new T.MeshPhongMaterial({ color: 0x4a3524 });
const vegMat = new T.MeshPhongMaterial({ color: 0xd8642a });
const soilGeo = new T.BoxGeometry(1.3, 0.12, 1.3);
const sproutGeo = new T.ConeGeometry(0.12, 0.5, 5);
const vegGeo = new T.SphereGeometry(0.1, 6, 5);
function addCrop(x, z, g, wat) {
  const grp = new T.Group();
  const so = new T.Mesh(soilGeo, soilMat);
  so.position.y = 0.06;
  grp.add(so);
  const sp = [];
  for (let i = 0; i < 4; i++) {
    const c = new T.Mesh(sproutGeo, cropMat);
    c.position.set(((i % 2) - 0.5) * 0.6, 0.3, ((i >> 1) - 0.5) * 0.6);
    grp.add(c);
    const v = new T.Mesh(vegGeo, vegMat);
    v.position.set(c.position.x, 0.12, c.position.z + 0.12);
    v.visible = false;
    grp.add(v);
    sp.push([c, v]);
  }
  grp.position.set(x, groundY(x, z), z);
  world.add(grp);
  const cr = { x, z, g, wat, m: grp, sp };
  crops.push(cr);
  cropLook(cr);
  return cr;
}
function cropLook(c) {
  const k = 0.25 + Math.min(1, c.g) * 0.85;
  c.sp.forEach(([a, v]) => {
    a.scale.set(k, k, k);
    a.position.y = 0.25 * k + 0.08;
    v.visible = c.g >= 1;
  });
}
function nearCrop() {
  for (const c of crops) if (distTo(c.x, c.z) < 1.7) return c;
  return null;
}
function plant() {
  if (player.bag.seed <= 0) {
    say('No tienes semillas', 1.2);
    return;
  }
  const x = player.x - Math.sin(player.yaw) * 1.3;
  const z = player.z - Math.cos(player.yaw) * 1.3;
  if (onStreet(x, z, 1) || blocked(x, z, 0.8) || crops.some(c => Math.hypot(c.x - x, c.z - z) < 1.5)) {
    say('Aquí no se puede plantar. Busca tierra libre', 1.4);
    return;
  }
  player.bag.seed--;
  addCrop(x, z, 0, 0);
  say('Plantas semillas. Riégalas para que crezcan', 1.6);
}
function tendCrop(c) {
  if (c.g >= 1) {
    const n = 3 + (skillLevel('cook') >= 2 ? 1 : 0);
    player.bag.veg += n;
    world.remove(c.m);
    crops.splice(crops.indexOf(c), 1);
    tone(500, 800, 0.2, 0.05, 'triangle');
    say(`Cosechas ${n} verduras`, 1.4);
    gainXp('cook', 3);
    return;
  }
  if (c.wat > 0) {
    say(`Está creciendo (${Math.floor(c.g * 100)} %)`, 1.2);
    return;
  }
  if (player.bag.dirty > 0) {
    player.bag.dirty--;
    player.bag.emp++;
  } else if (player.bag.water > 0) {
    player.bag.water--;
    player.bag.emp++;
  } else {
    say('Necesita agua. Llena botellas en una fuente', 1.6);
    return;
  }
  c.wat = DAY_LENGTH * 0.8;
  tone(300, 420, 0.25, 0.04, 'sine');
  say('Riegas el huerto', 1.2);
}
function cropTick(gs) {
  for (const c of crops) {
    if (c.wat > 0 && c.g < 1) {
      c.wat -= gs;
      c.g = Math.min(1, c.g + gs / (DAY_LENGTH * 1.6));
      if (Math.random() < 0.02) cropLook(c);
      if (c.g >= 1) cropLook(c);
    }
  }
}
// stove
function boil() {
  if (!hasHeat()) {
    say('Necesitas un hornillo o una hoguera cerca', 1.4);
    return;
  }
  if (player.bag.dirty <= 0) {
    say('No tienes agua sin tratar', 1.2);
    return;
  }
  const n = player.bag.dirty;
  player.bag.water += n;
  player.bag.dirty = 0;
  noise(0.5, 500, 0.05);
  makeNoise(4);
  say(`Hierves ${n} ${n === 1 ? 'botella' : 'botellas'}. Ya se puede beber`, 1.6);
  gainXp('cook', 3);
}
function cook() {
  if (!hasHeat()) {
    say('Necesitas un hornillo o una hoguera cerca', 1.4);
    return;
  }
  if (player.bag.veg + player.bag.food < 2) {
    say('Necesitas 2 ingredientes (comida o verduras)', 1.4);
    return;
  }
  for (let i = 0; i < 2; i++) {
    if (player.bag.veg > 0) player.bag.veg--;
    else player.bag.food--;
  }
  player.bag.stew++;
  noise(0.6, 400, 0.05);
  makeNoise(4);
  say('Cocinas un guiso caliente', 1.4);
  gainXp('cook', 10);
}
function drinkDirty() {
  if (player.bag.dirty <= 0) return;
  player.bag.dirty--;
  player.bag.emp++;
  player.water = Math.min(100, player.water + 40);
  if (Math.random() < 0.5) {
    player.sick = Math.max(player.sick, 90);
    say('Esa agua te ha sentado fatal', 1.8);
  } else {
    say('Bebes agua sin tratar… parece que bien', 1.4);
  }
}
