/**
 * LONTANO: il pozzo della Torre visto fra le arcate. Più è lontano, meno segni e più aria:
 * palchi di scrivanie come in un teatro, torri di schedari, ascensori, un pendolo enorme.
 */
import { DEG, INK, M, Sheet, box, clamp, curve, flip, gothic, hex, lerp, mix, move, oval, round, smooth, turn } from '../brush.mjs';
import { AIR, ashlar, leaf, mould, soot } from './stone.mjs';

const S = M.stone, D = M.stoneD;
/** la parete curva in fondo al pozzo: anelli di archi che si chiudono in alto */
export function shaft(seed = 40) {
  const W = 3100, H = 1340, s = new Sheet([-W / 2, -H + 340, W / 2, 340], { scale: .55, seed, warp: 7, wave: 320 }), all = box(-W / 2, -H + 340, W, H), hz = -40; // hz: altezza dell'occhio
  s.grad(all, 0, -1000, 0, 340, [[0, '#c6ccd9'], [.3, '#b2b9ca'], [.62, '#999fb4'], [1, '#777a92']], { raw: true });
  const at = (x, y) => y + (y - hz) * .16 * (x / 1100) ** 2, line = (y, w, o) => s.pen(Array.from({ length: 25 }, (_, i) => { const x = lerp(-W / 2, W / 2, i / 24); return [x, at(x, y)]; }), w, { tin: 0, tout: 0, raw: true, ...o });
  s.weave(s.g, [-W / 2, -1000, W / 2, 340], 'bloom', '#7c829a', .35, 20, 3.4);
  const rows = [-930, -770, -620, -480, -350, -225, -105, 10, 130, 262];
  rows.forEach((y, r) => { const h = 74 + Math.abs(y - hz) * .05, dark = lerp(.16, .3, clamp((y + 900) / 1200)), n = 27;
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), a = u * 1.18, x = Math.sin(a) / Math.sin(1.18) * 1500, sq = Math.cos(a * .93), w = 74 * sq + 12, yy = at(x, y), hh = h * (1 + .16 * (x / 1100) ** 2), O = gothic(x, yy, w, hh, 1.08, 9);
      s.flat(O, '#5f6480', dark, false); s.grad(O, 0, yy - hh, 0, yy, [[0, hex('#4a4e68', .5)], [1, hex('#c0c6d4', .2)]]); s.contour(O, 2.6, { c: '#565b76', a: .5, twice: 0 }); s.chisel(O, { c: '#e9ecf2', a: .4, w: 2.4, inset: -2, dir: [-.6, -.8] });
      if (s.r() < .34) { const lx = x + s.rnd(-w * .2, w * .2), ly = yy - hh * .26; s.glow(lx, ly, 34, '#ffdb9a', .75); s.flat(oval(lx, ly, 4, 4), '#fff0c8', .95); if (s.r() < .7) { s.flat(curve([[lx - 26, yy, 1], [lx - 22, ly - 2], [lx - 12, ly - 12], [lx - 4, ly - 6], [lx - 2, yy, 1]], true), '#3b3e55', .7); } }
      else if (s.r() < .2) s.flat(box(x - w * .3, yy - hh * .22, w * .6, 5), '#4a4e68', .5); }
    line(y + 5, 5, { c: '#575c77', a: .55 }); line(y + 1, 2.4, { c: '#eceff4', a: .5 }); line(y + 17, 2.4, { c: '#575c77', a: .4 }); });
  // la luce cade dall'alto e apparecchia la polvere
  for (const [x, w, a] of [[-620, 260, .17], [-120, 420, .2], [520, 300, .16], [1100, 200, .12]]) s.grad([[x, -1010], [x + w * .5, -1010], [x + w * 1.5 + 140, 340], [x + 60, 340]], 0, -1000, 0, 300, [[0, hex('#f2f4f8', a)], [.6, hex('#f2f4f8', a * .5)], [1, hex('#f2f4f8', 0)]], { raw: true });
  s.grad(all, 0, -120, 0, 340, [[0, hex('#8b8fa6', 0)], [1, hex('#8b8fa6', .75)]], { raw: true }); return s;
}
/** palco: una scrivania affacciata sul vuoto, come in un teatro. y = 0 è il davanzale */
export function stall(seed = 41, kind = 0) {
  const s = new Sheet([-190, -230, 190, 120], { scale: 1, seed, warp: 3.4, wave: 130 }), K = { ...D, c: '#5c5f75', s: '#2f3146', l: '#d5d9e4', k: '#262839' };
  const O = gothic(0, 6, 250, 206, .95), F = gothic(0, 6, 304, 232, .95); s.part(F, K, { lw: 2.4, hat: .6 }); s.part(O, { ...K, c: '#3b3e54' }, { lw: 2.4, hat: .9, hi: 0 }); s.grad(O, 0, -200, 0, 6, [[0, hex('#20222f', .6)], [1, hex('#7e839b', .25)]]);
  for (const x of [-96, 86]) for (let i = 0; i < 6; i++) { const h = s.rnd(22, 40), y = -150 + Math.floor(i / 3) * 52; s.part(box(x - 18 + (i % 3) * 13, y - h, 11, h), { ...K, c: s.pick(['#787b8f', '#6b5f68', '#84806f']) }, { lw: 1.4, hat: .3, hi: .3 }); if (i % 3 === 0) s.pen([[x - 24, y], [x + 26, y]], 2.6, { c: K.k }); }
  // tenda del palco, scrivania, pratiche
  if (kind !== 1) for (const f of [-1, 1]) s.part(curve([[f * 124, -98, 1], [f * 118, -150], [f * 74, -188], [f * 40, -196, 1], [f * 70, -160], [f * 92, -110], [f * 104, -52], [f * 122, -44, 1]], true), { ...M.wine, c: '#6a4a5a', s: '#33263a', l: '#c79aa0', k: K.k }, { lw: 2, ha: 80, hat: .9 });
  s.part(box(-86, -38, 172, 12), { ...K, c: '#7a6a68' }, { lw: 2 }); const piles = kind === 2 ? [[-62, 96], [-28, 60], [46, 78]] : [[-62, 40], [58, 26]]; for (const [x, h] of piles) for (let y = 0; y < h; y += 7) s.part(turn(box(x - 17 + s.rnd(-3, 3), -45 - y, 34, 6), s.rnd(-3, 3) * DEG, x, -42 - y), { ...M.paper, c: '#c3c1c4', s: '#7b7a8a', k: K.k }, { lw: 1.2, hat: 0, hi: 0 });
  // davanzale a pancia, con mensola
  const B = curve([[-168, -2, 1], [168, -2, 1], [160, 20], [138, 44], [96, 58], [0, 64], [-96, 58], [-138, 44], [-160, 20]], true); s.part(B, K, { lw: 3, hat: 1, ha: 62 }); mould(s, -166, 166, -10, [[8, 8], [6, 3]], K, { lw: 2 }); for (let i = 0; i < 7; i++) { const x = -120 + i * 40, a = gothic(x, 46 - Math.abs(x) * .06, 26, 36, 1.1, 7); s.part(a, { ...K, c: '#44475d' }, { lw: 1.7, hat: .8, hi: .3 }); }
  s.part(curve([[-60, 60, 1], [60, 60, 1], [34, 84], [0, 112], [-34, 84]], true), K, { lw: 2.6, hat: 1.1 }); leaf(s, -8, 100, .8, 1, K.k); leaf(s, 8, 100, .8, -1, K.k); return s;
}
/** torre di schedari: un grattacielo di cassetti, qualcuno aperto da sempre */
export function tower(seed = 43, { n = 12, w = 190 } = {}) {
  const H = 66, top = -n * H, s = new Sheet([-w / 2 - 70, top - 70, w / 2 + 70, 10], { scale: 1, seed, warp: 5, wave: 180 }), K = { ...M.iron, c: '#64667a', s: '#2b2c3c', l: '#d2d5e0', k: '#1b1b27' };
  let lean = 0; for (let i = 0; i < n; i++) { const y = -i * H; if (i % 4 === 0) lean += s.rnd(-7, 7); const x0 = -w / 2 + lean; const b = box(x0, y - H, w, H); s.part(b, K, { lw: 2.6, hat: .8, ha: 58, hg: 6 }); s.part([[x0 + w, y - H], [x0 + w + 26, y - H - 9], [x0 + w + 26, y - 9], [x0 + w, y]], { ...K, c: '#3e3f52' }, { lw: 2.4, hat: 1.2, ha: 80, hi: 0 });
    for (const q of [0, 1]) { const dx = x0 + 6 + q * (w / 2 - 2), dw = w / 2 - 10, open = s.r() < .16; if (open) { s.part([[dx - 6, y - 40], [dx + dw + 6, y - 40], [dx + dw + 10, y - 2], [dx - 10, y - 2]], { ...K, c: '#7a7d92' }, { lw: 2.6, hat: .6 }); for (let k = 0; k < 6; k++) { const px = dx + 4 + k * (dw - 12) / 6; s.part(turn(box(px, y - 40 - s.rnd(10, 26), 15, 30), s.rnd(-14, 14) * DEG, px, y - 40), { ...M.paper, c: '#cfcccb', s: '#8a8898', k: K.k }, { lw: 1.3, hat: 0, hi: 0 }); } s.part([[dx - 6, y - 38], [dx + dw + 6, y - 38], [dx + dw + 10, y - 2], [dx - 10, y - 2]], { ...K, c: '#7a7d92' }, { lw: 2.4, hat: .6 }); s.part(box(dx + dw / 2 - 12, y - 28, 24, 10), M.brass, { lw: 1.4, hat: 0 }); }
      else { s.part(box(dx, y - H + 8, dw, H - 16), K, { lw: 1.9, hat: .5, hi: .5, hiw: 1.8 }); s.part(box(dx + dw / 2 - 15, y - H + 16, 30, 12), { ...M.paper, c: '#c9c6c2', s: '#8a8898', k: K.k }, { lw: 1.3, hat: 0, hi: 0 }); s.pen(curve([[dx + dw / 2 - 11, y - 26], [dx + dw / 2, y - 20], [dx + dw / 2 + 11, y - 26]]), 2.6, { c: K.k }); } } }
  s.part([[-w / 2 + lean - 6, top - 10], [w / 2 + lean + 32, top - 18], [w / 2 + lean + 26, top - 2], [-w / 2 + lean - 4, top + 2]], K, { lw: 2.6 }); for (let i = 0; i < 9; i++) { const x = lean - w / 2 + 8 + i * (w - 20) / 9; s.part(turn(box(x, top - 14 - s.rnd(20, 48), 14, 46), s.rnd(-10, 10) * DEG, x, top - 10), { ...M.paper, c: s.pick(['#cfcccb', '#8d7f86', '#a39f8d']), s: '#70708a', k: K.k }, { lw: 1.5, hat: .3, hi: .3 }); } return s;
}
/** scala a pioli appoggiata alla torre */
export function ladder(h = 620, seed = 44) { const s = new Sheet([-40, -h - 10, 100, 10], { scale: 1, seed, warp: 3, wave: 150 }), k = '#23212e'; for (const x of [0, 40]) { s.pen([[x, 0], [x * .8 + 24, -h * .5], [x * .7 + 48, -h]], 6, { c: k, tin: 0, tout: 0 }); s.pen([[x - 1.6, -4], [x * .8 + 22.4, -h * .5], [x * .7 + 46.4, -h]], 1.5, { c: '#c8b49c', a: .6 }); } for (let y = 24; y < h - 10; y += 27) { const t = y / h, x = 48 * t; s.pen([[x - 4, -y], [x + 20, -y + s.rnd(-1.5, 1.5)], [x + 40 * (1 - .3 * t) + 3, -y]], 4, { c: k, tin: .04, tout: .04 }); } return s; }
/** ponte con i colleghi in transito: y = 0 è il piano di camminamento */
export function bridge(seed = 45) {
  const w = 760, s = new Sheet([-w / 2 - 6, -70, w / 2 + 6, 190], { scale: .9, seed, warp: 4, wave: 200 }), K = { ...D, c: '#6b6f86', s: '#383b52', l: '#dfe2ea', k: '#2c2e42' };
  const deck = [[-w / 2, 0], [w / 2, 0], [w / 2, 180], [w / 2 - 26, 180], ...curve([[w / 2 - 40, 150], [w / 4 + 60, 60], [w / 4, 42], [w / 4 - 60, 58], [34, 150]]), [22, 180], [-22, 180], ...curve([[-34, 150], [-w / 4 + 60, 58], [-w / 4, 42], [-w / 4 - 60, 60], [-w / 2 + 40, 150]]), [-w / 2 + 26, 180], [-w / 2, 180]]; s.part(deck, K, { lw: 2.6, hat: .9, ha: 56 }); ashlar(s, deck, { h: 26, w: [40, 80], a: .45, lw: 1.3 }); mould(s, -w / 2, w / 2, -6, [[8, 0], [6, 0]], K, { lw: 2 });
  for (let i = 0; i <= 24; i++) { const x = -w / 2 + 12 + i * (w - 24) / 24; s.pen([[x, -6], [x, -46]], 3, { c: K.k, tin: 0, tout: 0 }); if (i % 6 === 0) s.part(oval(x, -56, 6, 7), K, { lw: 1.6, hat: 0 }); } s.pen([[-w / 2, -46], [0, -44], [w / 2, -46]], 4.4, { c: K.k, tin: 0, tout: 0 }); s.pen([[-w / 2, -48.5], [0, -46.6], [w / 2, -48.5]], 1.5, { c: K.l, a: .7, tin: 0, tout: 0 }); return s;
}
/** traliccio dell'ascensore lontano, a moduli di 300 */
export function lift(seed = 46) { const s = new Sheet([-50, -302, 50, 2], { scale: .9, seed, warp: 1.6, wave: 300 }), k = '#3a3c52'; for (const x of [-40, 40]) { s.pen([[x, 0], [x, -300]], 6, { c: k, tin: 0, tout: 0, wob: .2 }); s.pen([[x - 2, 0], [x - 2, -300]], 1.6, { c: '#dfe2ea', a: .55, tin: 0, tout: 0 }); } for (let i = 0; i < 4; i++) { const y = -i * 75; s.pen([[-40, y], [40, y]], 4, { c: k }); s.pen([[-40, y], [40, y - 75]], 2, { c: k, a: .8 }); s.pen([[40, y], [-40, y - 75]], 2, { c: k, a: .8 }); } return s; }
export function cabin(seed = 47) { const s = new Sheet([-44, -96, 44, 10], { scale: 1, seed, warp: 1.6, wave: 90 }), K = { ...M.brass, c: '#8c7550', s: '#463a3e', k: '#2b2733' }; s.part(box(-32, -78, 64, 78), K, { lw: 2.4 }); s.flat(box(-25, -66, 50, 56), '#ffdf9f', .95); s.glow(0, -40, 60, '#fff1c9', .7); for (const [x, h] of [[-12, 40], [8, 46]]) { s.flat(curve([[x - 9, -10, 1], [x - 8, -10 - h * .55], [x - 3, -10 - h * .7], [x + 4, -10 - h * .7], [x + 9, -10 - h * .5], [x + 9, -10, 1]], true), '#3c3444'); s.flat(oval(x + 1, -10 - h * .86, 6, 7), '#3c3444'); } for (const x of [-14, 0, 14]) s.pen([[x, -66], [x, -10]], 1.8, { c: K.k }); s.part([[-36, -78], [36, -78], [18, -92], [-18, -92]], K, { lw: 2.2 }); return s; }
/** lampada con il filo lunghissimo */
export function longLamp(L = 520, seed = 48) { const s = new Sheet([-70, -L - 10, 70, 60], { scale: .9, seed, warp: 2.6, wave: 200 }), k = '#2c2c3b'; s.pen([[0, -L], [3, -L * .5], [0, -30]], 3, { c: k, tin: 0, tout: 0 }); s.part(curve([[-10, -34, 1], [-16, -18], [-52, 8, 1], [52, 8, 1], [16, -18], [10, -34, 1]], true), { ...M.iron, c: '#55586c', k }, { lw: 2.4 }); s.flat(oval(0, 9, 44, 6), '#ffe6ae'); s.glow(0, 12, 60, '#ffdf9f', .5); return s; }

/** l'orologio fermo alle 17:59: il quadrante (le lancette le muove il gioco) */
export function clock(seed = 49) {
  const s = new Sheet([-190, -230, 190, 190], { scale: 1.2, seed, warp: 3, wave: 170 }), B = { ...M.brass, c: '#a1804f', s: '#46343a', l: '#ffe9bd', k: '#201a24' }, R = 122;
  // cassa con guglie
  s.part(curve([[-150, 118, 1], [-158, 40], [-150, -60], [-112, -120, 1], [-60, -168], [0, -222, 1], [60, -168], [112, -120, 1], [150, -60], [158, 40], [150, 118, 1], [92, 150], [0, 164], [-92, 150]], true), { ...M.wood, c: '#5d4c52', s: '#292332', l: '#d6c0b4', k: '#1b1722' }, { lw: 4, hat: .9, ha: 60 });
  for (const f of [-1, 1]) { s.part([[f * 150, -20], [f * 172, -28], [f * 168, -96], [f * 160, -132], [f * 150, -96]], B, { lw: 2.6 }); leaf(s, f * 118, 128, 1.3, f, '#1b1722'); leaf(s, f * 74, -138, 1, f, '#1b1722'); }
  s.part(oval(0, 0, R + 16, R + 16), B, { lw: 3.6, hiw: 3 }); s.part(oval(0, 0, R, R), { ...M.paper, c: '#e9dfcd', s: '#a89a96', k: '#201a24' }, { lw: 3, hat: .5, hi: 0, bloom: .5 });
  const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let i = 0; i < 60; i++) { const a = i * 6 * DEG, l = i % 5 ? 6 : 13; s.pen([[Math.sin(a) * (R - 8), -Math.cos(a) * (R - 8)], [Math.sin(a) * (R - 8 - l), -Math.cos(a) * (R - 8 - l)]], i % 5 ? 1.4 : 3.2, { c: '#2a2230', tin: 0, tout: .2 }); }
  N.forEach((n, i) => { const a = i * 30 * DEG; s.letters(n, Math.sin(a) * (R - 38), -Math.cos(a) * (R - 38), 25, '#2a2230', { font: 'Grenze Gotisch', rot: i * 30, jit: .02 }); });
  s.crack(38, 60, 60, 52, { c: '#4b3f49', w: 1.6 }); s.letters('TEMPO', -46, 1, 13, '#6d5a55', { jit: .02 }); s.letters('INDET.', 46, 1, 13, '#6d5a55', { jit: .02 }); s.part(oval(0, 0, 13, 13), B, { lw: 2.2 }); return s;
}
export function pendulum(seed = 50) { const s = new Sheet([-80, -10, 80, 330], { scale: 1.2, seed, warp: 1.6, wave: 240 }), B = { ...M.brass, c: '#a1804f', s: '#46343a', l: '#ffe9bd', k: '#201a24' }; s.part(box(-5, 0, 10, 250), B, { lw: 2.2, cyl: 1, hat: .4 }); s.part(oval(0, 262, 54, 54), B, { lw: 3.6, hiw: 3.4 }); s.part(oval(0, 262, 40, 40), B, { lw: 2, hat: .7 }); const z = 17, Z = [[-z, -z], [z, -z], [z, -z * .42], [-z * .14, z * .44], [z, z * .44], [z, z], [-z, z], [-z, z * .42], [z * .14, -z * .44], [-z, -z * .44]].map(([x, y]) => [x, y + 262]); s.part(Z, { ...B, c: '#5a4138' }, { lw: 1.8, hat: 0, hi: .4 }); s.pen([[0, 316], [0, 328]], 5); return s; }
export function hand(kind) { const s = new Sheet([-20, -110, 20, 26], { scale: 1.2, seed: 51, warp: .8 }); if (kind === 'h') s.part(curve([[-4, 14, 1], [-3, -30], [-9, -44], [0, -66, 1], [9, -44], [3, -30], [4, 14, 1]], true), { ...M.iron, c: '#2a2230' }, { lw: 1.6, hat: 0, hi: .5 }); else s.part(curve([[-3, 20, 1], [-2.4, -70], [-6, -80], [0, -104, 1], [6, -80], [2.4, -70], [3, 20, 1]], true), { ...M.iron, c: '#2a2230' }, { lw: 1.6, hat: 0, hi: .5 }); return s; }
