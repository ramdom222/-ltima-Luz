// Todo el sonido se genera al vuelo: viento, fuego, pasos y mecanismos.
export class Sonido {
  constructor() {
    this.vol = 0.8;
  }
  arranca() {
    if (this.c) {
      this.c.resume?.();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.c = new A());
    this.sal = c.createGain();
    this.sal.gain.value = this.vol;
    this.sal.connect(c.createDynamicsCompressor()).connect(c.destination);
    const n = (c.sampleRate * 1.8) | 0;
    const ir = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4);
    }
    this.eco = c.createConvolver();
    this.eco.buffer = ir;
    const ge = c.createGain();
    ge.gain.value = 0.4;
    this.eco.connect(ge).connect(this.sal);
    this.ru = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.ru.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const v = this.bucle('bandpass', 240, 0.6, 0.03);
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = 0.06;
    lg.gain.value = 110;
    l.connect(lg).connect(v.f.frequency);
    l.start();
    this.fuego = this.bucle('lowpass', 420, 0.7, 0);
  }
  bucle(tipo, f, q, g) {
    const c = this.c;
    const s = c.createBufferSource();
    s.buffer = this.ru;
    s.loop = true;
    const fl = c.createBiquadFilter();
    fl.type = tipo;
    fl.frequency.value = f;
    fl.Q.value = q;
    const ga = c.createGain();
    ga.gain.value = g;
    s.connect(fl).connect(ga).connect(this.sal);
    s.start();
    return { f: fl, g: ga };
  }
  volumen(v) {
    this.vol = v;
    if (this.sal) this.sal.gain.value = v;
  }
  soplo(f, dur, vol, { q = 1, tipo = 'bandpass', a = 0.003, eco = 0.6, f2 = f, ret = 0 } = {}) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime + ret;
    const s = c.createBufferSource();
    s.buffer = this.ru;
    const l = c.createBiquadFilter();
    l.type = tipo;
    l.Q.value = q;
    l.frequency.setValueAtTime(f, t);
    l.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(l).connect(g).connect(this.sal);
    const e = c.createGain();
    e.gain.value = eco;
    g.connect(e).connect(this.eco);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }
  tono(f, dur, vol, { f2 = f, tipo = 'sine', a = 0.004, eco = 0.6, ret = 0 } = {}) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime + ret;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sal);
    const e = c.createGain();
    e.gain.value = eco;
    g.connect(e).connect(this.eco);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  paso(piedra) {
    this.soplo(piedra ? 420 : 210, 0.09, 0.13, { q: 0.8, f2: 110 });
    this.tono(piedra ? 95 : 72, 0.08, 0.1, { f2: 45, eco: 0.3 });
  }
  lumbre(v) {
    this.fuego?.g.gain.setTargetAtTime(v * 0.22, this.c.currentTime, 0.3);
    if (v > 0.2 && Math.random() < v * 0.06) this.soplo(1800 + Math.random() * 1600, 0.03, 0.1 * v, { q: 3 });
  }
  toca(n) {
    const S = {
      campanilla: () => {
        const f = 1100 + Math.random() * 500;
        for (let i = 0; i < 4; i++) this.tono(f * (i % 2 ? 1.02 : 1), 0.5, 0.07, { ret: i * 0.09 });
      },
      agua: () => {
        this.soplo(900, 0.7, 0.16, { f2: 380, q: 2, a: 0.08 });
        this.soplo(1500, 0.5, 0.06, { f2: 700, q: 4, a: 0.1, ret: 0.1 });
      },
      rueda: () => {
        this.soplo(2400, 0.03, 0.2);
        this.tono(310, 0.05, 0.08);
      },
      clic: () => {
        this.soplo(1700, 0.03, 0.25);
        this.tono(180, 0.09, 0.2);
      },
      no: () => {
        this.tono(130, 0.16, 0.22, { tipo: 'triangle' });
        this.tono(110, 0.2, 0.2, { tipo: 'triangle', ret: 0.12 });
      },
      libro: () => {
        this.soplo(700, 0.16, 0.2, { f2: 260 });
        this.tono(90, 0.1, 0.2, { ret: 0.1 });
      },
      llave: () => {
        for (const [i, f] of [2100, 2900, 2500].entries()) this.tono(f, 0.18, 0.05, { ret: i * 0.04 });
      },
      tarro: () => {
        this.tono(420, 0.12, 0.12);
        this.tono(130, 0.12, 0.22);
      },
      botella: () => {
        this.tono(980, 0.25, 0.08);
        this.tono(1470, 0.2, 0.04);
      },
      papel: () => this.soplo(3200, 0.22, 0.12, { q: 0.6, f2: 1800, a: 0.05 }),
      coge: () => {
        this.tono(523, 0.4, 0.08);
        this.tono(784, 0.7, 0.08, { ret: 0.1 });
      },
      golpe: () => {
        this.tono(62, 0.7, 0.6, { f2: 34 });
        this.soplo(260, 0.4, 0.4, { f2: 90 });
      },
      abre: () => {
        this.tono(140, 0.1, 0.3);
        this.soplo(500, 0.06, 0.4);
        this.soplo(230, 1.1, 0.22, { ret: 0.15, f2: 130, a: 0.2 });
        for (const [i, f] of [392, 494, 587].entries()) this.tono(f, 0.9, 0.07, { ret: 0.35 + i * 0.12 });
      },
      llega: () => {
        this.tono(660, 0.5, 0.07);
        this.tono(880, 0.6, 0.06, { ret: 0.12 });
      },
      campana: () => {
        this.tono(196, 3, 0.2);
        this.tono(392, 2, 0.07);
        this.tono(587, 1.4, 0.04);
      },
    };
    S[n]?.();
  }
}
