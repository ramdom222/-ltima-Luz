// Pruebas del generador: node mundo-abierto/test.mjs
import assert from 'node:assert/strict';
import { WorldGenerator, meshHeight } from './worldGenerator.js';
import { WORLD, PROFILES } from './biomesConfig.js';

const SIDE = WORLD.segments + 1;
const COUNT = WORLD.size / WORLD.chunk;
for (const [profile, settlements] of [...Object.keys(PROFILES).map(p => [p, false]), ['ultimaLuz', true]]) {
  const options = { seed: 'rocio', profile, settlements };
  const a = new WorldGenerator(options);
  const b = new WorldGenerator(options);
  const all = [];
  for (let i = 0; i < COUNT * COUNT; i++) all[i] = a.generateChunk(i % COUNT, Math.floor(i / COUNT));
  // misma semilla y orden contrario -> mismo mundo, byte a byte
  for (let i = COUNT * COUNT - 1; i >= 0; i -= 7) assert.deepEqual(b.generateChunk(i % COUNT, Math.floor(i / COUNT)), all[i]);
  // bordes: altura, normal y color iguales en chunks vecinos
  for (let cz = 0; cz < COUNT; cz++) {
    for (let cx = 0; cx < COUNT; cx++) {
      const c = all[cz * COUNT + cx];
      const right = cx < COUNT - 1 && all[cz * COUNT + cx + 1];
      const down = cz < COUNT - 1 && all[(cz + 1) * COUNT + cx];
      for (let i = 0; i < SIDE; i++) {
        for (const [n, p, q] of [
          [right, i * SIDE + SIDE - 1, i * SIDE],
          [down, (SIDE - 1) * SIDE + i, i],
        ]) {
          if (!n) continue;
          assert.equal(c.position[p * 3 + 1], n.position[q * 3 + 1]);
          for (let k = 0; k < 3; k++) {
            assert.equal(c.normal[p * 3 + k], n.normal[q * 3 + k]);
            assert.ok(Math.abs(c.color[p * 3 + k] - n.color[q * 3 + k]) < 1e-5);
          }
        }
      }
      // el mundo siempre acaba en mar
      if (cx === 0) for (let j = 0; j < SIDE; j++) assert.ok(c.heights[j * SIDE] < -10);
      // objetos dentro de su chunk y apoyados en el terreno
      for (const p of c.props) {
        for (let k = 0; k < p.count; k++) {
          const x = p.matrix[k * 16 + 12];
          const y = p.matrix[k * 16 + 13];
          const z = p.matrix[k * 16 + 14];
          assert.ok(x >= 0 && x <= WORLD.chunk && z >= 0 && z <= WORLD.chunk);
          assert.ok(Math.abs(y - meshHeight(c.heights, x, z)) < 3, `${p.type} separado del suelo`);
        }
      }
    }
  }
  if (settlements) {
    assert.deepEqual(
      a.plan.layout.houses.map(h => h.slice(0, 5)),
      b.plan.layout.houses.map(h => h.slice(0, 5)),
    );
    for (const [x, z, w, d, , s] of a.plan.layout.houses) {
      for (const [i, j] of [
        [0, 0],
        [w, 0],
        [0, d],
        [w, d],
      ])
        assert.ok(Math.abs(a.heightAt(x + i, z + j) - s.y) < 0.01, 'casa en cuesta');
    }
    for (const r of a.plan.roads) for (const p of r) assert.ok(a.heightAt(p[0], p[1]) > 0, 'carretera bajo el agua');
  }
  assert.notDeepEqual(new WorldGenerator({ seed: 'otra', profile }).generateChunk(4, 4).heights, all[44].heights);
}
// en 40 semillas: ningún bioma dominante, sin agua excesiva y salida en terreno seco
const seen = {};
for (let s = 0; s < 40; s++) {
  assert.ok(new WorldGenerator({ seed: s, settlements: true }).plan.sites.some(q => q.kind === 'pueblo'));
  const g = new WorldGenerator({ seed: s });
  const p = g.findSpawn();
  const at = g.sample(p.x, p.z);
  assert.ok(at.height > 2, `semilla ${s}: salida en el agua`);
  const count = {};
  let n = 0;
  for (let x = -980; x < 1000; x += 40) {
    for (let z = -980; z < 1000; z += 40) {
      const b = g.sample(x, z).biome;
      count[b] = (count[b] || 0) + 1;
      n++;
    }
  }
  for (const b in count) {
    seen[b] = (seen[b] || 0) + 1;
    assert.ok(count[b] / n < 0.55, `semilla ${s}: demasiado ${b}`);
  }
}
console.log('OK. Semillas (de 40) en las que aparece cada bioma:', seen);
