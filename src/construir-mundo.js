// Pone en la escena todo lo que dice el plano: casas, coches, árboles, farolas…
function disposeWorld() {
  for (let i = world.children.length - 1; i >= 0; i--) world.remove(world.children[i]);
  disposables.forEach(d => d.dispose());
  disposables = [];
  obstacles.length = 0;
  lamps = [];
  crates = [];
  cars = [];
  wells = [];
  crops = [];
  doors = [];
  builds = [];
  if (player && player.build) endBuild();
}
// flat maps: ground texture painted from the layout
function buildGround(L) {
  const hw = mapW / 2;
  const hd = mapD / 2;
  const SP = 2048 / mapW;
  const tw = 2048;
  const th = Math.round(mapD * SP);
  const gt = canvasTex(tw, th, (g, w, h) => {
    g.fillStyle = '#2b3324';
    g.fillRect(0, 0, w, h);
    const n = Math.min(16000, Math.round(mapW * mapD * 0.55));
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '60,80,40' : '20,26,16'},${0.15 + rnd() * 0.25})`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 4 + rnd() * 26, 0, 7);
      g.fill();
    }
    const X = x => (x + hw) * SP;
    const Z = z => (z + hd) * SP;
    if (L.treeZones && L.treeZones[0]) {
      const f = L.treeZones[0];
      g.fillStyle = 'rgba(12,18,8,.45)';
      g.fillRect(X(f[0]), Z(f[1]), (f[2] - f[0]) * SP, (f[3] - f[1]) * SP);
    }
    (L.fields || []).forEach(f => {
      g.fillStyle = '#4a3a24';
      g.fillRect(X(f[0]), Z(f[1]), f[2] * SP, f[3] * SP);
      g.fillStyle = '#3a2c1a';
      for (let r = 0; r < f[3]; r += 1.5) g.fillRect(X(f[0]), Z(f[1] + r), f[2] * SP, 0.5 * SP);
    });
    (L.stations || []).forEach(t => {
      g.fillStyle = '#55575a';
      g.fillRect(X(t.x0 - 3), Z(t.z0 - 3), (t.x1 - t.x0 + 6) * SP, (t.z1 - t.z0 + 6) * SP);
    });
    g.fillStyle = '#4a4c4f';
    L.rh.forEach(r => g.fillRect(0, Z(r - 5), w, 10 * SP));
    L.rv.forEach(r => g.fillRect(X(r - 5), 0, 10 * SP, h));
    g.fillStyle = '#323438';
    L.rh.forEach(r => g.fillRect(0, Z(r - 4), w, 8 * SP));
    L.rv.forEach(r => g.fillRect(X(r - 4), 0, 8 * SP, h));
    for (let i = 0; i < Math.round(Math.min(mapW, 160) * 80); i++) {
      g.fillStyle = `rgba(255,255,255,${rnd() * 0.06})`;
      L.rh.forEach(r => g.fillRect(rnd() * w, Z(r - 4) + rnd() * 8 * SP, 2, 2));
      L.rv.forEach(r => g.fillRect(X(r - 4) + rnd() * 8 * SP, rnd() * h, 2, 2));
    }
    g.fillStyle = '#c9b35a';
    L.rh.forEach(r => {
      for (let x = -hw; x < hw; x += 3.5) {
        if (L.rv.some(v => x > v - 5.5 && x < v + 4)) continue;
        g.fillRect(X(x), Z(r - 0.08), 2 * SP, 0.16 * SP);
      }
    });
    L.rv.forEach(r => {
      for (let z = -hd; z < hd; z += 3.5) {
        if (L.rh.some(v => z > v - 5.5 && z < v + 4)) continue;
        g.fillRect(X(r - 0.08), Z(z), 0.16 * SP, 2 * SP);
      }
    });
    for (let i = 0; i < Math.round((mapW * mapD) / 80); i++) {
      g.fillStyle = 'rgba(8,8,8,.3)';
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 60, 10 + rnd() * 30, rnd() * 3, 0, 7);
      g.fill();
    }
  });
  const gg = new T.PlaneGeometry(mapW, mapD);
  const gm = new T.MeshPhongMaterial({ map: gt, shininess: 4, specular: 0x111111 });
  disposables.push(gt, gg, gm);
  groundMesh = new T.Mesh(gg, gm);
  groundMesh.rotation.x = -Math.PI / 2;
  world.add(groundMesh);
}
function buildFence() {
  const hw = mapW / 2;
  const hd = mapD / 2;
  [
    [-hw - 0.5, -hd - 0.5, mapW + 1, 0.5],
    [-hw - 0.5, hd, mapW + 1, 0.5],
    [-hw - 0.5, -hd - 0.5, 0.5, mapD + 1],
    [hw, -hd - 0.5, 0.5, mapD + 1],
  ].forEach(f => {
    obstacles.push({ x: f[0], z: f[1], w: f[2], d: f[3], h: 3, t: 'wall' });
    const g = new T.BoxGeometry(f[2], 3, f[3]);
    disposables.push(g);
    const m = new T.Mesh(g, worldMats.fence);
    m.position.set(f[0] + f[2] / 2, 1.5, f[1] + f[3] / 2);
    world.add(m);
  });
}
function buildCars(L) {
  L.cars.forEach((c, ci) => {
    const col = [0x7a2e2a, 0x2f5a6e, 0x8a7a3a, 0x4b5a3a, 0x5a5a62][Math.floor(rnd() * 5)];
    const Lc = 4.2;
    const Wc = 1.9;
    const g = new T.Group();
    const body = new T.MeshPhongMaterial({ color: col });
    disposables.push(body);
    const b1 = new T.Mesh(boxGeo(Lc, 0.8, Wc), body);
    b1.position.y = 0.65;
    g.add(b1);
    const b2 = new T.Mesh(boxGeo(Lc * 0.5, 0.6, Wc * 0.9), worldMats.glass);
    b2.position.set(-0.2, 1.35, 0);
    g.add(b2);
    [
      [1.3, 0.85],
      [1.3, -0.85],
      [-1.3, 0.85],
      [-1.3, -0.85],
    ].forEach(p => {
      const w = new T.Mesh(boxGeo(0.7, 0.6, 0.25), worldMats.wheel);
      w.position.set(p[0], 0.3, p[1]);
      g.add(w);
    });
    [
      [Lc / 2 + 0.01, 0.6],
      [Lc / 2 + 0.01, -0.6],
    ].forEach(p => {
      const l = new T.Mesh(boxGeo(0.05, 0.18, 0.35), worldMats.lightM);
      l.position.set(p[0], 0.75, p[1]);
      g.add(l);
    });
    const w = c[2] ? Lc : Wc;
    const d = c[2] ? Wc : Lc;
    if (obstacles.some(o => c[0] < o.x + o.w && c[0] + w > o.x && c[1] < o.z + o.d && c[1] + d > o.z)) return;
    g.position.set(c[0] + w / 2, 0, c[1] + d / 2);
    if (!c[2]) g.rotation.y = Math.PI / 2;
    g.rotation.y += (rnd() - 0.5) * 0.15;
    world.add(g);
    const o = {
      x: c[0],
      z: c[1],
      w,
      d,
      h: 1.6,
      t: 'car',
      id: ci,
      m: g,
      a: g.rotation.y,
      cx: g.position.x,
      cz: g.position.z,
      L: Lc,
      W: Wc,
      spd: 0,
      fuel: 15 + Math.floor(Math.random() * 45),
      hp: 100,
      hpMax: 100,
      dead: false,
      body,
      offs: [-1.35, 0, 1.35],
      rr: 0.97,
      vmax: 19,
      acc: 9,
      trn: 1.7,
      seat: [0.15, 0.42, 1.56],
      near: 3.4,
    };
    obstacles.push(o);
    cars.push(o);
  });
}
function buildBus(bx, bz) {
  const BL = 9;
  const BW = 2.6;
  for (let i = cars.length - 1; i >= 0; i--) {
    const o = cars[i];
    if (o.x < bx + BL + 1 && o.x + o.w > bx - 1 && o.z < bz + BW + 1 && o.z + o.d > bz - 1) {
      world.remove(o.m);
      obstacles.splice(obstacles.indexOf(o), 1);
      cars.splice(i, 1);
    }
  }
  const g = new T.Group();
  const body = new T.MeshPhongMaterial({ color: 0xd9a12b });
  disposables.push(body);
  const b1 = new T.Mesh(boxGeo(BL, 2.3, BW), body);
  b1.position.y = 1.55;
  g.add(b1);
  const sk = new T.Mesh(boxGeo(BL + 0.02, 0.35, BW + 0.02), worldMats.wheel);
  sk.position.y = 0.55;
  g.add(sk);
  const win = new T.Mesh(boxGeo(BL - 1.6, 0.75, BW + 0.04), worldMats.glass);
  win.position.set(-0.3, 2.05, 0);
  g.add(win);
  const ws = new T.Mesh(boxGeo(0.06, 1, BW - 0.3), worldMats.glass);
  ws.position.set(BL / 2 + 0.01, 2, 0);
  g.add(ws);
  [
    [3, 1.15],
    [3, -1.15],
    [-3, 1.15],
    [-3, -1.15],
  ].forEach(q => {
    const w = new T.Mesh(boxGeo(1, 1, 0.35), worldMats.wheel);
    w.position.set(q[0], 0.5, q[1]);
    g.add(w);
  });
  [
    [BL / 2 + 0.01, 0.85],
    [BL / 2 + 0.01, -0.85],
  ].forEach(q => {
    const l = new T.Mesh(boxGeo(0.05, 0.22, 0.4), worldMats.lightM);
    l.position.set(q[0], 0.9, q[1]);
    g.add(l);
  });
  const planks = [0, 1, 2].map(i => {
    const pg = new T.Group();
    [-1, 1].forEach(sd =>
      [1.88, 2.22].forEach(y => {
        const pb = new T.Mesh(boxGeo(2.2, 0.16, 0.07), worldMats.plank);
        pb.position.set(-2.75 + i * 2.45, y, sd * (BW / 2 + 0.05));
        pb.rotation.x = 0;
        pb.rotation.y = 0;
        pg.add(pb);
      }),
    );
    pg.visible = false;
    g.add(pg);
    return pg;
  });
  g.position.set(bx + BL / 2, 0, bz + BW / 2);
  world.add(g);
  const o = {
    x: bx,
    z: bz,
    w: BL,
    d: BW,
    h: 3,
    t: 'car',
    type: 'bus',
    id: 1000,
    m: g,
    a: 0,
    cx: g.position.x,
    cz: g.position.z,
    L: BL,
    W: BW,
    spd: 0,
    fuel: 40 + Math.floor(Math.random() * 30),
    hp: 300,
    hpMax: 300,
    dead: false,
    body,
    offs: [-3.3, -1.65, 0, 1.65, 3.3],
    rr: 1.32,
    vmax: 12,
    acc: 5.5,
    trn: 1.15,
    seat: [3.1, 0.7, 2.45],
    near: 5.8,
    stash: {
      food: 0,
      water: 0,
      emp: 0,
      med: 0,
      band: 0,
      abx: 0,
      gas: 0,
      plank: 0,
      stove: 1,
      seed: 2,
      dirty: 0,
      veg: 0,
      stew: 0,
      mels: [],
    },
    bar: 0,
    planks,
  };
  obstacles.push(o);
  cars.push(o);
}
// is there room for a w x d thing, with a margin m around it?
function isFree(L, x, z, w, d, m) {
  const hw = mapW / 2;
  const hd = mapD / 2;
  return (
    !L.houses.some(h => x < h[0] + h[2] + 1.5 && x + w > h[0] - 1.5 && z < h[1] + h[3] + 1.5 && z + d > h[1] - 1.5) &&
    x > -hw + 1 &&
    z > -hd + 1 &&
    x + w < hw - 1 &&
    z + d < hd - 1 &&
    !obstacles.some(o => x < o.x + o.w + m && x + w + m > o.x && z < o.z + o.d + m && z + d + m > o.z) &&
    !(L.start && Math.hypot(x - L.start.x, z - L.start.z) < 7)
  );
}
function placeCrates(L) {
  const hw = mapW / 2;
  const hd = mapD / 2;
  let cid = 0;
  for (let i = 0; i < L.ncr * 4 && crates.length < L.ncr; i++) {
    let x;
    let z;
    const s = 1.1;
    if (L.houses.length && rnd() < 0.7) {
      const h = L.houses[Math.floor(rnd() * L.houses.length)];
      const side = Math.floor(rnd() * 4);
      x = side < 2 ? h[0] + rnd() * (h[2] - s) : side === 2 ? h[0] - s - 0.6 : h[0] + h[2] + 0.6;
      z = side >= 2 ? h[1] + rnd() * (h[3] - s) : side === 0 ? h[1] - s - 0.6 : h[1] + h[3] + 0.6;
      if (!isFree(L, x, z, s, s, 0.4)) continue;
    } else {
      x = -hw + 3 + rnd() * (mapW - 6);
      z = -hd + 3 + rnd() * (mapD - 6);
      if (!isFree(L, x, z, s, s, 1)) continue;
    }
    const o = { x, z, w: s, d: s, h: s, t: 'crate', id: cid++, looted: false };
    o.m = box(s, s, s, worldMats.crate, x + s / 2, s / 2, z + s / 2);
    obstacles.push(o);
    crates.push(o);
  }
}
function plantTrees(L) {
  const hw = mapW / 2;
  const hd = mapD / 2;
  const onRoad = (x, z) => L.open || L.rh.some(r => Math.abs(z - r) < 5.5) || L.rv.some(r => Math.abs(x - r) < 5.5);
  const zones = L.treeZones || [[-hw + 2, -hd + 2, hw - 2, hd - 2, L.ntree || 0]];
  const TP = [];
  for (const zn of zones) {
    for (let i = 0, n = 0; i < zn[4] * 4 && n < zn[4]; i++) {
      const x = zn[0] + rnd() * (zn[2] - zn[0]);
      const z = zn[1] + rnd() * (zn[3] - zn[1]);
      if (
        onRoad(x, z) ||
        !isFree(L, x - 0.3, z - 0.3, 0.6, 0.6, 1.2) ||
        (L.fields || []).some(f => x > f[0] - 2 && x < f[0] + f[2] + 2 && z > f[1] - 2 && z < f[1] + f[3] + 2) ||
        (L.stations || []).some(t => x > t.x0 - 5 && x < t.x1 + 5 && z > t.z0 - 5 && z < t.z1 + 5)
      )
        continue;
      TP.push([x, z, 0.8 + rnd() * 0.5]);
      obstacles.push({ x: x - 0.3, z: z - 0.3, w: 0.6, d: 0.6, h: 5, t: 'tree' });
      n++;
    }
  }
  if (TP.length) {
    const it = new T.InstancedMesh(treeTrunk, worldMats.trunk, TP.length);
    const ip = new T.InstancedMesh(treeTop, worldMats.leaves, TP.length);
    const M4 = new T.Matrix4();
    const Q = new T.Quaternion();
    const V = new T.Vector3();
    const S = new T.Vector3();
    const ip2 = new T.InstancedMesh(treeTop2, worldMats.leaves2, TP.length);
    const C = new T.Color();
    const E = new T.Euler();
    TP.forEach((t, k) => {
      S.setScalar(t[2]);
      V.set(t[0], 1.1 * t[2], t[1]);
      E.set(0, rnd() * 6, 0);
      Q.setFromEuler(E);
      M4.compose(V, Q, S);
      it.setMatrixAt(k, M4);
      V.set(t[0], 3.6 * t[2], t[1]);
      M4.compose(V, Q, S);
      ip.setMatrixAt(k, M4);
      V.set(t[0], 5.4 * t[2], t[1]);
      M4.compose(V, Q, S);
      ip2.setMatrixAt(k, M4);
      C.setHSL(0.27 + rnd() * 0.07, 0.35 + rnd() * 0.2, 0.75 + rnd() * 0.35);
      ip.setColorAt(k, C);
      ip2.setColorAt(k, C);
    });
    it.userData.keep = ip.userData.keep = ip2.userData.keep = true;
    world.add(it, ip, ip2);
    disposables.push({
      dispose: () => {
        if (it.dispose) it.dispose();
        if (ip.dispose) ip.dispose();
        if (ip2.dispose) ip2.dispose();
      },
    });
  }
}
// fields with rows of crops, and silos
function buildFarms(L) {
  fields = [];
  (L.fields || []).forEach(f => {
    fields.push({ x: f[0], z: f[1], w: f[2], d: f[3], stock: 6 });
    const pts = [];
    for (let r = 0.75; r < f[3]; r += 1.5)
      for (let c = 0.6; c < f[2]; c += 1.2) if (rnd() < 0.8) pts.push([f[0] + c, f[1] + r, 0.6 + rnd() * 0.6]);
    const im = new T.InstancedMesh(cropGeo, worldMats.cropF, pts.length);
    const M4 = new T.Matrix4();
    const Q = new T.Quaternion();
    const V = new T.Vector3();
    const S = new T.Vector3();
    pts.forEach((q, k) => {
      S.set(q[2], q[2], q[2]);
      V.set(q[0], 0.3 * q[2], q[1]);
      M4.compose(V, Q, S);
      im.setMatrixAt(k, M4);
    });
    im.position.y = groundY(f[0] + 1, f[1] + 1);
    world.add(im);
  });
  (L.silos || []).forEach(q => {
    const m = new T.Mesh(siloGeo, worldMats.silo);
    m.position.set(q[0], 4, q[1]);
    world.add(m);
    const c = new T.Mesh(siloTop, worldMats.roof);
    c.position.set(q[0], 8.6, q[1]);
    world.add(c);
    obstacles.push({ x: q[0] - q[2], z: q[1] - q[2], w: q[2] * 2, d: q[2] * 2, h: 8, t: 'silo' });
  });
}
function buildStations(L) {
  pumps = [];
  (L.stations || []).forEach(t => {
    const w = t.x1 - t.x0;
    const d = t.z1 - t.z0;
    const rf = new T.Mesh(boxGeo(w, 0.3, d), worldMats.canopy);
    rf.position.set(t.x0 + w / 2, 4.3, t.z0 + d / 2);
    world.add(rf);
    [
      [t.x0 + 0.3, t.z0 + 0.3],
      [t.x1 - 0.3, t.z0 + 0.3],
      [t.x0 + 0.3, t.z1 - 0.3],
      [t.x1 - 0.3, t.z1 - 0.3],
    ].forEach(q => {
      box(0.25, 4.2, 0.25, worldMats.pole, q[0], 2.1, q[1]);
      obstacles.push({ x: q[0] - 0.13, z: q[1] - 0.13, w: 0.26, d: 0.26, h: 4.2, t: 'pole' });
    });
    t.pumps.forEach(q => {
      const m = new T.Group();
      const b = new T.Mesh(boxGeo(0.7, 1.5, 0.5), worldMats.pump);
      b.position.y = 0.75;
      m.add(b);
      const sc = new T.Mesh(boxGeo(0.5, 0.3, 0.52), worldMats.glass);
      sc.position.y = 1.2;
      m.add(sc);
      m.position.set(q[0], 0, q[1]);
      world.add(m);
      obstacles.push({ x: q[0] - 0.35, z: q[1] - 0.25, w: 0.7, d: 0.5, h: 1.5, t: 'pump' });
      pumps.push({ x: q[0], z: q[1], stock: 6 });
    });
  });
}
function buildLamps(L) {
  L.lamps.forEach(p => {
    if (obstacles.some(o => p[0] > o.x - 0.4 && p[0] < o.x + o.w + 0.4 && p[1] > o.z - 0.4 && p[1] < o.z + o.d + 0.4)) return;
    if (!L.open) {
      box(0.15, 4.2, 0.15, worldMats.pole, p[0], 2.1, p[1]);
      box(0.5, 0.15, 0.5, worldMats.bulb, p[0], 4.15, p[1]);
    }
    lamps.push({ x: p[0], z: p[1] });
    obstacles.push({ x: p[0] - 0.1, z: p[1] - 0.1, w: 0.2, d: 0.2, h: 4.2, t: 'pole' });
  });
  if (L.open) {
    const M = new T.Matrix4();
    [
      [0.15, 4.2, 0.15, worldMats.pole, 2.1],
      [0.5, 0.15, 0.5, worldMats.bulb, 4.15],
    ].forEach(q => {
      const im = new T.InstancedMesh(boxGeo(q[0], q[1], q[2]), q[3], lamps.length);
      lamps.forEach((l, k) => im.setMatrixAt(k, M.setPosition(l.x, groundY(l.x, l.z) + q[4], l.z)));
      world.add(im);
      disposables.push(im);
    });
  }
}
function buildWells(L) {
  (L.wells || []).forEach(p => {
    if (
      obstacles.some(
        o => p[0] + 0.8 > o.x - 0.6 && p[0] - 0.8 < o.x + o.w + 0.6 && p[1] + 0.8 > o.z - 0.6 && p[1] - 0.8 < o.z + o.d + 0.6,
      )
    )
      return;
    const b = new T.Mesh(wellGeo, worldMats.stone);
    b.position.set(p[0], 0.45, p[1]);
    const w = new T.Mesh(wellTop, worldMats.water);
    w.rotation.x = -Math.PI / 2;
    w.position.set(p[0], 0.91, p[1]);
    world.add(b, w);
    obstacles.push({ x: p[0] - 0.7, z: p[1] - 0.7, w: 1.4, d: 1.4, h: 0.9, t: 'well' });
    wells.push({ x: p[0], z: p[1] });
  });
}
function buildWorld(L) {
  if (!L.open) closeOpen();
  disposeWorld();
  layout = L;
  mapW = L.MW;
  mapD = L.MD;
  seed = L.cseed || 7;
  if (L.open) {
    groundMesh = null;
    paveOpen(L);
  } else {
    buildGround(L);
    buildFence();
  }
  const cols = ['#5a3b34', '#3e4a52', '#56503c', '#4a3548', '#4f5a3e', '#5c4a3a'];
  L.houses.forEach((h, hi) => {
    if (L.hollow) {
      buildHouse(L, h, hi, cols);
      return;
    }
    const ht = 4.5 + rnd() * 2.5;
    const tex = wallTex(cols[Math.floor(rnd() * cols.length)]);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    const tx = tex.clone();
    tx.needsUpdate = true;
    tx.repeat.set(Math.max(1, Math.round(h[2] / 3.5)), Math.max(1, Math.round(ht / 3)));
    const tz = tex.clone();
    tz.needsUpdate = true;
    tz.repeat.set(Math.max(1, Math.round(h[3] / 3.5)), Math.max(1, Math.round(ht / 3)));
    const mx = new T.MeshPhongMaterial({ map: tx });
    const mz = new T.MeshPhongMaterial({ map: tz });
    const geo = new T.BoxGeometry(h[2], ht, h[3]);
    disposables.push(tex, tx, tz, mx, mz, geo);
    const m = new T.Mesh(geo, [mz, mz, worldMats.roof, worldMats.roof, mx, mx]);
    m.position.set(h[0] + h[2] / 2, ht / 2, h[1] + h[3] / 2);
    world.add(m);
    obstacles.push({ x: h[0], z: h[1], w: h[2], d: h[3], h: ht, t: 'house' });
  });
  buildCars(L);
  if (L.bus) buildBus(...L.bus);
  placeCrates(L);
  plantTrees(L);
  buildFarms(L);
  buildStations(L);
  buildLamps(L);
  buildWells(L);
  if (L.open) liftWorld();
  lampT = 0;
  initFlow();
  buildMinimapBase();
  applyUtilities();
  chunkify();
}
let chunks = [];
let chunkT = 0;
function chunkify() {
  chunks = [];
  if (mapW < 200) return;
  const keep = new Set([groundMesh, ...cars.map(c => c.m)]);
  const map = new Map();
  for (const ch of [...world.children]) {
    if (keep.has(ch) || ch.userData.keep || ch.isInstancedMesh) continue;
    const p = ch.position;
    if (p.x === 0 && p.z === 0 && !ch.geometry) continue;
    const k = (Math.floor((p.x + mapW / 2) / 40) * 100 + Math.floor((p.z + mapD / 2) / 40)) * 2 + (ch.userData.inside ? 1 : 0);
    let g = map.get(k);
    if (!g) {
      g = new T.Group();
      g.userData.c = [
        Math.floor((p.x + mapW / 2) / 40) * 40 - mapW / 2 + 20,
        Math.floor((p.z + mapD / 2) / 40) * 40 - mapD / 2 + 20,
      ];
      g.userData.in = !!ch.userData.inside;
      map.set(k, g);
      world.add(g);
      chunks.push(g);
    }
    world.remove(ch);
    g.add(ch);
  }
}
function updateChunks(dt) {
  chunkT -= dt;
  if (chunkT > 0 || !chunks.length) return;
  chunkT = 0.4;
  const x = cam.position.x;
  const z = cam.position.z;
  for (const g of chunks) {
    const u = g.userData;
    const d = Math.hypot(u.c[0] - x, u.c[1] - z);
    if (!openWorld) {
      g.visible = d < 118;
      continue;
    }
    g.visible = d < (u.in ? 70 : 330);
    if (g.visible) {
      u.up = true;
    }
    // far settlements give their memory back; three.js uploads them again when they return
    else if (u.up && d > (u.in ? 200 : 480)) {
      u.up = false;
      g.traverse(m => {
        if (m.geometry && m.geometry.type !== 'BoxGeometry') m.geometry.dispose();
      });
    }
  }
  if (openWorld) for (const c of cars) c.m.visible = c === player.car || Math.hypot(c.cx - x, c.cz - z) < 260;
}
let lampT = 0;
function updateLamps(dt, night) {
  lampT -= dt;
  if (lampT > 0) return;
  lampT = 0.5;
  const near = lamps.map(l => [l, (l.x - player.x) ** 2 + (l.z - player.z) ** 2]).sort((a, b) => a[1] - b[1]);
  lampLights.forEach((li, i) => {
    const n = near[i];
    if (n) {
      li.position.set(n[0].x, 3.9 + groundY(n[0].x, n[0].z), n[0].z);
      li.intensity = noPower() ? 0 : openWorld ? 0.15 + night * 2.5 : 1.5 + night * 1.2;
    } else {
      li.position.set(0, -50, 0);
    }
  });
}
