// Portada, pausa, final y ranuras de supervivencia.
// ---------- overlay / states ----------
let firstTime = false;
const menuBtn = $('menuB');
const overlayStats = $('ovK');
function showOverlay(kind, info) {
  overlay.dataset.k = kind;
  const st = $('stats');
  overlayStats.textContent =
    kind === 'menu' ? 'Supervivencia nocturna' : kind === 'pause' ? 'Partida en pausa' : 'Fin de la partida';
  if (kind === 'menu') overlayTitle.innerHTML = 'Última <span>Luz</span>';
  else overlayTitle.textContent = kind === 'pause' ? 'Pausa' : 'Te han alcanzado';
  overlayText.textContent =
    kind === 'menu'
      ? 'Estás sola en el barrio con una linterna y una pistola. Elige Oleadas para una partida rápida o Supervivencia para aguantar días en un mundo abierto de 2 × 2 km, distinto cada vez.' +
        (firstTime ? ' Si es tu primera vez, empieza por el tutorial.' : '')
      : kind === 'pause'
        ? tutorialStep
          ? 'El tutorial te espera donde lo dejaste.'
          : `Oleada ${wave} · ${zombies.filter(z => !z.dead).length + toSpawn} zombies por abatir.`
        : info.nb
          ? '¡Nuevo récord! Esta noche has llegado más lejos que nunca.'
          : 'La noche ha podido contigo. ¿Otra ronda?';
  st.classList.toggle('hide', kind !== 'over');
  if (kind === 'over') {
    st.innerHTML = [
      ['Oleada', wave],
      ['Bajas', kills],
      ['Puntos', score, info.nb],
      ['Récord', best],
    ]
      .map(x => `<div class="${x[2] ? 'nb' : ''}"><b>${Number(x[1])}</b><span>${x[0]}</span></div>`)
      .join('');
  }
  goBtn.textContent = kind === 'menu' ? 'Oleadas' : kind === 'pause' ? 'Seguir' : 'Otra vez';
  tutorialBtn.classList.toggle('hide', kind === 'pause');
  menuBtn.classList.toggle('hide', kind === 'menu');
  const tutFirst = kind === 'menu' && firstTime;
  tutorialBtn.classList.toggle('big', tutFirst);
  tutorialBtn.classList.toggle('alt', !tutFirst);
  goBtn.classList.toggle('alt', tutFirst);
  goBtn.classList.toggle('big', !tutFirst);
  $('bestL').textContent = kind === 'menu' && best > 0 ? `Tu récord en oleadas: ${best} puntos` : '';
  const sv = gameMode === 'surv';
  $('survB').classList.toggle('hide', kind !== 'menu');
  menuBtn.textContent = sv && kind === 'pause' ? 'Guardar y salir' : 'Menú principal';
  if (sv && kind === 'pause')
    overlayText.textContent = `Día ${dayOf()} · ${clockText()} · ranura ${survival.slot + 1}. La partida se ha guardado.`;
  if (sv && kind === 'over') {
    overlayTitle.textContent = 'Has muerto';
    overlayText.textContent =
      (info.cause === 'inf' ? 'La infección ha podido contigo. ' : '') +
      `Sobreviviste ${info.days} ${info.days === 1 ? 'día' : 'días'}. Era una partida a muerte permanente, así que la ranura ${info.slot + 1} se ha borrado.`;
    st.innerHTML = [
      ['Días', info.days],
      ['Bajas', kills],
    ]
      .map(x => `<div><b>${Number(x[1])}</b><span>${x[0]}</span></div>`)
      .join('');
    goBtn.textContent = 'Nueva partida';
    tutorialBtn.classList.add('hide');
  }
  closeSurvivalMenu();
  overlay.classList.remove('hide');
}
function goMenu() {
  unlock();
  if (gameMode === 'surv' && state !== 'over') saveGame(true);
  reset(false);
  state = 'menu';
  msgT = 0;
  toSpawn = 0;
  skipBtn.classList.add('hide');
  $('tut').style.display = 'none';
  beam.visible = false;
  for (let i = 0; i < 4; i++) {
    const z = spawnZombie();
    const p = spot(9 + i * 3);
    z.x = p.x;
    z.z = p.z;
  }
  updateTouchUI();
  showOverlay('menu');
}
menuBtn.addEventListener('click', goMenu);
function pause() {
  if (state !== 'play') return;
  state = 'pause';
  if (player.build) endBuild();
  engineOff();
  if (gameMode === 'surv') saveGame(true);
  unlock();
  mouseDown = false;
  fireHeld = false;
  showOverlay('pause');
  updateTouchUI();
}
function begin(tutorial) {
  audio();
  if (document.activeElement) document.activeElement.blur();
  for (const k in keys) keys[k] = false;
  if (state === 'pause' && !tutorial) {
    state = 'play';
    overlay.classList.add('hide');
    updateTouchUI();
    if (!isMobile()) lock();
    last = performance.now();
    return;
  }
  if (tutorial) firstTime = false;
  reset(tutorial);
  state = 'play';
  overlay.classList.add('hide');
  updateTouchUI();
  if (!isMobile()) lock();
  last = performance.now();
}
goBtn.addEventListener('click', () => {
  if (overlay.dataset.k === 'over' && gameMode === 'surv') {
    openSurvivalMenu();
    return;
  }
  begin(false);
});
// ---------- survival menu: slots, new game, difficulty, traits ----------
const survCard = $('survCard');
const mainCard = overlay.querySelector('.card');
let newGameOpts = null;
function makeButton(t, c, fn) {
  const b = document.createElement('button');
  b.textContent = t;
  if (c) b.className = c;
  b.addEventListener('click', fn);
  return b;
}
function openSurvivalMenu() {
  mainCard.classList.add('hide');
  survCard.classList.remove('hide');
  $('newGame').classList.add('hide');
  $('slotList').classList.remove('hide');
  $('svBack').classList.remove('hide');
  $('svT').textContent = 'Elige una ranura';
  renderSlots();
  overlay.scrollTop = 0;
}
function closeSurvivalMenu() {
  survCard.classList.add('hide');
  mainCard.classList.remove('hide');
}
function renderSlots() {
  const a = readSaves();
  const L = $('slotList');
  L.textContent = '';
  a.forEach((sv, i) => {
    const row = document.createElement('div');
    row.className = 'slot';
    const info = document.createElement('div');
    const b = document.createElement('b');
    const sp = document.createElement('span');
    b.textContent = `Ranura ${i + 1}`;
    if (sv) {
      const d = new Date(+sv.at || 0);
      sp.textContent = `Día ${Math.floor(+sv.clock || 0) + 1} · ${(DIFF[sv.diff] || DIFF.normal).n} · ${sv.kills | 0} bajas · ${d.toLocaleDateString('es-ES')} ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      sp.textContent = 'Vacía';
    }
    info.append(b, sp);
    const bt = document.createElement('div');
    bt.className = 'sb';
    if (sv) {
      const del = makeButton('Borrar', 'alt', () => {
        if (del.dataset.c) {
          deleteSave(i);
          renderSlots();
        } else {
          del.dataset.c = '1';
          del.textContent = '¿Seguro?';
        }
      });
      bt.append(
        makeButton('Continuar', '', () => launchSurvival(i, sv)),
        del,
      );
    } else {
      bt.append(makeButton('Nueva partida', '', () => newGame(i)));
    }
    row.append(info, bt);
    L.append(row);
  });
}
function newGame(i) {
  newGameOpts = { slot: i, seed: 1 + Math.floor(Math.random() * 99999), diff: 'normal', traits: [] };
  $('slotList').classList.add('hide');
  $('svBack').classList.add('hide');
  $('newGame').classList.remove('hide');
  $('svT').textContent = `Nueva partida · ranura ${i + 1}`;
  renderNewGame();
}
function traitPoints() {
  return START_PTS - newGameOpts.traits.reduce((s, id) => s + TRAITS.find(t => t.id === id).c, 0);
}
function renderNewGame() {
  $('seedT').textContent = newGameOpts.seed;
  const ds = $('diffSel');
  ds.textContent = '';
  Object.keys(DIFF).forEach(k => {
    const b = makeButton(DIFF[k].n, '', () => {
      newGameOpts.diff = k;
      renderNewGame();
    });
    b.setAttribute('aria-pressed', String(newGameOpts.diff === k));
    ds.append(b);
  });
  const tl = $('traitList');
  tl.textContent = '';
  TRAITS.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tr ' + (t.c > 0 ? 'pos' : 'neg');
    b.setAttribute('aria-pressed', String(newGameOpts.traits.includes(t.id)));
    const h = document.createElement('b');
    const i = document.createElement('i');
    const d = document.createElement('span');
    h.append(t.n);
    i.textContent = t.c > 0 ? `−${t.c} pts` : `+${-t.c} pts`;
    h.append(i);
    d.textContent = t.d;
    b.append(h, d);
    b.addEventListener('click', () => {
      const k = newGameOpts.traits.indexOf(t.id);
      if (k >= 0) newGameOpts.traits.splice(k, 1);
      else newGameOpts.traits.push(t.id);
      renderNewGame();
    });
    tl.append(b);
  });
  const p = traitPoints();
  $('ptsT').textContent = p;
  $('ptsT').classList.toggle('bad', p < 0);
  $('startS').disabled = p < 0;
  $('startS').textContent = p < 0 ? 'Te faltan puntos' : 'Empezar';
}
$('seedB').addEventListener('click', () => {
  newGameOpts.seed = 1 + Math.floor(Math.random() * 99999);
  renderNewGame();
});
$('backN').addEventListener('click', openSurvivalMenu);
$('backS').addEventListener('click', closeSurvivalMenu);
$('survB').addEventListener('click', openSurvivalMenu);
$('startS').addEventListener('click', () => {
  if (traitPoints() < 0) return;
  launchSurvival(newGameOpts.slot, { seed: newGameOpts.seed, diff: newGameOpts.diff, traits: newGameOpts.traits.slice() });
});
let launching = false;
function launchSurvival(i, data, go) {
  if (!go) {
    if (launching) return;
    launching = true;
    audio();
    if (!isMobile()) lock();
    $('making').classList.remove('hide'); // building the world takes a moment: say so first
    chunkManagerReady.then(() =>
      setTimeout(() => {
        try {
          if (data.p && (data.v | 0) >= 4 && !ChunkManager) {
            closeSurvivalMenu();
            showOverlay('menu');
            $('ovP').textContent =
              'No se ha podido cargar el mundo de esta partida. Comprueba la conexión y recarga la página; tu partida sigue guardada.';
          } else {
            launchSurvival(i, data, true);
          }
        } finally {
          launching = false;
          $('making').classList.add('hide');
        }
      }, 40),
    );
    return;
  }
  audio();
  if (document.activeElement) document.activeElement.blur();
  for (const k in keys) keys[k] = false;
  closeSurvivalMenu();
  firstTime = false;
  startSurvival(i, data);
  state = 'play';
  overlay.classList.add('hide');
  updateTouchUI();
  if (!isMobile()) lock();
  last = performance.now();
}
tutorialBtn.addEventListener('click', () => begin(true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
