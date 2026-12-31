// Multijugador sin servidor propio: los navegadores se conectan entre sí (WebRTC) y el anfitrión lleva la partida.
// El servidor público de PeerJS solo sirve para que se encuentren; la partida no pasa por él.
const MAX = 4;
const VERSION = 2;
const PREF = 'sinrescate-';
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codigo = () => {
  const a = crypto.getRandomValues(new Uint8Array(6));
  return [...a].map(v => LETRAS[v % LETRAS.length]).join('');
};
export const limpia = t =>
  String(t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
const nombreBien = n =>
  String(n || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 14) || 'Jugador';
let cargando;
function peerjs() {
  return (cargando ||= new Promise((ok, mal) => {
    if (window.Peer) return ok(window.Peer);
    const s = document.createElement('script');
    s.src = 'peerjs.min.js';
    s.onload = () => ok(window.Peer);
    s.onerror = () => {
      cargando = null;
      mal(new Error('peerjs'));
    };
    document.head.append(s);
  }));
}
const num = (v, m = 60) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < m;
const posBien = p => Array.isArray(p) && p.length === 5 && p.slice(0, 3).every(v => num(v)) && num(p[3], 1e4);

// `ev` recibe: estado(s, e), accion(a, quien), gente(lista), pos(id, p), marca(id, p), empieza(), cae(motivo)
export const CORTE = { ms: 90000 }; // sin noticias durante este tiempo, se da a esa persona por perdida (margen para cambiar de app en el móvil)
export class Sala {
  constructor(ev, opciones) {
    this.ev = ev;
    this.op = opciones;
    this.con = new Map();
    this.gente = [];
    this.yo = 0;
  }
  async abre(id) {
    const P = await peerjs();
    return new Promise((ok, mal) => {
      const p = (this.p = id ? new P(id, this.op) : new P(this.op));
      const t = setTimeout(() => mal(Object.assign(new Error('tiempo'), { type: 'tiempo' })), 15000);
      p.on('open', () => {
        clearTimeout(t);
        ok(p);
      });
      p.on('error', e => {
        clearTimeout(t);
        this.fallo?.(e);
        mal(e);
      });
      p.on('disconnected', () => {
        if (!this.fin) {
          setTimeout(() => {
            if (!this.fin && !p.destroyed) {
              try {
                p.reconnect();
              } catch {
                /* se vuelve a intentar en el siguiente corte */
              }
            }
          }, 2000);
        }
      });
    });
  }
  async crea(nombre, cod) {
    for (let i = 0; ; i++) {
      this.cod = (!i && cod) || codigo();
      try {
        await this.abre(PREF + this.cod);
        break;
      } catch (e) {
        this.p?.destroy();
        if (e.type !== 'unavailable-id' || i > 3) throw e;
      }
    }
    this.anfitrion = true;
    this.gente = [{ id: 0, n: nombreBien(nombre) }];
    this.p.on('connection', c => {
      let id = -1;
      c.visto = Date.now();
      const fuera = setTimeout(() => {
        if (id < 0) c.close();
      }, 12000);
      c.on('data', d => {
        c.visto = Date.now();
        if (!d || typeof d !== 'object') return;
        if (d.t === 'hola' && id < 0) {
          clearTimeout(fuera);
          if (d.v !== VERSION) {
            c.send({ t: 'no', m: 'version' });
            return setTimeout(() => c.close(), 600);
          }
          id = [1, 2, 3].find(k => !this.gente.some(g => g.id === k)) ?? -1;
          if (id < 0) {
            c.send({ t: 'no', m: 'llena' });
            return setTimeout(() => c.close(), 600);
          }
          this.con.set(id, c);
          this.gente.push({ id, n: nombreBien(d.n) });
          c.send({ t: 'eres', id });
          this.lista();
          this.ev.entra(id);
        } else if (id < 0) {
          // todavía no se ha presentado: no se le hace caso
        } else if (d.t === 'act') {
          this.ev.accion(d.a, id);
        } else if (d.t === 'pos' && posBien(d.p)) {
          this.ev.pos(id, d.p);
          this.manda({ t: 'pos', id, p: d.p }, id);
        } else if (d.t === 'marca' && Array.isArray(d.p) && d.p.length === 3 && d.p.every(v => num(v))) {
          this.ev.marca(id, d.p);
          this.manda({ t: 'marca', id, p: d.p }, id);
        }
      });
      const adios = () => {
        if (id > 0 && this.con.get(id) === c) {
          this.con.delete(id);
          const g = this.gente.find(x => x.id === id);
          this.gente = this.gente.filter(x => x.id !== id);
          this.lista();
          this.ev.sale(g);
        }
      };
      c.adios = adios;
      c.on('close', adios);
      c.on('error', adios);
      c.on('iceStateChanged', s => {
        if (s === 'failed' || s === 'closed') {
          adios();
          c.close();
        }
      });
    });
    this.vigia = setInterval(() => {
      this.manda({ t: 'late' });
      for (const c of [...this.con.values()]) {
        if (Date.now() - c.visto > CORTE.ms) {
          c.adios();
          c.close();
        }
      }
    }, 3000);
    return this.cod;
  }
  lista() {
    this.ev.gente(this.gente, 0);
    this.manda({ t: 'gente', l: this.gente });
  }
  manda(m, menos) {
    for (const [id, c] of this.con) if (id !== menos) this.dice(m, c);
  }
  dice(m, c = this.c) {
    try {
      if (c?.open) c.send(m);
    } catch {
      /* si el otro acaba de irse, enviar puede fallar: ya lo verá el vigía */
    }
  }
  async entra(cod, nombre) {
    this.cod = limpia(cod);
    await this.abre();
    return new Promise((ok, mal) => {
      const no = m => mal(Object.assign(new Error(m), { type: m }));
      const t = setTimeout(() => no('sinpaso'), 20000);
      this.fallo = e => {
        clearTimeout(t);
        no(e.type);
      };
      const c = (this.c = this.p.connect(PREF + this.cod, { reliable: true, serialization: 'json' }));
      c.on('open', () => c.send({ t: 'hola', v: VERSION, n: nombreBien(nombre) }));
      let dentro = false;
      let sano = Date.now();
      c.on('data', d => {
        if (!d || typeof d !== 'object') return;
        sano = Date.now();
        if (d.t === 'eres' && [1, 2, 3].includes(d.id)) {
          this.yo = d.id;
          dentro = true;
          clearTimeout(t);
          ok(this.yo);
        } else if (d.t === 'no') {
          clearTimeout(t);
          no(d.m === 'llena' ? 'llena' : 'version');
        } else if (d.t === 'estado' && d.s && typeof d.s === 'object') {
          this.ev.estado(d.s, d.e);
        } else if (d.t === 'gente' && Array.isArray(d.l)) {
          this.gente = d.l
            .slice(0, MAX)
            .filter(g => g && [0, 1, 2, 3].includes(g.id))
            .map(g => ({ id: g.id, n: nombreBien(g.n) }));
          this.ev.gente(this.gente, this.yo);
        } else if (d.t === 'pos' && [0, 1, 2, 3].includes(d.id) && posBien(d.p)) {
          this.ev.pos(d.id, d.p);
        } else if (d.t === 'marca' && Array.isArray(d.p) && d.p.length === 3 && d.p.every(v => num(v))) {
          this.ev.marca(d.id, d.p);
        }
      });
      const cae = () => {
        if (dentro && !this.fin) {
          this.cierra();
          this.ev.cae();
        }
      };
      c.on('close', cae);
      c.on('iceStateChanged', s => {
        if (s === 'failed' || s === 'closed') cae();
      });
      this.vigia = setInterval(() => {
        if (dentro && Date.now() - sano > CORTE.ms) return cae();
        this.dice({ t: 'late' });
      }, 3000);
    });
  }
  actua(a) {
    this.dice({ t: 'act', a });
  }
  pos(p) {
    const m = { t: 'pos', p };
    if (this.anfitrion) this.manda({ ...m, id: 0 });
    else this.dice(m);
  }
  marca(p) {
    if (this.anfitrion) this.manda({ t: 'marca', id: 0, p });
    else this.dice({ t: 'marca', p });
  }
  estado(s, e) {
    this.manda({ t: 'estado', s, e });
  }
  despierta() {
    const p = this.p;
    if (p && !this.fin && p.disconnected && !p.destroyed) {
      try {
        p.reconnect();
      } catch {
        /* ya se intentará más tarde */
      }
    }
  }
  cierra() {
    this.fin = true;
    clearInterval(this.vigia);
    try {
      this.p?.destroy();
    } catch {
      /* ya estaba cerrada */
    }
    this.con.clear();
  }
}
