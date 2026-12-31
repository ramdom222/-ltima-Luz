// Lo que se lee: papeles, carteles y placas de cada puzle, con el dibujo que lo une a su mecanismo.
import { simbolo, texto, papel, azar } from './dibujos.js';
import { picto } from './mansion.js';
import { TIPOS } from './tipos.js';

const TI = '#2c1c0e';
const RO = '#7a1c12';
const MA = '#3a2716';
// Dibujo de cada mecanismo. Va en su chapa, en sus papeles y en ninguna otra parte.
const E = {
  fusibles(c) {
    c.moveTo(0.25, -0.95);
    c.lineTo(-0.5, 0.15);
    c.lineTo(-0.05, 0.15);
    c.lineTo(-0.25, 0.95);
    c.lineTo(0.5, -0.2);
    c.lineTo(0.05, -0.2);
    c.closePath();
    c.fill();
  },
  libros: 'libro',
  llaves: 'llavero',
  tarros: 'polea',
  botellas: 'tonel',
  racimo: 'racimo',
  espejos(c) {
    c.moveTo(-0.7, 0.7);
    c.lineTo(0.7, -0.7);
    c.stroke();
    c.lineWidth = 0.1;
    c.beginPath();
    c.moveTo(-0.9, -0.3);
    c.lineTo(0.15, -0.3);
    c.moveTo(0.3, -0.15);
    c.lineTo(0.3, 0.9);
    c.stroke();
    c.beginPath();
    c.moveTo(0.1, 0.65);
    c.lineTo(0.3, 0.92);
    c.lineTo(0.5, 0.65);
    c.stroke();
  },
  laminas(c) {
    c.strokeRect(-0.8, -0.5, 1.1, 1.3);
    c.strokeRect(-0.3, -0.8, 1.1, 1.3);
  },
  retratos(c) {
    c.strokeRect(-0.7, -0.9, 1.4, 1.8);
    c.beginPath();
    c.arc(0, -0.25, 0.3, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(0, 0.72, 0.52, Math.PI, 0);
    c.fill();
  },
  reloj(c) {
    c.arc(0, 0, 0.88, 0, 7);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -0.58);
    c.lineTo(0, 0);
    c.lineTo(0.42, 0.22);
    c.stroke();
  },
  tuberias(c) {
    c.lineWidth = 0.3;
    c.moveTo(-0.9, -0.4);
    c.lineTo(0, -0.4);
    c.quadraticCurveTo(0.4, -0.4, 0.4, 0);
    c.lineTo(0.4, 0.9);
    c.stroke();
  },
  caja(c) {
    c.strokeRect(-0.6, -0.1, 1.2, 0.95);
    c.beginPath();
    c.arc(0, -0.1, 0.42, Math.PI, 0);
    c.stroke();
    c.beginPath();
    c.arc(0, 0.35, 0.14, 0, 7);
    c.fill();
  },
  campanas(c) {
    c.moveTo(-0.75, 0.5);
    c.quadraticCurveTo(-0.45, 0.2, -0.45, -0.25);
    c.quadraticCurveTo(-0.4, -0.75, 0, -0.75);
    c.quadraticCurveTo(0.4, -0.75, 0.45, -0.25);
    c.quadraticCurveTo(0.45, 0.2, 0.75, 0.5);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, 0.72, 0.17, 0, 7);
    c.fill();
  },
  escudo(c) {
    c.moveTo(-0.75, -0.8);
    c.lineTo(0.75, -0.8);
    c.lineTo(0.75, 0);
    c.quadraticCurveTo(0.7, 0.65, 0, 0.95);
    c.quadraticCurveTo(-0.7, 0.65, -0.75, 0);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(0, -0.8);
    c.lineTo(0, 0.9);
    c.moveTo(-0.75, 0);
    c.lineTo(0.75, 0);
    c.stroke();
  },
  engranajes(c) {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      c.fillRect(-0.14, -0.95, 0.28, 0.4);
      c.restore();
    }
    c.lineWidth = 0.3;
    c.arc(0, 0, 0.5, 0, 7);
    c.stroke();
  },
  jarras(c) {
    c.moveTo(-0.5, -0.8);
    c.lineTo(-0.4, 0.85);
    c.lineTo(0.3, 0.85);
    c.lineTo(0.4, -0.8);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.arc(0.42, -0.05, 0.36, -1.2, 1.3);
    c.stroke();
    c.fillRect(-0.45, 0, 0.8, 0.8);
  },
  luces: 'bombilla',
  estatuas(c) {
    c.arc(0, -0.55, 0.32, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-0.2, -0.25);
    c.lineTo(0.2, -0.25);
    c.lineTo(0.35, 0.5);
    c.lineTo(0.6, 0.9);
    c.lineTo(-0.6, 0.9);
    c.lineTo(-0.35, 0.5);
    c.closePath();
    c.fill();
  },
  manivela(c) {
    c.arc(0, 0, 0.75, 0, 7);
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      c.moveTo(Math.cos(a) * 0.75, Math.sin(a) * 0.75);
      c.lineTo(-Math.cos(a) * 0.75, -Math.sin(a) * 0.75);
    }
    c.stroke();
  },
  tirador(c) {
    c.strokeRect(-0.85, -0.85, 1.7, 1.7);
    c.beginPath();
    c.moveTo(-0.85, 0);
    c.lineTo(-0.3, 0);
    c.moveTo(0.3, 0);
    c.lineTo(0.85, 0);
    c.stroke();
    c.fillRect(-0.3, -0.55, 0.6, 1.4);
  },
};
export function emblema(c, k, x, y, r, color) {
  const f = E[k];
  if (typeof f === 'string') return picto(c, f, x, y, r, color);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 0.15;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  f(c);
  c.restore();
}

const ESCUDO = ['#7a1f1c', '#1f3f6a', '#2c5a34', '#a8781c', '#5a2a5a', '#d8ccb0'];
export function escudo(c, L, p) {
  c.fillStyle = '#c9a868';
  c.fillRect(0, 0, L, L);
  const m = L * 0.045;
  const q = (L - m * 2) / 2;
  for (let i = 0; i < 4; i++) {
    const x = m + (i % 2) * q;
    const y = m + ((i / 2) | 0) * q;
    c.fillStyle = ESCUDO[p.t[i]];
    c.fillRect(x, y, q, q);
    simbolo(c, p.s[i], x + q * 0.5, y + q * 0.5, q * 0.36, p.t[i] === 5 ? '#3a1a10' : '#f0dcae');
  }
  c.strokeStyle = '#c9a868';
  c.lineWidth = L * 0.02;
  c.beginPath();
  c.moveTo(L / 2, 0);
  c.lineTo(L / 2, L);
  c.moveTo(0, L / 2);
  c.lineTo(L, L / 2);
  c.stroke();
  c.fillStyle = '#e8c878';
  c.strokeStyle = '#3a2008';
  c.lineWidth = L * 0.008;
  c.beginPath();
  c.arc(L / 2, L / 2, L * 0.075, 0, 7);
  c.fill();
  c.stroke();
  c.strokeRect(m, m, L - m * 2, L - m * 2);
}
function montes(c, x, y, w, h, l) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#22344c');
  g.addColorStop(0.7, '#9a6844');
  g.addColorStop(1, '#2a1a10');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.fillStyle = '#e0b878';
  c.beginPath();
  c.arc(x + w * 0.86, y + h * 0.12, h * 0.06, 0, 7);
  c.fill();
  const n = l.length - 1;
  const Y = v => y + h * (1 - v);
  const cu = () => {
    c.beginPath();
    c.moveTo(x, Y(l[0]));
    for (let i = 0; i < n; i++) {
      const a = x + (i / n) * w;
      const b = x + ((i + 1) / n) * w;
      const m = (a + b) / 2;
      c.bezierCurveTo(m, Y(l[i]), m, Y(l[i + 1]), b, Y(l[i + 1]));
    }
  };
  cu();
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.fillStyle = '#1d2c22';
  c.fill();
  cu();
  c.strokeStyle = '#f0c860';
  c.lineWidth = h * 0.03;
  c.stroke();
}
// Posición de las ventanas de la fachada, igual en el panel y en la foto.
export const VENTANAS = {
  4: [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [0, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [0, 1],
    [1, 1],
    [-1, -1],
    [0, -1],
    [1, -1],
  ],
};
export function fachada(c, x, y, w, h, n, enc) {
  c.fillStyle = '#0e141c';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#d8dce0';
  c.beginPath();
  c.arc(x + w * 0.9, y + h * 0.1, h * 0.035, 0, 7);
  c.fill();
  c.fillStyle = '#2c2a2a';
  c.fillRect(x + w * 0.08, y + h * 0.26, w * 0.84, h * 0.74);
  c.beginPath();
  c.moveTo(x + w * 0.03, y + h * 0.27);
  c.lineTo(x + w * 0.2, y + h * 0.06);
  c.lineTo(x + w * 0.8, y + h * 0.06);
  c.lineTo(x + w * 0.97, y + h * 0.27);
  c.fillStyle = '#1a1818';
  c.fill();
  VENTANAS[n].forEach(([a, b], i) => {
    const X = x + w * (0.5 + a * 0.27);
    const Y = y + h * (0.6 - b * 0.17);
    const W = w * 0.15;
    const H = h * 0.22;
    c.fillStyle = (enc >> i) & 1 ? '#ffd880' : '#0b0d10';
    c.fillRect(X - W / 2, Y - H / 2, W, H);
    c.strokeStyle = '#6a6460';
    c.lineWidth = w * 0.008;
    c.strokeRect(X - W / 2, Y - H / 2, W, H);
    c.beginPath();
    c.moveTo(X, Y - H / 2);
    c.lineTo(X, Y + H / 2);
    c.moveTo(X - W / 2, Y);
    c.lineTo(X + W / 2, Y);
    c.stroke();
  });
}

const lista = (c, w, h, y, l, px = 38) => {
  const alto = px * 1.2;
  const n = l.length;
  const paso = Math.min(96, (h * 0.97 - y) / n);
  l.forEach(t => {
    y = texto(c, t, w * 0.09, y, px, TI, { al: 'left', ancho: w * 0.83, peso: 400, alto: 1.12 }) + Math.max(8, paso - alto * 1.7);
  });
  return y;
};
const cabeza = (c, w, k, t, sub) => {
  emblema(c, k, w / 2, 66, 40, MA);
  let y = texto(c, t, w / 2, 142, 38, RO, { ancho: w * 0.86, alto: 1.05 });
  if (sub) y = texto(c, sub, w / 2, y - 4, 28, MA, { ancho: w * 0.82, peso: 400, alto: 1.1 });
  return y;
};
const N = {
  fusibles(c, w, h, p) {
    cabeza(c, w, 'fusibles', 'Consumo de cada línea');
    TIPOS.fusibles.LINEAS.forEach((l, i) => {
      picto(c, l, w * 0.3, 250 + i * 120, 44, MA);
      texto(c, p.pide[i] + ' A', w * 0.68, 254 + i * 120, 74, RO);
    });
    texto(c, 'Dos fusibles por línea', w / 2, h - 46, 34, MA, { peso: 400 });
  },
  libros(c, w, h, p) {
    cabeza(c, w, 'libros', 'Vista de las montañas');
    montes(c, w * 0.06, 190, w * 0.88, h - 240, p.c);
  },
  llaves(c, w, h, p, i) {
    lista(c, w, h, cabeza(c, w, 'llaves', `Hoja ${i + 1} de 2`) + 20, p.h[i], 42);
  },
  tarros(c, w, h, p) {
    c.fillStyle = '#c4a468';
    c.fillRect(0, 0, w, h);
    picto(c, 'polea', w / 2, h * 0.32, w * 0.26, '#24140a');
    texto(c, `${p.sube} kg`, w / 2, h * 0.78, w * 0.3, '#24140a', { fuente: '"Times New Roman", Tinos, serif' });
  },
  botellas(c, w) {
    cabeza(c, w, 'botellas', 'Botellero de muestra');
    const g = ['1101', '1111', '0100', '1001'];
    const q = 84;
    const x0 = 118;
    const y0 = 268;
    const cu = l =>
      l
        .split('0')
        .filter(Boolean)
        .map(s => s.length);
    c.lineWidth = 4;
    g.forEach((f, y) => {
      texto(c, cu(f).join(' '), x0 - 16, y0 + q * (y + 0.5), 40, RO, { al: 'right' });
      [...f].forEach((v, x) => {
        c.strokeStyle = MA;
        c.strokeRect(x0 + x * q, y0 + y * q, q, q);
        if (+v) {
          c.fillStyle = '#24583a';
          c.beginPath();
          c.arc(x0 + (x + 0.5) * q, y0 + (y + 0.5) * q, q * 0.34, 0, 7);
          c.fill();
        }
      });
    });
    for (let x = 0; x < 4; x++) {
      const l = cu(g.map(f => f[x]).join(''));
      l.forEach((v, i) => texto(c, String(v), x0 + q * (x + 0.5), y0 - 24 - (l.length - 1 - i) * 42, 40, RO));
    }
  },
  retratos(c, w, h, p, i) {
    if (i) {
      const y0 = cabeza(c, w, 'retratos', 'Edades', 'Años que tenía su padre o su madre cuando nació') + 24;
      const l = p.ord.filter(k => k).sort((a, b) => (p.s[a] < p.s[b] ? -1 : 1));
      const paso = (h - 30 - y0) / l.length;
      l.forEach((k, n) => {
        simbolo(c, p.s[k], w * 0.33, y0 + paso * (n + 0.5), Math.min(30, paso * 0.4), TI);
        texto(c, String(p.ed[k]), w * 0.66, y0 + paso * (n + 0.5), 50, RO);
      });
      return;
    }
    const y0 =
      cabeza(
        c,
        w,
        'retratos',
        'Árbol de la familia',
        p.aparte ? 'Las líneas bajan de padres a hijos' : 'El número es la edad del padre o la madre cuando nació',
      ) + 40;
    const ma = Math.max(...p.ni);
    const pos = [];
    const hojas = k => {
      const h = p.pa.flatMap((v, j) => (v === k ? [j] : []));
      return h.length ? h.reduce((a, j) => a + hojas(j), 0) : 1;
    };
    const pon = (k, a, b) => {
      pos[k] = [(a + b) / 2, y0 + ((h - 60 - y0) * p.ni[k]) / ma];
      const l = p.pa.flatMap((v, j) => (v === k ? [j] : []));
      const t = l.reduce((s, j) => s + hojas(j), 0);
      let x = a;
      for (const j of l) {
        const q = ((b - a) * hojas(j)) / t;
        pon(j, x, x + q);
        x += q;
      }
    };
    pon(0, w * 0.06, w * 0.94);
    p.pa.forEach((v, k) => {
      if (v < 0) return;
      const [a, b] = pos[v];
      const [x, y] = pos[k];
      const m = (b + y) / 2;
      c.strokeStyle = MA;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(a, b + 34);
      c.lineTo(a, m);
      c.lineTo(x, m);
      c.lineTo(x, y - 34);
      c.stroke();
    });
    p.s.forEach((s, k) => {
      const [x, y] = pos[k];
      c.fillStyle = '#efe2bf';
      c.strokeStyle = MA;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, y, 36, 0, 7);
      c.fill();
      c.stroke();
      simbolo(c, s, x, y, 24, TI);
      if (k && !p.aparte) {
        const my = (pos[p.pa[k]][1] + y) / 2;
        texto(c, String(p.ed[k]), x + 27, (my + y) / 2 - 16, 34, RO);
      }
    });
  },
  reloj(c, w, h, p, i) {
    let y = cabeza(c, w, 'reloj', `Rutina, hoja ${i + 1} de 2`) + 24;
    for (const [q, t] of p.hoja[i]) {
      y = texto(c, q, w * 0.09, y, 40, RO, { al: 'left', ancho: w * 0.83, alto: 1.05 });
      y = texto(c, t, w * 0.09, y, 34, TI, { al: 'left', ancho: w * 0.83, peso: 400, alto: 1.1 }) + 22;
    }
  },
  caja(c, w, h, p, i) {
    const y0 = cabeza(c, w, 'caja', 'Cada dibujo vale un número distinto, del 1 al 9') + 30;
    const l = p.h[i];
    const paso = Math.min(110, (h - 40 - y0) / l.length);
    l.forEach((t, n) => {
      const Y = y0 + paso * (n + 0.5);
      const k = t.length - 1;
      const an = Math.min(82, (w * 0.84) / (k + 2));
      let x = w / 2 - (an * (k + 1)) / 2;
      for (const q of t) {
        if (typeof q === 'number') {
          texto(c, '=', x, Y, 52, TI);
          texto(c, String(q), x + an, Y + 3, 62, RO);
        } else if (q === '+' || q === '-') {
          texto(c, q === '-' ? '−' : '+', x, Y, 56, TI);
        } else {
          simbolo(c, q, x, Y, 31, TI);
        }
        x += an;
      }
    });
    const r = azar(i + 7);
    c.fillStyle = '#0c0705';
    c.beginPath();
    const X = i ? 0 : w;
    c.moveTo(X, 0);
    for (let k = 0; k <= 16; k++) c.lineTo(X + (i ? 1 : -1) * (4 + r() * 14), (h * k) / 16);
    c.lineTo(X, h);
    c.fill();
  },
  campanas(c, w, h, p) {
    const y0 = cabeza(c, w, 'campanas', 'Avisos de esta noche', 'Que suenen en este orden') + 20;
    const paso = (h - 24 - y0) / p.o.length;
    p.o.forEach((k, i) => {
      texto(c, String(i + 1), w * 0.3, y0 + paso * (i + 0.5) + 2, Math.min(48, paso * 0.75), RO);
      simbolo(c, p.s[k], w * 0.6, y0 + paso * (i + 0.5), Math.min(32, paso * 0.42), TI);
    });
  },
  escudo(c, w, h, p) {
    cabeza(c, w, 'escudo', 'Escudo de la familia');
    c.save();
    c.translate(w * 0.09, 196);
    escudo(c, w * 0.82, p);
    c.restore();
  },
  jarras(c, w, h, p) {
    let y = cabeza(c, w, 'jarras', 'Receta de la casa') + 30;
    y = texto(c, 'Un pellizco de sal, dos hojas de laurel y agua, ni una gota más ni una menos:', w / 2, y, 36, TI, {
      ancho: w * 0.8,
      peso: 400,
    });
    texto(c, `${p.t} ${p.t > 1 ? 'litros' : 'litro'}`, w / 2, y + 70, 84, RO);
  },
  luces(c, w, h, p) {
    cabeza(c, w, 'luces', 'La casa, de noche');
    fachada(c, w * 0.07, 196, w * 0.86, h - 240, p.n, p.t);
  },
  estatuas(c, w, h, p, i) {
    lista(c, w, h, cabeza(c, w, 'estatuas', `Hoja ${i + 1} de 2`) + 20, p.h[i], 42);
  },
};
export const TAM = id => (id.startsWith('tarros') ? [420, 420] : [480, 640]);
export function pintaNota(c, w, h, id, caso) {
  const q = caso.cosas[id];
  papel(c, w, h, 21 + q.i * 7 + q.de.length, q.i ? '#dccba0' : '#e0d2aa');
  N[q.de](c, w, h, caso.P[q.de].p, q.i);
}
