/** Il misirizzi della sala formazione: manichino in giacca e cravatta che torna sempre in piedi. */
import { C, circle, hex, lerp, rect } from '../ink.mjs';

const L = [-.75, -.66], SANS = 'Barlow Condensed', JACKET = '#3d3842', DARK = '#26222a';
/** profilo da birillo: metà larghezza a ogni altezza */
const PROFILE = [[0, 34], [6, 52], [16, 61], [30, 64], [46, 61], [62, 55], [78, 51], [94, 51], [110, 52], [122, 48], [131, 36], [137, 22]];
const half = h => { for (let i = 1; i < PROFILE.length; i++) if (h <= PROFILE[i][0]) { const [a, u] = PROFILE[i - 1], [b, v] = PROFILE[i]; return lerp(u, v, (h - a) / (b - a)); } return 20; };
const slice = (x, y, h0, h1, step = 6) => { const l = [], r = []; for (let h = h0; h <= h1 + .1; h += step) { const w = half(Math.min(h, h1)); l.push([x - w, y - Math.min(h, h1)]); r.unshift([x + w, y - Math.min(h, h1)]); } return [...l, ...r].reverse(); };
const CUT = 76;

function low(k, x, y) {
  const p = slice(x, y, 0, CUT); k.poly(p, DARK); k.grad(p, x - 64, 0, x + 64, 0, [[0, hex('#6b5f66', .55)], [.35, hex('#2b2730', 0)], [1, hex('#0d0c0f', .6)]]);
  const jacket = slice(x, y, 40, CUT); k.poly(jacket, JACKET); k.brush(jacket, '#1d1a21', { n: 12, len: [20, 40], w: [2, 7], alpha: .4 });
  k.poly([[x - 63, y - 42], [x - 20, y - 36], [x + 20, y - 36], [x + 63, y - 42], [x + 63, y - 34], [x + 20, y - 27], [x - 20, y - 27], [x - 63, y - 34]], '#8a6636'); k.stroke([[x - 62, y - 41], [x - 20, y - 35.5], [x + 20, y - 35.5]], '#f0d4a0', 2.6, .9, .2);
  k.poly([[x - 5, y - CUT], [x + 7, y - CUT], [x + 16, y - 40], [x - 12, y - 39]], DARK); k.stroke([[x + 1, y - CUT], [x + 2, y - 60], [x + 2, y - 40]], '#17151a', 2, .9, .1); k.poly(circle(x + 8, y - 62, 3.6, 10), '#d9a85c', { wob: 0 });
  k.poly(rect(x - 30, y - 24, 60, 17), '#cfc4ba'); k.rim(rect(x - 30, y - 24, 60, 17), { dir: L, w: 2, color: '#fff3e0' });
  k.rim(p, { dir: L, w: 7, color: C.cream, alpha: .9 });
}
function top(k, x, y) {                          // dal taglio in su: y resta la terra
  const p = slice(x, y, CUT, 137); k.poly(p, JACKET); k.grad(p, x - 52, 0, x + 52, 0, [[0, hex('#7a6d74', .5)], [.4, hex(JACKET, 0)], [1, hex('#0d0c0f', .55)]]); k.brush(p, '#1d1a21', { n: 16, len: [20, 60], w: [2, 7], alpha: .35 });
  const shirt = [[x - 15, y - 137], [x + 17, y - 137], [x + 7, y - 92], [x + 1, y - CUT], [x - 4, y - 92]]; k.poly(shirt, '#d8ccbd');
  for (const s of [-1, 1]) { const lap = [[x + s * 15, y - 137], [x + s * 33, y - 130], [x + s * 27, y - 106], [x + s * 20, y - 104], [x + 2, y - CUT], [x + s * 5, y - 98]]; k.poly(lap, '#4d4652'); if (s < 0) k.rim([...lap].reverse(), { dir: L, w: 3, color: C.cream, alpha: .8 }); else k.stroke([[x + 16, y - 136], [x + 6, y - 98], [x + 2, y - CUT]], '#b3a9a4', 2, .6, .2); }
  const knot = [[x - 6, y - 135], [x + 8, y - 135], [x + 5, y - 124], [x - 3, y - 124]], tie = [[x - 3, y - 124], [x + 5, y - 124], [x + 10, y - 96], [x + 1, y - 84], [x - 7, y - 96]]; k.poly(tie, '#7a3a38'); k.poly(knot, '#92483f'); k.rim(tie, { dir: L, w: 2.6, color: '#d99a86' }); k.rim(knot, { dir: L, w: 2.4, color: '#e6b09a' });
  k.poly([[x - 40, y - 112], [x - 24, y - 114], [x - 25, y - 102], [x - 39, y - 100]], '#2b2730'); k.poly([[x - 37, y - 113], [x - 32, y - 121], [x - 26, y - 114]], '#d8ccbd');
  k.rim(p, { dir: L, w: 6, color: C.cream, alpha: .95 });
}
function head(k, x, y) {                         // origine: il collo
  const h = [[x - 20, y + 5], [x - 30, y - 10], [x - 33, y - 32], [x - 25, y - 53], [x - 6, y - 62], [x + 15, y - 60], [x + 30, y - 45], [x + 34, y - 24], [x + 28, y - 6], [x + 18, y + 5]];
  k.poly(h, '#7d6c60'); k.grad(h, x - 34, 0, x + 34, 0, [[0, hex('#b39c88', .6)], [.4, hex('#7d6c60', 0)], [1, hex('#2b2226', .65)]]); k.brush(h, '#4a3d38', { n: 24, len: [12, 40], w: [1, 3], ang: 1.2, jit: .5, alpha: .35 });
  for (let i = 0; i < 6; i++) k.stroke([[x - 14 + i * 5, y - 60 + i * .6], [x - 11 + i * 5, y - 55], [x - 13 + i * 5, y - 51]], '#2b2226', 2, .8); k.stroke([[x - 18, y - 57], [x, y - 57], [x + 18, y - 53]], '#2b2226', 2, .7, .3);
  k.rim(h, { dir: L, w: 5, color: C.cream, alpha: .95 }); k.stroke([[x - 20, y + 3], [x, y + 7], [x + 18, y + 3]], '#3a2f2d', 6, 1, .2);
}
const note = (k, x, y, col = '#dcc27c') => { const p = [[x - 27, y - 25], [x + 25, y - 28], [x + 27, y + 21], [x + 14, y + 27], [x - 25, y + 26]]; k.poly(p.map(([a, b]) => [a + 2, b + 3]), '#17151a', { alpha: .45 }); k.poly(p, col); k.grad(p, 0, y - 28, 0, y + 27, [[0, hex('#8a6a34', .35)], [.25, hex('#dcc27c', 0)], [1, hex('#fff0c0', .3)]]); k.poly([[x + 27, y + 21], [x + 14, y + 27], [x + 16, y + 15]], '#b3935a'); };
const N = '#2a2329';
const ln = (k, p, w = 4.4) => k.stroke(p, N, w, 1, .35), dot = (k, x, y, r = 4.2) => k.poly(circle(x, y, r, 10), N);
const FACES = {
  calm: (k, x, y) => { dot(k, x - 10, y - 5); dot(k, x + 11, y - 6); ln(k, [[x - 9, y + 11], [x, y + 13], [x + 10, y + 10]]); },
  angry: (k, x, y) => { dot(k, x - 10, y - 3); dot(k, x + 11, y - 4); ln(k, [[x - 19, y - 15], [x - 11, y - 11], [x - 4, y - 7]]); ln(k, [[x + 20, y - 16], [x + 12, y - 12], [x + 5, y - 8]]); ln(k, [[x - 10, y + 14], [x + 1, y + 9], [x + 11, y + 13]]); },
  hit: (k, x, y) => { for (const [a, s] of [[-11, 1], [12, -1]]) { ln(k, [[x + a - 6 * s, y - 12], [x + a, y - 7], [x + a + 5 * s, y - 5]]); ln(k, [[x + a + 5 * s, y - 5], [x + a, y - 2], [x + a - 6 * s, y + 2]]); } k.poly(circle(x + 1, y + 12, 6.5, 12, 1.2), N); },
  dizzy: (k, x, y) => { for (const a of [-11, 12]) { const s = []; for (let i = 0; i < 22; i++) { const t = i / 21, r = 1 + 8 * t, q = t * 12; s.push([x + a + Math.cos(q) * r, y - 5 + Math.sin(q) * r]); } k.line(s, N, 2.6); } ln(k, [[x - 11, y + 13], [x - 5, y + 9], [x + 1, y + 14], [x + 7, y + 9], [x + 12, y + 13]], 4); },
  sleep: (k, x, y) => { for (const a of [-11, 11]) ln(k, [[x + a - 7, y - 6], [x + a, y - 1], [x + a + 7, y - 6]]); k.poly(circle(x + 1, y + 12, 4.6, 12), N); },
  dance: (k, x, y) => { for (const a of [-11, 12]) ln(k, [[x + a - 7, y - 2], [x + a, y - 10], [x + a + 7, y - 2]]); const m = [[x - 11, y + 7], [x + 13, y + 6], [x + 6, y + 18], [x - 4, y + 18]]; k.poly(m, N); k.poly([[x - 7, y + 8], [x + 9, y + 7], [x + 8, y + 10], [x - 6, y + 11]], '#f3eadc', { wob: 0 }); },
  mute: (k, x, y) => { for (const a of [-10, 11]) { k.poly(circle(x + a, y - 6, 6.5, 14), N); k.poly(circle(x + a, y - 6, 3.6, 12), '#f3eadc', { wob: 0 }); } ln(k, [[x - 13, y + 12], [x, y + 12], [x + 14, y + 11]], 3.6); for (let i = 0; i < 5; i++) ln(k, [[x - 10 + i * 5.4, y + 7], [x - 9 + i * 5.4, y + 12], [x - 10 + i * 5.4, y + 17]], 2.8); },
  drunk: (k, x, y) => { ln(k, [[x - 18, y - 8], [x - 11, y - 7], [x - 4, y - 8]]); dot(k, x - 11, y - 3, 3.6); ln(k, [[x + 5, y - 4], [x + 12, y - 9], [x + 19, y - 4]]); for (const a of [-17, 19]) k.poly(circle(x + a, y + 6, 6, 12, .7), '#b0503f', { alpha: .6 }); ln(k, [[x - 9, y + 11], [x - 2, y + 15], [x + 5, y + 12], [x + 12, y + 7]]); },
  lure: (k, x, y) => { for (const a of [-7, 14]) { k.poly(circle(x + a, y - 7, 7.5, 14), N); k.poly(circle(x + a, y - 7, 5.4, 12), '#f3eadc', { wob: 0 }); dot(k, x + a + 2.6, y - 7, 2.8); } k.poly(circle(x + 5, y + 13, 4, 12), N); },
  ko: (k, x, y) => { for (const a of [-11, 12]) { ln(k, [[x + a - 6, y - 12], [x + a, y - 6], [x + a + 6, y]]); ln(k, [[x + a + 6, y - 12], [x + a, y - 6], [x + a - 6, y]]); } ln(k, [[x - 10, y + 14], [x, y + 10], [x + 11, y + 14]]); k.poly([[x + 3, y + 12], [x + 10, y + 13], [x + 9, y + 22], [x + 4, y + 21]], '#b0503f'); },
  love: (k, x, y) => { for (const a of [-11, 12]) k.poly([[x + a, y + 3], [x + a - 8, y - 6], [x + a - 5, y - 12], [x + a, y - 8], [x + a + 5, y - 12], [x + a + 8, y - 6]], '#a4483c'); ln(k, [[x - 8, y + 11], [x + 1, y + 16], [x + 10, y + 10]]); },
};
const plate = s => (k, x, y) => k.text(s, x, y, `700 ${s.length > 7 ? 13 : 15}px ${SANS}`, '#2a262d', { spacing: .6 });
const ball = (k, x, y) => { const p = [[x - 15, y - 6], [x - 9, y - 15], [x + 4, y - 16], [x + 14, y - 9], [x + 16, y + 4], [x + 8, y + 14], [x - 6, y + 15], [x - 15, y + 7]]; k.poly(p, '#cfc4ba'); k.poly([[x - 9, y - 15], [x + 1, y - 4], [x - 15, y - 6]], '#a89d99'); k.poly([[x + 1, y - 4], [x + 14, y - 9], [x + 16, y + 4], [x + 5, y + 5]], '#b3a9a4'); k.poly([[x + 5, y + 5], [x + 8, y + 14], [x - 6, y + 15], [x - 4, y + 4]], '#8d8386'); k.rim(p, { dir: L, w: 3, color: '#fff3e0' }); };
export default {
  low: [150, 96, 75, 88, low, 2], top: [130, 160, 65, 150, top, 2], head: [90, 84, 45, 72, head, 2],
  ...Object.fromEntries(Object.entries(FACES).map(([n, f]) => ['face-' + n, [70, 70, 35, 35, (k, x, y) => { note(k, x, y, n === 'angry' ? '#d8a878' : n === 'sleep' ? '#a9b3b0' : undefined); f(k, x, y); }, 2]])),
  'plate-1': [70, 24, 35, 12, plate('SCADENZA'), 2], 'plate-2': [70, 24, 35, 12, plate('PROROGA'), 2], 'plate-3': [70, 24, 35, 12, plate('BOZZA'), 2], 'plate-4': [70, 24, 35, 12, plate('URGENZA'), 2], 'plate-5': [70, 24, 35, 12, plate('LUNEDÌ'), 2],
  ball: [44, 44, 22, 22, ball, 2],
  // sezione del taglio: imbottitura di trucioli e monetine
  cut: [120, 40, 60, 20, (k, x, y) => { const e = circle(x, y, 50, 30, .22); k.poly(e, '#b08a5a'); k.brush(e, '#e0bd8a', { n: 40, len: [4, 12], w: [1, 3], ang: 0, jit: 1.5, alpha: .8 }); for (const [a, b] of [[-24, 1], [-4, -3], [12, 3], [28, -1]]) { k.poly(circle(x + a, y + b, 5, 12, .6), '#d9a85c'); k.rim(circle(x + a, y + b, 5, 12, .6), { dir: L, w: 1.5 }); } }, 2],
  flag: [70, 80, 12, 74, (k, x, y) => { k.stroke([[x, y], [x + 1, y - 35], [x, y - 70]], '#6b4c2c', 4, 1, .1); const f = [[x + 1, y - 70], [x + 22, y - 74], [x + 52, y - 66], [x + 50, y - 38], [x + 24, y - 44], [x + 2, y - 40]]; k.poly(f, '#dfd2c7'); k.rim(f, { dir: L, w: 3, color: '#fff3e0' }); k.stroke([[x + 12, y - 58], [x + 26, y - 61], [x + 42, y - 55]], '#8d8386', 2, .7); }, 2],
};
