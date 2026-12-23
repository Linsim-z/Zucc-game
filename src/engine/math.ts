export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const sstep = (a: number, b: number, v: number) => smooth((v - a) / (b - a));
/** avvicinamento esponenziale indipendente dal frame-rate */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const approach = (v: number, target: number, step: number) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);

export const ease = {
  in2: (t: number) => t * t, out2: (t: number) => 1 - (1 - t) * (1 - t),
  in3: (t: number) => t * t * t, out3: (t: number) => 1 - Math.pow(1 - t, 3),
  io3: (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out4: (t: number) => 1 - Math.pow(1 - t, 4), out5: (t: number) => 1 - Math.pow(1 - t, 5),
  outBack: (t: number, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  outElastic: (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1,
  outBounce: (t: number) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
};

/** curva periodica morbida che passa per i punti [fase, valore] (fase 0..1) */
export function loopCurve(keys: [number, number][]) {
  const n = keys.length;
  return (p: number) => {
    p -= Math.floor(p);
    let i = n - 1;
    for (let k = 0; k < n; k++) if (p < keys[k][0]) { i = k - 1; break; }
    const at = (j: number): [number, number] => { const w = Math.floor(j / n), [t, v] = keys[((j % n) + n) % n]; return [t + w, v]; };
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const q = i < 0 && p > p2[0] ? p - 1 : p;
    const h = p2[0] - p1[0], t = (q - p1[0]) / h;
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}

/** curva una tantum: chiavi [tempo, valore, easing?] con easing verso la chiave successiva */
export type Key = [number, number, ((t: number) => number)?];
export function track(keys: Key[], t: number) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const a = keys[i - 1], b = keys[i], u = (t - a[0]) / (b[0] - a[0]);
      return lerp(a[1], b[1], (a[2] ?? smooth)(u));
    }
  }
  return keys[keys.length - 1][1];
}

/** rumore 1D morbido e deterministico, -1..1 */
export function noise1(x: number, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const h = (n: number) => { const s = Math.sin((n + seed * 57.31) * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  return lerp(h(i), h(i + 1), smooth(f));
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** molla smorzata semplice */
export class Spring {
  v = 0;
  constructor(public x = 0, public k = 180, public c = 18) {}
  step(target: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - target) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
  kick(v: number) { this.v += v; }
  set(x: number) { this.x = x; this.v = 0; }
}
