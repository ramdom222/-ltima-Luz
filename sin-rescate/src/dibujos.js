// Dibujos en lienzo: símbolos, placas con texto, cuadros y papeles. Ninguna imagen es descargada.
import * as THREE from '../three.module.min.js';

const LETRA = '"Grenze", Georgia, serif';
const CIFRA = '"Times New Roman", "Noto Serif", Tinos, serif'; // las cifras, con una letra de números altos
const T = Math.PI * 2;
// Cada símbolo cabe en un círculo de radio 1.
const F = {
  luna(c) {
    c.arc(0, 0, 0.85, 0.9, 5.4);
    c.arc(0.38, -0.02, 0.68, 5.05, 1.25, true);
    c.closePath();
    c.fill();
  },
  sol(c) {
    c.arc(0, 0, 0.42, 0, T);
    c.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i * T) / 8;
      c.beginPath();
      c.moveTo(Math.cos(a - 0.16) * 0.54, Math.sin(a - 0.16) * 0.54);
      c.lineTo(Math.cos(a) * 0.95, Math.sin(a) * 0.95);
      c.lineTo(Math.cos(a + 0.16) * 0.54, Math.sin(a + 0.16) * 0.54);
      c.fill();
    }
  },
  ojo(c) {
    c.moveTo(-0.95, 0);
    c.quadraticCurveTo(0, -0.95, 0.95, 0);
    c.quadraticCurveTo(0, 0.95, -0.95, 0);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 0.3, 0, T);
    c.fill();
  },
  llave(c) {
    c.arc(0, -0.55, 0.32, 0, T);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -0.23);
    c.lineTo(0, 0.92);
    c.moveTo(0, 0.84);
    c.lineTo(0.4, 0.84);
    c.moveTo(0, 0.52);
    c.lineTo(0.32, 0.52);
    c.stroke();
  },
  corona(c) {
    c.moveTo(-0.85, 0.3);
    c.lineTo(-0.9, -0.55);
    c.lineTo(-0.42, -0.1);
    c.lineTo(0, -0.8);
    c.lineTo(0.42, -0.1);
    c.lineTo(0.9, -0.55);
    c.lineTo(0.85, 0.3);
    c.closePath();
    c.fill();
    c.fillRect(-0.85, 0.45, 1.7, 0.25);
  },
  cuervo(c) {
    c.moveTo(-0.98, -0.3);
    c.lineTo(-0.55, -0.5);
    c.quadraticCurveTo(-0.3, -0.78, -0.02, -0.42);
    c.quadraticCurveTo(0.35, -0.2, 0.98, 0.62);
    c.lineTo(0.42, 0.4);
    c.quadraticCurveTo(-0.1, 0.6, -0.42, 0.1);
    c.quadraticCurveTo(-0.55, -0.12, -0.55, -0.24);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-0.05, 0.4);
    c.lineTo(-0.12, 0.92);
    c.moveTo(0.18, 0.42);
    c.lineTo(0.16, 0.92);
    c.stroke();
  },
  rosa(c) {
    for (let i = 0; i < 5; i++) {
      const a = (i * T) / 5 - T / 4;
      c.beginPath();
      c.arc(Math.cos(a) * 0.4, Math.sin(a) * 0.4 - 0.2, 0.34, 0, T);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, -0.2, 0.2, 0, T);
    c.fill();
    c.beginPath();
    c.moveTo(0, 0.5);
    c.lineTo(0, 0.98);
    c.stroke();
  },
  torre(c) {
    c.moveTo(-0.5, 0.92);
    c.lineTo(-0.4, -0.3);
    c.lineTo(-0.62, -0.3);
    c.lineTo(-0.62, -0.88);
    c.lineTo(-0.3, -0.88);
    c.lineTo(-0.3, -0.64);
    c.lineTo(-0.14, -0.64);
    c.lineTo(-0.14, -0.88);
    c.lineTo(0.14, -0.88);
    c.lineTo(0.14, -0.64);
    c.lineTo(0.3, -0.64);
    c.lineTo(0.3, -0.88);
    c.lineTo(0.62, -0.88);
    c.lineTo(0.62, -0.3);
    c.lineTo(0.4, -0.3);
    c.lineTo(0.5, 0.92);
    c.closePath();
    c.fill();
  },
  copa(c) {
    c.moveTo(-0.62, -0.85);
    c.lineTo(0.62, -0.85);
    c.quadraticCurveTo(0.6, 0.12, 0.1, 0.2);
    c.lineTo(0.1, 0.66);
    c.lineTo(0.46, 0.9);
    c.lineTo(-0.46, 0.9);
    c.lineTo(-0.1, 0.66);
    c.lineTo(-0.1, 0.2);
    c.quadraticCurveTo(-0.6, 0.12, -0.62, -0.85);
    c.fill();
  },
  ancla(c) {
    c.arc(0, -0.68, 0.2, 0, T);
    c.moveTo(0, -0.48);
    c.lineTo(0, 0.85);
    c.moveTo(-0.4, -0.24);
    c.lineTo(0.4, -0.24);
    c.moveTo(-0.8, 0.2);
    c.quadraticCurveTo(-0.7, 0.82, 0, 0.86);
    c.quadraticCurveTo(0.7, 0.82, 0.8, 0.2);
    c.stroke();
  },
  pez(c) {
    c.moveTo(-0.95, 0);
    c.quadraticCurveTo(-0.3, -0.8, 0.4, -0.06);
    c.lineTo(0.92, -0.5);
    c.lineTo(0.78, 0);
    c.lineTo(0.92, 0.5);
    c.lineTo(0.4, 0.06);
    c.quadraticCurveTo(-0.3, 0.8, -0.95, 0);
    c.fill();
  },
  barco(c) {
    c.moveTo(-0.9, 0.35);
    c.lineTo(0.9, 0.35);
    c.lineTo(0.55, 0.85);
    c.lineTo(-0.55, 0.85);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(0.04, -0.92);
    c.lineTo(0.72, 0.18);
    c.lineTo(0.04, 0.18);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-0.1, -0.6);
    c.lineTo(-0.62, 0.18);
    c.lineTo(-0.1, 0.18);
    c.closePath();
    c.fill();
  },
};
export function simbolo(c, n, x, y, r, color, grosor = 0.13) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = grosor;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  F[n](c);
  c.restore();
}

export function lienzo(w, h, pinta) {
  const e = document.createElement('canvas');
  e.width = w;
  e.height = h;
  const c = e.getContext('2d');
  pinta(c, w, h);
  return e;
}
let aniso = 4;
export const ponAniso = n => {
  aniso = n;
};
export function textura(w, h, pinta) {
  const t = new THREE.CanvasTexture(lienzo(w, h, pinta));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
export function texto(
  c,
  txt,
  x,
  y,
  px,
  color,
  { peso = 600, al = 'center', ancho = 0, alto = 1.25, fuente = /^[\d ]+$/.test(txt) ? CIFRA : LETRA } = {},
) {
  c.font = `${peso} ${px}px ${fuente}`;
  c.fillStyle = color;
  c.textAlign = al;
  c.textBaseline = 'middle';
  if (!ancho) {
    c.fillText(txt, x, y);
    return y;
  }
  let l = '';
  for (const p of txt.split(' ')) {
    const n = l ? l + ' ' + p : p;
    if (c.measureText(n).width > ancho && l) {
      c.fillText(l, x, y);
      y += px * alto;
      l = p;
    } else {
      l = n;
    }
  }
  c.fillText(l, x, y);
  return y + px * alto;
}
export function azar(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function papel(c, w, h, s = 5, tono = '#d9c79c') {
  c.fillStyle = tono;
  c.fillRect(0, 0, w, h);
  const r = azar(s);
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(${90 + r() * 40},${60 + r() * 30},20,${r() * 0.05})`;
    const q = r() * w * 0.16;
    c.beginPath();
    c.ellipse(r() * w, r() * h, q, q * (0.4 + r()), r() * 3, 0, T);
    c.fill();
  }
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, 'rgba(70,40,10,0)');
  g.addColorStop(1, 'rgba(60,32,8,.5)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
// Rayas de quien estuvo antes en la celda: de cinco en cinco, la quinta tacha el grupo.
export function rayas(c, w, h, n, sim) {
  const r = azar(n * 97 + 3);
  const linea = (x1, y1, x2, y2) => {
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = `rgba(232,222,200,${0.45 + k * 0.2})`;
      c.lineWidth = 7 - k * 2;
      c.beginPath();
      c.moveTo(x1 + r() * 4, y1 + r() * 6);
      c.lineTo((x1 + x2) / 2 + r() * 7 - 3, (y1 + y2) / 2);
      c.lineTo(x2 + r() * 4, y2 - r() * 6);
      c.stroke();
    }
  };
  c.lineCap = 'round';
  simbolo(c, sim, w * 0.5, h * 0.27, h * 0.19, '#e8dec8', 0.12);
  const grupos = [Math.min(n, 5), Math.max(0, n - 5)].filter(Boolean);
  const paso = 34;
  const an = g => (Math.min(g, 4) - 1) * paso;
  const tot = grupos.reduce((a, g) => a + an(g), 0) + (grupos.length - 1) * 70;
  let x = w / 2 - tot / 2;
  for (const g of grupos) {
    for (let i = 0; i < Math.min(g, 4); i++) linea(x + i * paso, h * 0.58, x + i * paso, h * 0.88);
    if (g === 5) linea(x - 18, h * 0.84, x + 3 * paso + 18, h * 0.62);
    x += an(g) + 70;
  }
}
// Plano de la finca: el camino pasa por los cuatro dibujos de la ruta; los otros cuatro quedan fuera.
const PASOS = [
  [0.2, 0.4],
  [0.52, 0.24],
  [0.6, 0.62],
  [0.86, 0.36],
];
const FUERA = [
  [0.2, 0.74],
  [0.8, 0.13],
  [0.36, 0.6],
  [0.84, 0.84],
];
const CAMINO = [
  [0.08, 0.92],
  [0.08, 0.58],
  [0.2, 0.4],
  [0.3, 0.13],
  [0.52, 0.24],
  [0.42, 0.42],
  [0.6, 0.62],
  [0.74, 0.7],
  [0.72, 0.46],
  [0.86, 0.36],
  [0.94, 0.24],
  [0.94, 0.06],
];
const casaYverja = (c, L, a, b) => {
  const p = v => v * L;
  c.fillStyle = '#3a2716';
  c.beginPath();
  c.moveTo(p(a[0] - 0.05), p(a[1] + 0.01));
  c.lineTo(p(a[0]), p(a[1] - 0.05));
  c.lineTo(p(a[0] + 0.05), p(a[1] + 0.01));
  c.closePath();
  c.fill();
  c.fillRect(p(a[0] - 0.035), p(a[1] + 0.01), p(0.07), p(0.05));
  c.lineWidth = L * 0.008;
  c.strokeStyle = '#3a2716';
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = b[0] - 0.055 + i * 0.036;
    c.moveTo(p(x), p(b[1] - 0.045));
    c.lineTo(p(x), p(b[1] + 0.015));
  }
  c.moveTo(p(b[0] - 0.07), p(b[1] - 0.015));
  c.lineTo(p(b[0] + 0.07), p(b[1] - 0.015));
  c.stroke();
};
const cuadricula = (c, L) => {
  papel(c, L, L, 11, '#e2d3ab');
  c.strokeStyle = 'rgba(70,48,24,.28)';
  c.lineWidth = L * 0.003;
  for (let i = 1; i < 8; i++) {
    c.beginPath();
    c.moveTo((L * i) / 8, 0);
    c.lineTo((L * i) / 8, L);
    c.moveTo(0, (L * i) / 8);
    c.lineTo(L, (L * i) / 8);
    c.stroke();
  }
};
const curva = l =>
  new THREE.CatmullRomCurve3(
    l.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal',
  );
export function planoFinca(c, L, ruta, otros) {
  cuadricula(c, L);
  c.strokeStyle = '#a3251a';
  c.lineWidth = L * 0.019;
  c.beginPath();
  curva(CAMINO)
    .getSpacedPoints(120)
    .forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x * L, q.y * L));
  c.stroke();
  casaYverja(c, L, [0.08, 0.92], [0.94, 0.06]);
  ruta.forEach((k, i) => {
    c.fillStyle = '#e2d3ab';
    c.beginPath();
    c.arc(PASOS[i][0] * L, PASOS[i][1] * L, L * 0.062, 0, T);
    c.fill();
    simbolo(c, k, PASOS[i][0] * L, PASOS[i][1] * L, L * 0.05, '#24150a');
  });
  otros.forEach((k, i) => simbolo(c, k, FUERA[i][0] * L, FUERA[i][1] * L, L * 0.05, '#24150a'));
}
// Plano del jardín: el camino está partido en láminas; `que` es 'base' o el número de lámina.
export const TINTA = ['#a3251a', '#1c5a86', '#3c7030', '#b07a10'];
export function jardin(c, L, p, que) {
  const cv = curva(p.c);
  const N = p.k * 4;
  if (que === 'base') {
    cuadricula(c, L);
    const q = cv.getSpacedPoints(60);
    for (const [x, y] of p.arb) {
      if (q.every(v => Math.hypot(v.x - x, v.y - y) > 0.07) && x > 0.05 && x < 0.95 && y > 0.05 && y < 0.95) {
        c.fillStyle = '#8a9a62';
        c.beginPath();
        c.arc(x * L, y * L, L * 0.032, 0, T);
        c.fill();
        c.fillStyle = '#6a7a48';
        c.beginPath();
        c.arc(x * L, y * L, L * 0.016, 0, T);
        c.fill();
      }
    }
    casaYverja(c, L, [0.08, 0.92], [0.93, 0.07]);
    return;
  }
  for (let i = que; i < N; i += p.k) {
    c.strokeStyle = TINTA[que];
    c.lineWidth = L * 0.024;
    c.lineCap = 'butt';
    c.beginPath();
    for (let j = 0; j <= 12; j++) {
      const q = cv.getPointAt((i + j / 12) / N);
      c[j ? 'lineTo' : 'moveTo'](q.x * L, q.y * L);
    }
    c.stroke();
  }
}
export const TINTAS = [0xc23a2a, 0x2f7fb8, 0x5a9a45, 0xd09a28];
export function placa(c, w, h, datos, fondo = true) {
  if (fondo) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#a87c3c');
    g.addColorStop(0.5, '#d9b06a');
    g.addColorStop(1, '#8a6028');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#4a3010';
    c.lineWidth = w * 0.012;
    c.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92);
  }
  Object.entries(datos).forEach(([k, v], i) => {
    const x = w * (i % 2 ? 0.72 : 0.28);
    const y = h * (i < 2 ? 0.3 : 0.72);
    simbolo(c, k, x - w * 0.08, y, h * 0.14, '#2b1a06');
    texto(c, String(v), x + w * 0.09, y + h * 0.01, h * 0.3, '#2b1a06');
  });
}
// Retratos y paisajes de adorno.
export function cuadro(c, w, h, s) {
  const r = azar(s * 31 + 7);
  const t = r();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `hsl(${25 + t * 25},30%,${14 + t * 8}%)`);
  g.addColorStop(1, '#0d0906');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (s % 2) {
    // retrato
    const cx = w / 2;
    const cy = h * 0.4;
    const q = w * 0.15;
    const piel = ['#b98d68', '#8a5b3e', '#c9a283'][s % 3];
    c.fillStyle = ['#2b1414', '#14202b', '#1d2416'][s % 3];
    c.beginPath();
    c.moveTo(w * 0.08, h);
    c.quadraticCurveTo(w * 0.14, h * 0.66, cx - q * 0.5, h * 0.6);
    c.lineTo(cx + q * 0.5, h * 0.6);
    c.quadraticCurveTo(w * 0.86, h * 0.66, w * 0.92, h);
    c.fill();
    c.fillStyle = piel;
    c.fillRect(cx - q * 0.42, cy + q * 0.8, q * 0.84, h * 0.13);
    c.beginPath();
    c.moveTo(cx - q * 0.7, h * 0.62);
    c.lineTo(cx, h * 0.74);
    c.lineTo(cx + q * 0.7, h * 0.62);
    c.fillStyle = '#d8cfbd';
    c.fill();
    c.fillStyle = piel;
    c.beginPath();
    c.ellipse(cx, cy, q, q * 1.32, 0, 0, T);
    c.fill();
    c.fillStyle = '#1c120c';
    c.beginPath();
    c.ellipse(cx, cy - q * 0.72, q * 1.1, q * 0.82, 0, Math.PI, T);
    c.fill();
    c.fillStyle = 'rgba(20,8,2,.45)';
    c.beginPath();
    c.ellipse(cx + q * 0.55, cy + q * 0.1, q * 0.55, q * 1.2, 0, 0, T);
    c.fill();
    c.fillStyle = '#120a06';
    for (const k of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + k * q * 0.4, cy - q * 0.05, q * 0.15, q * 0.07, 0, 0, T);
      c.fill();
      c.fillRect(cx + k * q * 0.4 - q * 0.2, cy - q * 0.3, q * 0.4, q * 0.06);
    }
    c.fillRect(cx - q * 0.25, cy + q * 0.7, q * 0.5, q * 0.06);
    c.fillStyle = 'rgba(60,30,14,.6)';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + q * 0.16, cy + q * 0.4);
    c.lineTo(cx - q * 0.04, cy + q * 0.42);
    c.fill();
  } else {
    c.fillStyle = '#c98f4b';
    c.beginPath();
    c.arc(w * (0.3 + t * 0.4), h * 0.36, w * 0.05, 0, T);
    c.fill();
    for (let k = 0; k < 4; k++) {
      c.fillStyle = `hsl(${40 + k * 18},28%,${19 - k * 4}%)`;
      c.beginPath();
      c.moveTo(0, h);
      let y = h * (0.5 + k * 0.1);
      for (let x = 0; x <= w; x += w / 12) {
        y += (r() - 0.5) * h * 0.09;
        c.lineTo(x, y);
      }
      c.lineTo(w, h);
      c.fill();
    }
  }
  for (let i = 0; i < 500; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '255,220,160' : '0,0,0'},${r() * 0.06})`;
    c.fillRect(r() * w, r() * h, 1 + r() * w * 0.05, 1 + r() * 2);
  }
}
