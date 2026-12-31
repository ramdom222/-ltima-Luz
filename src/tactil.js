// Modo ordenador o móvil y controles táctiles.
// ---------- control mode (ordenador / móvil) & touch ----------
let mode = 'pc';
let modeSaved = false;
{
  const m = storage.get('ultimaLuzModo');
  if (m === 'pc' || m === 'movil') {
    mode = m;
    modeSaved = true;
  } else if (matchMedia('(pointer:coarse)').matches) {
    mode = 'movil';
  }
}
const isMobile = () => mode === 'movil';
const fullscreenBtn = $('fsB');
function setMode(m, save) {
  mode = m;
  if (save) {
    modeSaved = true;
    storage.set('ultimaLuzModo', m);
  }
  document.querySelectorAll('#modeSel button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
  document.body.classList.toggle('mob', m === 'movil');
  skipBtn.textContent = m === 'movil' ? 'Saltar tutorial' : 'Saltar tutorial (tecla T)';
  fullscreenBtn.classList.toggle('hide', m !== 'movil' || !(wrap.requestFullscreen || wrap.webkitRequestFullscreen));
  $('fsRow').classList.toggle('hide', fullscreenBtn.classList.contains('hide'));
  $('tip').classList.toggle('hide', !(m === 'movil' && window.innerHeight > window.innerWidth));
  if (m === 'movil') unlock();
  updateTouchUI();
  refreshTutorial();
  resize();
}
function updateTouchUI() {
  const on = isMobile() && state === 'play';
  $('touch').classList.toggle('hide', !on);
  $('pB').classList.toggle('hide', !on);
  $('joyHint').classList.toggle('hide', !on || !!touchMove);
  if (!on) {
    touchMove = touchLook = null;
    fireHeld = false;
    joy.style.display = 'none';
  }
}
document.querySelectorAll('#modeSel button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m, true)));
fullscreenBtn.addEventListener('click', () => {
  try {
    const fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (fe) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const r = (wrap.requestFullscreen || wrap.webkitRequestFullscreen).call(wrap);
      if (r && r.catch) r.catch(() => {});
      try {
        screen.orientation.lock('landscape').catch(() => {});
      } catch {
        /* iPhone cannot lock the orientation */
      }
    }
  } catch {
    /* without full screen the game still fills the page */
  }
});
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev =>
  document.addEventListener(ev, () => {
    const fe = document.fullscreenElement || document.webkitFullscreenElement;
    fullscreenBtn.textContent = fe ? 'Salir de pantalla completa' : 'Pantalla completa';
    resize();
  }),
);
addEventListener('resize', () => {
  $('tip').classList.toggle('hide', !(isMobile() && window.innerHeight > window.innerWidth));
});
$('pB').addEventListener('click', () => pause());
$('pB').addEventListener(
  'touchstart',
  e => {
    e.preventDefault();
    e.stopPropagation();
    pause();
  },
  { passive: false },
);

function touchPos(t) {
  const b = canvas.getBoundingClientRect();
  return { x: t.clientX - b.left, y: t.clientY - b.top };
}
const joy = $('joy');
const knob = $('knob');
const JOY_RADIUS = 50;
canvas.addEventListener(
  'touchstart',
  e => {
    e.preventDefault();
    audio();
    if (!modeSaved && !isMobile()) setMode('movil', false);
    if (state !== 'play') return;
    for (const t of e.changedTouches) {
      const p = touchPos(t);
      if (p.x < viewW * 0.45 && !touchMove) {
        touchMove = { id: t.identifier, ox: p.x, oy: p.y, x: p.x, y: p.y };
        joy.style.display = 'block';
        joy.style.left = p.x + 'px';
        joy.style.top = p.y + 'px';
        knob.style.transform = '';
        $('joyHint').classList.add('hide');
      } else if (!touchLook) {
        touchLook = { id: t.identifier, x: p.x, y: p.y };
      }
    }
  },
  { passive: false },
);
wrap.addEventListener(
  'touchmove',
  e => {
    if (state !== 'play') return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = touchPos(t);
      if (touchMove && t.identifier === touchMove.id) {
        touchMove.x = p.x;
        touchMove.y = p.y;
        const dx = p.x - touchMove.ox;
        const dy = p.y - touchMove.oy;
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, JOY_RADIUS / d);
        knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      }
      if (touchLook && t.identifier === touchLook.id) {
        look(p.x - touchLook.x, p.y - touchLook.y, 0.006 * sensitivity);
        touchLook.x = p.x;
        touchLook.y = p.y;
      }
    }
  },
  { passive: false },
);
const onTouchEnd = e => {
  for (const t of e.changedTouches) {
    if (touchMove && t.identifier === touchMove.id) {
      touchMove = null;
      joy.style.display = 'none';
      if (isMobile() && state === 'play') $('joyHint').classList.remove('hide');
    }
    if (touchLook && t.identifier === touchLook.id) touchLook = null;
  }
};
wrap.addEventListener('touchend', onTouchEnd);
wrap.addEventListener('touchcancel', onTouchEnd);
const touchButton = (id, down, up) => {
  const b = $(id);
  b.addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      e.stopPropagation();
      audio();
      down(e);
    },
    { passive: false },
  );
  if (up) {
    b.addEventListener('touchend', e => {
      e.preventDefault();
      up();
    });
    b.addEventListener('touchcancel', up);
  }
  b.addEventListener('click', () => down(null));
};
// the fire button also lets you look around by sliding the same thumb
touchButton(
  'tFire',
  e => {
    fireHeld = true;
    if (e) {
      const t = e.changedTouches[0];
      const p = touchPos(t);
      touchLook = { id: t.identifier, x: p.x, y: p.y };
    }
  },
  () => (fireHeld = false),
);
touchButton('tRel', () => state === 'play' && (player.car ? refuel() : reload()));
touchButton('tUse', () => state === 'play' && use());
touchButton('tEat', () => {
  if (state !== 'play') return;
  if (gameMode === 'surv' && player.water < player.food && player.bag.water > 0) drink();
  else eat();
});
touchButton('tHeal', () => state === 'play' && heal());
touchButton('tAct', () => state === 'play' && use());
touchButton('tBag', () => {
  if (state === 'play') openInventory();
});
$('br').addEventListener(
  'touchstart',
  e => {
    if (!isMobile() || state !== 'play') return;
    e.preventDefault();
    e.stopPropagation();
    if (player.car) return;
    cycle(1);
  },
  { passive: false },
);
touchButton('bPlace', () => state === 'play' && placeBuild());
touchButton('bRot', () => {
  if (player.build) player.build.rot = (player.build.rot + 1) % 2;
});
touchButton('bCancel', () => endBuild());
touchButton('tSnk', () => state === 'play' && toggleSneak());
touchButton('tInv', () => state === 'play' && openInventory());
touchButton('tSw', () => state === 'play' && cycle(1));
touchButton('tDash', () => state === 'play' && !player.car && dash());
