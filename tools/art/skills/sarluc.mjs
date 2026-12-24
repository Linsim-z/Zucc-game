/** Tasti, cursore con etichetta e pannello di esportazione. */
import { hex, rect } from '../ink.mjs';
const L = [-.75, -.66];
/** tasto consumato visto di tre quarti dall'alto */
const key = (w, label, size) => (k, x, y) => {
  const b = [[x - w / 2 - 6, y - 30], [x + w / 2 + 6, y - 30], [x + w / 2 + 12, y + 34], [x - w / 2 - 12, y + 34]]; k.poly(b, '#17151a'); k.rim(b, { dir: L, w: 4, color: '#746c73' });
  const t = [[x - w / 2, y - 34], [x + w / 2, y - 34], [x + w / 2 + 4, y + 18], [x - w / 2 - 4, y + 18]]; k.poly(t, '#4a434d'); k.grad(t, 0, y - 34, 0, y + 18, [[0, hex('#746c73', .5)], [1, hex('#2b2730', .5)]]); k.rim(t, { dir: L, w: 5, color: '#f3eadc' }); k.text(label, x, y - 6, `700 ${size}px "Barlow Condensed"`, '#f3eadc');
};
export default {
  ctrl: [150, 92, 75, 44, key(106, 'Ctrl', 38), 2],
  zeta: [104, 92, 52, 44, key(60, 'Z', 46), 2],
  // il puntatore: freccia arancione con il nome di chi sta modificando
  cursor: [150, 86, 10, 8, (k, x, y) => {
    const a = [[x, y], [x + 7, y + 42], [x + 17, y + 31], [x + 31, y + 33]]; k.poly(a.map(([u, v]) => [u + 1.5, v + 2.5]), '#17151a', { alpha: .8 }); k.poly(a, '#f39a3c'); k.rim(a, { dir: L, w: 3, color: '#ffe2ae' });
    const t = rect(x + 26, y + 40, 100, 30).map(([u, v], i) => [u + (i > 1 ? 3 : 0), v]); k.poly(t, '#f39a3c'); k.rim(t, { dir: [0, -1], w: 3, color: '#ffd7a0' }); k.text('SARLUC', x + 77, y + 56, '700 22px "Barlow Condensed"', '#241a12', { spacing: 1 });
  }, 2],
};
