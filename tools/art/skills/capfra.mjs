/** Ticket da assegnare, spilla «Senior», pulsante per chiudere la chiamata. */
import { circle, hex, rect } from '../ink.mjs';
const L = [-.75, -.66];
export default {
  ticket: [150, 96, 75, 48, (k, x, y) => {
    const b = [[x - 66, y - 34], [x + 40, y - 38], [x + 44, y - 27], [x + 52, y - 38], [x + 66, y - 37], [x + 62, y + 34], [x + 50, y + 35], [x + 44, y + 25], [x + 37, y + 36], [x - 62, y + 38]];
    k.poly(b.map(([u, v]) => [u + 3, v + 5]), '#17151a', { alpha: .7 }); k.poly(b, '#e9dfd0'); k.poly([[x - 66, y - 34], [x + 40, y - 38], [x + 41, y - 18], [x - 65, y - 14]], '#3f8f90'); k.rim(b, { dir: L, w: 3.4, color: '#fbf4e6' });
    k.text('TICKET', x - 14, y - 25, '700 19px "Barlow Condensed"', '#eafaf8', { spacing: 2 }); for (const [i, w] of [62, 84, 48].entries()) k.poly(rect(x - 54, y - 4 + i * 12, w, 4.4), '#9c9189'); k.poly(rect(x + 14, y + 16, 22, 13), '#b0503f'); for (let i = 0; i < 5; i++) k.poly(rect(x + 47 + i * 2.6, y - 22 + (i % 2), 1.4, 44), '#6f666b');
  }, 2],
  badge: [132, 164, 66, 82, (k, x, y) => {
    k.poly([[x - 30, y - 76], [x - 8, y - 76], [x + 14, y - 18], [x - 6, y - 14]], '#8d3c3a'); k.poly([[x + 30, y - 76], [x + 8, y - 76], [x - 14, y - 18], [x + 6, y - 14]], '#b0503f'); k.rim([[x - 30, y - 76], [x - 8, y - 76], [x + 14, y - 18], [x - 6, y - 14]], { dir: L, w: 3, color: '#e6a08a' });
    const c = circle(x, y + 26, 45, 14, 1), i = circle(x, y + 26, 34, 14, 1); k.poly(c, '#d9a85c'); k.grad(c, x - 40, y - 14, x + 40, y + 66, [[0, hex('#fff0c0', .75)], [.5, hex('#d9a85c', 0)], [1, hex('#6b4620', .8)]]); k.rim(c, { dir: L, w: 5, color: '#fff0c0' }); k.poly(i, '#8a5a24', { alpha: .55 });
    const s = []; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 12 : 28; s.push([x + Math.cos(a) * r, y + 27 + Math.sin(a) * r]); } k.poly(s, '#fff0c0'); k.rim(s, { dir: L, w: 3, color: '#fffaf0' });
  }, 2],
  hang: [150, 84, 75, 42, (k, x, y) => {
    const b = [[x - 62, y - 26], [x + 60, y - 29], [x + 64, y + 26], [x - 58, y + 29]]; k.poly(b.map(([u, v]) => [u + 3, v + 6]), '#17151a'); k.poly(b, '#b0503f'); k.grad(b, 0, y - 28, 0, y + 28, [[0, hex('#e6a08a', .5)], [1, hex('#6b2a24', .5)]]); k.rim(b, { dir: L, w: 4.5, color: '#f3c0a0' });
    const h = [[x - 34, y + 3], [x - 24, y - 9], [x, y - 14], [x + 24, y - 9], [x + 34, y + 3], [x + 29, y + 13], [x + 15, y + 9], [x + 13, y - 1], [x - 13, y - 1], [x - 15, y + 9], [x - 29, y + 13]]; k.poly(h, '#f3eadc');
  }, 2],
};
