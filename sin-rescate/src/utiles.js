// La página y lo que se recuerda de una partida a otra.
export const $ = i => document.getElementById(i);
export const url = new URLSearchParams(location.search);
export const DENTRO = /claude/.test(location.hostname); // dentro de claude.ai no hay red entre jugadores ni instalación
export const enlace = location.origin + location.pathname;
export const guarda = (k, v) => {
  try {
    localStorage.setItem('sin-rescate-' + k, JSON.stringify(v));
  } catch {
    /* sin almacenamiento se juega igual */
  }
};
export const lee = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('sin-rescate-' + k)) ?? d;
  } catch {
    return d;
  }
};

// crear partes de la página
export const boton = (t, f, c = '') => {
  const b = document.createElement('button');
  b.textContent = t;
  b.className = c;
  b.onclick = f;
  return b;
};
export const nodo = (n, t) => {
  const e = document.createElement(n);
  e.textContent = t;
  return e;
};
