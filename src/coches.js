// Conducir.
// ---------- cars: find the keys in crates, then drive ----------
const headlight = new T.SpotLight(0xfff0c8, 0, 48, 0.5, 0.45, 1.1);
headlight.position.set(0, -50, 0);
scene.add(headlight, headlight.target);
let engine = null;
function engineOn() {
  if (!audioCtx || engine) return;
  try {
    const o = audioCtx.createOscillator();
    const f = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    o.type = 'sawtooth';
    f.type = 'lowpass';
    f.frequency.value = 380;
    g.gain.value = 0;
    o.connect(f);
    f.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    engine = { o, g };
  } catch {
    /* no engine sound */
  }
}
function engineOff() {
  if (!engine) return;
  try {
    engine.g.gain.value = 0;
    engine.o.stop();
  } catch {
    /* it had already stopped */
  }
  engine = null;
}
function parkedBox(c) {
  const ca = Math.abs(Math.cos(c.a));
  const sa = Math.abs(Math.sin(c.a));
  const ex = (ca * c.L) / 2 + (sa * c.W) / 2;
  const ez = (sa * c.L) / 2 + (ca * c.W) / 2;
  c.x = c.cx - ex;
  c.z = c.cz - ez;
  c.w = ex * 2;
  c.d = ez * 2;
}
function updateCarObstacle(c) {
  obstaclesDirty = true;
  if (!gridBlocked) return;
  const i0 = Math.max(0, Math.floor(c.x - gridX) - 1);
  const i1 = Math.min(gridW - 1, Math.floor(c.x + c.w - gridX) + 1);
  const j0 = Math.max(0, Math.floor(c.z - gridZ) - 1);
  const j1 = Math.min(gridH - 1, Math.floor(c.z + c.d - gridZ) + 1);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) gridBlocked[j * gridW + i] = blockKind(gridX + i + 0.5, gridZ + j + 0.5, 0.42);
  flowCell = -1;
}
function nearCar() {
  return nearest(cars, 0, c => distTo(c.cx, c.cz) - c.near);
}
function enterCar(c, quiet) {
  const i = obstacles.indexOf(c);
  if (i >= 0) obstacles.splice(i, 1);
  updateCarObstacle(c);
  player.car = c;
  c.spd = 0;
  player.rl = 0;
  player.yaw = c.a - Math.PI / 2;
  player.pitch = -0.06;
  player.x = c.cx;
  player.z = c.cz;
  document.body.classList.add('drive');
  if (!quiet) {
    tone(120, 240, 0.35, 0.08);
    say(isMobile() ? 'Al volante. Joystick: acelerar y girar' : 'Al volante. W/S acelerar y frenar, A/D girar', 2.4);
  }
}
function exitCar(force) {
  const c = player.car;
  if (!c) return;
  if (!force && Math.abs(c.spd) > 2.5) {
    c.brk = true;
    say('Frenando para bajar…', 1);
    return;
  }
  const ca = Math.cos(c.a);
  const sa = Math.sin(c.a);
  let spot0 = null;
  const sw = c.W / 2 + 0.95;
  const ln = c.L / 2 + 0.9;
  for (const [lf, lr] of [
    [c.L / 4, -sw],
    [0, -sw],
    [0, sw],
    [-ln, 0],
    [ln, 0],
    [-c.L / 4, -sw],
    [c.L / 4, sw],
  ]) {
    const x = c.cx + ca * lf + sa * lr;
    const z = c.cz - sa * lf + ca * lr;
    if (!blocked(x, z, 0.45) && Math.abs(x) < mapW / 2 - 1.5 && Math.abs(z) < mapD / 2 - 1.5) {
      spot0 = { x, z };
      break;
    }
  }
  if (!spot0 && !force) {
    say('No hay sitio para bajar aquí', 1);
    return;
  }
  c.spd = 0;
  parkedBox(c);
  obstacles.push(c);
  updateCarObstacle(c);
  player.car = null;
  engineOff();
  document.body.classList.remove('drive');
  if (spot0) {
    player.x = spot0.x;
    player.z = spot0.z;
  } else {
    player.x = c.cx;
    player.z = c.cz;
    pushOut(player);
  }
}
function refuel() {
  const c = player.car;
  if (!c) return;
  if (player.bag.gas <= 0) {
    say('No tienes gasolina. Búscala en las cajas', 1.4);
    return;
  }
  if (c.fuel >= 95) {
    say('El depósito está lleno', 1);
    return;
  }
  player.bag.gas--;
  c.fuel = Math.min(100, c.fuel + 50);
  tone(300, 200, 0.4, 0.05, 'triangle');
  say('+50 % de gasolina', 1.2);
}
function carHits(c) {
  const ca = Math.cos(c.a);
  const sa = Math.sin(c.a);
  for (const off of c.offs) {
    const x = c.cx + ca * off;
    const z = c.cz - sa * off;
    const r = c.rr;
    if (Math.abs(x) > mapW / 2 - 1 - r || Math.abs(z) > mapD / 2 - 1 - r || tooDeep(x, z)) return true;
    for (const o of obstaclesNear(x, z, r + 0.1)) {
      const qx = Math.max(o.x, Math.min(x, o.x + o.w));
      const qz = Math.max(o.z, Math.min(z, o.z + o.d));
      if ((x - qx) ** 2 + (z - qz) ** 2 < r * r) return true;
    }
  }
  return false;
}
function drive(dt, mf, ms) {
  const c = player.car;
  let st = -ms;
  if (keys.arrowleft) st = 1;
  if (keys.arrowright) st = -1;
  if (c.fuel <= 0 && mf !== 0) {
    mf = 0;
    if (!c.dryMsg) {
      c.dryMsg = 1;
      say('Sin gasolina. Echa con R si tienes un bidón', 2);
    }
  } else if (c.fuel > 0) {
    c.dryMsg = 0;
  }
  if (mf > 0) {
    c.spd += (c.spd < -0.2 ? 24 : c.acc) * mf * dt;
  } else if (mf < 0) {
    c.spd += (c.spd > 0.2 ? 24 : 7) * mf * dt;
  } else {
    const dr = (3 + Math.abs(c.spd) * 0.15) * dt;
    c.spd = Math.abs(c.spd) <= dr ? 0 : c.spd - Math.sign(c.spd) * dr;
  }
  if (c.brk) {
    mf = 0;
    if (Math.abs(c.spd) < 0.4) {
      c.brk = false;
      c.spd = 0;
      exitCar();
      if (!player.car) return;
    }
  }
  if (keys[' '] || c.brk) {
    const dr = 26 * dt;
    c.spd = Math.abs(c.spd) <= dr ? 0 : c.spd - Math.sign(c.spd) * dr;
  }
  c.spd = Math.max(-7, Math.min(c.vmax, c.spd));
  const turn = (st * Math.min(1, Math.abs(c.spd) / 2.5) * Math.sign(c.spd || 1) * c.trn) / (1 + Math.abs(c.spd) * 0.05);
  const pa = c.a;
  const px = c.cx;
  const pz = c.cz;
  c.a += turn * dt;
  c.cx += Math.cos(c.a) * c.spd * dt;
  c.cz -= Math.sin(c.a) * c.spd * dt;
  if (carHits(c)) {
    c.a = pa;
    c.cx = px;
    c.cz = pz;
    const imp = Math.abs(c.spd);
    if (imp > 4) {
      c.hp -= imp * 1.5;
      shake = Math.min(1, imp * 0.05);
      noise(0.3, 260, 0.22);
      alertNear(22);
    } else if (imp > 1) {
      noise(0.12, 300, 0.08);
    }
    c.spd = -c.spd * 0.25;
  }
  player.yaw += c.a - pa;
  c.fuel = Math.max(0, c.fuel - (0.03 + Math.abs(c.spd) * 0.026) * dt);
  // zombies: run them over when fast, push them aside when slow
  const ca = Math.cos(c.a);
  const sa = Math.sin(c.a);
  const as = Math.abs(c.spd);
  for (const z of zombies) {
    if (z.dead || Math.abs(z.x - c.cx) > c.L / 2 + 2 || Math.abs(z.z - c.cz) > c.L / 2 + 2) continue;
    for (const off of c.offs) {
      const x = c.cx + ca * off;
      const zz = c.cz - sa * off;
      const dx = z.x - x;
      const dz = z.z - zz;
      const d = Math.hypot(dx, dz) || 0.01;
      const m = c.rr + z.r;
      if (d >= m) continue;
      if (as > 4 && !(z.rh > time)) {
        z.rh = time + 0.5;
        z.hp -= as * 0.62;
        z.hit = 0.2;
        blood(z.x, z.z, 0.8);
        noise(0.18, 180, 0.2);
        c.hp -= z.t === 'brute' ? 7 : 1.5;
        c.spd *= z.t === 'brute' ? 0.3 : 0.82;
        if (z.hp <= 0) {
          killZombie(z, false);
          break;
        }
      }
      z.x = x + (dx / d) * m;
      z.z = zz + (dz / d) * m;
      break;
    }
  }
  carPose(c);
  if (openWorld && as > 0.5) c.spd -= Math.sin(c.pz || 0) * 7 * dt;
  player.x = c.cx;
  player.z = c.cz;
  player.bob = 0;
  if (!engine) engineOn();
  if (engine) {
    engine.o.frequency.setTargetAtTime(32 + as * 5.5 + (mf ? 8 : 0), audioCtx.currentTime, 0.08);
    engine.g.gain.setTargetAtTime(0.035, audioCtx.currentTime, 0.1);
  }
  c.nT = (c.nT || 0) - dt;
  if (c.nT <= 0) {
    c.nT = 1;
    alertNear(12 + as * 0.9);
  }
  if (c.hp < c.hpMax * 0.35 && Math.random() < dt * 6)
    spawnPart(new T.Vector3(c.cx + ca * (c.L / 2 - 0.2), c.y + 1, c.cz - sa * (c.L / 2 - 0.2)), 0x555555, 1, 1.2);
  if (c.hp <= 0) {
    c.hp = 0;
    c.dead = true;
    c.body.color.setHex(0x26231f);
    noise(0.6, 200, 0.3);
    shake = 1;
    player.hp -= 10 * player.m.taken;
    exitCar(true);
    say('¡El coche ha quedado destrozado!', 2.2);
    if (player.hp <= 0) {
      player.hp = 0;
      gameOver();
    }
  }
}
