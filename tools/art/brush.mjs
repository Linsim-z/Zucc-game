/**
 * PENNELLO: disegnare con il codice come si disegna a mano.
 *
 * Niente contorni tutti uguali e niente riempimenti piatti. Ogni pezzo nasce come su un tavolo da disegno:
 *   1. `wash`     lavatura di colore: ombra, macchie d'acquerello, setole, bordo più carico di pigmento
 *   2. `hatch`    tratteggio che si infittisce dove manca la luce (righe che nascono e muoiono, non retini)
 *   3. `contour`  china a pennino: ogni lato è un tratto a sé, sottile verso la luce e pesante in ombra
 *   4. `chisel`   luci "a scalpello", spezzate, su un lato solo
 * `part` li fa tutti e quattro con un materiale (legno, pietra, ferro…). Il resto sono segni sciolti: `pen`, `dry`,
 * `crack`, `spots`, `letters`.
 *
 * Tutte le forme passano da un "campo storto" (`warp`): niente è perfettamente dritto, ma le linee vicine si
 * piegano insieme, come succede alla mano. Le coordinate sono in unità di gioco; (0,0) è il punto d'appoggio del pezzo.
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = s => Math.round(lerp(A >> s & 255, B >> s & 255, t)); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ rumore
const PERM = (() => { const r = rng(20241), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return Uint8Array.from([...p, ...p]); })();
const VAL = (() => { const r = rng(77); return Float32Array.from({ length: 256 }, () => r() * 2 - 1); })();
/** rumore continuo fra -1 e 1; con `per` si ripete ogni `per` celle, per le trame */
export function noise(x, y = 0, per = 0) {
  let i = Math.floor(x), j = Math.floor(y); const fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = n => per ? ((n % per) + per) % per : n;
  const at = (a, b) => VAL[PERM[(PERM[m(a) & 255] + m(b)) & 255]];
  return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
}
const fbm = (x, y, per, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y, per); x *= 2; y *= 2; per *= 2; a *= .5; } return s; };

// ------------------------------------------------------------------ trame (si ripetono ogni 768 px)
const TN = 768, TEX = {};
const makeTex = f => { const c = createCanvas(TN, TN), g = c.getContext('2d'), d = g.createImageData(TN, TN); for (let y = 0, i = 3; y < TN; y++) for (let x = 0; x < TN; x++, i += 4) d.data[i] = 255 * clamp(f(x / TN, y / TN)); g.putImageData(d, 0, 0); return c; };
const SRC = {
  /** acquerello: chiazze con il bordo dove il pigmento si è fermato ad asciugare */
  bloom: () => makeTex((u, v) => { const w = fbm(u * 3 + 9, v * 3, 3, 3), f = fbm(u * 4 + w * .7, v * 4 + w * .5, 4, 5); let e = 0; for (const c of [-.16, .02, .2]) e += Math.exp(-(((f - c) / .011) ** 2)) * .55; return smooth(-.12, .3, f) * .62 + e; }),
  /** setole: righe lunghe e interrotte lungo l'asse x */
  streak: () => makeTex((u, v) => { const a = noise(u * 5, v * 150, 0) * .5 + noise(u * 9 + 40, v * 64) * .5, b = noise(u * 3 + 7, v * 7); const s = Math.sin(u * Math.PI); return smooth(.08, .62, a + b * .35) * (.35 + .65 * s); }),
  /** carta e polvere: grana grossa, poca */
  speck: () => makeTex((u, v) => smooth(.34, .5, noise(u * 150, v * 150, 150) * .6 + noise(u * 54, v * 54, 54) * .4)),
};
/** la memoria delle tele sta fuori dalla vista di Node: va restituita a mano, o il disegno se la mangia tutta */
export const free = c => { c.width = 1; c.height = 1; };
const tinted = new Map();
const tex = (n, color) => { const key = n + color; if (tinted.has(key)) return tinted.get(key); TEX[n] ??= SRC[n](); const c = createCanvas(TN, TN), g = c.getContext('2d'); g.drawImage(TEX[n], 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, TN, TN); const p = g.createPattern(c, 'repeat'); free(c); tinted.set(key, p); return p; };

// ------------------------------------------------------------------ forme: elenchi di punti
export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const move = (p, dx, dy) => p.map(([x, y, k]) => keep(x + dx, y + dy, k));
const keep = (x, y, k) => k ? [x, y, k] : [x, y];
export const flip = (p, cx = 0) => p.map(([x, y, k]) => keep(2 * cx - x, y, k)).reverse();
export const turn = (p, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([x, y, k]) => keep(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, k)); };
export const grow = (p, cx, cy, sx, sy = sx) => p.map(([x, y, k]) => keep(cx + (x - cx) * sx, cy + (y - cy) * sy, k));
export const oval = (x, y, rx, ry = rx, a0 = 0, a1 = TAU, n = 48) => Array.from({ length: n + (a1 - a0 < TAU - .01 ? 1 : 0) }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
/** curva che passa per i punti; [x, y, 1] è uno spigolo vivo */
export function curve(pts, closed = false, res = 7) {
  const n = pts.length, out = [], P = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)], tan = (i, side) => { const a = P(i - 1), b = P(i), c = P(i + 1); if (b[2]) return side > 0 ? [(c[0] - b[0]) * .7, (c[1] - b[1]) * .7] : [(b[0] - a[0]) * .7, (b[1] - a[1]) * .7]; const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), l = side > 0 ? lc : la, t = [c[0] - a[0], c[1] - a[1]], d = Math.hypot(...t) || 1; return [t[0] / d * l * .92, t[1] / d * l * .92]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P(i), b = P(i + 1), m0 = tan(i, 1), m1 = tan(i + 1, -1), d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(d / res)); for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2; out.push([h0 * a[0] + h1 * m0[0] + h2 * b[0] + h3 * m1[0], h0 * a[1] + h1 * m0[1] + h2 * b[1] + h3 * m1[1]]); } }
  if (!closed) out.push(P(n - 1).slice(0, 2)); return out;
}
/** rettangolo con gli angoli tondi: la forma di ogni card */
export const round = (x, y, w, h, r = 16) => { const o = []; for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= 6; i++) { const b = (a + i * 15) * DEG; o.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } return o; };
/** arco a sesto acuto: x centro, y base, w larghezza, h altezza; k: acutezza */
export function gothic(cx, y, w, h, k = 1.1, n = 18) {
  const r = w * k, rise = Math.sqrt(r * r - (r - w / 2) ** 2), s = Math.min(1, h * .9 / rise), sp = y - h + rise * s, L = cx - w / 2, R = cx + w / 2, a1 = Math.PI + Math.acos((r - w / 2) / r), p = [[L, y, 1]];
  for (let i = 0; i <= n; i++) { const a = lerp(Math.PI, a1, i / n); p.push([L + r + Math.cos(a) * r, sp + Math.sin(a) * r * s, i === n ? 1 : 0]); }
  for (let i = n - 1; i >= 0; i--) { const a = lerp(Math.PI, a1, i / n); p.push([R - r - Math.cos(a) * r, sp + Math.sin(a) * r * s]); }
  p.push([R, y, 1]); return p;
}
export const bounds = (p, m = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a - m, b - m, c + m, d + m]; };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; s += x * v - u * y; } return s / 2; };
/** infittisce una linea spezzata: un punto ogni `st` unità, tenendo i vertici */
export function dense(p, closed = false, st = 6) { const o = [], n = p.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / st)); for (let j = 0; j < k; j++) o.push([lerp(x, u, j / k), lerp(y, v, j / k)]); } if (!closed && n) o.push(p[n - 1].slice(0, 2)); return o; }
const trace = (g, p, close = true) => { g.beginPath(); for (let i = 0; i < p.length; i++) i ? g.lineTo(p[i][0], p[i][1]) : g.moveTo(p[i][0], p[i][1]); if (close) g.closePath(); };

// ------------------------------------------------------------------ materiali: base, ombra, luce, china
export const INK = '#0f0d12';
export const M = {
  stone: { c: '#6d6875', s: '#262330', l: '#d3cac6', k: INK, bloom: .42, streak: .12, ang: 82 },
  stoneD: { c: '#4a4552', s: '#1b1923', l: '#a59da2', k: INK, bloom: .4, streak: .12, ang: 82 },
  marble: { c: '#9b949a', s: '#4b4553', l: '#efe6da', k: '#1a171f', bloom: .5, streak: .08, ang: 20 },
  wood: { c: '#6a4838', s: '#221519', l: '#d8a878', k: '#120c10', bloom: .22, streak: .55, ang: 90 },
  woodD: { c: '#452f2d', s: '#170f14', l: '#a97c5c', k: '#0f0a0e', bloom: .22, streak: .5, ang: 90 },
  iron: { c: '#4a4955', s: '#15141a', l: '#b4b1bd', k: '#0c0b0f', bloom: .34, streak: .2, ang: 90 },
  brass: { c: '#b2823f', s: '#46291b', l: '#ffe2a6', k: '#170e0c', bloom: .3, streak: .2, ang: 90 },
  paper: { c: '#ddd0bb', s: '#8d7a72', l: '#fff6e2', k: '#211a1e', bloom: .3, streak: .05, ang: 10 },
  wine: { c: '#6b2c36', s: '#230f18', l: '#cf7d6e', k: '#12080d', bloom: .3, streak: .28, ang: 88 },
  cloth: { c: '#3a3642', s: '#131118', l: '#9a939c', k: '#0c0b0f', bloom: .3, streak: .25, ang: 86 },
  leather: { c: '#54352b', s: '#1c1013', l: '#c4916a', k: '#100a0c', bloom: .4, streak: .1, ang: 60 },
  leaf: { c: '#49604f', s: '#17211f', l: '#b7c7a0', k: '#0d1210', bloom: .4, streak: .3, ang: 0 },
  plastic: { c: '#b9ad9c', s: '#5b4f52', l: '#f3e8d4', k: '#1c171b', bloom: .3, streak: .06, ang: 90 },
  skin: { c: '#a99a94', s: '#473c46', l: '#e9dccd', k: '#18131a', bloom: .3, streak: .05, ang: 90 },
};

let SEED = 1;
export class Sheet {
  /** area: [sinistra, alto, destra, basso] attorno al punto d'appoggio (0,0) */
  constructor(area, { scale = 1.5, seed = SEED++, warp = 3.2, wave = 150, light = [-.55, -.83] } = {}) {
    this.area = area; this.k = scale; this.r = rng(seed * 7919 + 13); this.sd = (seed * 37.31) % 997; this.wa = warp; this.wl = wave; const l = Math.hypot(...light); this.light = [light[0] / l, light[1] / l];
    this.c = createCanvas(Math.ceil((area[2] - area[0]) * scale), Math.ceil((area[3] - area[1]) * scale)); this.g = this.c.getContext('2d'); this.g.setTransform(scale, 0, 0, scale, -area[0] * scale, -area[1] * scale);
  }
  rnd(a = 0, b = 1) { return a + this.r() * (b - a); }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  /** il campo storto: vicino si piega insieme, lontano no */
  at(x, y) { const L = this.wl, s = this.sd, A = this.wa, q = Math.min(1, A / 2); return [x + A * noise(x / L + s, y / L) + .55 * q * noise(x / 23, y / 23 + s), y + A * noise(x / L, y / L + s + 50) + .55 * q * noise(x / 23 + s + 9, y / 23)]; }
  shape(p, closed = true) { return dense(p, closed, 6).map(([x, y]) => this.at(x, y)); }
  /** un foglio di lavoro grande quanto la forma: ci si dipinge sopra senza uscire dai bordi */
  tmp(b) { const [X0, Y0, X1, Y1] = this.area, k = this.k, x0 = Math.max(X0, b[0]), y0 = Math.max(Y0, b[1]), x1 = Math.min(X1, b[2]), y1 = Math.min(Y1, b[3]), w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k); if (w < 1 || h < 1) return null; const px = Math.round((x0 - X0) * k), py = Math.round((y0 - Y0) * k), c = createCanvas(w, h), g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -X0 * k - px, -Y0 * k - py); return { c, g, px, py }; }
  put(t, a = 1, op = 'source-over') { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.globalCompositeOperation = op; g.drawImage(t.c, t.px, t.py); g.restore(); free(t.c); }
  /** riempie il foglio di lavoro con una trama orientata */
  weave(g, b, name, color, a, ang = 0, size = 1) { if (a <= 0) return; const p = tex(name, color), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 4; g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(ang * DEG); const s = size / this.k * 1.1; g.scale(s, s); const ox = this.rnd(0, TN), oy = this.rnd(0, TN); g.translate(-ox, -oy); g.fillStyle = p; g.fillRect(ox - R / s, oy - R / s, 2 * R / s, 2 * R / s); g.restore(); }

  /** 1. lavatura */
  wash(p, m, { sh = .74, bloom = m.bloom ?? .3, streak = m.streak ?? 0, ang = m.ang ?? 90, edge = .34, cyl = 0, dir = this.light, a = 1, raw = false, lite = .16, size = 1 } = {}) {
    const q = raw ? p : this.shape(p), b = bounds(q, 1), t = this.tmp(b); if (!t) return this; const g = t.g, [x0, y0, x1, y1] = b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, e = Math.abs(dir[0]) * (x1 - x0) / 2 + Math.abs(dir[1]) * (y1 - y0) / 2;
    trace(g, q); g.fillStyle = m.c; g.fill(); g.globalCompositeOperation = 'source-atop';
    const fill = (gr, stops) => { for (const [o, c] of stops) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
    if (cyl) fill(g.createLinearGradient(x0, 0, x1, 0), [[0, hex(m.s, .5 * sh)], [.2, hex(m.l, lite * 1.3)], [.36, hex(m.l, 0)], [.6, hex(m.s, .35 * sh)], [1, hex(m.s, 1.25 * sh > 1 ? 1 : 1.25 * sh)]]);
    fill(g.createLinearGradient(cx + dir[0] * e, cy + dir[1] * e, cx - dir[0] * e, cy - dir[1] * e), cyl ? [[0, hex(m.s, 0)], [.5, hex(m.s, 0)], [1, hex(m.s, .5 * sh)]] : [[0, hex(m.l, lite)], [.34, hex(m.l, 0)], [.45, hex(m.s, 0)], [1, hex(m.s, sh)]]);
    this.weave(g, b, 'bloom', m.s, bloom, this.rnd(0, 360), .8 * size); this.weave(g, b, 'bloom', m.l, bloom * .3, this.rnd(0, 360), 1.1 * size); this.weave(g, b, 'streak', m.s, streak, ang, 1); this.weave(g, b, 'streak', m.l, streak * .3, ang + 1.5, 1);
    if (edge) { g.save(); g.filter = `blur(${3.2 * this.k}px)`; g.globalAlpha = edge; trace(g, q); g.strokeStyle = m.s; g.lineWidth = 9; g.stroke(); g.restore(); }
    this.put(t, a); return this;
  }
  /** un tratto di pennino: nasce, preme, muore. w: spessore, o funzione di t (0..1) */
  pen(p, w = 2, { c = INK, a = 1, tin = .18, tout = .3, wob = null, raw = false, close = 0, smoothIt = false } = {}) {
    let q = smoothIt ? curve(p, false, 5) : p; q = raw ? dense(q, false, 4) : dense(q, false, 4).map(([x, y]) => this.at(x, y)); const n = q.length; if (n < 2) return this; const f = typeof w === 'function' ? w : () => w, W0 = f(.5), am = wob ?? .22 + W0 * .05, s0 = this.rnd(0, 900), L = [], R = []; let d = 0;
    for (let i = 0; i < n; i++) { const A = q[Math.max(0, i - 1)], B = q[Math.min(n - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1); if (i) d += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); const env = Math.min(tin ? Math.pow(clamp(t / tin), .6) : 1, tout ? Math.pow(clamp((1 - t) / tout), .75) : 1), h = Math.max(.12, f(t) / 2 * (close + (1 - close) * env) * (1 + .2 * noise(d / 31 + s0) + .08 * noise(d / 7, s0))), o = am * (noise(d / 46, s0 + 5) + .5 * noise(d / 15, s0 + 31)), nx = -dy / l, ny = dx / l; L.push([q[i][0] + nx * (o + h), q[i][1] + ny * (o + h)]); R.push([q[i][0] + nx * (o - h), q[i][1] + ny * (o - h)]); }
    const g = this.g; g.save(); g.globalAlpha *= a; g.fillStyle = c; trace(g, [...L, ...R.reverse()]); g.fill(); g.restore(); return this;
  }
  /** 3. contorno: un tratto per lato; pesante in ombra, sottile (e a volte interrotto) verso la luce */
  contour(p, w = 3.2, { c = INK, a = 1, raw = false, thin = .34, gap = .25, closed = true, twice = .3, fat = 1.45 } = {}) {
    let q = raw ? p : this.shape(p, closed); if (closed && area(q) < 0) q = [...q].reverse(); const n = q.length, D = i => { const a0 = q[(i - 1 + n) % n], b0 = q[(i + 1) % n]; return [b0[0] - a0[0], b0[1] - a0[1]]; };
    // si spezza dove la linea fa angolo
    const cut = []; for (let i = 0; i < n; i++) { if (!closed && (i < 1 || i > n - 2)) continue; const u = q[(i - 1 + n) % n], v = q[i], z = q[(i + 1) % n], a1 = Math.atan2(v[1] - u[1], v[0] - u[0]), a2 = Math.atan2(z[1] - v[1], z[0] - v[0]); let k = Math.abs(a2 - a1); if (k > Math.PI) k = TAU - k; if (k > .5) cut.push(i); }
    const runs = []; if (!closed) { const e = [0, ...cut, n - 1]; for (let i = 0; i < e.length - 1; i++) runs.push(q.slice(e[i], e[i + 1] + 1)); } else if (!cut.length) runs.push([...q, q[0], q[1 % n]]); else for (let i = 0; i < cut.length; i++) { const s = cut[i], e = cut[(i + 1) % cut.length], o = []; for (let j = s; ; j = (j + 1) % n) { o.push(q[j]); if (j === e && o.length > 1) break; if (o.length > n + 1) break; } runs.push(o); }
    void D; const [lx, ly] = this.light;
    for (const r of runs) {
      if (r.length < 2) continue; const m = r.length, shade = t => { const i = clamp(Math.round(t * (m - 1)), 0, m - 1), A = r[Math.max(0, i - 1)], B = r[Math.min(m - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (B[1] - A[1]) / l, ny = -(B[0] - A[0]) / l; return clamp(.5 - .5 * (nx * lx + ny * ly)); }, W = t => w * lerp(thin, fat, closed ? Math.pow(shade(t), 1.3) : .5);
      const len = r.reduce((s, v, i) => i ? s + Math.hypot(v[0] - r[i - 1][0], v[1] - r[i - 1][1]) : 0, 0), ends = Math.min(.5, 14 / Math.max(14, len)), over = Math.min(3.2, len * .04), ex = (A, B) => { const l = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1; return [A[0] + (A[0] - B[0]) / l * over, A[1] + (A[1] - B[1]) / l * over]; }, line = cut.length ? [ex(r[0], r[1]), ...r.slice(1, -1), ex(r[m - 1], r[m - 2])] : r;
      // verso la luce il tratto si stacca dal foglio
      if (closed && gap && shade(.5) < .3 && len > 60 && this.r() < gap * 2) { const g0 = this.rnd(.25, .7), g1 = g0 + this.rnd(6, 20) / len, i0 = Math.round(g0 * line.length), i1 = Math.min(line.length - 2, Math.round(g1 * line.length)); if (i0 > 1) this.pen(line.slice(0, i0), t => W(t * g0), { c, a, raw: true, tin: ends, tout: .25, close: .4 }); this.pen(line.slice(i1), t => W(g1 + t * (1 - g1)), { c, a, raw: true, tin: .25, tout: ends, close: .4 }); }
      else this.pen(line, W, { c, a, raw: true, tin: cut.length ? ends : 0, tout: cut.length ? ends : 0, close: .45 });
      if (twice && len > 50 && this.r() < twice) { const o = this.rnd(-2.4, 2.4), s = this.rnd(0, .3), e = this.rnd(.6, 1); this.pen(line.slice(Math.floor(s * line.length), Math.ceil(e * line.length)).map(([x, y]) => [x + o, y + o * .6]), Math.max(.8, w * .3), { c, a: a * .5, raw: true }); }
    }
    return this;
  }
  /** 2. tratteggio da incisore: `tone(x, y)` dice quanto buio c'è (0..1). Le righe nascono dove manca la luce e si ingrossano fino a chiudersi nel nero */
  hatch(p, { ang = 50, gap = 5.4, w = 2.1, c = INK, a = .88, tone = null, k = 1, bow = 3, raw = false, inset = 1, len = 150, cross = 0 } = {}) {
    const q = raw ? p : this.shape(p), b = bounds(q), f = tone ?? this.falloff(b), pass = (an, tk) => {
      const ca = Math.cos(an * DEG), sa = Math.sin(an * DEG), n = q.length, U = q.map(([x, y]) => -x * sa + y * ca), T = q.map(([x, y]) => x * ca + y * sa); let u = Math.min(...U) + this.rnd(.5, gap); const u1 = Math.max(...U); let row = Math.floor(this.rnd(0, 4)); const TH = [.1, .42, .22, .58];
      for (; u < u1; u += gap * this.rnd(.74, 1.26), row++) {
        const xs = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((U[i] <= u) !== (U[j] <= u)) xs.push(lerp(T[i], T[j], (u - U[i]) / (U[j] - U[i]))); } xs.sort((x, y) => x - y); const th = TH[row % 4] + this.rnd(-.05, .07), tn = t => f(t * ca - u * sa, t * sa + u * ca) * tk;
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const A = xs[i] + inset + this.rnd(0, 1.5), B = xs[i + 1] - inset - this.rnd(0, 1.5), L = len * this.rnd(.6, 1.2); let s = null;
          for (let t = A; ; t += 5) { const end = t >= B, on = !end && tn(t) > th; if (on && s === null) s = t; if (s !== null && (!on || t - s > L)) { const e = Math.min(B, t) + (on || end ? 0 : this.rnd(-2, 5)), l = e - s; if (l > 5) { const o = bow * l / 90 * this.rnd(.4, 1.3), s1 = s, P = v => { const x = s1 + l * v, d = u + o * 4 * v * (1 - v); return [x * ca - d * sa, x * sa + d * ca]; }, W = w * this.rnd(.75, 1.2); this.pen([P(0), P(.2), P(.4), P(.6), P(.8), P(1)], v => W * (.3 + 1.25 * clamp(tn(s1 + l * v))), { c, a: a * this.rnd(.75, 1), raw: true, tin: tn(s1 + 4) < .5 ? .5 : .06, tout: tn(e - 4) < .5 ? .5 : .06, wob: .28 }); } s = on ? t + this.rnd(1, 5) : null; } if (end) break; }
        }
      }
    };
    pass(ang, k); if (cross) pass(ang + this.rnd(58, 74), k * cross); return this;
  }
  /** buio che cresce lontano dalla luce, con un po' di rumore perché la mano non è un gradiente */
  falloff(b, from = .42, to = 1.05, dir = this.light) { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, e = Math.abs(dir[0]) * (b[2] - b[0]) / 2 + Math.abs(dir[1]) * (b[3] - b[1]) / 2 || 1, s = this.sd; return (x, y) => smooth(from, to, .5 - .5 * ((x - cx) * dir[0] + (y - cy) * dir[1]) / e + .1 * noise(x / 60 + s, y / 60)); }
  /** 4. luci a scalpello sui lati verso la luce */
  chisel(p, { w = 2.4, c = '#e6d9ca', a = .85, dir = this.light, min = .35, inset = 2.6, keep = .82, raw = false, len = [26, 130], closed = true } = {}) {
    let q = raw ? p : this.shape(p, closed); if (closed && area(q) < 0) q = [...q].reverse(); const n = q.length, on = [], nor = []; for (let i = 0; i < n; i++) { const A = q[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], B = q[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (B[1] - A[1]) / l, ny = -(B[0] - A[0]) / l; nor.push([nx, ny]); on.push(nx * dir[0] + ny * dir[1]); }
    let s0 = 0; if (closed) while (s0 < n && on[s0] > min) s0++; let run = [];
    const flush = () => { if (run.length > 2) { let i = 0; while (i < run.length - 2) { const L = this.rnd(...len); let d = 0, j = i; while (j < run.length - 1 && d < L) { d += Math.hypot(q[run[j + 1]][0] - q[run[j]][0], q[run[j + 1]][1] - q[run[j]][1]); j++; } if (this.r() < keep) { const seg = run.slice(i, j + 1), o = inset * this.rnd(.7, 1.35), f = clamp((on[seg[seg.length >> 1]] - min) / (1 - min) + .25); this.pen(seg.map(k => [q[k][0] - nor[k][0] * o, q[k][1] - nor[k][1] * o]), w * this.rnd(.6, 1.2) * f, { c, a: a * this.rnd(.7, 1), raw: true, tin: .3, tout: .45, wob: .25 }); } i = j + 1 + Math.floor(this.r() * 2); } } run = []; };
    for (let z = 0; z < n; z++) { const i = (s0 + z) % n; if (on[i] > min) run.push(i); else flush(); } flush(); return this;
  }
  /** un pezzo completo: lavatura, tratteggio in ombra, china, luce */
  part(p, m, { lw = 3.2, hat = .85, ha = 50, hg = 5.4, hw = 2.1, hi = .8, hiw = 2.4, cross = 0, tone = null, raw = false, line = m.k, ...o } = {}) {
    const q = raw ? p : this.shape(p); this.wash(q, m, { ...o, raw: true }); if (hat) this.hatch(q, { ang: ha, gap: hg, w: hw, c: m.k, k: hat, tone, raw: true, cross }); if (hi) this.chisel(q, { c: m.l, a: hi, w: hiw, raw: true }); if (lw) this.contour(q, lw, { c: line, raw: true }); return this;
  }
  /** pennellate asciutte: setole che lasciano buchi, tutte in un verso */
  dry(p, c, { n = 14, w = [6, 18], len = [50, 170], ang = 0, jit = 8, a = .3, raw = false } = {}) {
    const q = raw ? p : this.shape(p), b = bounds(q), t = this.tmp([b[0], b[1], b[2], b[3]]); if (!t) return this; trace(t.g, q); t.g.clip(); const g0 = this.g; this.g = t.g;
    for (let i = 0; i < n; i++) { const x = this.rnd(b[0], b[2]), y = this.rnd(b[1], b[3]), an = (ang + this.rnd(-jit, jit)) * DEG, L = this.rnd(...len) / 2, W = this.rnd(...w), dx = Math.cos(an), dy = Math.sin(an), hairs = Math.max(3, Math.round(W / 1.7)); for (let h = 0; h < hairs; h++) { const o = (h / (hairs - 1) - .5) * W, s = -L * this.rnd(.55, 1), e = L * this.rnd(.35, 1); if (this.r() < .18) continue; this.pen([[x + dx * s - dy * o, y + dy * s + dx * o], [x + dx * (s + e) / 2 - dy * o * 1.06, y + dy * (s + e) / 2 + dx * o * 1.06], [x + dx * e - dy * o, y + dy * e + dx * o]], this.rnd(.7, 1.9), { c, a: a * this.rnd(.35, 1), raw: true, tin: .06, tout: .5, wob: .3 }); } }
    this.g = g0; this.put(t); return this;
  }
  /** schizzi e puntini d'inchiostro */
  spots(b, n, { c = INK, r = [.5, 2.2], a = .7 } = {}) { const g = this.g; g.save(); g.fillStyle = c; for (let i = 0; i < n; i++) { const x = this.rnd(b[0], b[2]), y = this.rnd(b[1], b[3]), s = lerp(r[0], r[1], Math.pow(this.r(), 3)); g.globalAlpha = a * this.rnd(.4, 1); g.beginPath(); g.ellipse(x, y, s, s * this.rnd(.6, 1), this.rnd(0, 3), 0, TAU); g.fill(); } g.restore(); return this; }
  /** crepa: scende a scatti, si dirama, e su un lato prende luce */
  crack(x, y, ang, len, { w = 2.2, c = INK, l = null, a = .9, fork = .5 } = {}) { const p = [[x, y]]; let d = 0, an = ang; while (d < len) { const s = this.rnd(7, 20); an += this.rnd(-34, 34); an = lerp(an, ang, .4); x += Math.cos(an * DEG) * s; y += Math.sin(an * DEG) * s; p.push([x, y]); d += s; if (fork && d < len * .8 && this.r() < fork * .3) this.crack(x, y, an + this.pick([-1, 1]) * this.rnd(28, 60), (len - d) * .5, { w: w * .6, c, l: null, a, fork: fork * .5 }); } if (l) this.pen(p.map(([u, v]) => [u + w * .8, v + .6]), w * .6, { c: l, a: a * .45, tin: .05, tout: .6 }); return this.pen(p, w, { c, a, tin: .04, tout: .8 }); }
  /** alone morbido */
  glow(x, y, r, c, a = 1, sy = 1, op = 'source-over') { const g = this.g; g.save(); g.globalCompositeOperation = op; g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hex(c, a)); q.addColorStop(.35, hex(c, a * .48)); q.addColorStop(1, hex(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); return this; }
  flat(p, c, a = 1, raw = false) { const g = this.g; g.save(); g.globalAlpha *= a; trace(g, raw ? p : this.shape(p)); g.fillStyle = c; g.fill(); g.restore(); return this; }
  grad(p, x0, y0, x1, y1, stops, { op = 'source-over', raw = false } = {}) { const g = this.g, q = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) q.addColorStop(o, c); g.save(); g.globalCompositeOperation = op; trace(g, raw ? p : this.shape(p)); g.fillStyle = q; g.fill(); g.restore(); return this; }
  /** ombra sfumata di una forma, spostata: stacca un pezzo da quello che ha dietro */
  drop(p, dx = 6, dy = 8, a = .5, blur = 5, c = '#08070a') { const q = this.shape(p), b = bounds(q, blur * 3 + Math.max(Math.abs(dx), Math.abs(dy))), t = this.tmp(b); if (!t) return this; t.g.filter = `blur(${blur * this.k}px)`; t.g.translate(dx, dy); trace(t.g, q); t.g.fillStyle = c; t.g.fill(); this.put(t, a); return this; }
  hole(p, raw = false) { const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; trace(g, raw ? p : this.shape(p)); g.fill(); g.restore(); return this; }
  clip(p, fn, raw = false) { const g = this.g; g.save(); trace(g, raw ? p : this.shape(p)); g.clip(); fn(); g.restore(); return this; }
  /** lettere messe giù una a una: mai alla stessa altezza, mai alla stessa inclinazione */
  letters(s, x, y, size, c, { font = 'Barlow Condensed', weight = 600, style = '', align = 'center', gap = 0, jit = .035, rot = 0, a = 1 } = {}) {
    const g = this.g; g.save(); g.globalAlpha *= a; g.font = `${style} ${weight} ${size}px "${font}"`.trim(); g.fillStyle = c; g.textBaseline = 'middle'; g.textAlign = 'left'; const ws = [...s].map(ch => g.measureText(ch).width + gap), W = ws.reduce((p, v) => p + v, -gap); g.translate(...this.at(x, y)); g.rotate(rot * DEG); let u = align === 'center' ? -W / 2 : align === 'right' ? -W : 0;
    [...s].forEach((ch, i) => { g.save(); g.translate(u + ws[i] / 2, this.rnd(-1, 1) * size * jit); g.rotate(this.rnd(-1, 1) * jit * 1.4); g.fillText(ch, -ws[i] / 2 + gap / 2, 0); g.restore(); u += ws[i]; }); g.restore(); return this;
  }
  /** righe di testo finto: scarabocchi a mano dentro un rettangolo */
  scribble(x, y, w, rows, { gap = 9, lw = 1.3, c = '#3b3036', a = .8, amp = 1.7, last = .6 } = {}) { for (let i = 0; i < rows; i++) { const W = w * (i === rows - 1 ? last : this.rnd(.86, 1)); let u = 0; while (u < W - 4) { const l = Math.min(W - u, this.rnd(9, 30)), p = []; for (let t = 0; t <= l; t += 2.6) p.push([x + u + t, y + i * gap + this.rnd(-amp, amp)]); if (p.length > 1) this.pen(p, lw, { c, a: a * this.rnd(.7, 1), tin: .1, tout: .2, wob: .1 }); u += l + this.rnd(4, 8); } } return this; }

  // ---------------------------------------------------------------- finiture su tutto il pezzo
  over(fn) { const g = this.g; g.save(); g.globalCompositeOperation = 'source-atop'; fn(g); g.restore(); return this; }
  /** aria fra chi guarda e il pezzo: più è lontano, più i colori vanno verso la foschia */
  haze(c, k, k2 = k) { const [x0, y0, x1, y1] = this.area; return this.over(g => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, hex(c, k)); q.addColorStop(1, hex(c, k2)); g.fillStyle = q; g.fillRect(x0, y0, x1 - x0, y1 - y0); }); }
  /** luce o buio in un punto, solo dove c'è disegno */
  lit(x, y, r, c, a, sy = 1) { return this.over(() => this.glowAtop(x, y, r, c, a, sy)); }
  glowAtop(x, y, r, c, a, sy) { this.glow(x, y, r, c, a, sy, 'source-atop'); }
  blur(px) { const o = createCanvas(this.c.width, this.c.height), q = o.getContext('2d'); q.filter = `blur(${px * this.k}px)`; q.drawImage(this.c, 0, 0); const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.drawImage(o, 0, 0); g.restore(); free(o); return this; }
  /** incolla un altro foglio */
  paste(s, x = 0, y = 0, { k = 1, r = 0, sx = 1, a = 1 } = {}) { const g = this.g; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(r * DEG); g.scale(k * sx, k); g.drawImage(s.c, s.area[0], s.area[1], s.c.width / s.k, s.c.height / s.k); g.restore(); return this; }
  /** ritaglia i margini vuoti: { c, ax, ay } con l'appoggio in pixel */
  trim(pad = 2) {
    const W = this.c.width, H = this.c.height, d = this.g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) if (d[i] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error('foglio vuoto'); x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad); const c = createCanvas(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(this.c, -x0, -y0); return { c, ax: -this.area[0] * this.k - x0, ay: -this.area[1] * this.k - y0, k: this.k };
  }
}
export { createCanvas, loadImage };
