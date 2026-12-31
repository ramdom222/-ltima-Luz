// Funciones pequeñas que usan varios archivos.
export const $ = i => document.getElementById(i);
export const url = new URLSearchParams(location.search);
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const azar = (a, b) => a + Math.random() * (b - a);
export const alguno = a => a[(Math.random() * a.length) | 0];
export const lerp = (a, b, t) => a + (b - a) * t;
export const barajar = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// lo que se recuerda de una partida a otra
export const guarda = {
  lee(k, d) {
    try {
      return JSON.parse(localStorage.getItem('plantacero-' + k)) ?? d;
    } catch {
      return d;
    }
  },
  pon(k, v) {
    try {
      localStorage.setItem('plantacero-' + k, JSON.stringify(v));
    } catch {
      /* sin almacenamiento se juega igual */
    }
  },
};
