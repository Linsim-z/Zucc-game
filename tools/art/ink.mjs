/**
 * INCHIOSTRO — piccola libreria per disegnare gli ambienti nello stesso stile dei personaggi:
 * masse scure e spigolose, toni piatti, pennellate asciutte e una luce di taglio color crema.
 * Le forme sono poligoni [[x,y],...]; le coordinate sono in pixel di gioco (altezza schermo = 1080).
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** un disegno proprio in art/override/<cartella>/<nome>.png (o .webp, .jpg) prende il posto di quello generato */
const OVERRIDE = fileURLToPath(new URL('../../art/override/', import.meta.url));
const own = path => ['png', 'webp', 'jpg'].map(e => join(OVERRIDE, basename(dirname(path)), basename(path, '.webp') + '.' + e)).find(f => existsSync(f));

export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const C = {
  ink: '#100f12', deep: '#17151a', night: '#1f1c22', coal: '#2a262d', slate: '#37323a', stone: '#47414a', fog1: '#5b545d', fog2: '#746c73', fog3: '#91888a', pale: '#b3a9a4', milk: '#cfc4ba', cream: '#dfd2c7',
  gold: '#d9a85c', goldD: '#8a6636', lamp: '#f6d69c', wine: '#4a2a30', wineL: '#6d3d40', wineD: '#2f1b21', rust: '#8a4a38', teal: '#58716f',
};
export const hex = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = s => Math.round(lerp(A >> s & 255, B >> s & 255, t)); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ forme
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const move = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
export const flipX = (p, cx) => p.map(([x, y]) => [2 * cx - x, y]).reverse();
export const scaleP = (p, cx, cy, sx, sy = sx) => p.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
/** arco gotico a sesto acuto: x centro, y base, w larghezza, h altezza totale, k acutezza (1 = equilatero) */
export function arch(cx, y, w, h, k = 1.15, n = 14) {
  const r = w * k, rise = Math.sqrt(r * r - (r - w / 2) ** 2), s = Math.min(1, (h * .92) / rise), top = y - h, spring = top + rise * s, L = cx - w / 2, R = cx + w / 2, p = [[L, y]];
  const a0 = Math.PI, a1 = Math.PI + Math.acos((r - w / 2) / r);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([L + r + Math.cos(a) * r, spring + Math.sin(a) * r * s]); }
  for (let i = n - 1; i >= 0; i--) { const a = lerp(a0, a1, i / n); p.push([R - r - Math.cos(a) * r, spring + Math.sin(a) * r * s]); }
  p.push([R, y]); return p;
}
export const circle = (x, y, r, n = 40, sy = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r * sy]);
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;

export class Ink {
  constructor(w, h, { scale = 1, seed = 1, bg = null } = {}) {
    this.w = w; this.h = h; this.k = scale; this.c = createCanvas(Math.ceil(w * scale), Math.ceil(h * scale)); this.g = this.c.getContext('2d'); this.g.scale(scale, scale); this.r = rng(seed); this.g.lineJoin = 'miter'; this.g.miterLimit = 3;
    if (bg) { this.g.fillStyle = bg; this.g.fillRect(0, 0, w, h); }
  }
  rnd(a = 0, b = 1) { return a + this.r() * (b - a); }
  path(p, close = true) { const g = this.g; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); }
  /** bordo appena irregolare, come tagliato a mano */
  rough(p, a = .9, step = 46) {
    const o = [];
    p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], d = Math.hypot(u - x, v - y), n = Math.max(1, Math.round(d / step)); for (let j = 0; j < n; j++) { const t = j / n, q = j ? a : a * .5; o.push([lerp(x, u, t) + this.rnd(-q, q), lerp(y, v, t) + this.rnd(-q, q)]); } });
    return o;
  }
  poly(p, fill, { wob = .8, alpha = 1 } = {}) { const g = this.g; g.save(); g.globalAlpha *= alpha; this.path(wob ? this.rough(p, wob) : p); g.fillStyle = fill; g.fill(); g.restore(); return this; }
  hole(p) { const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; this.path(p); g.fillStyle = '#000'; g.fill(); g.restore(); return this; }
  clip(p, fn) { const g = this.g; g.save(); this.path(p); g.clip(); fn(); g.restore(); return this; }
  line(p, color, w = 2, alpha = 1) { const g = this.g; g.save(); g.globalAlpha *= alpha; this.path(p, false); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.restore(); return this; }
  /** tratto a pennello: si assottiglia alle estremità */
  stroke(p, color, w = 3, alpha = 1, taper = 1) {
    const L = [], R = []; const n = p.length;
    p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, t = i / (n - 1), k = w / 2 * lerp(1, Math.pow(Math.sin(Math.PI * clamp(t, .02, .98)), .7), taper) * (.85 + .3 * this.r()); L.push([x - dy / d * k, y + dx / d * k]); R.unshift([x + dy / d * k, y - dx / d * k]); });
    return this.poly([...L, ...R], color, { wob: 0, alpha });
  }
  /** luce di taglio: illumina i lati rivolti verso `dir`, come sui personaggi */
  rim(p, { dir = [-.7, -.7], w = 4, color = C.cream, alpha = 1, min = .3 } = {}) {
    if (area(p) < 0) p = [...p].reverse(); const n = p.length, d = Math.hypot(...dir), q = p.map(([x, y], i) => { const [u, v] = p[(i + 1) % n], l = Math.hypot(u - x, v - y) || 1, nx = (v - y) / l, ny = -(u - x) / l; return Math.max(0, (nx * dir[0] + ny * dir[1]) / d - min) / (1 - min); });
    const at = i => { // spessore e verso interno al vertice i
      const a = (i - 1 + n) % n, [x0, y0] = p[a], [x1, y1] = p[i], [x2, y2] = p[(i + 1) % n]; const l1 = Math.hypot(x1 - x0, y1 - y0) || 1, l2 = Math.hypot(x2 - x1, y2 - y1) || 1; let nx = -(y1 - y0) / l1 - (y2 - y1) / l2, ny = (x1 - x0) / l1 + (x2 - x1) / l2; const l = Math.hypot(nx, ny) || 1; const k = Math.min(q[a], q[i]) * .9 + Math.max(q[a], q[i]) * .1; return [x1 + nx / l * w * k, y1 + ny / l * w * k]; };
    const g = this.g; g.save(); this.path(p); g.clip(); g.globalAlpha *= alpha; g.fillStyle = color;
    for (let i = 0; i < n; i++) if (q[i] > .02) { const [x, y] = p[i], [u, v] = p[(i + 1) % n], l = Math.hypot(u - x, v - y) || 1, ix = -(v - y) / l, iy = (u - x) / l, k = w * q[i], a = at(i), b = at((i + 1) % n), m = [(x + u) / 2 + ix * k, (y + v) / 2 + iy * k]; this.path([[x - ix, y - iy], [u - ix, v - iy], b, m, a]); g.fill(); }
    g.restore(); return this;
  }
  /** sfumatura lineare o radiale dentro una forma */
  grad(p, x0, y0, x1, y1, stops, alpha = 1, op = 'source-over') { const g = this.g, q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.save(); g.globalAlpha *= alpha; g.globalCompositeOperation = op; this.path(p); g.fillStyle = q; g.fill(); g.restore(); return this; }
  glow(x, y, r, color, alpha = 1, sy = 1, op = 'source-over') { const g = this.g; g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hex(color, alpha)); q.addColorStop(.35, hex(color, alpha * .5)); q.addColorStop(1, hex(color, 0)); g.globalCompositeOperation = op; g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); return this; }
  /** pennellate asciutte e parallele: danno materia alle superfici piatte */
  brush(p, color, { n = 60, len = [60, 200], w = [2, 10], ang = Math.PI / 2, jit = .12, alpha = .1 } = {}) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return this.clip(p, () => { for (let i = 0; i < n; i++) { const x = this.rnd(x0, x1), y = this.rnd(y0, y1), a = ang + this.rnd(-jit, jit), l = this.rnd(...len) / 2, k = this.rnd(...w), dx = Math.cos(a), dy = Math.sin(a); this.stroke([[x - dx * l, y - dy * l], [x - dx * l * .3, y - dy * l * .3], [x + dx * l * .4, y + dy * l * .4], [x + dx * l, y + dy * l]], color, k, alpha * this.rnd(.4, 1)); } });
  }
  /** corsi di pietra: poche linee interrotte, non un muro di mattoni */
  stones(p, color, { rowH = 46, bw = [80, 170], alpha = .25, keep = .5, w = 2 } = {}) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return this.clip(p, () => { for (let y = y0 + this.rnd(0, rowH); y < y1; y += rowH) { let x = x0 - this.rnd(0, 100); while (x < x1) { const l = this.rnd(...bw); if (this.r() < keep) this.stroke([[x, y + this.rnd(-1, 1)], [x + l * .5, y + this.rnd(-1, 1)], [x + l, y]], color, w, alpha * this.rnd(.5, 1)); if (this.r() < keep * .8) this.stroke([[x + l, y], [x + l + this.rnd(-1, 1), y + rowH * .5], [x + l, y + rowH]], color, w, alpha * this.rnd(.4, .9)); x += l; } } });
  }
  blur(px) { const o = createCanvas(this.c.width, this.c.height), q = o.getContext('2d'); q.filter = `blur(${px * this.k}px)`; q.drawImage(this.c, 0, 0); this.g.save(); this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.c.width, this.c.height); this.g.drawImage(o, 0, 0); this.g.restore(); return this; }
  text(s, x, y, font, color, { alpha = 1, align = 'center', rot = 0, spacing = 0 } = {}) { const g = this.g; g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; if (spacing) g.letterSpacing = spacing + 'px'; g.fillText(s, 0, 0); g.restore(); return this; }
  /** salva; se l'immagine è più larga di `max` la divide in fette (limite delle texture) */
  async save(path, { q = 88, max = 2048 } = {}) {
    const mine = own(path); if (mine) { const im = await loadImage(mine), g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.c.width, this.c.height); g.drawImage(im, 0, 0, this.c.width, this.c.height); g.restore(); console.log(`  ${basename(path)}: uso il disegno in ${mine.slice(OVERRIDE.length - 13)} (${im.width}×${im.height}, previsto ${this.c.width}×${this.c.height})`); }
    mkdirSync(dirname(path), { recursive: true }); const W = this.c.width, H = this.c.height, n = Math.ceil(W / max), out = [];
    for (let i = 0; i < n; i++) { const x = i * max, w = Math.min(max, W - x); let c = this.c; if (n > 1) { c = createCanvas(w, H); c.getContext('2d').drawImage(this.c, x, 0, w, H, 0, 0, w, H); } const f = n > 1 ? path.replace('.webp', `-${i}.webp`) : path, buf = await c.encode('webp', q); writeFileSync(f, buf); out.push([f.split('/').pop(), w, H, Math.round(buf.length / 1024) + 'KB']); }
    return out;
  }
}
