// Cuerpo de los zombis.
// ---------- zombies ----------
function removeZombie(z) {
  scene.remove(z.m.g);
  z.m.mats.forEach(m => m.dispose());
  z.m.eye.dispose();
}
const zombieMats = {
  mouth: new T.MeshBasicMaterial({ color: 0x1a0806 }),
  blood: new T.MeshPhongMaterial({ color: 0x5a0e0a }),
  shoe: new T.MeshPhongMaterial({ color: 0x1a1614 }),
  belt: new T.MeshPhongMaterial({ color: 0x221c16 }),
  hair: [0x1a1410, 0x3a2a1a, 0x6a5a40, 0x2a2a2a, 0x8a8a84].map(c => new T.MeshPhongMaterial({ color: c })),
};
function makeZombie(t) {
  const d = ZOMBIE_TYPES[t];
  const s = d.s;
  const g = new T.Group();
  const SH = [d.col, d.col, 0x4a5a6a, 0x7a6a4a, 0x5a3a4a, 0x8a8a80, 0x3a4a3a, 0x6a2a2a, 0x2a3a5a];
  const PA = [0x26282c, 0x2a3448, 0x4a3e2c, 0x3a3a3a, 0x51483a];
  const body = new T.MeshPhongMaterial({ color: t === 'brute' ? d.col : SH[Math.floor(Math.random() * SH.length)] });
  const skin = new T.MeshPhongMaterial({
    color: new T.Color(d.skin).offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.08),
  });
  const pants = new T.MeshPhongMaterial({ color: PA[Math.floor(Math.random() * PA.length)] });
  const eye = new T.MeshBasicMaterial({ color: t === 'runner' ? 0xff7a3a : 0xff2a1e });
  const part = (w, h, dd, m, parent, x, y, z) => {
    const b = new T.Mesh(boxGeo(w, h, dd), m);
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };
  const pivot = (x, y, z) => {
    const p = new T.Group();
    p.position.set(x, y, z);
    g.add(p);
    return p;
  };
  const wid = t === 'runner' ? 0.85 : t === 'brute' ? 1.25 : 1;
  const lL = pivot(-0.13 * wid, 0.8, 0);
  const lR = pivot(0.13 * wid, 0.8, 0);
  part(0.22 * wid, 0.8, 0.22, pants, lL, 0, -0.4, 0);
  part(0.22 * wid, 0.8, 0.22, pants, lR, 0, -0.4, 0);
  part(0.55 * wid, 0.7, 0.3, body, g, 0, 1.15, 0);
  const aL = pivot(-0.36 * wid, 1.42, 0);
  const aR = pivot(0.36 * wid, 1.42, 0);
  part(0.15, 0.68, 0.15, skin, aL, 0, -0.34, 0);
  part(0.15, 0.68, 0.15, skin, aR, 0, -0.34, 0);
  const head = pivot(0, 1.5, 0);
  part(0.32, 0.34, 0.32, skin, head, 0, 0.18, 0);
  part(0.06, 0.05, 0.02, eye, head, -0.08, 0.22, 0.165);
  part(0.06, 0.05, 0.02, eye, head, 0.08, 0.22, 0.165);
  part(0.16, 0.05, 0.02, zombieMats.mouth, head, 0, 0.07, 0.163);
  part(0.34, 0.08, 0.34, zombieMats.hair[Math.floor(Math.random() * zombieMats.hair.length)], head, 0, 0.37, 0);
  if (Math.random() < 0.7) {
    part(
      0.2 + Math.random() * 0.15,
      0.15 + Math.random() * 0.2,
      0.02,
      zombieMats.blood,
      g,
      (Math.random() - 0.5) * 0.2,
      1.05 + Math.random() * 0.2,
      0.156,
    );
  }
  part(0.13, 0.13, 0.13, skin, aL, 0, -0.72, 0);
  part(0.13, 0.13, 0.13, skin, aR, 0, -0.72, 0);
  part(0.24 * wid, 0.08, 0.28, zombieMats.shoe, lL, 0, -0.8, 0.03);
  part(0.24 * wid, 0.08, 0.28, zombieMats.shoe, lR, 0, -0.8, 0.03);
  part(0.57 * wid, 0.1, 0.32, zombieMats.belt, g, 0, 0.82, 0);
  g.scale.setScalar(s);
  scene.add(g);
  return { g, lL, lR, aL, aR, head, mats: [body, skin, pants], eye };
}
