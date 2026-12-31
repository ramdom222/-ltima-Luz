// Planos de los mapas: el de las oleadas y los de supervivencia pequeños.
function classicLayout() {
  return {
    MW: 80,
    MD: 60,
    rh: [0],
    rv: [0],
    start: { x: 0, z: 2 },
    ncr: 22,
    ntree: 0,
    houses: [
      [-36, -27, 12, 8],
      [-20, -27, 10, 9],
      [9, -27, 12, 8],
      [25, -28, 11, 10],
      [-36, 17, 11, 10],
      [-18, 18, 12, 8],
      [10, 18, 10, 9],
      [26, 17, 12, 10],
      [-30, -16, 7, 6],
      [28, 8, 7, 6],
    ],
    cars: [
      [-22, -2.8, 1],
      [13, 0.6, 1],
      [-2.8, 11, 0],
      [1, -19, 0],
      [24, -3.2, 1],
      [-30, 1.5, 1],
      [17, -12, 0],
    ],
    lamps: [
      [-12, -5.3],
      [12, 5.3],
      [-27, 5.3],
      [27, -5.3],
      [5.3, -16],
      [-5.3, 16],
    ],
    cseed: 7,
  };
}
function randomLayout(sd) {
  seed = (sd % 2147483646) + 1;
  for (let i = 0; i < 5; i++) rnd();
  const MW = 320;
  const MD = 240;
  const hw = MW / 2;
  const hd = MD / 2;
  const J = () => Math.round((rnd() - 0.5) * 8);
  const L = {
    MW,
    MD,
    v: 3,
    rh: [-88 + J(), -42 + J(), 4 + J(), 72],
    rv: [-125 + (J() >> 1), -80 + (J() >> 1), -35 + (J() >> 1), 58],
    houses: [],
    cars: [],
    lamps: [],
    wells: [],
    ncr: 0,
    hollow: true,
    fields: [],
    stations: [],
    silos: [],
    treeZones: [],
    cseed: (sd % 9973) + 3,
  };
  const TOWN = { x0: -155, z0: -115, x1: 15, z1: 35 };
  L.town = TOWN;
  const nearRoad = (x, z, w, d, m) =>
    L.rh.some(r => z < r + 4 + m && z + d > r - 4 - m) || L.rv.some(r => x < r + 4 + m && x + w > r - 4 - m);
  const overlaps = (x, z, w, d, m) =>
    L.houses.some(h => x < h[0] + h[2] + m && x + w + m > h[0] && z < h[1] + h[3] + m && z + d + m > h[1]);
  const inMap = (x, z, w, d) => x > -hw + 4 && z > -hd + 4 && x + w < hw - 4 && z + d < hd - 4;
  const place = (x, z, w, d, type, m = 4, road = 3.5) => {
    x = Math.round(x);
    z = Math.round(z);
    if (!inMap(x, z, w, d) || nearRoad(x, z, w, d, road) || overlaps(x, z, w, d, m)) return false;
    L.houses.push([x, z, w, d, type]);
    return true;
  };
  // town
  for (let k = 0; k < 4000 && L.houses.length < 62; k++) {
    const w = Math.round(8 + rnd() * 7);
    const d = Math.round(7 + rnd() * 5);
    place(TOWN.x0 + rnd() * (TOWN.x1 - TOWN.x0 - w), TOWN.z0 + rnd() * (TOWN.z1 - TOWN.z0 - d), w, d, 'home');
  }
  // gas stations by the highway
  const hz = L.rh[3];
  const hx = L.rv[3];
  [
    [-58, 1],
    [112, -1],
  ].forEach(([sx, sd2]) => {
    if (L.rv.some(v => Math.abs(sx - v) < 20)) sx += 24;
    const c0 = sd2 > 0 ? hz + 6 : hz - 13;
    const shop0 = sd2 > 0 ? hz + 16 : hz - 24;
    L.stations.push({
      x0: sx - 7,
      z0: c0,
      x1: sx + 7,
      z1: c0 + 7,
      pumps: [
        [sx - 3, c0 + 3.5],
        [sx + 3, c0 + 3.5],
      ],
    });
    place(sx - 5, shop0, 10, 8, 'shop', 1, 0);
  });
  {
    const c0 = -64;
    const sx = hx + 6;
    L.stations.push({
      x0: sx,
      z0: c0 - 7,
      x1: sx + 7,
      z1: c0 + 7,
      pumps: [
        [sx + 3.5, c0 - 3],
        [sx + 3.5, c0 + 3],
      ],
    });
    place(sx + 10, c0 - 5, 8, 10, 'shop', 1, 0);
  }
  // farms: farmhouse, barn, silo and a field, between the country roads
  const slots = [];
  for (let i = 0; i < 3; i++) for (const az of [40, 82]) slots.push([L.rv[i] + 9, az]);
  for (let i = slots.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    [slots[i], slots[k]] = [slots[k], slots[i]];
  }
  let nf = 0;
  slots.forEach(([ax, az]) => {
    if (nf >= 4 || !place(ax, az, 8, 8, 'farm', 2)) return;
    nf++;
    place(ax + 10, az - 1, 11, 9, 'barn', 1.5);
    L.silos.push([ax + 23.5, az + 15, 2]);
    L.fields.push([ax, az + 11, 20, 13]);
    L.wells.push([ax + 23.5, az + 9.5]);
  });
  // cabins in the forest
  for (let k = 0, n = 0; k < 400 && n < 5; k++) if (place(30 + rnd() * 120, -hd + 10 + rnd() * (MD - 24), 8, 7, 'cabin', 12)) n++;

  // trees: thick forest to the east, a few in town and around the farms
  L.treeZones = [
    [22, -hd + 3, hw - 3, hd - 3, 1150],
    [TOWN.x0, TOWN.z0, TOWN.x1, TOWN.z1, 70],
    [-hw + 3, 38, 18, hd - 3, 90],
  ];
  // cars, lamps and wells
  const inTown = (x, z) => x > TOWN.x0 - 6 && x < TOWN.x1 + 6 && z > TOWN.z0 - 6 && z < TOWN.z1 + 6;
  L.rh.forEach((r, ri) => {
    const hwy = ri === 3;
    for (let k = 0; k < (hwy ? 14 : 9); k++) {
      const x = -hw + 8 + rnd() * (MW - 20);
      if (!hwy && !inTown(x, r)) continue;
      if (L.rv.some(v => Math.abs(x + 2 - v) < 8)) continue;
      L.cars.push([Math.round(x), r + (rnd() < 0.5 ? -3 : 1.1), 1]);
    }
    for (let x = -hw + 10; x < hw - 6; x += 22) {
      if (L.rv.some(v => Math.abs(x - v) < 7)) continue;
      if (inTown(x, r) || L.stations.some(t => Math.abs(x - (t.x0 + t.x1) / 2) < 30 && Math.abs(r - (t.z0 + t.z1) / 2) < 25))
        L.lamps.push([x, r + (((x / 22) | 0) % 2 ? 5.3 : -5.3)]);
    }
  });
  L.rv.forEach((r, ri) => {
    const hwy = ri === 3;
    for (let k = 0; k < (hwy ? 10 : 6); k++) {
      const z = -hd + 8 + rnd() * (MD - 20);
      if (!hwy && !inTown(r, z)) continue;
      if (L.rh.some(v => Math.abs(z + 2 - v) < 8)) continue;
      L.cars.push([r + (rnd() < 0.5 ? -3 : 1.1), Math.round(z), 0]);
    }
    for (let z = -hd + 10; z < hd - 6; z += 22) {
      if (L.rh.some(v => Math.abs(z - v) < 7)) continue;
      if (inTown(r, z) || L.stations.some(t => Math.abs(r - (t.x0 + t.x1) / 2) < 25 && Math.abs(z - (t.z0 + t.z1) / 2) < 30))
        L.lamps.push([r + (((z / 22) | 0) % 2 ? 5.3 : -5.3), z]);
    }
  });
  L.stations.forEach(t => L.cars.push([Math.round(t.x0 - 6), Math.round(t.z0 + 1), 0]));
  for (let i = 0; i < 3; i++) {
    L.wells.push([L.rv[i] + (rnd() < 0.5 ? -6.4 : 6.4), Math.round(TOWN.z0 + 10 + rnd() * (TOWN.z1 - TOWN.z0 - 20))]);
    L.wells.push([Math.round(TOWN.x0 + 10 + rnd() * (TOWN.x1 - TOWN.x0 - 20)), L.rh[i] + (rnd() < 0.5 ? -6.4 : 6.4)]);
  }
  L.start = { x: L.rv[1] + 2.5, z: L.rh[1] + 2.5 };
  return L;
}
function zoneOf(x, z) {
  const L = layout;
  if (openWorld) {
    const q = openWorld.generator.siteAt(x, z);
    return !q ? 'forest' : q.kind === 'granja' ? 'farm' : q.kind === 'cabana' ? 'forest' : 'town';
  }
  if (!L || !L.town) return 'town';
  const T0 = L.town;
  if (x > T0.x0 && x < T0.x1 + 5 && z > T0.z0 && z < T0.z1 + 3) return 'town';
  return x > 20 ? 'forest' : 'farm';
}
