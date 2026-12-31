// Qué se encuentra y dónde se guarda. Usar, comer y curarse.
// loot
function nearCrate() {
  return nearest(crates, 1.9, c => (c.looted ? Infinity : distToBox(c)));
}
const CLOTHES = {
  sudadera: { n: 'Sudadera', s: 'torso', p: 0.15, w: 0.6 },
  chaqueta: { n: 'Chaqueta vaquera', s: 'torso', p: 0.25, w: 0.9 },
  cuero: { n: 'Chaqueta de cuero', s: 'torso', p: 0.45, w: 1.4 },
  abrigo: { n: 'Abrigo grueso', s: 'torso', p: 0.35, w: 1.6 },
  vaqueros: { n: 'Vaqueros', s: 'legs', p: 0.2, w: 0.7 },
  trabajo: { n: 'Pantalón de trabajo', s: 'legs', p: 0.3, w: 0.9 },
  gorra: { n: 'Gorra', s: 'head', p: 0.05, w: 0.1 },
  casco: { n: 'Casco de moto', s: 'head', p: 0.5, w: 1.2 },
};
const SLOT_NAMES = { torso: 'Torso', legs: 'Piernas', head: 'Cabeza' };
const BACKPACKS = {
  escolar: { n: 'Mochila escolar', c: 6, w: 0.5 },
  deporte: { n: 'Bolsa de deporte', c: 9, w: 0.8 },
  monte: { n: 'Mochila de montaña', c: 14, w: 1.2 },
};
const BAG_ITEMS = {
  food: ['Comida', 0.6],
  water: ['Botella de agua', 1],
  emp: ['Botella vacía', 0.1],
  med: ['Botiquín', 0.4],
  band: ['Venda', 0.05],
  abx: ['Antibióticos', 0.05],
  gas: ['Bidón de gasolina', 3],
  plank: ['Tablón', 1.5],
  stove: ['Hornillo de camping', 2],
  seed: ['Semillas', 0.02],
  dirty: ['Agua sin tratar', 1],
  veg: ['Verduras', 0.4],
  stew: ['Guiso', 0.8],
  ham: ['Martillo', 1],
};
const AMMO_NAMES = ['Balas de pistola', 'Cartuchos de escopeta', 'Balas de subfusil'];
const AMMO_WEIGHTS = [0.02, 0.06, 0.015];
function itemName(it) {
  const n = it.n > 1 ? ` × ${it.n}` : '';
  if (BAG_ITEMS[it.k]) return BAG_ITEMS[it.k][0] + n;
  if (it.k === 'a') return AMMO_NAMES[it.i] + n;
  if (it.k === 'gun') return WEAPONS[it.i].n;
  if (it.k === 'mel') return MELEE[it.t].n;
  if (it.k === 'clo') return CLOTHES[it.t].n;
  if (it.k === 'pack') return BACKPACKS[it.t].n;
  if (it.k === 'key') return 'Llaves de coche';
  return '?';
}
function itemWeight(it) {
  const n = it.n || 1;
  if (BAG_ITEMS[it.k]) return BAG_ITEMS[it.k][1] * n;
  if (it.k === 'a') return AMMO_WEIGHTS[it.i] * n;
  if (it.k === 'gun') return [1, 3.2, 2.6][it.i];
  if (it.k === 'mel') return MELEE[it.t].w;
  if (it.k === 'clo') return CLOTHES[it.t].w;
  if (it.k === 'pack') return BACKPACKS[it.t].w;
  return 0;
}
function itemDetail(it) {
  if (it.k === 'clo') {
    const C = CLOTHES[it.t];
    return `${SLOT_NAMES[C.s]} · protege ${Math.round(C.p * 100)} % · ${C.w} kg`;
  }
  if (it.k === 'pack') return `+${BACKPACKS[it.t].c} kg de carga`;
  if (it.k === 'mel') return `Desgaste ${it.dur}/${MELEE[it.t].max} · ${MELEE[it.t].w} kg`;
  if (it.k === 'key') return 'Abren un coche cercano';
  return `${itemWeight(it).toFixed(it.k === 'a' || it.k === 'band' ? 2 : 1)} kg`;
}
function addItem(list, it) {
  if (it.k !== 'mel' && it.k !== 'clo' && it.k !== 'pack' && it.k !== 'gun' && it.k !== 'key') {
    const q = list.find(o => o.k === it.k && o.i === it.i);
    if (q) {
      q.n += it.n;
      return;
    }
  }
  list.push(it);
}
// moves one item (or a whole stack) into the player's things; returns a short label
function takeItem(it) {
  const n = it.n || 1;
  if (BAG_ITEMS[it.k]) {
    if (it.k === 'ham' || it.k === 'stove') {
      if (player.bag[it.k]) {
        player.bag.plank += it.k === 'ham' ? 1 : 0;
        return it.k === 'ham' ? 'un tablón' : null;
      }
      player.bag[it.k] = 1;
    } else {
      player.bag[it.k] = (player.bag[it.k] || 0) + n;
    }
    return BAG_ITEMS[it.k][0].toLowerCase();
  }
  if (it.k === 'a') {
    player.res[it.i] += n;
    return AMMO_NAMES[it.i].toLowerCase();
  }
  if (it.k === 'gun') {
    if (player.owned[it.i]) {
      player.res[it.i] += it.i === 1 ? 4 : 20;
      return AMMO_NAMES[it.i].toLowerCase();
    }
    player.owned[it.i] = true;
    player.ammo[it.i] = WEAPONS[it.i].mag;
    return WEAPONS[it.i].n.toLowerCase();
  }
  if (it.k === 'mel') {
    player.mels.push({ t: it.t, dur: it.dur });
    if (player.meq < 0) {
      player.meq = player.mels.length - 1;
      setMelModel();
    }
    return MELEE[it.t].n.toLowerCase();
  }
  if (it.k === 'clo') {
    const C = CLOTHES[it.t];
    if (!player.wear[C.s]) {
      player.wear[C.s] = it.t;
      return C.n.toLowerCase() + ' (te la pones)';
    }
    player.spare.push({ k: 'clo', t: it.t });
    return C.n.toLowerCase();
  }
  if (it.k === 'pack') {
    if (!player.pack) {
      player.pack = it.t;
      return BACKPACKS[it.t].n.toLowerCase() + ' (te la pones)';
    }
    player.spare.push({ k: 'pack', t: it.t });
    return BACKPACKS[it.t].n.toLowerCase();
  }
  if (it.k === 'key') {
    const c = cars.find(q => q.id === it.id);
    if (c && !player.keys.includes(c.id)) player.keys.push(c.id);
    return 'llaves de coche (sale en azul en el mapa)';
  }
  return null;
}
const LOOT_TABLES = {
  nevera: { food: 50, water: 30, veg: 15, stew: 4, dirty: 4 },
  armario: { clo: 42, pack: 10, band: 14, mel: 7, plank: 5, ham: 4, emp: 4 },
  cajonera: { med: 14, abx: 5, band: 15, a0: 18, a1: 7, a2: 4, key: 12, clo: 12, seed: 5, gun1: 1 },
  estanteria: { plank: 18, gas: 10, ham: 8, mel: 12, stove: 4, seed: 8, gun1: 2, gun2: 2, a0: 8, water: 6, pack: 4 },
  expositor: { food: 40, water: 30, band: 8, med: 6, gas: 6, seed: 4, abx: 2, pack: 3, a0: 3 },
  caja: {
    food: 28,
    med: 10,
    a0: 12,
    a1: 8,
    a2: 6,
    gun1: 2,
    gun2: 2,
    key: 8,
    gas: 5,
    mel: 10,
    water: 14,
    band: 10,
    abx: 2,
    plank: 6,
    stove: 2,
    seed: 5,
    clo: 8,
    pack: 4,
  },
  cuerpo: { food: 12, water: 8, band: 14, a0: 14, a1: 4, clo: 22, key: 10, mel: 5, pack: 5, abx: 2, med: 4, emp: 6 },
};
const HOUSE_LOOT = {
  cabin: { a1: 12, gun1: 4, mel: 8, clo: 6 },
  barn: { seed: 20, plank: 12, gas: 8, ham: 6, mel: 6 },
  farm: { seed: 10, veg: 8, a1: 5 },
  shop: { food: 15, water: 12 },
};
function genItems(kind, htype) {
  const T0 = Object.assign({}, LOOT_TABLES[kind] || LOOT_TABLES.caja);
  if (htype && HOUSE_LOOT[htype] && kind !== 'nevera')
    for (const k in HOUSE_LOOT[htype]) T0[k] = (T0[k] || 0) + HOUSE_LOOT[htype][k];
  if (noWater() && T0.water) T0.water *= 0.5;
  const tot = Object.values(T0).reduce((a, b) => a + b, 0);
  const items = [];
  const lm = (survival ? DIFF[survival.diff].loot : 1) * player.m.loot;
  const n =
    kind === 'cuerpo'
      ? Math.random() < 0.45
        ? 0
        : 1 + (Math.random() < 0.3 ? 1 : 0)
      : Math.random() < 0.12
        ? 0
        : Math.round((0.7 + Math.random() * 1.9) * lm);
  for (let i = 0; i < n; i++) {
    let r = Math.random() * tot;
    let k = 'food';
    for (const q in T0) {
      if ((r -= T0[q]) < 0) {
        k = q;
        break;
      }
    }
    if (BAG_ITEMS[k]) {
      addItem(items, {
        k,
        n:
          k === 'band'
            ? 1 + (Math.random() < 0.4 ? 1 : 0)
            : k === 'seed'
              ? 1 + (Math.random() < 0.5 ? 1 : 0)
              : k === 'plank'
                ? 2
                : 1,
      });
    } else if (k[0] === 'a' && k.length === 2) {
      const ai = +k[1];
      addItem(items, {
        k: 'a',
        i: ai,
        n: [8 + Math.floor(Math.random() * 8), 4 + Math.floor(Math.random() * 4), 18 + Math.floor(Math.random() * 14)][ai],
      });
    } else if (k === 'gun1' || k === 'gun2') {
      addItem(items, { k: 'gun', i: +k[3] });
    } else if (k === 'mel') {
      let r2 = Math.random() * 9;
      let t = 'cuchillo';
      for (const q of MELEE_ODDS) {
        if ((r2 -= q[1]) < 0) {
          t = q[0];
          break;
        }
      }
      addItem(items, { k: 'mel', t, dur: Math.max(3, Math.round(MELEE[t].max * (0.4 + Math.random() * 0.6))) });
    } else if (k === 'clo') {
      const ks = Object.keys(CLOTHES);
      addItem(items, { k: 'clo', t: ks[Math.floor(Math.random() * ks.length)] });
    } else if (k === 'pack') {
      const r2 = Math.random();
      addItem(items, { k: 'pack', t: r2 < 0.5 ? 'escolar' : r2 < 0.85 ? 'deporte' : 'monte' });
    } else if (k === 'key') {
      const fr = cars.filter(q => q.type !== 'bus' && !q.dead && !player.keys.includes(q.id));
      if (fr.length) {
        const q = fr.sort((a, b) => Math.hypot(a.cx - player.x, a.cz - player.z) - Math.hypot(b.cx - player.x, b.cz - player.z))[
          Math.floor(Math.random() * Math.min(3, fr.length))
        ];
        addItem(items, { k: 'key', id: q.id });
      }
    }
  }
  return items;
}
function updateContainerLook(c) {
  if (c.corpse) {
    c.looted = !!c.items && !c.items.length;
    return;
  }
  if (!c.m) return;
  const e = !c.items || !c.items.length;
  c.looted = e && !!c.items;
  if (c.m0 == null) c.m0 = c.m.material;
  c.m.material = c.looted ? c.done || worldMats.crateDone : c.m0;
}
let openedContainer = null;
function openContainer(c) {
  if (state !== 'play') return;
  if (!c.items) {
    c.items = genItems(c.corpse ? 'cuerpo' : c.kind || 'caja', c.htype);
    tone(300, 520, 0.18, 0.06, 'triangle');
    gainXp('snk', 0.2);
  }
  openedContainer = c;
  showPanel('cont', c.corpse ? 'Cuerpo' : c.kind ? FURNITURE[c.kind].n[0].toUpperCase() + FURNITURE[c.kind].n.slice(1) : 'Caja');
}
function renderContainer() {
  const c = openedContainer;
  const L = $('invL');
  L.textContent = '';
  const w = carriedWeight();
  const cp = carryCapacity();
  $('invW').textContent = `Tu mochila: ${w.toFixed(1)} / ${cp} kg` + (w > cp ? ' · ¡demasiado peso!' : '');
  $('invW').classList.toggle('heavy', w > cp);
  const row = (name, sub, btns) => {
    const d = document.createElement('div');
    d.className = 'it';
    const sp = document.createElement('span');
    sp.textContent = name;
    if (sub) {
      const sm = document.createElement('small');
      sm.textContent = sub;
      sp.appendChild(sm);
    }
    d.appendChild(sp);
    btns.forEach(b => d.appendChild(b));
    L.appendChild(d);
  };
  const B = (t, fn, alt) =>
    makeButton(t, alt ? 'alt' : '', () => {
      fn();
      updateContainerLook(c);
      if (state === 'inv') renderInventory();
    });
  const hd = t => {
    const h = document.createElement('div');
    h.id = 'invE';
    h.textContent = t;
    L.appendChild(h);
  };
  const take = (i, one) => {
    const it = c.items[i];
    let t;
    if (one && it.n > 1) {
      t = takeItem({ ...it, n: 1 });
      it.n--;
    } else {
      t = takeItem(it);
      c.items.splice(i, 1);
    }
    tone(500, 700, 0.08, 0.04, 'triangle');
    if (t) {
      say('Coges ' + t, 1.2);
    }
  };
  if (c.items.length) {
    const q = document.createElement('div');
    q.className = 'qa';
    q.appendChild(
      makeButton('Coger todo', 'on', () => {
        const got = [];
        while (c.items.length) {
          const t = takeItem(c.items.shift());
          if (t) got.push(t);
        }
        updateContainerLook(c);
        say(got.length ? 'Coges ' + [...new Set(got)].join(', ') : '', 2);
        closeInventory();
      }),
    );
    L.appendChild(q);
  }
  hd(c.items.length ? (c.corpse ? 'Lo que lleva encima' : 'Dentro hay') : c.corpse ? 'No lleva nada útil' : 'Está vacío');
  c.items.forEach((it, i) =>
    row(itemName(it), itemDetail(it), [
      ...(it.n > 1 ? [B('Coger 1', () => take(i, true), 1)] : []),
      B('Coger', () => take(i, false)),
    ]),
  );
  hd('Dejar algo de tu mochila');
  let any = false;
  for (const k in BAG_ITEMS) {
    const a = player.bag[k] || 0;
    if (!a) continue;
    any = true;
    row(`${BAG_ITEMS[k][0]} × ${a}`, `${(BAG_ITEMS[k][1] * a).toFixed(1)} kg`, [
      B(
        'Dejar',
        () => {
          player.bag[k]--;
          addItem(c.items, { k, n: 1 });
        },
        1,
      ),
    ]);
  }
  [0, 1, 2].forEach(i => {
    if (player.res[i] > 0) {
      any = true;
      row(`${AMMO_NAMES[i]} × ${player.res[i]}`, 'Las que no están en el cargador', [
        B(
          'Dejar',
          () => {
            addItem(c.items, { k: 'a', i, n: player.res[i] });
            player.res[i] = 0;
          },
          1,
        ),
      ]);
    }
  });
  [1, 2].forEach(i => {
    if (player.owned[i]) {
      any = true;
      row(WEAPONS[i].n, `${[1, 3.2, 2.6][i]} kg`, [
        B(
          'Dejar',
          () => {
            player.owned[i] = false;
            if (player.ammo[i]) addItem(c.items, { k: 'a', i, n: player.ammo[i] });
            player.ammo[i] = 0;
            addItem(c.items, { k: 'gun', i });
            if (player.w === i) setGun(0);
          },
          1,
        ),
      ]);
    }
  });
  player.mels.forEach((m, i) => {
    any = true;
    row(MELEE[m.t].n, `Desgaste ${m.dur}/${MELEE[m.t].max}`, [
      B(
        'Dejar',
        () => {
          const q = player.mels.splice(i, 1)[0];
          addItem(c.items, { k: 'mel', t: q.t, dur: q.dur });
          if (player.meq === i) player.meq = -1;
          else if (player.meq > i) player.meq--;
          setMelModel();
          if (player.w === 3) setGun(3);
        },
        1,
      ),
    ]);
  });
  player.spare.forEach((it, i) => {
    any = true;
    row(itemName(it), itemDetail(it), [
      B(
        'Dejar',
        () => {
          addItem(c.items, player.spare.splice(i, 1)[0]);
        },
        1,
      ),
    ]);
  });
  if (!any) row('Tu mochila está vacía', '', []);
}
// zombie bodies stay on the ground and can be searched
let corpses = [];
function nearCorpse() {
  return nearest(corpses, 1.7, c => (c.looted ? Infinity : distTo(c.x, c.z)));
}
function eat() {
  if (gameMode !== 'surv') return;
  if (player.food < 95 && player.bag.stew > 0) {
    player.bag.stew--;
    player.food = Math.min(100, player.food + 75 + skillLevel('cook') * 5);
    player.water = Math.min(100, player.water + 10);
    tone(500, 300, 0.15, 0.06, 'triangle');
    say('Te comes el guiso. ¡Qué bien sienta!', 1.4);
    return;
  }
  if (player.food < 95 && player.bag.food <= 0 && player.bag.veg > 0) {
    player.bag.veg--;
    player.food = Math.min(100, player.food + 20);
    tone(500, 300, 0.15, 0.06, 'triangle');
    say('Te comes unas verduras crudas', 1.4);
    return;
  }
  if (player.bag.food <= 0) {
    say('No te queda comida', 1.2);
    return;
  }
  if (player.food >= 95) {
    say('No tienes hambre', 1);
    return;
  }
  player.bag.food--;
  player.food = Math.min(100, player.food + 40);
  tone(500, 300, 0.15, 0.06, 'triangle');
  say('Comes algo. Te sientes mejor', 1.4);
}
function heal() {
  if (gameMode !== 'surv') return;
  if (bleeding() && player.bag.band > 0) {
    bandage();
    return;
  }
  if (bleeding() && player.bag.med > 0) {
    player.bag.med--;
    player.wounds.forEach(w => {
      if (!w.band) {
        w.band = true;
        w.left = WOUND_TYPES[w.t].heal;
      }
    });
    player.hp = Math.min(100, player.hp + 30);
    tone(600, 1000, 0.2, 0.06, 'triangle');
    say('Usas el botiquín para curar las heridas', 1.4);
    return;
  }
  if (bleeding()) {
    say('Sangras y no tienes vendas. Rasga ropa en la mochila', 1.8);
    return;
  }
  if (player.bag.med <= 0) {
    say('No te quedan botiquines', 1.2);
    return;
  }
  if (player.hp >= 100) {
    say('Estás bien de vida', 1);
    return;
  }
  player.bag.med--;
  player.hp = Math.min(100, player.hp + 45);
  tone(600, 1000, 0.2, 0.06, 'triangle');
  say('+45 de vida', 1.2);
}
function use() {
  if (gameMode !== 'surv') return;
  if (player.car) {
    exitCar();
    return;
  }
  const c = nearCrate();
  if (c) {
    openContainer(c);
    return;
  }
  {
    const cp = nearCorpse();
    if (cp) {
      openContainer(cp);
      return;
    }
  }
  {
    const bd = nearBuild();
    if (bd) {
      useBuild(bd);
      return;
    }
  }
  {
    const q = nearPump();
    if (q) {
      usePump(q);
      return;
    }
  }
  {
    const dr = nearDoor();
    if (dr) {
      useDoor(dr);
      return;
    }
  }
  if (nearWell()) {
    drinkWell();
    return;
  }
  {
    const cr = nearCrop();
    if (cr) {
      tendCrop(cr);
      return;
    }
  }
  {
    const f = nearField();
    if (f && !nearCar()) {
      useField(f);
      return;
    }
  }
  const k = nearCar();
  if (!k) return;
  if (k.dead) {
    say('Este coche está destrozado', 1.4);
  } else if (player.keys.includes(k.id)) {
    if (k.type === 'bus') openBus(k);
    else enterCar(k);
  } else {
    say('Está cerrado. Busca sus llaves en las cajas', 1.8);
  }
}
