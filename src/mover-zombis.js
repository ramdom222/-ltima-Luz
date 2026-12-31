// Movimiento de los zombis y de las partículas.
function updateZombies(dt, live) {
  if (openWorld && (flowStale || Math.max(Math.abs(player.x - gridX - gridW / 2), Math.abs(player.z - gridZ - gridH / 2)) > 28))
    initFlow();
  flowTimer -= dt;
  if (flowTimer <= 0 || cellOf(player.x, player.z) !== flowCell) {
    flowTimer = 0.4;
    buildFlow();
  }
  for (const z of zombies) {
    const m = z.m;
    if (z.dead) {
      z.dead += dt;
      m.g.rotation.x = Math.max(-Math.PI / 2, -z.dead * 5);
      z.y = groundY(z.x, z.z);
      m.g.position.y = z.y + (gameMode === 'surv' ? 0.12 * Math.min(1, z.dead * 3) : z.dead > 1.5 ? -(z.dead - 1.5) * 0.6 : 0);
      continue;
    }
    if (z.stun > 0) {
      z.stun -= dt;
      z.down = Math.max(0, (z.down || 0) - dt);
      z.y = groundY(z.x, z.z);
      m.g.position.set(z.x, z.y + (z.down > 0 ? 0.25 : 0), z.z);
      m.g.rotation.x = z.down > 0 ? -Math.PI / 2 : 0;
      m.mats.forEach(mt => mt.emissive.setHex(z.hit > 0 ? 0x884444 : 0));
      z.hit -= dt;
      continue;
    }
    const d = ZOMBIE_TYPES[z.t];
    const dx = player.x - z.x;
    const dz = player.z - z.z;
    const dist = Math.hypot(dx, dz) || 1;
    z.a = Math.atan2(dx, dz);
    z.ph += dt * z.spd * 3.2;
    z.hit -= dt;
    z.atk -= dt;
    const wob = Math.sin(z.ph * 0.5) * 0.3;
    const sp = live ? z.spd : z.spd * 0.3;
    let ang = z.a;
    let sp2 = sp;
    if (gameMode === 'surv' && live) {
      z.alert -= dt;
      const N = nightness();
      const det = (17 - 4 * N) * player.m.detect * (player.sneak ? 0.45 : 1) * (1 - 0.07 * skillLevel('snk'));
      const fc = z.face === undefined ? z.a : z.face;
      const fd = Math.abs(Math.atan2(Math.sin(z.a - fc), Math.cos(z.a - fc)));
      let sees = false;
      if (dist < (fd < 1.2 ? det : det * 0.35)) {
        z.losT = (z.losT || 0) - dt;
        if (z.losT <= 0) {
          z.losT = 0.25;
          z.los = lineOfSight(z.x, z.z, player.x, player.z);
        }
        sees = z.los;
      }
      const hears = dist < player.noiseR * player.m.detect;
      z.mem = (z.mem || 0) - dt;
      if (sees || hears || z.alert > 0) {
        if (!z.chase && dist < 16 && Math.random() < 0.5) tone(110 + Math.random() * 30, 70, 0.5, 0.05);
        z.chase = true;
        if (sees || hears) z.mem = 7;
        z.tx = player.x;
        z.tz = player.z;
        z.inv = 0;
      } else if (z.chase && z.mem <= 0) {
        z.chase = false;
        z.inv = 1;
      }
      if (!z.chase) {
        if (z.inv) {
          const ix = z.tx - z.x;
          const iz = z.tz - z.z;
          if (Math.hypot(ix, iz) < 1.5) {
            z.inv = 0;
            z.wt = 2;
          } else {
            ang = Math.atan2(ix, iz);
            sp2 = sp * 0.75;
          }
        } else {
          z.wt -= dt;
          if (z.wt <= 0) {
            z.wt = 3 + Math.random() * 4;
            z.wd = z.grp && Math.random() < 0.7 ? z.grp.wd : Math.random() * 6.283;
          }
          ang = z.wd;
          sp2 = sp * 0.3;
        }
      } else if (dist < 2.4) {
        sp2 = sp * 1.35;
      }
    }
    if ((z.chase || gameMode !== 'surv') && dist > 3) {
      const fl = flowDir(z.x, z.z);
      if (fl !== null) ang = fl;
    }
    z.face =
      z.face === undefined ? ang : z.face + Math.atan2(Math.sin(ang - z.face), Math.cos(ang - z.face)) * Math.min(1, dt * 6);
    if (dist > z.r + player.r + 0.25) {
      const mvA = ang + (dist > 3 ? wob * 0.5 : wob);
      z.x += Math.sin(mvA) * sp2 * dt;
      z.z += Math.cos(mvA) * sp2 * dt;
    }
    for (const o of zombies) {
      if (o === z || o.dead) continue;
      const ox = z.x - o.x;
      const oz = z.z - o.z;
      const od = Math.hypot(ox, oz);
      const mm = z.r + o.r;
      if (od < mm && od > 0) {
        const p = (mm - od) / 2;
        z.x += (ox / od) * p;
        z.z += (oz / od) * p;
      }
    }
    pushOut(z);
    if (gameMode === 'surv' && live && z.chase) {
      z.sT = (z.sT || 0) + dt;
      if (z.sT > 1) {
        z.stuck =
          Math.hypot(z.x - (z.px === undefined ? z.x + 9 : z.px), z.z - (z.pz === undefined ? z.z : z.pz)) < 0.4 && dist > 1.6;
        z.px = z.x;
        z.pz = z.z;
        z.sT = 0;
      }
      if (z.stuck) {
        z.bT = (z.bT || 0) - dt;
        if (z.bT <= 0) {
          z.bT = 1.2;
          const t = bashTarget(z);
          if (t) {
            bash(z, t);
            m.aL.rotation.x = m.aR.rotation.x = -2.4;
          }
        }
      }
    }
    if (
      live &&
      (z.chase || gameMode !== 'surv') &&
      dist < z.r + (player.car ? 2.3 : player.r + 0.7) &&
      z.atk <= 0 &&
      !(gameMode === 'surv' && !player.car && segBlocked(z.x, z.z, player.x, player.z))
    ) {
      z.atk = 1;
      if (player.car) {
        player.car.hp -= d.dmg * 0.3 * (1 - 0.25 * (player.car.bar || 0));
        shake = 0.25;
        tone(140, 70, 0.2, 0.12);
      } else if (player.inv <= 0) {
        player.hp -= d.dmg * (gameMode === 'surv' ? DIFF[survival.diff].zd * player.m.taken : 1);
        if (gameMode === 'surv' && player.hp > 0) woundHit(z);
        player.inv = 0.5;
        shake = 0.5;
        $('vig').style.opacity = 1;
        tone(180, 60, 0.25, 0.18);
        player.x += (dx / dist) * 0.5;
        player.z += (dz / dist) * 0.5;
        pushOut(player);
        if (player.hp <= 0) {
          if (tutorialStep) {
            player.hp = 1;
          } else {
            player.hp = 0;
            gameOver();
          }
        }
      }
    }
    z.y = groundY(z.x, z.z);
    m.g.rotation.x = 0;
    m.g.position.set(z.x, z.y, z.z);
    m.g.rotation.y = dist < 3 && (z.chase || gameMode !== 'surv') ? z.a : z.face;
    const sw = Math.sin(z.ph) * 0.6;
    m.lL.rotation.x = sw;
    m.lR.rotation.x = -sw;
    m.aL.rotation.x = -Math.PI / 2 + Math.sin(z.ph * 0.7) * 0.15;
    m.aR.rotation.x = -Math.PI / 2 - Math.sin(z.ph * 0.7) * 0.15;
    m.head.rotation.z = Math.sin(z.ph * 0.4) * 0.2;
    const em = z.hit > 0 ? 0x884444 : 0x000000;
    m.mats.forEach(mt => mt.emissive.setHex(em));
    if (live && Math.random() < 0.0015 && dist < 20 && z.chase) tone(90 + Math.random() * 40, 55, 0.6, 0.06 * (1 - dist / 20));
  }
  zombies = zombies.filter(z => {
    if (z.dead > (gameMode === 'surv' ? 1.2 : 4)) {
      if (gameMode === 'surv' && !z.tut) {
        corpses.push({ x: z.x, z: z.z, m: z.m, corpse: true, age: 0 });
        if (corpses.length > 12) removeZombie(corpses.shift());
      } else {
        removeZombie(z);
      }
      return false;
    }
    return true;
  });
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i];
    c.age += dt;
    if (c.age > 420 || (c.looted && c.age > 120)) {
      if (c.age > 420 || Math.hypot(c.x - player.x, c.z - player.z) > 40) {
        removeZombie(c);
        corpses.splice(i, 1);
      }
    }
  }
}
function updateParticles(dt) {
  for (const p of pickups) {
    p.m.rotation.y += dt * 1.5;
    p.m.position.y = p.y + 0.6 + Math.sin(time * 3 + p.x) * 0.12;
    p.m.visible = p.life > 3 || Math.floor(time * 8) % 2 === 0;
  }
  for (const p of parts) {
    p.v.y -= 9 * dt;
    p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < p.g) {
      p.m.position.y = p.g;
      p.v.set(0, 0, 0);
    }
    p.life -= dt;
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i].life <= 0) {
      scene.remove(parts[i].m);
      parts.splice(i, 1);
    }
  }
}
