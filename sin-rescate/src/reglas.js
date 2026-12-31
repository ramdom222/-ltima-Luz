// Reglas de la partida, sin nada de gráficos. Una semilla y una dificultad deciden la casa entera: qué puzles hay, dónde están,
// qué se esconde en cada sitio y qué abre cada cajón. Todos los jugadores la reconstruyen igual a partir de esos dos números.
import { TIPOS, SIMBOLOS, azarDe, ent, elige, mezcla, y, el } from './tipos.js';
export { TIPOS, SIMBOLOS };

export const DURACIONES = [30, 45, 60, 75, 90, 0];
export const MIN_MAX = [10, 180];
export const DIF = [
  { n: 'Fácil', sot: 1, alas: [3, 3], min: 45, t: '9 puzles cortos. Para la primera vez o para jugar con niños.' },
  { n: 'Normal', sot: 1, alas: [4, 4], min: 60, t: '11 puzles.' },
  { n: 'Difícil', sot: 1, alas: [5, 5], min: 75, t: '13 puzles más largos. Un ala esconde cosas que hacen falta en la otra.' },
  { n: 'Experto', sot: 2, alas: [6, 5], min: 90, t: '15 puzles, los más largos. El ruido y las pistas cuestan el doble.' },
];
// Paredes donde puede ir un mecanismo y sitios donde puede haber algo suelto. Las medidas están en puzles.js.
const PUESTOS = {
  s1: 'sotano',
  s2: 'sotano',
  s3: 'sotano',
  v1: 'vestibulo',
  v2: 'vestibulo',
  v3: 'vestibulo',
  v5: 'vestibulo',
  v6: 'vestibulo',
  b1: 'biblioteca',
  b2: 'biblioteca',
  b3: 'biblioteca',
  b4: 'biblioteca',
  d1: 'despacho',
  d2: 'despacho',
  d3: 'despacho',
  d4: 'despacho',
  k1: 'cocina',
  k2: 'cocina',
  k3: 'cocina',
  k4: 'cocina',
  g1: 'bodega',
  g2: 'bodega',
  g3: 'bodega',
  g4: 'bodega',
};
export const SITIOS = {
  // m: papeles y cosas · p: solo papeles, en la pared · c: solo cosas pequeñas
  ce1: ['celda', 'm', 'en el camastro de la celda'],
  so1: ['sotano', 'm', 'en el banco de trabajo del sótano'],
  so2: ['sotano', 'm', 'en el banco de trabajo del sótano'],
  so3: ['sotano', 'p', 'en la pared del sótano'],
  so4: ['sotano', 'c', 'en las cajas del sótano'],
  ve1: ['vestibulo', 'm', 'en la mesa del vestíbulo'],
  ve2: ['vestibulo', 'm', 'en la mesa del vestíbulo'],
  ve3: ['vestibulo', 'p', 'en la pared del vestíbulo, junto al reloj de pie'],
  bi1: ['biblioteca', 'm', 'en el escritorio de la biblioteca'],
  bi2: ['biblioteca', 'm', 'en la mesa baja de la biblioteca'],
  bi3: ['biblioteca', 'm', 'en la mesa baja de la biblioteca'],
  bi4: ['biblioteca', 'c', 'en la repisa de la chimenea'],
  bi5: ['biblioteca', 'c', 'en una butaca de la biblioteca'],
  de1: ['despacho', 'm', 'en el escritorio del despacho'],
  de2: ['despacho', 'm', 'en el escritorio del despacho'],
  de3: ['despacho', 'p', 'en la pared del despacho'],
  de4: ['despacho', 'c', 'en la butaca del despacho'],
  co1: ['cocina', 'm', 'en la mesa de la cocina'],
  co2: ['cocina', 'm', 'en la mesa de la cocina'],
  co3: ['cocina', 'm', 'en la mesa de la cocina'],
  co4: ['cocina', 'p', 'en la pared de la cocina'],
  co5: ['cocina', 'c', 'en el fogón de la cocina'],
  bo1: ['bodega', 'm', 'en la mesa de la bodega'],
  bo2: ['bodega', 'p', 'en la pared de la bodega'],
  bo3: ['bodega', 'c', 'encima de un tonel'],
  bo4: ['bodega', 'c', 'encima de un tonel'],
};
// Las tres puertas que se abren con algo que hay que encontrar.
export const PUERTAS = {
  hierro: {
    cosa: 'manivela',
    n: 'Manivela de hierro',
    d: 'Una manivela de hierro. En el eje lleva grabada una rueda.',
    no: 'La puerta de hierro no tiene pomo, solo un agujero cuadrado. Al lado hay grabada una rueda.',
    si: 'La manivela encaja y la puerta de hierro se aparta.',
    hasta: 'vestibulo',
  },
  estante: {
    cosa: 'tirador',
    n: 'Tirador de latón',
    d: 'Un tirador de latón. Lleva grabada una puerta dentro de una estantería.',
    no: 'La estantería suena hueca y en el suelo hay marcas de arrastre. A un lado falta un tirador, y hay grabada una puerta dentro de una estantería.',
    si: 'Con el tirador puesto, la estantería se desliza. Detrás hay un despacho.',
    hasta: 'despacho',
  },
  bodega: {
    cosa: 'racimo',
    n: 'Llave con un racimo',
    d: 'Una llave de cobre. En la chapa hay grabado un racimo de uvas.',
    no: 'La puerta de la bodega está cerrada. En la cerradura hay grabado un racimo de uvas.',
    si: 'La llave abre la bodega.',
    hasta: 'bodega',
  },
};
const FIN = {
  sol: { n: 'Media medalla del sol', d: 'Media medalla con un sol. Falta la otra mitad.' },
  luna: { n: 'Media medalla de la luna', d: 'Media medalla con una luna. Falta la otra mitad.' },
  placa: { n: 'Placa de los números', d: 'Una placa con cuatro símbolos y un número en cada uno.' },
  plano: { n: 'Plano de la finca', d: 'Un plano con un camino que va de la casa a la verja y pasa por cuatro dibujos.' },
};
const COSA = Object.fromEntries(Object.values(PUERTAS).map(p => [p.cosa, p]));

// ---------- la casa ----------
let guardado = null;
function casoDe(sem, dif) {
  if (guardado?.sem === sem && guardado.dif === dif) return guardado;
  for (let i = 0; i < 400; i++) {
    const c = intenta(sem, dif, i);
    if (c) return (guardado = c);
  }
  throw new Error('sin casa');
}
function intenta(sem, dif, n) {
  const r = azarDe(sem * 31 + n * 7919 + dif);
  const D = DIF[dif];
  const c = { sem, dif, P: {}, orden: [], loc: {}, premio: {} };
  // celda: rayas junto a cada dibujo. En difícil hay dibujos que no salen en el candado
  {
    const s = mezcla(r, SIMBOLOS);
    const o = s.slice(0, 4);
    const ray = {};
    const num = mezcla(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    s.slice(0, 4 + (dif > 0) + (dif > 1)).forEach((k, i) => (ray[k] = num[i]));
    c.celda = { orden: o, rayas: ray, sitio: mezcla(r, [0, 1, 2, 3, 4, 5]) };
  }
  {
    const s = mezcla(r, SIMBOLOS);
    const num = mezcla(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    c.ruta = s.slice(0, 4);
    c.otros = s.slice(4, 8);
    c.placa = Object.fromEntries(mezcla(r, c.ruta).map((k, i) => [k, num[i]]));
    c.final = c.ruta.map(k => c.placa[k]);
  }
  // qué puzles y en qué pared
  const libresT = mezcla(r, Object.keys(TIPOS));
  const pared = mezcla(r, Object.keys(PUESTOS));
  const usados = new Set();
  const P = c.P;
  const pon = salas => {
    for (const id of libresT) {
      const T = TIPOS[id];
      if (
        P[id] ||
        (T.puestos && !T.puestos.some(q => salas.includes(PUESTOS[q]))) ||
        (T.salas && !T.salas.some(s => salas.includes(s)))
      )
        continue;
      const q = pared.find(
        q =>
          !usados.has(q) &&
          salas.includes(PUESTOS[q]) &&
          (T.puestos ? T.puestos.includes(q) : q !== 'k4' && T.salas.includes(PUESTOS[q])),
      );
      if (!q) continue;
      usados.add(q);
      P[id] = { id, puesto: q, sala: PUESTOS[q], n: T.n };
      return id;
    }
    return null;
  };
  const fases = [];
  const fase = (salas, n, acceso) => {
    const l = [];
    for (let i = 0; i < n; i++) {
      const id = pon(salas);
      if (!id) return null;
      l.push(id);
    }
    fases.push({ l, acceso, salas });
    return l;
  };
  // las alas se llenan antes por el fondo, que tiene menos sitio
  const [no, ne] = r() < 0.5 ? D.alas : [...D.alas].reverse();
  const dos = (m, a, b) => {
    const x = m > 3 ? ent(r, 2, m - 2) : ent(r, 1, 2);
    const f = fase([b], m - x, ['celda', 'sotano', 'vestibulo', a, b]);
    return f && [fase([a, 'vestibulo'], x, ['celda', 'sotano', 'vestibulo', a]), f];
  };
  const s = fase(['sotano'], D.sot, ['celda', 'sotano']);
  const O = s && dos(no, 'biblioteca', 'despacho');
  const E = O && dos(ne, 'cocina', 'bodega');
  if (!E || !O[0] || !E[0]) return null;
  if (!['biblioteca'].some(q => O[0].some(k => P[k].sala === q)) || !E[0].some(k => P[k].sala === 'cocina')) return null; // que cada ala empiece en su ala
  try {
    for (const k in P) P[k].p = TIPOS[k].gen(azarDe(ent(r, 1, 2 ** 31)), dif, { no: c.ruta });
  } catch {
    return null;
  }
  // cosas de cada puzle: papeles (n) y piezas (p)
  c.cosas = {};
  for (const k in P) {
    const T = TIPOS[k];
    const p = P[k].p;
    const l = (P[k].cosas = []);
    T.notas(p).forEach((q, i) => {
      const id = `${k}.n${i}`;
      c.cosas[id] = { id, de: k, i, nota: 1, n: q.t, fija: q.fija };
      if (q.fija) c.loc[id] = { fija: q.fija, sala: PUESTOS[T.puestos[0]] };
      else l.push(id);
    });
    T.piezas(p).forEach((q, i) => {
      const id = `${k}.p${i}`;
      c.cosas[id] = { id, de: k, i, n: q.n, d: q.d };
      l.push(id);
    });
    P[k].cosas = mezcla(r, l);
  }
  for (const k of ['sol', 'luna', 'placa', 'plano', 'manivela', 'tirador', 'racimo'])
    c.cosas[k] = { id: k, n: (FIN[k] || COSA[k]).n, d: (FIN[k] || COSA[k]).d };
  const mete = (id, k) => {
    c.loc[id] = { cajon: k, sala: P[k].sala };
    (c.premio[k] ||= []).push(id);
  };
  // cada cajón guarda algo que hace falta para otro puzle; el último de cada tramo, lo que abre la puerta o lo de la salida
  const cadena = (l, fin) => {
    const dosRamas = fin.length === 2 && l.length > 2 && r() < 0.6;
    l.forEach((k, i) => {
      const sig = l[i + 1];
      if (dosRamas && i === l.length - 3) {
        mete(P[sig].cosas[0], k);
        mete(P[l[i + 2]].cosas[0], k);
      } else if (dosRamas && i >= l.length - 2) {
        mete(fin[i - l.length + 2], k);
      } else if (sig) {
        mete(P[sig].cosas[0], k);
      } else {
        fin.forEach(f => mete(f, k));
      }
    });
  };
  const vuelta = r() < 0.5;
  cadena(s, ['manivela']);
  cadena(O[0], ['tirador']);
  cadena(O[1], mezcla(r, ['sol', vuelta ? 'placa' : 'plano']));
  cadena(E[0], ['racimo']);
  cadena(E[1], mezcla(r, ['luna', vuelta ? 'plano' : 'placa']));
  c.vuelta = vuelta;
  // en difícil, algo de un ala aparece en un cajón de la otra
  if (dif > 1) {
    const [A, B] = r() < 0.5 ? [O, E] : [E, O];
    const q = B[1].flatMap(k => P[k].cosas.filter(z => !c.loc[z]));
    if (!q.length) return null;
    const k = A[0].find(k => c.premio[k].length < 2);
    if (!k) return null;
    mete(elige(r, q), k);
  }
  // lo demás, suelto por las salas a las que ya se puede llegar
  const libres = mezcla(r, Object.keys(SITIOS));
  for (const f of fases) {
    for (const k of f.l) {
      for (const id of P[k].cosas) {
        if (c.loc[id]) continue;
        const nota = c.cosas[id].nota;
        const vale = q => {
          const [sa, t] = SITIOS[q];
          return f.acceso.includes(sa) && (nota ? t !== 'c' : t !== 'p');
        };
        const i = libres.findIndex(q => vale(q) && SITIOS[q][0] !== P[k].sala);
        const j = r() < 0.6 && i >= 0 ? i : libres.findIndex(vale);
        if (j < 0) return null;
        const q = libres.splice(j, 1)[0];
        c.loc[id] = { sitio: q, sala: SITIOS[q][0] };
      }
    }
  }
  // qué hay que haber resuelto antes de cada puzle, y prueba de que se llega al final
  const abre = {};
  for (const k in PUERTAS) abre[PUERTAS[k].hasta] = c.loc[PUERTAS[k].cosa].cajon;
  const llega = sala =>
    ['celda', 'sotano'].includes(sala)
      ? []
      : ['vestibulo', 'biblioteca', 'cocina'].includes(sala)
        ? [abre.vestibulo]
        : [abre.vestibulo, abre[sala]];
  c.orden = fases.flatMap(f => f.l);
  for (const k in P) {
    const t = new Set(llega(P[k].sala));
    for (const id in c.cosas) {
      if (c.cosas[id].de === k) {
        const l = c.loc[id];
        if (l.cajon) t.add(l.cajon);
        else llega(l.sala).forEach(x => t.add(x));
      }
    }
    if (t.has(k)) return null;
    P[k].tras = ['celda', ...t];
  }
  const he = new Set(['celda']);
  for (let v = 0; v < 30; v++) for (const k in P) if (P[k].tras.every(t => he.has(t))) he.add(k);
  if (he.size !== c.orden.length + 1) return null;
  c.total = c.orden.length + 2;
  c.nom = {
    celda: { id: 'celda', n: 'El candado de la celda', sala: 'celda', tras: [] },
    ...P,
    puerta: {
      id: 'puerta',
      n: 'La puerta principal',
      sala: 'vestibulo',
      tras: [c.loc.sol.cajon, c.loc.luna.cajon, c.loc.placa.cajon, c.loc.plano.cajon],
    },
  };
  return c;
}
// Elige una casa que se parezca lo menos posible a las últimas jugadas.
export function semillaNueva(dif, vistos = [], azar = Math.random) {
  let m = null;
  for (let i = 0; i < 10; i++) {
    const s = Math.floor(azar() * 2 ** 31);
    let c;
    try {
      c = casoDe(s, dif);
    } catch {
      continue;
    }
    const n = c.orden.reduce((a, k) => a + vistos.reduce((b, l, j) => b + (l.includes(k) ? 1 / (j + 1) : 0), 0), 0);
    if (!m || n < m.n) m = { s, n };
  }
  return m.s;
}

export const nuevo = (min = 60, dif = 1, sem = 1) => {
  const c = casoDe(sem, dif);
  return {
    v: 2,
    sem,
    dif,
    min,
    reloj: min > 0,
    resta: min * 60,
    usado: 0,
    fin: '',
    hecho: {},
    objetos: {},
    pistas: {},
    notas: {},
    ruido: 0,
    celda: [0, 0, 0, 0],
    medalla: [0, 0],
    puerta: [0, 0, 0, 0],
    e: Object.fromEntries(c.orden.map(k => [k, TIPOS[k].ini(c.P[k].p)])),
  };
};
export const caso = s => casoDe(s.sem, s.dif);
export const abierta = (s, k) => s.objetos[PUERTAS[k].cosa] === 2;
export const entra = (s, sala) =>
  sala === 'celda'
    ? true
    : !!s.hecho.celda &&
      (sala === 'sotano' ||
        (abierta(s, 'hierro') &&
          (sala === 'despacho' ? abierta(s, 'estante') : sala === 'bodega' ? abierta(s, 'bodega') : true)));
export const alcanza = (s, id) => {
  const l = caso(s).loc[id];
  return !!l && entra(s, l.sala) && (!l.cajon || !!s.hecho[l.cajon]);
};
export const tiene = (s, k) => ({ tiene: i => !!s.objetos[`${k}.p${i}`] });
export const abiertos = s => {
  const n = caso(s).nom;
  return Object.keys(n).filter(k => !s.hecho[k] && n[k].tras.every(t => s.hecho[t]) && entra(s, n[k].sala));
};
export const coste = s => ({ ruido: s.dif === 3 ? 60 : 30, pista: s.dif === 3 ? 120 : 60 });

// Tres pistas por puzle: 1 empujón, 2 dirección clara, 3 solución explicada.
const donde = l =>
  l.cajon
    ? `en el cajón de ${caso1.P[l.cajon].n.replace(/^El /, 'el ').replace(/^La /, 'la ').replace(/^Los /, 'los ').replace(/^Las /, 'las ')}`.replace(
        'de el ',
        'del ',
      )
    : l.fija
      ? 'en la pared de la cocina'
      : SITIOS[l.sitio][2];
let caso1;
export function pistasDe(s, k) {
  const c = (caso1 = caso(s));
  if (k === 'celda') {
    const { orden, rayas } = c.celda;
    return [
      'Los dibujos del candado te suenan. Mira bien las paredes y el suelo de la celda.',
      'Cada dibujo rayado en la celda tiene rayas debajo. Cuéntalas y pon ese número en la rueda que lleva el mismo dibujo. Un grupo tachado son cinco.',
      `Rayas: ${y(orden.map(q => `${el(q)}, ${rayas[q]}`))}. En el candado: ${orden.map(q => rayas[q]).join(', ')}.`,
    ];
  }
  if (k === 'puerta') {
    return [
      'El cierre tiene un hueco redondo partido en dos, con un sol y una luna. Cada ala de la casa guarda una mitad.',
      'Las cuatro ruedas están sobre un camino que va de una casa a una verja, como el del plano. El plano dice qué dibujo va en cada rueda y la placa dice el número de cada dibujo.',
      `El camino pasa por ${y(c.ruta.map(el))}. En la placa son ${y(c.final.map(String))}. Pon ${c.final.join(', ')} y tira de la palanca.`,
    ];
  }
  const [a, b, d] = TIPOS[k].pistas(c.P[k].p);
  const l = Object.values(c.cosas)
    .filter(q => q.de === k)
    .map(q => [q.n, donde(c.loc[q.id])]);
  return [a, `${b} Hace falta: ${l.map(([n, w]) => `${n[0].toLowerCase() + n.slice(1)}, ${w}`).join('; ')}.`, d];
}

const es = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
// Cambia `s` y devuelve qué ha pasado (para el sonido y los avisos) o null si la acción no vale.
export function actua(s, a) {
  if (!a || typeof a !== 'object') return null;
  if (a.t === 'sinreloj') {
    if (s.fin !== 'tarde') return null;
    s.fin = '';
    s.reloj = false;
    return { son: 'clic', txt: 'Seguís sin reloj.' };
  }
  if (s.fin) return null;
  const { t, i, j } = a;
  const h = s.hecho;
  const c = caso(s);
  const O = s.objetos;
  const gana = (k, r) => {
    h[k] = Math.max(1, Math.round(s.usado));
    return { ...r, son: 'abre', hecho: k };
  };
  const ruido = txt => {
    const q = coste(s).ruido;
    s.ruido++;
    if (s.reloj) s.resta = Math.max(0, s.resta - q);
    return { son: 'golpe', txt: txt + (s.reloj ? ` El ruido te cuesta ${q} segundos.` : '') };
  };
  switch (t) {
    case 'celda':
      if (h.celda || !es(i, 4) || ![1, -1].includes(j)) return null;
      s.celda[i] = (s.celda[i] + j + 10) % 10;
      return c.celda.orden.every((k, n) => s.celda[n] === c.celda.rayas[k]) ? gana('celda') : { son: 'rueda' };
    case 'm': {
      const k = a.k;
      if (!Object.hasOwn(c.P, k) || h[k] || !entra(s, c.P[k].sala) || !a.a || typeof a.a !== 'object') return null;
      const T = TIPOS[k];
      const p = c.P[k].p;
      const x = tiene(s, k);
      const r = T.act(p, s.e[k], a.a, x);
      if (!r) return null;
      if (r.ruido) return ruido(r.ruido);
      r.k = k;
      return r.bien || T.ok(p, s.e[k], x) ? gana(k, { ...r, txt: '' }) : r;
    }
    case 'nota':
      if (!Object.hasOwn(c.cosas, i) || !c.cosas[i].nota || s.notas[i] || !alcanza(s, i)) return null;
      s.notas[i] = 1;
      return { son: 'papel' };
    case 'coge':
      if (!Object.hasOwn(c.cosas, i) || c.cosas[i].nota || O[i] || !alcanza(s, i)) return null;
      O[i] = 1;
      return { son: 'coge', objeto: i };
    case 'abre': {
      if (!Object.hasOwn(PUERTAS, i)) return null;
      const p = PUERTAS[i];
      if (O[p.cosa] !== 1) return null;
      O[p.cosa] = 2;
      return { son: 'abre', txt: p.si, puerta: i };
    }
    case 'medalla':
      if (!es(i, 2) || s.medalla[i] || !O[['sol', 'luna'][i]]) return null;
      s.medalla[i] = 1;
      return {
        son: 'clic',
        txt: s.medalla[0] && s.medalla[1] ? 'La medalla está entera y se destapa la cerradura.' : 'Falta la otra mitad.',
      };
    case 'puerta':
      if (h.puerta || !s.medalla[0] || !s.medalla[1] || !es(i, 4) || ![1, -1].includes(j)) return null;
      s.puerta[i] = (s.puerta[i] + j + 10) % 10;
      return { son: 'rueda' };
    case 'tira': {
      if (h.puerta || !s.medalla[0] || !s.medalla[1]) return null;
      if (!c.final.every((v, n) => v === s.puerta[n])) return ruido('La puerta no cede.');
      const r = gana('puerta');
      s.fin = 'libre';
      return r;
    }
    case 'pista': {
      if (!abiertos(s).includes(i)) return null;
      const n = s.pistas[i] || 0;
      if (n >= 3) return null;
      s.pistas[i] = n + 1;
      if (s.reloj && n) s.resta = Math.max(0, s.resta - coste(s).pista);
      return { son: 'papel' };
    }
  }
  return null;
}
// Una partida que llega de fuera (guardada o por la red) solo vale si tiene la forma esperada.
export function vale(s) {
  try {
    if (!s || typeof s !== 'object' || s.v !== 2 || !es(s.dif, 4) || !es(s.sem, 2 ** 31)) return false;
    const ob = o => o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every(v => Number.isFinite(v));
    const l4 = (a, n, m) => Array.isArray(a) && a.length === n && a.every(v => es(v, m));
    if (
      !['resta', 'usado', 'ruido', 'min'].every(k => Number.isFinite(s[k])) ||
      !['', 'libre', 'tarde'].includes(s.fin) ||
      !['hecho', 'objetos', 'pistas', 'notas'].every(k => ob(s[k])) ||
      !l4(s.celda, 4, 10) ||
      !l4(s.puerta, 4, 10) ||
      !l4(s.medalla, 2, 2)
    )
      return false;
    const c = caso(s);
    return (
      Object.keys(s.hecho).every(k => Object.hasOwn(c.nom, k)) &&
      [s.objetos, s.notas].every(o => Object.keys(o).every(k => Object.hasOwn(c.cosas, k))) &&
      c.orden.every(k => s.e && typeof s.e[k] === 'object' && s.e[k] && TIPOS[k].vale(c.P[k].p, s.e[k]))
    );
  } catch {
    return false;
  }
}
export function pasa(s, dt) {
  if (s.fin) return;
  s.usado += dt;
  if (s.reloj && (s.resta -= dt) <= 0) {
    s.resta = 0;
    s.fin = 'tarde';
  }
}
