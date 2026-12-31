// Paredes, suelos, tejados y muebles.
// ---------- houses you can walk into: walls, doors and furniture to loot ----------
let doors = [];
const WALL_HEIGHT = 3.2;
const WALL_THICKNESS = 0.2;
const FURNITURE = {
  nevera: { n: 'nevera', w: 0.8, d: 0.7, h: 1.8, c: 0xd8dcd6 },
  armario: { n: 'armario', w: 1.3, d: 0.6, h: 2, c: 0x6b4a2a },
  cajonera: { n: 'cajonera', w: 0.9, d: 0.5, h: 0.9, c: 0x5a3d24 },
  estanteria: { n: 'estantería', w: 1.4, d: 0.4, h: 1.8, c: 0x6c7278 },
  expositor: { n: 'expositor', w: 1.6, d: 0.5, h: 1.5, c: 0xb84a3a },
};
const furnitureMats = {};
for (const k in FURNITURE) {
  furnitureMats[k] = new T.MeshPhongMaterial({ color: FURNITURE[k].c });
  furnitureMats[k + 'X'] = new T.MeshPhongMaterial({ color: new T.Color(FURNITURE[k].c).multiplyScalar(0.45) });
}
const doorMat = new T.MeshPhongMaterial({ color: 0x4a3020 });
function wallGeo(w, h, d) {
  const g = new T.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / 3.5, (uv.getY(i) * dims[f][1]) / 3);
    }
  }
  uv.needsUpdate = true;
  disposables.push(g);
  return g;
}
const INTERIOR_COLORS = ['#d9cdb4', '#b9c7b0', '#cdbba6', '#a9b8c4', '#d6b9ac', '#c9c3a4'];
const interiorMats = {};
function interiorMat(key) {
  if (interiorMats[key]) return interiorMats[key];
  let t;
  if (key === 'wood' || key === 'barn') {
    t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = key === 'barn' ? '#6a4a30' : '#7a5a3a';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`;
        g.fillRect(x, 0, 32, h);
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x, 0, 2, h);
      }
      g.fillStyle = '#1b1714';
      g.fillRect(80, 70, 96, 80);
      g.fillStyle = '#9fb4c4';
      g.fillRect(88, 78, 80, 64);
      g.fillStyle = '#3a2a1c';
      g.fillRect(126, 78, 4, 64);
      g.fillRect(88, 108, 80, 4);
    });
  } else {
    const col = key === 'shop' ? '#d8d8d2' : INTERIOR_COLORS[+key];
    t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      if (key !== 'shop') {
        for (let x = 0; x < w; x += 24) {
          g.fillStyle = 'rgba(255,255,255,.07)';
          g.fillRect(x, 0, 10, h);
        }
      }
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(60,40,20,${Math.random() * 0.06})`;
        g.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 8 + Math.random() * 30);
      }
      g.fillStyle = '#4a3626';
      g.fillRect(0, h - 14, w, 14);
      g.fillStyle = '#eae6dc';
      g.fillRect(76, 66, 104, 88);
      g.fillStyle = '#9fb4c4';
      g.fillRect(84, 74, 88, 72);
      g.fillStyle = '#cfd9e0';
      g.fillRect(84, 74, 88, 20);
      g.fillStyle = '#eae6dc';
      g.fillRect(126, 74, 4, 72);
      g.fillRect(84, 108, 88, 4);
    });
  }
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return (interiorMats[key] = new T.MeshPhongMaterial({ map: t }));
}
const floorMats = {};
function floorMatOf(k) {
  if (floorMats[k]) return floorMats[k];
  const t = canvasTex(256, 256, (g, w, h) => {
    if (k === 'tile') {
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 ? '#cfcfc8' : '#9a9c98';
          g.fillRect(x * 64, y * 64, 64, 64);
        }
      }
      g.strokeStyle = 'rgba(0,0,0,.25)';
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * 64, 0);
        g.lineTo(i * 64, h);
        g.moveTo(0, i * 64);
        g.lineTo(w, i * 64);
        g.stroke();
      }
    } else if (k === 'dirt') {
      g.fillStyle = '#5a4a32';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(200,170,90,.35)' : 'rgba(30,20,10,.25)';
        g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 10, 1 + Math.random() * 2);
      }
    } else {
      g.fillStyle = '#6e5034';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        const o = ((y / 32) % 2) * 90;
        for (let x = -o; x < w; x += 180) {
          g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,220,170' : '0,0,0'},${0.05 + Math.random() * 0.1})`;
          g.fillRect(x, y, 180, 32);
          g.fillStyle = 'rgba(0,0,0,.4)';
          g.fillRect(x, y, 2, 32);
        }
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillRect(0, y, w, 2);
      }
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return (floorMats[k] = new T.MeshPhongMaterial({ map: t, shininess: k === 'tile' ? 40 : 12 }));
}
const ceilMat = new T.MeshPhongMaterial({ color: 0xcfc8b8 });
const roofMats = [0x5a2e26, 0x3a3f46, 0x4a3a2a, 0x6a2a22].map(c => new T.MeshPhongMaterial({ color: c, flatShading: true }));
const gableMats = {};
function gableMat(t) {
  return (
    gableMats[t] ||
    (gableMats[t] = new T.MeshPhongMaterial({ color: t === 'barn' ? 0x7a2e24 : t === 'cabin' ? 0x5c4a3a : 0x8a8478 }))
  );
}
function mergeWalls(list, cx, cz) {
  const B = new Map();
  for (const m of list) {
    const g = m.geometry.toNonIndexed();
    const P = g.attributes.position.array;
    const N = g.attributes.normal.array;
    const U = g.attributes.uv.array;
    for (let f = 0; f < 6; f++) {
      const mt = Array.isArray(m.material) ? m.material[f] : m.material;
      let b = B.get(mt);
      if (!b) B.set(mt, (b = { p: [], n: [], u: [] }));
      for (let v = f * 6; v < f * 6 + 6; v++) {
        b.p.push(P[v * 3] + m.position.x - cx, P[v * 3 + 1] + m.position.y, P[v * 3 + 2] + m.position.z - cz);
        b.n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
        b.u.push(U[v * 2], U[v * 2 + 1]);
      }
    }
    g.dispose();
  }
  B.forEach((b, mt) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
    disposables.push(g);
    const m = new T.Mesh(g, mt);
    m.position.set(cx, 0, cz);
    world.add(m);
  });
}
const decoMat = new T.MeshLambertMaterial({ vertexColors: true });
const unitBox = new T.BoxGeometry(1, 1, 1).toNonIndexed();
function mergeBoxes(list) {
  const n = unitBox.attributes.position.count;
  const P0 = unitBox.attributes.position.array;
  const N0 = unitBox.attributes.normal.array;
  const pos = new Float32Array(list.length * n * 3);
  const nor = new Float32Array(list.length * n * 3);
  const col = new Float32Array(list.length * n * 3);
  const c = new T.Color();
  list.forEach((b, k) => {
    c.setHex(b[6]);
    const o = k * n * 3;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      pos[o + j] = P0[j] * b[3] + b[0];
      pos[o + j + 1] = P0[j + 1] * b[4] + b[1];
      pos[o + j + 2] = P0[j + 2] * b[5] + b[2];
      nor[o + j] = N0[j];
      nor[o + j + 1] = N0[j + 1];
      nor[o + j + 2] = N0[j + 2];
      const sh = N0[j + 1] > 0.5 ? 1.08 : N0[j + 1] < -0.5 ? 0.6 : 1;
      col[o + j] = c.r * sh;
      col[o + j + 1] = c.g * sh;
      col[o + j + 2] = c.b * sh;
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  disposables.push(g);
  return g;
}
// furniture made of boxes; local space: width along x (0..W), back to the wall at z=0, front at z=D. part=[x0,y0,z0,w,h,d,color]
const pickOne = a => a[Math.floor(rnd() * a.length)];
const DECORATION = {
  bed: () => {
    const bl = pickOne([0x7a3b3b, 0x3b5a7a, 0x5a6e3a, 0x6a5a8a, 0xb08a4a]);
    return {
      W: 1.5,
      D: 2.1,
      H: 0.9,
      p: [
        [0, 0, 0, 1.5, 0.35, 2.1, 0x5a3d24],
        [0.05, 0.35, 0.05, 1.4, 0.22, 2, 0xe8e4da],
        [0.05, 0.42, 0.65, 1.4, 0.2, 1.4, bl],
        [0.15, 0.57, 0.12, 1.2, 0.14, 0.42, 0xf2efe8],
        [0, 0, 0, 1.5, 1.05, 0.08, 0x4a3220],
      ],
    };
  },
  sofa: () => {
    const c = pickOne([0x6b4a3a, 0x3e5468, 0x56603a, 0x7a6a58, 0x8a3a3a]);
    return {
      W: 2,
      D: 0.9,
      H: 0.85,
      p: [
        [0, 0, 0, 2, 0.42, 0.9, c],
        [0, 0.42, 0, 2, 0.45, 0.25, c],
        [0, 0.42, 0, 0.2, 0.25, 0.9, c],
        [1.8, 0.42, 0, 0.2, 0.25, 0.9, c],
        [0.22, 0.42, 0.27, 0.76, 0.1, 0.6, c + 0x101010],
        [1.02, 0.42, 0.27, 0.76, 0.1, 0.6, c + 0x101010],
      ],
    };
  },
  tv: () => ({
    W: 1.3,
    D: 0.45,
    H: 1.2,
    p: [
      [0, 0, 0, 1.3, 0.5, 0.45, 0x3a2a1c],
      [0.15, 0.5, 0.12, 1, 0.62, 0.06, 0x111214],
      [0.2, 0.55, 0.18, 0.9, 0.52, 0.01, 0x1e2a33],
      [0.6, 0.5, 0.15, 0.1, 0.04, 0.2, 0x111214],
    ],
  }),
  dining: () => {
    const w = 0x6b4a2a;
    const c = 0x5a3d24;
    const p = [
      [0.3, 0.72, 0.3, 1.4, 0.06, 0.9, w],
      [0.35, 0, 0.35, 0.08, 0.72, 0.08, c],
      [1.57, 0, 0.35, 0.08, 0.72, 0.08, c],
      [0.35, 0, 1.07, 0.08, 0.72, 0.08, c],
      [1.57, 0, 1.07, 0.08, 0.72, 0.08, c],
    ];
    [
      [0.1, 0.55],
      [1.6, 0.55],
    ].forEach(q => {
      p.push(
        [q[0], 0.42, q[1], 0.3, 0.05, 0.4, c],
        [q[0] + (q[0] < 1 ? 0 : 0.26), 0.42, q[1], 0.04, 0.5, 0.4, c],
        [q[0], 0, q[1], 0.04, 0.42, 0.04, c],
        [q[0] + 0.26, 0, q[1] + 0.36, 0.04, 0.42, 0.04, c],
      );
    });
    p.push([0.85, 0.42, 1.3, 0.4, 0.05, 0.3, c], [0.85, 0.42, 1.56, 0.4, 0.5, 0.04, c]);
    return { W: 2, D: 1.6, H: 0.8, p };
  },
  counter: () => {
    const top = pickOne([0xd0ccc2, 0x3a3a3a, 0x8a7a6a]);
    const cab = pickOne([0xe8e2d4, 0x6b4a2a, 0x5a7a6a]);
    const p = [
      [0, 0, 0, 2.4, 0.86, 0.6, cab],
      [-0.02, 0.86, -0.02, 2.44, 0.05, 0.64, top],
      [0.3, 0.9, 0.12, 0.55, 0.02, 0.36, 0x9aa0a6],
      [1.5, 0.91, 0.05, 0.7, 0.02, 0.5, 0x1a1a1a],
      [0, 1.45, 0, 2.4, 0.7, 0.35, cab],
    ];
    for (let i = 0; i < 4; i++) p.push([0.08 + i * 0.6, 0.4, 0.6, 0.02, 0.08, 0.02, 0x9aa0a6]);
    [
      [1.62, 0.12],
      [1.95, 0.12],
      [1.62, 0.35],
      [1.95, 0.35],
    ].forEach(q => p.push([q[0], 0.93, q[1], 0.14, 0.01, 0.14, 0x444444]));
    p.push([0.5, 0.88, 0.05, 0.04, 0.25, 0.04, 0x9aa0a6]);
    return { W: 2.4, D: 0.64, H: 2.15, p };
  },
  shelf: () => {
    const p = [[0, 0, 0, 1, 1.9, 0.35, 0x5a3d24]];
    for (let r = 0; r < 4; r++) {
      p.push([0.04, 0.08 + r * 0.46, 0.02, 0.92, 0.03, 0.32, 0x6b4a2a]);
      let x = 0.06;
      while (x < 0.9) {
        const bw = 0.04 + rnd() * 0.06;
        const bh = 0.2 + rnd() * 0.14;
        p.push([x, 0.11 + r * 0.46, 0.05, bw, bh, 0.26, pickOne([0x8a2a2a, 0x2a4a7a, 0x3a6a3a, 0xc8a050, 0x5a3a6a, 0xdcd6c8])]);
        x += bw + 0.01;
      }
    }
    return { W: 1, D: 0.35, H: 1.9, p };
  },
  night: () => ({
    W: 0.5,
    D: 0.45,
    H: 0.95,
    p: [
      [0, 0, 0, 0.5, 0.55, 0.45, 0x5a3d24],
      [0.2, 0.55, 0.15, 0.1, 0.04, 0.1, 0x333333],
      [0.23, 0.59, 0.18, 0.04, 0.18, 0.04, 0x333333],
      [0.12, 0.75, 0.1, 0.26, 0.2, 0.26, 0xf0e2c0],
    ],
  }),
  desk: () => ({
    W: 1.3,
    D: 0.65,
    H: 0.95,
    p: [
      [0, 0.72, 0, 1.3, 0.05, 0.65, 0x6b4a2a],
      [0, 0, 0, 0.06, 0.72, 0.65, 0x5a3d24],
      [1.24, 0, 0, 0.06, 0.72, 0.65, 0x5a3d24],
      [0.35, 0.77, 0.12, 0.5, 0.32, 0.04, 0x111214],
      [0.4, 0.77, 0.3, 0.4, 0.02, 0.15, 0x2a2a2a],
      [0.45, 0, 0.75, 0.4, 0.45, 0.4, 0x2a2a2a],
      [0.45, 0.45, 1.1, 0.4, 0.45, 0.05, 0x2a2a2a],
    ],
    Dc: 0.65,
  }),
  plant: () => ({
    W: 0.45,
    D: 0.45,
    H: 1.2,
    p: [
      [0.05, 0, 0.05, 0.35, 0.38, 0.35, 0x8a4a2a],
      [0, 0.38, 0, 0.45, 0.5, 0.45, 0x3a6a2e],
      [0.08, 0.8, 0.08, 0.3, 0.35, 0.3, 0x4a7a36],
    ],
  }),
  stoveW: () => ({
    W: 0.7,
    D: 0.6,
    H: 1,
    p: [
      [0, 0, 0, 0.7, 0.75, 0.6, 0x2a2a2a],
      [0.25, 0.75, 0.2, 0.2, 1.6, 0.2, 0x2a2a2a],
      [0.15, 0.25, 0.6, 0.4, 0.3, 0.01, 0xc8501a],
    ],
  }),
  gondola: () => {
    const p = [
      [0, 0, 0, 3, 0.12, 0.8, 0x8a8f94],
      [1.45, 0, 0, 0.1, 1.5, 0.8, 0x8a8f94],
    ];
    for (let r = 0; r < 3; r++) {
      p.push([0, 0.15 + r * 0.45, 0, 3, 0.03, 0.8, 0xb8bcc0]);
      for (let x = 0.05; x < 2.9; x += 0.22) {
        for (const zz of [0.05, 0.45]) {
          if (rnd() < 0.75) {
            p.push([
              x,
              0.18 + r * 0.45,
              zz,
              0.18,
              0.15 + rnd() * 0.15,
              0.28,
              pickOne([0xc83a2a, 0xe8c040, 0x2a6ac8, 0x3aa84a, 0xe8e2d4, 0xe87a2a]),
            ]);
          }
        }
      }
    }
    return { W: 3, D: 0.8, H: 1.5, p };
  },
  till: () => ({
    W: 1.8,
    D: 0.7,
    H: 1.2,
    p: [
      [0, 0, 0, 1.8, 0.95, 0.7, 0x6c7278],
      [0, 0.95, 0, 1.8, 0.04, 0.7, 0x3a3a3a],
      [1.1, 0.99, 0.2, 0.4, 0.2, 0.3, 0x1a1a1a],
      [1.15, 1.19, 0.25, 0.3, 0.15, 0.05, 0x2a4a3a],
    ],
  }),
  hay: () => {
    const p = [];
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) p.push([i * 0.05, i * 0.5, i * 0.05, 1.2, 0.5, 0.8, i % 2 ? 0xc8a850 : 0xb89840]);
    return { W: 1.3, D: 0.9, H: n * 0.5, p };
  },
  bench: () => ({
    W: 2,
    D: 0.7,
    H: 1,
    p: [
      [0, 0.85, 0, 2, 0.08, 0.7, 0x6b4a2a],
      [0.05, 0, 0.05, 0.1, 0.85, 0.1, 0x4a3220],
      [1.85, 0, 0.05, 0.1, 0.85, 0.1, 0x4a3220],
      [0.05, 0, 0.55, 0.1, 0.85, 0.1, 0x4a3220],
      [1.85, 0, 0.55, 0.1, 0.85, 0.1, 0x4a3220],
      [0.3, 0.93, 0.2, 0.4, 0.12, 0.25, 0xb83a2a],
      [1.2, 0.93, 0.1, 0.5, 0.05, 0.08, 0x9aa0a6],
    ],
  }),
};
// rotate a part list so its back sits on wall side sd of footprint (fx,fz)
function placeParts(parts, W, D, sd, fx, fz, out) {
  for (const q of parts) {
    const [lx, ly, lz, w, h, d, c] = q;
    let x;
    let z;
    let bw;
    let bd;
    if (sd === 'N') {
      x = fx + lx;
      z = fz + lz;
      bw = w;
      bd = d;
    } else if (sd === 'S') {
      x = fx + W - lx - w;
      z = fz + D - lz - d;
      bw = w;
      bd = d;
    } else if (sd === 'W') {
      x = fx + lz;
      z = fz + W - lx - w;
      bw = d;
      bd = w;
    } else {
      x = fx + D - lz - d;
      z = fz + lx;
      bw = d;
      bd = w;
    }
    out.push([x + bw / 2, ly + h / 2, z + bd / 2, bw, h, bd, c]);
  }
}
// handles and details on the lootable furniture: [x, y, z, width, height, depth, colour]
const FURNITURE_DETAILS = {
  nevera: F => [
    [0.65, 1.05, F.d, 0.04, 0.4, 0.04, 0x9aa0a6],
    [0.65, 0.35, F.d, 0.04, 0.3, 0.04, 0x9aa0a6],
    [0, 0.92, F.d, F.w, 0.02, 0.01, 0x8a8e8a],
  ],
  armario: F => [
    [F.w / 2 - 0.01, 0.05, F.d, 0.02, F.h - 0.1, 0.01, 0x3a2614],
    [F.w / 2 - 0.12, 0.95, F.d, 0.03, 0.2, 0.03, 0xc8b070],
    [F.w / 2 + 0.09, 0.95, F.d, 0.03, 0.2, 0.03, 0xc8b070],
  ],
  cajonera: F => [
    [0.05, 0.3, F.d, F.w - 0.1, 0.01, 0.01, 0x3a2614],
    [0.05, 0.6, F.d, F.w - 0.1, 0.01, 0.01, 0x3a2614],
    [F.w / 2 - 0.1, 0.15, F.d, 0.2, 0.03, 0.02, 0xc8b070],
    [F.w / 2 - 0.1, 0.45, F.d, 0.2, 0.03, 0.02, 0xc8b070],
    [F.w / 2 - 0.1, 0.75, F.d, 0.2, 0.03, 0.02, 0xc8b070],
    [0.2, 0.9, 0.1, 0.2, 0.25, 0.2, 0x6a8a9a],
  ],
  estanteria: F => [
    [0, 0.6, 0, F.w, 0.03, F.d, 0x4a4e52],
    [0, 1.2, 0, F.w, 0.03, F.d, 0x4a4e52],
    [0.1, 0.63, 0.05, 0.3, 0.25, 0.3, 0xb89a60],
    [0.6, 1.23, 0.05, 0.4, 0.2, 0.3, 0x7a5a3a],
  ],
  expositor: F => [
    [0.05, 0.5, 0.02, F.w - 0.1, 0.03, F.d - 0.04, 0x8a2a2a],
    [0.05, 1, 0.02, F.w - 0.1, 0.03, F.d - 0.04, 0x8a2a2a],
    [0.1, 0.53, 0.05, 0.3, 0.2, 0.3, 0xe8c040],
    [0.5, 0.53, 0.05, 0.3, 0.2, 0.3, 0x2a6ac8],
    [0.9, 1.03, 0.05, 0.3, 0.2, 0.3, 0x3aa84a],
  ],
};
function buildFloorAndRoof(L, h, type) {
  const [x0, z0, w, d] = h;
  const fg = new T.PlaneGeometry(w - WALL_THICKNESS * 2, d - WALL_THICKNESS * 2);
  disposables.push(fg);
  {
    const uv = fg.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * (w - WALL_THICKNESS * 2)) / 2.5, (uv.getY(i) * (d - WALL_THICKNESS * 2)) / 2.5);
  }
  const fl = new T.Mesh(fg, floorMatOf(type === 'shop' ? 'tile' : type === 'barn' ? 'dirt' : 'wood'));
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(x0 + w / 2, 0.02, z0 + d / 2);
  fl.userData.inside = 1;
  world.add(fl);
  const rf = new T.Mesh(
    boxGeo(w + 0.3, 0.25, d + 0.3),
    L.open ? worldMats.roof : [worldMats.roof, worldMats.roof, worldMats.roof, ceilMat, worldMats.roof, worldMats.roof],
  );
  rf.position.set(x0 + w / 2, WALL_HEIGHT + 0.12, z0 + d / 2);
  world.add(rf);
  if (L.open) {
    const cg = new T.PlaneGeometry(w - WALL_THICKNESS * 2, d - WALL_THICKNESS * 2);
    disposables.push(cg);
    const ce = new T.Mesh(cg, ceilMat);
    ce.rotation.x = Math.PI / 2;
    ce.position.set(x0 + w / 2, WALL_HEIGHT - 0.012, z0 + d / 2);
    ce.userData.inside = 1;
    world.add(ce);
  }
  if (type !== 'shop') {
    const along = w >= d;
    const span = (along ? d : w) + 0.6;
    const len = (along ? w : d) + 0.6;
    const rh = span * (type === 'barn' ? 0.45 : 0.32);
    const sh = new T.Shape();
    sh.moveTo(-span / 2, 0);
    sh.lineTo(span / 2, 0);
    sh.lineTo(0, rh);
    sh.lineTo(-span / 2, 0);
    const rg = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    rg.translate(0, 0, -len / 2);
    disposables.push(rg);
    const pr = new T.Mesh(rg, [gableMat(type), roofMats[type === 'barn' ? 3 : Math.floor(rnd() * 3)]]);
    pr.position.set(x0 + w / 2, WALL_HEIGHT + 0.25, z0 + d / 2);
    if (along) pr.rotation.y = Math.PI / 2;
    world.add(pr);
  }
}
