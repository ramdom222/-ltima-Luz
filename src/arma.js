// El arma en la mano, partículas y sangre.
// ---------- view-model gun ----------
const gun = new T.Group();
cam.add(gun);
const gunMats = {
  dark: new T.MeshPhongMaterial({ color: 0x1d1d1f }),
  wood: new T.MeshPhongMaterial({ color: 0x6b4a2a }),
  skin: new T.MeshPhongMaterial({ color: 0xd8b48c }),
};
gunMats.metal = new T.MeshPhongMaterial({ color: 0x9aa0a6, shininess: 60 });
gunMats.slide = new T.MeshPhongMaterial({ color: 0x2a2c30, specular: 0x555555, shininess: 50 });
gunMats.grip = new T.MeshPhongMaterial({ color: 0x3a2e26 });
gunMats.sleeve = new T.MeshPhongMaterial({ color: 0x3a4a5a });
const gunModels = [0, 1, 2, 3].map(i => {
  const g = new T.Group();
  const add = (w, h, d, m, x, y, z) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    g.add(b);
  };
  if (i === 0) {
    add(0.062, 0.05, 0.3, gunMats.slide, 0, 0.025, -0.1);
    add(0.056, 0.04, 0.26, gunMats.dark, 0, -0.02, -0.09);
    add(0.02, 0.02, 0.04, gunMats.metal, 0, 0.03, -0.265);
    add(0.012, 0.02, 0.012, gunMats.dark, 0, 0.058, -0.24);
    add(0.04, 0.02, 0.012, gunMats.dark, 0, 0.058, 0.035);
    const gr = new T.Mesh(new T.BoxGeometry(0.054, 0.16, 0.075), gunMats.grip);
    gr.position.set(0, -0.1, 0.01);
    gr.rotation.x = 0.25;
    g.add(gr);
    add(0.012, 0.04, 0.05, gunMats.dark, 0, -0.055, -0.05);
    add(0.05, 0.012, 0.06, gunMats.dark, 0, -0.08, -0.06);
    for (let k = 0; k < 5; k++) add(0.064, 0.035, 0.006, gunMats.dark, 0, 0.03, 0.0 + k * 0.011);
  }
  if (i === 1) {
    add(0.045, 0.045, 0.66, gunMats.dark, 0, 0.025, -0.28);
    add(0.04, 0.04, 0.5, gunMats.dark, 0, -0.022, -0.22);
    add(0.07, 0.06, 0.2, gunMats.wood, 0, -0.025, -0.26);
    add(0.07, 0.08, 0.16, gunMats.metal, 0, 0, 0.0);
    const st = new T.Mesh(new T.BoxGeometry(0.07, 0.1, 0.3), gunMats.wood);
    st.position.set(0, -0.05, 0.22);
    st.rotation.x = -0.12;
    g.add(st);
    add(0.012, 0.02, 0.012, gunMats.metal, 0, 0.055, -0.58);
  }
  if (i === 2) {
    add(0.07, 0.09, 0.36, gunMats.dark, 0, 0, -0.12);
    add(0.04, 0.04, 0.14, gunMats.metal, 0, 0.01, -0.36);
    add(0.035, 0.2, 0.06, gunMats.dark, 0, -0.14, -0.14);
    add(0.05, 0.12, 0.07, gunMats.grip, 0, -0.1, 0.03);
    add(0.02, 0.04, 0.18, gunMats.dark, 0, 0.065, -0.12);
    add(0.05, 0.05, 0.18, gunMats.dark, 0, -0.01, 0.15);
    add(0.012, 0.03, 0.012, gunMats.metal, 0, 0.06, -0.27);
  }
  if (i === 3) {
    const ub = new T.BoxGeometry(1, 1, 1);
    g.userData.h = new T.Mesh(ub, gunMats.wood);
    g.userData.k = new T.Mesh(ub, gunMats.metal);
    g.add(g.userData.h, g.userData.k);
  }
  add(0.08, 0.07, 0.12, gunMats.skin, 0, -0.1, 0.06);
  add(0.11, 0.11, 0.2, gunMats.sleeve, 0, -0.12, 0.2);
  g.visible = false;
  gun.add(g);
  return g;
});
gun.position.set(0.22, -0.2, -0.42);
gun.scale.setScalar(0.8);
const flashMesh = new T.Mesh(new T.SphereGeometry(0.05, 6, 6), new T.MeshBasicMaterial({ color: 0xffe7a0 }));
flashMesh.visible = false;
gun.add(flashMesh);

// ---------- pools: particles, blood ----------
const partGeo = new T.BoxGeometry(0.05, 0.05, 0.05);
const parts = [];
const particleMats = {};
function spawnPart(p, col, n, spd = 3) {
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(partGeo, particleMats[col] || (particleMats[col] = new T.MeshBasicMaterial({ color: col })));
    m.position.copy(p);
    scene.add(m);
    parts.push({
      m,
      g: groundY(p.x, p.z) + 0.02,
      v: new T.Vector3((Math.random() - 0.5) * spd, Math.random() * spd * 0.8, (Math.random() - 0.5) * spd),
      life: 0.5 + Math.random() * 0.3,
    });
  }
}
const bloodGeo = new T.CircleGeometry(0.5, 10);
const bloods = [];
function blood(x, z, s = 1) {
  const m = new T.Mesh(
    bloodGeo,
    new T.MeshBasicMaterial({ color: 0x4a0a08, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x + (Math.random() - 0.5) * 0.4, 0.012 + bloods.length * 0.0001, z + (Math.random() - 0.5) * 0.4);
  m.scale.setScalar(s * (0.6 + Math.random() * 0.7));
  if (openWorld) {
    const X = m.position.x;
    const Z = m.position.z;
    const y = groundY(X, Z);
    const n = new T.Vector3(groundY(X - 0.5, Z) - groundY(X + 0.5, Z), 1, groundY(X, Z - 0.5) - groundY(X, Z + 0.5)).normalize();
    m.position.y += y + 0.02;
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  }
  scene.add(m);
  bloods.push(m);
  if (bloods.length > 70) {
    const o = bloods.shift();
    scene.remove(o);
    o.material.dispose();
  }
}
