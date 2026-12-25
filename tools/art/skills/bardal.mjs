/** Corda, amaca, asciugamano, pareti di vetro e tabellone del campo da padel. */
import { circle, hex, rect } from '../ink.mjs';
const L = [-.75, -.66], F = (n, w = 700, f = 'Barlow Condensed') => `${w} ${n}px "${f}"`;
export default {
  // la pallina: feltro giallo con il pelo che si vede in controluce, cucitura chiara
  ball: [60, 60, 30, 30, (k, x, y) => {
    const c = circle(x, y, 17, 22, 1), g = k.g; k.poly(circle(x, y, 19.4, 22, 1), '#17151a'); k.poly(c, '#d3d86c'); k.grad(c, x - 13, y - 14, x + 13, y + 15, [[0, hex('#f8f7c8', .95)], [.42, hex('#d3d86c', 0)], [1, hex('#5f6f34', .95)]]);
    g.save(); k.path(c); g.clip(); for (let i = 0; i < 70; i++) { const a = k.rnd(0, 6.28), r = k.rnd(2, 17), u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; k.line([[u, v], [u + k.rnd(-3, 3), v + k.rnd(1, 4)]], u + v < x + y ? '#fbfadc' : '#4d5b2a', 1, .4); } g.restore();
    k.stroke([[x - 14, y - 11], [x - 6, y - 5], [x - 3, y + 4], [x - 6, y + 15]], '#fbfae4', 3.4, 1, .2); k.stroke([[x + 9, y - 15], [x + 6, y - 6], [x + 9, y + 3], [x + 16, y + 6]], '#fbfae4', 3.2, .95, .2); k.rim(c, { dir: L, w: 3.4, color: '#fffef0' });
  }, 2.4],
  // amaca: il corpo ci finisce dentro; l'origine è a metà della conca
  hammock: [330, 120, 165, 60, (k, x, y) => {
    const top = [], low = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = x - 140 + 280 * t; top.push([u, y - 26 + 34 * Math.sin(t * Math.PI)]); low.push([u, y - 22 + 72 * Math.sin(t * Math.PI)]); }
    const p = [...top, ...low.reverse()]; k.poly(p, '#8a5a3c'); k.grad(p, 0, y - 20, 0, y + 50, [[0, hex('#e0b27a', .55)], [1, hex('#2b1a14', .7)]]);
    for (let i = 1; i < 9; i++) { const t = i / 9, a = x - 140 + 280 * t, s = Math.sin(t * Math.PI), q = [[a - 8, y - 26 + 34 * s], [a + 5, y - 26 + 34 * s], [a + 7, y - 22 + 72 * s], [a - 6, y - 22 + 72 * s]]; if (i % 2) k.poly(q, '#dbe07a', { alpha: .32 }); }
    k.rim(p, { dir: [0, -1], w: 6, color: '#f6e2ae' }); for (const s of [-1, 1]) { const e = [x + s * 160, y - 40]; for (let i = 0; i < 5; i++) k.line([[x + s * (140 - i * 4), y - 24 + i * 5], e], '#cfc4b8', 2.4, .9); k.poly(circle(e[0], e[1], 6, 10), '#746c73'); }
  }, 1.6],
  net: [70, 330, 35, 322, (k, x, y) => {   // palo con lampione, regge l'amaca e fa da bordo al campo
    const p = [[x - 7, y], [x - 6, y - 262], [x + 6, y - 262], [x + 7, y]]; k.poly(p, '#37323a'); k.rim(p, { dir: L, w: 4 }); const b = [[x - 22, y + 4], [x - 17, y - 12], [x + 17, y - 12], [x + 22, y + 4]]; k.poly(b, '#2b2730'); k.rim(b, { dir: L, w: 4 }); const c = [[x - 13, y - 262], [x - 16, y - 298], [x, y - 314], [x + 16, y - 298], [x + 13, y - 262]]; k.poly(c, '#2b2730'); k.poly([[x - 9, y - 266], [x - 11, y - 294], [x + 11, y - 294], [x + 9, y - 266]], '#f0c27a'); k.rim(c, { dir: L, w: 3.4 });
  }, 1.6],
  hat: [104, 60, 52, 34, (k, x, y) => { const b = [[x - 48, y + 6], [x - 20, y - 4], [x + 20, y - 4], [x + 48, y + 6], [x + 22, y + 16], [x - 22, y + 16]]; k.poly(b, '#c79a55'); k.rim(b, { dir: [0, -1], w: 5, color: '#fff0c0' }); const t = [[x - 21, y + 1], [x - 15, y - 25], [x + 13, y - 27], [x + 21, y + 1]]; k.poly(t, '#d9b06a'); k.rim(t, { dir: L, w: 5, color: '#fff0c0' }); k.poly([[x - 21, y + 2], [x - 20, y - 5], [x + 20, y - 5], [x + 21, y + 2]], '#7a3a38'); }, 2],
  // l'asciugamano da campo: fa da cappa
  towel: [150, 190, 16, 12, (k, x, y) => { const p = [[x, y], [x + 60, y + 6], [x + 118, y - 2], [x + 112, y + 60], [x + 124, y + 128], [x + 92, y + 166], [x + 60, y + 150], [x + 30, y + 170], [x + 6, y + 140], [x + 12, y + 70]]; k.poly(p, '#9c3f38'); k.grad(p, x, 0, x + 120, 0, [[0, hex('#d06a52', .5)], [.5, hex('#9c3f38', 0)], [1, hex('#2b1012', .7)]]); for (const [a, b] of [[34, 10], [70, 8], [98, 4]]) k.stroke([[x + a, y + b], [x + a - 6, y + 70], [x + a + 2, y + 150]], '#5a2424', 4, .55, .3); const s = [[x + 8, y + 112], [x + 118, y + 100], [x + 121, y + 116], [x + 7, y + 128]]; k.poly(s, '#dbe07a', { alpha: .85 }); k.rim(p, { dir: L, w: 5, color: '#f3c0a0' }); }, 1.7],
  // vetro di fondo del campo
  glass: [150, 470, 75, 462, (k, x, y) => { const p = [[x - 52, y], [x - 44, y - 438], [x + 44, y - 446], [x + 52, y]]; k.poly(p, '#a8c0bc', { alpha: .16 }); for (const [a, b, al] of [[-30, 20, .2], [6, 12, .14]]) k.poly([[x + a - 18, y - 6], [x + a + 30, y - 436], [x + a + 30 + b, y - 436], [x + a - 18 + b, y - 6]], '#f0f4ea', { alpha: al }); const f = 6; for (const q of [[[x - 52 - f, y + 4], [x - 44 - f, y - 442], [x - 44 + f, y - 442], [x - 52 + f, y + 4]], [[x + 52 - f, y + 4], [x + 44 - f, y - 450], [x + 44 + f, y - 450], [x + 52 + f, y + 4]], [[x - 52, y - 436], [x - 52, y - 450], [x + 52, y - 456], [x + 52, y - 442]]]) { k.poly(q, '#37323a'); k.rim(q, { dir: L, w: 3 }); } for (const h of [90, 330]) for (const s of [-1, 1]) k.poly(circle(x + s * 40, y - h, 5, 9), '#d9a85c'); }, 1.4],
  // tabellone
  board: [330, 150, 165, 20, (k, x, y) => { for (const s of [-1, 1]) k.line([[x + s * 110, y - 20], [x + s * 110, y + 8]], '#746c73', 5); const p = [[x - 150, y + 6], [x + 150, y + 2], [x + 154, y + 112], [x - 154, y + 116]]; k.poly(p, '#1f1c22'); k.grad(p, 0, y, 0, y + 116, [[0, hex('#4a434d', .6)], [1, hex('#1f1c22', 0)]]); k.rim(p, { dir: L, w: 5 }); k.poly(rect(x - 140, y + 16, 280, 84), '#121014'); for (let i = 0; i < 12; i++) k.poly(circle(x - 137 + i * 25, y + 10, 2.4, 8), i % 2 ? '#d9a85c' : '#746c73'); }, 1.6],
};
