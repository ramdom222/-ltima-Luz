import * as THREE from '../three.module.min.js';
import { crearTexturas, ruido3D } from './texturas.js';
import { Tuberia, Espejo, instalarSombras, CERCA, LEJOS } from './render.js';
import { crearMateriales, crearPasillo, crearAscensor, uniMundo, ANCHO, ALTO, LARGO, HUECO } from './pasillo.js';
import { crearGeometrias, Persona, crearManoLinterna } from './personas.js';
import { Sonido } from './sonido.js';

const $ = i => document.getElementById(i), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), azar = (a, b) => a + Math.random() * (b - a), uno = a => a[Math.random() * a.length | 0], lerp = (a, b, t) => a + (b - a) * t;
const guarda = { lee(k, d) { try { return JSON.parse(localStorage.getItem('plantacero-' + k)) ?? d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem('plantacero-' + k, JSON.stringify(v)); } catch { /* sin almacenamiento se juega igual */ } } };
const TACTIL = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('tactil', TACTIL);
const url = new URLSearchParams(location.search);
const aj = { calidad: 'auto', brillo: 1, sens: 1, volumen: .8, suave: false, ...guarda.lee('ajustes', {}) };
const CAL = {
  alta: { msaa: 4, tex: 1, sombra: 20, mapa: 1536, niebla: 26, ao: 14, medio: .5, espejo: 768, dpr: 1.5, q: 1 },
  media: { msaa: 0, tex: .5, sombra: 12, mapa: 1024, niebla: 16, ao: 9, medio: .5, espejo: 512, dpr: 1.5, q: 1.3 },
  baja: { msaa: 0, tex: .35, sombra: 8, mapa: 768, niebla: 10, ao: 6, medio: .4, espejo: 256, dpr: .8, q: 1.6 } };
const cal = CAL[url.get('calidad') || (aj.calidad === 'auto' ? (TACTIL ? 'media' : 'alta') : aj.calidad)] || CAL.media;

const ANOMALIAS = {
  brillo: 'Sus ojos devolvían la luz, como los de un animal.', sonrisa: 'Tenía la boca demasiado ancha.', sinrostro: 'No tenía rostro.', brazos: 'Los brazos le llegaban a las rodillas.', gatea: 'Las personas no se mueven así.', cuello: 'Tenía el cuello demasiado largo.',
  negros: 'Tenía los ojos negros por completo.', alreves: 'Llevaba la cabeza girada hacia atrás.', espasmo: 'Su cuerpo daba tirones.', flota: 'No tocaba el suelo.', sombra: 'No tenía sombra ni reflejo en los charcos.' };
const FACIL = ['brillo', 'sonrisa', 'sinrostro', 'gatea', 'cuello'], MEDIO = ['brazos', 'negros', 'alreves', 'espasmo'], DIFICIL = ['flota', 'sombra', 'negros'];
const FRASES = ['Por favor, no cierre.', '¿Baja a la calle? Lléveme.', 'Gracias a Dios. Creía que no quedaba nadie.', 'Espere, ya casi estoy.', 'No mire atrás. Déjeme entrar, por favor.', 'Llevo horas esperando este ascensor.', 'Hay algo más en esta planta.', 'Me duele mucho. Ayúdeme a bajar.'];
const FRASES_RARAS = ['Déjame entrar. Déjame entrar. Déjame entrar.', 'Yo también soy una persona.', 'Qué calientes estáis ahí dentro.', 'Nací en este pasillo.', 'Por favor, no cierre.', 'Llevo horas esperando este ascensor.', 'Espere, ya casi estoy.'];
const SECCIONES = ['RECEPCIÓN', 'URGENCIAS', 'RADIOLOGÍA', 'LABORATORIO', 'PEDIATRÍA', 'MATERNIDAD', 'CARDIOLOGÍA', 'QUIRÓFANOS', 'REANIMACIÓN', 'TRAUMATOLOGÍA', 'NEUROLOGÍA', 'ONCOLOGÍA', 'PSIQUIATRÍA', 'QUEMADOS', 'AISLAMIENTO', 'CUARENTENA', 'GERIATRÍA', 'ARCHIVO', 'MORGUE', 'ESTERILIZACIÓN', 'AZOTEA'];
const MODOS = { normal: { plantas: 15, humanos: 12, anomalias: 8, meta: 8, vidas: 3, espera: 7 }, pesadilla: { plantas: 20, humanos: 15, anomalias: 13, meta: 11, vidas: 2, espera: 4.5 } };

// ---------- escena ----------
const lienzo = $('escena'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('estadoCarga').textContent = 'Este navegador no puede mostrar gráficos 3D (WebGL 2). Prueba con otro navegador o actualízalo.'; throw e; }
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
instalarSombras(cal.sombra);
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .04, 60); escena.background = new THREE.Color(0); cam.rotation.order = 'YXZ'; cam.layers.enable(1); escena.add(cam);
const ruido = ruido3D(); uniMundo.tRuido.value = ruido;
const tub = new Tuberia(renderer, ruido, cal), espejo = new Espejo(cal.espejo); uniMundo.tReflejo.value = espejo.rt.texture; uniMundo.uMatRef.value = espejo.matriz;
// la linterna: un foco con el dibujo irregular de una bombilla de verdad
const COS = [Math.cos(.66), Math.cos(.12)], foco = new THREE.SpotLight(0xffead0, 0, 34, .66, .5, 1.6); foco.castShadow = true; foco.shadow.mapSize.set(cal.mapa, cal.mapa); foco.shadow.camera.near = CERCA; foco.shadow.camera.far = LEJOS; foco.shadow.bias = -.00025; foco.shadow.normalBias = .012; foco.shadow.radius = 2.6; foco.shadow.camera.layers.enable(1);
{ const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), d = g.createRadialGradient(256, 256, 0, 256, 256, 256); for (const [p, v] of [[0, .84], [.16, .82], [.30, .68], [.46, .50], [.64, .36], [.80, .27], [.86, .31], [.93, .14], [1, 0]]) d.addColorStop(p, `rgb(${v * 255},${v * 250},${v * 240})`); g.fillStyle = d; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 40; i++) { const r = 20 + Math.random() * 200; g.strokeStyle = `rgba(150,140,130,${Math.random() * .22})`; g.lineWidth = 1 + Math.random() * 6; g.beginPath(); g.arc(256 + azar(-6, 6), 256 + azar(-6, 6), r, Math.random() * 6, Math.random() * 6 + 2); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; foco.map = t; }
escena.add(foco, foco.target); const rebote = new THREE.PointLight(0xffd9b0, 0, 9, 1.35), luzFlu = new THREE.PointLight(0xc4ebff, 0, 13, 1.7), luzRoja = new THREE.PointLight(0xff2a14, .10, 1.7, 1.6), luzMano = new THREE.PointLight(0xffdcb4, 0, 3.2, 1.1), base = new THREE.HemisphereLight(0x6f8a94, 0x2a241c, .10); escena.add(rebote, luzFlu, luzRoja, luzMano, base);
const son = new Sonido(); let pas, asc, gente = [], manoL, polvo, pilaM;

// ---------- estado ----------
const J = { modo: 'carga', planta: 15, vidas: 3, salvados: 0, bateria: 1, luz: true, fase: '', t: 0, visitas: [], plan: [], vistas: [], choques: [], golpe: 0, negro: 1, temblor: 0 };
const yo = { x: .05, z: 1.35, vx: 0, vz: 0, yaw: 0, pit: -.03, paso: 0, alt: 1.62 }, haz = { yaw: 0, pit: 0 }, tecla = {}, ent = { jx: 0, jy: 0 };
let flu = 0, fluT = 0, fluM = 1, tiempo = 0, escalaD = TACTIL && !url.has('fijo') ? .85 : 1, atq = null, tGota = 2, tLat = 0, bloqueo = false;

const pantalla = (n, llam = 0) => asc.matPant.userData.pinta((g, w, h) => { g.fillStyle = '#0a0502'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9a2e'; g.textAlign = 'center'; g.font = '700 128px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(String(n), w / 2, 112); g.font = '600 26px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillStyle = '#c86a1a'; g.fillText(llam === 1 ? '1 LLAMADA' : llam ? llam + ' LLAMADAS' : 'SIN LLAMADAS', w / 2, 146); });
function vistePlanta(n) {
  const v = n % pas.variantes.length; pas.variantes.forEach((g, i) => g.visible = i === v); J.choques = pas.choques[v]; uniMundo.uSemilla.value.set(n * 3.17 % 7, 0, n * 5.31 % 11); uniMundo.uAgua.value = [.115, .15, .08, .13][n % 4];
  const T = [[1, 1, 1], [.88, .98, 1.02], [1.04, .97, .84], [.86, 1.02, .92], [1.02, .88, .84]][n % 5]; uniMundo.uTinte.value.setRGB(...T);
  pas.cartel.userData.pinta((g, w, h) => { g.fillStyle = '#143b33'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5d8c8'; g.font = '700 118px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'left'; g.fillText(String(n), 26, 121); g.fillRect(160, 26, 4, h - 52); g.font = '600 66px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillText(SECCIONES[n] || 'SALAS', 192, 78, 550); g.font = '500 38px "Barlow Condensed",Arial Narrow,sans-serif'; g.fillStyle = '#8fa79a'; g.fillText('Salas 1 a 11', 192, 126); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(30,20,8,${Math.random() * .3})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, Math.random() * 70, Math.random() * 26, Math.random() * 3, 0, 7); g.fill(); } });
  fluM = [1, .4, .7, 1.4][n % 4];
}
const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function aspecto(anomalia) { const cara = Math.random() < .5 ? 0 : 1; return { ropa: uno(['paciente', 'paciente', 'medico', 'enfermero', 'visita']), cara, pelo: cara, piel: Math.random() * 5 | 0, iris: Math.random() * 4 | 0, tonoPelo: Math.random() * 4 | 0, tono: Math.random() * 4 | 0, alto: cara ? azar(.92, .98) : azar(.98, 1.06), encorvado: Math.random() < .3 ? azar(.4, 1) : 0, cojo: Math.random() < .3, herido: Math.random() < .28, fase: Math.random() * 6, anomalia }; }
function creaPlan(m) { // reparte las visitas: las primeras plantas enseñan, las últimas engañan
  const N = m.plantas, plan = Array.from({ length: N }, () => []); const cola = barajar([...Array(m.humanos - 1).fill(''), ...Array(m.anomalias).fill('x')]); let i = 0; plan[0].push('');
  if (cola[0] !== 'x') { const k = cola.indexOf('x');[cola[0], cola[k]] = [cola[k], cola[0]]; } const huecos = barajar([...Array(N - 3).keys()].map(k => k + 3)); const dobles = new Set(huecos.slice(0, m.humanos + m.anomalias - N + 1)), vacia = huecos[huecos.length - 1];
  for (let p = 1; p < N; p++) { if (p === vacia) continue; const n = dobles.has(p) ? 2 : 1; for (let k = 0; k < n && i < cola.length; k++) plan[p].push(cola[i++]); } while (i < cola.length) { const p = plan.findIndex((v, q) => q > 2 && v.length < 2); plan[p < 0 ? N - 1 : p].push(cola[i++]); }
  let ult = ''; return plan.map((v, p) => v.map(q => { if (!q) return ''; const s = p / N, g = s < .3 ? FACIL : s < .6 ? [...FACIL, ...MEDIO] : [...MEDIO, ...DIFICIL, 'brillo']; let a; do a = uno(g); while (a === ult); ult = a; return a; }));
}

// ---------- partida ----------
function empezar(modo) {
  son.arranca(); J.explora = modo === 'explorar'; J.m = MODOS[modo] || MODOS.normal; J.nombre = modo; Object.assign(J, { planta: J.explora ? 12 : J.m.plantas, vidas: J.m.vidas, salvados: 0, perdidos: 0, frenadas: 0, vistas: [], bateria: 1, luz: true, golpe: 0, modo: 'juego', i: 0 }); J.plan = J.explora ? [] : creaPlan(J.m); atq = null;
  Object.assign(yo, { x: .05, z: 1.35, yaw: 0, pit: -.03, vx: 0, vz: 0 }); gente.forEach(p => p.raiz.visible = false); J.visitas = []; $('menu').hidden = $('fin').hidden = $('pausa').hidden = true; $('hud').hidden = false; document.body.classList.toggle('explora', J.explora); fijaRaton(); hud(); llegar();
  if (J.explora) aviso('Pasea sin peligro. Aquí no viene nadie.', 5); else if (!guarda.lee('visto', false)) { aviso(TACTIL ? 'Alumbra a quien se acerque. Si es una persona, déjala entrar. Si no lo es, pulsa Cerrar. Con Acercar le ves la cara.' : 'Alumbra a quien se acerque. Si es una persona, déjala entrar. Si no lo es, pulsa el botón rojo o la E. Con la Q le ves la cara de cerca.', 9); guarda.pon('visto', true); }
}
function llegar() {
  J.fase = 'abre'; J.t = 0; vistePlanta(J.planta); const v = J.explora ? [] : [...J.plan[J.i] || []].sort((a, b) => !!a - !!b); /* si coinciden, la persona llega antes */ J.visitas = v.map((a, i) => { const p = gente[i], c = aspecto(a); p.configura(c); p.raiz.visible = false; return { p, a, c, x: azar(-.5, .5), z: azar(-24, -17) - i * 5, est: 'lejos', t: azar(.5, 2.5) + i * azar(5, 9), v: a === 'gatea' ? 1.75 : a === 'flota' ? .95 : c.cojo ? .85 : azar(1.05, 1.4), pt: 0 }; });
  pantalla(J.planta, v.length); asc.testigos.forEach((m, i) => m.emissiveIntensity = i < J.salvados % 11 ? 1.4 : 0); son.viaje(false); son.timbre(); setTimeout(() => son.puerta(), 500);
  const hay = !J.explora && (J.bateria < .45 || Math.random() < .35); pilaM.visible = hay; if (hay) { pilaM.position.set(azar(-1, 1), .03, azar(-7.5, -2.4)); for (const [x, z, w, l] of J.choques) if (Math.abs(pilaM.position.x - x) < w + .1 && Math.abs(pilaM.position.z - z) < l + .1) pilaM.position.x = -Math.sign(x) * .5; } hud();
}
function cerrar() { if (J.modo !== 'juego' || J.fase !== 'abierto' || atq) return; if (yo.z < .3) { aviso('Vuelve al ascensor para cerrar.', 2); return; } J.fase = 'cierra'; J.t = 0; son.boton(); son.puerta(); asc.boton.position.z = .012; setTimeout(() => asc.boton.position.z = .025, 220); }
function cerrada() {
  J.fase = 'viaje'; J.t = 0; son.viaje(true); let txt = ''; const dentro = J.visitas.filter(v => v.a && v.z > .1); if (dentro.length) { ataca(dentro[0]); return; }
  for (const v of J.visitas) { if (v.est === 'dentro' || v.salvo) continue; if (v.a) { J.frenadas++; if (v.visto) { txt = 'Bien cerrado. ' + ANOMALIAS[v.a]; if (!J.vistas.includes(v.a)) J.vistas.push(v.a); } } else { J.perdidos++; txt = v.visto ? 'Era una persona. La has dejado atrás.' : txt || 'Has cerrado antes de que llegara alguien.'; if (v.visto) son.mal(); } v.p.raiz.visible = v.z > .1; } if (txt) aviso(txt, 4.2);
}
function ataca(v) { if (atq) return; atq = { v, t: 0 }; son.grito(); J.golpe = aj.suave ? .25 : 1; J.temblor = aj.suave ? .2 : 1; navigator.vibrate?.(aj.suave ? 60 : [80, 40, 260]); if (!J.vistas.includes(v.a)) J.vistas.push(v.a); v.p.raiz.visible = true; }
function trasAtaque() { const v = atq.v; atq = null; J.vidas--; v.p.raiz.visible = false; J.visitas.forEach(q => { q.p.raiz.visible = false; if (!q.a && !q.salvo) J.perdidos++; }); J.visitas = []; Object.assign(yo, { x: .05, z: 1.35, yaw: 0, pit: 0 }); asc.abre(0); J.negro = 1; hud(); if (J.vidas <= 0) { terminar(false, 'No has salido del hospital', ANOMALIAS[v.a]); return; } J.fase = 'viaje'; J.t = 0; son.viaje(true); aviso(ANOMALIAS[v.a] + (J.vidas === 1 ? ' Te queda una vida.' : ` Te quedan ${J.vidas} vidas.`), 5); }
function siguiente() { J.i++; J.planta--; if (J.explora) { if (J.planta < 1) J.planta = 15; llegar(); return; } if (J.i >= J.m.plantas) { const ok = J.salvados >= J.m.meta; terminar(ok, ok ? 'Habéis llegado a la planta cero' : 'La puerta de abajo no se abre', ok ? 'Las puertas se abren y entra la luz de la calle.' : `Hacían falta ${J.m.meta} personas y has traído ${J.salvados}.`); return; } llegar(); }
function terminar(ok, tit, sub) { J.modo = 'fin'; son.viaje(false); if (ok) { son.salvado(); } document.exitPointerLock?.(); $('hud').hidden = true; $('fin').hidden = false; $('finTit').textContent = tit; $('finSub').textContent = sub; $('finDatos').replaceChildren(...[['Personas a salvo', J.salvados], ['Personas que dejaste atrás', J.perdidos], ['Anomalías que no entraron', J.frenadas]].map(([a, b]) => { const d = document.createElement('div'); const n = document.createElement('b'), s = document.createElement('span'); n.textContent = b; s.textContent = a; d.append(n, s); return d; })); const r = guarda.lee('record', {}); if (J.salvados > (r[J.nombre] || 0)) { r[J.nombre] = J.salvados; guarda.pon('record', r); } $('otra').focus(); }
function salva(v) { v.salvo = true; J.salvados++; son.salvado(); hud(); }

let tAv = 0; function aviso(t, s = 3) { $('aviso').textContent = t; $('aviso').classList.add('ve'); tAv = s; }
let tSub = 0; function habla(t, s = 3.4) { $('sub').textContent = t; $('sub').classList.add('ve'); tSub = s; }
function hud() { $('vidas').replaceChildren(...Array.from({ length: J.m?.vidas || 3 }, (_, i) => { const s = document.createElement('i'); s.className = i < J.vidas ? 'v' : ''; return s; })); $('vidas').setAttribute('aria-label', J.vidas + ' vidas'); $('planta').textContent = J.planta; $('salv').textContent = J.salvados + ' / ' + (J.m?.meta || 8); }

function visitas(dt) {
  const L = foco.position, D = new THREE.Vector3().subVectors(foco.target.position, L).normalize(), q = new THREE.Vector3();
  for (const v of J.visitas) {
    if (atq?.v === v || J.fase === 'viaje' && !v.salvo) continue; const p = v.p, r = p.raiz; let vel = 0, mira = 0; v.t -= dt;
    q.set(v.x, 1.4, v.z).sub(L); const d = q.length(), luz = J.luz && J.bateria > .02 ? cl((q.dot(D) / d - .90) * 14) * cl(1.35 - d / 16) : 0; if (luz > .25) v.visto = true;
    if (v.est === 'lejos') { if (v.t < 0 && J.fase === 'abierto') { v.est = 'anda'; r.visible = true; } }
    else if (v.est === 'anda') { vel = v.v; const meta = v.a === 'gatea' ? .2 : -.72; for (const [cx, cz, w, l] of J.choques) if (v.z < cz + l + .3 && v.z > cz - l - 2 && Math.abs(v.x - cx) < w + .35) v.x += -Math.sign(cx || 1) * dt * .7; if (v.z > -4) v.x = lerp(v.x, -.2, dt * .8); if (v.z >= meta) { v.est = v.a === 'gatea' ? 'entra' : 'espera'; v.t = J.m.espera; if (v.a !== 'gatea') habla(v.a ? uno(FRASES_RARAS) : uno(FRASES)); } }
    else if (v.est === 'espera') { mira = cl(Math.atan2(yo.x - v.x, yo.z - v.z), -.7, .7) * (v.a === 'alreves' ? 0 : 1); if (v.t < 0 && J.fase === 'abierto') v.est = 'entra'; }
    else if (v.est === 'entra') { vel = v.v * .8; const mx = v.lado ??= (yo.x > 0 ? -.72 : .66); if (v.z > .1) v.x = lerp(v.x, mx, dt * 2.2); if (v.z > .35 && !v.a && !v.salvo) salva(v); if (v.z > .55 && v.a) { ataca(v); continue; } if (v.z > 1.9) { v.est = 'dentro'; } }
    else if (v.est === 'dentro') r.rotation.y = lerp(r.rotation.y, Math.PI, dt * 2.5);
    if (J.fase === 'cierra' && v.z < .12 && v.z > -.55) { v.z = Math.max(-.6, v.z - dt * 1.8); vel = 0; }
    v.z += vel * dt; const dy = Math.hypot(yo.x - v.x, yo.z - v.z); if (v.a && dy < .75 && r.visible && v.est !== 'lejos') { ataca(v); continue; } if (!v.a && dy < .5) v.x += Math.sign(v.x - yo.x || 1) * dt * .9;
    if (v.a === 'espasmo') { v.tp = (v.tp ?? 1.5) - dt; if (v.tp < 0) { v.tic = .28; v.tp = azar(1.2, 2.8); } v.tic = Math.max(0, (v.tic || 0) - dt); }
    r.position.set(v.x, 0, v.z); if (v.est !== 'dentro') r.rotation.y = v.est === 'entra' && v.z > .1 ? .5 * Math.sign(v.lado) : 0;
    p.anima(dt, vel, v.a === 'gatea' ? 'gatea' : 'anda', { mira, tic: v.tic ? 1 : 0, saluda: !v.a && !v.c.herido && v.est === 'anda' && v.z > -11 && v.z < -7 ? Math.min((v.z + 11) * 1.5, (-7 - v.z) * 1.5) : 0 }); if (v.a === 'brillo') p.brillo(luz * 5);
    if (vel > 0 && v.a !== 'flota') { v.pt += vel * dt; if (v.pt > (v.a === 'gatea' ? .42 : .72)) { v.pt = 0; son.paso(cl(.30 - (yo.z - v.z) * .012, .02, .3), v.x * .4, true); } }
  }
}
function atacando(dt) { const { v } = atq, p = v.p; atq.t += dt; const d = .58 + Math.max(0, .35 - atq.t) * 2.2, y = haz.yaw = yo.yaw, a = p.alto; yo.pit = lerp(yo.pit, 0, dt * 12); p.raiz.scale.setScalar(a); p.anima(dt, 0, 'ataca'); if (v.a === 'gatea') p.h[0].rotation.x += .1; p.raiz.position.set(yo.x - Math.sin(y) * (d + .10), yo.alt - 1.63 * a - (v.a === 'cuello' ? .13 : -.03), yo.z - Math.cos(y) * (d + .10)); p.raiz.rotation.y = y + (v.a === 'alreves' ? Math.PI : 0); if (v.a === 'alreves') { p.h[3].rotation.y = 1.2; p.h[4].rotation.y = 1.94; } if (v.a === 'brillo') p.brillo(3); if (atq.t > (aj.suave ? 1 : 1.55)) trasAtaque(); }

// acercar la vista: busca la cara de la visita más próxima y la sigue hasta que mueves tú la mirada
const lupa = { on: false, k: 0, sigue: true }, vCara = new THREE.Vector3();
function acerca(si) { if (si && (J.modo !== 'juego' || atq || J.fase === 'viaje')) return; if (si !== lupa.on) { son.soplo(2200, .05, .05, { eco: .1 }); lupa.sigue = true; } lupa.on = si; $('lupa').setAttribute('aria-pressed', si); }
function enfoca(dt) {
  if (lupa.on && (J.modo !== 'juego' || atq || J.fase === 'viaje')) acerca(false); lupa.k += ((lupa.on ? 1 : 0) - lupa.k) * (1 - Math.exp(-dt * 9)); if (atq || J.modo !== 'juego') lupa.k = 0;
  const f = lerp(J.fov, innerWidth < innerHeight ? 27 : 22, lupa.k); if (Math.abs(f - cam.fov) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  if (!lupa.on || !lupa.sigue) return; let mejor = null, md = 12; for (const v of J.visitas) if (v.p.raiz.visible && !v.salvo && yo.z - v.z > .4 && yo.z - v.z < md) { md = yo.z - v.z; mejor = v; } if (!mejor) return;
  mejor.p.h[4].getWorldPosition(vCara); vCara.y += .07 * mejor.p.alto; const dx = vCara.x - yo.x, dy = vCara.y - yo.alt, dz = vCara.z - yo.z, q = 1 - Math.exp(-dt * 7); yo.yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yo.yaw), Math.cos(Math.atan2(-dx, -dz) - yo.yaw)) * q; yo.pit += (Math.atan2(dy, Math.hypot(dx, dz)) - yo.pit) * q;
}
function mueve(dt) {
  const ox = yo.x, oz = yo.z; if (!atq) { let f = (tecla.KeyW ? 1 : 0) - (tecla.KeyS ? 1 : 0) - ent.jy, l = (tecla.KeyD ? 1 : 0) - (tecla.KeyA ? 1 : 0) + ent.jx; const m = Math.hypot(f, l); if (m > 1) { f /= m; l /= m; } yo.yaw += ((tecla.ArrowLeft ? 1 : 0) - (tecla.ArrowRight ? 1 : 0)) * dt * 1.9 * aj.sens; yo.pit = cl(yo.pit + ((tecla.ArrowUp ? 1 : 0) - (tecla.ArrowDown ? 1 : 0)) * dt * 1.3 * aj.sens, -1.25, 1.25); const v = tecla.ShiftLeft || tecla.ShiftRight ? 2.9 : 1.75, s = Math.sin(yo.yaw), c = Math.cos(yo.yaw), k = 1 - Math.exp(-dt * 9); yo.vx += ((-s * f + c * l) * v - yo.vx) * k; yo.vz += ((-c * f - s * l) * v - yo.vz) * k; yo.x += yo.vx * dt; yo.z += yo.vz * dt; }
  const pasa = asc.abierto > .75 && yo.x > HUECO.x0 + .2 && yo.x < HUECO.x1 - .2, X = ANCHO / 2 - .32; if (oz >= .42) { if (yo.z < .42 && !pasa) yo.z = .42; } else if (oz <= -.32) { if (yo.z > -.32 && !pasa) yo.z = -.32; } else yo.x = cl(yo.x, HUECO.x0 + .2, HUECO.x1 - .2);
  if (yo.z > .42) { yo.x = cl(yo.x, -.92, .92); yo.z = Math.min(yo.z, 2.35); } else if (yo.z < -.32) { yo.x = cl(yo.x, -X, X); yo.z = Math.max(yo.z, -LARGO + .7); for (const [cx, cz, w, l] of J.choques || []) { const dx = yo.x - cx, dz = yo.z - cz, a = w + .24 - Math.abs(dx), b = l + .24 - Math.abs(dz); if (a > 0 && b > 0) { if (a < b) yo.x += a * Math.sign(dx || 1); else yo.z += b * Math.sign(dz || 1); } } yo.x = cl(yo.x, -X, X); }
  const and = Math.hypot(yo.x - ox, yo.z - oz); yo.paso += and; if (yo.paso > .78) { yo.paso = 0; son.paso(.17, 0, yo.z < 0 && Math.random() < .6); }
  if (pilaM.visible && Math.hypot(yo.x - pilaM.position.x, yo.z - pilaM.position.z) < .6) { pilaM.visible = false; J.bateria = Math.min(1, J.bateria + .5); son.pila(); aviso('Pila recogida. Más batería para la linterna.', 2.5); }
}
function luces(dt, t) {
  // el fluorescente del fondo falla a tirones, como un cebador gastado
  fluT -= dt; if (fluT < 0) { const enc = flu > .3; if (enc) { flu = Math.random() < .5 ? 0 : .15; fluT = azar(.03, .14); } else { flu = azar(.7, 1.1); fluT = Math.random() < .4 ? azar(.6, 2.6) * fluM : azar(.03, .12); if (Math.random() < .5) son.tic(); } } const f = flu * (.93 + .07 * Math.sin(t * 310));
  pas.matTubo.emissiveIntensity = .15 + f * 17; luzFlu.position.copy(pas.FLU); luzFlu.position.y -= .12; luzFlu.intensity = f * 9; tub.luz.uFlu.value.copy(pas.FLU); tub.luz.uFluInt.value = f * 1.3 * asc.abierto; const dF = Math.hypot(yo.x, yo.z + 21.4); son.fluor(J.modo === 'juego' ? f * .055 / (1 + dF * .16) * (.15 + .85 * asc.abierto) : 0, cl(-Math.sin(yo.yaw) * -.5, -1, 1));
  if (J.modo === 'juego' && J.luz && !J.explora) J.bateria = Math.max(0, J.bateria - dt / 500); let k = J.luz ? cl(J.bateria * 7) : 0; if (J.luz && J.bateria < .15 && Math.random() < .06) k *= .3; if (J.fase === 'viaje' && J.t > 1.1 && J.t < 1.45) k *= Math.random() < .5 ? .1 : .6; if (atq) k = Math.random() < .16 ? .1 : 1; J.k = lerp(J.k ?? 1, k, 1 - Math.exp(-dt * 40));
  const s = 1 - Math.exp(-dt * 13); haz.yaw += (yo.yaw - haz.yaw) * s; haz.pit += (yo.pit - haz.pit) * s; const b = Math.sin(yo.paso / .78 * Math.PI) * .012, e = new THREE.Euler(haz.pit - .02 + Math.sin(t * .9) * .004 + b * .5, haz.yaw + Math.sin(t * .7) * .005, 0, 'YXZ'), dir = new THREE.Vector3(0, 0, -1).applyEuler(e), pos = new THREE.Vector3(.13, -.09, -.44).applyEuler(new THREE.Euler(yo.pit, yo.yaw, 0, 'YXZ')).add(cam.position); if (yo.z > .4) { pos.x = cl(pos.x, -1.1, 1.1); if (asc.abierto < .5) pos.z = Math.max(pos.z, .3); }
  foco.position.copy(pos); dir.multiplyScalar(4.5).add(cam.position).sub(pos).normalize(); foco.target.position.copy(pos).add(dir); foco.target.updateMatrixWorld();  foco.updateMatrixWorld();
  const l = tub.luz; l.uPos.value.copy(pos); l.uDir.value.copy(dir); l.uCos.value.set(...COS);
  // primer rebote de la luz: donde da el haz, la superficie ilumina un poco alrededor
  let cara = 1, tm = 40, nx = 0, ny = 0, nz = 0; const pr = (d, n, set) => { if (d > .05 && d < tm) { tm = d; [nx, ny, nz] = set; } }; const dentro = pos.z > .1, Xl = dentro ? 1.2 : ANCHO / 2; pr((Xl - pos.x) / dir.x, 0, [-1, 0, 0]); pr((-Xl - pos.x) / dir.x, 0, [1, 0, 0]); pr(-pos.y / dir.y, 0, [0, 1, 0]); pr((ALTO - pos.y) / dir.y, 0, [0, -1, 0]); if (dentro && (asc.abierto < .5 || dir.z > 0)) pr(((dir.z < 0 ? .1 : 2.7) - pos.z) / dir.z, 0, [0, 0, Math.sign(-dir.z)]); for (const v of J.visitas) if (v.p.raiz.visible) { const dz = pos.z - v.z; if (dz > 0 && Math.abs(pos.x + dir.x * dz - v.x) < .45) { pr(dz, 0, [0, 0, 1]); cara = Math.min(cara, cl((dz + 1) / 6, .52, 1)); } }
  // la vista se acostumbra: de cerca el haz no quema la imagen
  J.ojo = lerp(J.ojo ?? 1, cl(Math.pow(tm / 5.5, 1.25), .045, 1.15) * cara, 1 - Math.exp(-dt * 7)); foco.intensity = 150 * J.k * J.ojo; l.uInt.value = 7 * J.k * lerp(.35, 1, cl(J.ojo));
  tm = Math.max(tm, 1.3); manoL.visible = !atq;
  rebote.position.set(pos.x + dir.x * tm + nx * .45, pos.y + dir.y * tm + ny * .45, pos.z + dir.z * tm + nz * .45); luzMano.position.set(.02, .10, -.34).applyEuler(cam.rotation).add(cam.position); luzMano.intensity = .02 + .09 * J.k; rebote.intensity = J.k * 3.4 * lerp(.25, 1, cl(J.ojo)); luzRoja.position.set(asc.panelX, 1.24, .46);
  polvo.material.uniforms.uPos.value.copy(pos); polvo.material.uniforms.uDir.value.copy(dir); polvo.material.uniforms.uInt.value = J.k; polvo.material.uniforms.uT.value = t;
}
function paso(dt) {
  tiempo += dt; const t = tiempo; uniMundo.uT.value = t; J.t += dt;
  if (J.modo === 'menu') { // la portada pasea sola por el pasillo
    asc.abre(1); const s = Math.sin(t * .11); yo.x = .15 + s * .12; yo.z = -1.1 - (1 + Math.sin(t * .07)) * .9; yo.yaw = .05 + Math.sin(t * .23) * .10; yo.pit = -.13 + Math.sin(t * .31) * .05; J.negro = Math.max(0, J.negro - dt); }
  if (J.modo === 'juego') {
    if (atq) atacando(dt); mueve(dt); enfoca(dt); visitas(dt);
    if (J.fase === 'abre') { const a = cl((J.t - .5) / 1.3); asc.abre(a * a * (3 - 2 * a)); if (a >= 1) J.fase = 'abierto'; } else if (J.fase === 'cierra') { const a = cl(J.t / 1.1); asc.abre(1 - a * a * (3 - 2 * a)); if (a >= 1 && !atq) cerrada(); } else if (J.fase === 'viaje' && !atq) { J.temblor = Math.max(J.temblor, .055); if (J.t > 1.25) J.visitas.forEach(v => v.p.raiz.visible = false); if (J.t > 3.6) siguiente(); }
    J.negro = Math.max(0, J.negro - dt * 1.4); tGota -= dt; if (tGota < 0) { son.gota(); tGota = azar(1.2, 6); } let cerca = 99; for (const v of J.visitas) if (v.p.raiz.visible && !v.salvo) cerca = Math.min(cerca, yo.z - v.z); tLat -= dt; if (cerca < 9 && tLat < 0) { son.latido(); tLat = .5 + cerca * .075; }
    $('cierra').classList.toggle('on', J.fase === 'abierto' && yo.z > .2); const bt = Math.ceil(J.bateria * 100); $('bat').style.setProperty('--b', bt + '%'); $('bat').classList.toggle('baja', bt < 20); $('bat').setAttribute('aria-label', 'Batería ' + bt + ' %');
  }
  if ((tAv -= dt) < 0) $('aviso').classList.remove('ve'); if ((tSub -= dt) < 0) $('sub').classList.remove('ve');
  if (!atq) J.golpe = Math.max(0, J.golpe - dt * 1.6); J.temblor = Math.max(0, J.temblor - dt * (atq ? .3 : 1.6)); const m = J.temblor * J.temblor * .05 + J.temblor * .006, cab = Math.sin(yo.paso / .78 * Math.PI) * .028 * (1 - lupa.k * .8); cam.position.set(yo.x + azar(-m, m), yo.alt + cab + Math.sin(t * 1.3) * .004 + azar(-m, m), yo.z + azar(-m, m)); cam.rotation.set(yo.pit + azar(-m, m), yo.yaw + azar(-m, m), azar(-m, m) * 1.5); cam.updateMatrixWorld();
  manoL.position.set(.155 + lupa.k * .1, -.135 + cab * .25 - lupa.k * .2, -.33); manoL.rotation.set(haz.pit - yo.pit + .02, haz.yaw - yo.yaw + .03, .06); pilaM.rotation.y = t; pilaM.children[1].material.emissiveIntensity = 1.2 + Math.sin(t * 5);
  luces(dt, t);
}
function dibuja() { const oc = [...pas.suelos, asc.suelo, manoL]; espejo.dibuja(renderer, escena, cam, oc); const f = tub.fin; f.uGolpe.value = J.golpe; f.uNegro.value = J.modo === 'carga' ? 0 : J.negro; f.uExp.value = .92 * aj.brillo; tub.dibuja(escena, cam, foco, tiempo); }
function medidas() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, cal.dpr) * escalaD; renderer.setSize(Math.max(2, w * d | 0), Math.max(2, h * d | 0), false); tub.tam(Math.max(2, w * d | 0), Math.max(2, h * d | 0)); cam.aspect = w / h; J.fov = w < h ? 74 : 62; cam.fov = J.fov; cam.updateProjectionMatrix(); }
let ant = 0, mt = 0, mn = 0, enf = 0; function bucle(ahora) {
  requestAnimationFrame(bucle); const real = (ahora - ant) / 1000; ant = ahora; if (document.hidden || J.modo === 'pausa') return; paso(Math.min(real, .05)); dibuja();
  // si va lento baja la resolución, y la recupera cuando puede
  mt += real; mn++; if (mt > 1.6) { const ms = mt / mn; mt = mn = 0; if (enf-- <= 0 && !url.has('fijo')) { const n = ms > .0255 ? escalaD * .85 : ms < .0135 ? escalaD * 1.1 : escalaD, c = cl(n, .42, 1); if (Math.abs(c - escalaD) > .02) { escalaD = c; medidas(); enf = ms > .0255 ? 0 : 4; } } }
}

// ---------- controles ----------
function fijaRaton() { if (TACTIL || !lienzo.requestPointerLock) return; try { lienzo.requestPointerLock()?.catch?.(() => { }); } catch { /* sin captura se mira arrastrando */ } }
const gira = (dx, dy, k) => { if (J.modo !== 'juego' || atq) return; k *= aj.sens * lerp(1, .38, lupa.k); if (Math.abs(dx) + Math.abs(dy) > 1) lupa.sigue = false; yo.yaw -= dx * k; yo.pit = cl(yo.pit - dy * k, -1.25, 1.25); };
const lint = () => { if (J.modo !== 'juego') return; J.luz = !J.luz; son.clic(); $('lint').setAttribute('aria-pressed', J.luz); };
function pausa(si) { if (si && J.modo === 'juego') { J.modo = 'pausa'; $('pausa').hidden = false; for (const k in tecla) tecla[k] = 0; ent.jx = ent.jy = 0; document.exitPointerLock?.(); son.c?.suspend?.(); $('sigue').focus(); } else if (!si && J.modo === 'pausa') { J.modo = 'juego'; $('pausa').hidden = true; son.c?.resume?.(); fijaRaton(); } }
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (J.modo === 'juego') pausa(true); else if (J.modo === 'pausa') pausa(false); return; } if (J.modo !== 'juego') return; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = 1; if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); cerrar(); } if (e.code === 'KeyF') lint(); if (e.code === 'KeyQ') acerca(!lupa.on); if (/^Arrow/.test(e.code)) lupa.sigue = false; }); addEventListener('keyup', e => { tecla[e.code] = 0; });
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === lienzo; if (bloqueo && !l && J.modo === 'juego') pausa(true); bloqueo = l; }); document.addEventListener('mousemove', e => { if (bloqueo) gira(e.movementX, e.movementY, .0021); }); addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
const rayo = new THREE.Raycaster(); function apunta(x, y) { rayo.setFromCamera(new THREE.Vector2(x, y), cam); rayo.far = 2.2; return rayo.ray.distanceToPoint(asc.boton.getWorldPosition(new THREE.Vector3())) < .16 && yo.z > .2; }
let tact = {}; lienzo.addEventListener('pointerdown', e => { if (J.modo !== 'juego') return; if (e.button === 2) { acerca(true); return; } if (bloqueo) { if (apunta(0, 0)) cerrar(); return; } try { lienzo.setPointerCapture(e.pointerId); } catch { /* sin captura */ } const izq = e.pointerType !== 'mouse' && e.clientX < innerWidth * .42 && e.clientY > innerHeight * .35; tact[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, izq, m: 0, t: performance.now() }; if (izq) { const j = $('joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.classList.add('on'); } });
lienzo.addEventListener('pointermove', e => { const p = tact[e.pointerId]; if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.m += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY; if (p.izq) { let x = (p.x - p.x0) / 52, y = (p.y - p.y0) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } ent.jx = x; ent.jy = y; $('joyP').style.transform = `translate(${x * 34}px,${y * 34}px)`; } else gira(dx, dy, .0046); });
const suelta = e => { const p = tact[e.pointerId]; if (!p) return; delete tact[e.pointerId]; if (p.izq) { ent.jx = ent.jy = 0; $('joy').classList.remove('on'); $('joyP').style.transform = ''; } else if (p.m < 9 && performance.now() - p.t < 350) { if (apunta(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2)) cerrar(); else if (e.pointerType === 'mouse') fijaRaton(); } }; lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta); lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', e => { if (e.button === 2) acerca(false); });
// responden al apoyar el dedo, también con el otro pulgar andando o mirando; el clic queda para el teclado
for (const [id, f] of [['lupa', () => acerca(!lupa.on)], ['cierra', cerrar], ['lint', lint]]) { $(id).addEventListener('pointerdown', e => { if (e.button === 0) f(); }); $(id).addEventListener('click', e => { if (e.detail === 0) f(); }); }
    $('bPausa').onclick = () => pausa(true); $('sigue').onclick = () => pausa(false); const menu = () => { J.modo = 'menu'; atq = null; J.golpe = 0; J.luz = true; J.bateria = 1; gente.forEach(p => p.raiz.visible = false); J.visitas = []; J.fase = ''; son.c?.resume?.(); son.viaje(false); pilaM.visible = false; $('menu').hidden = false; $('fin').hidden = $('pausa').hidden = $('hud').hidden = true; vistePlanta(12); record(); }; $('salir').onclick = $('finMenu').onclick = menu; $('otra').onclick = () => empezar(J.nombre);
document.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => empezar(b.dataset.modo)); const record = () => { const r = guarda.lee('record', {}); $('record').textContent = r.normal || r.pesadilla ? 'Tu mejor turno: ' + [r.normal && r.normal + ' personas a salvo', r.pesadilla && r.pesadilla + ' en Pesadilla'].filter(Boolean).join(', ') : ''; };
document.querySelectorAll('[data-abre]').forEach(b => b.onclick = () => { const d = $(b.dataset.abre); d.showModal(); d.scrollTop = 0; }); document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cierra]')) d.close(); }));
for (const [id, k] of [['ajBrillo', 'brillo'], ['ajSens', 'sens'], ['ajVol', 'volumen']]) { $(id).value = aj[k]; $(id).oninput = e => { aj[k] = +e.target.value; if (k === 'volumen') son.volumen(aj[k]); guarda.pon('ajustes', aj); }; } $('ajSuave').checked = aj.suave; const suave = () => son.susto = aj.suave ? .3 : 1; $('ajSuave').onchange = e => { aj.suave = e.target.checked; suave(); guarda.pon('ajustes', aj); }; suave(); son.vol = aj.volumen; $('ajCal').value = aj.calidad; $('ajCal').onchange = e => { aj.calidad = e.target.value; guarda.pon('ajustes', aj); $('ajNota').textContent = 'La calidad cambia la próxima vez que abras el juego.'; };
addEventListener('resize', () => { if (J.modo !== 'carga') medidas(); }); lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); pausa(true); $('pausaTxt').textContent = 'El dispositivo ha cerrado los gráficos. Recarga la página y, si se repite, baja la calidad en Ajustes.'; });

// ---------- carga ----------
async function carga() {
  await Promise.race([document.fonts?.load('700 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1800))]).catch(() => { }); const tx = crearTexturas(renderer, cal.tex, Math.min(8, renderer.capabilities.getMaxAnisotropy())), gm = crearGeometrias(cal.q, Math.min(cal.q, 1.15)); let mats;
  const pasos = [...tx.pasos.map(f => ['Envejeciendo las paredes', f]), ['Encharcando el suelo', () => { mats = crearMateriales(tx.salida); pas = crearPasillo(mats); asc = crearAscensor(mats); escena.add(pas.raiz, asc.raiz); }], ...gm.pasos.map(f => ['Buscando supervivientes', f]), ['Probando la linterna', () => {
    gente = [new Persona(gm.G), new Persona(gm.G)]; gente.forEach(p => escena.add(p.raiz)); manoL = crearManoLinterna(cal.q); cam.add(manoL);
    pilaM = new THREE.Group(); const pc = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .1, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a1c, roughness: .35, metalness: .6 })), pl = new THREE.Mesh(new THREE.CylinderGeometry(.0225, .0225, .02, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x7dff9a, emissiveIntensity: 1 })); pc.castShadow = true; pilaM.add(pc, pl); pilaM.scale.setScalar(1.5); pilaM.visible = false; escena.add(pilaM);
    const n = 700, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([azar(-1.4, 1.4), azar(.05, 2.6), Math.random()], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); polvo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPos: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uInt: { value: 1 }, uT: { value: 0 }, uPx: { value: 1 } }, vertexShader: 'uniform vec3 uPos,uDir; uniform float uT,uInt,uPx; varying float vA; void main(){ vec3 p=position; p.x+=.12*sin(uT*.21+position.y*9.+position.z*40.); p.y=mod(p.y-uT*.013,2.6); p.z=uPos.z+.3-mod(position.z*7.+uT*.02,7.); vec3 l=p-uPos; float d=length(l); vA=uInt*smoothstep(.88,.99,dot(l/d,uDir))*smoothstep(.35,1.1,d)*smoothstep(6.5,2.,d)*(.4+.6*fract(position.z*91.)); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(uPx*.0036/-q.z,1.,6.); }', fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.9,.75)*vA*.55*smoothstep(.5,.1,r),1.); }' })); polvo.frustumCulled = false; polvo.layers.set(1); escena.add(polvo); }],
  ['Encendiendo el pasillo', () => { medidas(); polvo.material.uniforms.uPx.value = tub.h; vistePlanta(12); pantalla(12); asc.abre(1); gente.forEach((p, i) => { p.configura(aspecto('')); p.raiz.position.set(0, 0, -5 - i); p.anima(.01, 1); }); paso(.016); dibuja(); gente.forEach(p => p.raiz.visible = false); }]];
  for (let i = 0; i < pasos.length; i++) { $('estadoCarga').textContent = pasos[i][0]; $('barra').style.width = (i / pasos.length * 100) + '%'; await new Promise(r => setTimeout(r, 12)); pasos[i][1](); }
  $('carga').hidden = true; menu(); ant = performance.now(); if (!url.has('prueba')) requestAnimationFrame(bucle);
}
window.PLANTA_CERO = { J, yo, haz, get gente() { return gente; }, get asc() { return asc; }, get pas() { return pas; }, tub, foco, cam, escena, renderer, empezar, cerrar, paso, dibuja, medidas, aspecto, menu, luces, zoom: acerca, uniMundo, ANOMALIAS };
carga().catch(e => { console.error(e); $('estadoCarga').textContent = 'No se ha podido preparar el juego en este dispositivo. Recarga la página para intentarlo otra vez.'; });

// ---------- app instalable ----------
const enlace = location.origin + location.pathname, UA = navigator.userAgent, ANDROID = /Android/.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || /Mac/.test(UA) && navigator.maxTouchPoints > 1;
const comoApp = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true, propia = comoApp && (url.has('app') || IOS); // el icono de Planta Cero abre con ?app
$('instalar').hidden = propia || /claude/.test(location.hostname); addEventListener('appinstalled', () => { window.pideInstalar = null; $('instalar').hidden = true; });
$('instalar').onclick = async () => {
  const p = window.pideInstalar; if (p) { window.pideInstalar = null; await p.prompt(); return; }
  let txt, pasos; const quita = 'Mantén pulsado el icono de Última Luz y elige Desinstalar. Si pregunta por los datos, no los borres.';
  if (comoApp) { txt = 'Ahora mismo estás dentro de otra app, probablemente Última Luz, y desde aquí no se puede instalar.'; pasos = [quita, 'Abre este enlace en Chrome y vuelve a pulsar Instalar la app.', 'Después puedes instalar Última Luz otra vez.']; }
  else if (IOS) { txt = 'En iPhone y iPad se instala desde Safari.'; pasos = ['Abre este enlace en Safari.', 'Pulsa el botón Compartir.', 'Elige Añadir a pantalla de inicio.']; }
  else if (/; wv\)|FBAN|FBAV|Instagram|TikTok|musical_ly/.test(UA)) { txt = 'Estás en el navegador de otra app, que no deja instalar.'; pasos = ['Abre este enlace en Chrome.', 'Vuelve a pulsar Instalar la app.']; }
  else if (ANDROID) { txt = 'Chrome todavía no ofrece la instalación directa.'; pasos = ['Pulsa los tres puntos de Chrome y elige Añadir a pantalla de inicio o Instalar aplicación.', 'Si no sale esa opción y tienes Última Luz instalada, quítala antes. ' + quita, 'Recarga esta página y prueba otra vez.']; }
  else { txt = 'El navegador todavía no ofrece la instalación directa.'; pasos = ['Busca el icono de instalar en la barra de direcciones, o la opción Instalar del menú de Chrome o Edge.', 'Si no aparece, recarga la página y prueba otra vez.']; }
  $('insTxt').textContent = txt; $('insPasos').replaceChildren(...pasos.map(t => { const l = document.createElement('li'); l.textContent = t; return l; }));
  $('insChrome').hidden = !ANDROID; $('insChrome').href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`; $('insCopia').textContent = 'Copiar el enlace'; $('dInstalar').showModal(); $('dInstalar').scrollTop = 0;
};
$('insCopia').onclick = async () => { try { await navigator.clipboard.writeText(enlace); $('insCopia').textContent = 'Enlace copiado'; } catch { $('insCopia').textContent = enlace; } };
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/claude/.test(location.hostname) && !url.has('prueba')) navigator.serviceWorker.register('sw.js').catch(() => { });
