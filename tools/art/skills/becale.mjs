/** Il bancone del dopolavoro: bicchierino, tappo, fiammifero, campanello del bar. Il liquido lo disegna il gioco. */
import { circle, hex, lerp, rect } from '../ink.mjs';
const L = [-.75, -.66], GOLD = '#d9a85c', INKC = '#17151a';
export default {
  // bicchiere da amaro: l'interno resta trasparente, così il liquido si vede salire (origine al centro della base)
  glass: [150, 170, 75, 150, (k, x, y) => {
    const o = [[x - 50, y - 124], [x - 36, y - 8], [x - 24, y], [x + 24, y], [x + 36, y - 8], [x + 50, y - 124]], i = [[x - 41, y - 120], [x - 29, y - 24], [x + 29, y - 24], [x + 41, y - 120]];
    k.poly(o, '#dfe6e0', { alpha: .16 }); k.poly([[x - 31, y - 20], [x + 31, y - 20], [x + 34, y - 8], [x + 24, y], [x - 24, y], [x - 34, y - 8]], '#c9d2cc', { alpha: .5 }); k.poly([[x - 26, y - 14], [x - 4, y - 16], [x - 8, y - 4], [x - 22, y - 5]], '#fbf4e6', { alpha: .7 });
    k.stroke([[x - 50, y - 124], [x - 36, y - 8], [x - 24, y], [x + 24, y], [x + 36, y - 8], [x + 50, y - 124]], '#e8f0ea', 5, .85, 0); k.stroke([[x - 51, y - 124], [x, y - 129], [x + 51, y - 124]], '#fbf4e6', 5, .95, 0); k.stroke([[x - 50, y - 124], [x, y - 118], [x + 50, y - 124]], '#b9c2bc', 3, .7, 0); k.poly([[i[0][0] + 7, y - 108], [i[0][0] + 14, y - 110], [i[1][0] + 13, y - 34], [i[1][0] + 7, y - 34]], '#fffaf0', { alpha: .55 }); k.poly([[x + 33, y - 104], [x + 37, y - 104], [x + 28, y - 40], [x + 25, y - 40]], '#fffaf0', { alpha: .3 });
  }, 2],
  cork: [60, 60, 30, 30, (k, x, y) => { const b = [[x - 13, y - 17], [x + 13, y - 17], [x + 10, y + 17], [x - 10, y + 17]]; k.poly(b, '#b98a52'); k.grad(b, x - 13, 0, x + 13, 0, [[0, hex('#f0d2a0', .6)], [1, hex('#5a3a1c', .6)]]); for (const [u, v] of [[-4, -8], [5, 2], [-3, 9], [6, -11]]) k.poly(circle(x + u, y + v, 2, 5, 1), '#6b4620'); k.rim(b, { dir: L, w: 3, color: '#f6dfb4' }); }, 2],
  // fiammifero: lo stecchino sta fra le labbra, la capocchia davanti
  match: [120, 40, 12, 20, (k, x, y) => { k.poly([[x - 6, y - 4], [x + 78, y - 3], [x + 78, y + 3], [x - 6, y + 4]], '#17151a'); k.poly([[x - 5, y - 3], [x + 78, y - 2], [x + 78, y + 1], [x - 5, y + 1]], '#e6c79a'); k.poly(circle(x + 82, y, 8, 9, .8), '#8d3c3a'); k.poly(circle(x + 80, y - 2, 3.4, 6, 1), '#e0806a'); }, 2],
  bell: [130, 110, 65, 92, (k, x, y) => { k.poly([[x - 50, y - 6], [x + 50, y - 6], [x + 54, y + 6], [x - 54, y + 6]], '#3a2a1c'); const b = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; b.push([x + Math.cos(a) * 44, y - 6 + Math.sin(a) * 46]); } k.poly(b, GOLD); k.grad(b, x - 40, y - 50, x + 40, y, [[0, hex('#fff0c0', .85)], [.45, hex(GOLD, 0)], [1, hex('#5a3a1c', .75)]]); k.poly(circle(x, y - 56, 8, 9, .8), '#8a5a24'); k.rim(b, { dir: L, w: 5, color: '#fffaf0' }); }, 2],
  // testata dello scontrino
  logo: [340, 96, 170, 48, (k, x, y) => { k.text('BAR DELLA TORRE', x, y + 2, '700 46px "Barlow Condensed"', '#2b2730', { align: 'center', spacing: 2 }); k.text('aperto dopo le 18', x, y + 34, 'italic 600 26px "Barlow Condensed"', '#6b5a48', { align: 'center' }); for (const s of [-1, 1]) k.stroke([[x + s * 150, y - 30], [x + s * 24, y - 34]], '#2b2730', 3, .8, 1); k.poly([[x - 12, y - 42], [x + 12, y - 42], [x - 4, y - 28], [x + 12, y - 28], [x + 12, y - 24], [x - 13, y - 24], [x + 3, y - 38], [x - 12, y - 38]], '#2b2730'); }, 2],
};
void lerp; void rect; void INKC;
