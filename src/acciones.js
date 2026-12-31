// Disparar, recargar, esquivar y chocar.
// ---------- actions ----------
const distTo = (x, z) => Math.hypot(x - player.x, z - player.z);
const distToBox = b => distTo(Math.max(b.x, Math.min(player.x, b.x + b.w)), Math.max(b.z, Math.min(player.z, b.z + b.d)));
// the closest item of the list, or null when none is nearer than `range`
function nearest(list, range, dist) {
  let found = null;
  for (const item of list) {
    const d = dist(item);
    if (d < range) {
      range = d;
      found = item;
    }
  }
  return found;
}
function reload() {
  if (player.w === 3) return;
  const w = WEAPONS[player.w];
  if (player.rl > 0 || player.ammo[player.w] >= w.mag || player.res[player.w] <= 0) return;
  player.rl = w.reload * player.m.reload;
  tutorialHit('reload');
  tone(220, 160, 0.12, 0.05, 'square');
}
function dash() {
  if (player.dashCd > 0) return;
  if (player.sneak) toggleSneak();
  player.dash = 0.22;
  player.dashCd = 1.2;
  player.inv = Math.max(player.inv, 0.3);
  tutorialHit('dash');
  noise(0.15, 900, 0.15);
}
const fwd = new T.Vector3();
const tmpV = new T.Vector3();
const ray = new T.Vector3();
const orig = new T.Vector3();
const hitP = new T.Vector3();
function raySphere(o, d, cx, cy, cz, r) {
  const lx = cx - o.x;
  const ly = cy - o.y;
  const lz = cz - o.z;
  const tca = lx * d.x + ly * d.y + lz * d.z;
  if (tca < 0) return Infinity;
  const d2 = lx * lx + ly * ly + lz * lz - tca * tca;
  if (d2 > r * r) return Infinity;
  return tca - Math.sqrt(r * r - d2);
}
function rayBox(o, d, b) {
  let t0 = 0;
  let t1 = 1e9;
  const y0 = b.y0 || 0;
  const mn = [b.x, y0, b.z];
  const mx = [b.x + b.w, y0 + b.h, b.z + b.d];
  const oo = [o.x, o.y, o.z];
  const dd = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dd[i]) < 1e-9) {
      if (oo[i] < mn[i] || oo[i] > mx[i]) return Infinity;
      continue;
    }
    let a = (mn[i] - oo[i]) / dd[i];
    let c = (mx[i] - oo[i]) / dd[i];
    if (a > c) {
      const q = a;
      a = c;
      c = q;
    }
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
}
let hitT = 0;
function rayGround(o, d) {
  for (let t = 1; t < 60; t += 1.2) if (o.y + d.y * t < groundY(o.x + d.x * t, o.z + d.z * t)) return Math.max(0.1, t - 0.6);
  return Infinity;
}
function shoot() {
  if (player.w === 3) {
    melee();
    return;
  }
  const w = WEAPONS[player.w];
  if (player.rl > 0 || player.cd > 0) return;
  if (player.ammo[player.w] <= 0) {
    if (player.res[player.w] > 0) {
      reload();
    } else {
      player.cd = 0.3;
      tone(900, 700, 0.03, 0.04, 'square');
      if (player.w) cycle(-1);
    }
    return;
  }
  player.cd = w.rate;
  player.ammo[player.w]--;
  tutorialHit('shoot');
  makeNoise([28, 40, 32][player.w]);
  const spr = w.spread * player.m.spread * (gameMode === 'surv' && player.tired > 75 ? 1.35 : 1) * (1 - 0.08 * skillLevel('aim'));
  player.kick = w.kick;
  player.flash = 0.06;
  shake = Math.max(shake, player.w === 1 ? 0.5 : 0.15);
  noise(player.w === 1 ? 0.3 : 0.13, player.w === 1 ? 1400 : 2400, player.w === 1 ? 0.45 : 0.25);
  cam.getWorldPosition(orig);
  // touch players get a little aim help: snap to a zombie close to the crosshair
  let assist = null;
  if (isMobile()) {
    fwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
    let bestA = 0.14;
    for (const z of zombies) {
      if (z.dead) continue;
      const s = ZOMBIE_TYPES[z.t].s;
      tmpV.set(z.x - orig.x, (z.y || 0) + 1.25 * s - orig.y, z.z - orig.z);
      const d = tmpV.length();
      if (d > 35) continue;
      const a = Math.acos(Math.min(1, tmpV.dot(fwd) / d));
      if (a < bestA) {
        bestA = a;
        assist = tmpV.clone().divideScalar(d);
      }
    }
  }
  const near60 = openWorld ? obstaclesNear(orig.x, orig.z, 60) : obstacles;
  for (let i = 0; i < w.pel; i++) {
    if (assist) {
      ray
        .set(
          assist.x + (Math.random() - 0.5) * 2 * spr,
          assist.y + (Math.random() - 0.5) * 2 * spr,
          assist.z + (Math.random() - 0.5) * 2 * spr,
        )
        .normalize();
    } else {
      ray
        .set((Math.random() - 0.5) * 2 * spr, (Math.random() - 0.5) * 2 * spr, -1)
        .normalize()
        .applyQuaternion(cam.quaternion);
    }
    let best = Infinity;
    let bz = null;
    let head = false;
    for (const z of zombies) {
      if (z.dead) continue;
      const s = ZOMBIE_TYPES[z.t].s;
      const zy = z.y || 0;
      const tb = Math.min(
        raySphere(orig, ray, z.x, zy + 1.1 * s, z.z, 0.36 * s),
        raySphere(orig, ray, z.x, zy + 0.5 * s, z.z, 0.3 * s),
      );
      const th = raySphere(orig, ray, z.x, zy + 1.72 * s, z.z, 0.24 * s);
      if (th < best && th <= tb) {
        best = th;
        bz = z;
        head = true;
      } else if (tb < best) {
        best = tb;
        bz = z;
        head = false;
      }
    }
    let wall = Infinity;
    for (const o of near60) {
      const t = rayBox(orig, ray, o);
      if (t < wall) wall = t;
    }
    const gr = openWorld ? rayGround(orig, ray) : ray.y < 0 ? -orig.y / ray.y : Infinity;
    if (bz && best < wall && best < gr && best < 60) {
      hitP.copy(ray).multiplyScalar(best).add(orig);
      bz.hp -= w.dmg * player.m.dmg * (head ? 2 : 1) * (1 + 0.04 * skillLevel('aim'));
      gainXp('aim', head ? 2 : 1);
      bz.hit = 0.1;
      hitT = 0.12;
      bz.alert = 8;
      bz.chase = true;
      const kb = bz.t === 'brute' ? 0.05 : 0.18;
      bz.x += ray.x * kb;
      bz.z += ray.z * kb;
      spawnPart(hitP, 0x7a1a15, head ? 10 : 6);
      blood(bz.x, bz.z, 0.6);
      if (bz.hp <= 0) killZombie(bz, head);
    } else {
      const t = Math.min(wall, gr, 60);
      if (t < 60) {
        hitP.copy(ray).multiplyScalar(t).add(orig);
        spawnPart(hitP, 0xbbbbbb, 3, 2);
      }
    }
  }
  if (player.ammo[player.w] === 0 && player.res[player.w] > 0) reload();
}
function killZombie(z, head) {
  const d = ZOMBIE_TYPES[z.t];
  z.dead = 0.001;
  kills++;
  score += d.pts + (head ? 5 : 0);
  blood(z.x, z.z, z.t === 'brute' ? 2 : 1.3);
  noise(0.25, 500, 0.2);
  if (head) {
    say('¡Tiro a la cabeza!', 0.9);
  }
  if (z.tut) return;
  const r = Math.random() * (gameMode === 'surv' ? 1.6 : 1);
  if (r < (z.t === 'brute' ? 0.9 : 0.12)) addPickup(z.x, z.z, 'ammo');
  else if (r < (z.t === 'brute' ? 1 : 0.18)) addPickup(z.x, z.z, 'hp');
}
function gameOver() {
  state = 'over';
  engineOff();
  mouseDown = false;
  fireHeld = false;
  updateTouchUI();
  skipBtn.classList.add('hide');
  $('tut').style.display = 'none';
  unlock();
  tone(200, 40, 1.2, 0.25);
  if (gameMode === 'surv') {
    const info = { days: dayOf(), slot: survival.slot, cause: player.cause };
    deleteSave(survival.slot);
    setTimeout(() => showOverlay('over', info), 800);
    return;
  }
  const nb = score > best;
  if (nb) {
    best = score;
    storage.set('ultimaLuzBest', best);
  }
  setTimeout(() => showOverlay('over', { nb }), 800);
}

// ---------- collision ----------
function pushOut(e) {
  if (openWorld) {
    if (tooDeep(e.x, e.z) && e.lx !== undefined) {
      if (!tooDeep(e.x, e.lz)) {
        e.z = e.lz;
      } else if (!tooDeep(e.lx, e.z)) {
        e.x = e.lx;
      } else {
        e.x = e.lx;
        e.z = e.lz;
      }
    } else if (!tooDeep(e.x, e.z)) {
      e.lx = e.x;
      e.lz = e.z;
    }
  }
  for (const o of obstaclesNear(e.x, e.z, e.r + 0.2)) {
    const cx = Math.max(o.x, Math.min(e.x, o.x + o.w));
    const cz = Math.max(o.z, Math.min(e.z, o.z + o.d));
    const dx = e.x - cx;
    const dz = e.z - cz;
    const d = Math.hypot(dx, dz);
    if (d < e.r) {
      if (d > 0) {
        e.x = cx + (dx / d) * e.r;
        e.z = cz + (dz / d) * e.r;
      } else {
        const l = e.x - o.x;
        const r = o.x + o.w - e.x;
        const t = e.z - o.z;
        const b = o.z + o.d - e.z;
        const m = Math.min(l, r, t, b);
        if (m === l) e.x = o.x - e.r;
        else if (m === r) e.x = o.x + o.w + e.r;
        else if (m === t) e.z = o.z - e.r;
        else e.z = o.z + o.d + e.r;
      }
    }
  }
}
