/** Ticket da assegnare, spilla «Senior», pulsante per chiudere la chiamata. */
import { circle, hex, rect } from '../ink.mjs';
const L = [-.75, -.66];
/** finestra di ologramma: vetro scuro che lascia passare, cornice accesa, righe di scansione, barra con la crocetta */
const win = (W, H, bar, inside) => (k, x, y) => {
  const g = k.g, l = x - W / 2, t = y - H / 2, b = [[l, t], [l + W, t], [l + W, t + H], [l, t + H]]; g.save(); g.shadowColor = '#7fc9c8'; g.shadowBlur = 16; k.poly(b, '#1d3a3d', { wob: 0, alpha: .86 }); g.restore(); k.grad(b, 0, t, 0, t + H, [[0, hex('#7fc9c8', .42)], [.6, hex('#2f6467', .2)], [1, hex('#12262a', .5)]]);
  g.save(); k.path(b); g.clip(); for (let i = 0; i * 4 < H; i++) k.poly(rect(l, t + i * 4, W, 1.2), '#d8f4f2', { alpha: .1, wob: 0 }); inside(k, l, t + bar, W, H - bar); g.restore();
  k.poly(rect(l, t, W, bar), '#d8f4f2', { wob: 0 }); k.grad(rect(l, t, W, bar), 0, t, 0, t + bar, [[0, hex('#ffffff', .5)], [1, hex('#7fc9c8', .75)]]); for (let i = 0; i < 2; i++) k.poly(rect(l + 6 + i * (bar * .62), t + bar * .34, bar * .36, bar * .36), '#2f6467', { wob: 0 }); const X = l + W - bar * .62, Y = t + bar / 2, r = bar * .26; for (const s of [-1, 1]) k.line([[X - r, Y - r * s], [X + r, Y + r * s]], '#8d3c3a', bar * .2);
  k.line([...b, b[0]], '#d8f4f2', 3, 1); k.rim(b, { dir: L, w: 3.4, color: '#ffffff', alpha: .9 });
};
export default {
  win: [116, 92, 58, 46, win(84, 60, 15, (k, l, t, w, h) => { k.poly([[l + 21, t + 7], [l + 35, t + 33], [l + 7, t + 33]], '#ffc46b'); k.poly([[l + 19.4, t + 15], [l + 22.6, t + 15], [l + 22, t + 25], [l + 20, t + 25]], '#2b2730', { wob: 0 }); k.poly(rect(l + 19.4, t + 27, 3.2, 3.2), '#2b2730', { wob: 0 }); for (const [i, u] of [34, 28, 18].entries()) k.poly(rect(l + 42, t + 9 + i * 9, u, 4), '#d8f4f2', { alpha: .85, wob: .3 }); }), 2],
  winL: [196, 154, 98, 77, win(162, 118, 22, (k, l, t, w, h) => { for (const [i, u] of [118, 92].entries()) k.poly(rect(l + 16, t + 15 + i * 14, u, 6), '#d8f4f2', { alpha: .85, wob: .4 }); for (const [i, c] of ['#ffc46b', '#5c9698'].entries()) { const b = rect(l + 34 + i * 56, t + 56, 44, 21); k.poly(b.map(([u, v]) => [u + 2, v + 3]), '#12262a', { alpha: .7 }); k.poly(b, c); k.rim(b, { dir: L, w: 2.6, color: '#ffffff', alpha: .8 }); k.poly(rect(l + 46 + i * 56, t + 64, 20, 5), '#23363a', { wob: .3 }); } }), 2],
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
