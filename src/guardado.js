// Aparición de zombis y partidas guardadas.
// survival zombie spawning
let spawnTimer = 0;
function spawnSurvival(dt) {
  const N = nightness();
  const D = DIFF[survival.diff];
  const day = dayOf();
  const zn = zoneOf(player.x, player.z);
  const target = Math.min(
    40,
    Math.round((14 + day * 3) * D.pop * (1 + 0.6 * N) * (zn === 'town' ? 1 : zn === 'farm' ? 0.6 : 0.45)),
  );
  const alive = zombies.filter(z => !z.dead);
  for (const z of alive) if (!z.chase && Math.hypot(z.x - player.x, z.z - player.z) > (openWorld ? 96 : 62)) z.dead = 99;

  spawnTimer -= dt;
  if (spawnTimer > 0 || alive.length >= target) return;
  spawnTimer = 1.5 + Math.random() * 2;
  let x;
  let z;
  let k = 0;
  do {
    const a = Math.random() * 6.283;
    const dd = openWorld ? 46 + Math.random() * 30 : 32 + Math.random() * 20;
    x = player.x + Math.cos(a) * dd;
    z = player.z + Math.sin(a) * dd;
    k++;
    // out in the open they come from behind or from far away, never out of thin air in front of you
    if (
      openWorld &&
      dd < 68 &&
      k < 20 &&
      nightness() < 0.5 &&
      (-Math.sin(player.yaw) * (x - player.x) - Math.cos(player.yaw) * (z - player.z)) / dd > 0.4
    ) {
      x = 1e6;
      continue;
    }
  } while ((blocked(x, z, 1) || insideHouse(x, z) >= 0 || Math.abs(x) > mapW / 2 - 3 || Math.abs(z) > mapD / 2 - 3) && k < 30);
  if (k >= 30) return;
  const grp = { wd: Math.random() * 6.283 };
  const n = Math.min(target - alive.length, 1 + Math.floor(Math.random() * 4));
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    let t = 'walker';
    if (r < Math.min(0.15, 0.02 + day * 0.01 + N * 0.05) * (D.zs > 1.2 ? 2 : 1)) t = 'runner';
    else if (r > 1 - Math.min(0.1, 0.01 + day * 0.01)) t = 'brute';
    const d = ZOMBIE_TYPES[t];
    const zx = x + (Math.random() - 0.5) * 3;
    const zz = z + (Math.random() - 0.5) * 3;
    if (blocked(zx, zz, 0.5)) continue;
    const zo = addZombie(
      t,
      zx,
      zz,
      d.hp * (1 + (day - 1) * 0.06),
      d.spd * D.zs * (t === 'walker' ? 0.78 : 1) * (0.85 + Math.random() * 0.3) * (1 + Math.min(day, 10) * 0.012),
    );
    zo.grp = grp;
    zo.wd = grp.wd;
  }
}
function alertNear(r) {
  for (const z of zombies) {
    if (!z.dead && Math.hypot(z.x - player.x, z.z - player.z) < r) {
      if (gameMode !== 'surv') {
        z.alert = 8;
        continue;
      }
      if (!z.chase) {
        z.tx = player.x + (Math.random() - 0.5) * 4;
        z.tz = player.z + (Math.random() - 0.5) * 4;
        z.inv = 1;
      }
    }
  }
}
// saves
const SAVES_KEY = 'ultimaLuzSaves';
function readSaves() {
  try {
    const a = JSON.parse(storage.get(SAVES_KEY) || '[]');
    return [0, 1, 2].map(i => (a[i] && typeof a[i] === 'object' ? a[i] : null));
  } catch {
    return [null, null, null];
  }
}
function writeSaves(a) {
  return storage.set(SAVES_KEY, JSON.stringify(a));
}
function saveGame(quiet) {
  if (gameMode !== 'surv' || !survival || state === 'over') return false;
  const a = readSaves();
  a[survival.slot] = {
    v: openWorld ? 4 : 3,
    pumps: pumps.map(q => q.stock),
    fields: fields.map(f => f.stock),
    at: Date.now(),
    seed: survival.seed,
    diff: survival.diff,
    traits: survival.traits,
    clock: survival.clock,
    kills,
    p: {
      x: player.x,
      z: player.z,
      yaw: player.yaw,
      hp: player.hp,
      food: player.food,
      sk: player.sk,
      sick: player.sick,
      crops: crops.map(c => [+c.x.toFixed(2), +c.z.toFixed(2), +c.g.toFixed(3), Math.round(c.wat)]),
      water: player.water,
      tired: player.tired,
      wounds: player.wounds,
      inf: player.inf,
      cloth: player.cloth,
      wear: player.wear,
      pack: player.pack,
      spare: player.spare,
      bag: player.bag,
      owned: player.owned,
      ammo: player.ammo,
      res: player.res.map(v => (v === Infinity ? -1 : v)),
      w: player.w,
      keys: player.keys,
      mels: player.mels,
      meq: player.meq,
      car: player.car ? player.car.id : -1,
    },
    cars: cars.map(c => [
      c.id,
      +c.cx.toFixed(2),
      +c.cz.toFixed(2),
      +c.a.toFixed(3),
      Math.round(c.fuel),
      Math.round(c.hp),
      c.dead ? 1 : 0,
      c.type === 'bus' ? { s: c.stash, b: c.bar } : 0,
    ]),
    conts: crates.filter(c => c.items).map(c => [c.id, c.items]),
    builds: builds.map(o => [
      o.k,
      +o.x.toFixed(2),
      +o.z.toFixed(2),
      o.rot,
      Math.round(o.hp),
      o.k === 'box' ? { s: o.stash } : o.k === 'fire' ? { b: Math.round(o.burn) } : 0,
    ]),
    doors: doors
      .filter(o => o.open || o.bar || o.hp < 80 || o.broken)
      .map(o => [o.id, o.open ? 1 : 0, Math.round(o.hp), o.bar, o.broken ? 1 : 0]),
    zs: zombies
      .filter(z => !z.dead)
      .slice(0, 30)
      .map(z => [+z.x.toFixed(1), +z.z.toFixed(1), z.t, +z.hp.toFixed(2)]),
  };
  const ok = writeSaves(a);
  if (!quiet) {
    say(ok ? 'Partida guardada' : 'No se pudo guardar', 1.4);
  }
  survival.saveT = 60;
  return ok;
}
function deleteSave(i) {
  const a = readSaves();
  a[i] = null;
  writeSaves(a);
}

function survivalTick(dt) {
  survival.clock += dt / DAY_LENGTH;
  const D = DIFF[survival.diff];
  player.food = Math.max(0, player.food - ((dt * 100) / (DAY_LENGTH * 1.25)) * D.hun * player.m.hun);
  if (player.food <= 0) {
    player.starve = (player.starve || 0) + dt;
    if (player.starve > 2) {
      player.starve = 0;
      player.hp -= 3;
      $('vig').style.opacity = 0.6;
      if (player.hp <= 0) {
        player.hp = 0;
        gameOver();
        return;
      }
    }
  }
  if (needsTick(dt, false)) return;
  if (player.food < 25 && !player.hungerWarn) {
    player.hungerWarn = 1;
    say('Tienes hambre. Come algo (C)', 2);
  }
  if (player.food > 40) player.hungerWarn = 0;
  const prevDay = Math.floor(survival.clock - dt / DAY_LENGTH);
  if (Math.floor(survival.clock) > prevDay) {
    const d = dayOf();
    say(
      d === powerOffDay()
        ? `Día ${d}. Se ha ido la luz en todo el barrio`
        : d === waterOffDay()
          ? `Día ${d}. Las fuentes ya no traen agua limpia`
          : `Día ${d}`,
      3,
    );
    applyUtilities();
  }
  spawnSurvival(dt);
  survival.saveT -= dt;
  if (survival.saveT <= 0) saveGame(true);
}
