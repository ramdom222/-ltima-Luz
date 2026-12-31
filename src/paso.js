// Lo que pasa en cada instante de juego.
// ---------- update ----------
let last = performance.now();
function update(dt) {
  time += dt;
  let mf = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  let ms = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  const tr =
    1.6 *
    sensitivity *
    Math.min(1, 0.5 + (keys.turnT = keys.arrowleft || keys.q || keys.arrowright || keys.e ? (keys.turnT || 0) + dt : 0) * 2.5);
  if (!player.car) {
    if (keys.arrowleft || keys.q) look(-tr * dt, 0, 1);
    if (keys.arrowright || keys.e) look(tr * dt, 0, 1);
  }
  player.run = !!keys.shift && !player.sneak;
  if (touchMove) {
    const dx = touchMove.x - touchMove.ox;
    const dy = touchMove.y - touchMove.oy;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      const k = 1 / Math.max(d, JOY_RADIUS);
      ms = dx * k;
      mf = -dy * k;
    }
    if (d > JOY_RADIUS * 1.15 && !player.sneak) player.run = true;
  }
  const ml = Math.hypot(mf, ms);
  if (ml > 1) {
    mf /= ml;
    ms /= ml;
  }
  if (player.car) {
    drive(dt, mf, ms);
  } else {
    let wk = 1;
    if (gameMode === 'surv') {
      const ow = carriedWeight() / carryCapacity();
      if (ow > 1) wk = ow > 1.4 ? 0.5 : 0.72;
      if (player.tired > 75) wk *= player.tired >= 100 ? 0.75 : 0.9;
      if (player.inf > 0.7) wk *= 0.85;
    }
    if (gameMode === 'surv' && ml > 0) {
      gainXp('fit', dt * (player.dash > 0 ? 0.6 : 0.04));
      if (player.sneak && zombies.some(z => !z.dead && !z.chase && Math.hypot(z.x - player.x, z.z - player.z) < 15))
        gainXp('snk', dt * 0.7);
    }
    const sp =
      4.6 *
      player.m.spd *
      wk *
      (1 + 0.02 * skillLevel('fit')) *
      (player.run && gameMode === 'surv' ? 1.45 : 1) *
      (player.sneak ? 0.5 : 1) *
      (player.dash > 0 ? 3 : 1);
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);
    let hill = 1;
    if (openWorld && ml > 0) {
      const ux = fx * mf + rx * ms;
      const uz = fz * mf + rz * ms;
      const q = Math.hypot(ux, uz) || 1;
      const up = (groundY(player.x + (ux / q) * 0.8, player.z + (uz / q) * 0.8) - groundY(player.x, player.z)) / 0.8;
      hill = up > 1.5 ? 0.12 : up > 0 ? 1 / (1 + up * 0.9) : 1;
    }
    player.x += (fx * mf + rx * ms) * sp * hill * dt;
    player.z += (fz * mf + rz * ms) * sp * hill * dt;
    pushOut(player);
    if (ml > 0) player.bob += dt * (player.dash > 0 ? 18 : player.sneak ? 6 : 10);
  }
  player.noiseR = Math.max(
    ml > 0 && !player.car
      ? player.sneak
        ? 1.5
        : player.dash > 0
          ? 13
          : player.run
            ? 11
            : 5.5
      : player.car
        ? 8 + Math.abs(player.car.spd) * 0.8
        : 0,
    player.noiseR - 16 * dt,
  );
  player.swing -= dt;
  player.cd -= dt;
  player.inv -= dt;
  player.dash -= dt;
  player.dashCd -= dt;
  player.flash = (player.flash || 0) - dt;
  player.kick *= 0.82;
  hitT -= dt;
  if (player.rl > 0) {
    player.rl -= dt;
    if (player.rl <= 0) {
      const w = WEAPONS[player.w];
      const got = Math.min(w.mag - player.ammo[player.w], player.res[player.w]);
      player.ammo[player.w] += got;
      if (player.res[player.w] !== Infinity) player.res[player.w] -= got;
      tone(500, 700, 0.06, 0.05, 'square');
    }
  }
  if (player.build) updateBuild();
  else if (!player.car && (mouseDown || fireHeld || keys.f || keys.enter)) shoot();

  if (tutorialStep) {
    updateTutorial(dt);
  } else if (gameMode === 'surv') {
    survivalTick(dt);
  } else if (toSpawn > 0) {
    spawnT -= dt;
    if (spawnT <= 0 && zombies.filter(z => !z.dead).length < 28) {
      spawnZombie();
      toSpawn--;
      spawnT = Math.max(0.3, 1.4 - wave * 0.08) * (0.6 + Math.random() * 0.8);
    }
  } else if (!zombies.some(z => !z.dead)) {
    if (breakT <= 0) {
      breakT = 4;
      say(`Oleada ${wave} superada`);
      score += wave * 25;
      player.hp = Math.min(100, player.hp + 15);
    }
    breakT -= dt;
    if (breakT <= 0) nextWave();
  }
  if (state !== 'play') return;
  updateZombies(dt, true);

  for (const p of pickups) {
    p.life -= dt;
    if (Math.hypot(p.x - player.x, p.z - player.z) < 1.1) {
      p.life = 0;
      tone(600, 1200, 0.12, 0.08, 'triangle');
      if (p.t === 'hp') {
        player.hp = Math.min(100, player.hp + 25);
        say('+25 de vida', 1);
        tutorialHit('hp');
      }
      if (p.t === 'ammo') {
        const opts = [0, 1, 2].filter(i => player.owned[i] && isFinite(player.res[i]));
        if (opts.length) {
          const i = opts[Math.floor(Math.random() * opts.length)];
          const n = i === 2 ? 40 : 8;
          player.res[i] += n;
          say(`+${n} balas de ${WEAPONS[i].n.toLowerCase()}`, 1);
        } else {
          score += 20;
          say('+20 puntos', 1);
        }
      }
      if (p.t === 'gun') {
        player.owned[p.w] = true;
        player.res[p.w] += p.w === 1 ? 18 : 90;
        player.ammo[p.w] = WEAPONS[p.w].mag;
        setGun(p.w);
        say(`Tienes ${WEAPONS[p.w].n.toLowerCase()} (tecla ${p.w + 1})`);
        tutorialHit('gun');
      }
    }
  }
  pickups = pickups.filter(p => {
    if (p.life <= 0) {
      scene.remove(p.m);
      return false;
    }
    return true;
  });
  msgT -= dt;
  shake *= 0.85;
}
