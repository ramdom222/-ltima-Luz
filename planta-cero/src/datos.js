// Calidades de imagen, anomalías, frases, plantas y modos de juego.
export const CALIDADES = {
  alta: { msaa: 4, tex: 1, sombra: 20, mapa: 1536, niebla: 26, ao: 14, medio: 0.5, espejo: 768, dpr: 1.5, q: 1 },
  media: { msaa: 0, tex: 0.5, sombra: 12, mapa: 1024, niebla: 16, ao: 9, medio: 0.5, espejo: 512, dpr: 1.5, q: 1.3 },
  baja: { msaa: 0, tex: 0.35, sombra: 8, mapa: 768, niebla: 10, ao: 6, medio: 0.4, espejo: 256, dpr: 0.8, q: 1.6 },
};

export const ANOMALIAS = {
  brillo: 'Sus ojos devolvían la luz, como los de un animal.',
  sonrisa: 'Tenía la boca demasiado ancha.',
  sinrostro: 'No tenía rostro.',
  brazos: 'Los brazos le llegaban a las rodillas.',
  gatea: 'Las personas no se mueven así.',
  cuello: 'Tenía el cuello demasiado largo.',
  negros: 'Tenía los ojos negros por completo.',
  alreves: 'Llevaba la cabeza girada hacia atrás.',
  espasmo: 'Su cuerpo daba tirones.',
  flota: 'No tocaba el suelo.',
  sombra: 'No tenía sombra ni reflejo en los charcos.',
};
export const FACIL = ['brillo', 'sonrisa', 'sinrostro', 'gatea', 'cuello'];
export const MEDIO = ['brazos', 'negros', 'alreves', 'espasmo'];
export const DIFICIL = ['flota', 'sombra', 'negros'];
export const FRASES = [
  'Por favor, no cierre.',
  '¿Baja a la calle? Lléveme.',
  'Gracias a Dios. Creía que no quedaba nadie.',
  'Espere, ya casi estoy.',
  'No mire atrás. Déjeme entrar, por favor.',
  'Llevo horas esperando este ascensor.',
  'Hay algo más en esta planta.',
  'Me duele mucho. Ayúdeme a bajar.',
];
export const FRASES_RARAS = [
  'Déjame entrar. Déjame entrar. Déjame entrar.',
  'Yo también soy una persona.',
  'Qué calientes estáis ahí dentro.',
  'Nací en este pasillo.',
  'Por favor, no cierre.',
  'Llevo horas esperando este ascensor.',
  'Espere, ya casi estoy.',
];
export const SECCIONES = [
  'RECEPCIÓN',
  'URGENCIAS',
  'RADIOLOGÍA',
  'LABORATORIO',
  'PEDIATRÍA',
  'MATERNIDAD',
  'CARDIOLOGÍA',
  'QUIRÓFANOS',
  'REANIMACIÓN',
  'TRAUMATOLOGÍA',
  'NEUROLOGÍA',
  'ONCOLOGÍA',
  'PSIQUIATRÍA',
  'QUEMADOS',
  'AISLAMIENTO',
  'CUARENTENA',
  'GERIATRÍA',
  'ARCHIVO',
  'MORGUE',
  'ESTERILIZACIÓN',
  'AZOTEA',
];
export const MODOS = {
  normal: { plantas: 15, humanos: 12, anomalias: 8, meta: 8, vidas: 3, espera: 7 },
  pesadilla: { plantas: 20, humanos: 15, anomalias: 13, meta: 11, vidas: 2, espera: 4.5 },
};
