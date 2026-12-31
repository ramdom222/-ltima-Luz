// Construye cada casa y sus puertas, surtidores y campos.
// which decoration goes in each room
function decorationPlan(type, rooms) {
  return type === 'shop'
    ? ['gondola', 'gondola', 'till', 'plant']
    : type === 'barn'
      ? ['hay', 'hay', 'hay', 'bench', 'hay', 'hay']
      : type === 'cabin'
        ? ['bed', 'stoveW', 'dining', 'shelf']
        : rooms.length > 1
          ? [
              ['counter', 'dining', 'sofa', 'tv', 'plant', 'shelf'],
              ['bed', 'night', 'shelf', 'desk', 'plant'],
            ]
          : ['bed', 'counter', 'sofa', 'tv', 'night', 'plant'];
}
function buildHouse(L, h, hi, cols) {
  const [x0, z0, w, d] = h;
  const type = h[4] || 'home';
  const wcol =
    type === 'barn'
      ? '#7a2e24'
      : type === 'shop'
        ? '#6c7278'
        : type === 'cabin'
          ? '#5c4a3a'
          : cols[Math.floor(rnd() * cols.length)];
  let mat;
  if (L.open) {
    mat = openWall(wcol);
  } else {
    const tex = wallTex(wcol);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    mat = new T.MeshPhongMaterial({ map: tex });
    disposables.push(tex, mat);
  }
  const ob0 = L.open ? obstacles.length : 0;
  const own = fn => {
    for (let i = ob0; i < obstacles.length; i++) if (fn(obstacles[i])) return true;
    return false;
  };
  const imat = interiorMat(
    type === 'barn'
      ? 'barn'
      : type === 'cabin'
        ? 'wood'
        : type === 'shop'
          ? 'shop'
          : String(Math.floor(rnd() * INTERIOR_COLORS.length)),
  );
  const wm = (ax, c) => {
    const ext =
      ax === 'x'
        ? Math.abs(c - z0) < 0.5 || Math.abs(c - (z0 + d)) < 0.5
        : Math.abs(c - x0) < 0.5 || Math.abs(c - (x0 + w)) < 0.5;
    if (!ext) return imat;
    const a = [mat, mat, mat, mat, mat, mat];
    a[ax === 'x' ? (c < z0 + d / 2 ? 4 : 5) : c < x0 + w / 2 ? 0 : 1] = imat;
    return a;
  };
  const gaps = [];
  const deco = [];
  const wparts = [];
  const seg = (ax, a, b, c) => {
    if (b - a < 0.05) return;
    const len = b - a;
    let m;
    let o;
    if (ax === 'x') {
      m = new T.Mesh(wallGeo(len, WALL_HEIGHT, WALL_THICKNESS), wm('x', c));
      m.position.set((a + b) / 2, WALL_HEIGHT / 2, c);
      o = { x: a, z: c - WALL_THICKNESS / 2, w: len, d: WALL_THICKNESS, h: WALL_HEIGHT, t: 'hwall' };
    } else {
      m = new T.Mesh(wallGeo(WALL_THICKNESS, WALL_HEIGHT, len), wm('z', c));
      m.position.set(c, WALL_HEIGHT / 2, (a + b) / 2);
      o = { x: c - WALL_THICKNESS / 2, z: a, w: WALL_THICKNESS, d: len, h: WALL_HEIGHT, t: 'hwall' };
    }
    wparts.push(m);
    obstacles.push(o);
  };
  // which side faces a road: the front door goes there
  const { rh, rv } = h[5] || L;
  const dN = Math.min(...rh.map(r => Math.abs(z0 - r)));
  const dS = Math.min(...rh.map(r => Math.abs(z0 + d - r)));
  const dW = Math.min(...rv.map(r => Math.abs(x0 - r)));
  const dE = Math.min(...rv.map(r => Math.abs(x0 + w - r)));
  const sides = [
    ['N', dN],
    ['S', dS],
    ['W', dW],
    ['E', dE],
  ].sort((a, b) => a[1] - b[1]);
  const opp = { N: 'S', S: 'N', W: 'E', E: 'W' };
  const dsides = [sides[0][0]];
  if (type === 'barn' || (type !== 'shop' && type !== 'cabin' && rnd() < 0.5)) dsides.push(opp[sides[0][0]]);
  const DW = 2;
  const side = sd => {
    const hor = sd === 'N' || sd === 'S';
    const a = hor ? x0 : z0;
    const len = hor ? w : d;
    const c =
      sd === 'N'
        ? z0 + WALL_THICKNESS / 2
        : sd === 'S'
          ? z0 + d - WALL_THICKNESS / 2
          : sd === 'W'
            ? x0 + WALL_THICKNESS / 2
            : x0 + w - WALL_THICKNESS / 2;
    if (!dsides.includes(sd)) {
      seg(hor ? 'x' : 'z', a, a + len, c);
      return;
    }
    const dc = a + len * (0.3 + rnd() * 0.4);
    const g0 = dc - DW / 2;
    const g1 = dc + DW / 2;
    seg(hor ? 'x' : 'z', a, g0, c);
    seg(hor ? 'x' : 'z', g1, a + len, c);
    const li = new T.Mesh(
      wallGeo(hor ? DW : WALL_THICKNESS, WALL_HEIGHT - 2.3, hor ? WALL_THICKNESS : DW),
      wm(hor ? 'x' : 'z', c),
    );
    li.position.set(hor ? dc : c, 2.3 + (WALL_HEIGHT - 2.3) / 2, hor ? c : dc);
    wparts.push(li);
    // the door leaf hangs on a hinge at g0
    const piv = new T.Group();
    const leaf = new T.Mesh(boxGeo(DW - 0.05, 2.25, 0.08), doorMat);
    leaf.position.set(DW / 2, 1.13, 0);
    piv.add(leaf);
    const bars = [0, 1].map(i => {
      const b = new T.Mesh(boxGeo(DW + 0.3, 0.18, 0.07), worldMats.plank);
      b.position.set(DW / 2, 0.9 + i * 0.7, sd === 'N' || sd === 'E' ? -0.1 : 0.1);
      b.rotation.z = i ? 0.12 : -0.12;
      b.visible = false;
      piv.add(b);
      return b;
    });
    const base = sd === 'N' ? 0 : sd === 'S' ? 0 : -Math.PI / 2;
    const openR = sd === 'N' ? -Math.PI / 2 : sd === 'S' ? Math.PI / 2 : sd === 'W' ? 0 : Math.PI;
    if (hor) piv.position.set(g0, 0, c);
    else piv.position.set(c, 0, g0);
    piv.rotation.y = base;
    world.add(piv);
    const o = {
      x: hor ? g0 : c - WALL_THICKNESS / 2,
      z: hor ? c - WALL_THICKNESS / 2 : g0,
      w: hor ? DW : WALL_THICKNESS,
      d: hor ? WALL_THICKNESS : DW,
      h: 2.3,
      t: 'door',
      id: doors.length,
      open: false,
      hp: 80,
      bar: 0,
      piv,
      base,
      openR,
      bars,
      cx: hor ? dc : c,
      cz: hor ? c : dc,
      house: hi,
    };
    obstacles.push(o);
    doors.push(o);
  };
  ['N', 'S', 'W', 'E'].forEach(side);
  // inner wall with a gap
  const I0x = x0 + WALL_THICKNESS;
  const I1x = x0 + w - WALL_THICKNESS;
  const I0z = z0 + WALL_THICKNESS;
  const I1z = z0 + d - WALL_THICKNESS;
  let rooms = [[I0x, I0z, I1x, I1z]];
  const divided = type === 'home' || type === 'farm';
  if (divided && w >= 10) {
    const xc = x0 + w * (0.4 + rnd() * 0.2);
    const gc = z0 + d * (0.35 + rnd() * 0.3);
    seg('z', z0 + WALL_THICKNESS, gc - 1, xc);
    seg('z', gc + 1, z0 + d - WALL_THICKNESS, xc);
    gaps.push([xc, gc]);
    rooms = [
      [I0x, I0z, xc - WALL_THICKNESS / 2, I1z],
      [xc + WALL_THICKNESS / 2, I0z, I1x, I1z],
    ];
  } else if (divided && d >= 9) {
    const zc = z0 + d * (0.4 + rnd() * 0.2);
    const gc = x0 + w * (0.35 + rnd() * 0.3);
    seg('x', x0 + WALL_THICKNESS, gc - 1, zc);
    seg('x', gc + 1, x0 + w - WALL_THICKNESS, zc);
    gaps.push([gc, zc]);
    rooms = [
      [I0x, I0z, I1x, zc - WALL_THICKNESS / 2],
      [I0x, zc + WALL_THICKNESS / 2, I1x, I1z],
    ];
  }
  buildFloorAndRoof(L, h, type);
  // furniture along the inner walls
  const kinds = ['nevera', 'armario', 'cajonera', 'estanteria'];
  const n =
    {
      home: 2 + Math.floor(rnd() * 3),
      cabin: 1 + Math.floor(rnd() * 3),
      farm: 3 + Math.floor(rnd() * 2),
      barn: 3 + Math.floor(rnd() * 3),
      shop: 5 + Math.floor(rnd() * 2),
    }[type] || 3;
  const pick = i =>
    type === 'barn'
      ? 'estanteria'
      : type === 'shop'
        ? i < 2
          ? 'nevera'
          : 'expositor'
        : type === 'cabin'
          ? kinds[Math.floor(rnd() * 4)]
          : type === 'farm'
            ? kinds[i % 4]
            : i === 0
              ? 'nevera'
              : kinds[1 + Math.floor(rnd() * 3)];
  for (let k = 0, placed = 0; k < 40 && placed < n; k++) {
    const kind = pick(placed);
    const F = FURNITURE[kind];
    const sd = ['N', 'S', 'W', 'E'][Math.floor(rnd() * 4)];
    const hor = sd === 'N' || sd === 'S';
    const fw = hor ? F.w : F.d;
    const fd = hor ? F.d : F.w;
    let fx;
    let fz;
    if (hor) {
      fx = x0 + WALL_THICKNESS + 0.1 + rnd() * (w - WALL_THICKNESS * 2 - 0.2 - fw);
      fz = sd === 'N' ? z0 + WALL_THICKNESS + 0.02 : z0 + d - WALL_THICKNESS - 0.02 - fd;
    } else {
      fz = z0 + WALL_THICKNESS + 0.1 + rnd() * (d - WALL_THICKNESS * 2 - 0.2 - fd);
      fx = sd === 'W' ? x0 + WALL_THICKNESS + 0.02 : x0 + w - WALL_THICKNESS - 0.02 - fw;
    }
    if (
      doors.some(o => o.house === hi && Math.hypot(o.cx - (fx + fw / 2), o.cz - (fz + fd / 2)) < 2.2) ||
      gaps.some(q => Math.hypot(q[0] - (fx + fw / 2), q[1] - (fz + fd / 2)) < 1.9)
    )
      continue;
    if (
      own(o => o.t !== 'hwall' && fx < o.x + o.w + 0.15 && fx + fw + 0.15 > o.x && fz < o.z + o.d + 0.15 && fz + fd + 0.15 > o.z)
    )
      continue;
    if (
      own(o => o.t === 'hwall' && fx < o.x + o.w - 0.01 && fx + fw > o.x + 0.01 && fz < o.z + o.d - 0.01 && fz + fd > o.z + 0.01)
    )
      continue;
    const m = new T.Mesh(boxGeo(fw, F.h, fd), furnitureMats[kind]);
    m.position.set(fx + fw / 2, F.h / 2, fz + fd / 2);
    m.userData.inside = 1;
    world.add(m);
    const o = {
      x: fx,
      z: fz,
      w: fw,
      d: fd,
      h: F.h,
      t: 'crate',
      kind,
      htype: type,
      id: crates.length,
      looted: false,
      m,
      done: furnitureMats[kind + 'X'],
    };
    obstacles.push(o);
    crates.push(o);
    placed++;
    placeParts(FURNITURE_DETAILS[kind](F), F.w, F.d, sd, fx, fz, deco);
  }
  const plan = decorationPlan(type, rooms);
  const plans = Array.isArray(plan[0]) ? plan : [plan];
  plans.forEach((list, ri) => {
    const rm = rooms[Math.min(ri, rooms.length - 1)];
    for (const key of list) {
      const D0 = DECORATION[key]();
      const W = D0.W;
      const D = D0.D + (D0.Dc || 0);
      const mid = key === 'gondola';
      for (let k = 0; k < 14; k++) {
        let sd;
        let fx;
        let fz;
        let fw;
        let fd;
        if (mid) {
          sd = rm[2] - rm[0] >= rm[3] - rm[1] ? 'N' : 'W';
          const hor = sd === 'N';
          fw = hor ? W : D;
          fd = hor ? D : W;
          if (rm[2] - rm[0] < fw + 2.4 || rm[3] - rm[1] < fd + 2.4) break;
          fx = rm[0] + 1.2 + rnd() * (rm[2] - rm[0] - fw - 2.4);
          fz = rm[1] + 1.2 + rnd() * (rm[3] - rm[1] - fd - 2.4);
        } else {
          sd = pickOne(['N', 'S', 'W', 'E']);
          const hor = sd === 'N' || sd === 'S';
          fw = hor ? W : D;
          fd = hor ? D : W;
          if (rm[2] - rm[0] < fw + 0.1 || rm[3] - rm[1] < fd + 0.1) continue;
          if (hor) {
            fx = rm[0] + 0.05 + rnd() * (rm[2] - rm[0] - fw - 0.1);
            fz = sd === 'N' ? rm[1] + 0.02 : rm[3] - 0.02 - fd;
          } else {
            fz = rm[1] + 0.05 + rnd() * (rm[3] - rm[1] - fd - 0.1);
            fx = sd === 'W' ? rm[0] + 0.02 : rm[2] - 0.02 - fw;
          }
        }
        const cx = fx + fw / 2;
        const cz = fz + fd / 2;
        if (doors.some(o => o.house === hi && Math.max(Math.abs(o.cx - cx) - fw / 2, Math.abs(o.cz - cz) - fd / 2) < 1.4))
          continue;
        if (gaps.some(q => Math.max(Math.abs(q[0] - cx) - fw / 2, Math.abs(q[1] - cz) - fd / 2) < 1.3)) continue;
        if (
          own(o => o.t !== 'hwall' && fx < o.x + o.w + 0.6 && fx + fw + 0.6 > o.x && fz < o.z + o.d + 0.6 && fz + fd + 0.6 > o.z)
        )
          continue;
        if (
          own(
            o =>
              o.t === 'hwall' && fx < o.x + o.w - 0.01 && fx + fw > o.x + 0.01 && fz < o.z + o.d - 0.01 && fz + fd > o.z + 0.01,
          )
        )
          continue;
        placeParts(D0.p, W, D, mid ? (rnd() < 0.5 ? sd : sd === 'N' ? 'S' : 'E') : sd, fx, fz, deco);
        obstacles.push({ x: fx, z: fz, w: fw, d: fd, h: D0.H, t: 'furn' });
        break;
      }
    }
  });
  rooms.forEach(rm => {
    const rw = rm[2] - rm[0];
    const rd = rm[3] - rm[1];
    const cx = (rm[0] + rm[2]) / 2;
    const cz = (rm[1] + rm[3]) / 2;
    if (type !== 'barn' && type !== 'shop' && rw > 3 && rd > 3) {
      deco.push([
        cx,
        0.03,
        cz,
        Math.min(2.6, rw - 1.6),
        0.02,
        Math.min(1.8, rd - 1.6),
        pickOne([0x7a3a2a, 0x3a4a6a, 0x6a5a3a, 0x5a2a3a]),
      ]);
    }
    deco.push([cx, WALL_HEIGHT - 0.06, cz, 0.5, 0.06, 0.5, 0xf4ecd0], [cx, WALL_HEIGHT - 0.02, cz, 0.08, 0.04, 0.08, 0x333333]);
  });
  mergeWalls(wparts, x0 + w / 2, z0 + d / 2);
  if (deco.length) {
    const cxh = x0 + w / 2;
    const czh = z0 + d / 2;
    deco.forEach(b => {
      b[0] -= cxh;
      b[2] -= czh;
    });
    const dm = new T.Mesh(mergeBoxes(deco), decoMat);
    dm.position.set(cxh, 0, czh);
    dm.userData.inside = 1;
    world.add(dm);
  }
}
function nearPump() {
  for (const q of pumps) if (distTo(q.x, q.z) < 1.8) return q;
  return null;
}
function usePump(q) {
  if (noPower()) {
    say('Sin luz, el surtidor no funciona', 1.6);
    return;
  }
  if (q.stock <= 0) {
    say('Este surtidor está seco', 1.4);
    return;
  }
  const car = cars.find(c => !c.dead && c.type !== 'bus' && Math.hypot(c.cx - player.x, c.cz - player.z) < 7 && c.fuel < 95);
  if (car) {
    car.fuel = 100;
    q.stock--;
    tone(200, 260, 0.5, 0.05, 'sine');
    say('Llenas el depósito del coche', 1.6);
    return;
  }
  q.stock--;
  player.bag.gas++;
  tone(200, 260, 0.4, 0.05, 'sine');
  say('Llenas un bidón de gasolina', 1.4);
}
function nearField() {
  for (const f of fields) if (player.x > f.x && player.x < f.x + f.w && player.z > f.z && player.z < f.z + f.d) return f;
  return null;
}
function useField(f) {
  if (f.stock <= 0) {
    say('Ya no queda nada que recoger aquí', 1.4);
    return;
  }
  f.stock--;
  const n = 1 + (Math.random() < 0.5 ? 1 : 0);
  player.bag.veg += n;
  tone(500, 800, 0.2, 0.05, 'triangle');
  say(`Recoges ${n} ${n === 1 ? 'verdura' : 'verduras'} del campo`, 1.4);
  gainXp('cook', 1);
}
function nearDoor() {
  return nearest(doors, 1.9, o => distTo(o.cx, o.cz));
}
function setDoor(o, open) {
  o.open = open;
  o.piv.rotation.y = open ? o.openR : o.base;
  const i = obstacles.indexOf(o);
  if (open && i >= 0) obstacles.splice(i, 1);
  else if (!open && i < 0) obstacles.push(o);
  updateCarObstacle(o);
}
function useDoor(o) {
  if (o.broken) {
    say('La puerta está rota', 1);
    return;
  }
  if (o.bar > 0) {
    o.bar--;
    o.hp -= 60;
    o.bars.forEach((b, i) => (b.visible = i < o.bar));
    player.bag.plank = (player.bag.plank || 0) + 1;
    noise(0.3, 700, 0.15);
    makeNoise(7);
    say('Quitas un tablón de la puerta', 1.2);
    return;
  }
  if (!o.open && Math.hypot(player.x - o.cx, player.z - o.cz) < 0.9) {
    say('Apártate un poco de la puerta', 1);
    return;
  }
  if (o.open && zombies.some(z => !z.dead && Math.abs(z.x - o.cx) < 1.3 && Math.abs(z.z - o.cz) < 1.3)) {
    say('Hay algo en la puerta', 1);
    return;
  }
  setDoor(o, !o.open);
  tone(o.open ? 220 : 160, o.open ? 180 : 120, 0.18, 0.06, 'square');
  makeNoise(3);
}
function breakDoor(o, quiet) {
  o.broken = true;
  o.bar = 0;
  o.hp = 0;
  o.bars.forEach(b => (b.visible = false));
  o.piv.visible = false;
  o.open = true;
  const i = obstacles.indexOf(o);
  if (i >= 0) obstacles.splice(i, 1);
  updateCarObstacle(o);
  if (!quiet && Math.hypot(o.cx - player.x, o.cz - player.z) < 30) {
    noise(0.5, 300, 0.3);
    say('¡Han reventado una puerta!', 1.6);
  }
}
function insideHouse(x, z) {
  return layout && layout.hollow ? layout.houses.findIndex(h => x > h[0] && x < h[0] + h[2] && z > h[1] && z < h[1] + h[3]) : -1;
}
