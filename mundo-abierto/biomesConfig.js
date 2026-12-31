// biomesConfig.js
// Todo lo que se puede ajustar sin tocar la lógica: tamaño del mundo, forma del
// relieve, reglas de los biomas, objetos y estilo de cada juego.
// Aquí no hay ni una posición: dónde cae cada cosa lo decide la semilla.

export const WORLD = {
  size: 2000, // metros por lado
  chunk: 200, // metros por lado de cada chunk (2000 / 200 = 10 x 10 chunks)
  segments: 50, // celdas de terreno por lado de chunk (4 m cada una)
  lodSteps: [1, 2, 5], // detalle del terreno: una de cada 1, 2 o 5 celdas (divisores de segments)
  skirt: 12, // faldón bajo cada borde, tapa las grietas entre niveles de detalle
  waterLevel: 0,
};

// Relieve. scale = metros que ocupa una "onda" de ruido; height = metros de altura.
export const TERRAIN = {
  warp: { scale: 240, octaves: 2, height: 45 }, // deforma el resto para que no parezca una rejilla
  continent: { scale: 800, octaves: 4, height: 42 },
  hills: { scale: 190, octaves: 3, height: 13 },
  detail: { scale: 38, octaves: 2, height: 1.1 },
  mountains: { scale: 330, octaves: 4, height: 105, maskScale: 640, maskFrom: 0.02, maskTo: 0.5 },
  base: 12,
  coast: { from: 0.8, to: 0.955, wobble: 0.04, scale: 230, depth: -20 }, // el mundo acaba siempre en mar
};

export const CLIMATE = {
  temperature: { scale: 620, octaves: 3, contrast: 1.5, perMeter: 0.0032 }, // más alto, más frío
  moisture: { scale: 460, octaves: 3, contrast: 1.6 },
};

// Reglas por orden: gana la primera que se cumple. La última no tiene condiciones.
// h = altura (m), t = temperatura (0-1), m = humedad (0-1).
export const BIOMES = [
  { id: 'fondo', hMax: -0.4 },
  { id: 'playa', hMax: 2.2 },
  { id: 'nieve', hMin: 74 },
  { id: 'nieve', hMin: 36, tMax: 0.3 },
  { id: 'roca', hMin: 48 },
  { id: 'pantano', hMax: 10, mMin: 0.6 },
  { id: 'paramo', mMax: 0.33 },
  { id: 'pinar', tMax: 0.48, mMin: 0.46 },
  { id: 'bosque', mMin: 0.54 },
  { id: 'pradera' },
];

// Sitios habitados, solo cuando el juego los pide (settlements: true).
// half = medio lado de la zona llana; blend = metros en que se funde con el relieve; gap = separación mínima.
// half + blend no puede pasar de 96 para que el sitio quepa en su chunk.
export const SETTLEMENTS = {
  pueblo: { count: 5, half: 72, blend: 24, gap: 380 },
  gasolinera: { count: 4, half: 26, blend: 24, gap: 420 },
  granja: { count: 7, half: 34, blend: 26, gap: 260 },
  cabana: { count: 18, half: 9, blend: 16, gap: 150, biomes: ['bosque', 'pinar', 'pantano'] },
};
export const ROADS = { grid: 20, width: 3, fade: 2.6, clear: 5 }; // rejilla de búsqueda, media anchura, borde y margen sin árboles

// Objetos. Cada uno es una única geometría de pocas caras que se repite con InstancedMesh.
//   parts/far  receta de la forma de cerca y de lejos; c es un color de la paleta del estilo
//   space      radio que reserva para que nada se le ponga encima
//   hit        colisión: [radio] o [medio ancho, medio fondo]
//   top        altura del choque; show/lod  distancia a la que desaparece / se simplifica
//   soft       se ilumina como el suelo, sin caras oscuras
//   cluster    solo aparece en manchas de ruido (así las casas forman aldeas)
const legs = (d, h, w) =>
  [
    [-d, -d],
    [d, -d],
    [-d, d],
    [d, d],
  ].map(([x, z]) => ({ s: 'box', w, h, d: w, at: [x, 0, z], c: 'wood' }));
export const PROPS = {
  casa: {
    structure: true,
    space: 8.5,
    hit: [4.2, 3.3],
    top: 6,
    scale: [0.9, 1.15],
    maxSlope: 0.2,
    show: 900,
    cluster: { scale: 270, from: 0.12, to: 0.3 },
    parts: [
      { s: 'box', w: 8.8, h: 3.3, d: 7, at: [0, -3, 0], c: 'stone' },
      { s: 'box', w: 8.2, h: 3, d: 6.4, at: [0, 0.3, 0], c: 'wall' },
      { s: 'prism', w: 9.2, h: 2.7, d: 7.4, at: [0, 3.3, 0], c: 'roof' },
      { s: 'box', w: 0.9, h: 2.6, d: 0.9, at: [2.4, 4, 1.2], c: 'stone' },
      { s: 'box', w: 1.2, h: 2.1, d: 0.12, at: [0, 0.3, 3.22], c: 'wood' },
      { s: 'box', w: 1.1, h: 1, d: 0.1, at: [-2.5, 1.5, 3.22], c: 'window' },
      { s: 'box', w: 1.1, h: 1, d: 0.1, at: [2.5, 1.5, 3.22], c: 'window' },
      { s: 'box', w: 1.1, h: 1, d: 0.1, at: [-1.6, 1.5, -3.22], c: 'window' },
      { s: 'box', w: 0.1, h: 1, d: 1.1, at: [4.12, 1.5, 0], c: 'window' },
    ],
    far: [
      { s: 'box', w: 8.4, h: 6.3, d: 6.6, at: [0, -3, 0], c: 'wall' },
      { s: 'prism', w: 9.2, h: 2.7, d: 7.4, at: [0, 3.3, 0], c: 'roof' },
    ],
  },
  torre: {
    structure: true,
    space: 6,
    hit: [2.9],
    top: 11,
    scale: [0.85, 1.2],
    maxSlope: 0.35,
    show: 900,
    parts: [
      { s: 'cone', r: 3.1, r2: 2.5, h: 13, seg: 10, at: [0, -3, 0], c: 'stone' },
      { s: 'cone', r: 3, r2: 3, h: 0.7, seg: 10, at: [0, 9.6, 0], c: 'wall' },
      { s: 'cone', r: 3.4, r2: 0, h: 4.6, seg: 10, at: [0, 10.3, 0], c: 'roof' },
      { s: 'box', w: 1.3, h: 2.2, d: 0.5, at: [0, 0, 2.75], c: 'wood' },
      { s: 'box', w: 0.7, h: 1.1, d: 0.4, at: [0, 6.4, 2.5], c: 'window' },
    ],
    far: [
      { s: 'cone', r: 3.1, r2: 2.5, h: 13.3, seg: 6, at: [0, -3, 0], c: 'stone' },
      { s: 'cone', r: 3.4, r2: 0, h: 4.6, seg: 6, at: [0, 10.3, 0], c: 'roof' },
    ],
  },
  vigia: {
    structure: true,
    space: 5,
    hit: [1.9, 1.9],
    top: 9,
    scale: [0.9, 1.1],
    maxSlope: 0.3,
    show: 900,
    parts: [
      ...legs(1.6, 8.5, 0.28).map(p => ({ ...p, at: [p.at[0], -2, p.at[2]] })),
      { s: 'box', w: 4.2, h: 0.25, d: 4.2, at: [0, 6.4, 0], c: 'wood' },
      { s: 'box', w: 4.2, h: 0.9, d: 0.12, at: [0, 6.6, 2.05], c: 'wood' },
      { s: 'box', w: 4.2, h: 0.9, d: 0.12, at: [0, 6.6, -2.05], c: 'wood' },
      { s: 'box', w: 0.12, h: 0.9, d: 4.2, at: [2.05, 6.6, 0], c: 'wood' },
      ...legs(1.8, 2.2, 0.16).map(p => ({ ...p, at: [p.at[0], 6.6, p.at[2]] })),
      { s: 'cone', r: 3.4, r2: 0, h: 1.5, seg: 4, at: [0, 8.8, 0], rot: [0, Math.PI / 4, 0], c: 'roof' },
    ],
  },
  ruina: {
    structure: true,
    space: 6.5,
    hit: [3.6, 3],
    top: 2.6,
    scale: [0.85, 1.2],
    maxSlope: 0.3,
    show: 700,
    parts: [
      { s: 'box', w: 7.2, h: 2.4, d: 6, at: [0, -2.2, 0], c: 'stone' },
      { s: 'box', w: 0.5, h: 3.2, d: 6, at: [-3.3, 0.2, 0], c: 'stone' },
      { s: 'box', w: 4.4, h: 2.2, d: 0.5, at: [-1.2, 0.2, -2.7], c: 'wall' },
      { s: 'box', w: 1.6, h: 1.1, d: 0.5, at: [2.4, 0.2, -2.7], c: 'stone' },
      { s: 'box', w: 2.2, h: 1.5, d: 0.5, at: [-2.2, 0.2, 2.7], c: 'wall' },
      { s: 'box', w: 0.25, h: 3.4, d: 0.25, at: [1.2, 0.1, 0.4], rot: [0, 0.4, -1.1], c: 'wood' },
      { s: 'blob', r: 0.9, at: [1.9, 0.4, 1.2], sy: 0.6, c: 'stone' },
    ],
  },
  coche: {
    structure: true,
    space: 3.5,
    hit: [2.1, 1],
    top: 1.5,
    scale: [1, 1.05],
    maxSlope: 0.25,
    show: 320,
    cluster: { scale: 270, from: 0.02, to: 0.25 },
    parts: [
      { s: 'box', w: 4.2, h: 0.7, d: 1.9, at: [0, 0.35, 0], c: 'car', tint: 1 },
      { s: 'box', w: 2.1, h: 0.6, d: 1.65, at: [-0.2, 1.05, 0], c: 'window' },
      { s: 'box', w: 2.0, h: 0.1, d: 1.6, at: [-0.2, 1.65, 0], c: 'car' },
      ...[
        [1.3, 0.85],
        [1.3, -0.85],
        [-1.3, 0.85],
        [-1.3, -0.85],
      ].map(([x, z]) => ({ s: 'box', w: 0.7, h: 1, d: 0.25, at: [x, -0.3, z], c: 'dark' })),
    ],
  },
  pozo: {
    structure: true,
    space: 3,
    hit: [1.1],
    top: 2.8,
    scale: [0.95, 1.1],
    maxSlope: 0.25,
    show: 320,
    cluster: { scale: 270, from: 0.08, to: 0.25 },
    parts: [
      { s: 'cone', r: 1.1, r2: 1.1, h: 2.4, seg: 9, at: [0, -1.5, 0], c: 'stone' },
      { s: 'cone', r: 0.8, r2: 0.8, h: 0.03, seg: 9, at: [0, 0.9, 0], c: 'dark' },
      { s: 'box', w: 0.16, h: 2.2, d: 0.16, at: [-0.95, 0.5, 0], c: 'wood' },
      { s: 'box', w: 0.16, h: 2.2, d: 0.16, at: [0.95, 0.5, 0], c: 'wood' },
      { s: 'prism', w: 2.6, h: 0.8, d: 1.8, at: [0, 2.6, 0], c: 'roof' },
    ],
  },
  pino: {
    space: 1.6,
    hit: [0.4],
    top: 8,
    scale: [0.7, 1.45],
    maxSlope: 0.95,
    show: 900,
    lod: 120,
    ao: 0.6,
    tint: 0.16,
    parts: [
      { s: 'cone', r: 0.34, r2: 0.2, h: 2.4, seg: 5, at: [0, -0.5, 0], c: 'trunk' },
      { s: 'cone', r: 2.2, r2: 0, h: 3.6, seg: 7, at: [0, 1.5, 0], c: 'pine' },
      { s: 'cone', r: 1.7, r2: 0, h: 3.2, seg: 7, at: [0, 3.4, 0], rot: [0, 0.4, 0], c: 'pine' },
      { s: 'cone', r: 1.15, r2: 0, h: 2.8, seg: 7, at: [0, 5.2, 0], c: 'pine2' },
    ],
    far: [{ s: 'cone', r: 1.9, r2: 0, h: 7.4, seg: 5, at: [0, 0.6, 0], c: 'pine' }],
  },
  roble: {
    space: 2.4,
    hit: [0.5],
    top: 6,
    scale: [0.75, 1.4],
    maxSlope: 0.7,
    show: 900,
    lod: 120,
    ao: 0.62,
    tint: 0.2,
    parts: [
      { s: 'cone', r: 0.42, r2: 0.26, h: 3.4, seg: 6, at: [0, -0.5, 0], c: 'trunk' },
      { s: 'blob', r: 2.3, at: [0, 4.3, 0], sy: 0.85, sub: 1, c: 'leaf' },
      { s: 'blob', r: 1.5, at: [1.4, 3.5, 0.6], sy: 0.85, c: 'leaf' },
      { s: 'blob', r: 1.4, at: [-1, 5.4, -0.6], sy: 0.85, c: 'leaf2' },
    ],
    far: [
      { s: 'cone', r: 0.4, r2: 0.3, h: 3, seg: 3, at: [0, -0.5, 0], c: 'trunk' },
      { s: 'blob', r: 2.6, at: [0, 4.4, 0], sy: 0.9, c: 'leaf' },
    ],
  },
  seco: {
    space: 1.5,
    hit: [0.35],
    top: 5,
    scale: [0.7, 1.4],
    maxSlope: 0.8,
    show: 600,
    tint: 0.15,
    parts: [
      { s: 'cone', r: 0.34, r2: 0.08, h: 6, seg: 5, at: [0, -0.5, 0], rot: [0.05, 0, 0.06], c: 'dead' },
      { s: 'cone', r: 0.14, r2: 0.02, h: 2.4, seg: 4, at: [-0.1, 2.4, 0], rot: [0.2, 0, -0.95], c: 'dead' },
      { s: 'cone', r: 0.12, r2: 0.02, h: 2, seg: 4, at: [-0.1, 3.1, 0], rot: [0.7, 0, 0.8], c: 'dead' },
      { s: 'cone', r: 0.1, r2: 0.02, h: 1.6, seg: 4, at: [-0.2, 3.8, 0], rot: [-0.9, 0, 0.1], c: 'dead' },
    ],
  },
  roca: {
    space: 1.4,
    hit: [0.9],
    top: 1.2,
    scale: [0.4, 1.7],
    maxSlope: 1.6,
    show: 450,
    tint: 0.14,
    ao: 0.7,
    parts: [
      { s: 'blob', r: 1.15, at: [0, 0.25, 0], sy: 0.75, rough: 0.25, c: 'rock' },
      { s: 'blob', r: 0.6, at: [0.9, 0.1, 0.4], sy: 0.7, rough: 0.25, c: 'rock' },
    ],
  },
  arbusto: {
    space: 0.9,
    scale: [0.6, 1.3],
    maxSlope: 0.9,
    show: 240,
    ao: 0.6,
    tint: 0.2,
    parts: [
      { s: 'blob', r: 0.85, at: [0, 0.45, 0], sy: 0.75, rough: 0.15, c: 'bush' },
      { s: 'blob', r: 0.55, at: [0.7, 0.3, 0.2], sy: 0.8, rough: 0.15, c: 'bush' },
    ],
  },
  hierba: {
    space: 0,
    soft: true,
    scale: [0.7, 1.5],
    maxSlope: 0.8,
    show: 85,
    ao: 0.55,
    tint: 0.22,
    parts: [
      [0, 0, 0.1, 0.15],
      [0.16, 0.08, -0.2, -0.32],
      [-0.13, 0.12, 0.25, 0.3],
      [0.02, -0.17, -0.34, 0.05],
    ].map(([x, z, rx, rz]) => ({ s: 'cone', r: 0.055, r2: 0, h: 0.62, seg: 3, at: [x, -0.03, z], rot: [rx, 0, rz], c: 'grass' })),
  },
  flores: {
    space: 0,
    soft: true,
    scale: [0.7, 1.3],
    maxSlope: 0.6,
    show: 85,
    tint: 0,
    cluster: { scale: 60, from: -0.05, to: 0.25 },
    parts: [
      [0, 0, 0.5, 'flower'],
      [0.24, 0.12, 0.38, 'flower2'],
      [-0.2, 0.2, 0.44, 'flower'],
      [0.05, -0.26, 0.34, 'flower2'],
    ].flatMap(([x, z, h, c]) => [
      { s: 'cone', r: 0.025, r2: 0.02, h, seg: 3, at: [x, 0, z], c: 'grass' },
      { s: 'blob', r: 0.09, at: [x, h, z], sy: 0.7, c },
    ]),
  },
  junco: {
    space: 0,
    soft: true,
    scale: [0.8, 1.5],
    maxSlope: 0.5,
    show: 110,
    ao: 0.6,
    tint: 0.15,
    parts: [
      [0, 0, 1.7, 0.05],
      [0.2, 0.1, 1.4, -0.12],
      [-0.16, 0.16, 1.5, 0.14],
      [0.05, -0.2, 1.2, -0.06],
    ].flatMap(([x, z, h, r]) => [
      { s: 'cone', r: 0.03, r2: 0.015, h, seg: 3, at: [x, -0.1, z], rot: [r, 0, -r], c: 'reed' },
      { s: 'cone', r: 0.05, r2: 0.05, h: 0.26, seg: 4, at: [x + Math.sin(r) * h, h * 0.86, z + Math.sin(r) * h], c: 'trunk' },
    ]),
  },
};

// Estilo de cada juego. Los biomas son los mismos; cambian nombre, color y qué crece.
// props = cuántos por hectárea (un chunk tiene 4 hectáreas).
// view = qué manda en la carga de chunks:
//   'jugador'      lo que ve alguien a pie: un abanico hacia donde mira y un círculo a su alrededor
//   'perspectiva'  lo que abarca una cámara que mira desde fuera: crece al alejarla
export const PROFILES = {
  ultimaLuz: {
    name: 'Última Luz',
    view: 'jugador',
    sky: {
      top: 0x33496b,
      horizon: 0xb98a6c,
      sun: 0xffc48a,
      sunIntensity: 0.75,
      ambientSky: 0x9db4d8,
      ambientGround: 0x4a4334,
      ambientIntensity: 0.7,
    },
    water: { color: 0x2c4650, opacity: 0.88 },
    cliff: 0x5b574f,
    road: 0x4a4743,
    palette: {
      stone: 0x6d6a64,
      wall: 0x857a68,
      roof: 0x5a3a32,
      wood: 0x59452f,
      window: 0x1d2529,
      car: 0xb4a89c,
      dark: 0x1c1b1a,
      trunk: 0x4b3a2b,
      pine: 0x2f4a35,
      pine2: 0x3a5840,
      leaf: 0x55662f,
      leaf2: 0x68752f,
      dead: 0x6a5f52,
      rock: 0x77736b,
      bush: 0x4d5c2f,
      grass: 0x7d8246,
      flower: 0xb9a35a,
      flower2: 0x8f7f6a,
      reed: 0x7f7a45,
    },
    tints: { casa: [0xffffff, 0xd8c8b8, 0xb9c4c4, 0xcfc39a], coche: [0xa8443c, 0x4a7c94, 0xb99a4e, 0x7a8a62, 0x9a9aa2] },
    biomes: {
      fondo: { name: 'Agua', color: 0x2b3f42, props: {} },
      playa: { name: 'Orilla', color: 0x8d8061, props: { hierba: 90, roca: 6, junco: 40, seco: 2 } },
      nieve: { name: 'Cumbre helada', color: 0xc4ccd4, props: { roca: 14, seco: 6, pino: 6 } },
      roca: { name: 'Peñascos', color: 0x6b665c, props: { roca: 34, seco: 5, hierba: 200, arbusto: 8, pino: 10, vigia: 0.25 } },
      pantano: { name: 'Pantano', color: 0x46502f, props: { junco: 330, seco: 42, arbusto: 26, hierba: 440, ruina: 0.3 } },
      paramo: {
        name: 'Páramo quemado',
        color: 0x7a6547,
        props: { hierba: 420, seco: 26, roca: 12, arbusto: 14, ruina: 0.7, coche: 2, vigia: 0.2 },
      },
      pinar: { name: 'Pinar', color: 0x48522f, props: { pino: 125, hierba: 460, arbusto: 26, roca: 7, seco: 7, vigia: 0.2 } },
      bosque: { name: 'Bosque', color: 0x515a2e, props: { roble: 95, seco: 9, hierba: 660, arbusto: 44, roca: 5, ruina: 0.4 } },
      pradera: {
        name: 'Campo abandonado',
        color: 0x6b6d38,
        props: { hierba: 1140, flores: 60, roble: 7, arbusto: 14, roca: 4, casa: 9, coche: 7, pozo: 3, ruina: 0.6 },
      },
    },
  },
  islaMansa: {
    name: 'Isla Mansa',
    view: 'perspectiva',
    sky: {
      top: 0x8fb7d9,
      horizon: 0xf6cfae,
      sun: 0xffe0b0,
      sunIntensity: 0.62,
      ambientSky: 0xf1f1f2,
      ambientGround: 0xd8bfa4,
      ambientIntensity: 0.82,
    },
    water: { color: 0x7fbfc0, opacity: 0.82 },
    cliff: 0xc2ab90,
    road: 0xd9c19a,
    palette: {
      stone: 0xd9c7ab,
      wall: 0xf3e4cb,
      roof: 0xc9683f,
      wood: 0x8c6647,
      window: 0xffd98a,
      car: 0xffffff,
      dark: 0x4a3f45,
      trunk: 0x86634a,
      pine: 0x5f9a74,
      pine2: 0x78b086,
      leaf: 0x93b85a,
      leaf2: 0xadc968,
      dead: 0xb39a83,
      rock: 0xc8b9a8,
      bush: 0x7fae62,
      grass: 0xa4c763,
      flower: 0xf4a6b8,
      flower2: 0xfff0c2,
      reed: 0xb8b56a,
    },
    tints: { casa: [0xffffff, 0xffe9dc, 0xe9f0f4, 0xfff3cf], roble: [0xffffff, 0xffffff, 0xffe0c4, 0xffc9cf] },
    biomes: {
      fondo: { name: 'Mar en calma', color: 0x6fa9a6, props: {} },
      playa: { name: 'Playa', color: 0xf0d9ae, props: { hierba: 110, roca: 5, junco: 30 } },
      nieve: { name: 'Cumbre nevada', color: 0xf6f4f4, props: { pino: 14, roca: 10 } },
      roca: { name: 'Riscos de caliza', color: 0xcbb899, props: { roca: 26, hierba: 260, flores: 40, pino: 14, torre: 0.4 } },
      pantano: { name: 'Marisma', color: 0x9cb06c, props: { junco: 330, flores: 120, arbusto: 22, roble: 12, hierba: 570 } },
      paramo: {
        name: 'Lavandas',
        color: 0xb9a3c4,
        props: { flores: 560, hierba: 350, roca: 7, roble: 3, torre: 0.3, casa: 2, pozo: 1 },
      },
      pinar: { name: 'Pinar', color: 0x86a662, props: { pino: 115, hierba: 570, arbusto: 26, flores: 60, roca: 6 } },
      bosque: { name: 'Bosque suave', color: 0x9cba60, props: { roble: 85, hierba: 750, arbusto: 38, flores: 110, roca: 4 } },
      pradera: {
        name: 'Pradera',
        color: 0xaecb6c,
        props: { hierba: 1230, flores: 240, roble: 8, arbusto: 12, roca: 3, casa: 9, pozo: 3, torre: 0.3 },
      },
    },
    // En este estilo las flores de las lavandas son moradas
    biomeTint: { paramo: { flores: 0xb58ae0 } },
  },
};
