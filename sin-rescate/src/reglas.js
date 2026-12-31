// Reglas del juego, sin nada de gráficos: los puzles, sus soluciones y cómo cambia la partida con cada acción.
// En una partida entre varios solo el anfitrión aplica `actua`; los demás reciben el estado ya cambiado.

// La duración la eligen los jugadores; 0 es sin reloj.
export const DURACIONES = [20, 30, 45, 60, 90, 0], MIN_MAX = [10, 180];
export const SIMBOLOS = ['luna', 'sol', 'ojo', 'llave', 'corona', 'cuervo', 'rosa', 'torre'];

// 1. Celda: rayas junto a cada dibujo. El candado enseña los dibujos en este orden.
export const CELDA = { orden: ['ojo', 'sol', 'llave', 'luna'], rayas: { ojo: 3, sol: 5, llave: 2, luna: 8 } };
// 2. Cuadro eléctrico: seis fusibles, tres líneas. El hueco de arriba no admite más de 15 A.
export const FUSIBLES = [5, 10, 15, 20, 25, 30], LINEAS = [{ nombre: 'bombilla', pide: 25 }, { nombre: 'libro', pide: 35 }, { nombre: 'olla', pide: 45 }], TOPE = 15, FUS_CAJA = [1, 4]; // los de 10 y 25 A están en la caja de herramientas
// A1. Libros: una línea dorada cruza los lomos. Alturas (0 a 1) a las que pasa de un tomo al siguiente.
export const CORTES = [.22, .62, .4, .82, .5, .12, .72, .32];
// A2. Llavero: cinco llaves y cinco ganchos.
export const LLAVES = ['hierro', 'cobre', 'latón', 'plata', 'negra'];
// Las normas están repartidas en dos hojas (3 y 2) que se encuentran en salas distintas.
export const NOTA_LLAVES = ['La de plata cuelga en un extremo.', 'La de hierro toca a la de plata.', 'La de hierro está más a la izquierda que la de latón.', 'La negra va justo a la derecha de la de cobre.', 'La de latón no está en un extremo.'];
export function llavesBien(g) {
  const p = LLAVES.map((_, i) => g.indexOf(i)), [hi, co, la, pl, ne] = p;
  return !p.includes(-1) && (pl === 0 || pl === 4) && Math.abs(hi - pl) === 1 && hi < la && ne === co + 1 && la !== 0 && la !== 4;
}
// A3. Espejos: rejilla de 6 x 5. '/' son espejos que giran, 'o' cristales por los que tiene que pasar la luz, '#' pared.
export const REJILLA = ['/..##.', 'o...//', '//..o/', './oo/.', '......'], ENTRA = { x: -1, y: 0, dx: 1, dy: 0 };
export const ESPEJOS = []; REJILLA.forEach((f, y) => [...f].forEach((c, x) => { if (c === '/') ESPEJOS.push([x, y]); }));
export const CRISTALES = []; REJILLA.forEach((f, y) => [...f].forEach((c, x) => { if (c === 'o') CRISTALES.push([x, y]); }));
export function rayo(giros) {
  let { x, y, dx, dy } = ENTRA; const camino = [[x, y]], toca = new Set();
  for (let n = 0; n < 80; n++) {
    x += dx; y += dy; camino.push([x, y]);
    const c = REJILLA[y]?.[x]; if (c === undefined || c === '#') break;
    if (c === 'o') toca.add(x + ',' + y);
    const i = ESPEJOS.findIndex(e => e[0] === x && e[1] === y);
    if (i >= 0) [dx, dy] = giros[i] ? [dy, dx] : [-dy, -dx];
  }
  return { camino, toca, x, y };
}
export const rayoBien = g => { const r = rayo(g); return r.toca.size === CRISTALES.length && r.x === SALE[0] && r.y === SALE[1]; };
export const SALE = [6, 2];
export const ESPEJOS_BIEN = (() => { for (let m = 0; m < 1 << ESPEJOS.length; m++) { const g = ESPEJOS.map((_, i) => m >> i & 1); if (rayoBien(g)) return g; } })();
// B1. Tarros: la báscula admite dos y no marca por debajo de 8 kg. El montaplatos quiere tres tarros que sumen 13.
export const TARROS = [{ n: 'Sal', p: 2 }, { n: 'Arroz', p: 3 }, { n: 'Café', p: 4 }, { n: 'Azúcar', p: 6 }, { n: 'Harina', p: 9 }], MINIMO = 8, SUBE = 13;
// B2. Botellero: dibujo oculto (nonograma) y tonel que lleva ese dibujo.
export const DIBUJO = ['1001001', '1011101', '1111111', '1111111', '0111110', '0000000', '1111111'].map(f => [...f].map(Number));
export const TONELES = ['llave', 'torre', 'corona', 'rosa'];
export const pistas = l => { const o = []; let n = 0; for (const v of [...l, 0]) { if (v) n++; else if (n) { o.push(n); n = 0; } } return o.length ? o : [0]; };
export const FILAS = DIBUJO.map(pistas), COLS = DIBUJO[0].map((_, i) => pistas(DIBUJO.map(f => f[i])));
// B3. Láminas: tres transparencias que se giran de 90 en 90 hasta que el camino queda entero. Giro de salida de cada una.
export const LAMINAS_INI = [1, 3, 2];
// El camino pasa por cuatro símbolos, en este orden. Los demás del plano despistan.
export const RUTA = ['torre', 'rosa', 'cuervo', 'corona'];
// Placa que sale de la caja de espejos: qué número lleva cada símbolo.
export const PLACA = { corona: 6, rosa: 9, torre: 4, cuervo: 1 };
export const FINAL = RUTA.map(s => PLACA[s]);

export const PUZLES = {
  celda: { n: 'El candado de la celda', sala: 'Celda' }, fusibles: { n: 'El cuadro eléctrico', sala: 'Sótano', tras: ['celda'] },
  libros: { n: 'La línea de los libros', sala: 'Biblioteca', tras: ['fusibles'] }, llaves: { n: 'El llavero', sala: 'Despacho', tras: ['libros'] }, espejos: { n: 'La caja de espejos', sala: 'Despacho', tras: ['llaves'] },
  tarros: { n: 'Los tarros y el montaplatos', sala: 'Cocina', tras: ['fusibles'] }, botellas: { n: 'El botellero', sala: 'Bodega', tras: ['tarros'] }, laminas: { n: 'Las láminas', sala: 'Bodega', tras: ['botellas'] },
  puerta: { n: 'La puerta principal', sala: 'Vestíbulo', tras: ['espejos', 'laminas'] },
};
export const abiertos = s => Object.keys(PUZLES).filter(k => !s.hecho[k] && (PUZLES[k].tras || []).every(t => s.hecho[t]));

// Tres pistas por puzle: 1 empujón, 2 dirección clara, 3 solución explicada.
export const PISTAS = {
  celda: ['Los dibujos del candado te suenan. Mira bien las paredes y el suelo de la celda.', 'Cada dibujo rayado en la celda tiene rayas debajo. Cuéntalas y pon ese número en la rueda que lleva el mismo dibujo. Un grupo tachado son cinco.', 'Bajo el ojo hay 3 rayas, bajo el sol 5, bajo la llave 2 y bajo la luna 8. En el orden del candado: 3, 5, 2, 8.'],
  fusibles: ['Cada línea del cuadro lleva un dibujo. Ese mismo dibujo está en otro sitio del sótano.', 'El cartel de la caldera dice cuántos amperios pide cada línea. Los dos fusibles de una línea tienen que sumar eso, y arriba no cabe ninguno de más de 15 A. Faltan fusibles: mira en la caja de herramientas.', 'Arriba solo caben el 5, el 10 y el 15. Con el 5 hacen falta 20 para llegar a los 25 de la bombilla, con el 10 hacen falta 25 para los 35 del libro, y con el 15 hacen falta 30 para los 45 de la olla.'],
  libros: ['En el suelo hay marcas de arrastre delante de esa estantería. Y al cuadro de la chimenea le pasa algo parecido a los libros.', 'Los tomos verdes llevan un trazo dorado que forma el perfil de las montañas del cuadro. Faltan dos tomos y están en esta sala. Ordénalos para que el trazo no dé saltos.', 'El trazo sale abajo a la izquierda, donde está la marca del estante, y cada tomo empieza a la altura en la que acaba el anterior. Los que tienen un punto verde ya están en su sitio.'],
  llaves: ['El armario tiene un orden. Alguien lo dejó escrito, pero no en una sola hoja.', 'Hay dos hojas con el dibujo del llavero: una en la biblioteca y otra en la mesa del despacho. Con las dos se descartan todos los órdenes menos uno.', 'La de plata va en un extremo y la de hierro a su lado, con la de latón más a la derecha: eso obliga a poner plata y hierro primero. La de latón no puede ir al final, y la de cobre y la negra van juntas. Queda plata, hierro, latón, cobre y negra.'],
  espejos: ['La luz sale borrosa. En el soporte falta una pieza redonda con un ojo grabado.', 'La lente está en el cajón que se abre con el llavero. Después gira los espejos: hay cuatro cristales, y cada uno que cruza la luz enciende una de las cuatro bombillas de encima de la salida.', 'Sigue la luz desde la entrada y gira cada espejo que toque para llevarla al siguiente cristal. Los espejos con un punto verde ya están bien. Gira los demás.'],
  tarros: ['El montaplatos es una balanza: sube cuando la carga pesa lo mismo que su contrapeso.', 'El contrapeso cuelga junto a la puerta y lleva su peso grabado: 13 kg. En la bandeja hay tres huecos, así que son tres tarros. Pesa los tarros de dos en dos y compara. Faltan dos: búscalos por la cocina.', 'Sal y azúcar marcan 8, sal y harina 11, y azúcar y harina 15. De ahí sale que la sal pesa 2, el azúcar 6 y la harina 9. Con ellos sacas el arroz, 3, y el café, 4. Arroz, café y azúcar suman 13.'],
  botellas: ['Los números de los bordes no son cantidades sueltas. En la mesa de la bodega hay un botellero pequeño ya resuelto.', 'Cada número son botellas seguidas, y entre dos grupos queda al menos un hueco. Al terminar sale un dibujo, y uno de los toneles lleva el mismo.', 'Las filas con un 7 van llenas y la del 0 vacía. La del 5 va centrada, la de 1 1 1 lleva botellas en los extremos y en el centro, y la de 1 3 1 en los extremos y tres en medio. Sale una corona: abre el tonel de la corona.'],
  laminas: ['El plano de la pared de la bodega tiene tres pinzas vacías, cada una de un color.', 'Las tres láminas salieron del tonel. Gíralas con los botones de su color hasta que los trazos formen un solo camino de la casa a la verja.', 'Empieza por la lámina que tiene el trazo pegado a la casa y sigue con la que lo continúa. El camino completo pasa por la torre, la rosa, el cuervo y la corona, en ese orden.'],
  puerta: ['El cierre tiene un hueco redondo partido en dos, con un sol y una luna. Cada ala de la casa guarda una mitad.', 'Las cuatro ruedas están sobre un camino que va de una casa a una verja, como el del plano. El plano dice qué símbolo va en cada rueda y la placa dice el número de cada símbolo.', 'El camino pasa por torre, rosa, cuervo y corona. En la placa son 4, 9, 1 y 6. Pon 4, 9, 1, 6 y tira de la palanca.'],
};
// Papeles y carteles que se leen y quedan apuntados en el cuaderno.
export const NOTAS = { consumo: 'Cartel de la caldera', normas1: 'Normas del llavero, hoja 1', normas2: 'Normas del llavero, hoja 2', contrapeso: 'Contrapeso del montaplatos', ejemplo: 'Botellero de muestra' };
export const OBJETOS = { fusibles: 'Dos fusibles', tomo2: 'Tomo verde', tomo5: 'Tomo verde', tarro2: 'Tarro de café', tarro3: 'Tarro de azúcar', lente: 'Lente con un ojo grabado', placa: 'Placa de los números', sol: 'Media medalla del sol', bodega: 'Llave con un racimo', rollo: 'Tres láminas', luna: 'Media medalla de la luna' };
// Qué hay que haber resuelto para poder coger cada cosa.
export const COGER = { fusibles: 'celda', tomo2: 'fusibles', tomo5: 'fusibles', tarro2: 'fusibles', tarro3: 'fusibles', lente: 'llaves', placa: 'espejos', sol: 'espejos', bodega: 'tarros', rollo: 'botellas', luna: 'laminas' };
// Por qué no se puede todavía, sin decir la solución.
export const PORQUE = {
  reja: 'La reja está cerrada con un candado de cuatro ruedas. Cada rueda lleva un dibujo.', hierro: 'La puerta de hierro es eléctrica y no hay corriente. El cable viene del cuadro de la pared.', estanteria: 'La estantería suena hueca y en el suelo hay marcas de arrastre, pero no se mueve a empujones.',
  bodega: 'La puerta de la bodega está cerrada. En la cerradura hay grabado un racimo de uvas.', cajon: 'El cajón no abre. Un cable fino lo une al armario de las llaves.', lente: 'La lámpara está encendida, pero la luz sale borrosa. En el soporte falta una pieza redonda.',
  laminas: 'El plano está a medias: hay símbolos, una casa y una verja, pero ningún camino. Las tres pinzas están vacías.', medalla: 'Las ruedas no giran. Encima hay un hueco redondo partido en dos, con un sol y una luna.', tonel: 'El grifo está bloqueado. Una tubería de cobre lo une al botellero.',
};

export const nuevo = (min = 45) => ({
  v: 1, min, reloj: min > 0, resta: min * 60, usado: 0, fin: '', hecho: {}, objetos: {}, pistas: {}, ruido: 0,
  celda: [0, 0, 0, 0], fus: [null, null, null, null, null, null], notas: {}, libros: [3, -1, 0, 6, -1, 4, 1], ganchos: [null, null, null, null, null], espejos: ESPEJOS.map(() => 0),
  bascula: [], monta: [], bot: DIBUJO.map(f => f.map(() => 0)), lam: [...LAMINAS_INI], medalla: [0, 0], puerta: [0, 0, 0, 0],
});

const ent = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const RUIDO = 30; // segundos que se pierden al hacer ruido
// Cambia `s` y devuelve qué ha pasado (para el sonido y los avisos) o null si la acción no vale.
export function actua(s, a) {
  if (!a || typeof a !== 'object') return null;
  if (a.t === 'sinreloj') { if (s.fin !== 'tarde') return null; s.fin = ''; s.reloj = false; return { son: 'clic', txt: 'Seguís sin reloj.' }; }
  if (s.fin) return null;
  const { t, i, j } = a, h = s.hecho, puede = k => !h[k] && (PUZLES[k].tras || []).every(x => h[x]);
  const gana = k => { h[k] = Math.max(1, Math.round(s.usado)); return { son: 'abre', hecho: k }; };
  const ruido = txt => { s.ruido++; if (s.reloj) s.resta = Math.max(0, s.resta - RUIDO); return { son: 'golpe', txt: txt + (s.reloj ? ` El ruido te cuesta ${RUIDO} segundos.` : '') }; };
  switch (t) {
    case 'celda': if (!puede('celda') || !ent(i, 4) || ![1, -1].includes(j)) return null; s.celda[i] = (s.celda[i] + j + 10) % 10; return CELDA.orden.every((k, n) => s.celda[n] === CELDA.rayas[k]) ? gana('celda') : { son: 'rueda' };
    case 'fus': { // i = fusible, j = hueco (0-2 arriba, 3-5 abajo) o -1 para quitarlo
      if (!puede('fusibles') || !ent(i, 6) || !(j === -1 || ent(j, 6))) return null;
      if (FUS_CAJA.includes(i) && !s.objetos.fusibles) return null;
      if (j >= 0 && j < 3 && FUSIBLES[i] > TOPE) return { son: 'no', txt: 'No entra. El hueco de arriba solo admite hasta 15 A.' };
      const de = s.fus.indexOf(i); if (de >= 0) s.fus[de] = null; if (j >= 0) s.fus[j] = i;
      return LINEAS.every((l, n) => s.fus[n] !== null && s.fus[n + 3] !== null && FUSIBLES[s.fus[n]] + FUSIBLES[s.fus[n + 3]] === l.pide) ? gana('fusibles') : { son: 'clic' };
    }
    case 'libro': { if (!puede('libros') || !ent(i, 7) || !ent(j, 7) || i === j) return null; [s.libros[i], s.libros[j]] = [s.libros[j], s.libros[i]]; return s.libros.every((b, n) => b === n) ? gana('libros') : { son: 'libro' }; }
    case 'tomo': { const k = 'tomo' + i; if (!puede('libros') || !(i === 2 || i === 5) || s.objetos[k] !== 1 || !ent(j, 7)) return null; if (s.libros[j] !== -1) return { son: 'no', txt: 'Ahí ya hay un libro. Ponlo en un hueco vacío.' }; s.libros[j] = i; s.objetos[k] = 2; return s.libros.every((b, n) => b === n) ? gana('libros') : { son: 'libro' }; }
    case 'nota': if (!Object.hasOwn(NOTAS, i) || s.notas[i]) return null; s.notas[i] = 1; return { son: 'papel' };
    case 'llave': { // i = llave, j = gancho o -1
      if (!puede('llaves') || !ent(i, 5) || !(j === -1 || ent(j, 5))) return null;
      const de = s.ganchos.indexOf(i), otra = j >= 0 ? s.ganchos[j] : null; if (de >= 0) s.ganchos[de] = null;
      if (j >= 0) { if (de >= 0) s.ganchos[de] = otra; s.ganchos[j] = i; }
      return llavesBien(s.ganchos) ? gana('llaves') : { son: 'llave' };
    }
    case 'coge': { const de = Object.hasOwn(COGER, i) && COGER[i]; if (!de || !h[de] || s.objetos[i]) return null; s.objetos[i] = 1; return { son: 'coge', objeto: i }; }
    case 'lente': if (!puede('espejos') || s.objetos.lente !== 1) return null; s.objetos.lente = 2; return { son: 'clic', txt: 'La lente encaja y se enciende la luz.' };
    case 'espejo': if (!puede('espejos') || s.objetos.lente !== 2 || !ent(i, ESPEJOS.length)) return null; s.espejos[i] ^= 1; return rayoBien(s.espejos) ? gana('espejos') : { son: 'rueda' };
    case 'tarro': { // i = tarro, j = 0 mesa, 1 báscula, 2 montaplatos
      if (!puede('tarros') || !ent(i, 5) || !ent(j, 3) || (i === 2 || i === 3) && !s.objetos['tarro' + i]) return null; const l = [null, s.bascula, s.monta][j];
      if (l && !l.includes(i) && l.length >= (j === 1 ? 2 : 3)) return { son: 'no', txt: j === 1 ? 'En la báscula no caben más de dos tarros.' : 'En el montaplatos no caben más de tres tarros.' };
      s.bascula = s.bascula.filter(x => x !== i); s.monta = s.monta.filter(x => x !== i); if (l) [null, s.bascula, s.monta][j].push(i); return { son: 'tarro' };
    }
    case 'sube': { if (!puede('tarros') || !s.monta.length) return null; const p = s.monta.reduce((x, n) => x + TARROS[n].p, 0); return s.monta.length === 3 && p === SUBE ? gana('tarros') : ruido(s.monta.length < 3 ? 'El montaplatos pide tres tarros y se atasca.' : p < SUBE ? 'El montaplatos sube de golpe: pesa poco.' : 'El montaplatos cruje y no sube: pesa demasiado.'); }
    case 'bodega': if (s.objetos.bodega !== 1) return null; s.objetos.bodega = 2; return { son: 'abre', txt: 'La llave abre la bodega.' };
    case 'bot': if (!puede('botellas') || s.objetos.bodega !== 2 || !ent(i, 7) || !ent(j, 7)) return null; s.bot[i][j] ^= 1; return { son: 'botella', txt: botBien(s) ? 'Las botellas hacen un dibujo. ¿Dónde lo has visto?' : '' };
    case 'tonel': if (!puede('botellas') || s.objetos.bodega !== 2 || !ent(i, 4)) return null; if (!botBien(s)) return { son: 'no', txt: 'El grifo no gira. Algo lo une al botellero.' }; return TONELES[i] === 'corona' ? gana('botellas') : ruido('Ese tonel está vacío y retumba.');
    case 'rollo': if (!puede('laminas') || s.objetos.rollo !== 1) return null; s.objetos.rollo = 2; return { son: 'papel', txt: 'Las tres láminas encajan en sus pinzas.' };
    case 'lam': if (!puede('laminas') || s.objetos.rollo !== 2 || !ent(i, 3)) return null; s.lam[i] = (s.lam[i] + 1) % 4; return s.lam.every(g => !g) ? gana('laminas') : { son: 'papel' };
    case 'medalla': if (!ent(i, 2) || s.medalla[i] || !s.objetos[['sol', 'luna'][i]]) return null; s.medalla[i] = 1; return { son: 'clic', txt: s.medalla[0] && s.medalla[1] ? 'La medalla está entera y se destapa la cerradura.' : 'Falta la otra mitad.' };
    case 'puerta': if (h.puerta || !s.medalla[0] || !s.medalla[1] || !ent(i, 4) || ![1, -1].includes(j)) return null; s.puerta[i] = (s.puerta[i] + j + 10) % 10; return { son: 'rueda' };
    case 'tira': if (h.puerta || !s.medalla[0] || !s.medalla[1]) return null; if (!FINAL.every((v, n) => v === s.puerta[n])) return ruido('La puerta no cede.'); { const r = gana('puerta'); s.fin = 'libre'; return r; }
    case 'pista': { if (!abiertos(s).includes(i)) return null; const n = s.pistas[i] || 0; if (n >= 3) return null; s.pistas[i] = n + 1; if (s.reloj && n) s.resta = Math.max(0, s.resta - 60); return { son: 'papel' }; }
  }
  return null;
}
export const botBien = s => s.bot.every((f, y) => f.every((v, x) => v === DIBUJO[y][x]));
// Una partida que llega de fuera (guardada o por la red) solo vale si tiene la forma esperada.
export function vale(s) {
  const n = nuevo(), lis = (a, l, f) => Array.isArray(a) && a.length === l && a.every(f), ob = o => o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every(v => Number.isFinite(v)), en = (a, b) => v => v === null || Number.isInteger(v) && v >= a && v <= b, nn = f => v => v !== null && f(v), dis = a => new Set(a.filter(v => v !== null && v !== -1)).size === a.filter(v => v !== null && v !== -1).length;
  return !!s && typeof s === 'object' && s.v === n.v && ['resta', 'usado', 'ruido', 'min'].every(k => Number.isFinite(s[k])) && ['', 'libre', 'tarde'].includes(s.fin) && ['hecho', 'objetos', 'pistas', 'notas'].every(k => ob(s[k])) && [s.celda, s.puerta].every(a => lis(a, 4, nn(en(0, 9)))) && lis(s.fus, 6, en(0, 5)) && dis(s.fus) && lis(s.libros, 7, nn(en(-1, 6))) && dis(s.libros) && lis(s.ganchos, 5, en(0, 4)) && dis(s.ganchos) && lis(s.espejos, ESPEJOS.length, nn(en(0, 1))) && [[s.bascula, 2], [s.monta, 3]].every(([a, m]) => Array.isArray(a) && a.length <= m && a.every(nn(en(0, 4)))) && lis(s.bot, 7, f => lis(f, 7, nn(en(0, 1)))) && lis(s.lam, 3, nn(en(0, 3))) && lis(s.medalla, 2, nn(en(0, 1)));
}
export function pasa(s, dt) { if (s.fin) return; s.usado += dt; if (s.reloj && (s.resta -= dt) <= 0) { s.resta = 0; s.fin = 'tarde'; } }
