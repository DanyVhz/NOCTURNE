/* La onda: el ruido llega por los dos lados hasta las copas. Sin los N1 cruza hasta el centro; con ellos, ahí dentro solo queda una curva tranquila. */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.min(1, Math.max(0, x));
/* dónde están las copas en cada foto, en fracción de la imagen: [izq. fuera, izq. dentro, dcha. dentro, dcha. fuera, altura] */
const WIDE = { r: 1700 / 1030, x: [0.283, 0.434, 0.577, 0.711], y: 0.656 };
const TALL = { r: 0.5, x: [0.108, 0.368, 0.63, 0.884], y: 0.592 };
export class Wave {
  constructor(cv, box, calm) {
    this.cv = cv;
    this.box = box;
    this.calm = calm;
    this.x = cv.getContext('2d');
    this.t = 0;
    this.k = 0;
    this.to = 0;
    this.a = 0.3;
  }
  wear(v) {
    this.to = v ? 1 : 0;
    if (this.calm) {
      this.k = this.to;
      this.draw(0, 0.3);
    }
  }
  /** Reproduce el recorte de object-fit:cover para que la onda caiga siempre sobre las copas. */
  size() {
    const W = (this.W = this.box.clientWidth);
    const H = (this.H = this.box.clientHeight);
    const d = Math.min(2, devicePixelRatio);
    const g = W / H <= 0.8 ? TALL : WIDE;
    this.cv.width = W * d;
    this.cv.height = H * d;
    this.d = d;
    const w = Math.max(W, H * g.r);
    const h = w / g.r;
    this.c = g.x.map((f) => (W - w) * 0.5 + f * w);
    this.y = (H - h) * 0.6 + g.y * h;
    this.draw(0, this.a);
  }
  noise(x, t) {
    return (
      Math.sin(x * 0.071 + t * 5.1) * 0.34 +
      Math.sin(x * 0.163 - t * 8.3) * 0.3 +
      Math.sin(x * 0.317 + t * 11.7) * 0.24 +
      Math.sin(x * 0.043 - t * 2.9) * Math.sin(x * 0.52 + t * 17) * 0.42
    );
  }
  draw(dt, level) {
    if (!this.W) return;
    if (this.calm && dt) return;
    this.t += dt;
    this.k += (this.to - this.k) * (1 - Math.exp(-dt * 3.2));
    this.a += (level - this.a) * (1 - Math.exp(-dt * 4));
    const { x, W, H, y, c, t, k, d } = this;
    const A = Math.min(86, H * 0.105) * (0.42 + this.a);
    x.setTransform(d, 0, 0, d, 0, 0);
    x.clearRect(0, 0, W, H);
    const v = Math.round(lerp(26, 243, clamp(k * 1.6 - 0.3)));
    x.lineWidth = 1.5;
    x.lineJoin = 'round';
    const seg = (a, b, inner) => {
      if (b - a < 6) return;
      x.beginPath();
      for (let i = a; i <= b; i += 2) {
        const e = clamp((i - a) / 46) * clamp((b - i) / 46);
        const u = (i - a) / (b - a);
        const env = inner
          ? Math.sin(Math.PI * u) ** 0.6
          : (a <= 0 ? 0.35 + 0.65 * u : 1 - 0.65 * u) * clamp((a <= 0 ? b - i : i - a) / 30);
        const loud = this.noise(i, t) * A * env;
        const soft = Math.sin(i * 0.034 - t * 1.5) * Math.min(15, (b - a) * 0.09) * e;
        const Y = y + (inner ? lerp(loud, soft, k) : loud);
        i === a ? x.moveTo(i, Y) : x.lineTo(i, Y);
      }
      x.strokeStyle = `rgba(${v},${v},${v},${inner ? lerp(0.62, 0.95, k) : lerp(0.62, 0.5, k)})`;
      x.stroke();
    };
    seg(0, c[0] - 8, false);
    seg(c[1] + 8, c[2] - 8, true);
    seg(c[3] + 8, W, false);
  }
}
