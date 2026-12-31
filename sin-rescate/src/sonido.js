// Todo el sonido se genera al vuelo: viento, fuego, pasos y mecanismos.
export class Sonido {
  constructor() { this.vol = .8; }
  arranca() {
    if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A();
    this.sal = c.createGain(); this.sal.gain.value = this.vol; this.sal.connect(c.createDynamicsCompressor()).connect(c.destination);
    const n = c.sampleRate * 1.8 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
    this.eco = c.createConvolver(); this.eco.buffer = ir; const ge = c.createGain(); ge.gain.value = .4; this.eco.connect(ge).connect(this.sal);
    this.ru = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.ru.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const v = this.bucle('bandpass', 240, .6, .03), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .06; lg.gain.value = 110; l.connect(lg).connect(v.f.frequency); l.start(); this.fuego = this.bucle('lowpass', 420, .7, 0);
  }
  bucle(tipo, f, q, g) { const c = this.c, s = c.createBufferSource(); s.buffer = this.ru; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const ga = c.createGain(); ga.gain.value = g; s.connect(fl).connect(ga).connect(this.sal); s.start(); return { f: fl, g: ga }; }
  volumen(v) { this.vol = v; if (this.sal) this.sal.gain.value = v; }
  soplo(f, dur, vol, { q = 1, tipo = 'bandpass', a = .003, eco = .6, f2 = f, ret = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + ret, s = c.createBufferSource(); s.buffer = this.ru; const l = c.createBiquadFilter(); l.type = tipo; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(l).connect(g).connect(this.sal); const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(this.eco); s.start(t, Math.random()); s.stop(t + dur + .05); }
  tono(f, dur, vol, { f2 = f, tipo = 'sine', a = .004, eco = .6, ret = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + ret, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(this.sal); const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(this.eco); o.start(t); o.stop(t + dur + .05); }
  paso(piedra) { this.soplo(piedra ? 420 : 210, .09, .13, { q: .8, f2: 110 }); this.tono(piedra ? 95 : 72, .08, .1, { f2: 45, eco: .3 }); }
  lumbre(v) { this.fuego?.g.gain.setTargetAtTime(v * .22, this.c.currentTime, .3); if (v > .2 && Math.random() < v * .06) this.soplo(1800 + Math.random() * 1600, .03, .1 * v, { q: 3 }); }
  toca(n) {
    const S = { campanilla: () => { const f = 1100 + Math.random() * 500; for (let i = 0; i < 4; i++) this.tono(f * (i % 2 ? 1.02 : 1), .5, .07, { ret: i * .09 }); }, agua: () => { this.soplo(900, .7, .16, { f2: 380, q: 2, a: .08 }); this.soplo(1500, .5, .06, { f2: 700, q: 4, a: .1, ret: .1 }); }, rueda: () => { this.soplo(2400, .03, .2); this.tono(310, .05, .08); }, clic: () => { this.soplo(1700, .03, .25); this.tono(180, .09, .2); }, no: () => { this.tono(130, .16, .22, { tipo: 'triangle' }); this.tono(110, .2, .2, { tipo: 'triangle', ret: .12 }); },
      libro: () => { this.soplo(700, .16, .2, { f2: 260 }); this.tono(90, .1, .2, { ret: .1 }); }, llave: () => { for (const [i, f] of [2100, 2900, 2500].entries()) this.tono(f, .18, .05, { ret: i * .04 }); }, tarro: () => { this.tono(420, .12, .12); this.tono(130, .12, .22); }, botella: () => { this.tono(980, .25, .08); this.tono(1470, .2, .04); },
      papel: () => this.soplo(3200, .22, .12, { q: .6, f2: 1800, a: .05 }), coge: () => { this.tono(523, .4, .08); this.tono(784, .7, .08, { ret: .1 }); }, golpe: () => { this.tono(62, .7, .6, { f2: 34 }); this.soplo(260, .4, .4, { f2: 90 }); },
      abre: () => { this.tono(140, .1, .3); this.soplo(500, .06, .4); this.soplo(230, 1.1, .22, { ret: .15, f2: 130, a: .2 }); for (const [i, f] of [392, 494, 587].entries()) this.tono(f, .9, .07, { ret: .35 + i * .12 }); }, llega: () => { this.tono(660, .5, .07); this.tono(880, .6, .06, { ret: .12 }); }, campana: () => { this.tono(196, 3, .2); this.tono(392, 2, .07); this.tono(587, 1.4, .04); } };
    S[n]?.();
  }
}
