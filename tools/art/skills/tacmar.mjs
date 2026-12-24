/** Ring del dodicesimo round e catena del sacco. */
import { C, circle, hex, rect } from '../ink.mjs';
const L = [-.75, -.66];
export default {
  // paletto del ring: ferro gotico con imbottiture bordeaux
  post: [90, 330, 45, 318, (k, x, y) => {
    const base = [[x - 34, y + 6], [x - 26, y - 14], [x + 26, y - 14], [x + 34, y + 6]]; k.poly(base, '#2b2730'); k.rim(base, { dir: L, w: 4 });
    const p = [[x - 9, y - 12], [x - 8, y - 236], [x - 14, y - 246], [x - 6, y - 258], [x, y - 300], [x + 6, y - 258], [x + 14, y - 246], [x + 8, y - 236], [x + 9, y - 12]]; k.poly(p, '#37323a'); k.rim(p, { dir: L, w: 4 }); k.poly(circle(x, y - 262, 6, 10), '#d9a85c');
    for (const h of [92, 152, 212]) { const q = [[x - 19, y - h + 22], [x - 21, y - h - 14], [x - 12, y - h - 22], [x + 12, y - h - 22], [x + 21, y - h - 14], [x + 19, y - h + 22], [x + 10, y - h + 28], [x - 10, y - h + 28]]; k.poly(q, '#7a3a38'); k.grad(q, x - 20, 0, x + 20, 0, [[0, hex('#c07a66', .5)], [.4, hex('#7a3a38', 0)], [1, hex('#2b1419', .7)]]); k.rim(q, { dir: L, w: 4, color: '#f0c0a8' }); k.poly(rect(x - 20, y - h - 3, 40, 6), '#2b1419', { alpha: .7 }); }
  }, 1.6],
  link: [24, 34, 12, 4, (k, x, y) => { const o = circle(x, y + 12, 10, 18, 1.3); k.line([...o, o[0]], '#17151a', 8); k.line([...o, o[0]], '#746c73', 5); k.line(o.slice(8, 15), '#dfd2c7', 2.4); }, 2],
  side: [12, 34, 6, 4, (k, x, y) => { k.stroke([[x, y], [x, y + 12], [x, y + 26]], '#17151a', 8, 1, .1); k.stroke([[x, y + 1], [x, y + 12], [x, y + 24]], '#8d8386', 4.4, 1, .1); }, 2],
  hook: [70, 76, 35, 8, (k, x, y) => { const p = []; for (let i = 0; i <= 16; i++) { const a = -1.4 + i / 16 * 4.4; p.push([x + Math.cos(a) * 20, y + 38 + Math.sin(a) * 20]); } k.stroke([[x, y], [x, y + 10], [x + 3, y + 18]], '#17151a', 14, 1, 0); k.stroke(p, '#17151a', 15, 1, .3); k.stroke([[x, y], [x, y + 10], [x + 3, y + 18]], '#746c73', 8, 1, 0); k.stroke(p, '#746c73', 9, 1, .4); k.stroke(p.slice(9, 16).map(([a, b]) => [a - 2, b - 1]), '#e6dacd', 3, .9, .6); const n = rect(x - 12, y - 6, 24, 10); k.poly(n, '#4a434d'); k.rim(n, { dir: L, w: 3 }); }, 2],
  // cinghia che trasforma il manichino in sacco
  strap: [130, 60, 65, 30, (k, x, y) => { const p = [[x - 55, y - 11], [x - 30, y - 5], [x, y - 3], [x + 30, y - 5], [x + 55, y - 11], [x + 55, y + 6], [x + 30, y + 12], [x, y + 14], [x - 30, y + 12], [x - 55, y + 6]]; k.poly(p, '#6d3d40'); k.rim(p, { dir: [0, -1], w: 4, color: '#e0a99a' }); k.stroke([[x - 52, y + 2], [x, y + 9], [x + 52, y + 2]], '#2b1419', 2, .7, .1); const b = rect(x - 11, y - 7, 22, 22); k.poly(b, '#d9a85c'); k.poly(rect(x - 6, y - 2, 12, 12), '#6d3d40'); k.rim(b, { dir: L, w: 3, color: '#fff0c8' }); }, 2],
  bell: [130, 130, 65, 60, (k, x, y) => { k.poly(circle(x, y, 50, 30), '#17151a'); const p = circle(x, y, 46, 30); k.poly(p, '#c99a55'); k.grad(p, x - 40, y - 40, x + 40, y + 40, [[0, hex('#fff0c0', .7)], [.45, hex('#c99a55', 0)], [1, hex('#4a3018', .7)]]); k.rim(p, { dir: L, w: 6, color: '#fff6dc' }); k.line([...circle(x, y, 30, 26), [x + 30, y]], '#6b4c2c', 2.4, .7); k.poly(circle(x, y, 9, 14), '#4a3018'); k.rim(circle(x, y, 9, 14), { dir: L, w: 3 }); k.stroke([[x + 34, y + 44], [x + 20, y + 26], [x + 12, y + 14]], '#2b2730', 8, 1, .3); k.poly(circle(x + 13, y + 15, 9, 12), '#dfd2c7'); void C; }, 2],
};
