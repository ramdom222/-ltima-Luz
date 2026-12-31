// settlements.js
// Pueblos, granjas, gasolineras, cabañas y las carreteras que los unen, decididos por la semilla.
// Lo usa worldGenerator.js cuando se crea con { settlements: true }. Tampoco depende de Three.js.
// Cada sitio cabe dentro de un solo chunk, así que nunca rompe la unión con los vecinos.

import { WORLD, SETTLEMENTS, ROADS } from './biomesConfig.js';
import { hashSeed, randomFrom } from './worldGenerator.js';

const HALF = WORLD.size / 2;
const COUNT = WORLD.size / WORLD.chunk;
const STREET = 4; // media anchura de una calle

export function planSettlements(gen) {
  const rnd = randomFrom(hashSeed(gen.seed, 'pueblos'));
  const used = new Set();
  const sites = [];
  for (const [kind, K] of Object.entries(SETTLEMENTS)) {
    const reach = K.half + K.blend;
    const room = WORLD.chunk / 2 - 4 - reach;
    const options = [];
    for (let c = 0; c < COUNT * COUNT; c++) {
      if (used.has(c)) continue;
      for (let t = 0; t < (room > 0 ? 3 : 1); t++) {
        const x = Math.round(((c % COUNT) + 0.5) * WORLD.chunk - HALF + (rnd() * 2 - 1) * room);
        const z = Math.round((Math.floor(c / COUNT) + 0.5) * WORLD.chunk - HALF + (rnd() * 2 - 1) * room);
        let lo = 1e9;
        let hi = -1e9;
        let sum = 0;
        for (let j = -2; j <= 2; j++) {
          for (let i = -2; i <= 2; i++) {
            const h = gen.rawHeight(x + (i * reach) / 2, z + (j * reach) / 2);
            lo = Math.min(lo, h);
            hi = Math.max(hi, h);
            sum += h;
          }
        }
        const y = sum / 25;
        const wrong = K.biomes && !K.biomes.includes(gen.sample(x, z).biome) ? 40 : 0;
        options.push({
          kind,
          c,
          x,
          z,
          y: Math.max(y, 3),
          half: K.half,
          blend: K.blend,
          score: hi - lo + (lo < 1.5 ? 60 + (1.5 - lo) * 8 : 0) + Math.max(0, y - 45) + wrong + rnd() * 6,
        });
      }
    }
    options.sort((a, b) => a.score - b.score);
    let n = 0;
    for (const o of options) {
      if (n >= K.count) break;
      if (used.has(o.c) || (n && o.score > 55) || sites.some(s => s.kind === kind && Math.hypot(s.x - o.x, s.z - o.z) < K.gap))
        continue;
      used.add(o.c);
      sites.push(o);
      n++;
    }
  }
  const layout = { houses: [], cars: [], lamps: [], wells: [], fields: [], stations: [], silos: [], streets: [] };
  for (const s of sites) {
    s.rects = [];
    BUILD[s.kind](s, rnd, layout);
  }
  gen.useSites(sites);
  const roads = planRoads(gen, sites);
  roads.forEach(r => {
    for (let i = 30; i < r.length - 8; i += 45 + Math.floor(rnd() * 60)) {
      const a = r[i];
      const b = r[i + 1];
      addCar(layout, null, a[0], a[1], Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 1 : 0);
    }
  });
  const home = sites[0];
  return { sites, roads, layout, start: { x: home.rv[0] + 2.5, z: home.rh[0] + 2.5 } };
}

// ---------- qué hay en cada sitio ----------
function street(s, L, horizontal, at) {
  const r = horizontal
    ? [s.x - s.half, at - STREET, s.x + s.half, at + STREET]
    : [at - STREET, s.z - s.half, at + STREET, s.z + s.half];
  L.streets.push(r);
  s.rects.push([r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1]);
  (horizontal ? s.rh : s.rv).push(at);
}
const rect = (s, x, z, w, d, m = 1.5) => s.rects.push([x - m, z - m, x + w + m, z + d + m]);
function addHouse(s, L, x, z, w, d, type) {
  L.houses.push([x, z, w, d, type, s]);
  rect(s, x, z, w, d);
}
function addCar(L, s, x, z, horizontal) {
  x = Math.round(x);
  z = Math.round(z);
  L.cars.push([x, z, horizontal]);
  if (s) rect(s, x, z, 4.2, 4.2, 0.5);
}
function addWell(s, L, x, z) {
  L.wells.push([x, z]);
  rect(s, x - 1, z - 1, 2, 2, 0.5);
}

const BUILD = {
  pueblo(s, rnd, L) {
    s.rh = [];
    s.rv = [];
    street(s, L, true, s.z - 30);
    street(s, L, true, s.z + 32);
    street(s, L, false, s.x - 32);
    street(s, L, false, s.x + 30);
    const own = [];
    const tryHouse = (type, w, d) => {
      const x = Math.round(s.x - s.half + 3 + rnd() * (2 * s.half - 6 - w));
      const z = Math.round(s.z - s.half + 3 + rnd() * (2 * s.half - 6 - d));
      const m = STREET + 3.5;
      if (s.rh.some(r => z < r + m && z + d > r - m) || s.rv.some(r => x < r + m && x + w > r - m)) return;
      if (own.some(h => x < h[0] + h[2] + 4 && x + w + 4 > h[0] && z < h[1] + h[3] + 4 && z + d + 4 > h[1])) return;
      own.push([x, z, w, d]);
      addHouse(s, L, x, z, w, d, type);
    };
    for (let k = 0; k < 200 && own.length < 2; k++) tryHouse('shop', 10, 8);
    for (let k = 0; k < 900 && own.length < 17; k++) tryHouse('home', Math.round(8 + rnd() * 6), Math.round(7 + rnd() * 5));
    for (const r of s.rh) {
      for (let k = 0; k < 3; k++) {
        const x = s.x - s.half + 6 + rnd() * (2 * s.half - 16);
        if (!s.rv.some(v => Math.abs(x + 2 - v) < 9)) addCar(L, s, x, r + (rnd() < 0.5 ? -3 : 1.1), 1);
      }
    }
    for (const r of s.rv) {
      for (let k = 0; k < 2; k++) {
        const z = s.z - s.half + 6 + rnd() * (2 * s.half - 16);
        if (!s.rh.some(v => Math.abs(z + 2 - v) < 9)) addCar(L, s, r + (rnd() < 0.5 ? -3 : 1.1), z, 0);
      }
    }
    for (let q = -s.half + 8, i = 0; q < s.half; q += 24, i++) {
      for (const r of s.rh) if (!s.rv.some(v => Math.abs(s.x + q - v) < 7)) L.lamps.push([s.x + q, r + (i % 2 ? 5.3 : -5.3)]);
      for (const r of s.rv) if (!s.rh.some(v => Math.abs(s.z + q - v) < 7)) L.lamps.push([r + (i % 2 ? 5.3 : -5.3), s.z + q]);
    }
    addWell(s, L, s.rv[0] + 6.4, s.z + Math.round(rnd() * 20 - 10));
    addWell(s, L, s.x + Math.round(rnd() * 20 - 10), s.rh[1] - 6.4);
  },
  gasolinera(s, rnd, L) {
    s.rh = [];
    s.rv = [];
    street(s, L, true, s.z + 10);
    const c0 = s.z - 3;
    L.stations.push({
      x0: s.x - 7,
      z0: c0,
      x1: s.x + 7,
      z1: c0 + 7,
      pumps: [
        [s.x - 3, c0 + 3.5],
        [s.x + 3, c0 + 3.5],
      ],
    });
    rect(s, s.x - 11, c0 - 4, 22, 14);
    addHouse(s, L, s.x - 5, s.z - 14, 10, 8, 'shop');
    addCar(L, s, s.x - 14, s.z - 1, 0);
    if (rnd() < 0.6) addCar(L, s, s.x + 9, s.z + 7, 1);
    L.lamps.push([s.x - 18, s.z + 4.7], [s.x + 18, s.z + 4.7]);
  },
  granja(s, rnd, L) {
    s.rh = [];
    s.rv = [];
    street(s, L, true, s.z + 27);
    const x = s.x - 12;
    const z = s.z - 12;
    addHouse(s, L, x, z, 8, 8, 'farm');
    addHouse(s, L, x + 11, z - 1, 11, 9, 'barn');
    L.silos.push([x + 26.5, z + 3, 2]);
    rect(s, x + 24, z, 5, 6);
    L.fields.push([x, z + 13, 20, 13]);
    rect(s, x, z + 13, 20, 13);
    addWell(s, L, x + 24, z + 13);
    addCar(L, s, s.x - 24, s.z + (rnd() < 0.5 ? 17 : 24), 1);
  },
  cabana(s, rnd, L) {
    s.rh = [s.z + (rnd() < 0.5 ? -30 : 30)];
    s.rv = [];
    addHouse(s, L, s.x - 4, s.z - 3, 8, 7, 'cabin');
    if (rnd() < 0.35) addWell(s, L, s.x + 7, s.z + 1);
  },
};

// ---------- carreteras: el camino más cómodo entre sitios, rodeando agua y montañas ----------
function planRoads(gen, sites) {
  const G = ROADS.grid;
  const S = WORLD.size / G + 1;
  const H = new Float32Array(S * S);
  const cost = new Float32Array(S * S).fill(1);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const x = i * G - HALF;
      const z = j * G - HALF;
      const k = j * S + i;
      H[k] = gen.heightAt(x, z);
      if (H[k] < 1.6) cost[k] = 1e6;
      if (sites.some(s => Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) < s.half + 6)) cost[k] = Math.max(cost[k], 6);
    }
  }
  const towns = sites.filter(s => s.kind !== 'cabana');
  const done = [towns[0]];
  const left = towns.slice(1);
  const roads = [];
  while (left.length) {
    let best = null;
    for (const a of done) {
      for (const b of left) {
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (!best || d < best.d) best = { a, b, d };
      }
    }
    left.splice(left.indexOf(best.b), 1);
    done.push(best.b);
    const path = route(best.a, best.b);
    if (path) roads.push(path);
  }
  return roads;

  function route(a, b) {
    const cell = s => Math.round((s.z + HALF) / G) * S + Math.round((s.x + HALF) / G);
    const from = cell(a);
    const to = cell(b);
    const D = new Float64Array(S * S).fill(Infinity);
    const prev = new Int32Array(S * S).fill(-1);
    const heap = [[0, from]];
    D[from] = 0;
    while (heap.length) {
      const [d, k] = pop(heap);
      if (k === to) break;
      if (d > D[k]) continue;
      const i = k % S;
      const j = (k - i) / S;
      for (let q = -1; q <= 1; q++) {
        for (let p = -1; p <= 1; p++) {
          if ((!p && !q) || i + p < 0 || j + q < 0 || i + p >= S || j + q >= S) continue;
          const n = (j + q) * S + i + p;
          const l = p && q ? 1.414 : 1;
          const slope = Math.abs(H[n] - H[k]) / (G * l);
          const v = d + l * cost[n] * (1 + slope * slope * 130);
          if (v < D[n]) {
            D[n] = v;
            prev[n] = k;
            push(heap, [v, n]);
          }
        }
      }
    }
    if (D[to] >= 1e6) return null; // solo se llega cruzando el mar: sin carretera
    let pts = [];
    for (let k = to; k >= 0; k = prev[k]) {
      pts.push([(k % S) * G - HALF, Math.floor(k / S) * G - HALF]);
      if (cost[k] === 1) cost[k] = 0.45;
    }
    const outside = p => [a, b].every(s => Math.max(Math.abs(p[0] - s.x), Math.abs(p[1] - s.z)) > s.half + 4);
    pts = pts.filter(outside);
    if (pts.length) {
      pts.unshift(gate(b, pts[0]));
      pts.push(gate(a, pts[pts.length - 1]));
    } else {
      pts = [gate(a, [b.x, b.z]), gate(b, [a.x, a.z])];
    }
    for (let r = 0; r < 2; r++) {
      // redondea las esquinas
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [p, q] = [pts[i], pts[i + 1]];
        o.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
      }
      o.push(pts[pts.length - 1]);
      pts = o;
    }
    return pts;
  }
}
function gate(s, p) {
  // el extremo de calle más cercano
  const ends = [
    ...s.rh.flatMap(z => [
      [s.x - s.half, z],
      [s.x + s.half, z],
    ]),
    ...s.rv.flatMap(x => [
      [x, s.z - s.half],
      [x, s.z + s.half],
    ]),
  ];
  return ends.sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0];
}
function push(h, v) {
  let i = h.push(v) - 1;
  while (i) {
    const p = (i - 1) >> 1;
    if (h[p][0] <= h[i][0]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}
function pop(h) {
  const top = h[0];
  const last = h.pop();
  if (h.length) {
    h[0] = last;
    for (let i = 0; ;) {
      let c = 2 * i + 1;
      if (c >= h.length) break;
      if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
      if (h[i][0] <= h[c][0]) break;
      [h[c], h[i]] = [h[i], h[c]];
      i = c;
    }
  }
  return top;
}
