// Mapa completo y minimapa.
// ---------- full map ----------
const SITE_NAMES = { pueblo: 'Pueblo', gasolinera: 'Gasolinera', granja: 'Granja' };
function openMapBig() {
  const c = $('bmC');
  const N = 1200;
  const S = N / mapW;
  c.width = c.height = N;
  const g = c.getContext('2d');
  const X = x => (x + mapW / 2) * S;
  const Z = z => (z + mapD / 2) * S;
  g.drawImage(minimapBase, 0, 0, N, N);
  g.textAlign = 'center';
  for (const b of builds) {
    g.fillStyle = '#e0a23a';
    g.fillRect(X(b.x) - 4, Z(b.z) - 4, 8, 8);
  }
  for (const q of cars) {
    if (q.dead) continue;
    const k = player.keys.includes(q.id);
    g.fillStyle = k ? '#5aa8ff' : '#aab6c2';
    const r = k ? 6 : 3;
    g.fillRect(X(q.cx) - r, Z(q.cz) - r, 2 * r, 2 * r);
  }
  g.lineJoin = 'round';
  for (const q of layout.sites) {
    const n = SITE_NAMES[q.kind];
    if (!n) continue;
    const big = q.kind === 'pueblo';
    g.font = `700 ${(big ? 28 : 21) * (isMobile() ? 1.4 : 1)}px Rubik,sans-serif`;
    g.lineWidth = 5;
    g.strokeStyle = '#000b';
    const y = Z(q.z - q.half) - 7;
    g.strokeText(n, X(q.x), y);
    g.fillStyle = big ? '#fff4dc' : q.kind === 'granja' ? '#f0d488' : '#ffb880';
    g.fillText(n, X(q.x), y);
  }
  const px = X(player.car ? player.car.cx : player.x);
  const pz = Z(player.car ? player.car.cz : player.z);
  g.save();
  g.translate(px, pz);
  g.rotate(-player.yaw);
  g.fillStyle = '#fff';
  g.strokeStyle = '#000';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -17);
  g.lineTo(12, 13);
  g.lineTo(0, 6);
  g.lineTo(-12, 13);
  g.closePath();
  g.stroke();
  g.fill();
  g.restore();
  g.strokeStyle = '#fffc';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(px, pz, 28, 0, 7);
  g.stroke();
}
function openMap() {
  if (state !== 'play' || gameMode !== 'surv' || !minimapBase) return;
  if (player.build) endBuild();
  state = 'map';
  releaseControls();
  if (openWorld) {
    openMapBig();
  } else {
    const c = $('bmC');
    const S = Math.min(4, Math.max(2, Math.floor(Math.min((innerWidth * 0.96) / mapW, (innerHeight * 0.84) / mapD) * 2) / 2));
    const W = mapW * S;
    const H = mapD * S;
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.drawImage(minimapBase, 0, 0, W, H);
    const X = x => (x + mapW / 2) * S;
    const Z = z => (z + mapD / 2) * S;
    g.textAlign = 'center';
    g.font = `700 ${Math.round(5 * S)}px Rubik,sans-serif`;
    const lab = (t, x, z, c) => {
      g.fillStyle = '#000a';
      g.fillText(t, X(x) + 1, Z(z) + 1);
      g.fillStyle = c || '#efe6d2';
      g.fillText(t, X(x), Z(z));
    };
    if (layout.town) lab('PUEBLO', (layout.town.x0 + layout.town.x1) / 2, layout.town.z0 + 6);
    if (layout.treeZones && layout.treeZones[0])
      lab('BOSQUE', (layout.treeZones[0][0] + layout.treeZones[0][2]) / 2, 0, '#9ad08a');
    g.font = `600 ${Math.round(3.6 * S)}px Rubik,sans-serif`;
    (layout.stations || []).forEach(t => lab('Gasolinera', (t.x0 + t.x1) / 2, t.z0 - 3, '#ffb070'));
    (layout.silos || []).forEach(q => lab('Granja', q[0] - 10, q[1] - 18, '#e0c070'));
    for (const b of builds) {
      g.fillStyle = '#e0a23a';
      g.fillRect(X(b.x) - 2, Z(b.z) - 2, 4, 4);
    }
    for (const c of cars) {
      if (c.dead) continue;
      g.fillStyle = player.keys && player.keys.includes(c.id) ? '#5aa8ff' : '#7a8a9a';
      g.fillRect(X(c.cx) - S, Z(c.cz) - S, 2 * S, 2 * S);
    }
    for (const w of wells) {
      g.fillStyle = '#3a78b8';
      g.beginPath();
      g.arc(X(w.x), Z(w.z), 1.6 * S, 0, 7);
      g.fill();
    }
    const px = X(player.car ? player.car.cx : player.x);
    const pz = Z(player.car ? player.car.cz : player.z);
    g.save();
    g.translate(px, pz);
    g.rotate(-player.yaw);
    g.fillStyle = '#fff';
    g.strokeStyle = '#000';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -4 * S);
    g.lineTo(3 * S, 3 * S);
    g.lineTo(0, 1.5 * S);
    g.lineTo(-3 * S, 3 * S);
    g.closePath();
    g.stroke();
    g.fill();
    g.restore();
    g.strokeStyle = '#fff8';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(px, pz, 7 * S, 0, 7);
    g.stroke();
  }
  $('bmP').textContent = isMobile() ? 'Toca para cerrar' : 'Pulsa M o Esc para cerrar';
  $('bigMap').classList.remove('hide');
  updateTouchUI();
}
function closeMap() {
  if (state !== 'map') return;
  $('bigMap').classList.add('hide');
  backToPlay();
}
$('bigMap').addEventListener('click', closeMap);
$('mm').addEventListener(
  'touchstart',
  e => {
    if (state !== 'play' || gameMode !== 'surv') return;
    e.preventDefault();
    e.stopPropagation();
    openMap();
  },
  { passive: false },
);
// ---------- minimap ----------
const minimap = $('mm');
const minimapCtx = minimap.getContext('2d');
let minimapBase = null;
let minimapTimer = 0;
const MINIMAP_SCALE = 3;
function openBase() {
  const n = 250;
  const a = document.createElement('canvas');
  a.width = a.height = n;
  const h = a.getContext('2d');
  const img = h.createImageData(n, n);
  const G = openWorld.generator;
  const st = mapW / n;
  for (let j = 0; j < n; j++) {
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const q = G.sample((i + 0.5) * st - mapW / 2, (j + 0.5) * st - mapD / 2);
      const k = (j * n + i) * 4;
      const l = q.height > 0 ? Math.min(1.4, Math.max(0.6, 1.02 + (q.height - prev) * 0.07)) : 1;
      prev = q.height;
      for (let c = 0; c < 3; c++) img.data[k + c] = ((q.color >> (16 - c * 8)) & 255) * l * 0.92;
      img.data[k + 3] = 255;
    }
  }
  h.putImageData(img, 0, 0);
  minimapBase = document.createElement('canvas');
  minimapBase.width = minimapBase.height = 1000;
  const g = minimapBase.getContext('2d');
  const S = 0.5;
  const X = x => (x + mapW / 2) * S;
  const Z = z => (z + mapD / 2) * S;
  g.imageSmoothingQuality = 'high';
  g.drawImage(a, 0, 0, 1000, 1000);
  g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [
    [5, '#1c1a17'],
    [3, '#a39a8a'],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    layout.roads.forEach(r => {
      g.beginPath();
      r.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))));
      g.stroke();
    });
  }
  g.fillStyle = '#4a4c4f';
  layout.streets.forEach(q => g.fillRect(X(q[0]), Z(q[1]), (q[2] - q[0]) * S, (q[3] - q[1]) * S));
  g.fillStyle = '#5a4a2a';
  layout.fields.forEach(f => g.fillRect(X(f[0]), Z(f[1]), f[2] * S, f[3] * S));
  g.fillStyle = '#d8c8a4';
  layout.houses.forEach(q => g.fillRect(X(q[0]), Z(q[1]), q[2] * S, q[3] * S));
}
function buildMinimapBase() {
  if (openWorld) {
    openBase();
    return;
  }
  minimapBase = document.createElement('canvas');
  minimapBase.width = mapW * MINIMAP_SCALE;
  minimapBase.height = mapD * MINIMAP_SCALE;
  const g = minimapBase.getContext('2d');
  const X = x => (x + mapW / 2) * MINIMAP_SCALE;
  const Z = z => (z + mapD / 2) * MINIMAP_SCALE;
  g.fillStyle = '#1f2a19';
  g.fillRect(0, 0, minimapBase.width, minimapBase.height);
  g.fillStyle = '#3d4145';
  layout.rh.forEach(r => g.fillRect(0, Z(r - 4), minimapBase.width, 8 * MINIMAP_SCALE));
  layout.rv.forEach(r => g.fillRect(X(r - 4), 0, 8 * MINIMAP_SCALE, minimapBase.height));
  (layout.fields || []).forEach(f => {
    g.fillStyle = '#5a4a2a';
    g.fillRect(X(f[0]), Z(f[1]), f[2] * MINIMAP_SCALE, f[3] * MINIMAP_SCALE);
  });
  (layout.stations || []).forEach(t => {
    g.fillStyle = '#6a6c70';
    g.fillRect(X(t.x0), Z(t.z0), (t.x1 - t.x0) * MINIMAP_SCALE, (t.z1 - t.z0) * MINIMAP_SCALE);
  });
  if (layout.hollow) {
    g.fillStyle = '#4a4436';
    layout.houses.forEach(h => g.fillRect(X(h[0]), Z(h[1]), h[2] * MINIMAP_SCALE, h[3] * MINIMAP_SCALE));
  }
  for (const o of obstacles) {
    g.fillStyle =
      o.t === 'hwall'
        ? '#b8ae96'
        : o.t === 'house'
          ? '#8a8270'
          : o.t === 'tree'
            ? '#2f5a2a'
            : o.t === 'wall'
              ? '#000'
              : o.t === 'car'
                ? '#5a6a7a'
                : o.t === 'well'
                  ? '#3a78b8'
                  : o.t === 'pump'
                    ? '#e0483a'
                    : o.t === 'silo'
                      ? '#9aa0a6'
                      : null;
    if (!g.fillStyle || o.t === 'crate' || o.t === 'pole' || o.t === 'car') continue;
    if (o.t === 'tree') {
      g.beginPath();
      g.arc(X(o.x + 0.3), Z(o.z + 0.3), 1.4 * MINIMAP_SCALE, 0, 7);
      g.fill();
    } else {
      g.fillRect(X(o.x), Z(o.z), o.w * MINIMAP_SCALE, o.d * MINIMAP_SCALE);
    }
  }
}
function drawMinimap() {
  const S = minimap.width;
  const R = S / 2;
  const range = 34;
  minimapCtx.save();
  minimapCtx.clearRect(0, 0, S, S);
  minimapCtx.beginPath();
  minimapCtx.arc(R, R, R - 1, 0, 7);
  minimapCtx.clip();
  minimapCtx.fillStyle = '#10160d';
  minimapCtx.fillRect(0, 0, S, S);
  minimapCtx.translate(R, R);
  minimapCtx.rotate(player.yaw);
  const sc = R / range;
  if (openWorld) {
    const v = 52;
    const x0 = Math.max(-mapW / 2, player.x - v);
    const x1 = Math.min(mapW / 2, player.x + v);
    const z0 = Math.max(-mapD / 2, player.z - v);
    const z1 = Math.min(mapD / 2, player.z + v);
    const b = (x, z, w, d, c) => {
      minimapCtx.fillStyle = c;
      minimapCtx.fillRect((x - player.x) * sc, (z - player.z) * sc, w * sc, d * sc);
    };
    minimapCtx.globalAlpha = 0.75;
    minimapCtx.drawImage(
      minimapBase,
      (x0 + mapW / 2) / 2,
      (z0 + mapD / 2) / 2,
      (x1 - x0) / 2,
      (z1 - z0) / 2,
      (x0 - player.x) * sc,
      (z0 - player.z) * sc,
      (x1 - x0) * sc,
      (z1 - z0) * sc,
    );
    minimapCtx.globalAlpha = 1;
    const hit = (x, z, w, d) => x < x1 && x + w > x0 && z < z1 && z + d > z0;
    for (const q of layout.streets)
      if (hit(q[0], q[1], q[2] - q[0], q[3] - q[1])) b(q[0], q[1], q[2] - q[0], q[3] - q[1], '#3d4145');
    for (const q of layout.houses) if (hit(q[0], q[1], q[2], q[3])) b(q[0], q[1], q[2], q[3], '#4a4436');
    for (const o of obstaclesNear(player.x, player.z, range * 1.1)) {
      const c =
        o.t === 'hwall'
          ? '#b8ae96'
          : o.t === 'tree'
            ? '#24441f'
            : o.t === 'well'
              ? '#3a78b8'
              : o.t === 'pump'
                ? '#e0483a'
                : o.t === 'silo'
                  ? '#9aa0a6'
                  : null;
      if (c) b(o.x, o.z, Math.max(o.w, 1), Math.max(o.d, 1), c);
    }
  } else {
    minimapCtx.drawImage(minimapBase, (-mapW / 2 - player.x) * sc, (-mapD / 2 - player.z) * sc, mapW * sc, mapD * sc);
  }
  const dot = (x, z, c, r) => {
    minimapCtx.fillStyle = c;
    minimapCtx.beginPath();
    minimapCtx.arc((x - player.x) * sc, (z - player.z) * sc, r, 0, 7);
    minimapCtx.fill();
  };
  if (gameMode === 'surv') {
    for (const c of crates)
      if (!c.items && Math.abs(c.x - player.x) < range && Math.abs(c.z - player.z) < range)
        dot(c.x + 0.55, c.z + 0.55, '#c8964a', 2.2);
  }
  for (const c of cars) {
    if (c === player.car || Math.abs(c.cx - player.x) > range + 3 || Math.abs(c.cz - player.z) > range + 3) continue;
    minimapCtx.save();
    minimapCtx.translate((c.cx - player.x) * sc, (c.cz - player.z) * sc);
    minimapCtx.rotate(-c.a);
    minimapCtx.fillStyle = c.dead
      ? '#333'
      : player.keys && player.keys.includes(c.id)
        ? '#5aa8ff'
        : c.type === 'bus'
          ? '#e0a23a'
          : '#5a6a7a';
    minimapCtx.fillRect((-c.L / 2) * sc, (-c.W / 2) * sc, c.L * sc, c.W * sc);
    minimapCtx.restore();
  }
  for (const c of crops) dot(c.x, c.z, c.g >= 1 ? '#d8642a' : '#6fcf5a', 2.4);
  for (const o of doors) {
    if (Math.abs(o.cx - player.x) > range || Math.abs(o.cz - player.z) > range) continue;
    minimapCtx.fillStyle = o.bar ? '#e0a23a' : o.open ? '#2a2a22' : '#8a5a34';
    minimapCtx.fillRect((o.x - player.x) * sc, (o.z - player.z) * sc, Math.max(2, o.w * sc), Math.max(2, o.d * sc));
  }
  for (const p of pickups) dot(p.x, p.z, '#ffd27a', 3);
  for (const z of zombies) {
    if (z.dead) continue;
    const d = Math.hypot(z.x - player.x, z.z - player.z);
    if (d > range) continue;
    dot(z.x, z.z, z.chase || gameMode !== 'surv' ? '#ff4a3a' : '#b2554a', z.t === 'brute' ? 4 : 3);
  }
  minimapCtx.restore();
  // player arrow + ring
  minimapCtx.fillStyle = '#efe6d2';
  minimapCtx.beginPath();
  minimapCtx.moveTo(R, R - 7);
  minimapCtx.lineTo(R + 5, R + 5);
  minimapCtx.lineTo(R, R + 2);
  minimapCtx.lineTo(R - 5, R + 5);
  minimapCtx.closePath();
  minimapCtx.fill();
  minimapCtx.strokeStyle = '#efe6d233';
  minimapCtx.lineWidth = 2;
  minimapCtx.beginPath();
  minimapCtx.arc(R, R, R - 1, 0, 7);
  minimapCtx.stroke();
  minimapCtx.fillStyle = '#efe6d2bb';
  minimapCtx.font = '700 10px Rubik,sans-serif';
  minimapCtx.textAlign = 'center';
  minimapCtx.fillText('N', R + Math.sin(player.yaw) * (R - 9), R - Math.cos(player.yaw) * (R - 9) + 3.5);
}
