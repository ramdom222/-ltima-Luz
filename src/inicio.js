// Bucle principal y arranque. Va el último.
let rawDt = 0;
function loop(now) {
  rawDt = (now - last) / 1000;
  const dt = Math.max(0, Math.min(0.05, rawDt));
  last = now;
  if (state === 'play') {
    update(dt);
  } else if (state === 'sleep') {
    sleepTick(dt);
    updateParticles(dt);
  } else if (state === 'menu') {
    player.yaw += dt * 0.08;
    time += dt;
    updateZombies(dt, false);
  }
  updateParticles(dt);
  render(dt);
  requestAnimationFrame(loop);
}
if (location.hash === '#prueba') {
  window.UL = {
    get P() {
      return player;
    },
    get OW() {
      return openWorld;
    },
    get zs() {
      return zombies;
    },
    get SV() {
      return survival;
    },
    get L() {
      return layout;
    },
    get cars() {
      return cars;
    },
    get doors() {
      return doors;
    },
    get crates() {
      return crates;
    },
    get obs() {
      return obstacles;
    },
    get builds() {
      return builds;
    },
    get state() {
      return state;
    },
    gy: groundY,
    R: renderer,
    cam,
    K: keys,
    launchSurv: launchSurvival,
    use,
    enterCar,
    setGun,
    shoot,
    addZombie,
    saveGame,
    readSaves,
    openMap,
    closeMap,
    createBuild,
    goMenu,
    randomLayout,
    update,
    render,
    set last(v) {
      last = v;
    },
  };
}
buildWorld(CLASSIC);
player = newPlayer(0, 2);
zombies = [];
pickups = [];
reset(false);
state = 'menu';
msgT = 0;
toSpawn = 0;
// a few zombies wander in the menu backdrop
for (let i = 0; i < 4; i++) {
  const z = spawnZombie();
  const p = spot(9 + i * 3);
  z.x = p.x;
  z.z = p.z;
}
setMode(mode, false);
firstTime = !storage.get('ultimaLuzTut', '1');
showOverlay('menu');
requestAnimationFrame(loop);
