// Obstáculos, materiales y mundo abierto por trozos.
// ---------- world: classic map for waves, random maps for survival ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function wallTex(col) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 3;
    for (let y = 10; y < h; y += 18) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.fillStyle = '#1b1714';
    g.fillRect(80, 70, 96, 80);
    g.fillStyle = rnd() < 0.35 ? '#e8b860' : '#232a33';
    g.fillRect(88, 78, 80, 64);
    g.fillStyle = '#1b1714';
    g.fillRect(126, 78, 4, 64);
    g.fillRect(88, 108, 80, 4);
  });
}
const obstacles = []; // {x,z,w,d,h,t} x,z = min corner
const boxGeos = {};
function boxGeo(w, h, d) {
  const k = w + ',' + h + ',' + d;
  return boxGeos[k] || (boxGeos[k] = new T.BoxGeometry(w, h, d));
}
const world = new T.Group();
scene.add(world);
// ---------- open world (mundo-abierto/): hills, biomes and settlements, streamed in 200 m chunks ----------
let openWorld = null;
let ChunkManager = null;
let flowStale = false;
const chunkManagerReady = import('../mundo-abierto/chunkManager.js')
  .then(m => {
    ChunkManager = m.ChunkManager;
  })
  .catch(e => {
    console.warn('Sin mundo abierto, se usa el mapa pequeño', e);
  });
const groundY = (x, z) => (openWorld ? openWorld.groundAt(x, z) : 0); // ground height; flat maps are at 0
const tooDeep = (x, z) => !!openWorld && groundY(x, z) < -0.55; // too deep to walk or drive
function closeOpen() {
  if (!openWorld) return;
  openWorld.dispose();
  openWorld = null;
  outer.visible = true;
  cam.far = 160;
  cam.updateProjectionMatrix();
  sky.scale.setScalar(1);
}
function openLayout(sd) {
  openWorld = new ChunkManager({
    THREE: T,
    scene,
    seed: sd,
    profile: 'ultimaLuz',
    settlements: true,
    perPixel: true,
    viewDistance: 560,
    nearDistance: 150,
    onLoad(c) {
      const a = c.colliders;
      for (let i = 0; i < a.length; i += 7) {
        const round = a[i + 3] === 0;
        const turn = Math.abs(a[i + 5]) > 0.7;
        const hw = round ? a[i + 2] * 0.85 : turn ? a[i + 3] : a[i + 2];
        const hd = round ? hw : turn ? a[i + 2] : a[i + 3];
        const y = groundY(a[i], a[i + 1]);
        obstacles.push({
          x: a[i] - hw,
          z: a[i + 1] - hd,
          w: hw * 2,
          d: hd * 2,
          h: Math.max(0.3, a[i + 6] - y),
          y0: y,
          t: 'tree',
          ck: c,
        });
      }
      flowStale = true;
    },
    onUnload(c) {
      let j = 0;
      for (const o of obstacles) if (o.ck !== c) obstacles[j++] = o;
      obstacles.length = j;
      obstaclesDirty = true;
    },
  });
  outer.visible = false;
  cam.far = 1100;
  cam.updateProjectionMatrix();
  sky.scale.setScalar(6);
  const pl = openWorld.generator.plan;
  const L = pl.layout;
  return {
    MW: 2000,
    MD: 2000,
    open: true,
    hollow: true,
    rh: [],
    rv: [],
    start: pl.start,
    ncr: 0,
    treeZones: [[0, 0, 0, 0, 0]],
    cseed: (sd % 9973) + 3,
    sites: pl.sites,
    roads: pl.roads,
    ...L,
  };
}
const onStreet = (x, z, m) =>
  layout.open
    ? layout.streets.some(q => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m) ||
      openWorld.generator.roadDistance(x, z) < 3 + m
    : layout.rh.some(q => Math.abs(z - q) < 4 + m) || layout.rv.some(q => Math.abs(x - q) < 4 + m);
// asphalt, fields and forecourts lie on the flat ground of each settlement
let roadMat = null;
function paveOpen(L) {
  if (!roadMat) {
    const t = canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#34363a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.08})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 2 + Math.random() * 5);
      }
      g.fillStyle = '#4a4c4f';
      g.fillRect(0, 0, 6, h);
      g.fillRect(w - 6, 0, 6, h);
      g.fillStyle = '#b8a455';
      g.fillRect(w / 2 - 2, 0, 4, h * 0.55);
    });
    t.wrapT = T.RepeatWrapping;
    roadMat = new T.MeshPhongMaterial({
      map: t,
      shininess: 4,
      specular: 0x111111,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
  }
  const quad = (x0, z0, x1, z1, mat, dy, uv) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const g = new T.PlaneGeometry(w, d);
    if (uv) {
      const q = g.attributes.uv;
      const lie = w > d;
      for (let i = 0; i < q.count; i++) {
        const u = q.getX(i);
        const v = q.getY(i);
        q.setXY(i, lie ? v : u, (lie ? u * w : v * d) / 8);
      }
    }
    disposables.push(g);
    const m = new T.Mesh(g, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, dy, (z0 + z1) / 2);
    world.add(m);
  };
  L.streets.forEach(q => quad(q[0], q[1], q[2], q[3], roadMat, q[2] - q[0] > q[3] - q[1] ? 0.04 : 0.055, true));
  const soil = new T.MeshPhongMaterial({
    color: 0x4a3a24,
    shininess: 2,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  const slab = new T.MeshPhongMaterial({
    color: 0x55575a,
    shininess: 4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  disposables.push(soil, slab);
  L.fields.forEach(q => quad(q[0], q[1], q[0] + q[2], q[1] + q[3], soil, 0.03));
  L.stations.forEach(q => quad(q.x0 - 3, q.z0 - 3, q.x1 + 3, q.z1 + 2, slab, 0.03));
}
const openWalls = {}; // one wall texture per colour instead of one per house
function openWall(col) {
  if (!openWalls[col]) {
    const keep = seed;
    const t = wallTex(col);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    openWalls[col] = new T.MeshPhongMaterial({ map: t });
    seed = keep;
  }
  return openWalls[col];
}
// everything is built flat at 0; this puts it on the ground
function liftWorld() {
  for (const ch of world.children) if (!ch.isInstancedMesh) ch.position.y += groundY(ch.position.x, ch.position.z);
  for (const o of obstacles) o.y0 = groundY(o.x + o.w / 2, o.z + o.d / 2);
  cars.forEach(carPose);
}
// a car leans with the slope under its wheels
function carPose(c) {
  const ca = Math.cos(c.a);
  const sa = Math.sin(c.a);
  if (!openWorld) {
    c.y = 0;
    c.m.position.set(c.cx, 0, c.cz);
    c.m.rotation.y = c.a;
    return;
  }
  const l = c.L * 0.35;
  const w = c.W * 0.45;
  const h = (f, s) => groundY(c.cx + ca * f + sa * s, c.cz - sa * f + ca * s);
  const F = h(l, 0);
  const B = h(-l, 0);
  const A = h(0, w);
  const D = h(0, -w);
  c.y = (F + B + A + D) / 4;
  c.pz = Math.atan2(F - B, 2 * l);
  c.m.rotation.order = 'YZX';
  c.m.position.set(c.cx, c.y, c.cz);
  c.m.rotation.set(Math.atan2(D - A, 2 * w), c.a, c.pz);
  c.y0 = c.y;
}

let wells = [];
let disposables = [];
let lamps = [];
let crates = [];
let cars = [];
let layout = null;
let groundMesh = null;
function box(w, h, d, mat, x, y, z) {
  const m = new T.Mesh(boxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  world.add(m);
  return m;
}
const crateTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#7b5a33';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4e3820';
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.beginPath();
  g.moveTo(8, 8);
  g.lineTo(w - 8, h - 8);
  g.stroke();
});
const worldMats = {
  fence: new T.MeshPhongMaterial({ color: 0x221a14 }),
  roof: new T.MeshPhongMaterial({ color: 0x1e1a1a }),
  glass: new T.MeshPhongMaterial({ color: 0x10161c }),
  wheel: new T.MeshPhongMaterial({ color: 0x111111 }),
  lightM: new T.MeshBasicMaterial({ color: 0xf6e9a8 }),
  crate: new T.MeshPhongMaterial({ map: crateTex }),
  crateDone: new T.MeshPhongMaterial({ map: crateTex, color: 0x555555 }),
  pole: new T.MeshPhongMaterial({ color: 0x2a2e33 }),
  bulb: new T.MeshBasicMaterial({ color: 0xffd08a }),
  trunk: new T.MeshPhongMaterial({ color: 0x3b2a1c }),
  leaves: new T.MeshPhongMaterial({ color: 0x2d4a24 }),
  leaves2: new T.MeshPhongMaterial({ color: 0x35552a }),
};
worldMats.stone = new T.MeshPhongMaterial({ color: 0x6e6a62 });
worldMats.plank = new T.MeshPhongMaterial({ color: 0x6b4a2a });
worldMats.water = new T.MeshBasicMaterial({ color: 0x3a78b8 });
const wellGeo = new T.CylinderGeometry(0.7, 0.8, 0.9, 12);
const wellTop = new T.CircleGeometry(0.6, 12);
worldMats.cropF = new T.MeshPhongMaterial({ color: 0x8a9a3a });
worldMats.silo = new T.MeshPhongMaterial({ color: 0x9aa0a6 });
worldMats.canopy = new T.MeshPhongMaterial({ color: 0xc8c2b4 });
worldMats.pump = new T.MeshPhongMaterial({ color: 0xb83a2a });
const cropGeo = new T.ConeGeometry(0.25, 0.6, 5);
const siloGeo = new T.CylinderGeometry(2.2, 2.2, 8, 14);
const siloTop = new T.ConeGeometry(2.4, 1.4, 14);
let fields = [];
let pumps = [];
const treeTrunk = new T.CylinderGeometry(0.18, 0.25, 2.2, 6);
const treeTop = new T.ConeGeometry(1.6, 3.6, 7);
const treeTop2 = new T.ConeGeometry(1.15, 2.6, 7);
const lampLights = [];
for (let i = 0; i < 6; i++) {
  const l = new T.PointLight(0xffb070, 1.9, 24, 1.4);
  l.position.set(0, -50, 0);
  scene.add(l);
  lampLights.push(l);
}
const outer = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshPhongMaterial({ color: 0x2a3322 }));
outer.rotation.x = -Math.PI / 2;
outer.position.y = -0.02;
scene.add(outer);
