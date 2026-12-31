// Dibuja cada fotograma y los datos en pantalla.
// ---------- render ----------
let hudCache = '';
// camera, headlights and the weapon in hand
function updateView(dt) {
  const bob = Math.sin(player.bob) * 0.05;
  if (player.car) {
    const c = player.car;
    const ca = Math.cos(c.a);
    const sa = Math.sin(c.a);
    const se = c.seat;
    cam.position.set(
      c.cx + ca * se[0] - sa * se[1] + (Math.random() - 0.5) * shake * 0.1,
      c.y + Math.sin(c.pz || 0) * se[0] + se[2] + (Math.random() - 0.5) * shake * 0.1,
      c.cz - sa * se[0] - ca * se[1],
    );
    headlight.intensity = 2.6;
    const up = Math.sin(c.pz || 0);
    headlight.position.set(c.cx + ca * (c.L / 2 + 0.1), c.y + 0.9 + (up * c.L) / 2, c.cz - sa * (c.L / 2 + 0.1));
    headlight.target.position.set(c.cx + ca * 14, c.y + up * 14, c.cz - sa * 14);
  } else {
    headlight.intensity = 0;
    player.y = groundY(player.x, player.z);
    player.gy =
      player.gy === undefined || Math.abs(player.gy - player.y) > 3
        ? player.y
        : player.gy + (player.y - player.gy) * Math.min(1, dt * 16);
    cam.position.set(
      player.x + (Math.random() - 0.5) * shake * 0.1,
      player.gy + (player.sneak ? 1.12 : 1.6) + bob + (Math.random() - 0.5) * shake * 0.1,
      player.z,
    );
  }
  gun.visible = !player.car;
  cam.rotation.set(player.pitch + player.kick, player.yaw, 0);
  gun.position.set(
    0.22 + Math.cos(player.bob * 0.5) * 0.012,
    -0.2 + Math.abs(Math.sin(player.bob * 0.5)) * 0.012 - (player.rl > 0 ? 0.15 : 0),
    -0.42 + player.kick * 0.8,
  );
  gun.rotation.x = player.kick * 2 + (player.rl > 0 ? -0.6 : 0);
  if (player.w === 3) {
    const sw = Math.sin((Math.max(0, player.swing) / 0.3) * Math.PI);
    gun.rotation.x = -sw * 1.3;
    gun.rotation.z = sw * 0.6;
    gun.rotation.y = -sw * 0.4;
  } else {
    gun.rotation.z = 0;
    gun.rotation.y = 0;
  }
  const f = (player.flash || 0) > 0;
  muzzle.intensity = f ? 3 : 0;
  flashMesh.visible = f;
  flashMesh.scale.setScalar(0.8 + Math.random() * 0.8);
}
// what the Use key would do right here
function promptText(cr, nc, ncS) {
  const mb = isMobile();
  const useKey = mb ? 'Usar: ' : 'G · ';
  let pt = '';
  if (player.car) {
    const vn = player.car.type === 'bus' ? 'del autobús' : 'del coche';
    pt = mb ? 'Bajar: salir ' + vn : 'G: bajar ' + vn + ' · R: echar gasolina';
  } else if (cr) {
    pt =
      (mb ? 'Usar: registrar ' : 'G · Registrar ') +
      (cr.kind ? FURNITURE[cr.kind].n : 'caja') +
      (cr.items ? ` (${cr.items.length} ${cr.items.length === 1 ? 'cosa' : 'cosas'})` : '');
  } else if (nearCorpse()) {
    pt = useKey + 'Registrar el cuerpo';
  } else if (nearPump()) {
    pt =
      useKey +
      (cars.some(c => !c.dead && Math.hypot(c.cx - player.x, c.cz - player.z) < 7)
        ? 'Llenar el coche'
        : 'Llenar un bidón de gasolina');
  } else if (nearField() && !nc) {
    pt = useKey + 'Recoger verduras del campo';
  } else if (nearBuild()) {
    const o = nearBuild();
    pt =
      useKey +
      {
        box: 'Abrir la caja',
        bed: 'Dormir',
        fire: o.burn > 0 ? 'Hoguera encendida' : 'Reavivar la hoguera',
        barr: 'Desmontar la barricada',
      }[o.k];
  } else if (nearDoor()) {
    const o = nearDoor();
    pt = useKey + (o.broken ? 'Puerta rota' : o.bar ? 'Quitar un tablón' : o.open ? 'Cerrar la puerta' : 'Abrir la puerta');
  } else if (nearCrop()) {
    const c = nearCrop();
    pt = useKey + (c.g >= 1 ? 'Cosechar' : c.wat > 0 ? `Creciendo ${Math.floor(c.g * 100)} %` : 'Regar el huerto');
  } else if (nearWell()) {
    pt = noWater()
      ? mb
        ? 'Usar: llenar botellas (agua sin tratar)'
        : 'G · Llenar botellas (agua sin tratar)'
      : mb
        ? 'Pulsa Usar para beber y llenar botellas'
        : 'G · Beber y llenar botellas';
  } else if (ncS === 'k') {
    pt =
      nc.type === 'bus'
        ? mb
          ? 'Pulsa Usar para entrar al autobús'
          : 'G · Entrar al autobús'
        : mb
          ? 'Pulsa Usar para conducir'
          : 'G · Conducir';
  } else if (ncS === 'l') {
    pt = nc.type === 'bus' ? 'Autobús cerrado: busca sus llaves' : 'Cerrado: busca sus llaves';
  } else if (ncS === 'd') {
    pt = 'Coche destrozado';
  }
  return pt;
}
// the HUD is only touched when one of its values changes
function drawHud() {
  const hp = Math.max(0, Math.ceil(player.hp));
  const alive = zombies.filter(z => !z.dead).length + toSpawn;
  const sv = gameMode === 'surv';
  const cr = sv && state === 'play' && !player.car ? nearCrate() : null;
  const ndr = sv && !player.car && !cr ? nearDoor() : null;
  const nc = sv && state === 'play' && !player.car && !cr && !ndr ? nearCar() : null;
  const ncS = nc ? (nc.dead ? 'd' : player.keys.includes(nc.id) ? 'k' : 'l') : '';
  const cS = player.car
    ? [
        Math.round(Math.abs(player.car.spd) * 3.6),
        Math.ceil(player.car.fuel),
        Math.max(0, Math.ceil((player.car.hp / player.car.hpMax) * 100)),
      ].join(',')
    : '';
  const h = [
    hp,
    wave,
    score,
    best,
    kills,
    alive,
    player.w,
    player.ammo[player.w],
    player.res[player.w],
    player.rl > 0,
    player.owned.join(),
    !!tutorialStep,
    sv,
    sv ? clockText() : '',
    Math.ceil(player.food),
    player.bag.food,
    player.bag.med,
    !!cr,
    mode,
    ncS,
    cS,
    player.bag.gas,
    player.keys.length,
    meleeType(),
    player.meq >= 0 ? player.mels[player.meq].dur : 0,
    player.sneak,
    player.noiseR < 2 ? 0 : player.noiseR < 8 ? 1 : 2,
    sv ? Math.round(carriedWeight() * 10) : 0,
    sv
      ? [
          Math.ceil(player.water),
          Math.ceil(player.tired),
          player.wounds.map(w => w.t + w.band).join(),
          player.inf > 0.2 ? Math.round(player.inf * 10) : 0,
          player.bag.water,
          player.bag.band,
          !!nearWell(),
          !!nearPump(),
          !!nearField(),
          (() => {
            const o = nearBuild();
            return o ? o.k + (o.burn > 0) : '';
          })(),
          ndr ? ndr.id + '/' + ndr.open + ndr.bar : '',
          (() => {
            const c = nearCrop();
            return c ? Math.floor(c.g * 20) + '/' + (c.wat > 0) : '';
          })(),
          player.bag.stew,
          player.bag.veg,
          player.sick > 0,
        ].join()
      : '',
  ].join('|');
  if (h !== hudCache) {
    hudCache = h;
    $('hp').style.width = hp + '%';
    $('hpBox').classList.toggle('low', hp <= 35);
    $('hpT').textContent = hp;
    if (sv) {
      const n = nightness();
      $('wave').textContent = `Día ${dayOf()} · ${clockText()}`;
      $('tr').textContent = n > 0.5 ? 'Noche: ten cuidado' : n > 0 ? 'Anochece' : 'De día';
      $('score').textContent = kills;
      $('scL').textContent = 'bajas';
      $('fd').style.width = Math.ceil(player.food) + '%';
      $('fdB').classList.toggle('low', player.food < 25);
      $('wt').style.width = Math.ceil(player.water) + '%';
      $('wtB').classList.toggle('low', player.water < 25);
      $('sl').style.width = Math.max(0, 100 - Math.ceil(player.tired)) + '%';
      $('slB').classList.toggle('low', player.tired > 75);
      {
        const st = [];
        if (bleeding()) st.push('Sangras');
        else if (player.wounds.length) st.push('Herida vendada');
        if (player.inf > 0.2) st.push(player.inf > 0.6 ? 'Infección grave' : 'Fiebre');
        if (player.tired >= 100) st.push('Agotada');
        if (player.sick > 0) st.push('Intoxicada');
        $('stT').textContent = st.join(' · ');
      }
      $('bagT').textContent =
        `Comida ${player.bag.food} · Agua ${player.bag.water} · Vendas ${player.bag.band} · Botiquines ${player.bag.med}` +
        (player.bag.gas ? ` · Gasolina ${player.bag.gas}` : '') +
        (player.keys.length ? ` · Llaves ${player.keys.length}` : '') +
        ` · ${carriedWeight().toFixed(1)}/${carryCapacity()} kg`;
      $('nz').textContent = player.car
        ? 'Conduciendo · mucho ruido'
        : `${player.sneak ? 'Sigilo' : 'De pie'} · ${player.noiseR < 2 ? 'silencio' : player.noiseR < 8 ? 'algo de ruido' : 'mucho ruido'}` +
          (carriedWeight() > carryCapacity() ? ' · demasiado peso' : '');
      $('tSnk').classList.toggle('on', player.sneak);
      $('tEat').lastChild.textContent = `Comer ${player.bag.food}`;
      $('tHeal').lastChild.textContent = `Curar ${player.bag.med}`;
      const pt = promptText(cr, nc, ncS);
      $('prompt').classList.toggle('hide', !pt);
      $('prompt').textContent = pt;
      $('tAct').classList.toggle('hide', !pt || pt === 'Coche destrozado');
      $('tUse').classList.toggle('dim', !cr && !player.car && ncS !== 'k' && !nearWell() && !ndr && !nearCrop());
      $('tEat').lastChild.textContent =
        player.water < player.food && player.bag.water > 0 ? `Beber ${player.bag.water}` : `Comer ${player.bag.food}`;
      $('tUse').lastChild.textContent = player.car ? 'Bajar' : 'Usar';
      $('tRel').lastChild.textContent = player.car ? 'Gasolina' : 'Recargar';
    } else {
      $('tAct').classList.add('hide');
      $('wave').textContent = tutorialStep ? 'Entrenamiento' : `Oleada ${wave}`;
      $('score').textContent = score;
      $('scL').textContent = 'puntos';
      $('tr').textContent = tutorialStep ? 'Tutorial' : alive === 1 ? 'Queda 1 zombie' : `Quedan ${alive} zombies`;
      $('prompt').classList.add('hide');
    }
    $('br').classList.toggle('rl', player.rl > 0 && !player.car);
    if (player.car) {
      const c = player.car;
      $('ammo').textContent = Math.round(Math.abs(c.spd) * 3.6);
      $('res').textContent = ' km/h';
      $('wname').textContent =
        `Gasolina ${Math.ceil(c.fuel)}% · ${c.type === 'bus' ? 'Autobús' : 'Coche'} ${Math.max(0, Math.ceil((c.hp / c.hpMax) * 100))}%`;
    } else {
      $('ammo').textContent = player.ammo[player.w];
      $('res').textContent =
        player.rl > 0 ? 'recargando…' : `/ ${player.res[player.w] === Infinity ? '∞' : player.res[player.w]}`;
      $('wname').textContent = WEAPONS[player.w].n;
      if (player.w === 3) {
        const t = meleeType();
        const M = MELEE[t];
        $('ammo').textContent = t === 'punos' ? '—' : player.mels[player.meq].dur;
        $('res').textContent = t === 'punos' ? '' : ` / ${M.max}`;
        $('wname').textContent = M.n;
      }
    }
    $('tFire').lastChild.textContent = player.w === 3 ? 'Golpear' : 'Disparar';
    [...$('slots').children].forEach((el, i) => {
      el.className = (player.owned[i] ? 'own' : '') + (i === player.w ? ' on' : '');
    });
  }
}
function render(dt) {
  updateView(dt);
  const N = applyLight();
  updateLamps(dt, N);
  updateChunks(dt);
  if (openWorld) {
    openWorld.update(cam, dt);
    if (!openWorld.stats.pending) openWorld.keepFrameRate(rawDt);
  }
  renderer.render(scene, cam);
  minimapTimer -= dt;
  if (minimapTimer <= 0 && minimapBase) {
    minimapTimer = 0.08;
    drawMinimap();
  }
  drawHud();
  $('cross').classList.toggle('hit', hitT > 0);
  $('cross').style.setProperty('--g', (7 + player.kick * 70 + (player.dash > 0 ? 6 : 0)).toFixed(1) + 'px');
  $('msg').style.opacity = msgT > 0 ? Math.min(1, msgT) : 0;
  const v = $('vig');
  const vo = +v.style.opacity || 0;
  const target = player.hp < 35 && state === 'play' ? 0.6 + Math.sin(time * 5) * 0.15 : 0;
  v.style.opacity = Math.max(target, vo - dt * 1.5).toFixed(2);
}
