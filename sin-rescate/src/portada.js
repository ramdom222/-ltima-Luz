// Dibujos de la portada y de la sala de espera: siluetas a contraluz en las ventanas de la mansión.
const s = (t, v = '0 0 100 120') =>
  `<svg class="vidrio" viewBox="${v}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${t}</svg>`;
const busto = (x, k = 1, c = '#170c0a') =>
  `<g transform="translate(${x} 120) scale(${k})" fill="${c}"><path d="M-11-61c0-22 22-22 22 0 0 9-3 14-6 17v6c4 4 24 5 26 22l2 16H-33l2-16c2-17 22-18 26-22v-6c-3-3-6-8-6-17Z"/></g>`;
const D = {
  preso:
    busto(50, 1.12) +
    '<g fill="#120a08">' +
    [-76, -59, -42, -25, -8, 8, 25, 42, 58, 75, 92, 109, 126, 143, 160, 177]
      .map(x => `<rect x="${x - 2.4}" y="0" width="4.8" height="120"/>`)
      .join('') +
    '<rect x="-90" y="22" width="280" height="5"/><rect x="-90" y="88" width="280" height="5"/></g><g fill="#170c0a"><rect x="37" y="78" width="10" height="13" rx="4"/><rect x="53" y="78" width="10" height="13" rx="4"/></g>',
  grupo: busto(24, 0.86) + busto(77, 0.9) + busto(50, 1.08, '#0e0706'),
  puerta:
    '<path d="M22 120V34Q50 12 78 34V120Z" fill="#170c0a"/><path d="M34 120V42L66 34V120Z" fill="#ffdf96"/><path d="M34 42 52 50V120H34Z" fill="#2a1512"/><circle cx="47" cy="86" r="2.4" fill="#ffdf96"/>',
  estante:
    '<g fill="#170c0a"><rect x="10" y="52" width="80" height="4"/><rect x="10" y="96" width="80" height="4"/><rect x="10" y="20" width="4" height="100"/><rect x="86" y="20" width="4" height="100"/>' +
    [
      [18, 26],
      [26, 22],
      [33, 28],
      [42, 20],
      [58, 24],
      [66, 28],
      [74, 22],
    ]
      .map(([x, h]) => `<rect x="${x}" y="${52 - h}" width="6.4" height="${h}"/>`)
      .join('') +
    [
      [18, 30],
      [26, 34],
      [44, 28],
      [52, 32],
      [60, 36],
      [75, 30],
    ]
      .map(([x, h]) => `<rect x="${x}" y="${96 - h}" width="6.4" height="${h}"/>`)
      .join('') +
    '</g>',
  papel:
    '<g transform="rotate(-6 50 70)"><path d="M26 30h48v62H26Z" fill="#170c0a"/><g stroke="#ffdf96" stroke-width="3"><path d="M34 44h32M34 54h32M34 64h20"/><path d="M34 80l8-8 8 10 14-14" fill="none"/></g></g>',
  engranaje: `<g fill="#170c0a" transform="translate(50 66)">${[0, 45, 90, 135].map(a => `<rect x="-6" y="-34" width="12" height="68" transform="rotate(${a})"/>`).join('')}<circle r="25"/><circle r="10" fill="#ffc763"/></g>`,
  baja: '<g fill="#170c0a"><path d="M44 24h12v36h16L50 86 28 60h16Z"/><rect x="24" y="94" width="52" height="7"/></g>',
};
export const DIBUJO = k => s(D[k]);
const silueta = c => s(busto(50, 1.25, '#170c0a') + `<path d="M33 84h34l-3 8H36Z" fill="${c}"/>`);
// Una ventana de la sala de espera: encendida si hay alguien, a oscuras si no.
export function ventana(g, yo, color) {
  const e = document.createElement('li');
  e.className = 'vent' + (g ? ' luz' : '');
  e.innerHTML = g ? silueta(color) : s('');
  const n = document.createElement('span');
  n.textContent = g ? g.n + (g.id === yo ? ' (tú)' : '') : 'Nadie todavía';
  if (g) n.style.color = color;
  e.append(n);
  return e;
}
