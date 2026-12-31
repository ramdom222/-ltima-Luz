// Estado de la partida: jugador, oleadas, supervivencia y objetos del suelo.
let player;
let zombies;
let pickups;
let wave;
let toSpawn;
let spawnT;
let breakT;
let score;
let kills;
let state = 'menu';
let shake = 0;
let best = +storage.get('ultimaLuzBest') || 0;
let msgT = 0;
let time = 0;
let tutorialStep = null;

function clearWorld() {
  engineOff();
  document.body.classList.remove('drive');
  if (player && player.car) player.car = null;
  gun.visible = true;
  (zombies || []).forEach(removeZombie);
  zombies = [];
  corpses.forEach(removeZombie);
  corpses = [];
  (pickups || []).forEach(p => scene.remove(p.m));
  bloods.forEach(b => scene.remove(b));
  bloods.length = 0;
  parts.forEach(p => scene.remove(p.m));
  parts.length = 0;
}
const CLASSIC = classicLayout();
function newPlayer(x, z) {
  return {
    x,
    z,
    r: 0.35,
    yaw: 0,
    pitch: 0,
    hp: 100,
    food: 100,
    water: 100,
    tired: 0,
    wounds: [],
    inf: -1,
    wear: { torso: null, legs: null, head: null },
    pack: null,
    spare: [],
    cloth: 3,
    bag: {
      ham: 0,
      food: 0,
      med: 0,
      gas: 0,
      water: 0,
      emp: 0,
      band: 0,
      abx: 0,
      plank: 0,
      stove: 0,
      dirty: 0,
      seed: 0,
      veg: 0,
      stew: 0,
    },
    sk: { aim: 0, mel: 0, snk: 0, fit: 0, cook: 0 },
    sick: 0,
    keys: [],
    car: null,
    m: traitMods([]),
    w: 0,
    owned: [true, false, false, true],
    ammo: [WEAPONS[0].mag, 0, 0, 1],
    res: [Infinity, 0, 0, Infinity],
    mels: [],
    meq: -1,
    sneak: false,
    noiseR: 0,
    swing: 0,
    cd: 0,
    rl: 0,
    inv: 0,
    dash: 0,
    dashCd: 0,
    bob: 0,
    kick: 0,
  };
}
function reset(tutorial) {
  clearWorld();
  gameMode = 'waves';
  survival = null;
  document.body.classList.remove('surv');
  player = newPlayer(0, 2);
  if (layout !== CLASSIC) buildWorld(CLASSIC);
  zombies = [];
  pickups = [];
  wave = 0;
  score = 0;
  kills = 0;
  shake = 0;
  time = 0;
  setGun(0);
  applyUtilities();
  if (tutorial) {
    startTutorial();
  } else {
    tutorialStep = null;
    skipBtn.classList.add('hide');
    $('tut').style.display = 'none';
    beam.visible = false;
    nextWave();
  }
}
function startSurvival(slot, data) {
  // data: a saved game, or {seed,diff,traits} for a new one
  clearWorld();
  gameMode = 'surv';
  document.body.classList.add('surv');
  tutorialStep = null;
  skipBtn.classList.add('hide');
  $('tut').style.display = 'none';
  beam.visible = false;
  // games saved before the open world keep the small map they were played on
  closeOpen();
  const open = !!ChunkManager && (data.p ? (data.v | 0) >= 4 : true);
  const L = open ? openLayout(data.seed) : randomLayout(data.seed);
  player = null;
  buildWorld(L);
  if (open) {
    const q = data.p || L.start;
    openWorld.prime(+q.x, +q.z, 70);
  }
  player = newPlayer(L.start.x, L.start.z);
  player.m = traitMods(data.traits);
  player.bag = {
    ham: 0,
    food: 2,
    med: 1,
    gas: 0,
    water: 2,
    emp: 0,
    band: 1,
    abx: 0,
    plank: 0,
    stove: 0,
    dirty: 0,
    seed: 0,
    veg: 0,
    stew: 0,
  };
  player.res = [12, 6, 0, Infinity];
  survival = {
    slot,
    seed: data.seed,
    diff: data.diff,
    traits: data.traits || [],
    clock: data.clock != null ? data.clock : 1 / 3,
    saveT: 60,
  };
  zombies = [];
  pickups = [];
  wave = 0;
  score = 0;
  kills = data.kills || 0;
  shake = 0;
  time = 0;
  spawnTimer = 2;
  const oldMap = data.p && (data.v | 0) < 3;
  if (oldMap) {
    data = {
      ...data,
      looted: [],
      doors: [],
      builds: [],
      cars: [],
      zs: [],
      p: { ...data.p, x: L.start.x, z: L.start.z, car: -1, crops: [] },
    };
  }
  if (data.p) {
    (data.pumps || []).forEach((v, i) => {
      if (pumps[i]) pumps[i].stock = v | 0;
    });
    (data.fields || []).forEach((v, i) => {
      if (fields[i]) fields[i].stock = v | 0;
    });
    const q = data.p;
    Object.assign(player, {
      x: q.x,
      z: q.z,
      yaw: q.yaw,
      hp: q.hp,
      food: q.food,
      bag: Object.fromEntries(
        BAG_KEYS.map(k => [k, q.bag[k] == null ? (k === 'water' ? 2 : k === 'band' ? 1 : 0) : Math.max(0, q.bag[k] | 0)]),
      ),
      sk: Object.assign({ aim: 0, mel: 0, snk: 0, fit: 0, cook: 0 }, q.sk || {}),
      sick: +q.sick || 0,
      crops0: q.crops || [],
      water: q.water == null ? 100 : +q.water,
      tired: +q.tired || 0,
      wounds: Array.isArray(q.wounds) ? q.wounds.filter(w => WOUND_TYPES[w.t]) : [],
      inf: q.inf == null ? -1 : +q.inf,
      cloth: q.cloth == null ? 3 : q.cloth | 0,
      keys: Array.isArray(q.keys) ? q.keys.slice() : [],
      mels: Array.isArray(q.mels) ? q.mels.filter(m => MELEE[m.t] && m.dur > 0) : [],
      meq: q.meq | 0,
      owned: [...q.owned.slice(0, 3), true],
      ammo: [...q.ammo.slice(0, 3), 1],
      res: [...q.res.slice(0, 3).map(v => (v < 0 || v == null ? Infinity : v)), Infinity],
    });
    if (player.meq >= player.mels.length || !player.mels.length) player.meq = -1;
    (data.looted || []).forEach(id => {
      const c = crates.find(c => c.id === id);
      if (c) {
        c.items = [];
        updateContainerLook(c);
      }
    });
    (data.conts || []).forEach(([id, items]) => {
      const c = crates.find(c => c.id === id);
      if (c && Array.isArray(items)) {
        c.items = items.filter(
          it =>
            it &&
            (BAG_ITEMS[it.k] ||
              it.k === 'a' ||
              it.k === 'gun' ||
              (it.k === 'mel' && MELEE[it.t]) ||
              (it.k === 'clo' && CLOTHES[it.t]) ||
              (it.k === 'pack' && BACKPACKS[it.t]) ||
              it.k === 'key'),
        );
        updateContainerLook(c);
      }
    });
    {
      const q = data.p;
      player.wear = Object.assign({ torso: null, legs: null, head: null }, q.wear || {});
      for (const k in player.wear) if (player.wear[k] && !CLOTHES[player.wear[k]]) player.wear[k] = null;
      player.pack = BACKPACKS[q.pack] ? q.pack : null;
      player.spare = Array.isArray(q.spare)
        ? q.spare.filter(it => (it.k === 'clo' && CLOTHES[it.t]) || (it.k === 'pack' && BACKPACKS[it.t]))
        : [];
    }
    (data.zs || []).forEach(a => {
      if (ZOMBIE_TYPES[a[2]]) {
        const d = ZOMBIE_TYPES[a[2]];
        addZombie(a[2], +a[0], +a[1], +a[3], d.spd * DIFF[data.diff].zs);
      }
    });
    (data.cars || []).forEach(a => {
      const c = cars.find(k => k.id === a[0]);
      if (!c) return;
      c.cx = +a[1];
      c.cz = +a[2];
      c.a = +a[3];
      c.fuel = +a[4];
      c.hp = +a[5];
      c.dead = !!a[6];
      carPose(c);
      parkedBox(c);
      if (c.type === 'bus' && a[7]) {
        Object.assign(c.stash, a[7].s || {});
        if (!Array.isArray(c.stash.mels)) c.stash.mels = [];
        c.bar = Math.min(3, a[7].b | 0);
        c.planks.forEach((pg, i) => (pg.visible = i < c.bar));
      }
      if (c.dead) c.body.color.setHex(0x26231f);
    });
    (data.builds || []).forEach(a => {
      if (BUILDABLES[a[0]]) createBuild(a[0], +a[1], +a[2], a[3] | 0, +a[4], a[5] || null);
    });
    (data.doors || []).forEach(a => {
      const o = doors[a[0]];
      if (!o) return;
      o.hp = +a[2];
      o.bar = a[3] | 0;
      o.bars.forEach((b, i) => (b.visible = i < o.bar));
      if (a[4]) breakDoor(o, true);
      else if (a[1]) setDoor(o, true);
    });
    (player.crops0 || []).forEach(a => addCrop(+a[0], +a[1], +a[2], +a[3]));
    delete player.crops0;
    initFlow();
    const dc = cars.find(k => k.id === q.car);
    if (dc && !dc.dead) enterCar(dc, true);
  }
  setGun(data.p && player.owned[data.p.w] ? data.p.w : 0);
  say(
    oldMap
      ? 'El mapa ha cambiado: sigues con tus cosas en un barrio nuevo'
      : data.p
        ? `Día ${dayOf()} · ${clockText()}`
        : `Día 1. Entra en las casas a buscar comida y armas. Puedes construir tu refugio donde quieras`,
  );
  if (!data.p && layout.hollow) {
    layout.houses.forEach(h => {
      if (Math.random() > 0.35 || Math.hypot(h[0] - player.x, h[1] - player.z) > 60) return;
      for (let k = 0; k < 8; k++) {
        const x = h[0] + 1 + Math.random() * (h[2] - 2);
        const z = h[1] + 1 + Math.random() * (h[3] - 2);
        if (!blocked(x, z, 0.5) && Math.hypot(x - player.x, z - player.z) > 12) {
          addZombie('walker', x, z, ZOMBIE_TYPES.walker.hp, ZOMBIE_TYPES.walker.spd * 0.78 * DIFF[data.diff].zs);
          break;
        }
      }
    });
  }
  flowStale = true;
  applyUtilities();
  if (!data.p) saveGame(true);
}
function meleeType() {
  return player.meq >= 0 && player.mels[player.meq] ? player.mels[player.meq].t : 'punos';
}
function setMelModel() {
  const g = gunModels[3];
  const M = MELEE[meleeType()];
  const h = g.userData.h;
  const k = g.userData.k;
  h.visible = k.visible = !!M.len;
  if (!M.len) return;
  h.material =
    M.hm === 'wood' && meleeType() === 'bate' ? gunMats.wood : meleeType() === 'tuberia' ? gunMats.metal : gunMats.wood;
  h.scale.set(0.035, M.len, 0.035);
  h.position.set(0, M.len / 2 - 0.08, -0.02);
  k.material = gunMats[M.hm];
  k.scale.set(M.hw, M.hl, M.hd);
  k.position.set(0, M.len - 0.08 + M.hl / 2 - (meleeType() === 'bate' ? M.hl : 0), meleeType() === 'hacha' ? -0.07 : -0.02);
  g.rotation.x = -0.5;
}
function setGun(i) {
  player.w = i;
  player.rl = 0;
  if (i === 3) setMelModel();
  gunModels.forEach((g, k) => (g.visible = k === i));
  flashMesh.position.set(0, 0.01, i === 1 ? -0.58 : i === 2 ? -0.38 : -0.26);
}
function nextWave() {
  wave++;
  toSpawn = 5 + wave * 4;
  spawnT = 1.5;
  breakT = 0;
  say(`Oleada ${wave}`);
  if (wave === 3) dropWeapon(1);
  if (wave === 5) dropWeapon(2);
}
function say(text, seconds = 2.4) {
  $('msg').textContent = text;
  msgT = seconds;
}
let obstacleGrid = null;
let obstaclesDirty = true;
let obstacleQuery = 0;
const OBSTACLE_CELL = 8;
obstacles.push = function (...a) {
  obstaclesDirty = true;
  return Array.prototype.push.apply(this, a);
};
obstacles.splice = function (...a) {
  obstaclesDirty = true;
  return Array.prototype.splice.apply(this, a);
};
function rebuildObstacleGrid() {
  obstacleGrid = new Map();
  for (const o of obstacles) {
    const i0 = Math.floor(o.x / OBSTACLE_CELL);
    const i1 = Math.floor((o.x + o.w) / OBSTACLE_CELL);
    const j0 = Math.floor(o.z / OBSTACLE_CELL);
    const j1 = Math.floor((o.z + o.d) / OBSTACLE_CELL);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = (i + 500) * 2000 + j + 500;
        let a = obstacleGrid.get(k);
        if (!a) obstacleGrid.set(k, (a = []));
        a.push(o);
      }
    }
  }
  obstaclesDirty = false;
}
function obstaclesNear(x, z, r) {
  if (obstaclesDirty || !obstacleGrid) rebuildObstacleGrid();
  obstacleQuery++;
  const res = [];
  const i0 = Math.floor((x - r) / OBSTACLE_CELL);
  const i1 = Math.floor((x + r) / OBSTACLE_CELL);
  const j0 = Math.floor((z - r) / OBSTACLE_CELL);
  const j1 = Math.floor((z + r) / OBSTACLE_CELL);
  for (let i = i0; i <= i1; i++) {
    for (let j = j0; j <= j1; j++) {
      const a = obstacleGrid.get((i + 500) * 2000 + j + 500);
      if (a) {
        for (const o of a) {
          if (o._q !== obstacleQuery) {
            o._q = obstacleQuery;
            res.push(o);
          }
        }
      }
    }
  }
  return res;
}
function blocked(x, z, r) {
  return tooDeep(x, z) || obstaclesNear(x, z, r).some(o => x + r > o.x && x - r < o.x + o.w && z + r > o.z && z - r < o.z + o.d);
}
function blockKind(x, z, r) {
  if (tooDeep(x, z)) return 1;
  let k = 0;
  for (const o of obstaclesNear(x, z, r)) {
    if (x + r > o.x && x - r < o.x + o.w && z + r > o.z && z - r < o.z + o.d) {
      if (o.t === 'door' || o.t === 'build') k = 2;
      else return 1;
    }
  }
  return k;
}
function spot(d) {
  let x;
  let z;
  let k = 0;
  do {
    const a = Math.random() * 6.28;
    x = player.x + Math.cos(a) * d;
    z = player.z + Math.sin(a) * d;
    k++;
  } while ((blocked(x, z, 0.8) || Math.abs(x) > mapW / 2 - 3 || Math.abs(z) > mapD / 2 - 3) && k < 80);
  return { x, z };
}
function spotAhead(d) {
  for (let k = 0; k < 30; k++) {
    const a = player.yaw + (Math.random() - 0.5) * 0.8 * (1 + k / 10);
    const x = player.x - Math.sin(a) * d;
    const z = player.z - Math.cos(a) * d;
    if (!blocked(x, z, 0.8) && Math.abs(x) < mapW / 2 - 3 && Math.abs(z) < mapD / 2 - 3) return { x, z };
  }
  return spot(d);
}

// pickups
const pickupMats = {
  white: new T.MeshPhongMaterial({ color: 0xeeeeee, emissive: 0x333333 }),
  red: new T.MeshBasicMaterial({ color: 0xd6402f }),
  olive: new T.MeshPhongMaterial({ color: 0x5d6b38, emissive: 0x1a1f0c }),
  brass: new T.MeshBasicMaterial({ color: 0xe0c060 }),
  glow: new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.5 }),
};
const ringGeo = new T.TorusGeometry(0.6, 0.04, 6, 24);
function addPickup(x, z, t, w, life = 14) {
  const g = new T.Group();
  if (t === 'hp') {
    g.add(new T.Mesh(boxGeo(0.5, 0.35, 0.35), pickupMats.white));
    const c1 = new T.Mesh(boxGeo(0.08, 0.22, 0.36), pickupMats.red);
    const c2 = new T.Mesh(boxGeo(0.22, 0.08, 0.36), pickupMats.red);
    g.add(c1, c2);
  }
  if (t === 'ammo') {
    g.add(new T.Mesh(boxGeo(0.5, 0.3, 0.3), pickupMats.olive));
    for (let i = -1; i <= 1; i++) {
      const b = new T.Mesh(boxGeo(0.05, 0.12, 0.05), pickupMats.brass);
      b.position.set(i * 0.12, 0.2, 0);
      g.add(b);
    }
  }
  if (t === 'gun') {
    const m = gunModels[w].clone();
    m.visible = true;
    m.scale.setScalar(1.8);
    g.add(m);
    const r = new T.Mesh(ringGeo, pickupMats.glow);
    r.rotation.x = Math.PI / 2;
    r.position.y = -0.4;
    g.add(r);
  }
  const y = groundY(x, z);
  g.position.set(x, y + 0.6, z);
  scene.add(g);
  const p = { x, z, y, t, w, life, m: g };
  pickups.push(p);
  return p;
}
function dropWeapon(i) {
  const p = spot(6);
  addPickup(p.x, p.z, 'gun', i, 999);
  say(`¡${WEAPONS[i].n} cerca!`);
}

function spawnZombie(force) {
  let t = force || 'walker';
  const r = Math.random();
  if (!force) {
    if (wave >= 2 && r < Math.min(0.35, 0.1 + wave * 0.04)) t = 'runner';
    if (wave >= 4 && r > 1 - Math.min(0.15, 0.03 + wave * 0.015)) t = 'brute';
  }
  const d = ZOMBIE_TYPES[t];
  let x;
  let z;
  let k = 0;
  do {
    const side = Math.floor(Math.random() * 4);
    const hx = mapW / 2 - 2;
    const hz = mapD / 2 - 2;
    x = side === 0 ? -hx : side === 1 ? hx : -hx + Math.random() * hx * 2;
    z = side === 2 ? -hz : side === 3 ? hz : -hz + Math.random() * hz * 2;
    k++;
  } while ((blocked(x, z, 0.6 * d.s) || Math.hypot(x - player.x, z - player.z) < 18) && k < 50);
  return addZombie(
    t,
    x,
    z,
    d.hp * (1 + (Math.max(1, wave) - 1) * 0.08),
    d.spd * (0.9 + Math.random() * 0.25) * (1 + Math.min(wave, 12) * 0.02),
  );
}
function addZombie(t, x, z, hp, spd) {
  const d = ZOMBIE_TYPES[t];
  const z0 = {
    x,
    z,
    y: groundY(x, z),
    t,
    r: 0.38 * d.s,
    spd,
    hp,
    max: hp,
    a: 0,
    hit: 0,
    ph: Math.random() * 6,
    atk: 0,
    dead: 0,
    chase: gameMode !== 'surv',
    alert: 0,
    wd: Math.random() * 6.28,
    wt: 0,
    m: makeZombie(t),
  };
  zombies.push(z0);
  return z0;
}
