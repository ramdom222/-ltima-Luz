// Barricadas, camas, hogueras y cajas.
// ---------- build your shelter anywhere ----------
const BUILDABLES = {
  barr: { n: 'Barricada', d0: 'Bloquea el paso a los zombies', cost: 3, w: 2, d: 0.3, h: 1.6, hp: 150, ham: 1 },
  bed: { n: 'Cama improvisada', d0: 'Duermes mucho más seguro a su lado', cost: 3, w: 1.1, d: 2, h: 0.55, hp: 60, ham: 1 },
  box: { n: 'Caja de almacén', d0: 'Guarda cosas sin cargar con ellas', cost: 2, w: 1, d: 0.7, h: 0.8, hp: 80, ham: 1 },
  fire: {
    n: 'Hoguera',
    d0: 'Cocina y hierve agua; da luz, pero de noche atrae miradas',
    cost: 1,
    w: 0.9,
    d: 0.9,
    h: 0.4,
    hp: 40,
    ham: 0,
  },
};
let builds = [];
const ghost = new T.Mesh(
  new T.BoxGeometry(1, 1, 1),
  new T.MeshBasicMaterial({ color: 0x6fcf5a, transparent: true, opacity: 0.35, depthWrite: false }),
);
ghost.visible = false;
scene.add(ghost);
const fireLight = new T.PointLight(0xff8a3a, 0, 15, 1.6);
fireLight.position.set(0, -50, 0);
scene.add(fireLight);
const flameMat = new T.MeshBasicMaterial({ color: 0xff9a3a });
const stoneMat = new T.MeshPhongMaterial({ color: 0x5a5650 });
const clothMat = new T.MeshPhongMaterial({ color: 0x6a7a8a });
function buildDims(k, rot) {
  const B = BUILDABLES[k];
  return rot % 2 ? [B.d, B.w] : [B.w, B.d];
}
function startBuild(k) {
  const B = BUILDABLES[k];
  if (B.ham && !player.bag.ham) {
    say('Necesitas un martillo (búscalo en armarios y estanterías)', 1.8);
    return;
  }
  if ((player.bag.plank || 0) < B.cost) {
    say(`Necesitas ${B.cost} ${B.cost === 1 ? 'tablón' : 'tablones'}`, 1.4);
    return;
  }
  player.build = { k, rot: 0, ok: false };
  document.body.classList.add('build');
  $('buildHint').textContent = isMobile()
    ? `${B.n}: apunta y pulsa Colocar`
    : `${B.n} · Clic para colocar · R para girar · Esc para cancelar`;
  ghost.visible = true;
}
function endBuild() {
  player.build = null;
  ghost.visible = false;
  document.body.classList.remove('build');
}
function updateBuild() {
  const b = player.build;
  if (!b) return;
  const [w, d] = buildDims(b.k, b.rot);
  const h = BUILDABLES[b.k].h;
  const px = Math.round((player.x - Math.sin(player.yaw) * 2.3) * 4) / 4;
  const pz = Math.round((player.z - Math.cos(player.yaw) * 2.3) * 4) / 4;
  const x0 = px - w / 2;
  const z0 = pz - d / 2;
  b.ok =
    Math.abs(px) < mapW / 2 - 2 &&
    Math.abs(pz) < mapD / 2 - 2 &&
    !tooDeep(px, pz) &&
    !obstaclesNear(px, pz, 3).some(
      o => x0 < o.x + o.w - 0.02 && x0 + w > o.x + 0.02 && z0 < o.z + o.d - 0.02 && z0 + d > o.z + 0.02,
    ) &&
    !(player.x + player.r > x0 && player.x - player.r < x0 + w && player.z + player.r > z0 && player.z - player.r < z0 + d) &&
    !zombies.some(z => !z.dead && z.x > x0 - 0.4 && z.x < x0 + w + 0.4 && z.z > z0 - 0.4 && z.z < z0 + d + 0.4);
  b.x0 = x0;
  b.z0 = z0;
  ghost.position.set(px, groundY(px, pz) + h / 2, pz);
  ghost.scale.set(w, h, d);
  ghost.material.color.setHex(b.ok ? 0x6fcf5a : 0xe0483a);
}
function placeBuild() {
  const b = player.build;
  if (!b) return;
  if (!b.ok) {
    say('No cabe aquí', 0.9);
    return;
  }
  const B = BUILDABLES[b.k];
  if ((player.bag.plank || 0) < B.cost) {
    endBuild();
    return;
  }
  player.bag.plank -= B.cost;
  createBuild(b.k, b.x0, b.z0, b.rot, B.hp, null);
  noise(0.35, 900, 0.22);
  makeNoise(9);
  tone(200, 140, 0.15, 0.08, 'square');
  say(
    `${B.n} construida`
      .replace('Caja de almacén construida', 'Caja de almacén lista')
      .replace('Hoguera construida', 'Hoguera encendida'),
    1.4,
  );
  gainXp('fit', 2);
  endBuild();
}
function createBuild(k, x0, z0, rot, hp, extra) {
  const B = BUILDABLES[k];
  const [w, d] = buildDims(k, rot);
  const g = new T.Group();
  if (k === 'barr') {
    [[-B.w / 2 + 0.06], [B.w / 2 - 0.06]].forEach(q => {
      const m = new T.Mesh(boxGeo(0.12, B.h, 0.12), worldMats.plank);
      m.position.set(q[0], B.h / 2, 0);
      g.add(m);
    });
    [0.35, 0.8, 1.25].forEach((y, i) => {
      const m = new T.Mesh(boxGeo(B.w, 0.22, 0.07), worldMats.plank);
      m.position.set(0, y, i % 2 ? 0.05 : -0.05);
      m.rotation.z = (i - 1) * 0.05;
      g.add(m);
    });
  }
  if (k === 'bed') {
    const f = new T.Mesh(boxGeo(B.w, 0.3, B.d), worldMats.plank);
    f.position.y = 0.15;
    g.add(f);
    const mt = new T.Mesh(boxGeo(B.w - 0.1, 0.18, B.d - 0.1), clothMat);
    mt.position.y = 0.39;
    g.add(mt);
    const pl = new T.Mesh(boxGeo(B.w - 0.3, 0.12, 0.35), furnitureMats.nevera);
    pl.position.set(0, 0.53, -B.d / 2 + 0.3);
    g.add(pl);
  }
  if (k === 'box') {
    const m = new T.Mesh(boxGeo(B.w, B.h, B.d), worldMats.crate);
    m.position.y = B.h / 2;
    g.add(m);
  }
  let flame = null;
  if (k === 'fire') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283;
      const m = new T.Mesh(boxGeo(0.18, 0.16, 0.18), stoneMat);
      m.position.set(Math.cos(a) * 0.35, 0.08, Math.sin(a) * 0.35);
      g.add(m);
    }
    flame = new T.Mesh(new T.ConeGeometry(0.22, 0.6, 6), flameMat);
    flame.position.y = 0.35;
    g.add(flame);
    disposables.push(flame.geometry);
  }
  g.position.set(x0 + w / 2, groundY(x0 + w / 2, z0 + d / 2), z0 + d / 2);
  g.rotation.y = rot % 2 ? Math.PI / 2 : 0;
  world.add(g);
  const o = {
    x: x0,
    z: z0,
    w,
    d,
    h: B.h,
    y0: groundY(x0 + w / 2, z0 + d / 2),
    t: 'build',
    k,
    rot,
    hp,
    m: g,
    flame,
    stash:
      k === 'box'
        ? Object.assign(
            {
              food: 0,
              water: 0,
              emp: 0,
              med: 0,
              band: 0,
              abx: 0,
              gas: 0,
              plank: 0,
              stove: 0,
              seed: 0,
              dirty: 0,
              veg: 0,
              stew: 0,
              mels: [],
            },
            (extra && extra.s) || {},
          )
        : null,
    burn: k === 'fire' ? (extra && extra.b != null ? extra.b : DAY_LENGTH * 0.5) : 0,
  };
  if (o.stash && !Array.isArray(o.stash.mels)) o.stash.mels = [];
  if (flame) flame.visible = o.burn > 0;
  obstacles.push(o);
  builds.push(o);
  updateCarObstacle(o);
  return o;
}
function destroyBuild(o) {
  world.remove(o.m);
  const i = obstacles.indexOf(o);
  if (i >= 0) obstacles.splice(i, 1);
  builds.splice(builds.indexOf(o), 1);
  updateCarObstacle(o);
  if (Math.hypot(o.x - player.x, o.z - player.z) < 25) {
    noise(0.5, 260, 0.3);
    say(`¡Han destrozado tu ${BUILDABLES[o.k].n.toLowerCase()}!`, 1.8);
  }
}
function nearBuild() {
  return nearest(builds, 1.8, distToBox);
}
function nearFire() {
  return builds.some(o => o.k === 'fire' && o.burn > 0 && Math.hypot(o.x + o.w / 2 - player.x, o.z + o.d / 2 - player.z) < 3);
}
function hasHeat() {
  return player.bag.stove || nearFire();
}
function useBuild(o) {
  if (o.k === 'box') {
    openStash(o);
    return;
  }
  if (o.k === 'bed') {
    trySleep();
    return;
  }
  if (o.k === 'fire') {
    if (o.burn > 0) {
      say('La hoguera arde. Abre la mochila para cocinar o hervir agua', 1.8);
    } else if ((player.bag.plank || 0) > 0) {
      player.bag.plank--;
      o.burn = DAY_LENGTH * 0.5;
      o.flame.visible = true;
      say('Reavivas la hoguera', 1.2);
    } else {
      say('Se ha apagado. Necesitas un tablón para reavivarla', 1.6);
    }
    return;
  }
  if (o.k === 'barr') {
    player.bag.plank = (player.bag.plank || 0) + 2;
    destroyBuild(o);
    say('Desmontas la barricada y recuperas 2 tablones', 1.6);
  }
}
function buildTick(gs, dt) {
  let near = null;
  let nd = 30;
  for (const o of builds) {
    if (o.k !== 'fire') continue;
    if (o.burn > 0) {
      o.burn -= gs;
      if (o.burn <= 0) {
        o.burn = 0;
        o.flame.visible = false;
      } else {
        o.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
        const d = Math.hypot(o.x - player.x, o.z - player.z);
        if (d < nd) {
          nd = d;
          near = o;
        }
      }
    }
  }
  if (near) {
    fireLight.position.set(near.x + near.w / 2, 0.9 + (near.y0 || 0), near.z + near.d / 2);
    fireLight.intensity = 1.4 + Math.random() * 0.5;
    if (nightness() > 0.4 && Math.random() < dt * 0.15) {
      for (const z of zombies) {
        if (!z.dead && !z.chase && Math.hypot(z.x - near.x, z.z - near.z) < 26) {
          z.tx = near.x;
          z.tz = near.z;
          z.inv = 1;
        }
      }
    }
  } else {
    fireLight.intensity = 0;
  }
}
function barricadeDoor(o) {
  if (!player.bag.ham) {
    say('Necesitas un martillo', 1.2);
    return;
  }
  if (o.open || o.broken) {
    say('Cierra antes la puerta', 1.2);
    return;
  }
  if (o.bar >= 2) {
    say('Ya está atrancada del todo', 1);
    return;
  }
  if ((player.bag.plank || 0) < 2) {
    say('Necesitas 2 tablones', 1.2);
    return;
  }
  player.bag.plank -= 2;
  o.bar++;
  o.hp += 60;
  o.bars.forEach((b, i) => (b.visible = i < o.bar));
  noise(0.4, 900, 0.25);
  makeNoise(9);
  say(`Atrancas la puerta (${o.bar}/2)`, 1.4);
}
let openedStash = null;
function openStash(c) {
  if (state !== 'play') return;
  openedStash = c;
  showPanel('stash', 'Caja de almacén');
}
function renderStash() {
  const c = openedStash;
  const L = $('invL');
  L.textContent = '';
  $('invW').textContent = `Tu mochila: ${carriedWeight().toFixed(1)} / ${carryCapacity()} kg`;
  $('invW').classList.toggle('heavy', carriedWeight() > carryCapacity());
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
  let any = false;
  for (const [k, n] of STASH_ITEMS) {
    const a = player.bag[k] || 0;
    const b = c.stash[k] || 0;
    if (!a && !b) continue;
    any = true;
    row(n, `Llevas ${a} · en la caja ${b}`, [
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
  player.mels.forEach((m, i) => {
    any = true;
    row(MELEE[m.t].n, `En tu mochila · desgaste ${m.dur}/${MELEE[m.t].max}`, [
      B('Guardar', () => {
        c.stash.mels.push(player.mels.splice(i, 1)[0]);
        if (player.meq === i) player.meq = -1;
        else if (player.meq > i) player.meq--;
        setMelModel();
        if (player.w === 3) setGun(3);
      }),
    ]);
  });
  c.stash.mels.forEach((m, i) => {
    any = true;
    row(MELEE[m.t].n, `En la caja · desgaste ${m.dur}/${MELEE[m.t].max}`, [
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
    ]);
  });
  if (!any) {
    const e = document.createElement('div');
    e.id = 'invE';
    e.textContent = 'La caja está vacía y no llevas nada que guardar.';
    L.appendChild(e);
  }
}
