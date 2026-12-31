// El autobús.
// ---------- the bus: drive it, sleep in it, keep your things in it ----------
const STASH_ITEMS = [
  ['food', 'Comida'],
  ['water', 'Botellas de agua'],
  ['emp', 'Botellas vacías'],
  ['med', 'Botiquines'],
  ['band', 'Vendas'],
  ['abx', 'Antibióticos'],
  ['gas', 'Bidones de gasolina'],
  ['plank', 'Tablones'],
  ['stove', 'Hornillo de camping'],
  ['seed', 'Semillas'],
  ['dirty', 'Agua sin tratar'],
  ['veg', 'Verduras'],
  ['stew', 'Guisos'],
];
function openBus(c) {
  if (state !== 'play') return;
  openedBus = c;
  showPanel('bus', 'Autobús');
}
function barricade(c) {
  if ((player.bag.plank || 0) < 2) {
    say('Necesitas 2 tablones', 1.2);
    return;
  }
  if (c.bar >= 3) return;
  player.bag.plank -= 2;
  c.bar++;
  c.planks.forEach((pg, i) => (pg.visible = i < c.bar));
  noise(0.4, 900, 0.25);
  makeNoise(9);
  say(`Refuerzas las ventanas (${c.bar}/3)`, 1.4);
}
function renderBus() {
  const c = openedBus;
  const L = $('invL');
  L.textContent = '';
  $('invW').textContent =
    `Estado ${Math.max(0, Math.ceil((c.hp / c.hpMax) * 100))} % · Gasolina ${Math.ceil(c.fuel)} % · Ventanas ${c.bar}/3`;
  $('invW').classList.remove('heavy');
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
      if (state === 'inv') renderInventory();
    });
  row(
    'Conducir',
    c.dead ? 'Está destrozado' : 'Ponte al volante',
    c.dead
      ? []
      : [
          B('Al volante', () => {
            closeInventory();
            enterCar(c);
          }),
        ],
  );
  row(
    'Dormir',
    player.tired < 30
      ? 'Todavía no tienes sueño'
      : `Aquí dentro es mucho más seguro${c.bar ? '' : ', y más con las ventanas reforzadas'}`,
    [
      B('Dormir', () => {
        closeInventory();
        trySleep(c);
      }),
    ],
  );
  row(
    'Reforzar ventanas',
    c.bar >= 3
      ? 'Ya están reforzadas del todo'
      : `Cada nivel usa 2 tablones (tienes ${player.bag.plank || 0}). Protege el autobús y tu sueño`,
    c.bar < 3 ? [B('Reforzar', () => barricade(c))] : [],
  );
  const h = document.createElement('div');
  h.id = 'invE';
  h.textContent = 'Almacén: lo que guardes aquí no pesa en tu mochila';
  L.appendChild(h);
  for (const [k, n] of STASH_ITEMS) {
    const a = player.bag[k] || 0;
    const b = c.stash[k] || 0;
    if (!a && !b) continue;
    row(n, `Llevas ${a} · en el autobús ${b}`, [
      ...(a
        ? [
            B('Guardar', () => {
              player.bag[k]--;
              c.stash[k] = (c.stash[k] || 0) + 1;
            }),
          ]
        : []),
      ...(b
        ? [
            B(
              'Sacar',
              () => {
                c.stash[k]--;
                player.bag[k] = (player.bag[k] || 0) + 1;
              },
              1,
            ),
          ]
        : []),
    ]);
  }
  player.mels.forEach((m, i) =>
    row(MELEE[m.t].n, `En tu mochila · desgaste ${m.dur}/${MELEE[m.t].max}`, [
      B('Guardar', () => {
        c.stash.mels.push(player.mels.splice(i, 1)[0]);
        if (player.meq === i) player.meq = -1;
        else if (player.meq > i) player.meq--;
        setMelModel();
        if (player.w === 3) setGun(3);
      }),
    ]),
  );
  c.stash.mels.forEach((m, i) =>
    row(MELEE[m.t].n, `En el autobús · desgaste ${m.dur}/${MELEE[m.t].max}`, [
      B(
        'Sacar',
        () => {
          player.mels.push(c.stash.mels.splice(i, 1)[0]);
          if (player.meq < 0) {
            player.meq = player.mels.length - 1;
            setMelModel();
          }
        },
        1,
      ),
    ]),
  );
}
