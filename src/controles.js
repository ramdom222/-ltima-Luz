// Teclado y ratón.
// ---------- input ----------
const keys = {};
let mouseDown = false;
let locked = false;
let touchMove = null;
let touchLook = null;
let fireHeld = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (state === 'play' && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter', 'tab'].includes(k))
    e.preventDefault();
  if (state === 'inv') {
    if (k === 'i' || k === 'tab' || k === 'escape') {
      e.preventDefault();
      closeInventory();
    }
    return;
  }
  if (state === 'map') {
    if (k === 'm' || k === 'escape') {
      e.preventDefault();
      closeMap();
    }
    return;
  }
  if (state === 'play' && k === 'm' && gameMode === 'surv') {
    openMap();
    return;
  }
  keys[k] = true;
  if (state !== 'play') return;
  if (player.build && (k === 'escape' || k === 'r')) {
    if (k === 'escape') endBuild();
    else player.build.rot = (player.build.rot + 1) % 2;
    return;
  }
  if (k === 'p' || k === 'escape') pause();
  if (k === 'r') {
    if (player.car) refuel();
    else reload();
  }
  if ('1234'.includes(k)) swapTo(+k - 1);
  if (k === 'x' && gameMode === 'surv') toggleSneak();
  if (k === 'i' || k === 'tab') {
    e.preventDefault();
    openInventory();
  }
  if (k === ' ' && !player.car) dash();
  if (k === 't' && tutorialStep) endTutorial();
  if (k === 'g') use();
  if (k === 'c') eat();
  if (k === 'v') drink();
  if (k === 'z') trySleep();
  if (k === 'h') heal();
  if (k === '+' || k === '=') setSensitivity(sensitivity + 0.2, 1);
  if (k === '-') setSensitivity(sensitivity - 0.2, 1);
});
function releaseKeys() {
  for (const k in keys) keys[k] = false;
  mouseDown = false;
  fireHeld = false;
}
// when a panel opens: let go of every key and give the mouse pointer back
function releaseControls() {
  releaseKeys();
  unlock();
}
addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});
addEventListener('blur', () => {
  releaseKeys();
  touchMove = touchLook = null;
  pause();
});
canvas.addEventListener('mousedown', e => {
  audio();
  if (state === 'play') {
    if (!locked && !isMobile()) lock();
    if (player.build) {
      if (e.button === 2) endBuild();
      else if (locked) placeBuild();
      return;
    }
    mouseDown = true;
  }
});
addEventListener('mouseup', () => (mouseDown = false));
document.addEventListener('mousemove', e => {
  if (state !== 'play') return;
  if (locked || e.target === canvas)
    look(Math.max(-150, Math.min(150, e.movementX || 0)), Math.max(-150, Math.min(150, e.movementY || 0)), 0.0024 * sensitivity);
});
canvas.addEventListener(
  'wheel',
  e => {
    if (state !== 'play') return;
    e.preventDefault();
    cycle(e.deltaY > 0 ? 1 : -1);
  },
  { passive: false },
);
canvas.addEventListener('contextmenu', e => e.preventDefault());
function look(dx, dy, s) {
  player.yaw -= dx * s;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * s));
  if (tutorialStep) tutorialHit('look', Math.abs(dx * s) + Math.abs(dy * s));
}
function lock() {
  try {
    const r = canvas.requestPointerLock && canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch {
    /* some browsers refuse: you can still aim with the keyboard */
  }
}
function unlock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
document.addEventListener('pointerlockchange', () => {
  const was = locked;
  locked = document.pointerLockElement === canvas;
  if (was && !locked && state === 'play') pause();
});
function swapTo(i) {
  if (player.owned[i] && player.w !== i) {
    setGun(i);
    tone(400, 600, 0.06, 0.05, 'square');
    tutorialHit('swap');
  }
}
function cycle(d) {
  let i = player.w;
  for (let k = 0; k < 4; k++) {
    i = (i + d + 4) % 4;
    if (player.owned[i]) {
      swapTo(i);
      break;
    }
  }
}
