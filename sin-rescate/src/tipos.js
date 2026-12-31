// Los tipos de puzle, sin gráficos. Cada uno sabe inventarse una versión nueva con solución única, aplicar jugadas y dar sus pistas.
// gen(r, d, x): r es el azar de la partida, d la dificultad (0 a 3). `x.tiene(i)` dice si ya se lleva la pieza i.

export const azarDe = s => {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const ent = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const elige = (r, l) => l[Math.floor(r() * l.length)];
export const mezcla = (r, l) => {
  const a = [...l];
  for (let i = a.length; i-- > 1;) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const seq = n => Array.from({ length: n }, (_, i) => i);
const es = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const lis = (a, l, f) => Array.isArray(a) && a.length === l && a.every(f);
const en = (a, b) => v => Number.isInteger(v) && v >= a && v <= b;
const nulo = f => v => v === null || f(v);
const distintos = (a, no) => {
  const l = a.filter(v => v !== no);
  return new Set(l).size === l.length;
};
const hasta = f => {
  for (let i = 0; i < 4000; i++) {
    const v = f();
    if (v) return v;
  }
  throw new Error('sin versión');
};
function permuta(l, f) {
  const a = [...l];
  const g = k => {
    if (k === a.length) return f(a);
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      if (g(k + 1)) return true;
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  g(0);
}
export const y = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1));
const May = t => t[0].toUpperCase() + t.slice(1);

export const SIMBOLOS = ['luna', 'sol', 'ojo', 'llave', 'corona', 'cuervo', 'rosa', 'torre', 'copa', 'ancla', 'pez', 'barco'];
const EL = new Set(['sol', 'ojo', 'cuervo', 'ancla', 'pez', 'barco']);
export const el = s => (EL.has(s) ? 'el ' : 'la ') + s;
const al = s => ('a ' + el(s)).replace('a el ', 'al ');
const del = s => ('de ' + el(s)).replace('de el ', 'del ');

// Reparte frases ciertas hasta que solo queda una solución, quita las que sobran y las divide en dos hojas que por separado no bastan.
function normas(r, todas, posibles, min, max) {
  const l = mezcla(r, todas);
  let vale = [];
  let q = posibles;
  const pasa = (fs, ps) => ps.filter(p => fs.every(f => f.f(p)));
  for (const f of l) {
    const n = q.filter(f.f);
    if (n.length < q.length) {
      vale.push(f);
      q = n;
    }
    if (q.length === 1) break;
  }
  if (q.length !== 1) return null;
  for (const f of [...vale]) {
    const s = vale.filter(x => x !== f);
    if (pasa(s, posibles).length === 1) vale = s;
  }
  if (vale.length < min || vale.length > max) return null;
  const m = Math.ceil(vale.length / 2);
  const h = [vale.slice(0, m), vale.slice(m)];
  return h.some(x => pasa(x, posibles).length < 2) ? null : h.map(x => x.map(f => f.t));
}

// ---------- 1. fusibles ----------
const fusibles = {
  n: 'El cuadro eléctrico',
  salas: ['sotano', 'cocina', 'bodega', 'vestibulo'],
  gen: (r, d) =>
    hasta(() => {
      const v = mezcla(r, [5, 10, 15, 20, 25, 30, 35, 40])
        .slice(0, 6)
        .sort((a, b) => a - b);
      const tope = v[d < 2 ? 2 : 3];
      const p = mezcla(r, seq(6));
      if (p.slice(0, 3).some(i => v[i] > tope)) return;
      const pide = [0, 1, 2].map(i => v[p[i]] + v[p[i + 3]]);
      if (new Set(pide).size < 3) return;
      const n = new Set();
      permuta(seq(6), a => {
        if (a.slice(0, 3).every(i => v[i] <= tope) && pide.every((q, i) => v[a[i]] + v[a[i + 3]] === q))
          n.add([0, 1, 2].map(i => Math.min(a[i], a[i + 3])).join());
        return n.size > 1;
      });
      return n.size === 1 && { v, tope, pide, sol: p, caja: mezcla(r, seq(6)).slice(0, 2) };
    }),
  LINEAS: ['bombilla', 'libro', 'olla'],
  notas: () => [{ t: 'Cartel de consumo' }],
  piezas: () => [{ n: 'Dos fusibles', d: 'Dos fusibles sueltos. En el cristal llevan escrito cuántos amperios aguantan.' }],
  ini: () => ({ h: Array(6).fill(null) }),
  act(p, e, { i, j }, x) {
    if (!es(i, 6) || !(j === -1 || es(j, 6)) || (p.caja.includes(i) && !x.tiene(0))) return null;
    if (j >= 0 && j < 3 && p.v[i] > p.tope)
      return { son: 'no', txt: `No entra. El hueco de arriba solo admite hasta ${p.tope} A.` };
    const k = e.h.indexOf(i);
    if (k >= 0) e.h[k] = null;
    if (j >= 0) e.h[j] = i;
    return { son: 'clic' };
  },
  ok: (p, e) => p.pide.every((q, n) => e.h[n] !== null && e.h[n + 3] !== null && p.v[e.h[n]] + p.v[e.h[n + 3]] === q),
  vale: (p, e) => lis(e.h, 6, nulo(en(0, 5))) && distintos(e.h, null),
  pistas: p => [
    'Cada línea del cuadro lleva un dibujo. En un cartel salen los mismos dibujos.',
    `El cartel dice cuántos amperios pide cada línea. Los dos fusibles de una línea tienen que sumar eso, y arriba no cabe ninguno de más de ${p.tope} A.`,
    ...[
      y(
        [0, 1, 2].map(
          n =>
            `en la ${n === 1 ? 'del libro' : n ? 'de la olla' : 'de la bombilla'}, ${p.v[p.sol[n]]} arriba y ${p.v[p.sol[n + 3]]} abajo`,
        ),
      ) + '.',
    ].map(May),
  ],
};
// ---------- 2. libros ----------
const libros = {
  n: 'La línea de los libros',
  salas: ['biblioteca', 'despacho', 'vestibulo'],
  gen: (r, d) => {
    const n = 6 + d;
    const c = hasta(() => {
      const a = mezcla(r, seq(n + 1));
      return a.every((v, i) => !i || Math.abs(v - a[i - 1]) > 1) && a;
    }).map(v => +(0.1 + (0.8 * v) / n).toFixed(3));
    const sueltos = mezcla(
      r,
      seq(n - 2).map(i => i + 1),
    ).slice(0, 2);
    const orden = hasta(() => {
      const a = mezcla(r, seq(n));
      return a.filter((v, i) => v === i).length <= 1 && a;
    }).map(v => (sueltos.includes(v) ? -1 : v));
    return { n, c, sueltos, orden };
  },
  notas: () => [{ t: 'Estampa de las montañas' }],
  piezas: () => [0, 1].map(() => ({ n: 'Tomo verde', d: 'Un tomo verde con un trazo dorado en el lomo.' })),
  ini: p => ({ l: [...p.orden] }),
  act(p, e, { t, i, j }, x) {
    if (t === 'pon') {
      const b = p.sueltos[i];
      if (b === undefined || !x.tiene(i) || e.l.includes(b) || !es(j, p.n)) return null;
      if (e.l[j] !== -1) return { son: 'no', txt: 'Ahí ya hay un libro. Ponlo en un hueco vacío.' };
      e.l[j] = b;
      return { son: 'libro' };
    }
    if (!es(i, p.n) || !es(j, p.n) || i === j) return null;
    [e.l[i], e.l[j]] = [e.l[j], e.l[i]];
    return { son: 'libro' };
  },
  ok: (p, e) => e.l.every((b, n) => b === n),
  vale: (p, e) => lis(e.l, p.n, en(-1, p.n - 1)) && distintos(e.l, -1),
  pistas: () => [
    'Los lomos llevan un trazo dorado. Hay una estampa en la que sale la misma línea.',
    'El trazo forma el perfil de las montañas de la estampa. Faltan dos tomos. Ordénalos para que la línea no dé saltos.',
    'La línea sale de la marca de la izquierda y cada tomo empieza a la altura en la que acaba el anterior. Los que tienen un punto verde ya están en su sitio.',
  ],
};
// ---------- 3. llaves ----------
const METAL = ['hierro', 'cobre', 'latón', 'plata', 'negra', 'hueso'];
const lla = k => 'la ' + (k === 'negra' ? '' : 'de ') + k;
const llaves = {
  n: 'El llavero',
  METAL,
  salas: ['despacho', 'biblioteca', 'vestibulo', 'cocina', 'bodega'],
  gen: (r, d) =>
    hasta(() => {
      const n = [4, 5, 5, 6][d];
      const k = mezcla(r, METAL).slice(0, n);
      const sol = mezcla(r, seq(n));
      const pos = [];
      permuta(seq(n), a => {
        const p = Array(n);
        a.forEach((v, i) => (p[v] = i));
        pos.push(p);
      });
      const P = Array(n);
      sol.forEach((v, i) => (P[v] = i));
      const fs = [];
      const pon = (t, f) => f(P) && fs.push({ t: May(t), f });
      const ex = v => v === 0 || v === n - 1;
      for (let a = 0; a < n; a++) {
        pon(`${lla(k[a])} cuelga en un extremo.`, p => ex(p[a]));
        if (r() < 0.4) pon(`${lla(k[a])} no está en un extremo.`, p => !ex(p[a]));
        for (let b = 0; b < n; b++) {
          if (a !== b) {
            if (r() < 0.5) pon(`${lla(k[a])} está más a la izquierda que ${lla(k[b])}.`, p => p[a] < p[b]);
            if (r() < 0.5) pon(`${lla(k[a])} va justo a la derecha de ${lla(k[b])}.`, p => p[a] === p[b] + 1);
            if (a < b) {
              pon(`${lla(k[a])} y ${lla(k[b])} van juntas.`, p => Math.abs(p[a] - p[b]) === 1);
              if (r() < 0.5) pon(`${lla(k[a])} y ${lla(k[b])} no van juntas.`, p => Math.abs(p[a] - p[b]) !== 1);
            }
          }
        }
      }
      const h = normas(r, fs, pos, d ? 4 : 3, 6);
      return h && { k, sol, h };
    }),
  notas: () => [{ t: 'Normas del llavero, hoja 1' }, { t: 'Normas del llavero, hoja 2' }],
  piezas: () => [],
  ini: p => ({ g: p.k.map(() => null) }),
  act(p, e, { i, j }) {
    const n = p.k.length;
    if (!es(i, n) || !(j === -1 || es(j, n))) return null;
    const k = e.g.indexOf(i);
    const o = j >= 0 ? e.g[j] : null;
    if (k >= 0) e.g[k] = null;
    if (j >= 0) {
      if (k >= 0) e.g[k] = o;
      e.g[j] = i;
    }
    return { son: 'llave' };
  },
  ok: (p, e) => p.sol.every((v, i) => e.g[i] === v),
  vale: (p, e) => lis(e.g, p.k.length, nulo(en(0, p.k.length - 1))) && distintos(e.g, null),
  pistas: p => [
    'El armario tiene un orden. Alguien lo dejó escrito, pero no en una sola hoja.',
    'Con las dos hojas del llavero se descartan todos los órdenes menos uno. Empieza por las llaves que solo pueden ir en uno o dos ganchos.',
    `De izquierda a derecha: ${y(p.sol.map(v => lla(p.k[v])))}.`,
  ],
};
// ---------- 4. espejos ----------
const EW = 6;
const EH = 5;
export function rayo(p, giros) {
  let x = -1;
  let y = p.entra;
  let dx = 1;
  let dy = 0;
  const camino = [[x, y]];
  const toca = new Set();
  for (let n = 0; n < 90; n++) {
    x += dx;
    y += dy;
    camino.push([x, y]);
    const c = p.g[y]?.[x];
    if (c === undefined || c === '#') break;
    if (c === 'o') toca.add(x + ',' + y);
    if (c === '/') {
      const i = p.m.findIndex(e => e[0] === x && e[1] === y);
      [dx, dy] = giros[i] ? [dy, dx] : [-dy, -dx];
    }
  }
  return { camino, toca, x, y };
}
const espejoBien = (p, g) => {
  const r = rayo(p, g);
  return r.toca.size === p.o.length && r.x === EW && r.y === p.sale;
};
const espejos = {
  n: 'La caja de espejos',
  salas: ['despacho', 'biblioteca', 'vestibulo', 'sotano', 'bodega'],
  gen: (r, d) =>
    hasta(() => {
      const quiere = [4, 6, 6, 8][d];
      const g = Array.from({ length: EH }, () => Array(EW).fill('.'));
      const entra = ent(r, 0, EH - 1);
      let x = -1;
      let y = entra;
      let dx = 1;
      let dy = 0;
      let n = 0;
      const uso = [];
      const giro = {};
      for (let k = 0; k < 60; k++) {
        x += dx;
        y += dy;
        if (x === EW) break;
        if (x < 0 || y < 0 || y >= EH) return;
        if (g[y][x] === '/') return;
        const ya = uso.some(u => u[0] === x && u[1] === y);
        if (!ya && n < quiere && r() < 0.5) {
          const v = r() < 0.5 ? 1 : 0;
          g[y][x] = '/';
          giro[x + ',' + y] = v;
          n++;
          [dx, dy] = v ? [dy, dx] : [-dy, -dx];
        } else {
          uso.push([x, y]);
        }
      }
      if (x !== EW || n !== quiere) return;
      const rec = uso.filter(u => g[u[1]][u[0]] === '.');
      const co = mezcla(
        r,
        rec.map(u => u.join()).filter((v, i, a) => a.indexOf(v) === i),
      ).slice(0, d ? 4 : 3);
      if (co.length < 3) return;
      for (const c of co) {
        const [a, b] = c.split(',');
        g[b][a] = 'o';
      }
      const pisa = new Set(rec.map(u => u.join()));
      let libres = [];
      g.forEach((f, b) =>
        f.forEach((c, a) => {
          if (c === '.' && !pisa.has(a + ',' + b)) libres.push([a, b]);
        }),
      );
      libres = mezcla(r, libres);
      for (const [a, b] of libres.splice(0, 2 + (d > 1))) g[b][a] = '/';
      for (const [a, b] of libres.splice(0, 3)) g[b][a] = '#';
      const m = [];
      const o = [];
      g.forEach((f, b) =>
        f.forEach((c, a) => {
          if (c === '/') m.push([a, b]);
          if (c === 'o') o.push([a, b]);
        }),
      );
      const p = { g: g.map(f => f.join('')), entra, sale: y, m, o };
      p.sol = m.map(([a, b]) => giro[a + ',' + b] ?? 0);
      if (!espejoBien(p, p.sol)) return;
      const cam = new Set();
      for (let k = 0; k < 1 << m.length; k++) {
        const q = m.map((_, i) => (k >> i) & 1);
        if (espejoBien(p, q)) cam.add(rayo(p, q).camino.join(' '));
      }
      if (cam.size !== 1) return;
      p.real = m.map(([a, b]) => giro[a + ',' + b] !== undefined);
      const ini = m.map(() => ent(r, 0, 1));
      if (ini.filter((v, i) => p.real[i] && v !== p.sol[i]).length < Math.min(3, quiere - 1)) return;
      p.ini = ini;
      return p;
    }),
  notas: () => [],
  piezas: () => [{ n: 'Lente de cristal', d: 'Una lente redonda con el borde de latón.' }],
  ini: p => ({ g: [...p.ini], lente: 0 }),
  act(p, e, { t, i }, x) {
    if (t === 'lente') {
      if (e.lente || !x.tiene(0)) return null;
      e.lente = 1;
      return { son: 'clic', txt: 'La lente encaja y se enciende la luz.' };
    }
    if (!e.lente || !es(i, p.m.length)) return null;
    e.g[i] ^= 1;
    return { son: 'rueda' };
  },
  ok: (p, e) => !!e.lente && espejoBien(p, e.g),
  vale: (p, e) => lis(e.g, p.m.length, en(0, 1)) && en(0, 1)(e.lente),
  pistas: p => [
    'La luz sale borrosa. En el soporte falta una pieza redonda de cristal.',
    `Con la lente puesta, gira los espejos. Hay ${p.o.length} cristales, y cada uno que cruza la luz enciende una bombilla encima de la salida.`,
    'Sigue la luz desde la entrada y gira cada espejo que toque para llevarla al siguiente cristal. Los que tienen un punto verde ya están bien. Gira los demás.',
  ],
};
// ---------- 5. tarros ----------
const COSAS = [
  ['Sal', 0xe8e4d8],
  ['Arroz', 0xd8c89a],
  ['Café', 0x5a3a24],
  ['Azúcar', 0xe0dcd0],
  ['Harina', 0xd8d0c0],
  ['Canela', 0x9a5a30],
  ['Té', 0x4a4a28],
  ['Lentejas', 0x7a5a30],
  ['Pimentón', 0x9a3018],
  ['Maíz', 0xd8a840],
];
const parejas = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
];
const ternas = [];
for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) for (let c = b + 1; c < 5; c++) ternas.push([a, b, c]);
const tarros = {
  n: 'Los tarros y el montaplatos',
  COSAS,
  puestos: ['k4'],
  gen: (r, d) =>
    hasta(() => {
      // se pueden deducir todos los pesos si las parejas que marcan forman un ciclo impar que llega a todos
      const c = mezcla(r, seq(10)).slice(0, 5);
      const v = mezcla(r, seq(9 + d))
        .slice(0, 5)
        .map(q => q + 1);
      const min = ent(r, 6, 9);
      const col = [0, null, null, null, null];
      const ari = parejas.filter(([a, b]) => v[a] + v[b] >= min);
      if (ari.length > 8 - d || ari.length < 5 || Math.max(...ari.map(([a, b]) => v[a] + v[b])) > min + 10) return;
      let impar = false;
      for (let k = 0; k < 6; k++) {
        for (const [a, b] of ari) {
          if (col[a] !== null && col[b] === null) col[b] = 1 - col[a];
          else if (col[b] !== null && col[a] === null) col[a] = 1 - col[b];
          else if (col[a] !== null && col[a] === col[b]) impar = true;
        }
      }
      if (!impar || col.includes(null)) return;
      const s = ternas.map(t => t.reduce((a, i) => a + v[i], 0));
      const k = ent(r, 0, 9);
      if (s.filter(q => q === s[k]).length > 1) return;
      return { c, v, min, sube: s[k], sol: ternas[k] };
    }),
  notas: () => [{ t: 'Contrapeso del montaplatos', fija: 'contrapeso' }],
  piezas: p =>
    [3, 4].map(i => ({
      n: `Tarro: ${COSAS[p.c[i]][0].toLowerCase()}`,
      d: `Un tarro de cocina: ${COSAS[p.c[i]][0].toLowerCase()}. Lo dejas junto a la báscula.`,
    })),
  ini: () => ({ b: [], m: [] }),
  act(p, e, { t, i, j }, x) {
    if (t === 'sube') {
      if (!e.m.length) return null;
      const q = e.m.reduce((a, n) => a + p.v[n], 0);
      return e.m.length === 3 && q === p.sube
        ? { son: 'abre', bien: 1 }
        : {
            ruido:
              e.m.length < 3
                ? 'El montaplatos pide tres tarros y se atasca.'
                : q < p.sube
                  ? 'El montaplatos sube de golpe: pesa poco.'
                  : 'El montaplatos cruje y no sube: pesa demasiado.',
          };
    }
    if (!es(i, 5) || !es(j, 3) || (i > 2 && !x.tiene(i - 3))) return null;
    const l = [null, e.b, e.m][j];
    if (l && !l.includes(i) && l.length >= (j === 1 ? 2 : 3)) {
      return {
        son: 'no',
        txt: j === 1 ? 'En la báscula no caben más de dos tarros.' : 'En el montaplatos no caben más de tres tarros.',
      };
    }
    e.b = e.b.filter(q => q !== i);
    e.m = e.m.filter(q => q !== i);
    if (l) (j === 1 ? e.b : e.m).push(i);
    return { son: 'tarro' };
  },
  ok: () => false,
  vale: (p, e) =>
    [
      [e.b, 2],
      [e.m, 3],
    ].every(([a, m]) => Array.isArray(a) && a.length <= m && a.every(en(0, 4))) && distintos([...e.b, ...e.m], null),
  pistas: p => {
    const N = i => COSAS[p.c[i]][0].toLowerCase();
    return [
      'El montaplatos es una balanza: sube cuando la carga pesa lo mismo que su contrapeso.',
      `El contrapeso cuelga junto a la puerta y lleva grabado ${p.sube} kg. En la bandeja caben tres tarros. Pesa los tarros de dos en dos y compara para sacar lo que pesa cada uno.`,
      `Pesan: ${y(seq(5).map(i => `${N(i)} ${p.v[i]}`))}. Los tres que suman ${p.sube} son ${y(p.sol.map(N))}.`,
    ];
  },
};
// ---------- 6. botellero ----------
export const DIBUJOS = {
  // cada dibujo tiene una sola solución con los números de los bordes
  corona: ['1001001', '1011101', '1111111', '1111111', '0111110', '0000000', '1111111'],
  torre: ['1101011', '1111111', '0111110', '0110110', '0111110', '0110110', '1110111'],
  copa: ['1111111', '1111111', '0111110', '0011100', '0001000', '0001000', '0111110'],
  ancla: ['0011100', '0010100', '0011100', '1001001', '1101011', '0111110', '0011100'],
  llave: ['0111000', '1101100', '0111000', '0010000', '0011100', '0010000', '0011100'],
  casa: ['0001000', '0011100', '0111110', '1111111', '0110110', '0110110', '0111110'],
  pez: ['0000000', '0111001', '1111111', '1011110', '1111111', '0111001', '0000000'],
  barco: ['0001000', '0011000', '0111000', '1111000', '0001000', '1111111', '0111110'],
  seta: ['0011100', '0111110', '1111111', '1111111', '0011100', '0011100', '0111110'],
  espada: ['0001000', '0001000', '0001000', '0001000', '0111110', '0001000', '0011100'],
  gato: ['1000100', '1111100', '1010100', '1111101', '0111001', '0111111', '0101011'],
};
export const cuenta = l => {
  const o = [];
  let n = 0;
  for (const v of [...l, 0]) {
    if (+v) {
      n++;
    } else if (n) {
      o.push(n);
      n = 0;
    }
  }
  return o.length ? o : [0];
};
const botBien = (p, e) => e.b.every((f, y) => f.every((v, x) => v === +DIBUJOS[p.k][y][x]));
const botellas = {
  n: 'El botellero',
  puestos: ['g1'],
  nuncaCon: 'fijo',
  gen: r => {
    const ks = mezcla(r, Object.keys(DIBUJOS)).slice(0, 4);
    const k = ks[0];
    const q = DIBUJOS[k];
    return { k, t: mezcla(r, ks), f: q.map(cuenta), c: seq(7).map(x => cuenta(q.map(f => f[x]))) };
  },
  bien: botBien,
  notas: () => [{ t: 'Botellero de muestra' }],
  piezas: () => [],
  ini: () => ({ b: seq(7).map(() => Array(7).fill(0)) }),
  act(p, e, { t, i, j }) {
    if (t === 'tonel') {
      if (!es(i, 4)) return null;
      if (!botBien(p, e)) return { son: 'no', txt: 'El grifo no gira. Algo lo une al botellero.' };
      return p.t[i] === p.k ? { son: 'abre', bien: 1 } : { ruido: 'Ese tonel está vacío y retumba.' };
    }
    if (t !== 'bot' || !es(i, 7) || !es(j, 7)) return null;
    e.b[i][j] ^= 1;
    return { son: 'botella', txt: botBien(p, e) ? 'Las botellas hacen un dibujo. ¿Dónde lo has visto?' : '' };
  },
  ok: () => false,
  vale: (p, e) => lis(e.b, 7, f => lis(f, 7, en(0, 1))),
  pistas: p => [
    'Los números de los bordes no son cantidades sueltas. Hay una hoja con un botellero pequeño ya resuelto.',
    'Cada número son botellas seguidas, y entre dos grupos queda al menos un hueco. Al terminar sale un dibujo, y uno de los toneles lleva el mismo.',
    `Por filas, de arriba abajo, con botella en los puntos negros: ${DIBUJOS[p.k].map(f => f.replace(/1/g, '●').replace(/0/g, '○')).join('  ')}. Luego abre el tonel que lleva ese dibujo.`,
  ],
};
// ---------- 7. láminas ----------
const laminas = {
  n: 'Las láminas del jardín',
  salas: ['bodega', 'despacho', 'biblioteca', 'vestibulo', 'cocina'],
  COL: ['roja', 'azul', 'verde', 'amarilla'],
  gen: (r, d) => {
    const k = d < 2 ? 3 : 4;
    const n = 7 + d;
    const q = [
      [0.08, 0.9],
      [0.1, 0.6 + r() * 0.1],
    ];
    for (let i = 1; i < n; i++) q.push([0.12 + (0.72 * i) / n, i % 2 ? 0.12 + r() * 0.3 : 0.5 + r() * 0.38]);
    q.push([0.9, 0.4], [0.93, 0.1]);
    return {
      k,
      c: q.map(a => a.map(v => +v.toFixed(3))),
      ini: seq(k).map(() => ent(r, 1, 3)),
      arb: seq(12).map(() => [+r().toFixed(2), +r().toFixed(2)]),
    };
  },
  notas: () => [],
  piezas: p => [
    { n: `${p.k === 3 ? 'Tres' : 'Cuatro'} láminas`, d: 'Láminas transparentes con trazos sueltos, cada una de un color.' },
  ],
  ini: p => ({ g: [...p.ini], puestas: 0 }),
  act(p, e, { t, i }, x) {
    if (t === 'pon') {
      if (e.puestas || !x.tiene(0)) return null;
      e.puestas = 1;
      return { son: 'papel', txt: 'Las láminas encajan en sus pinzas.' };
    }
    if (!e.puestas || !es(i, p.k)) return null;
    e.g[i] = (e.g[i] + 1) % 4;
    return { son: 'papel' };
  },
  ok: (p, e) => !!e.puestas && e.g.every(v => !v),
  vale: (p, e) => lis(e.g, p.k, en(0, 3)) && en(0, 1)(e.puestas),
  pistas: p => [
    'El plano del jardín está sin camino y tiene pinzas vacías de colores.',
    'Las láminas se giran con los botones de su color hasta que los trazos formen un solo camino de la casa a la verja.',
    `Empieza por la lámina que tiene el trazo pegado a la casa y sigue con la que lo continúa. Ahora mismo, contando desde el principio: ${y(p.ini.map((v, i) => `la ${laminas.COL[i]} pedía ${4 - v} ${4 - v > 1 ? 'giros' : 'giro'}`))}.`,
  ],
};
// ---------- 8. retratos ----------
const retratos = {
  n: 'Los retratos de la familia',
  salas: ['vestibulo', 'biblioteca', 'despacho'],
  gen: (r, d) =>
    hasta(() => {
      const n = [4, 5, 6, 6][d];
      const s = mezcla(r, SIMBOLOS).slice(0, n);
      const pa = [-1];
      const ed = [0];
      const na = [1790 + ent(r, 0, 25)];
      const ni = [0];
      for (let i = 1; i < n; i++) {
        const q = ent(r, Math.max(0, i - 3), i - 1);
        if (ni[q] >= 3 || pa.filter(v => v === q).length >= 2) return;
        pa.push(q);
        ed.push(ent(r, 18, 39));
        na.push(na[q] + ed[i]);
        ni.push(ni[q] + 1);
      }
      if (Math.max(...ni) < 2 || new Set(na).size < n) return;
      const ord = seq(n).sort((a, b) => na[a] - na[b]);
      if (d && ord.every((v, i) => v === i)) return;
      return { s, pa, ed, na, ni, ord, sitio: mezcla(r, seq(n)), aparte: d > 1 };
    }),
  notas: p => (p.aparte ? [{ t: 'Árbol de la familia' }, { t: 'Edades de los padres' }] : [{ t: 'Árbol de la familia' }]),
  piezas: () => [],
  ini: () => ({ l: [] }),
  act(p, e, { i }) {
    if (!es(i, p.s.length) || e.l.includes(i)) return null;
    if (p.ord[e.l.length] !== i) {
      e.l = [];
      return { son: 'no', txt: 'Los marcos vuelven a su sitio. Ese no iba ahora.' };
    }
    e.l.push(i);
    return { son: 'clic' };
  },
  ok: (p, e) => e.l.length === p.s.length,
  vale: (p, e) => Array.isArray(e.l) && e.l.length <= p.s.length && e.l.every((v, i) => v === p.ord[i]),
  pistas: p => [
    'Debajo de los retratos pone un orden. Hay un árbol de la familia con los mismos dibujos.',
    'El árbol dice de quién es hijo cada uno y qué edad tenía su padre o su madre cuando nació. Suma las edades desde arriba para saber quién nació antes.',
    `Contando los años desde el primero: ${y(p.ord.map(i => `${el(p.s[i])}${i ? ` a los ${p.na[i] - p.na[0]}` : ''}`))}. Toca los retratos en ese orden.`,
  ],
};
// ---------- 9. reloj ----------
const COSASDIA = [
  'Cena',
  'Café en el despacho',
  'Ronda por el jardín',
  'Paseo de los perros',
  'Cierre de la verja',
  'Copa junto al fuego',
  'Partida de cartas',
  'Apagar las luces',
  'Llamada de teléfono',
];
const horaTxt = m => {
  m = ((m % 720) + 720) % 720;
  return `${(m / 60) | 0 || 12}:${String(m % 60).padStart(2, '0')}`;
};
const rato = m =>
  m < 60 ? `${m} minutos` : `${(m / 60) | 0} ${m < 120 ? 'hora' : 'horas'}${m % 60 ? ` y ${m % 60} minutos` : ''}`;
const reloj = {
  n: 'El reloj parado',
  salas: ['vestibulo', 'biblioteca', 'despacho', 'cocina', 'sotano'],
  gen: (r, d) => {
    const n = 3 + d;
    const c = mezcla(r, COSASDIA).slice(0, n);
    const paso = d ? 5 : 15;
    const h = [ent(r, 0, 720 / paso - 1) * paso];
    const f = [[c[0], `a las ${horaTxt(h[0])}`]];
    for (let i = 1; i < n; i++) {
      const m = ent(r, 1, (130 / paso) | 0) * paso;
      const antes = r() < 0.4;
      h.push(h[i - 1] + (antes ? -m : m));
      f.push([c[i], `${rato(m)} ${antes ? 'antes' : 'después'} de: ${c[i - 1].toLowerCase()}`]);
    }
    const hoja = [[], []];
    f.forEach((q, i) => hoja[i % 2].push(q));
    const t = ((h[n - 1] % 720) + 720) % 720;
    return {
      q: c[n - 1],
      hoja: hoja.map(l => mezcla(r, l)),
      t,
      h: h.map(v => ((v % 720) + 720) % 720),
      c,
      ini: (t + ent(r, 20, 120) * 5) % 720,
    };
  },
  notas: () => [{ t: 'Rutina de la casa, hoja 1' }, { t: 'Rutina de la casa, hoja 2' }],
  piezas: () => [],
  ini: p => ({ t: p.ini }),
  act(p, e, { d }) {
    if (![60, -60, 5, -5].includes(d)) return null;
    e.t = (e.t + d + 720) % 720;
    return { son: 'rueda' };
  },
  ok: (p, e) => e.t === p.t,
  vale: (p, e) => en(0, 719)(e.t) && e.t % 5 === 0,
  pistas: p => [
    'El reloj lleva una placa con algo que se hace en la casa cada noche. Hay que ponerlo a esa hora.',
    `Las dos hojas de la rutina se completan. Busca «${p.q}» y sigue hacia atrás hasta la única línea que dice una hora.`,
    `${p.c.map((c, i) => `${c}, ${horaTxt(p.h[i])}`).join('. ')}. Pon el reloj a las ${horaTxt(p.t)}.`,
  ],
};
// ---------- 10. tuberías ----------  bits: 1 arriba, 2 derecha, 4 abajo, 8 izquierda
const FORMAS = { r: 5, c: 3, t: 7 };
const gira = (b, n) => {
  for (; n--;) b = ((b << 1) | (b >> 3)) & 15;
  return b;
};
const DIR = [
  [0, -1, 1, 4],
  [1, 0, 2, 8],
  [0, 1, 4, 1],
  [-1, 0, 8, 2],
];
export function agua(p, e, hay) {
  const vis = new Set();
  const pila = [];
  const ab = i => (hay(i) ? gira(FORMAS[p.f[i]], e.g[i]) : 0);
  const i0 = p.a * p.w;
  if (ab(i0) & 8) {
    vis.add(i0);
    pila.push(i0);
  }
  while (pila.length) {
    const i = pila.pop();
    const x = i % p.w;
    const y = (i / p.w) | 0;
    for (const [dx, dy, s, v] of DIR) {
      const X = x + dx;
      const Y = y + dy;
      const j = Y * p.w + X;
      if (ab(i) & s && X >= 0 && X < p.w && Y >= 0 && Y < p.h && !vis.has(j) && ab(j) & v) {
        vis.add(j);
        pila.push(j);
      }
    }
  }
  const f = p.b * p.w + p.w - 1;
  return { vis, ok: vis.has(f) && !!(ab(f) & 2) };
}
const hayT = (p, x) => i => {
  const k = p.falta.indexOf(i);
  return k < 0 || x.tiene(k);
};
const tuberias = {
  n: 'Las tuberías',
  salas: ['sotano', 'cocina', 'bodega'],
  hay: hayT,
  gen: (r, d) =>
    hasta(() => {
      const [w, h] = [
        [4, 3],
        [5, 3],
        [5, 4],
        [6, 4],
      ][d];
      const a = ent(r, 0, h - 1);
      const b = ent(r, 0, h - 1);
      const min = w + [2, 3, 5, 7][d];
      let x = 0;
      let y = a;
      const v = [a * w];
      const ds = [8];
      for (;;) {
        if (x === w - 1 && y === b && v.length >= min) break;
        const o = mezcla(r, DIR).filter(
          ([dx, dy]) => x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !v.includes((y + dy) * w + x + dx),
        );
        if (!o.length) return;
        const q = o[0];
        ds[ds.length - 1] |= q[2];
        x += q[0];
        y += q[1];
        v.push(y * w + x);
        ds.push(q[3]);
      }
      ds[ds.length - 1] |= 2;
      const forma = b => (b === 5 || b === 10 ? 'r' : 'c');
      const f = seq(w * h).map(i => {
        const k = v.indexOf(i);
        return k >= 0 ? forma(ds[k]) : elige(r, ['r', 'c', 't', 'c']);
      });
      const sol = seq(w * h).map(() => null);
      v.forEach((i, k) => {
        for (let n = 0; n < 4; n++) if (sol[i] === null && gira(FORMAS[f[i]], n) === ds[k]) sol[i] = n;
      });
      const p = { w, h, a, b, f, sol, v, falta: d < 2 ? [v[0]] : [v[0], v.at(-1)], ini: f.map(() => ent(r, 0, 3)) };
      if (
        agua(p, { g: p.ini }, () => true).ok ||
        v.filter(i => gira(FORMAS[f[i]], p.ini[i]) !== gira(FORMAS[f[i]], sol[i])).length < v.length * 0.5
      )
        return;
      return p;
    }),
  notas: () => [],
  piezas: p => p.falta.map(() => ({ n: 'Tramo de tubería', d: 'Un tramo de tubería de cobre. Encaja en un hueco cuadrado.' })),
  ini: p => ({ g: [...p.ini] }),
  act(p, e, { i }, x) {
    if (!es(i, p.f.length)) return null;
    if (!hayT(p, x)(i)) return { son: 'no', txt: 'Aquí falta un tramo de tubería.' };
    e.g[i] = (e.g[i] + 1) % 4;
    return { son: 'rueda' };
  },
  ok: (p, e, x) => agua(p, e, hayT(p, x)).ok,
  vale: (p, e) => lis(e.g, p.f.length, en(0, 3)),
  pistas: p => [
    p.falta.length > 1
      ? 'Faltan dos tramos: el primero y el último. Sin ellos no puede pasar el agua.'
      : 'Falta el primer tramo. Sin él no entra el agua.',
    'Gira los tramos para llevar el agua de la entrada, a la izquierda, a la salida, a la derecha. Los tramos por los que ya pasa el agua se ven azules.',
    `Desde la entrada, el agua hace este recorrido: ${p.v
      .map((v, k) => {
        const n = p.v[k + 1];
        return n === undefined ? 'salida' : n === v + 1 ? 'derecha' : n === v - 1 ? 'izquierda' : n > v ? 'abajo' : 'arriba';
      })
      .join(', ')}.`,
  ],
};
// ---------- 11. caja fuerte ----------
const caja = {
  n: 'La caja fuerte',
  salas: ['despacho', 'biblioteca', 'vestibulo', 'cocina'],
  gen: (r, d, x) =>
    hasta(() => {
      const n = [3, 3, 4, 4][d];
      const s = mezcla(
        r,
        SIMBOLOS.filter(k => !x.no.includes(k)),
      ).slice(0, n);
      const v = mezcla(r, seq(9))
        .slice(0, n)
        .map(q => q + 1);
      const pos = [];
      const g = a => {
        if (a.length === n) return pos.push(a);
        for (let k = 1; k < 10; k++) if (!a.includes(k)) g([...a, k]);
      };
      g([]);
      const fs = [];
      const pon = (t, f) => fs.push({ t: [...t, f(v)], f: p => f(p) === f(v) });
      for (let a = 0; a < n; a++) {
        for (let b = a + 1; b < n; b++) {
          pon([s[a], '+', s[b]], p => p[a] + p[b]);
          if (v[a] > v[b]) pon([s[a], '-', s[b]], p => p[a] - p[b]);
          else pon([s[b], '-', s[a]], p => p[b] - p[a]);
          if (d > 1) for (let c = b + 1; c < n; c++) pon([s[a], '+', s[b], '+', s[c]], p => p[a] + p[b] + p[c]);
        }
      }
      if (d < 1) pon([s[0], '+', s[0]], p => 2 * p[0]);
      const h = normas(r, fs, pos, 3 - (d < 1), 5);
      return h && { s, v, h };
    }),
  notas: () => [{ t: 'Cuentas rotas, primera mitad' }, { t: 'Cuentas rotas, segunda mitad' }],
  piezas: () => [],
  ini: p => ({ r: p.s.map(() => 0) }),
  act(p, e, { i, j }) {
    if (!es(i, p.s.length) || ![1, -1].includes(j)) return null;
    e.r[i] = (e.r[i] + j + 10) % 10;
    return { son: 'rueda' };
  },
  ok: (p, e) => p.v.every((v, i) => e.r[i] === v),
  vale: (p, e) => lis(e.r, p.s.length, en(0, 9)),
  pistas: p => [
    'Las ruedas llevan dibujos, y alguien hizo cuentas con esos mismos dibujos en una hoja que se rompió.',
    'Cada dibujo vale siempre lo mismo, del 1 al 9, y no hay dos iguales. Junta las cuentas de las dos mitades y prueba con la que menos opciones deje.',
    `Valen: ${y(p.s.map((s, i) => `${el(s)}, ${p.v[i]}`))}.`,
  ],
};
// ---------- 12. campanillas ----------
const campanas = {
  n: 'Las campanillas del servicio',
  salas: ['cocina', 'vestibulo', 'sotano', 'despacho'],
  gen: (r, d) => {
    const n = 5 + (d > 1);
    const s = mezcla(r, SIMBOLOS).slice(0, n);
    const cable = hasta(() => {
      const a = mezcla(r, seq(n));
      return a.filter((v, i) => v === i).length < 2 && a;
    });
    const m = [4, 5, 6, 7][d];
    const o = [];
    while (o.length < m) {
      const q = ent(r, 0, n - 1);
      if (q !== o.at(-1) && (d > 1 || !o.includes(q))) o.push(q);
    }
    return { s, cable, o };
  },
  notas: () => [{ t: 'Avisos de la noche' }],
  piezas: () => [],
  ini: () => ({ l: 0 }),
  act(p, e, { i }) {
    if (!es(i, p.s.length)) return null;
    const c = p.cable[i];
    const b = p.o[e.l] === c;
    if (!b) {
      const h = e.l;
      e.l = p.o[0] === c ? 1 : 0;
      return {
        son: 'campanilla',
        suena: c,
        txt: h ? 'Ha sonado otra campanilla. La cuenta empieza de nuevo.' : `Ha sonado la campanilla ${del(p.s[c])}.`,
      };
    }
    e.l++;
    return { son: 'campanilla', suena: c, txt: `Ha sonado la campanilla ${del(p.s[c])}.` };
  },
  ok: (p, e) => e.l === p.o.length,
  vale: (p, e) => en(0, p.o.length)(e.l),
  pistas: p => [
    'Cada tirador hace sonar una campanilla, pero los cables se cruzan por el camino. Hay una lista con los mismos dibujos.',
    'La lista dice en qué orden tienen que sonar. Sigue cada cable desde la campanilla hasta su tirador.',
    `Contando los tiradores de izquierda a derecha, tira del ${y(p.o.map(c => String(p.cable.indexOf(c) + 1)))}, en ese orden.`,
  ],
};
// ---------- 13. escudo ----------
const vecinos = i => [i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(v => v >= 0 && v < 9);
const escudo = {
  n: 'El escudo partido',
  salas: ['vestibulo', 'biblioteca', 'despacho', 'bodega'],
  gen: (r, d) => {
    const s = mezcla(r, SIMBOLOS).slice(0, 4);
    const t = mezcla(r, seq(6)).slice(0, 4);
    const ini = hasta(() => {
      const a = seq(9);
      let h = 8;
      let u = -1;
      for (let k = 0; k < [8, 14, 24, 44][d]; k++) {
        const o = vecinos(h).filter(v => v !== u);
        const q = elige(r, o);
        a[h] = a[q];
        a[q] = 8;
        u = h;
        h = q;
      }
      return a.filter((v, i) => v !== i).length > 3 + d && a;
    });
    return { s, t, ini };
  },
  notas: () => [{ t: 'Escudo de la familia' }],
  piezas: () => [{ n: 'Azulejo del escudo', d: 'Un azulejo con un trozo de dibujo. Es la esquina de algo más grande.' }],
  ini: p => ({ a: [...p.ini], puesta: 0 }),
  act(p, e, { i }, x) {
    if (!es(i, 9) || e.puesta) return null;
    const h = e.a.indexOf(8);
    if (i === h) {
      if (!x.tiene(0)) return { son: 'no', txt: 'En este hueco falta un azulejo.' };
      if (!e.a.every((v, k) => v === k))
        return { son: 'no', txt: 'El azulejo cabe, pero su dibujo no casa con los de al lado. Todavía no.' };
      e.puesta = 1;
      return { son: 'clic' };
    }
    if (!vecinos(h).includes(i)) return { son: 'no', txt: 'Ese no se puede mover: no tiene el hueco al lado.' };
    e.a[h] = e.a[i];
    e.a[i] = 8;
    return { son: 'rueda' };
  },
  ok: (p, e) => !!e.puesta,
  vale: (p, e) => lis(e.a, 9, en(0, 8)) && distintos(e.a, null) && en(0, 1)(e.puesta),
  pistas: () => [
    'Los azulejos se deslizan hacia el hueco. El dibujo entero está en un papel.',
    'Ordena los ocho azulejos como en el papel, con el hueco abajo a la derecha, y pon ahí el que falta. Empieza por la fila de arriba.',
    'Haz la fila de arriba de izquierda a derecha. Luego la columna izquierda. Los cuatro que quedan se ordenan dándoles vueltas. Los azulejos con un punto verde ya están en su sitio.',
  ],
};
// ---------- 14. engranajes ----------
const engranajes = {
  n: 'Los engranajes',
  salas: ['sotano', 'biblioteca', 'bodega', 'cocina', 'despacho'],
  gen: (r, d) =>
    hasta(() => {
      const k = [2, 3, 3, 4][d];
      const tr = [2, 3, 4, 5, 6, 7];
      const g = mezcla(r, tr).slice(0, Math.min(6, k + 1 + (d > 0)));
      const sol = mezcla(r, seq(g.length)).slice(0, k);
      const r0 = ent(r, 3, 5);
      const r1 = ent(r, 3, 5);
      const rs = [r0, ...sol.map(i => g[i]), r1];
      const ej = [[0, 0]];
      for (let i = 1; i < rs.length; i++) {
        const D = rs[i] + rs[i - 1];
        const a = (i % 2 ? -1 : 1) * (0.25 + r() * 0.75);
        const q = ej[i - 1];
        ej.push([q[0] + Math.cos(a) * D, q[1] + Math.sin(a) * D]);
      }
      const dis = (a, b) => Math.hypot(ej[a][0] - ej[b][0], ej[a][1] - ej[b][1]);
      for (let a = 0; a < rs.length; a++) for (let b = a + 2; b < rs.length; b++) if (dis(a, b) < rs[a] + rs[b] + 0.6) return;
      const x0 = Math.min(...ej.map((e, i) => e[0] - rs[i]));
      const x1 = Math.max(...ej.map((e, i) => e[0] + rs[i]));
      const y0 = Math.min(...ej.map((e, i) => e[1] - rs[i]));
      const y1 = Math.max(...ej.map((e, i) => e[1] + rs[i]));
      const u = Math.min(1.1 / (x1 - x0), 0.56 / (y1 - y0));
      if (u < 0.0205) return;
      return {
        g,
        sol,
        r0,
        r1,
        u,
        D: rs.slice(1).map((v, i) => v + rs[i]),
        e: ej.map(e => [+((e[0] - (x0 + x1) / 2) * u).toFixed(4), +((e[1] - (y0 + y1) / 2) * u).toFixed(4)]),
        falta: mezcla(r, sol).slice(0, k > 2 ? 2 : 1),
      };
    }),
  radio: (p, e, n) => (n === 0 ? p.r0 : n === p.sol.length + 1 ? p.r1 : e.x[n - 1] === null ? null : p.g[e.x[n - 1]]),
  notas: () => [],
  piezas: p =>
    p.falta.map(i => ({ n: `Engranaje de ${p.g[i] * 4} dientes`, d: `Un engranaje de latón con ${p.g[i] * 4} dientes.` })),
  ini: p => ({ x: p.sol.map(() => null) }),
  act(p, e, { i, j }, x) {
    if (!es(i, p.g.length) || !(j === -1 || es(j, p.sol.length))) return null;
    const f = p.falta.indexOf(i);
    if (f >= 0 && !x.tiene(f)) return null;
    const k = e.x.indexOf(i);
    if (j < 0) {
      if (k < 0) return null;
      e.x[k] = null;
      return { son: 'clic' };
    }
    if (k >= 0) e.x[k] = null;
    const R = [engranajes.radio(p, e, j), engranajes.radio(p, e, j + 2)];
    if ((R[0] !== null && R[0] + p.g[i] > p.D[j]) || (R[1] !== null && R[1] + p.g[i] > p.D[j + 1])) {
      if (k >= 0) e.x[k] = i;
      return { son: 'no', txt: 'No cabe: choca con el engranaje de al lado.' };
    }
    e.x[j] = i;
    return { son: 'clic' };
  },
  ok: (p, e) => p.sol.every((v, i) => e.x[i] === v),
  vale: (p, e) => lis(e.x, p.sol.length, nulo(en(0, p.g.length - 1))) && distintos(e.x, null),
  pistas: p => [
    'El motor gira, pero el movimiento no llega al otro lado. Faltan engranajes en los ejes.',
    'Cada engranaje tiene que tocar los dientes de sus dos vecinos: si es grande no cabe y si es pequeño queda suelto. Empieza por el eje que está junto al motor.',
    `Desde el motor, los engranajes de ${y(p.sol.map(i => String(p.g[i] * 4)))} dientes, en ese orden.`,
  ],
};
// ---------- 15. jarras ----------
const vierte = (c, v, i, j) => {
  const q = Math.min(v[i], c[j] - v[j]);
  const n = [...v];
  n[i] -= q;
  n[j] += q;
  return n;
};
export function camino(c, v0, t) {
  const cola = [[v0, []]];
  const vis = new Set([v0.join()]);
  while (cola.length) {
    const [v, h] = cola.shift();
    if (v.includes(t)) return h;
    for (const i of [0, 1, 2]) {
      for (const j of [0, 1, 2]) {
        if (i !== j) {
          const n = vierte(c, v, i, j);
          if (!vis.has(n.join())) {
            vis.add(n.join());
            cola.push([n, [...h, [i, j]]]);
          }
        }
      }
    }
  }
  return null;
}
const jarras = {
  n: 'Las tres jarras',
  salas: ['cocina', 'bodega', 'vestibulo'],
  gen: (r, d) =>
    hasta(() => {
      const c = elige(r, [
        [8, 5, 3],
        [7, 4, 3],
        [10, 7, 3],
        [12, 7, 5],
        [9, 5, 4],
        [11, 7, 4],
        [12, 8, 5],
        [10, 6, 5],
        [11, 6, 5],
        [9, 7, 4],
        [13, 8, 5],
        [9, 7, 3],
        [10, 8, 3],
        [11, 8, 3],
        [12, 9, 4],
        [13, 9, 4],
      ]);
      const t = ent(r, 1, c[0] - 1);
      if (c.includes(t)) return;
      const h = camino(c, [c[0], 0, 0], t);
      const [a, b] = [
        [2, 3],
        [4, 5],
        [5, 7],
        [7, 14],
      ][d];
      return h && h.length >= a && h.length <= b && { c, t, h };
    }),
  notas: () => [{ t: 'Receta de la casa' }],
  piezas: () => [],
  ini: p => ({ v: [p.c[0], 0, 0] }),
  act(p, e, { i, j }) {
    if (!es(i, 3) || !es(j, 3) || i === j) return null;
    if (!e.v[i]) return { son: 'no', txt: 'Esa jarra está vacía.' };
    if (e.v[j] === p.c[j]) return { son: 'no', txt: 'Esa jarra ya está llena.' };
    e.v = vierte(p.c, e.v, i, j);
    return { son: 'agua' };
  },
  ok: (p, e) => e.v.includes(p.t),
  vale: (p, e) => lis(e.v, 3, en(0, 20)) && e.v.every((v, i) => v <= p.c[i]) && e.v.reduce((a, b) => a + b, 0) === p.c[0],
  pistas: p => [
    'Hay que medir una cantidad de agua, y ninguna jarra tiene marcas por dentro. La cantidad está en una receta.',
    `La receta pide ${p.t} litros. Al pasar agua de una jarra a otra, se vierte hasta que una se vacía o la otra se llena. Fíjate en lo que sobra.`,
    `Con toda el agua en la grande: ${y(p.h.map(([i, j]) => `de la de ${p.c[i]} a la de ${p.c[j]}`))}.`,
  ],
};
// ---------- 16. luces ----------
const luces = {
  n: 'El panel de luces',
  salas: ['sotano', 'vestibulo', 'cocina', 'despacho', 'bodega'],
  gen: (r, d) =>
    hasta(() => {
      const n = [4, 5, 6, 6][d];
      const m = seq(n).map(() => {
        const k = ent(r, d > 1 ? 2 : 1, 3);
        return mezcla(r, seq(n))
          .slice(0, k)
          .reduce((a, i) => a | (1 << i), 0);
      });
      const sol = ent(r, 1, (1 << n) - 1);
      const ap = k => m.reduce((a, q, i) => ((k >> i) & 1 ? a ^ q : a), 0);
      const t = ap(sol);
      const bits = seq(n).filter(i => (sol >> i) & 1).length;
      if (bits < 2 + (d > 0) || !t) return;
      let c = 0;
      for (let k = 0; k < 1 << n; k++) if (ap(k) === t) c++;
      return c === 1 && { n, m, t, sol };
    }),
  notas: () => [{ t: 'Foto de la fachada' }],
  piezas: () => [],
  ini: () => ({ l: 0, p: 0 }),
  act(p, e, { i }) {
    if (!es(i, p.n)) return null;
    e.l ^= p.m[i];
    e.p ^= 1 << i;
    return { son: 'clic' };
  },
  ok: (p, e) => e.l === p.t,
  vale: (p, e) => en(0, 63)(e.l) && en(0, 63)(e.p) && e.l === p.m.reduce((a, q, i) => ((e.p >> i) & 1 ? a ^ q : a), 0),
  pistas: p => [
    'Las bombillas del panel están puestas como las ventanas de la casa. Hay una foto de la fachada de noche.',
    'Tienen que quedar encendidas las mismas ventanas que en la foto. Bajo cada interruptor, los puntos dorados dicen qué bombillas cambia: si están apagadas las enciende, y si no, las apaga.',
    `Con todos los interruptores hacia abajo, sube el ${y(
      seq(p.n)
        .filter(i => (p.sol >> i) & 1)
        .map(i => String(i + 1)),
    )}, contando desde la izquierda.`,
  ],
};
// ---------- 17. estatuas ----------
const LADO = ['norte', 'este', 'sur', 'oeste'];
const PASO = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const estatuas = {
  n: 'Las estatuillas',
  salas: ['biblioteca', 'vestibulo', 'despacho'],
  LADO,
  gen: (r, d) =>
    hasta(() => {
      const n = [3, 4, 4, 5][d];
      const s = mezcla(r, SIMBOLOS).slice(0, n);
      const si = mezcla(r, seq(9))
        .slice(0, n)
        .map(i => [i % 3, (i / 3) | 0]);
      const v = seq(n).map(() => ent(r, 0, 3));
      const ve = (a, k) => {
        let [x, y] = si[a];
        for (;;) {
          x += PASO[k][0];
          y += PASO[k][1];
          if (x < 0 || y < 0 || x > 2 || y > 2) return -1;
          const q = si.findIndex(p => p[0] === x && p[1] === y);
          if (q >= 0) return q;
        }
      };
      const pos = [];
      for (let k = 0; k < 4 ** n; k++) pos.push(seq(n).map(i => (k >> (i * 2)) & 3));
      const fs = [];
      const pon = (t, f) => f(v) && fs.push({ t: May(t), f });
      for (let a = 0; a < n; a++) {
        if (r() < 0.35) pon(`${el(s[a])} mira al ${LADO[v[a]]}.`, p => p[a] === v[a]);
        for (let b = 0; b < n; b++) {
          if (a !== b) {
            pon(`${el(s[a])} mira ${al(s[b])}.`, p => ve(a, p[a]) === b);
            pon(`${el(s[a])} da la espalda ${al(s[b])}.`, p => ve(a, (p[a] + 2) & 3) === b);
            if (a < b) {
              pon(`${el(s[a])} y ${el(s[b])} miran al mismo lado.`, p => p[a] === p[b]);
              pon(`${el(s[a])} y ${el(s[b])} miran a lados contrarios.`, p => ((p[a] + 2) & 3) === p[b]);
            }
          }
        }
      }
      const h = normas(r, fs, pos, 3, 6);
      if (!h) return;
      const ini = hasta(() => {
        const q = v.map(() => ent(r, 0, 3));
        return q.filter((k, i) => k !== v[i]).length >= n - 1 && q;
      });
      return { s, si, v, h, ini };
    }),
  notas: () => [{ t: 'Nota del ama de llaves, hoja 1' }, { t: 'Nota del ama de llaves, hoja 2' }],
  piezas: () => [],
  ini: p => ({ g: [...p.ini] }),
  act(p, e, { i }) {
    if (!es(i, p.s.length)) return null;
    e.g[i] = (e.g[i] + 1) & 3;
    return { son: 'rueda' };
  },
  ok: (p, e) => p.v.every((v, i) => e.g[i] === v),
  vale: (p, e) => lis(e.g, p.s.length, en(0, 3)),
  pistas: p => [
    'Cada figura mira hacia donde apunta su flecha. En dos notas pone cómo le gusta al dueño que estén.',
    'Una figura mira a otra si está en su misma fila o columna y no hay ninguna en medio. El norte está arriba. Empieza por la frase que solo deja un lado posible.',
    `${May(y(p.s.map((s, i) => `${el(s)} mira al ${LADO[p.v[i]]}`)))}.`,
  ],
};

export const TIPOS = {
  fusibles,
  libros,
  llaves,
  espejos,
  tarros,
  botellas,
  laminas,
  retratos,
  reloj,
  tuberias,
  caja,
  campanas,
  escudo,
  engranajes,
  jarras,
  luces,
  estatuas,
};
