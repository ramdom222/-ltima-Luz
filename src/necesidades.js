// Sed, heridas, infección y sueño.
// ---------- needs: thirst, sleep, wounds and infection ----------
const WOUND_TYPES = {
  scratch: { n: 'arañazo', bl: 0.05, heal: 90, inf: 0.07 },
  lac: { n: 'corte profundo', bl: 0.18, heal: 180, inf: 0.25 },
  bite: { n: 'mordisco', bl: 0.24, heal: 240, inf: 0.85 },
};
const INFECTION_RATE = { facil: 0.5, normal: 1, dificil: 1.1, pesadilla: 1.25 };
function nearWell() {
  for (const w of wells) if (distTo(w.x, w.z) < 2.3) return w;
  return null;
}
function drinkWell() {
  if (noWater()) {
    const n = player.bag.emp;
    player.bag.dirty += n;
    player.bag.emp = 0;
    say(
      n
        ? `La fuente ya no está limpia. Llenas ${n} ${n === 1 ? 'botella' : 'botellas'} de agua sin tratar: hiérvela antes de beber`
        : 'La fuente ya no está limpia. Trae botellas vacías y hierve el agua',
      2.6,
    );
    return;
  }
  player.water = 100;
  const n = player.bag.emp;
  player.bag.water += n;
  player.bag.emp = 0;
  tone(300, 500, 0.3, 0.05, 'sine');
  say(n ? `Bebes y llenas ${n} ${n === 1 ? 'botella' : 'botellas'}` : 'Bebes agua fresca', 1.6);
}
function drink() {
  if (gameMode !== 'surv') return;
  if (player.bag.water <= 0) {
    say('No tienes agua. Busca una fuente (azul en el minimapa)', 1.6);
    return;
  }
  if (player.water >= 95) {
    say('No tienes sed', 1);
    return;
  }
  player.bag.water--;
  player.bag.emp++;
  player.water = Math.min(100, player.water + 45);
  tone(300, 500, 0.2, 0.05, 'sine');
  say('Bebes agua', 1.2);
}
function bleeding() {
  return player.wounds.some(w => !w.band);
}
function bandage() {
  const w = player.wounds.filter(w => !w.band).sort((a, b) => WOUND_TYPES[b.t].bl - WOUND_TYPES[a.t].bl)[0];
  if (!w) return false;
  if (player.bag.band <= 0) return false;
  player.bag.band--;
  w.band = true;
  w.left = WOUND_TYPES[w.t].heal;
  tone(500, 700, 0.2, 0.05, 'triangle');
  say(`Te vendas el ${WOUND_TYPES[w.t].n}`, 1.4);
  return true;
}
function tearCloth() {
  if (player.cloth <= 0) {
    say('No te queda ropa que rasgar', 1.2);
    return;
  }
  player.cloth--;
  player.bag.band += 2;
  noise(0.25, 2000, 0.06);
  say('Rasgas ropa y haces 2 vendas', 1.4);
}
function takeAntibiotics() {
  if (player.bag.abx <= 0) return;
  player.bag.abx--;
  if (player.inf < 0) {
    say('Te tomas un antibiótico. No notas nada', 1.4);
  } else if (player.inf < 0.5) {
    player.inf = -1;
    say('El antibiótico frena la infección. ¡Te has curado!', 2);
  } else {
    player.inf = Math.max(0.3, player.inf - 0.15);
    say('El antibiótico te alivia, pero la infección sigue', 2);
  }
}
function woundHit(z) {
  if (player.wounds.length >= 6) return;
  {
    const r0 = Math.random();
    const sl = r0 < 0.5 ? 'torso' : r0 < 0.8 ? 'legs' : 'head';
    const wt = player.wear[sl];
    if (wt && Math.random() < CLOTHES[wt].p * (z.t === 'brute' ? 0.5 : 1)) {
      say(`Tu ${CLOTHES[wt].n.toLowerCase()} te ha protegido`, 1.4);
      return;
    }
  }
  const r = Math.random();
  const br = z.t === 'brute';
  const t = r < (br ? 0.35 : 0.55) ? 'scratch' : r < (br ? 0.65 : 0.85) ? 'lac' : 'bite';
  player.wounds.push({ t, band: false, left: 0 });
  if (player.inf < 0 && Math.random() < WOUND_TYPES[t].inf * INFECTION_RATE[survival.diff]) player.inf = 0;
  say(t === 'bite' ? '¡Te han mordido!' : t === 'lac' ? 'Te han hecho un corte profundo. Véndalo (H)' : 'Te han arañado', 1.8);
}
function needsTick(gs, sleeping) {
  // gs = game seconds that passed
  const D = DIFF[survival.diff];
  const m = sleeping ? 0.5 : 1;
  player.water = Math.max(0, player.water - ((gs * 100) / (DAY_LENGTH * 0.8)) * D.hun * m * (player.inf > 0.35 ? 1.4 : 1));
  if (!sleeping) {
    player.tired = Math.min(
      100,
      player.tired +
        ((gs * 100) / (DAY_LENGTH * 0.75)) *
          (player.dash > 0 ? 3 : player.run && gameMode === 'surv' ? 1.8 : 1) *
          (1 - 0.05 * skillLevel('fit')),
    );
  }
  let bl = 0;
  for (const w of player.wounds) {
    if (!w.band) bl += WOUND_TYPES[w.t].bl;
    else w.left -= gs;
  }
  player.wounds = player.wounds.filter(w => !(w.band && w.left <= 0));
  if (bl) player.hp -= bl * gs * 0.5;
  if (player.inf >= 0) {
    player.inf += (gs / (DAY_LENGTH * 2.2)) * INFECTION_RATE[survival.diff];
    if (player.inf >= 1) {
      player.hp = 0;
      player.cause = 'inf';
    }
  }
  if (player.sick > 0) {
    player.sick -= gs;
    player.hp -= gs * 0.05;
    player.food = Math.max(0, player.food - gs * 0.05);
  }
  cropTick(gs);
  buildTick(gs, gs);
  if (player.water <= 0) {
    player.thirst = (player.thirst || 0) + gs;
    if (player.thirst > 2) {
      player.thirst = 0;
      player.hp -= 3;
      $('vig').style.opacity = 0.6;
    }
  }
  if (!bl && player.inf < 0 && player.sick <= 0 && player.food > 50 && player.water > 50 && player.hp < 100)
    player.hp = Math.min(100, player.hp + gs * 0.12);
  if (!sleeping) {
    if (player.water < 25 && !player.thirstWarn) {
      player.thirstWarn = 1;
      say('Tienes sed. Bebe agua (V)', 2);
    }
    if (player.water > 40) player.thirstWarn = 0;
    if (player.tired > 75 && !player.tiredWarn) {
      player.tiredWarn = 1;
      say('Tienes sueño. Duerme en un sitio seguro (Z)', 2.2);
    }
    if (player.tired < 60) player.tiredWarn = 0;
    if (player.inf > 0.2 && !player.infWarn) {
      player.infWarn = 1;
      say('Te encuentras mal. Puede ser una infección', 2.4);
    }
  }
  if (player.hp <= 0) {
    player.hp = 0;
    gameOver();
    return true;
  }
}
// sleep: time runs fast; zombies may wake you up
let sleep = null;
function trySleep(bus) {
  if (gameMode !== 'surv' || state !== 'play') return;
  if (player.tired < 30) {
    say('No tienes sueño', 1);
    return;
  }
  if (bleeding()) {
    say('Véndate las heridas antes de dormir', 1.6);
    return;
  }
  if (player.car && Math.abs(player.car.spd) > 0.5) {
    say('Para el coche antes de dormir', 1.2);
    return;
  }
  if (zombies.some(z => !z.dead && z.chase && Math.hypot(z.x - player.x, z.z - player.z) < (bus ? 9 : 22))) {
    say('No puedes dormir con zombies cerca', 1.6);
    return;
  }
  const inBus = bus || (player.car && player.car.type === 'bus') ? bus || player.car : null;
  let risk = inBus ? 0.012 * (1 - inBus.bar * 0.3) : player.car ? 0.035 : 0.13;
  let where = inBus ? 'en el autobús' : player.car ? 'en el coche' : 'al raso';
  if (!player.car) {
    const hi = insideHouse(player.x, player.z);
    if (hi >= 0) {
      const ds = doors.filter(o => o.house === hi);
      const shut = ds.every(o => !o.open && !o.broken);
      risk *= shut ? 0.25 : 0.6;
      where = shut ? 'en una casa cerrada' : 'en una casa con la puerta abierta';
      if (shut && ds.every(o => o.bar > 0)) risk *= 0.4;
    }
    if (builds.some(o => o.k === 'bed' && Math.hypot(o.x + o.w / 2 - player.x, o.z + o.d / 2 - player.z) < 3)) {
      risk *= 0.45;
      where += ', en tu cama';
    }
  }
  sleep = { h: 0, risk, where };
  state = 'sleep';
  releaseControls();
  engineOff();
  $('sleepO').classList.remove('hide');
  updateTouchUI();
}
function sleepTick(dt) {
  const gh = dt * 2.4;
  const gs = (gh * DAY_LENGTH) / 24;
  survival.clock += gs / DAY_LENGTH;
  const before = Math.floor(sleep.h);
  sleep.h += gh;
  player.tired = Math.max(0, player.tired - (gh * 100) / 7);
  player.food = Math.max(0, player.food - ((gs * 100) / (DAY_LENGTH * 1.25)) * DIFF[survival.diff].hun * player.m.hun * 0.5);
  if (needsTick(gs, true)) return wake('');
  $('slT').textContent = `${clockText()} · ${Math.floor(sleep.h)} h ${sleep.where}`;
  if (Math.floor(sleep.h) > before && Math.random() < sleep.risk * (1 + nightness()) * DIFF[survival.diff].pop) {
    const z = addZombie(
      Math.random() < 0.25 ? 'runner' : 'walker',
      player.x + 2.6,
      player.z + 2.6,
      ZOMBIE_TYPES.walker.hp * (1 + (dayOf() - 1) * 0.06),
      ZOMBIE_TYPES.walker.spd * DIFF[survival.diff].zs,
    );
    pushOut(z);
    z.chase = true;
    z.alert = 8;
    return wake('¡Un ruido te despierta! Hay un zombie al lado');
  }
  if (player.food < 8 || player.water < 8) return wake('Te despiertas con hambre y sed');
  if (player.tired <= 0) return wake(`Has dormido ${Math.round(sleep.h)} horas`);
}
function wake(msg) {
  $('sleepO').classList.add('hide');
  if (state !== 'sleep') return;
  state = 'play';
  sleep = null;
  updateTouchUI();
  if (msg) {
    say(msg, 2.6);
  }
  last = performance.now();
  saveGame(true);
}
