import type { Graphics } from 'pixi.js';
import { TAU } from '../../engine/math';

/** Tratti per i quadranti: sagome piene e spigolose dentro un cerchio di raggio 40, crema più il colore del personaggio. */
export const CREAM = 0xe6dacd, DIM = 0x91888a, INK = 0x17151a, GOLD = 0xd9a85c, WINE = 0xa4483c;
type P = [number, number];
export const F = (g: Graphics, p: P[], c = CREAM, a = 1) => g.poly(p.flat()).fill({ color: c, alpha: a });
export const L = (g: Graphics, p: P[], w = 5, c = CREAM, a = 1) => { g.moveTo(...p[0]); for (const q of p.slice(1)) g.lineTo(...q); return g.stroke({ color: c, width: w, alpha: a, cap: 'round', join: 'round' }); };
export const O = (g: Graphics, x: number, y: number, r: number, w = 0, c = CREAM, a = 1) => w ? g.circle(x, y, r).stroke({ color: c, width: w, alpha: a }) : g.circle(x, y, r).fill({ color: c, alpha: a });
/** arco: angoli in gradi, 0 = destra, 90 = in basso */
export const A = (g: Graphics, x: number, y: number, r: number, a0: number, a1: number, w = 5, c = CREAM, a = 1) => { const n = 20, p: P[] = []; for (let i = 0; i <= n; i++) { const t = (a0 + (a1 - a0) * i / n) * TAU / 360; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return L(g, p, w, c, a); };
/** punta di freccia in (x, y) nel verso ang (gradi) */
export const tip = (g: Graphics, x: number, y: number, ang: number, s = 12, c = CREAM) => { const t = ang * TAU / 360, r = (u: number, v: number): P => [x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v]; return F(g, [r(s, 0), r(-s * .6, -s * .85), r(-s * .25, 0), r(-s * .6, s * .85)], c); };
/** guantone da boxe visto di fianco: polsino, pugno, e il pollice staccato da una cucitura */
export const glove = (g: Graphics, x: number, y: number, k = 1, d = 1, c = CREAM, cuff = WINE) => { const T = (q: P[]) => q.map(([a, b]): P => [x + a * k * d, y + b * k]); F(g, T([[-33, -3], [-23, -10], [-13, 12], [-25, 19]]), cuff); F(g, T([[-19, -8], [-14, -20], [-3, -27], [8, -25], [12, -18], [21, -15], [27, -4], [25, 9], [16, 18], [0, 20], [-11, 15]]), c); return L(g, T([[15, -15], [6, -10], [-5, -8], [-11, -1]]), 3.4 * k, INK); };
export const star = (g: Graphics, x: number, y: number, r: number, n = 8, c = GOLD, inner = .45) => g.star(x, y, n, r, r * inner).fill(c);
export const bolt = (g: Graphics, x: number, y: number, k = 1, c = GOLD) => F(g, ([[8, -30], [-16, 4], [-2, 3], [-8, 30], [18, -8], [3, -6]] as P[]).map(([a, b]): P => [x + a * k, y + b * k]), c);
export const page = (g: Graphics, x: number, y: number, w: number, h: number, rot = 0, c = CREAM) => { const t = rot * TAU / 360, r = (u: number, v: number): P => [x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v]; F(g, [r(-w / 2, -h / 2), r(w / 2, -h / 2), r(w / 2, h / 2), r(-w / 2, h / 2)], c); for (let i = 0; i < 3; i++) L(g, [r(-w * .3, -h * .24 + i * h * .22), r(w * (i === 2 ? .05 : .3), -h * .24 + i * h * .22)], 3, INK, .7); };
export const zed = (g: Graphics, x: number, y: number, s: number, c = CREAM, w = 5) => L(g, [[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], w, c);
