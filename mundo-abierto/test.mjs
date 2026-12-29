// Pruebas del generador: node mundo-abierto/test.mjs
import assert from 'node:assert/strict';
import { WorldGenerator, meshHeight } from './worldGenerator.js';
import { WORLD, PROFILES } from './biomesConfig.js';

const SIDE = WORLD.segments + 1, COUNT = WORLD.size / WORLD.chunk;
for (const profile of Object.keys(PROFILES)) {
  const a = new WorldGenerator({ seed: 'rocio', profile }), b = new WorldGenerator({ seed: 'rocio', profile }), all = [];
  for (let i = 0; i < COUNT * COUNT; i++) all[i] = a.generateChunk(i % COUNT, Math.floor(i / COUNT));
  // misma semilla y orden contrario -> mismo mundo, byte a byte
  for (let i = COUNT * COUNT - 1; i >= 0; i -= 7) assert.deepEqual(b.generateChunk(i % COUNT, Math.floor(i / COUNT)), all[i]);
  // bordes: altura, normal y color iguales en chunks vecinos
  for (let cz = 0; cz < COUNT; cz++) for (let cx = 0; cx < COUNT; cx++) {
    const c = all[cz * COUNT + cx], right = cx < COUNT - 1 && all[cz * COUNT + cx + 1], down = cz < COUNT - 1 && all[(cz + 1) * COUNT + cx];
    for (let i = 0; i < SIDE; i++) for (const [n, p, q] of [[right, i * SIDE + SIDE - 1, i * SIDE], [down, (SIDE - 1) * SIDE + i, i]]) {
      if (!n) continue;
      assert.equal(c.position[p * 3 + 1], n.position[q * 3 + 1]);
      for (let k = 0; k < 3; k++) { assert.equal(c.normal[p * 3 + k], n.normal[q * 3 + k]); assert.ok(Math.abs(c.color[p * 3 + k] - n.color[q * 3 + k]) < 1e-5); }
    }
    // el mundo siempre acaba en mar
    if (cx === 0) for (let j = 0; j < SIDE; j++) assert.ok(c.heights[j * SIDE] < -10);
    // objetos dentro de su chunk y apoyados en el terreno
    for (const p of c.props) for (let k = 0; k < p.count; k++) {
      const x = p.matrix[k * 16 + 12], y = p.matrix[k * 16 + 13], z = p.matrix[k * 16 + 14];
      assert.ok(x >= 0 && x <= WORLD.chunk && z >= 0 && z <= WORLD.chunk);
      assert.ok(Math.abs(y - meshHeight(c.heights, x, z)) < 3, `${p.type} separado del suelo`);
    }
  }
  assert.notDeepEqual(new WorldGenerator({ seed: 'otra', profile }).generateChunk(4, 4).heights, all[44].heights);
}
// en 40 semillas: ningún bioma dominante, sin agua excesiva y salida en terreno seco
const seen = {};
for (let s = 0; s < 40; s++) {
  const g = new WorldGenerator({ seed: s }), p = g.findSpawn(), at = g.sample(p.x, p.z);
  assert.ok(at.height > 2, `semilla ${s}: salida en el agua`);
  const count = {}; let n = 0;
  for (let x = -980; x < 1000; x += 40) for (let z = -980; z < 1000; z += 40) { const b = g.sample(x, z).biome; count[b] = (count[b] || 0) + 1; n++; }
  for (const b in count) { seen[b] = (seen[b] || 0) + 1; assert.ok(count[b] / n < 0.55, `semilla ${s}: demasiado ${b}`); }
}
console.log('OK. Semillas (de 40) en las que aparece cada bioma:', seen);
