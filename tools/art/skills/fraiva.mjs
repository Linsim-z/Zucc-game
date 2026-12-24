// FRAIVA: la spina della prolunga, i pugni di corrente, il lucchetto da forzare. Tutto dipinto a misura doppia.
import { circle, hex, rect } from '../ink.mjs';
const INK = '#17151a', IRON = '#2f2b33', IRON2 = '#46414a', CREAM = '#e9dcc8', AMB = '#ffc46b', FIRE = '#e0903c', DARK = '#8a4a1c', PALE = '#fff0cf', GOLD = '#c99a55';

/** pugno di corrente visto di lato, nocche verso destra: polso all'origine */
function fist(k, x, y) {
  const P = a => a.map(([u, v]) => [x + u, y + v]);
  const arm = P([[-150, -34], [-120, -58], [-88, -44], [-60, -66], [-20, -60], [14, -70], [14, 72], [-22, 62], [-58, 70], [-92, 48], [-124, 60], [-154, 30], [-128, 4]]);
  const hand = P([[4, -78], [52, -108], [120, -118], [176, -106], [206, -84], [214, -44], [218, 0], [212, 44], [198, 82], [150, 104], [88, 108], [30, 92], [2, 70], [-8, 0]]);
  k.poly(arm, FIRE); k.grad(arm, x - 150, y, x + 20, y, [[0, hex(DARK, 0)], [.5, hex(DARK, .5)], [1, hex(DARK, .15)]]); k.poly(hand, AMB);
  k.poly(P([[2, 70], [-8, 0], [0, -50], [38, -20], [70, 30], [148, 58], [206, 40], [198, 82], [150, 104], [88, 108], [30, 92]]), FIRE);
  k.poly(P([[2, 70], [18, 40], [70, 74], [140, 84], [200, 70], [198, 82], [150, 104], [88, 108], [30, 92]]), DARK, { alpha: .55 });
  // le quattro dita chiuse e il pollice di traverso
  for (const [v, w] of [[-62, 8], [-14, 7], [34, 7]]) k.poly(P([[128, v - w * .5], [178, v - w], [216, v - 2], [216, v + 3], [178, v + w * .6], [130, v + w * .3]]), DARK, { alpha: .85 });
  k.poly(P([[58, -74], [118, -84], [140, -70], [150, -34], [146, 10], [120, 26], [92, 14], [96, -22], [70, -34]]), PALE); k.poly(P([[92, 14], [96, -22], [70, -34], [82, -40], [112, -28], [110, 6], [120, 26]]), FIRE, { alpha: .75 });
  for (const v of [-88, -40, 8, 56]) k.poly(P([[184, v - 14], [208, v - 6], [212, v + 10], [196, v + 4]]), PALE, { alpha: .9 });
  k.rim(hand, { dir: [-.4, -.9], w: 9, color: PALE }); k.rim(arm, { dir: [-.2, -.95], w: 7, color: PALE });
}
/** la stessa mano, con l'indice teso: il polpastrello sta a +236 */
function index(k, x, y) {
  const P = a => a.map(([u, v]) => [x + u, y + v]);
  const arm = P([[-130, -30], [-100, -52], [-66, -40], [-30, -56], [10, -60], [10, 62], [-30, 56], [-70, 60], [-104, 42], [-134, 26], [-112, 0]]), hand = P([[0, -66], [46, -88], [104, -86], [128, -62], [128, 60], [104, 88], [44, 90], [2, 64], [-8, 0]]), dito = P([[96, -84], [150, -76], [206, -66], [236, -52], [236, -38], [204, -28], [150, -26], [100, -28]]);
  k.poly(arm, FIRE); k.grad(arm, x - 130, y, x + 10, y, [[0, hex(DARK, 0)], [.6, hex(DARK, .45)], [1, hex(DARK, .1)]]); k.poly(hand, AMB); k.poly(dito, AMB); k.poly(P([[100, -28], [150, -26], [204, -28], [236, -38], [226, -46], [160, -40], [104, -44]]), FIRE);
  k.poly(P([[2, 64], [-8, 0], [30, 20], [84, 44], [128, 34], [128, 60], [104, 88], [44, 90]]), FIRE); for (const v of [-10, 26, 58]) k.poly(P([[70, v - 4], [112, v - 7], [134, v - 1], [134, v + 3], [112, v + 5], [70, v + 3]]), DARK, { alpha: .8 });
  k.poly(P([[40, -40], [90, -50], [112, -34], [108, -8], [70, 2], [44, -10]]), PALE); k.rim(hand, { dir: [-.4, -.9], w: 7, color: PALE }); k.rim(dito, { dir: [0, -1], w: 7, color: PALE }); k.rim(arm, { dir: [-.2, -.95], w: 6, color: PALE });
}
/** spina italiana, tre spinotti in fila; il cavo entra da sinistra */
function plug(k, x, y) {
  const P = a => a.map(([u, v]) => [x + u, y + v]); const neck = P([[-8, -13], [34, -17], [34, 17], [-8, 13]]), body = P([[30, -34], [58, -48], [128, -46], [150, -36], [152, 36], [128, 46], [58, 48], [30, 34]]), lip = P([[146, -44], [168, -42], [170, 42], [146, 44]]);
  for (const v of [-24, 0, 24]) { k.poly(P([[164, v - 6], [216, v - 6], [226, v - 1], [216, v + 6], [164, v + 6]]), GOLD); k.poly(P([[164, v - 6], [216, v - 6], [222, v - 3], [164, v - 2]]), PALE); }
  k.poly(neck, IRON); for (const u of [2, 12, 22]) k.poly(rect(x + u, y - 15, 4, 30), INK); k.poly(body, IRON2); k.poly(P([[30, 34], [30, 6], [70, 16], [150, 10], [152, 36], [128, 46], [58, 48]]), IRON); k.poly(lip, IRON); for (const u of [72, 88, 104]) k.poly(P([[u, -30], [u + 7, -30], [u + 5, 30], [u - 2, 30]]), INK, { alpha: .7 });
  k.poly(P([[120, -12], [134, -20], [128, -4], [140, -6], [122, 16], [127, 1], [116, 3]]), AMB); k.rim(body, { dir: [-.3, -.95], w: 6, color: CREAM }); k.rim(neck, { dir: [0, -1], w: 4, color: CREAM });
}
/** corpo del lucchetto con finestrella e tastierino: le cifre le scrive il gioco */
function lock(k, x, y) {
  const P = a => a.map(([u, v]) => [x + u, y + v]), body = P([[-226, -240], [-190, -266], [188, -270], [228, -238], [236, 0], [226, 214], [186, 252], [-184, 254], [-228, 216], [-238, 0]]);
  k.poly(body, IRON2); k.poly(P([[-238, 0], [-206, 40], [-120, 120], [60, 170], [232, 96], [226, 214], [186, 252], [-184, 254], [-228, 216]]), IRON); k.grad(body, x, y - 260, x, y + 250, [[0, hex('#6a5a50', .35)], [.5, hex(INK, 0)], [1, hex(INK, .55)]]);
  const frame = P([[-196, -232], [196, -234], [202, 222], [-200, 224]]); for (let i = 0; i < 4; i++) k.stroke([frame[i], frame[(i + 1) % 4]], GOLD, 7, .85); for (const [u, v] of [[-196, -232], [196, -234], [202, 222], [-200, 224]]) { k.poly(circle(x + u, y + v, 15, 10), GOLD); k.poly(circle(x + u - 4, y + v - 4, 6, 8), PALE); }
  const win = P([[-164, -200], [164, -202], [166, -84], [-166, -82]]); k.poly(P([[-176, -212], [176, -214], [178, -72], [-178, -70]]), INK); k.poly(win, '#1d1512'); k.poly(P([[-164, -200], [164, -202], [164, -190], [-164, -188]]), INK, { alpha: .8 }); k.poly(P([[-150, -196], [-70, -196], [-120, -86], [-160, -86]]), CREAM, { alpha: .06 });
  '123456789'.split('').forEach((c, i) => { const u = -104 + (i % 3) * 104, v = -20 + Math.floor(i / 3) * 78, key = P([[u - 42, v - 28], [u + 42, v - 29], [u + 44, v + 26], [u - 43, v + 28]]); k.poly(P([[u - 46, v - 32], [u + 46, v - 33], [u + 48, v + 34], [u - 47, v + 36]]), INK); k.poly(key, '#5b5460'); k.poly(P([[u - 42, v - 28], [u + 42, v - 29], [u + 42, v - 18], [u - 42, v - 17]]), '#7a7280'); k.text(c, x + u, y + v + 2, '700 46px "Barlow Condensed"', CREAM, { alpha: .95 }); });
  k.rim(body, { dir: [-.75, -.66], w: 11, color: CREAM });
}
/** l'arco: cerniera in basso a sinistra */
function shackle(k, x, y) {
  const out = [], inn = []; for (let i = 0; i <= 18; i++) { const h = Math.PI + i / 18 * Math.PI; out.push([x + 130 + Math.cos(h) * 160, y - 150 + Math.sin(h) * 160]); inn.unshift([x + 130 + Math.cos(h) * 100, y - 150 + Math.sin(h) * 100]); }
  const p = [[x - 30, y + 30], ...out, [x + 290, y + 30], [x + 230, y + 30], ...inn, [x + 30, y + 30]]; k.poly(p, '#6a626e'); const cut = []; for (let i = 0; i <= 10; i++) { const h = -Math.PI * .62 + i / 10 * Math.PI * .62; cut.push([x + 130 + Math.cos(h) * (132 + 6 * (1 - i / 10) * 4), y - 150 + Math.sin(h) * (132 + 24 * (1 - i / 10))]); } k.poly([...cut, [x + 262, y + 30], [x + 290, y + 30], ...out.slice(7).reverse()], IRON); k.rim(p, { dir: [-.7, -.7], w: 9, color: CREAM });
}
export default { fist: [420, 270, 175, 135, fist, 2], index: [420, 220, 155, 110, index, 2], plug: [260, 120, 14, 60, plug, 2], lock: [520, 560, 260, 285, lock, 2], shackle: [360, 380, 45, 335, shackle, 2] };
