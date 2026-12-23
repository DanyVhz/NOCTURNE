/* Escucha comparada: una calle recreada con ruido filtrado y una pieza tranquila generada al vuelo. on2 = 1 significa que llevas puestos los N1. Sin archivos. */
const CH = [
  [38, 45, 53, 60, 64],
  [34, 46, 53, 57, 62],
  [31, 43, 50, 58, 65],
  [36, 43, 52, 57, 62],
];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const SC = [62, 64, 65, 69, 72, 74, 76, 77, 81];
/** Nivel de la calle. Medido con el mando a la mitad: unos -32 LUFS (antes, -19). */
const ST = 1;
export class Night {
  constructor() {
    this.on = false;
    this.t = 0;
    this.next = [0, 0.8, 2.1];
    this.env = [0, 0, 0];
    this.lv = [0.75, 0.7, 0.35];
    this.bar = 0;
    this.vol = 0.2;
    this.last = -1;
    this.veil = 1;
    this.pan = 0;
    this.hush = 0;
    this.inside = 0;
    this.tune = 2;
    this.band = [0, 0, 0];
  }
  init(ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    const c = (this.c = ctx || new C());
    const sr = c.sampleRate;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 300;
    this.lp.Q.value = 0.4;
    this.pn = c.createStereoPanner();
    const cmp = c.createDynamicsCompressor();
    cmp.threshold.value = -20;
    cmp.ratio.value = 4;
    cmp.attack.value = 0.02;
    cmp.release.value = 0.4;
    this.an = c.createAnalyser();
    this.an.fftSize = 1024;
    this.an.smoothingTimeConstant = 0.75;
    this.fd = new Uint8Array(this.an.frequencyBinCount);
    this.bus = c.createGain();
    this.bus.connect(this.lp).connect(this.pn).connect(cmp).connect(this.master);
    this.bus.connect(this.an);
    /* tope de seguridad: ningún coche puede dar un golpe de volumen */ const lim =
      c.createDynamicsCompressor();
    lim.threshold.value = -14;
    lim.knee.value = 4;
    lim.ratio.value = 20;
    lim.attack.value = 0.003;
    lim.release.value = 0.25;
    const trim = c.createGain();
    trim.gain.value = 0.4;
    /* el compresor del navegador añade ganancia por su cuenta: aquí se resta */ this.master
      .connect(lim)
      .connect(trim)
      .connect(c.destination);
    const n = sr * 4;
    const ir = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        p += (Math.random() * 2 - 1 - p) * (0.55 - 0.48 * x);
        d[i] = p * (1 - x) ** 3.2 * Math.min(1, i / (sr * 0.02));
      }
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    this.wet = c.createGain();
    this.wet.gain.value = 0.85;
    this.rev.connect(this.wet).connect(this.bus);
    const nb = (this.nb = c.createBuffer(2, sr * 7, sr));
    for (let ch = 0; ch < 2; ch++) {
      const nd = nb.getChannelData(ch);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    /* bordón */ this.dr = [0, 1, 2].map((i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const f = c.createBiquadFilter();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.detune.value = [0, -6, 5][i];
      f.type = 'lowpass';
      f.frequency.value = [160, 260, 380][i];
      g.gain.value = 0;
      o.connect(f).connect(g);
      g.connect(this.bus);
      g.connect(this.rev);
      o.start();
      return { o, g, f };
    });
    /* aire */ const s = c.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5200;
    bp.Q.value = 0.5;
    this.air = c.createGain();
    this.air.gain.value = 0;
    s.connect(bp).connect(this.air).connect(this.bus);
    s.start();
    this.chord(0);
  }
  street() {
    const c = this.c;
    const loop = (type, f, q, g0) => {
      const s = c.createBufferSource();
      s.buffer = this.nb;
      s.loop = true;
      const f_ = c.createBiquadFilter();
      f_.type = type;
      f_.frequency.value = f;
      f_.Q.value = q;
      const g = c.createGain();
      g.gain.value = g0;
      s.connect(f_).connect(g).connect(this.st);
      s.start(0, Math.random() * 2);
      return { f: f_, g };
    };
    this.st = c.createGain();
    this.st.gain.value = ST;
    this.sl = c.createBiquadFilter();
    this.sl.type = 'lowpass';
    this.sl.frequency.value = 3800;
    this.st.connect(this.sl).connect(this.master);
    loop('lowpass', 170, 0.4, 1.3);
    loop('bandpass', 480, 0.4, 0.26);
    loop('bandpass', 1700, 0.3, 0.035);
    this.car = loop('bandpass', 700, 0.6, 0);
    this.nextCar = 0;
  }
  passCar() {
    const c = this.c;
    const t = c.currentTime;
    const d = 4.5 + Math.random() * 2.5;
    const g = this.car.g.gain;
    const f = this.car.f.frequency;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(0.26 + Math.random() * 0.16, t + d * 0.45);
    g.exponentialRampToValueAtTime(0.0001, t + d);
    f.setValueAtTime(900, t);
    f.exponentialRampToValueAtTime(420, t + d);
    this.carAt = this.t;
    this.carD = d;
    this.nextCar = this.t + d + 2 + Math.random() * 5;
  }
  /** Cuánto suena la calle ahora mismo, de 0 a 1. Lo usa el dibujo de la onda. */
  get traffic() {
    const x = (this.t - (this.carAt ?? -99)) / (this.carD || 1);
    return x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0;
  }
  /** v = 1: con los N1 puestos. La calle baja y pierde agudos; la música gana cuerpo. */
  wear(v) {
    this.on2 = v;
    if (!this.c) return;
    const t = this.c.currentTime;
    this.st.gain.setTargetAtTime(v ? ST * 0.07 : ST, t, v ? 0.35 : 0.9);
    this.sl.frequency.setTargetAtTime(v ? 240 : 3800, t, v ? 0.3 : 0.9);
    this.bus.gain.setTargetAtTime(v ? 0.62 : 0.1, t, 0.5);
    this.lp.frequency.setTargetAtTime(v ? 11000 : 1500, t, 0.35);
  }
  /** Entra despacio (unos 4 s) y sale rápido. Al apagarlo se duerme el motor de audio. */
  async toggle(v = !this.on) {
    if (v && !this.c) {
      this.init();
      this.street();
      this.wear(this.on2 || 0);
    }
    clearTimeout(this.zz);
    this.on = v;
    if (v && this.c.state === 'suspended') await this.c.resume();
    this.level(v ? 1.3 : 0.12);
    if (!v && this.c) {
      this.zz = setTimeout(() => {
        if (!this.on) this.c.suspend();
      }, 900);
    }
    return this.on;
  }
  /** Un único sitio decide el volumen: encendido, sección a la vista y pestaña visible. */
  level(k = 0.15) {
    this.master?.gain.setTargetAtTime(this.on && !this.off ? this.vol : 0, this.c.currentTime, k);
  }
  setVol(v) {
    this.vol = v;
    this.level(0.06);
  }
  mute(h) {
    if (h === this.off) return;
    this.off = h;
    this.level(h ? 0.15 : 0.8);
  }
  chord(k) {
    if (!this.c) return;
    const c = CH[k];
    const t = this.c.currentTime;
    [c[0], c[1], c[2]].forEach((n, i) => this.dr[i].o.frequency.setTargetAtTime(hz(n), t, 0.9));
  }
  bell(f, a, len = 2.4, idx = 1.2, pan = 0, ratio = 2.0) {
    if (!this.on && !this.force) return;
    const c = this.c;
    const t = c.currentTime + 0.01;
    const o = c.createOscillator();
    const m = c.createOscillator();
    const mg = c.createGain();
    const g = c.createGain();
    const p = c.createStereoPanner();
    o.frequency.value = f;
    m.frequency.value = f * ratio;
    mg.gain.setValueAtTime(f * idx, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.01, t + len * 0.5);
    m.connect(mg).connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0002, t + len);
    p.pan.value = pan;
    o.connect(g).connect(p);
    p.connect(this.rev);
    const dry = c.createGain();
    dry.gain.value = 0.35;
    p.connect(dry).connect(this.bus);
    o.start(t);
    m.start(t);
    o.stop(t + len + 0.1);
    m.stop(t + len + 0.1);
  }
  frame(dt) {
    this.t += dt;
    const L = this.lv;
    const q = 1 - this.hush;
    const E = this.env;
    const T = this.t;
    if (T > this.next[0]) {
      const k = this.bar++ % 4;
      this.cur = k;
      this.chord(k);
      this.next[0] = T + 7.2;
      this.hitL = 1;
    }
    if (T > this.next[1]) {
      const c = CH[this.cur || 0];
      const i = 2 + ((Math.random() * 3) | 0);
      const n = c[i];
      this.next[1] = T + [0.9, 1.35, 1.8][(Math.random() * 3) | 0];
      if (n !== this.last) {
        this.last = n;
        const a = L[1] * q;
        if (a > 0.03) {
          E[1] = Math.min(1, E[1] + 0.75 * a);
          this.bell(hz(n + 12), 0.085 * a, 2.8, 0.9, Math.random() * 0.8 - 0.4);
        }
      }
    }
    if (T > this.next[2]) {
      this.next[2] = T + 0.28 + (Math.random() * 1.7) / (0.3 + L[2]);
      const a = L[2] * q;
      if (a > 0.03) {
        E[2] = Math.min(1, E[2] + 0.8 * a);
        this.bell(
          hz(SC[(Math.random() * SC.length) | 0] + 24),
          0.022 * a,
          1.6,
          0.3,
          Math.random() * 1.6 - 0.8,
          3.01,
        );
      }
    }
    const sw = 0.5 - 0.5 * Math.cos(((this.next[0] - T) / 7.2) * Math.PI * 2);
    const goal = L[0] * q * (0.45 + 0.55 * sw);
    E[0] += (goal - E[0]) * (1 - Math.exp(-dt * (goal > E[0] ? 2.2 : 0.9)));
    E[1] *= Math.exp(-dt * 1.15);
    E[2] *= Math.exp(-dt * 1.5);
    if (this.on) {
      const c = this.c;
      const t = c.currentTime;
      const g = [0.34, 0.13, 0.085];
      this.dr.forEach((d, i) => d.g.gain.setTargetAtTime(g[i] * E[0] * 1.2, t, 0.25));
      this.air.gain.setTargetAtTime(0.01 * L[2] * q, t, 0.4);
      if (this.t > this.nextCar) this.passCar();
    }
  }
}
