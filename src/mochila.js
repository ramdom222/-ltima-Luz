// Golpear, ruido, sigilo y mochila.
// ---------- melee, noise, stealth and the backpack ----------
function makeNoise(r) {
  player.noiseR = Math.max(player.noiseR, r);
  if (gameMode === 'surv') alertNear(r * player.m.detect);
}
function toggleSneak() {
  if (player.car) return;
  player.sneak = !player.sneak;
  say(player.sneak ? 'Sigilo: vas despacio y haces poco ruido' : 'Vuelves a ir de pie', 1.2);
}
function melee() {
  if (player.cd > 0) return;
  const t = meleeType();
  const M = MELEE[t];
  player.cd = M.rate;
  player.swing = 0.3;
  tutorialHit('shoot');
  makeNoise(t === 'punos' ? 3 : 5);
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const tg = zombies
    .filter(z => {
      if (z.dead) return false;
      const dx = z.x - player.x;
      const dz = z.z - player.z;
      const d = Math.hypot(dx, dz) || 0.01;
      return d < M.reach + z.r && (dx * fx + dz * fz) / d > 0.45;
    })
    .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))
    .slice(0, M.multi);
  if (!tg.length) {
    noise(0.1, 1600, 0.05);
    return;
  }
  for (const z of tg) {
    const dx = z.x - player.x;
    const dz = z.z - player.z;
    const d = Math.hypot(dx, dz) || 0.01;
    const br = z.t === 'brute';
    z.hp -= M.dmg * player.m.mel * (z.down > 0 ? 2 : z.stun > 0 ? 1.3 : 1) * (1 + 0.08 * skillLevel('mel'));
    gainXp('mel', 1.5);
    z.hit = 0.15;
    z.stun = br ? 0.25 : 0.75;
    if (!(z.down > 0) && Math.random() < (t === 'punos' ? 0.45 : t === 'bate' ? 0.35 : 0.22) * (br ? 0.15 : 1)) {
      z.down = 2.4;
      z.stun = 2.4;
    }
    z.chase = true;
    z.alert = 8;
    const kb = br ? 0.15 : 0.7;
    z.x += (dx / d) * kb;
    z.z += (dz / d) * kb;
    pushOut(z);
    spawnPart(new T.Vector3(z.x, (z.y || 0) + 1.3 * ZOMBIE_TYPES[z.t].s, z.z), 0x7a1a15, 5);
    blood(z.x, z.z, 0.5);
    if (z.hp <= 0) killZombie(z, false);
  }
  hitT = 0.12;
  shake = Math.max(shake, 0.2);
  tone(150, 80, 0.09, 0.14, 'square');
  if (t !== 'punos' && Math.random() >= skillLevel('mel') * 0.08) {
    const m = player.mels[player.meq];
    m.dur--;
    if (m.dur <= 0) {
      player.mels.splice(player.meq, 1);
      player.meq = -1;
      setMelModel();
      say(`Se ha roto tu ${M.n.toLowerCase()}`, 1.6);
      tone(400, 90, 0.3, 0.1);
    }
  }
}
function carriedWeight() {
  const r = player.res;
  const a = player.ammo;
  const f = v => (isFinite(v) ? v : 0);
  let w =
    player.bag.food * 0.6 +
    player.bag.med * 0.4 +
    (player.bag.gas || 0) * 3 +
    (player.bag.water || 0) * 1 +
    (player.bag.emp || 0) * 0.1 +
    (player.bag.band || 0) * 0.05 +
    (player.bag.abx || 0) * 0.05 +
    (player.bag.plank || 0) * 1.5 +
    (player.bag.ham || 0) +
    (player.bag.stove || 0) * 2 +
    (player.bag.dirty || 0) +
    (player.bag.seed || 0) * 0.02 +
    (player.bag.veg || 0) * 0.4 +
    (player.bag.stew || 0) * 0.8;
  if (player.owned[0]) w += 1;
  if (player.owned[1]) w += 3.2;
  if (player.owned[2]) w += 2.6;
  w += (f(r[0]) + (isFinite(r[0]) ? a[0] : 0)) * 0.02 + (r[1] + a[1]) * 0.06 + (r[2] + a[2]) * 0.015;
  for (const m of player.mels) w += MELEE[m.t].w;
  if (player.pack) w += BACKPACKS[player.pack].w;
  for (const k in player.wear) if (player.wear[k]) w += CLOTHES[player.wear[k]].w * 0.3;
  for (const it of player.spare) w += itemWeight(it);
  return w;
}
function carryCapacity() {
  return 14 + (player.m.carry || 0) + (player.pack ? BACKPACKS[player.pack].c : 0);
}
const inventory = $('inv');
function openInventory() {
  if (state !== 'play' || gameMode !== 'surv') return;
  if (player.build) endBuild();
  showPanel('bag', 'Mochila');
}
// the backpack window also shows the bus, a storage box or whatever you are searching
function showPanel(panel, title) {
  inventoryMode = panel;
  $('invTi').textContent = title;
  state = 'inv';
  releaseControls();
  renderInventory();
  inventory.classList.remove('hide');
  updateTouchUI();
}
function backToPlay() {
  state = 'play';
  updateTouchUI();
  if (!isMobile()) lock();
  last = performance.now();
}
function closeInventory() {
  if (state !== 'inv') return;
  inventory.classList.add('hide');
  backToPlay();
}
$('invX').addEventListener('click', closeInventory);
let inventoryMode = 'bag';
let openedBus = null;
function renderInventory() {
  if (inventoryMode === 'bus') {
    renderBus();
    return;
  }
  if (inventoryMode === 'stash') {
    renderStash();
    return;
  }
  if (inventoryMode === 'cont') {
    renderContainer();
    return;
  }
  const L = $('invL');
  L.textContent = '';
  const w = carriedWeight();
  const c = carryCapacity();
  $('invW').textContent = `${w.toFixed(1)} / ${c} kg` + (w > c ? ' · ¡demasiado peso!' : '');
  $('invW').classList.toggle('heavy', w > c);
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
      renderInventory();
    });
  {
    const q = document.createElement('div');
    q.className = 'qa';
    const add = (t, fn, on) => {
      const b = makeButton(t, on ? 'on' : 'alt', () => {
        fn();
        if (state === 'inv') renderInventory();
      });
      q.appendChild(b);
    };
    if (player.bag.food + player.bag.stew + player.bag.veg > 0) add('Comer', eat);
    if (player.bag.water > 0) add('Beber', drink);
    if ((bleeding() && (player.bag.band || player.bag.med)) || (player.hp < 100 && player.bag.med))
      add(bleeding() ? 'Vendar' : 'Curar', heal);
    if (!player.car) add(player.sneak ? 'Sigilo: sí' : 'Sigilo: no', toggleSneak, player.sneak);
    if (!player.car && player.w < 3 && player.ammo[player.w] < WEAPONS[player.w].mag && player.res[player.w] > 0) {
      add('Recargar', () => {
        closeInventory();
        reload();
      });
    }
    if (player.car && player.bag.gas) add('Echar gasolina', refuel);
    add('Dormir', () => {
      closeInventory();
      trySleep();
    });
    L.appendChild(q);
  }
  row(
    'Descansar',
    player.tired < 30
      ? 'Todavía no tienes sueño'
      : `Sueño ${Math.round(player.tired)} %. Dormir ${player.car ? 'en el coche es más seguro' : 'al raso es peligroso'}`,
    [
      B('Dormir', () => {
        closeInventory();
        trySleep();
      }),
    ],
  );
  if (player.wounds.length) {
    row(
      'Heridas',
      player.wounds.map(w => WOUND_TYPES[w.t].n + (w.band ? ' (vendado)' : ' (sangra)')).join(', '),
      bleeding() && player.bag.band ? [B('Vendar', bandage)] : [],
    );
  }
  if (hasHeat() && (player.bag.dirty || player.bag.food + player.bag.veg >= 2)) {
    row('Cocinar', player.bag.stove ? 'Con tu hornillo' : 'Junto a la hoguera', [
      ...(player.bag.dirty ? [B('Hervir agua', boil)] : []),
      ...(player.bag.food + player.bag.veg >= 2 ? [B('Cocinar guiso', cook)] : []),
    ]);
  }
  if (player.bag.stove) {
    row('Hornillo de camping', '2 kg · cocina y hierve agua', [
      B(
        'Tirar',
        () => {
          player.bag.stove = 0;
        },
        1,
      ),
    ]);
  }
  if (player.bag.ham) {
    row('Martillo', '1 kg · necesario para construir', [
      B(
        'Tirar',
        () => {
          player.bag.ham = 0;
        },
        1,
      ),
    ]);
  }
  if (player.bag.stew) {
    row(`Guiso × ${player.bag.stew}`, 'Llena mucho y quita un poco de sed', [
      B('Comer', eat),
      B(
        'Tirar',
        () => {
          player.bag.stew--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.veg) {
    row(`Verduras × ${player.bag.veg}`, 'Mejor en un guiso que crudas', [
      B(
        'Tirar',
        () => {
          player.bag.veg--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.seed) {
    row(`Semillas × ${player.bag.seed}`, 'Plántalas en tierra libre y riégalas', [
      B('Plantar', () => {
        closeInventory();
        plant();
      }),
      B(
        'Tirar',
        () => {
          player.bag.seed--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.dirty) {
    row(`Agua sin tratar × ${player.bag.dirty}`, 'Hiérvela antes de beber o te puede sentar mal', [
      B('Beber así', drinkDirty, 1),
      B(
        'Tirar',
        () => {
          player.bag.dirty--;
          player.bag.emp++;
        },
        1,
      ),
    ]);
  }
  if (player.bag.food) {
    row(`Comida × ${player.bag.food}`, `${(player.bag.food * 0.6).toFixed(1)} kg`, [
      B('Comer', eat),
      B(
        'Tirar',
        () => {
          player.bag.food--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.med) {
    row(`Botiquín × ${player.bag.med}`, `${(player.bag.med * 0.4).toFixed(1)} kg`, [
      B('Curar', heal),
      B(
        'Tirar',
        () => {
          player.bag.med--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.water) {
    row(`Botella de agua × ${player.bag.water}`, `${player.bag.water} kg`, [
      B('Beber', drink),
      B(
        'Tirar',
        () => {
          player.bag.water--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.emp) {
    row(`Botella vacía × ${player.bag.emp}`, 'Llénalas en una fuente (azul en el minimapa)', [
      B(
        'Tirar',
        () => {
          player.bag.emp--;
        },
        1,
      ),
    ]);
  }
  row(
    `Vendas × ${player.bag.band}`,
    player.cloth > 0
      ? `Puedes rasgar ropa ${player.cloth} ${player.cloth === 1 ? 'vez' : 'veces'} más`
      : 'Ya no te queda ropa que rasgar',
    [
      ...(bleeding() && player.bag.band ? [B('Vendar', bandage)] : []),
      ...(player.cloth > 0 ? [B('Rasgar ropa', tearCloth, 1)] : []),
    ],
  );
  if (player.bag.abx)
    row(`Antibióticos × ${player.bag.abx}`, 'Curan una infección si la tomas pronto', [B('Tomar', takeAntibiotics)]);
  if (player.bag.plank) {
    row(`Tablones × ${player.bag.plank}`, `${(player.bag.plank * 1.5).toFixed(1)} kg · sirven para reforzar el autobús`, [
      B(
        'Tirar',
        () => {
          player.bag.plank--;
        },
        1,
      ),
    ]);
  }
  if (player.bag.gas) {
    row(`Bidón de gasolina × ${player.bag.gas}`, `${player.bag.gas * 3} kg · úsalo dentro del coche`, [
      B(
        'Tirar',
        () => {
          player.bag.gas--;
        },
        1,
      ),
    ]);
  }
  [0, 1, 2].forEach(i => {
    if (!player.owned[i]) return;
    const tot = isFinite(player.res[i]) ? player.res[i] + player.ammo[i] : null;
    row(WEAPONS[i].n, tot === null ? 'munición sin límite' : `${tot} balas`, [
      player.w === i ? B('En la mano', () => {}, 1) : B('Equipar', () => swapTo(i)),
      B(
        'Tirar',
        () => {
          player.owned[i] = false;
          player.res[i] = 0;
          player.ammo[i] = 0;
          if (player.w === i) setGun(3);
          say(`Tiras ${i === 1 ? 'la' : 'el'} ${WEAPONS[i].n.toLowerCase()}`, 1.2);
        },
        1,
      ),
    ]);
  });
  player.mels.forEach((m, i) => {
    const M = MELEE[m.t];
    row(M.n, `Desgaste ${m.dur}/${M.max} · ${M.w} kg`, [
      player.meq === i
        ? B('Equipada', () => {}, 1)
        : B('Equipar', () => {
            player.meq = i;
            setMelModel();
            setGun(3);
          }),
      B(
        'Tirar',
        () => {
          player.mels.splice(i, 1);
          if (player.meq === i) player.meq = -1;
          else if (player.meq > i) player.meq--;
          setMelModel();
        },
        1,
      ),
    ]);
  });
  {
    const h = document.createElement('div');
    h.id = 'invE';
    h.textContent = 'Ropa y mochila';
    L.appendChild(h);
    row(
      'Mochila puesta',
      player.pack
        ? `${BACKPACKS[player.pack].n} · +${BACKPACKS[player.pack].c} kg de carga`
        : 'Ninguna. Busca una en armarios para cargar más',
      player.pack
        ? [
            B(
              'Quitar',
              () => {
                player.spare.push({ k: 'pack', t: player.pack });
                player.pack = null;
              },
              1,
            ),
          ]
        : [],
    );
    for (const sl in SLOT_NAMES) {
      const t = player.wear[sl];
      row(
        `${SLOT_NAMES[sl]}: ${t ? CLOTHES[t].n : 'nada especial'}`,
        t ? `Protege ${Math.round(CLOTHES[t].p * 100)} % de los mordiscos y arañazos ahí` : 'Ponte algo para protegerte',
        t
          ? [
              B(
                'Quitar',
                () => {
                  player.spare.push({ k: 'clo', t });
                  player.wear[sl] = null;
                },
                1,
              ),
            ]
          : [],
      );
    }
    player.spare.forEach((it, i) => {
      const bt = [];
      if (it.k === 'clo') {
        const C = CLOTHES[it.t];
        bt.push(
          B('Ponerse', () => {
            player.spare.splice(i, 1);
            if (player.wear[C.s]) player.spare.push({ k: 'clo', t: player.wear[C.s] });
            player.wear[C.s] = it.t;
          }),
        );
        bt.push(
          B(
            'Rasgar',
            () => {
              player.spare.splice(i, 1);
              player.bag.band += 2;
              noise(0.25, 2000, 0.06);
              say(`Rasgas ${C.n.toLowerCase()} y haces 2 vendas`, 1.4);
            },
            1,
          ),
        );
      } else {
        bt.push(
          B('Ponérsela', () => {
            player.spare.splice(i, 1);
            if (player.pack) player.spare.push({ k: 'pack', t: player.pack });
            player.pack = it.t;
          }),
        );
      }
      bt.push(
        B(
          'Tirar',
          () => {
            player.spare.splice(i, 1);
          },
          1,
        ),
      );
      row(itemName(it), itemDetail(it), bt);
    });
  }
  {
    const h = document.createElement('div');
    h.id = 'invE';
    h.textContent = `Construir · tienes ${player.bag.plank || 0} ${player.bag.plank === 1 ? 'tablón' : 'tablones'}${player.bag.ham ? '' : ' y te falta un martillo'}`;
    L.appendChild(h);
    for (const k in BUILDABLES) {
      const b = BUILDABLES[k];
      row(b.n, `${b.cost} ${b.cost === 1 ? 'tablón' : 'tablones'}${b.ham ? ' + martillo' : ''} · ${b.d0}`, [
        B(
          'Construir',
          () => {
            closeInventory();
            startBuild(k);
          },
          !(player.bag.plank >= b.cost && (!b.ham || player.bag.ham)),
        ),
      ]);
    }
    const nd = nearDoor();
    if (nd && !nd.open && !nd.broken && nd.bar < 2) {
      row('Atrancar la puerta', '2 tablones + martillo · la puerta aguanta mucho más', [B('Atrancar', () => barricadeDoor(nd))]);
    }
  }
  {
    const h = document.createElement('div');
    h.id = 'invE';
    h.textContent = 'Habilidades: suben con el uso';
    L.appendChild(h);
    for (const k in SKILL_NAMES) {
      const n = skillLevel(k);
      const x = player.sk[k];
      const nx = XP_LEVELS[n];
      row(`${SKILL_NAMES[k]} · nivel ${n}`, nx ? `${Math.floor(x)} / ${nx} de experiencia` : 'Nivel máximo', []);
    }
  }
  if (player.keys.length) row(`Llaves de coche × ${player.keys.length}`, 'Los coches que abren salen en azul en el minimapa', []);
  if (!L.children.length) {
    const e = document.createElement('div');
    e.id = 'invE';
    e.textContent = 'La mochila está vacía. Registra cajas para encontrar cosas.';
    L.appendChild(e);
  }
}
