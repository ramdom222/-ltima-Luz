// worldGenerator.js
// Convierte una semilla en un mundo. Es matemática pura: no usa Three.js ni la página,
// así que el mismo archivo funciona en el juego, en un Web Worker y en Node.
// La misma semilla da siempre el mismo mundo, se cargue en el orden que se cargue.

import { WORLD, TERRAIN, CLIMATE, BIOMES, PROPS, PROFILES, ROADS } from './biomesConfig.js';
import { planSettlements } from './settlements.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---------- azar con semilla ----------
export function hashSeed(...parts) {
  // cualquier texto o número -> entero de 32 bits
  let h = 2166136261;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
export function randomFrom(seed) {
  // mulberry32: 0 <= valor < 1
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- ruido de Perlin 2D ----------
const GX = [];
const GZ = [];
for (let i = 0; i < 16; i++) {
  GX.push(Math.cos((i * Math.PI) / 8) * Math.SQRT2);
  GZ.push(Math.sin((i * Math.PI) / 8) * Math.SQRT2);
}

export class Perlin {
  constructor(seed) {
    const rnd = randomFrom(seed);
    const p = new Uint8Array(512);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = p[i];
      p[i] = p[j];
      p[j] = t;
    }
    p.copyWithin(256, 0, 256);
    this.p = p;
    this.ox = rnd() * 256;
    this.oz = rnd() * 256; // desplaza la rejilla para que el origen no sea especial
  }
  at(x, z) {
    // aprox. -1..1
    const p = this.p;
    x += this.ox;
    z += this.oz;
    const fx = Math.floor(x);
    const fz = Math.floor(z);
    const X = fx & 255;
    const Z = fz & 255;
    x -= fx;
    z -= fz;
    const u = x * x * x * (x * (x * 6 - 15) + 10);
    const v = z * z * z * (z * (z * 6 - 15) + 10);
    const A = p[X] + Z;
    const B = p[X + 1] + Z;
    const a = p[A] & 15;
    const b = p[B] & 15;
    const c = p[A + 1] & 15;
    const d = p[B + 1] & 15;
    const n0 = GX[a] * x + GZ[a] * z;
    const n1 = GX[b] * (x - 1) + GZ[b] * z;
    const n2 = GX[c] * x + GZ[c] * (z - 1);
    const n3 = GX[d] * (x - 1) + GZ[d] * (z - 1);
    const lo = n0 + u * (n1 - n0);
    return lo + v * (n2 + u * (n3 - n2) - lo);
  }
  fbm(x, z, { scale, octaves }) {
    // varias capas, cada una más fina y más débil
    let f = 1 / scale;
    let a = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += a * this.at(x * f + i * 17.3, z * f - i * 9.7);
      norm += a;
      a *= 0.5;
      f *= 2.03;
    }
    return sum / norm;
  }
  ridged(x, z, { scale, octaves }) {
    // 0..1 con crestas afiladas, para montañas
    let f = 1 / scale;
    let a = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const r = 1 - Math.abs(this.at(x * f + i * 31.1, z * f + i * 5.9));
      sum += a * r * r;
      norm += a;
      a *= 0.45;
      f *= 2.1;
    }
    return sum / norm;
  }
}

// ---------- terreno: los datos de un chunk ----------
const N = WORLD.segments;
const SIDE = N + 1;
const GRID = N + 3;
const STEP = WORLD.chunk / N;

// Altura exacta de la malla (dos triángulos por celda) en coordenadas locales del chunk.
export function meshHeight(heights, lx, lz) {
  const gx = clamp(lx / STEP, 0, N - 1e-4);
  const gz = clamp(lz / STEP, 0, N - 1e-4);
  const i = Math.floor(gx);
  const j = Math.floor(gz);
  const u = gx - i;
  const v = gz - j;
  const k = j * SIDE + i;
  const a = heights[k];
  const b = heights[k + 1];
  const c = heights[k + SIDE];
  const d = heights[k + SIDE + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

export class WorldGenerator {
  // linearColors: true si el Three.js del juego gestiona el color (r152 o posterior)
  // settlements: true si el juego pone sus propias casas, coches y pozos (ver settlements.js)
  constructor({ seed = 1, profile = 'ultimaLuz', linearColors = false, settlements = false } = {}) {
    if (!PROFILES[profile]) throw new Error(`No existe el estilo "${profile}"`);
    this.seed = String(seed);
    this.profileId = profile;
    this.profile = PROFILES[profile];
    this.linear = linearColors;
    const noise = name => new Perlin(hashSeed(this.seed, name));
    this.n = {};
    for (const k of ['warpX', 'warpZ', 'continent', 'hills', 'detail', 'ridge', 'mask', 'coast', 'temp', 'moist', 'tone'])
      this.n[k] = noise(k);
    this.biomeList = BIOMES.map(b => ({ hMin: -1e9, hMax: 1e9, tMin: -1e9, tMax: 1e9, mMin: -1e9, mMax: 1e9, ...b }));
    this.biomeIds = [...new Set(BIOMES.map(b => b.id))];
    this.ruleIndex = BIOMES.map(b => this.biomeIds.indexOf(b.id));
    this.biomeColors = this.biomeIds.map(id => this.rgb(this.profile.biomes[id].color));
    this.cliff = this.rgb(this.profile.cliff);
    // Las estructuras se colocan antes que la vegetación para tener sitio
    const used = new Set(Object.values(this.profile.biomes).flatMap(b => Object.keys(b.props)));
    this.layers = Object.keys(PROPS)
      .filter(t => used.has(t) && !(settlements && ['casa', 'coche', 'pozo'].includes(t)))
      .map(type => {
        const def = PROPS[type];
        const density = this.biomeIds.map(id => this.profile.biomes[id].props[type] || 0);
        return {
          type,
          def,
          density,
          max: Math.max(...density),
          cluster: def.cluster && noise(def.cluster.scale + (def.structure ? 'aldea' : type)),
          tints: (this.profile.tints[type] || []).map(c => this.rgb(c)),
          biomeTints: this.biomeIds.map(id => {
            const c = this.profile.biomeTint?.[id]?.[type];
            return c === undefined ? null : this.rgb(c);
          }),
        };
      });
    this.sites = new Map(); // número de chunk -> sitio habitado
    this.roadsIn = new Map(); // número de chunk -> tramos de carretera cercanos
    this.plan = null;
    if (settlements) {
      this.road = this.rgb(this.profile.road);
      this.plan = planSettlements(this);
      const C = WORLD.chunk;
      const n = WORLD.size / C;
      const m = ROADS.clear + 8;
      for (const r of this.plan.roads) {
        for (let i = 0; i < r.length - 1; i++) {
          const [a, b] = [r[i], r[i + 1]];
          const at = v => clamp(Math.floor((v + WORLD.size / 2) / C), 0, n - 1);
          for (let z = at(Math.min(a[1], b[1]) - m); z <= at(Math.max(a[1], b[1]) + m); z++) {
            for (let x = at(Math.min(a[0], b[0]) - m); x <= at(Math.max(a[0], b[0]) + m); x++) {
              const k = z * n + x;
              if (!this.roadsIn.has(k)) this.roadsIn.set(k, []);
              this.roadsIn.get(k).push([a[0], a[1], b[0], b[1]]);
            }
          }
        }
      }
    }
  }
  useSites(sites) {
    for (const s of sites) this.sites.set(s.c, s);
  }
  siteAt(x, z) {
    // sitio habitado en ese punto, o undefined
    const s = this.sites.get(chunkIndex(x, z));
    return s && Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) < s.half ? s : undefined;
  }
  roadDistance(x, z, roads = this.roadsIn.get(chunkIndex(x, z))) {
    let best = 1e9;
    if (roads) {
      for (const [ax, az, bx, bz] of roads) {
        const dx = bx - ax;
        const dz = bz - az;
        const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
      }
    }
    return best;
  }

  rgb(hex) {
    const c = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    return this.linear ? c.map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) : c;
  }

  // ----- funciones continuas del mundo (x, z en metros, 0 = centro) -----
  heightAt(x, z) {
    const h = this.rawHeight(x, z);
    const s = this.sites.get(chunkIndex(x, z));
    if (!s) return h; // en los sitios habitados el suelo se allana
    const k = 1 - smooth(s.half, s.half + s.blend, Math.max(Math.abs(x - s.x), Math.abs(z - s.z)));
    return h + (s.y - h) * k;
  }
  rawHeight(x, z) {
    const n = this.n;
    const T = TERRAIN;
    const half = WORLD.size / 2;
    const u = Math.abs(x) / half;
    const v = Math.abs(z) / half;
    const edge =
      Math.sqrt(Math.sqrt(u * u * u * u + v * v * v * v)) + n.coast.at(x / T.coast.scale, z / T.coast.scale) * T.coast.wobble;
    const land = 1 - smooth(T.coast.from, T.coast.to, edge);
    if (land <= 0) return T.coast.depth;
    const wx = x + n.warpX.fbm(x, z, T.warp) * T.warp.height;
    const wz = z + n.warpZ.fbm(x, z, T.warp) * T.warp.height;
    let h =
      T.base +
      n.continent.fbm(wx, wz, T.continent) * T.continent.height +
      n.hills.fbm(wx, wz, T.hills) * T.hills.height +
      n.detail.fbm(x, z, T.detail) * T.detail.height;
    const M = T.mountains;
    const mask = smooth(M.maskFrom, M.maskTo, n.mask.at(wx / M.maskScale, wz / M.maskScale));
    if (mask > 0) h += mask * n.ridge.ridged(wx, wz, M) * M.height;
    return T.coast.depth + (h - T.coast.depth) * land;
  }
  climateAt(x, z, h) {
    const T = CLIMATE.temperature;
    const M = CLIMATE.moisture;
    return [
      0.5 + this.n.temp.fbm(x, z, T) * T.contrast - Math.max(0, h) * T.perMeter,
      0.5 + this.n.moist.fbm(x, z, M) * M.contrast,
    ];
  }
  biomeIndex(h, t, m) {
    const L = this.biomeList;
    for (let i = 0; i < L.length; i++) {
      const b = L[i];
      if (h >= b.hMin && h < b.hMax && t >= b.tMin && t < b.tMax && m >= b.mMin && m < b.mMax) return this.ruleIndex[i];
    }
    return this.ruleIndex[L.length - 1];
  }
  sample(x, z) {
    // consulta suelta: minimapa, zombis, sonidos...
    const h = this.heightAt(x, z);
    const [t, m] = this.climateAt(x, z, h);
    const id = this.biomeIds[this.biomeIndex(h, t, m)];
    return {
      height: h,
      temperature: t,
      moisture: m,
      biome: id,
      name: this.profile.biomes[id].name,
      color: this.profile.biomes[id].color,
    };
  }
  slopeAt(x, z) {
    const e = 3;
    return (
      Math.hypot(this.heightAt(x + e, z) - this.heightAt(x - e, z), this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e)
    );
  }

  // Punto de salida: también sale de la semilla. Busca terreno seco, llano y a ser posible en pradera.
  findSpawn() {
    const rnd = randomFrom(hashSeed(this.seed, 'inicio'));
    const R = WORLD.size * 0.35;
    let best = null;
    for (let i = 0; i < 400; i++) {
      const x = (rnd() * 2 - 1) * R;
      const z = (rnd() * 2 - 1) * R;
      const s = this.sample(x, z);
      const score =
        Math.min(s.height - 3, 0) * 5 -
        this.slopeAt(x, z) * 10 +
        (s.biome === 'pradera' ? 5 : 0) -
        Math.max(0, s.height - 40) * 0.1;
      if (!best || score > best.score) best = { x, z, score };
      if (best.score > 4.3) break;
    }
    return { x: best.x, z: best.z };
  }

  // ----- un chunk entero -----
  generateChunk(cx, cz) {
    const it = this.chunkSteps(cx, cz);
    let r;
    do r = it.next();
    while (!r.done);
    return r.value;
  }

  // Igual, pero a trozos: cada yield es un buen momento para devolver el control al juego.
  *chunkSteps(cx, cz) {
    const x0 = -WORLD.size / 2 + cx * WORLD.chunk;
    const z0 = -WORLD.size / 2 + cz * WORLD.chunk;
    // Rejilla con un vértice extra por lado: normales y colores salen idénticos en chunks vecinos
    const H = new Float32Array(GRID * GRID);
    const B = new Uint8Array(GRID * GRID);
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const x = x0 + (i - 1) * STEP;
        const z = z0 + (j - 1) * STEP;
        const h = this.heightAt(x, z);
        const c = this.climateAt(x, z, h);
        H[j * GRID + i] = h;
        B[j * GRID + i] = this.biomeIndex(h, c[0], c[1]);
      }
      yield;
    }
    const index = cz * (WORLD.size / WORLD.chunk) + cx;
    const roads = this.roadsIn.get(index);
    const site = this.sites.get(index);
    const total = SIDE * SIDE + 4 * SIDE;
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const heights = new Float32Array(SIDE * SIDE);
    const slopes = new Float32Array(SIDE * SIDE);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let j = 0; j < SIDE; j++) {
      for (let i = 0; i < SIDE; i++) {
        const g = (j + 1) * GRID + i + 1;
        const k = j * SIDE + i;
        const h = H[g];
        heights[k] = h;
        if (h < minY) minY = h;
        if (h > maxY) maxY = h;
        const dx = (H[g + 1] - H[g - 1]) / (2 * STEP);
        const dz = (H[g + GRID] - H[g - GRID]) / (2 * STEP);
        const slope = Math.hypot(dx, dz);
        const l = 1 / Math.sqrt(1 + slope * slope);
        slopes[k] = slope;
        position[k * 3] = i * STEP;
        position[k * 3 + 1] = h;
        position[k * 3 + 2] = j * STEP;
        normal[k * 3] = -dx * l;
        normal[k * 3 + 1] = l;
        normal[k * 3 + 2] = -dz * l;
        let r = 0;
        let gr = 0;
        let b = 0; // media de los 9 vecinos: funde un bioma con otro
        for (let q = -1; q <= 1; q++) {
          for (let p = -1; p <= 1; p++) {
            const c = this.biomeColors[B[g + q * GRID + p]];
            r += c[0];
            gr += c[1];
            b += c[2];
          }
        }
        const tone = (0.93 + 0.16 * this.n.tone.fbm(x0 + i * STEP, z0 + j * STEP, { scale: 34, octaves: 2 })) / 9;
        const cliff = smooth(0.6, 1.05, slope);
        const C = this.cliff;
        color[k * 3] = r * tone * (1 - cliff) + C[0] * cliff;
        color[k * 3 + 1] = gr * tone * (1 - cliff) + C[1] * cliff;
        color[k * 3 + 2] = b * tone * (1 - cliff) + C[2] * cliff;
        if (roads) {
          const q = 1 - smooth(ROADS.width, ROADS.width + ROADS.fade, this.roadDistance(x0 + i * STEP, z0 + j * STEP, roads));
          if (q > 0) for (let a = 0; a < 3; a++) color[k * 3 + a] += (this.road[a] * tone * 9 - color[k * 3 + a]) * q;
        }
      }
    }
    // Faldón: copia de los cuatro bordes, más abajo
    let s = SIDE * SIDE;
    for (let e = 0; e < 4; e++) {
      for (let i = 0; i < SIDE; i++, s++) {
        const k = edgeVertex(e, i);
        for (let a = 0; a < 3; a++) {
          position[s * 3 + a] = position[k * 3 + a];
          normal[s * 3 + a] = normal[k * 3 + a];
          color[s * 3 + a] = color[k * 3 + a];
        }
        position[s * 3 + 1] -= WORLD.skirt;
      }
    }
    yield;

    // Objetos: una rejilla con azar dentro de cada celda, filtrada por bioma, pendiente y espacio libre
    const props = [];
    const colliders = [];
    const taken = Array.from({ length: 100 }, () => []);
    const BIN = WORLD.chunk / 10;
    let instances = 0;
    for (const L of this.layers) {
      const { def } = L;
      const n = Math.ceil((WORLD.chunk * Math.sqrt(L.max)) / 100);
      const cell = WORLD.chunk / n;
      const perCell = (cell * cell) / 10000;
      const rnd = randomFrom(hashSeed(this.seed, cx, cz, L.type));
      const margin = def.structure ? def.space : 0;
      const M = [];
      const C = [];
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const rx = rnd();
          const rz = rnd();
          const roll = rnd();
          const rs = rnd();
          const ry = rnd();
          const rc = rnd();
          const lx = clamp((i + rx) * cell, margin, WORLD.chunk - margin);
          const lz = clamp((j + rz) * cell, margin, WORLD.chunk - margin);
          const k = Math.round(lz / STEP) * SIDE + Math.round(lx / STEP);
          const bio = B[(Math.round(lz / STEP) + 1) * GRID + Math.round(lx / STEP) + 1];
          let p = L.density[bio] * perCell;
          if (roll >= p || slopes[k] > def.maxSlope) continue;
          if (L.cluster) {
            const q = def.cluster;
            p *= smooth(q.from, q.to, L.cluster.at((x0 + lx) / q.scale, (z0 + lz) / q.scale));
            if (roll >= p) continue;
          }
          if (roads && this.roadDistance(x0 + lx, z0 + lz, roads) < ROADS.clear + def.space * 0.5) continue;
          if (site && insideSite(site, x0 + lx, z0 + lz, def)) continue;
          let y = meshHeight(heights, lx, lz);
          if (y < WORLD.waterLevel + (def.structure ? 1 : -0.35)) continue;
          if (!free(taken, BIN, lx, lz, def.space)) continue;
          const size = def.scale[0] + (def.scale[1] - def.scale[0]) * rs;
          // Las casas miran a uno de cuatro lados con una ligera variación; las plantas, a cualquiera
          const yaw = def.structure ? (Math.floor(ry * 4) * Math.PI) / 2 + (rs - 0.5) * 0.3 : ry * Math.PI * 2;
          const cos = Math.cos(yaw);
          const sin = Math.sin(yaw);
          if (def.structure) {
            const r = def.space * 0.5;
            for (const [a, b] of [
              [r, r],
              [-r, r],
              [r, -r],
              [-r, -r],
            ])
              y = Math.max(y, meshHeight(heights, lx + a, lz + b) - 0.25);
          }
          if (def.space)
            taken[Math.min(9, Math.floor(lz / BIN)) * 10 + Math.min(9, Math.floor(lx / BIN))].push(lx, lz, def.space);
          M.push(cos * size, 0, -sin * size, 0, 0, size, 0, 0, sin * size, 0, cos * size, 0, lx, y, lz, 1);
          const base = L.biomeTints[bio] || (L.tints.length ? L.tints[Math.floor(rc * L.tints.length)] : null);
          const tone = 1 - (def.tint || 0) * (rs * 0.5 + rc * 0.5);
          C.push(...(base ? base.map(v => v * tone) : [tone, tone, tone * (0.9 + rx * 0.1)]));
          if (def.hit)
            colliders.push(x0 + lx, z0 + lz, def.hit[0] * size, (def.hit[1] || 0) * size, cos, sin, y + def.top * size);
        }
        if (j % 6 === 5) yield;
      }
      if (M.length) {
        props.push({ type: L.type, count: M.length / 16, matrix: new Float32Array(M), color: new Float32Array(C) });
        instances += M.length / 16;
      }
      yield;
    }
    // colliders: 7 números por objeto -> x, z, medio ancho (o radio), medio fondo (0 = círculo), cos, sin, altura
    return {
      cx,
      cz,
      x0,
      z0,
      minY,
      maxY,
      position,
      normal,
      color,
      heights,
      props,
      instances,
      colliders: new Float32Array(colliders),
    };
  }
}

const chunkIndex = (x, z) =>
  Math.floor((z + WORLD.size / 2) / WORLD.chunk) * (WORLD.size / WORLD.chunk) + Math.floor((x + WORLD.size / 2) / WORLD.chunk);
function insideSite(s, x, z, def) {
  // nada sobre casas ni calles; las ruinas, fuera del pueblo
  if (def.structure) return Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) < s.half + def.space;
  const m = def.space * 0.7;
  return s.rects.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
}

export function edgeVertex(edge, i) {
  return edge === 0 ? i : edge === 1 ? N * SIDE + i : edge === 2 ? i * SIDE : i * SIDE + N;
}

function free(taken, BIN, x, z, r) {
  const bx = Math.floor(x / BIN);
  const bz = Math.floor(z / BIN);
  for (let j = Math.max(0, bz - 1); j <= Math.min(9, bz + 1); j++) {
    for (let i = Math.max(0, bx - 1); i <= Math.min(9, bx + 1); i++) {
      const t = taken[j * 10 + i];
      for (let k = 0; k < t.length; k += 3) {
        const d = t[k + 2] + r;
        if ((t[k] - x) ** 2 + (t[k + 1] - z) ** 2 < d * d) return false;
      }
    }
  }
  return true;
}

export function transferables(d) {
  return [d.position, d.normal, d.color, d.heights, d.colliders, ...d.props.flatMap(p => [p.matrix, p.color])].map(a => a.buffer);
}

// ---------- modo Web Worker ----------
// chunkManager.js abre este mismo archivo en segundo plano con este nombre.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && self.name === 'world-generator') {
  let gen = null;
  self.onmessage = ({ data: m }) => {
    if (m.init) {
      gen = new WorldGenerator(m.init);
      return;
    }
    const chunk = gen.generateChunk(m.cx, m.cz);
    self.postMessage({ epoch: m.epoch, chunk }, transferables(chunk));
  };
  self.postMessage({ ready: true });
}
