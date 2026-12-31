// Todo el sonido se genera al vuelo: zumbidos, goteras, pasos, puertas, golpes de susto.
export class Sonido {
  constructor() {
    this.vol = 0.8;
    this.susto = 1;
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
    const comp = c.createDynamicsCompressor();
    this.sal.connect(comp).connect(c.destination);
    const n = (c.sampleRate * 2.6) | 0;
    const ir = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    this.eco = c.createConvolver();
    this.eco.buffer = ir;
    const ge = c.createGain();
    ge.gain.value = 0.5;
    this.eco.connect(ge).connect(this.sal);
    const b = (this.ru = c.createBuffer(1, c.sampleRate * 2, c.sampleRate));
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // fondo grave
    const fondo = c.createGain();
    fondo.gain.value = 0.05;
    fondo.connect(this.sal);
    for (const f of [41, 43.3, 61.7]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const l = c.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.value = 130;
      o.connect(l).connect(fondo);
      o.start();
    }
    const v = this.bucle('bandpass', 260, 0.5, 0.022);
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.07;
    lg.gain.value = 120;
    lfo.connect(lg).connect(v.f.frequency);
    lfo.start();
    this.motor = this.bucle('lowpass', 95, 2, 0);
    const z = c.createOscillator();
    z.type = 'square';
    z.frequency.value = 100;
    const zf = c.createBiquadFilter();
    zf.type = 'bandpass';
    zf.frequency.value = 2400;
    zf.Q.value = 1.2;
    this.zumbido = c.createGain();
    this.zumbido.gain.value = 0;
    this.zp = c.createStereoPanner?.() || c.createGain();
    z.connect(zf).connect(this.zumbido).connect(this.zp).connect(this.sal);
    this.zumbido.connect(this.eco);
    z.start();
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
  soplo(f, dur, vol, { q = 1, tipo = 'bandpass', a = 0.003, pan = 0, eco = 0.6, f2 = f } = {}) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime;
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
    const p = c.createStereoPanner?.() || c.createGain();
    if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan));
    s.connect(l).connect(g).connect(p);
    p.connect(this.sal);
    const e = c.createGain();
    e.gain.value = eco;
    p.connect(e).connect(this.eco);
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
  paso(vol = 0.2, pan = 0, mojado = false) {
    this.soplo(mojado ? 900 : 220, mojado ? 0.16 : 0.09, vol, { q: 0.8, pan, f2: mojado ? 350 : 110 });
    this.tono(74, 0.08, vol * 0.8, { f2: 45, eco: 0.2 });
  }
  gota() {
    const f = 900 + Math.random() * 900;
    this.tono(f, 0.07, 0.045, { f2: f * 1.7, eco: 1.6 });
  }
  timbre() {
    this.tono(784, 1.3, 0.13, { eco: 0.9 });
    this.tono(622, 1.6, 0.12, { ret: 0.38, eco: 0.9 });
  }
  puerta() {
    this.soplo(320, 1.25, 0.16, { q: 0.7, f2: 170, a: 0.1 });
    this.soplo(1900, 1.0, 0.02, { q: 9, f2: 1300, a: 0.2 });
    setTimeout(() => {
      this.tono(58, 0.3, 0.35, { f2: 36 });
      this.soplo(180, 0.2, 0.25);
    }, 1080);
  }
  boton() {
    this.soplo(1700, 0.03, 0.22);
    this.tono(170, 0.09, 0.2);
  }
  salvado() {
    this.tono(392, 0.5, 0.07);
    this.tono(523, 0.9, 0.07, { ret: 0.14 });
  }
  mal() {
    this.tono(150, 1.1, 0.16, { f2: 92, tipo: 'triangle' });
  }
  pila() {
    this.soplo(2600, 0.05, 0.12);
    this.tono(660, 0.12, 0.07, { ret: 0.05 });
  }
  clic() {
    this.soplo(3200, 0.02, 0.16, { eco: 0.2 });
  }
  tic() {
    this.soplo(2900, 0.07, 0.05, { q: 5 });
  }
  viaje(on) {
    if (this.motor) this.motor.g.gain.setTargetAtTime(on ? 0.5 : 0, this.c.currentTime, 0.35);
  }
  latido() {
    this.tono(52, 0.16, 0.34, { f2: 38, eco: 0.1 });
    this.tono(48, 0.18, 0.24, { f2: 34, eco: 0.1, ret: 0.2 });
  }
  grito() {
    const s = this.susto;
    this.soplo(1100, 1.5, 0.6 * s, { q: 1.6, f2: 380, a: 0.01, eco: 0.9 });
    for (const f of [196, 277, 415, 831, 880])
      this.tono(f, 1.4, 0.13 * s, { f2: f * (0.6 + Math.random() * 0.25), tipo: 'sawtooth', a: 0.01 });
    this.tono(48, 1.2, 0.6 * s, { f2: 26 });
  }
  fluor(v, pan) {
    if (this.zumbido) {
      this.zumbido.gain.setTargetAtTime(v, this.c.currentTime, 0.015);
      if (this.zp.pan) this.zp.pan.value = pan;
    }
  }
}
