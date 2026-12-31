// Pasos del tutorial.
// ---------- tutorial ----------
const TUTORIAL_STEPS = [
  {
    k: 'look',
    t: () =>
      isMobile()
        ? 'Arrastra el dedo por la mitad derecha de la pantalla para mirar alrededor'
        : 'Mira a tu alrededor con el ratón, o sin ratón con las flechas ← → (o Q y E)',
    goal: 4,
  },
  {
    k: 'move',
    t: () =>
      isMobile()
        ? 'Pon el pulgar izquierdo en la parte izquierda y arrástralo: es tu joystick para caminar'
        : 'Camina con W A S D, o con las flechas ↑ ↓',
    goal: 8,
  },
  {
    k: 'shoot',
    t: () =>
      isMobile()
        ? 'Mantén Disparar. Si deslizas el pulgar sin soltarlo, también apuntas. Te ayudo un poco a apuntar'
        : 'Dispara con clic o con la tecla F. La cruz del centro marca dónde das',
    goal: 5,
  },
  {
    k: 'reload',
    t: () => (isMobile() ? 'Pulsa Recargar' : 'Pulsa R para recargar (también recargas solo al vaciar el cargador)'),
    goal: 1,
  },
  {
    k: 'dash',
    t: () =>
      isMobile() ? 'Pulsa Sprint para un acelerón' : 'Pulsa Espacio para un sprint rápido. Te hace intocable un instante',
    goal: 1,
  },
  { k: 'hp', t: () => 'Te han herido. Busca el botiquín: lo marca un haz de luz amarilla', goal: 1 },
  {
    k: 'kill',
    t: () => 'Un zombie se acerca. Sus ojos rojos brillan en la oscuridad. Apunta a la cabeza: hace el doble de daño',
    goal: 1,
  },
  { k: 'gun', t: () => 'Recoge el arma nueva. En partida aparecen en las oleadas 3 y 5', goal: 1 },
  {
    k: 'swap',
    t: () =>
      isMobile() ? 'Pulsa Arma para cambiar entre pistola y escopeta' : 'Cambia de arma con 1 y 2, o con la rueda del ratón',
    goal: 1,
  },
  { k: 'done', t: () => '¡Lista! Ahora empieza la noche de verdad', goal: 1 },
];
const beam = new T.Mesh(
  new T.CylinderGeometry(0.18, 0.18, 14, 10, 1, true),
  new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide }),
);
beam.visible = false;
scene.add(beam);
function startTutorial() {
  tutorialStep = { i: 0, n: 0, t: 0, mx: player.x, mz: player.z, auto: 0 };
  skipBtn.classList.remove('hide');
  $('tut').style.display = 'block';
  enterStep();
}
function tutorialHit(k, v = 1) {
  if (tutorialStep && state === 'play' && TUTORIAL_STEPS[tutorialStep.i].k === k) {
    tutorialStep.n += v;
    if (tutorialStep.n >= TUTORIAL_STEPS[tutorialStep.i].goal) nextStep();
    else refreshTutorial();
  }
}
function nextStep() {
  tone(700, 1400, 0.15, 0.08, 'triangle');
  tutorialStep.i++;
  tutorialStep.n = 0;
  tutorialStep.t = 0;
  enterStep();
}
function enterStep() {
  const k = TUTORIAL_STEPS[tutorialStep.i].k;
  if (k === 'reload' && player.ammo[0] >= WEAPONS[0].mag) player.ammo[0] = WEAPONS[0].mag - 1;
  if (k === 'hp') {
    player.hp = 60;
    shake = 0.4;
    $('vig').style.opacity = 0.8;
    tone(180, 60, 0.25, 0.15);
    const p = spot(7);
    addPickup(p.x, p.z, 'hp', 0, 999);
  }
  if (k === 'kill') {
    const p = spotAhead(13);
    const z = spawnZombie('walker');
    z.x = p.x;
    z.z = p.z;
    z.spd = 1.1;
    z.hp = z.max = 3;
    z.tut = 1;
  }
  if (k === 'gun') {
    const p = spot(6);
    addPickup(p.x, p.z, 'gun', 1, 999);
  }
  if (k === 'done') {
    tutorialStep.auto = 2.5;
    storage.set('ultimaLuzTut', '1');
  }
  refreshTutorial();
}
function refreshTutorial() {
  if (!tutorialStep) return;
  const s = TUTORIAL_STEPS[tutorialStep.i];
  $('tutN').textContent = `Tutorial · ${tutorialStep.i + 1} de ${TUTORIAL_STEPS.length}`;
  $('tutT').textContent = s.t();
  $('dots').innerHTML = TUTORIAL_STEPS.map(
    (_, k) => `<i class="${k < tutorialStep.i ? 'd' : k === tutorialStep.i ? 'c' : ''}"></i>`,
  ).join('');
  $('tutBar').style.visibility = s.goal > 1 ? 'visible' : 'hidden';
  $('tutBar').firstChild.style.width = Math.min(100, (tutorialStep.n / s.goal) * 100) + '%';
}
function endTutorial() {
  tutorialStep = null;
  skipBtn.classList.add('hide');
  $('tut').style.display = 'none';
  beam.visible = false;
  zombies.forEach(removeZombie);
  pickups.forEach(p => scene.remove(p.m));
  zombies = [];
  pickups = [];
  player.hp = 100;
  player.owned = [true, false, false];
  player.ammo = [WEAPONS[0].mag, 0, 0];
  player.res = [Infinity, 0, 0];
  setGun(0);
  storage.set('ultimaLuzTut', '1');
  nextWave();
}
skipBtn.addEventListener('click', () => {
  if (tutorialStep) endTutorial();
  if (!isMobile()) lock();
});
function updateTutorial(dt) {
  tutorialStep.t += dt;
  const s = TUTORIAL_STEPS[tutorialStep.i];
  if (s.k === 'move') {
    const d = Math.hypot(player.x - tutorialStep.mx, player.z - tutorialStep.mz);
    tutorialStep.mx = player.x;
    tutorialStep.mz = player.z;
    if (d > 0) tutorialHit('move', d);
  }
  if (s.k === 'kill' && !zombies.some(z => !z.dead) && tutorialStep.t > 1) tutorialHit('kill');
  if (tutorialStep.auto && tutorialStep.t > tutorialStep.auto) {
    tutorialStep.auto = 0;
    endTutorial();
    return;
  }
  const k = TUTORIAL_STEPS[tutorialStep.i].k;
  let tg = null;
  if (k === 'hp' || k === 'gun') tg = pickups[0];
  if (k === 'kill') tg = zombies.find(z => !z.dead);
  beam.visible = !!tg && k !== 'kill';
  let hint = '';
  if (tg) {
    beam.position.set(tg.x, 7, tg.z);
    const ang = Math.atan2(-(tg.x - player.x), -(tg.z - player.z));
    const rel = ((((ang - player.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const dist = Math.hypot(tg.x - player.x, tg.z - player.z);
    hint = Math.abs(rel) < 0.35 ? `Delante, a ${dist.toFixed(0)} m` : rel > 0 ? '← Gira a la izquierda' : 'Gira a la derecha →';
  }
  $('tutHint').textContent = hint;
}
