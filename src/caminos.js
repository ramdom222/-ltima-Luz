// Camino más corto de los zombis hasta el jugador.
// ---------- flow field: every free 1 m cell knows the shortest way to the player ----------
let gridW = 80;
let gridH = 60;
let gridX = -40;
let gridZ = -30;
let gridBlocked;
let gridDist;
let gridQueue;
let gridQueued;
// on the open world the grid is a 200 m window that follows the player
const FLOW_WINDOW = 200;
function initFlow() {
  const w = openWorld ? FLOW_WINDOW : mapW;
  const h = openWorld ? FLOW_WINDOW : mapD;
  if (openWorld) {
    const q = player || layout.start;
    gridX = Math.round(q.x) - w / 2;
    gridZ = Math.round(q.z) - h / 2;
  } else {
    gridX = -mapW / 2;
    gridZ = -mapD / 2;
  }
  if (!gridBlocked || gridW !== w || gridH !== h || gridBlocked.length !== w * h) {
    gridW = w;
    gridH = h;
    gridBlocked = new Uint8Array(w * h);
    gridDist = new Int32Array(w * h);
    gridQueue = new Int32Array(w * h);
    gridQueued = new Uint8Array(w * h);
  } else {
    gridBlocked.fill(0);
  }
  gridDist.fill(1e9);
  obstaclesDirty = true;
  flowStale = false;
  if (openWorld) {
    for (let j = 0; j < gridH; j += 2) {
      for (let i = 0; i < gridW; i += 2) {
        if (tooDeep(gridX + i + 1, gridZ + j + 1)) {
          const c = j * gridW + i;
          gridBlocked[c] = gridBlocked[c + 1] = gridBlocked[c + gridW] = gridBlocked[c + gridW + 1] = 1;
        }
      }
    }
  }
  for (const o of openWorld ? obstaclesNear(gridX + w / 2, gridZ + h / 2, w / 2 + 2) : obstacles) {
    const k = o.t === 'door' || o.t === 'build' ? 2 : 1;
    const i0 = Math.max(0, Math.ceil(o.x - 0.42 - gridX - 0.5));
    const i1 = Math.min(gridW - 1, Math.floor(o.x + o.w + 0.42 - gridX - 0.5));
    const j0 = Math.max(0, Math.ceil(o.z - 0.42 - gridZ - 0.5));
    const j1 = Math.min(gridH - 1, Math.floor(o.z + o.d + 0.42 - gridZ - 0.5));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const c = j * gridW + i;
        if (k === 1 || gridBlocked[c] === 0) gridBlocked[c] = k;
      }
    }
  }
  flowCell = -1;
}
let flowTimer = 0;
let flowCell = -1;
const NEIGHBOURS = [
  [1, 0, 10],
  [-1, 0, 10],
  [0, 1, 10],
  [0, -1, 10],
  [1, 1, 14],
  [1, -1, 14],
  [-1, 1, 14],
  [-1, -1, 14],
];
function cellOf(x, z) {
  const i = Math.floor(x - gridX);
  const j = Math.floor(z - gridZ);
  return i < 0 || j < 0 || i >= gridW || j >= gridH ? -1 : j * gridW + i;
}
function buildFlow() {
  gridDist.fill(1e9);
  const c = cellOf(player.x, player.z);
  if (c < 0) return;
  flowCell = c;
  gridDist[c] = 0;
  let h = 0;
  let t = 0;
  gridQueue[t++] = c;
  gridQueued.fill(0);
  gridQueued[c] = 1;
  const L = gridQueue.length;
  while (h !== t) {
    const k = gridQueue[h];
    h = (h + 1) % L;
    gridQueued[k] = 0;
    const i = k % gridW;
    const j = (k - i) / gridW;
    if (gridDist[k] > 900) continue; // only plan ~90 m around the player
    for (const n of NEIGHBOURS) {
      const ni = i + n[0];
      const nj = j + n[1];
      if (ni < 0 || nj < 0 || ni >= gridW || nj >= gridH) continue;
      const nk = nj * gridW + ni;
      const bk = gridBlocked[nk];
      if (bk === 1) continue;
      if (n[2] === 14 && (bk || gridBlocked[j * gridW + ni] || gridBlocked[nj * gridW + i])) continue;
      const nd = gridDist[k] + n[2] + (bk === 2 ? 60 : 0);
      if (nd < gridDist[nk]) {
        gridDist[nk] = nd;
        if (!gridQueued[nk]) {
          gridQueued[nk] = 1;
          gridQueue[t] = nk;
          t = (t + 1) % L;
        }
      }
    }
  }
}
function flowDir(x, z) {
  const c = cellOf(x, z);
  if (c < 0) return null;
  const i = c % gridW;
  const j = (c - i) / gridW;
  let best = gridDist[c];
  let bi = -1;
  let bj = -1;
  for (const n of NEIGHBOURS) {
    const ni = i + n[0];
    const nj = j + n[1];
    if (ni < 0 || nj < 0 || ni >= gridW || nj >= gridH) continue;
    const nk = nj * gridW + ni;
    if (gridBlocked[nk] === 1 || (n[2] === 14 && (gridBlocked[nk] || gridBlocked[j * gridW + ni] || gridBlocked[nj * gridW + i])))
      continue;
    if (gridDist[nk] < best) {
      best = gridDist[nk];
      bi = ni;
      bj = nj;
    }
  }
  if (bi < 0) return null;
  return Math.atan2(gridX + bi + 0.5 - x, gridZ + bj + 0.5 - z);
}
