// Lo que ven los zombis y cómo golpean puertas.
// ---------- zombie senses and bashing ----------
function lineOfSight(x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const L = Math.hypot(dx, dz);
  for (let t = 0.6; t < L - 0.6; t += 0.5) {
    const c = cellOf(x1 + (dx * t) / L, z1 + (dz * t) / L);
    if (c >= 0 && gridBlocked[c] && gridBlocked[c] !== 0) {
      const o = obstaclesNear(x1 + (dx * t) / L, z1 + (dz * t) / L, 0.5).find(o => {
        const x = x1 + (dx * t) / L;
        const z = z1 + (dz * t) / L;
        return x > o.x - 0.05 && x < o.x + o.w + 0.05 && z > o.z - 0.05 && z < o.z + o.d + 0.05;
      });
      if (o && o.h > 1.2) return false;
    }
  }
  return true;
}
function segBlocked(x1, z1, x2, z2) {
  for (const o of obstaclesNear((x1 + x2) / 2, (z1 + z2) / 2, 4)) {
    if (o.t !== 'hwall' && o.t !== 'door' && o.t !== 'build') continue;
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dz = z2 - z1;
    for (const [p, q, lo, hi] of [
      [x1, dx, o.x, o.x + o.w],
      [z1, dz, o.z, o.z + o.d],
    ]) {
      if (Math.abs(q) < 1e-9) {
        if (p < lo || p > hi) {
          t0 = 2;
          break;
        }
        continue;
      }
      let a = (lo - p) / q;
      let b = (hi - p) / q;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
      if (t0 > t1) break;
    }
    if (t0 <= t1 && t0 < 1) return true;
  }
  return false;
}
function bashTarget(z) {
  let b = null;
  let bd = z.r + 0.9;
  for (const o of obstaclesNear(z.x, z.z, z.r + 1)) {
    if (o.t !== 'door' && o.t !== 'build') continue;
    const cx = Math.max(o.x, Math.min(z.x, o.x + o.w));
    const cz = Math.max(o.z, Math.min(z.z, o.z + o.d));
    const d = Math.hypot(z.x - cx, z.z - cz);
    if (d < bd) {
      bd = d;
      b = o;
    }
  }
  return b;
}
function bash(z, o) {
  o.hp -= z.t === 'brute' ? 14 : 4;
  const near = Math.hypot(o.x - player.x, o.z - player.z);
  if (near < 22) noise(0.18, 120 + Math.random() * 60, 0.12 * (1 - near / 22));
  if (o.t === 'door') {
    const nb = Math.max(0, Math.min(o.bar, Math.ceil((o.hp - 80) / 60)));
    if (nb < o.bar) {
      o.bar = nb;
      o.bars.forEach((b, i) => (b.visible = i < o.bar));
    }
    if (o.hp <= 0) breakDoor(o);
  } else if (o.hp <= 0) {
    destroyBuild(o);
  }
}
