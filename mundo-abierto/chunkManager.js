// chunkManager.js
// Carga y descarga trozos de mundo según lo que se ve. Hay dos formas de decidirlo:
//   'jugador'      primera persona (Última Luz): hacia donde mira y lo que tiene alrededor
//   'perspectiva'  cámara orbital (Isla Mansa): el terreno que entra en el encuadre
// Cada estilo trae la suya en biomesConfig.js.
//
//   const mundo = new ChunkManager({ THREE, scene, seed: 'rocio', profile: 'islaMansa' });
//   en cada fotograma:  mundo.update(camera, dt);          // primera persona
//                       mundo.update(camera, dt, centro);  // orbital: centro = punto que mira la cámara
//
// Recibe THREE por parámetro, así que sirve tanto para Última Luz (r128) como para Isla Mansa (r180).

import { WORLD, TERRAIN, PROPS } from './biomesConfig.js';
import { WorldGenerator, randomFrom, hashSeed, edgeVertex, meshHeight } from './worldGenerator.js';

const COUNT = WORLD.size / WORLD.chunk;
const HALF = WORLD.size / 2;
const KEEP_BEHIND = 4; // segundos que se conserva un chunk lejano que ha quedado a la espalda
const DISPOSE_PER_FRAME = 2; // descargar de golpe muchos chunks daría un tirón

export class ChunkManager {
  /**
   * viewDistance  metros que se cargan por delante, dentro de la vista
   * nearDistance  metros que se cargan siempre, aunque el jugador no mire hacia allí
   * budgetMs      tiempo máximo por fotograma para crear chunks
   * settlements   true si el juego pone sus casas y coches donde diga generator.plan (settlements.js)
   * perPixel      luz calculada por píxel en el suelo: hace falta si hay linterna
   * onLoad/onUnload(chunk)  avisos para que el juego ponga o quite zombis, botín, ovejas...
   */
  constructor({
    THREE,
    scene,
    seed = 1,
    profile = 'ultimaLuz',
    viewDistance = 620,
    nearDistance = 220,
    budgetMs = 3,
    useWorker = true,
    water = true,
    settlements = false,
    perPixel = false,
    onLoad = null,
    onUnload = null,
  }) {
    Object.assign(this, {
      T: THREE,
      scene,
      baseView: viewDistance,
      nearDistance,
      budgetMs,
      useWorker,
      settlements,
      perPixel,
      onLoad,
      onUnload,
    });
    this.linear = !!(THREE.ColorManagement && THREE.ColorManagement.enabled);
    this.root = new THREE.Group();
    scene.add(this.root);
    this.chunks = new Map(); // ya en la escena
    this.pending = new Map(); // pedidos, todavía sin generar
    this.ready = []; // generados, a la espera de subirse a la tarjeta gráfica
    this.job = null; // chunk a medias cuando no hay Web Worker
    this.epoch = 0;
    this.quality = 1;
    this.scanIn = 0;
    this.planes = Array.from({ length: 6 }, () => [0, 0, 0, 0]);
    this.matrix = new THREE.Matrix4();
    this.inverse = new THREE.Matrix4();
    this.governor = { time: 0, frames: 0, good: 0, wait: 6 };
    this.stats = {
      loaded: 0,
      visible: 0,
      pending: 0,
      instances: 0,
      drawn: 0,
      created: 0,
      disposed: 0,
      worker: false,
      buildMs: 0,
    };
    this.indices = WORLD.lodSteps.map(step => this.terrainIndex(step));
    this.withWater = water;
    this.setWorld({ seed, profile });
  }

  get viewDistance() {
    return this.baseView * (0.55 + 0.45 * this.quality);
  }

  // Cambia de semilla o de estilo sin crear otro gestor
  setWorld({ seed = this.generator.seed, profile = this.generator.profileId } = {}) {
    this.clear();
    const T = this.T;
    const init = { seed: String(seed), profile, linearColors: this.linear, settlements: this.settlements };
    this.generator = new WorldGenerator(init);
    this.terrainMaterial = this.perPixel
      ? new T.MeshPhongMaterial({ vertexColors: true, shininess: 2, specular: 0x080808 })
      : new T.MeshLambertMaterial({ vertexColors: true });
    this.kinds = {};
    for (const { type } of this.generator.layers) {
      const def = PROPS[type];
      const near = this.buildGeometry(def.parts, def, type);
      const far = def.far ? this.buildGeometry(def.far, def, type) : near;
      this.kinds[type] = { def, near, far, material: this.propMaterial(def) };
    }
    if (this.withWater) {
      const w = this.generator.profile.water;
      const s = WORLD.size * 2.2;
      const g = (this.waterGeometry = new T.BufferGeometry());
      g.setAttribute('position', new T.BufferAttribute(new Float32Array([-s, 0, -s, -s, 0, s, s, 0, s, s, 0, -s]), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      // La superficie y, debajo, un fondo marino que sigue más allá del borde del mundo
      const surface = new T.Mesh(g, new T.MeshLambertMaterial({ color: w.color, transparent: true, opacity: w.opacity }));
      const bed = new T.Mesh(g, new T.MeshLambertMaterial({ color: this.generator.profile.biomes.fondo.color }));
      surface.position.y = WORLD.waterLevel;
      bed.position.y = TERRAIN.coast.depth - 0.3;
      this.waterMeshes = [surface, bed];
      this.root.add(surface, bed);
    }
    this.startWorker(init);
  }

  startWorker(init) {
    this.stats.worker = false;
    if (!this.useWorker || typeof Worker === 'undefined') return;
    const epoch = this.epoch;
    try {
      const w = (this.worker = new Worker(new URL('./worldGenerator.js', import.meta.url), {
        type: 'module',
        name: 'world-generator',
      }));
      w.onmessage = ({ data }) => {
        if (epoch !== this.epoch) return;
        if (data.ready) {
          this.stats.worker = true;
          return;
        }
        this.pending.delete(key(data.chunk.cx, data.chunk.cz));
        this.ready.push(data.chunk);
      };
      w.onerror = () => {
        if (this.worker === w) {
          this.stopWorker();
          this.pending.clear();
          this.scanIn = 0;
        }
      }; // sin worker: a trozos en el hilo principal
      w.postMessage({ init });
    } catch {
      this.worker = null;
    }
  }
  stopWorker() {
    if (this.worker) this.worker.terminate();
    this.worker = null;
    this.stats.worker = false;
  }

  // Crea ya, sin esperar, los chunks que rodean un punto: para empezar la partida con suelo
  prime(x, z, radius = 60) {
    for (let cz = 0; cz < COUNT; cz++) {
      for (let cx = 0; cx < COUNT; cx++) {
        if (!this.chunks.has(key(cx, cz)) && rectDistance(cx, cz, x, z) < radius)
          this.addChunk(this.generator.generateChunk(cx, cz));
      }
    }
  }

  // ---------- cada fotograma ----------
  // focus: dónde está el jugador, si no es donde la cámara (vista cenital u orbital)
  update(camera, dt = 1 / 60, focus = camera.position) {
    const start = performance.now();
    camera.updateMatrixWorld();
    this.readPlanes(camera);
    this.scanIn -= dt;
    if (!this.wanted || this.scanIn <= 0) {
      this.scan(camera, focus, 0.15);
      this.scanIn = 0.15;
    }
    this.generate(start);
    // Como mucho los que quepan en el presupuesto; al menos uno, para avanzar siempre
    while (this.ready.length) {
      this.ready.sort((a, b) => this.score(a.cx, a.cz) - this.score(b.cx, b.cz));
      const data = this.ready.shift();
      if (this.wanted && !this.wanted.has(key(data.cx, data.cz))) continue; // ya no hace falta
      if (this.chunks.has(key(data.cx, data.cz))) continue;
      this.addChunk(data);
      if (performance.now() - start > this.budgetMs) break;
    }
    this.cull(camera);
    this.stats.pending = this.pending.size + this.ready.length;
    this.stats.buildMs = performance.now() - start;
  }

  // Decide qué chunks hacen falta, por orden de prioridad
  scan(camera, focus, dt) {
    const e = camera.matrixWorld.elements;
    const fx = -e[8];
    const fz = -e[10];
    const flat = Math.hypot(fx, fz);
    const vertical = ((camera.fov || 60) * Math.PI) / 360;
    const halfFov = Math.atan(Math.tan(vertical) * (camera.aspect || 1)) + 0.3; // margen para giros
    const ring = WORLD.chunk * Math.SQRT1_2;
    const view = this.viewDistance;
    const orbital = this.generator.profile.view === 'perspectiva';
    this.wanted = new Map();
    for (let cz = 0; cz < COUNT; cz++) {
      for (let cx = 0; cx < COUNT; cx++) {
        const d = rectDistance(cx, cz, focus.x, focus.z);
        if (d > view) continue;
        if (orbital) {
          // lo que entra en el encuadre, con 40 m de margen para los giros
          const c = this.chunks.get(key(cx, cz));
          const x0 = cx * WORLD.chunk - HALF;
          const z0 = cz * WORLD.chunk - HALF;
          if (d === 0 || this.inFrustum(x0, c ? c.minY : -WORLD.skirt, z0, c ? c.maxY : 60, 40))
            this.wanted.set(key(cx, cz), { cx, cz, score: d });
          continue;
        }
        const dx = center(cx) - camera.position.x;
        const dz = center(cz) - camera.position.z;
        const l = Math.hypot(dx, dz) || 1;
        // Mirando casi en vertical no hay "delante": cuenta todo el círculo
        const angle = flat < 0.35 ? 0 : Math.acos(Math.min(1, Math.max(-1, (dx * fx + dz * fz) / (l * flat))));
        const inView = l < ring || angle < halfFov + Math.asin(Math.min(1, ring / l));
        if (inView || d < this.nearDistance) this.wanted.set(key(cx, cz), { cx, cz, score: d + (inView ? 0 : 300) + angle * 60 });
      }
    }
    // Descarga: lo que se ha alejado, ya; lo que solo ha quedado a la espalda, tras unos segundos
    let left = DISPOSE_PER_FRAME;
    for (const [k, c] of this.chunks) {
      if (this.wanted.has(k)) {
        c.unseen = 0;
        continue;
      }
      c.unseen += dt;
      const far = rectDistance(c.cx, c.cz, focus.x, focus.z) > view + 60;
      if (left > 0 && (far || c.unseen > KEEP_BEHIND)) {
        this.removeChunk(k);
        left--;
      }
    }
  }
  score(cx, cz) {
    const w = this.wanted && this.wanted.get(key(cx, cz));
    return w ? w.score : 1e9;
  }

  nextWanted() {
    let best = null;
    for (const [k, w] of this.wanted) {
      if (
        !this.chunks.has(k) &&
        !this.pending.has(k) &&
        (!best || w.score < best.score) &&
        !this.ready.some(r => r.cx === w.cx && r.cz === w.cz)
      )
        best = w;
    }
    return best;
  }
  generate(start) {
    if (this.worker) {
      while (this.pending.size < 2) {
        // pocos en vuelo: si el jugador gira, la cola cambia enseguida
        const n = this.nextWanted();
        if (!n) return;
        this.pending.set(key(n.cx, n.cz), n);
        this.worker.postMessage({ cx: n.cx, cz: n.cz, epoch: this.epoch });
      }
      return;
    }
    do {
      if (!this.job) {
        const n = this.nextWanted();
        if (!n) return;
        this.job = { k: key(n.cx, n.cz), it: this.generator.chunkSteps(n.cx, n.cz) };
        this.pending.set(this.job.k, n);
      }
      const r = this.job.it.next();
      if (r.done) {
        this.pending.delete(this.job.k);
        this.ready.push(r.value);
        this.job = null;
      }
    } while (performance.now() - start < this.budgetMs);
  }

  // ---------- chunks ----------
  addChunk(d) {
    const T = this.T;
    const group = new T.Group();
    const k = key(d.cx, d.cz);
    group.position.set(d.x0, 0, d.z0);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(d.position, 3));
    g.setAttribute('normal', new T.BufferAttribute(d.normal, 3));
    g.setAttribute('color', new T.BufferAttribute(d.color, 3));
    const terrain = new T.Mesh(g, this.terrainMaterial);
    terrain.frustumCulled = false;
    terrain.receiveShadow = true;
    group.add(terrain);
    const props = d.props.map(p => {
      const kind = this.kinds[p.type];
      const mesh = new T.InstancedMesh(kind.near, kind.material, 0);
      mesh.instanceMatrix = new T.InstancedBufferAttribute(p.matrix, 16);
      mesh.instanceColor = new T.InstancedBufferAttribute(p.color, 3);
      mesh.count = p.count;
      mesh.frustumCulled = false; // el descarte se hace por chunk entero, en cull()
      mesh.castShadow = !!kind.def.space;
      group.add(mesh);
      return { mesh, kind, count: p.count };
    });
    freeze(group);
    this.root.add(group);
    const chunk = {
      cx: d.cx,
      cz: d.cz,
      x0: d.x0,
      z0: d.z0,
      minY: d.minY - WORLD.skirt,
      maxY: Math.max(d.maxY, 0) + 18,
      group,
      terrain,
      props,
      heights: d.heights,
      colliders: d.colliders,
      instances: d.instances,
      lod: -1,
      unseen: 0,
    };
    this.chunks.set(k, chunk);
    this.stats.created++;
    this.stats.loaded = this.chunks.size;
    this.stats.instances += d.instances;
    if (this.onLoad) this.onLoad(chunk);
  }

  removeChunk(k) {
    const c = this.chunks.get(k);
    if (!c) return;
    if (this.onUnload) this.onUnload(c);
    this.root.remove(c.group);
    c.terrain.geometry.setIndex(null); // el índice es compartido: no se debe borrar con este chunk
    c.terrain.geometry.dispose();
    for (const p of c.props) p.mesh.dispose(); // libera las matrices; la geometría y el material son de todos
    this.chunks.delete(k);
    this.stats.disposed++;
    this.stats.loaded = this.chunks.size;
    this.stats.instances -= c.instances;
  }

  // Los seis planos que encierran lo que ve la cámara
  readPlanes(camera) {
    const m = this.matrix.multiplyMatrices(camera.projectionMatrix, this.inverse.copy(camera.matrixWorld).invert()).elements;
    this.planes.forEach((p, i) => {
      const r = i >> 1;
      const s = i & 1 ? -1 : 1;
      for (let j = 0; j < 4; j++) p[j] = m[j * 4 + 3] + s * m[j * 4 + r];
      const l = Math.hypot(p[0], p[1], p[2]);
      for (let j = 0; j < 4; j++) p[j] /= l;
    });
  }
  inFrustum(x0, minY, z0, maxY, margin = 0) {
    for (const p of this.planes) {
      if (
        p[0] * (p[0] > 0 ? x0 + WORLD.chunk : x0) +
          p[1] * (p[1] > 0 ? maxY : minY) +
          p[2] * (p[2] > 0 ? z0 + WORLD.chunk : z0) +
          p[3] <
        -margin
      )
        return false;
    }
    return true;
  }

  // Muestra solo lo que entra en cámara y elige el detalle según la distancia
  cull(camera) {
    let visible = 0;
    let drawn = 0;
    const detail = 0.6 + 0.4 * this.quality;
    for (const c of this.chunks.values()) {
      const seen = this.inFrustum(c.x0, c.minY, c.z0, c.maxY);
      c.group.visible = seen;
      if (!seen) continue;
      visible++;
      const d = rectDistance(c.cx, c.cz, camera.position.x, camera.position.z);
      const above = Math.max(0, camera.position.y - c.maxY);
      const dist = Math.hypot(d, above) / detail;
      const lod = dist < 120 ? 0 : dist < 340 ? 1 : 2;
      if (lod !== c.lod) {
        c.lod = lod;
        c.terrain.geometry.setIndex(this.indices[lod]);
      }
      for (const p of c.props) {
        const def = p.kind.def;
        p.mesh.visible = dist < def.show;
        if (!p.mesh.visible) continue;
        const geo = dist > (def.lod || 200) ? p.kind.far : p.kind.near;
        if (p.mesh.geometry !== geo) p.mesh.geometry = geo;
        drawn += p.count;
      }
    }
    this.stats.visible = visible;
    this.stats.drawn = drawn;
    for (const { def, material } of Object.values(this.kinds))
      if (material.userData.fade) material.userData.fade.value = def.show * detail;
  }

  // ---------- 60 FPS ----------
  // Llamar una vez por fotograma con el tiempo real transcurrido. Si no se llega a 60 baja la
  // distancia y el detalle; si sobra tiempo los recupera. Devuelve la calidad (0 a 1).
  keepFrameRate(dt, target = 60) {
    const g = this.governor;
    if (dt > 0.25 || dt <= 0) return this.quality; // pestaña en segundo plano
    g.time += dt;
    g.frames++;
    if (g.time < 1) return this.quality;
    const fps = g.frames / g.time;
    g.time = 0;
    g.frames = 0;
    if (fps < target * 0.9) {
      if (g.raised) g.wait = Math.min(120, g.wait * 2); // subir no funcionó: tarda más en volver a probar
      this.quality = Math.max(0, this.quality - (fps < target * 0.6 ? 0.25 : 0.12));
      g.good = 0;
      g.raised = false;
    } else if (this.quality < 1 && ++g.good >= g.wait) {
      this.quality = Math.min(1, this.quality + 0.1);
      g.good = 0;
      g.raised = true;
    }
    return this.quality;
  }

  // ---------- lo que necesita el juego ----------
  chunkAt(x, z) {
    return this.chunks.get(key(Math.floor((x + HALF) / WORLD.chunk), Math.floor((z + HALF) / WORLD.chunk)));
  }
  groundAt(x, z) {
    const c = this.chunkAt(x, z);
    return c ? meshHeight(c.heights, x - c.x0, z - c.z0) : this.generator.heightAt(x, z);
  }
  biomeAt(x, z) {
    return this.generator.sample(x, z);
  }
  // Saca un círculo de radio r de árboles y paredes. Cambia pos.x y pos.z; devuelve true si hubo choque.
  collide(pos, r = 0.35, feetY = -1e9) {
    let hit = false;
    const M = 8;
    const near = new Set([
      this.chunkAt(pos.x - M, pos.z - M),
      this.chunkAt(pos.x + M, pos.z - M),
      this.chunkAt(pos.x - M, pos.z + M),
      this.chunkAt(pos.x + M, pos.z + M),
    ]);
    for (const chunk of near) {
      if (!chunk) continue;
      const c = chunk.colliders;
      for (let i = 0; i < c.length; i += 7) {
        const dx = pos.x - c[i];
        const dz = pos.z - c[i + 1];
        const hw = c[i + 2];
        const hd = c[i + 3];
        const reach = hw + hd + r;
        if (dx > reach || dx < -reach || dz > reach || dz < -reach || feetY > c[i + 6]) continue;
        if (hd === 0) {
          const d = Math.hypot(dx, dz);
          if (d >= hw + r) continue;
          const s = (hw + r) / (d || 1);
          pos.x = c[i] + (d ? dx : 1) * s;
          pos.z = c[i + 1] + dz * s;
          hit = true;
          continue;
        }
        const cos = c[i + 4];
        const sin = c[i + 5];
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos; // a ejes de la caja
        const ex = hw + r - Math.abs(lx);
        const ez = hd + r - Math.abs(lz);
        if (ex <= 0 || ez <= 0) continue;
        const nx = ex < ez ? Math.sign(lx || 1) * (hw + r) : lx;
        const nz = ex < ez ? lz : Math.sign(lz || 1) * (hd + r);
        pos.x = c[i] + nx * cos + nz * sin;
        pos.z = c[i + 1] - nx * sin + nz * cos;
        hit = true;
      }
    }
    return hit;
  }

  clear() {
    this.epoch++;
    this.stopWorker();
    for (const k of [...this.chunks.keys()]) this.removeChunk(k);
    this.pending.clear();
    this.ready.length = 0;
    this.job = null;
    this.wanted = null;
    this.scanIn = 0;
    if (this.terrainMaterial) this.terrainMaterial.dispose();
    for (const k of Object.values(this.kinds || {})) {
      k.near.dispose();
      k.far.dispose();
      k.material.dispose();
    }
    if (this.waterMeshes) {
      for (const m of this.waterMeshes) {
        this.root.remove(m);
        m.material.dispose();
      }
      this.waterGeometry.dispose();
      this.waterMeshes = null;
    }
  }
  dispose() {
    this.clear();
    this.scene.remove(this.root);
  }

  // ---------- geometría ----------
  // Un índice por nivel de detalle, compartido por los 100 chunks
  terrainIndex(step) {
    const N = WORLD.segments;
    const S = N + 1;
    const out = [];
    for (let j = 0; j < N; j += step) {
      for (let i = 0; i < N; i += step) {
        const a = j * S + i;
        const b = a + step;
        const c = a + step * S;
        const d = c + step;
        out.push(a, c, b, b, c, d);
      }
    }
    for (let e = 0; e < 4; e++) {
      for (let i = 0; i < N; i += step) {
        const a = edgeVertex(e, i);
        const b = edgeVertex(e, i + step);
        const c = S * S + e * S + i;
        const d = c + step;
        if (e === 0 || e === 3) out.push(a, b, c, b, d, c);
        else out.push(a, c, b, b, c, d);
      }
    }
    return new this.T.BufferAttribute(new Uint16Array(out), 1);
  }

  propMaterial(def) {
    const m = new this.T.MeshLambertMaterial({ vertexColors: true });
    if (def.show > 120) return m;
    // Las plantas pequeñas encogen al llegar a su distancia límite, para que no aparezcan de golpe
    const fade = (m.userData.fade = { value: def.show });
    m.onBeforeCompile = s => {
      s.uniforms.fadeEnd = fade;
      s.vertexShader =
        'uniform float fadeEnd;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed *= 1. - smoothstep(fadeEnd * .65, fadeEnd, length((modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz));\n#endif',
        );
    };
    m.customProgramCacheKey = () => 'mundo-fade';
    return m;
  }

  // Une las piezas de una receta de biomesConfig.js en una sola geometría con color por vértice
  buildGeometry(parts, def, type) {
    const pal = this.generator.profile.palette;
    const pos = [];
    const nor = [];
    const col = [];
    const rnd = randomFrom(hashSeed('forma', type));
    for (const p of parts) {
      const tris = SHAPES[p.s](p, rnd);
      const turn = rotation(p.rot);
      const c = this.generator.rgb(pal[p.c]);
      const mid = tris.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]).map(v => v / tris.length);
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i];
        let b = tris[i + 1];
        let d = tris[i + 2];
        let n = cross(a, b, d);
        const len = Math.hypot(...n);
        if (len < 1e-9) continue;
        // Todas las piezas son convexas: la cara mira hacia fuera del centro
        if (n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) < 0) {
          [b, d] = [d, b];
          n = n.map(v => -v);
        }
        n = def.soft ? [0, 1, 0] : turn(n.map(v => v / len));
        for (const v of [a, b, d]) {
          const q = turn(v);
          pos.push(q[0] + p.at[0], q[1] + p.at[1], q[2] + p.at[2]);
          nor.push(...n);
          col.push(...c);
        }
      }
    }
    if (def.ao) {
      // más oscuro abajo: sombra de contacto sin coste
      let top = 0;
      for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i]);
      for (let i = 0; i < pos.length; i += 3) {
        const k = def.ao + (1 - def.ao) * Math.min(1, Math.max(0, pos[i + 1] / top));
        col[i] *= k;
        col[i + 1] *= k;
        col[i + 2] *= k;
      }
    }
    const g = new this.T.BufferGeometry();
    const A = a => new this.T.BufferAttribute(new Float32Array(a), 3);
    g.setAttribute('position', A(pos));
    g.setAttribute('normal', A(nor));
    g.setAttribute('color', A(col));
    return g;
  }
}

const key = (cx, cz) => cz * COUNT + cx + (cx < 0 || cz < 0 || cx >= COUNT || cz >= COUNT ? 1e6 : 0);
const center = c => (c + 0.5) * WORLD.chunk - HALF;
function rectDistance(cx, cz, x, z) {
  const h = WORLD.chunk / 2;
  return Math.hypot(Math.max(0, Math.abs(x - center(cx)) - h), Math.max(0, Math.abs(z - center(cz)) - h));
}
function freeze(group) {
  group.updateMatrixWorld(true);
  group.traverse(o => {
    o.matrixAutoUpdate = false;
  });
} // los chunks no se mueven

// ---------- formas básicas: devuelven triángulos sueltos ----------
const quad = (a, b, c, d) => [a, b, c, a, c, d];
const SHAPES = {
  cone({ r, r2, h, seg }) {
    // cono, cilindro o tronco de cono, con la base en y = 0
    const out = [];
    const P = (R, y, i) => {
      const a = (i / seg) * Math.PI * 2;
      return [Math.cos(a) * R, y, Math.sin(a) * R];
    };
    for (let i = 0; i < seg; i++) {
      if (r2 > 0) {
        out.push(...quad(P(r, 0, i), P(r, 0, i + 1), P(r2, h, i + 1), P(r2, h, i)));
        if (r2 > 0.1) out.push([0, h, 0], P(r2, h, i), P(r2, h, i + 1));
      } else {
        out.push(P(r, 0, i), P(r, 0, i + 1), [0, h, 0]);
        if (r > 0.5) out.push([0, 0, 0], P(r, 0, i), P(r, 0, i + 1));
      }
    }
    return out;
  },
  box({ w, h, d }) {
    const x = w / 2;
    const z = d / 2;
    const v = (a, b, c) => [a * x, b * h, c * z];
    return [
      ...quad(v(-1, 0, 1), v(1, 0, 1), v(1, 1, 1), v(-1, 1, 1)),
      ...quad(v(-1, 0, -1), v(1, 0, -1), v(1, 1, -1), v(-1, 1, -1)),
      ...quad(v(1, 0, -1), v(1, 0, 1), v(1, 1, 1), v(1, 1, -1)),
      ...quad(v(-1, 0, -1), v(-1, 0, 1), v(-1, 1, 1), v(-1, 1, -1)),
      ...quad(v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)),
      ...quad(v(-1, 0, -1), v(1, 0, -1), v(1, 0, 1), v(-1, 0, 1)),
    ];
  },
  prism({ w, h, d }) {
    // tejado a dos aguas
    const x = w / 2;
    const z = d / 2;
    const A = [-x, 0, -z];
    const B = [x, 0, -z];
    const C = [x, 0, z];
    const D = [-x, 0, z];
    const E = [-x, h, 0];
    const F = [x, h, 0];
    return [...quad(D, C, F, E), ...quad(A, B, F, E), A, D, E, B, C, F, ...quad(A, B, C, D)];
  },
  blob({ r, sy = 1, sub = 0, rough = 0.08 }, rnd) {
    // icosaedro irregular: copas, rocas, arbustos
    const t = (1 + Math.sqrt(5)) / 2;
    const V = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ];
    let f = [
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6,
      3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    ].map(i => V[i]);
    const unit = v => {
      const l = Math.hypot(...v);
      return v.map(q => q / l);
    };
    const mid = (a, b) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    f = f.map(unit);
    for (let s = 0; s < sub; s++) {
      const o = [];
      for (let i = 0; i < f.length; i += 3) {
        const [a, b, c] = [f[i], f[i + 1], f[i + 2]];
        const x = mid(a, b);
        const y = mid(b, c);
        const z = mid(c, a);
        o.push(a, x, z, x, b, y, z, y, c, x, y, z);
      }
      f = o;
    }
    const seen = new Map(); // el mismo vértice se mueve igual en todas sus caras
    return f.map(v => {
      const k = v.map(q => q.toFixed(3)).join();
      if (!seen.has(k)) seen.set(k, r * (1 + (rnd() * 2 - 1) * rough));
      const s = seen.get(k);
      return [v[0] * s, v[1] * s * sy, v[2] * s];
    });
  },
};
function cross(a, b, c) {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}
function rotation(r) {
  // gira en X, luego Y, luego Z
  if (!r) return v => v;
  const [a, b, c] = r.map(Math.cos);
  const [p, q, s] = r.map(Math.sin);
  return ([x, y, z]) => {
    [y, z] = [y * a - z * p, y * p + z * a];
    [x, z] = [x * b + z * q, -x * q + z * b];
    return [x * c - y * s, x * s + y * c, z];
  };
}
