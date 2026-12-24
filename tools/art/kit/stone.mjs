/**
 * PIETRA: l'architettura della Torre, a moduli. Un'arcata è larga 640 e si ripete; i pilastri coprono le giunte.
 * Tre ordini, come in una cattedrale: arcate (0…-430), matroneo (-430…-660), volte (-660…-1030).
 */
import { DEG, INK, M, Sheet, box, clamp, curve, flip, gothic, hex, lerp, mix, move, oval, smooth, turn } from '../brush.mjs';

export const AIR = '#8a8ea3';            // il colore della foschia
const S = M.stone, D = M.stoneD;

/** conci: giunti interrotti, qualche blocco più chiaro o più scuro, spigoli scheggiati */
export function ashlar(s, p, { h = 44, w = [70, 150], a = .7, lw = 1.7, keep = .62, tone = .22 } = {}) {
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  s.clip(p, () => { let row = 0; for (let y = y1; y > y0 - h; y -= h * s.rnd(.92, 1.08), row++) { let x = x0 - s.rnd(0, w[1]) + (row % 2) * 40; while (x < x1) { const l = s.rnd(...w), H = h; if (s.r() < .3) s.flat(box(x + 2, y - H + 2, l - 4, H - 4), s.r() < .5 ? '#b5aeb4' : '#17151d', tone * s.rnd(.3, 1)); if (s.r() < keep) { s.pen([[x + 3, y], [x + l * .5, y + s.rnd(-1, 1)], [x + l - 2, y]], lw * s.rnd(.6, 1.2), { a, tin: .1, tout: .3 }); if (s.r() < .5) s.pen([[x + 6, y + 2.6], [x + l * .6, y + 2.4]], 1.1, { c: '#cfc6c6', a: .34 }); } if (s.r() < keep) s.pen([[x + l, y - 2], [x + l + s.rnd(-2, 2), y - H / 2], [x + l, y - H + 3]], lw * s.rnd(.6, 1.1), { a, tin: .15, tout: .25 }); x += l; } } });
  return s;
}
/** cornice: fasce sovrapposte, [altezza, sporgenza]; ognuna con la sua luce e la sua ombra */
export function mould(s, x0, x1, y, rows, m = S, { lw = 2.4, hat = .5 } = {}) {
  for (const [h, o, k = 0] of rows) { const p = [[x0 - o, y], [x1 + o, y], [x1 + o - k, y + h], [x0 - o + k, y + h]]; s.part(p, m, { lw, hat, ha: 68, hg: 5, hi: .7, hiw: 2, sh: .6, edge: .2 }); y += h; } return y;
}
/** ombra portata e colature sotto un aggetto: trattini verticali di lunghezza diversa */
export function soot(s, x0, x1, y, h = 40, { a = .8, w = 2, gap = 5, c = INK, skip = null } = {}) { s.grad(box(x0, y, x1 - x0, h * 1.1), 0, y, 0, y + h * 1.1, [[0, hex(c, .5 * a)], [1, hex(c, 0)]]); for (let x = x0 + s.rnd(0, gap); x < x1; x += gap * s.rnd(.6, 1.5)) { if (skip?.(x)) continue; const l = h * (.25 + .75 * Math.pow(s.r(), 1.6)) * (.7 + .5 * Math.sin(x / 37)); if (l > 4) s.pen([[x, y + 1], [x + s.rnd(-1, 1), y + l * .5], [x + s.rnd(-1.5, 1.5), y + l]], w * s.rnd(.6, 1.3), { a: a * s.rnd(.6, 1), c, tin: .02, tout: .85 }); } }
/** foglia d'acanto alla svelta: tre virgole e una nervatura */
export function leaf(s, x, y, k = 1, f = 1, c = INK) { s.pen(curve([[x, y], [x - 9 * f * k, y - 14 * k], [x - 4 * f * k, y - 30 * k], [x + 9 * f * k, y - 33 * k], [x + 12 * f * k, y - 22 * k], [x + 4 * f * k, y - 20 * k]]), 2.4 * k, { c }); s.pen(curve([[x + 2 * f * k, y], [x + f * k, y - 13 * k], [x + 6 * f * k, y - 25 * k]]), 1.4 * k, { c, a: .8 }); s.pen(curve([[x - 6 * f * k, y - 6 * k], [x - 13 * f * k, y - 13 * k], [x - 10 * f * k, y - 20 * k]]), 1.5 * k, { c, a: .8 }); s.pen(curve([[x - 3 * f * k, y - 12 * k], [x, y - 25 * k], [x + 6 * f * k, y - 29 * k]]), 1.2 * k, { c: '#d9cfcb', a: .5 }); }

/** pilastro a fascio: copre la giunta fra due arcate, dal pavimento alle volte */
export function pier(seed = 1, { duct = false } = {}) {
  const s = new Sheet([-110, -1040, 110, 12], { scale: 1.2, seed, warp: 5, wave: 210 }), T = -1036;
  s.drop(box(-44, T, 96, 1030), 16, 0, .55, 14);
  const shaft = (x, w, y0, y1, m = S) => s.part(box(x - w / 2, y0, w, y1 - y0), m, { cyl: 1, lw: 2.8, ha: 62, hg: 5, hat: .9, hi: .5, tone: (u, v) => smooth(-.1, .55, (u - x) / w) * .95 + .12 * smooth(-600, -1000, v) });
  shaft(34, 30, T, -60, D); shaft(-36, 32, T, -60); shaft(0, 50, T, -60);
  for (const x of [-9, 9]) s.pen([[x, T], [x + 1, -500], [x, -64]], 1.8, { a: .6 });
  // capitelli dei tre ordini
  for (const [y, k] of [[-420, 1], [-655, .86]]) { s.part(curve([[-50 * k, y + 42, 1], [-54 * k, y + 28], [-70 * k, y + 12, 1], [70 * k, y + 12, 1], [54 * k, y + 28], [50 * k, y + 42, 1]], true), S, { hg: 4.6, lw: 2.6 }); for (const [x, f] of [[-40, 1], [-14, 1], [14, -1], [40, -1]]) leaf(s, x * k, y + 42, .86 * k, f); mould(s, -58 * k, 58 * k, y - 10, [[9, 18], [7, 10], [7, 15]]); s.pen([[-52 * k, y + 45], [0, y + 47], [52 * k, y + 45]], 3); }
  mould(s, -52, 52, -72, [[10, 2], [8, 9], [22, 14], [32, 24]]); ashlar(s, box(-76, -32, 152, 32), { h: 32, keep: .4 });
  s.crack(-8, -360, 84, 120, { l: '#d3cac6' }); s.crack(12, -880, 100, 90); s.spots([-50, -1000, 50, -80], 70, { a: .45 }); s.dry(box(-50, -1030, 36, 960), '#e6d9ca', { n: 9, ang: 90, a: .2, w: [4, 12] });
  if (duct) { // canalina elettrica con la scatola: la manutenzione passa ovunque
    s.part(box(20, T, 13, 760), M.iron, { lw: 2, hat: .4, cyl: 1 }); for (const y of [-980, -840, -700, -540, -400]) s.part(box(15, y, 23, 7), M.iron, { lw: 1.6, hat: 0 }); s.part(box(4, -286, 46, 62), M.iron, { lw: 2.6 }); s.part(box(10, -278, 34, 24), { ...M.paper, c: '#c9b98f' }, { lw: 1.6, hat: 0 }); s.pen([[20, -274], [30, -266], [24, -265], [34, -257]], 2.4, { c: '#7a2f2a' }); for (const [x, a] of [[14, 70], [27, 96], [42, 110]]) s.pen(curve([[x, -224], [x + Math.cos(a * DEG) * 30, -190], [x + Math.cos(a * DEG) * 18, -160]]), 2.2);
  }
  return s.haze(AIR, .1, .2);
}

/** arcata: muro con l'apertura a sesto acuto già vuota; dentro si mette un pannello o si lascia il pozzo */
export function arcade(seed = 2, { crest = true } = {}) {
  const s = new Sheet([-326, -450, 326, 6], { scale: 1.2, seed, warp: 4.5, wave: 230 }), wall = box(-324, -432, 648, 438), O = gothic(0, 8, 500, 404, 1.02);
  s.wash(wall, D, { bloom: .5 }); ashlar(s, wall, { h: 40 }); s.hatch(wall, { tone: (x, y) => .55 * smooth(-300, -430, y) + .3 * smooth(120, 320, x), ang: 38, gap: 6 });
  // ghiera: i conci dell'arco girano con lui
  const ring = gothic(0, 8, 566, 450, 1.02); s.part(ring, S, { hat: .4, lw: 3 }); const n = 26, R = O.length; void n; for (let i = 3; i < R - 3; i += 2) { const [x, y] = O[i], [u, v] = ring[i]; s.pen([[lerp(x, u, .08), lerp(y, v, .08)], [lerp(x, u, .92), lerp(y, v, .92)]], 1.7, { a: .8, tin: .1, tout: .2 }); }
  s.chisel(ring, { c: '#d3cac6', w: 3, a: .6 }); s.hole(O);
  // spessore del muro, visto da un lato: fa capire che l'arcata è profonda
  const inner = O.map(([x, y]) => [x * .93 + 9, y + (8 - y) * .025]), side = [...O.slice(Math.ceil(R / 2)), ...inner.slice(Math.ceil(R / 2)).reverse()]; s.part(side, { ...D, c: '#383441' }, { hat: 1.1, lw: 2, ha: 10, hg: 5, hi: 0 }); s.contour(O, 3.4, {}); s.chisel(O.map(([x, y]) => [x, y]).reverse(), { c: '#e3d8d0', w: 2.6, a: .55, dir: [.6, .6], inset: -2 });
  soot(s, -324, 324, -424, 54, { a: .75 });
  if (crest) for (const f of [-1, 1]) { const c = [f * 236, -372]; s.part(oval(...c, 30), S, { lw: 2.6 }); s.part(oval(...c, 20), D, { lw: 2, hat: 1 }); const z = 9, Z = [[-z, -z], [z, -z], [z, -z * .4], [-z * .1, z * .5], [z, z * .5], [z, z], [-z, z], [-z, z * .4], [z * .1, -z * .5], [-z, -z * .5]].map(([x, y]) => [c[0] + x, c[1] + y]); s.part(Z, S, { lw: 1.4, hat: 0, hi: .6 }); }
  mould(s, -324, 324, -448, [[8, 6], [8, 2], [9, 0]]); if (crest) s.crack(-262, -300, 74, 150, { l: '#cfc6c6' }); else { s.crack(292, -400, 118, 210, { l: '#cfc6c6', w: 2.8 }); s.flat(curve([[214, -372], [262, -396], [306, -372], [312, -330], [270, -318], [226, -334]], true), '#2a2630', .8); for (let r = 0; r < 3; r++) s.pen([[222 + r * 7, -366 + r * 16], [262, -368 + r * 16], [306 - r * 5, -365 + r * 16]], 1.6, { c: '#8d6a5e', a: .55 }); } s.spots([-320, -440, 320, 0], 60, { a: .4 }); s.lit(-300, 0, 130, '#1a1720', .5, 1.4); s.lit(300, 0, 130, '#1a1720', .5, 1.4);
  return s.haze(AIR, .08, .2);
}
/** matroneo: balaustra e tre archetti; dietro passano i colleghi */
export function triforium(seed = 3) {
  const s = new Sheet([-326, -680, 326, -424], { scale: 1.2, seed, warp: 4, wave: 210 }), wall = box(-324, -668, 648, 240); s.wash(wall, D, { bloom: .5 }); ashlar(s, wall, { h: 34, w: [50, 110], keep: .5 }); s.hatch(wall, { tone: (x, y) => .7 * smooth(-560, -668, y), ang: 32, gap: 5.5 });
  const xs = [-196, 0, 196]; for (const x of xs) { const O = gothic(x, -428, 150, 196, 1.05), ring = gothic(x, -428, 186, 224, 1.05); s.part(ring, S, { hat: .5, lw: 2.6 }); s.hole(O); s.contour(O, 2.8); s.chisel(O.slice().reverse(), { c: '#e3d8d0', w: 2, a: .5, dir: [.6, .6], inset: -2 }); }
  for (const x of [-98, 98]) { s.part(box(x - 11, -580, 22, 150), S, { cyl: 1, lw: 2.4 }); mould(s, x - 13, x + 13, -592, [[7, 9], [6, 4]], S, { lw: 2 }); leaf(s, x - 5, -578, .5, 1); leaf(s, x + 6, -578, .5, -1); }
  // balaustra traforata
  const y0 = -496; for (let i = 0; i < 16; i++) { const x = -300 + i * 40; s.part(curve([[x - 5, y0 + 10, 1], [x - 3, y0 + 26], [x - 9, y0 + 42], [x - 4, y0 + 58], [x - 6, y0 + 66, 1], [x + 6, y0 + 66, 1], [x + 4, y0 + 58], [x + 9, y0 + 42], [x + 3, y0 + 26], [x + 5, y0 + 10, 1]], true), S, { lw: 2, hat: .6, hg: 4 }); }
  for (const x of xs) soot(s, x - 92, x + 92, -668, 30, { a: .6 });
  mould(s, -324, 324, y0 - 6, [[7, 4], [9, 0]], S, { lw: 2.4 }); mould(s, -324, 324, -432, [[8, 4]], S, {}); mould(s, -324, 324, -676, [[8, 6], [7, 2]]);
  s.crack(-120, -650, 95, 60); s.spots([-320, -670, 320, -430], 40, { a: .4 }); return s.haze(AIR, .14, .16);
}
/** volta: un ventaglio di costoloni che nasce da ogni pilastro e si perde nel buio */
export function vault(seed = 4) {
  const s = new Sheet([-326, -1040, 326, -652], { scale: 1, seed, warp: 5, wave: 240 }), p = box(-326, -1040, 652, 390); s.wash(p, { ...D, c: '#332f3b' }, { bloom: .5, sh: .3 }); s.hatch(p, { tone: (x, y) => .35 + .75 * smooth(-690, -900, y) - .3 * smooth(200, 0, Math.abs(x)) * smooth(-820, -660, y), ang: 24, gap: 6, w: 2.4 });
  // occhio nel muro alto, cieco da secoli
  s.part(oval(0, -742, 54, 54), S, { lw: 3 }); s.part(oval(0, -742, 40, 40), { c: '#7f86a0', s: '#3c4058', l: '#e9edf4', k: INK, bloom: .4 }, { lw: 2.6, hat: 0, hi: 0 }); s.glow(-8, -752, 34, '#e6ebf5', .55); for (let i = 0; i < 12; i++) { const a = i * 30 * DEG; s.pen([[Math.cos(a) * 41, -742 + Math.sin(a) * 41], [Math.cos(a) * 53, -742 + Math.sin(a) * 53]], 1.8, { a: .8 }); }
  for (const f of [-1, 1]) for (const [k, w, top] of [[.2, 15, -1060], [.46, 20, -1040], [.86, 26, -990]]) { const l = curve([[f * 322, -654], [f * (322 - 34 * k), -720], [f * (322 - 130 * k), -826], [f * (322 - 262 * k), -930], [f * (322 - 380 * k), top]]), r = l.map(([x, y], i) => [x - f * w * (1 - .3 * i / l.length), y + w * .5 * i / l.length]); s.part([...l, ...r.reverse()], S, { lw: 2.6, hat: .8, hi: .6, sh: .8 }); }
  s.grad(p, 0, -1040, 0, -650, [[0, hex('#0c0b0f', .96)], [.45, hex('#0c0b0f', .74)], [.72, hex('#0c0b0f', .3)], [1, hex('#0c0b0f', .1)]]); mould(s, -326, 326, -668, [[8, 4], [8, 0]]); return s.haze(AIR, .02, .1);
}

/** pala d'aerazione: gira piano dentro l'occhio del muro */
export function fan(seed = 14) { const s = new Sheet([-42, -42, 42, 42], { scale: 1.2, seed, warp: .6, wave: 60 }), m = { ...M.iron, c: '#26242e', s: '#0c0b10', l: '#8d8b9a' }; for (let i = 0; i < 5; i++) { const P = p => turn(p, i * 72 * DEG, 0, 0); s.part(P(curve([[3, -6, 1], [12, -20], [22, -35], [6, -38], [-10, -34], [-6, -18], [-3, -6, 1]], true)), m, { lw: 2, hat: .5, hg: 4, hiw: 1.4 }); } s.part(oval(0, 0, 9, 9), m, { lw: 2, hat: 0 }); s.flat(oval(0, 0, 2.6, 2.6), '#8d8b9a'); return s; }

const FR = { ...M.brass, c: '#8d6432', s: '#2b1812' };
export function frame(s, x, y, w, h, fn, { rot = 0, m = FR, t = 13, glass = true } = {}) {
  const P = (p) => turn(p, rot * DEG, x, y), o = P(box(x - w / 2, y - h / 2, w, h)), i = P(box(x - w / 2 + t, y - h / 2 + t, w - 2 * t, h - 2 * t)); s.drop(o, 9, 12, .55, 6); s.part(o, m, { lw: 3, hiw: 3, hi: .95, hat: .6 });
  for (const [a, b] of [[0, 0], [1, 1], [2, 2], [3, 3]]) s.pen([o[a], i[b]], 1.8); s.part(i, { c: '#2a2630', s: '#0d0b10', l: '#6b636c', k: INK }, { lw: 2.4, hat: 0, hi: 0 }); s.clip(i, () => fn(x, y, w - 2 * t, h - 2 * t, P)); if (glass) { s.clip(i, () => { s.flat(P([[x - w * .1, y - h / 2], [x + w * .12, y - h / 2], [x - w * .3, y + h / 2], [x - w * .5, y + h / 2]]), '#cfd3e0', .07); }); } s.contour(i, 2.2); s.pen([[x, y - h / 2 - 2], [x - 2, y - h / 2 - 20]], 1.6); s.flat(oval(x - 2, y - h / 2 - 21, 3, 3), INK);
}
/** busto senza volto: chiunque, tutti */
export function bust(s, x, y, k, { c = '#141118', hair = 0, tie = '#6b2c36', tilt = 0 } = {}) {
  const P = p => turn(p.map(([u, v, e]) => [x + u * k, y + v * k, e]), tilt * DEG, x, y); const m = { c, s: '#08070a', l: '#8f868c', k: '#050406' };
  s.part(curve(P([[-58, 76, 1], [-54, 40], [-34, 24], [-13, 16], [-12, 0, 1], [12, 0, 1], [13, 16], [34, 24], [54, 40], [58, 76, 1]]), true), m, { lw: 2.2, hat: .3, hi: .5 }); s.part(P([[-12, 17], [0, 34], [12, 17], [8, 12], [-8, 12]]), M.paper, { lw: 1.4, hat: 0, hi: 0 }); s.part(P([[-4, 26], [4, 26], [7, 62], [0, 74], [-7, 62]]), { ...M.wine, c: tie }, { lw: 1.6, hat: .4, hi: .3 });
  s.part(curve(P([[-22, -28], [-21, -8], [-10, 8], [8, 9], [20, -6], [23, -28], [16, -48], [-2, -54], [-17, -46]]), true), { ...m, c: mix(c, '#4b444e', .35) }, { lw: 2.2, hat: .8, hi: .6 });
  if (hair === 1) s.part(curve(P([[-25, -22], [-29, -46], [-8, -64], [18, -58], [29, -36], [25, -18], [18, -38], [-4, -44], [-19, -36]]), true), m, { lw: 1.8, hat: 0, hi: .5 }); if (hair === 2) { s.part(curve(P([[-26, -10], [-30, -40], [-12, -62], [14, -62], [30, -38], [30, 22], [20, 10], [20, -30], [-16, -36], [-20, 12], [-29, 20]]), true), m, { lw: 1.8, hat: 0, hi: .5 }); } if (hair === 3) for (const f of [-1, 1]) s.pen(curve(P([[f * 23, -34], [f * 31, -22], [f * 25, -8]])), 4 * k, { c: '#050406' });
}
/** pannelli per chiudere un'arcata (dentro l'apertura, 500×404) */
export function panel(kind, seed = 5) {
  const s = new Sheet([-262, -416, 262, 6], { scale: 1.2, seed, warp: 4, wave: 200 }), O = gothic(0, 8, 516, 414, 1.02);
  s.wash(O, { ...D, c: '#474252' }, { bloom: .55 }); ashlar(s, O, { h: 38, keep: .42, a: .55 }); s.clip(O, () => s.hatch(O, { tone: (x, y) => .95 * smooth(150, 262, Math.abs(x) + .4 * Math.max(0, -y - 250)) + .35 * smooth(-300, -410, y), ang: 40, gap: 5.4 }));
  // boiserie: riquadri di legno con il battiscopa mangiato
  const W = M.woodD; s.clip(O, () => { s.part(box(-262, -118, 524, 126), W, { lw: 3, hat: .5, sh: .5 }); mould(s, -262, 262, -128, [[7, 0], [6, 0]], M.wood, { lw: 2.2 }); for (let i = 0; i < 7; i++) { const x = -248 + i * 72; s.part(box(x, -104, 58, 76), { ...W, c: '#4f3733' }, { lw: 2, hat: .7, hi: .5, hiw: 1.8 }); s.pen([[x + 6, -30], [x + 52, -30]], 1.3, { c: W.l, a: .4 }); } s.part(box(-262, -20, 524, 26), W, { lw: 2.4, hat: .4 }); });
  if (kind === 'ritratti') { // impiegati del mese: sempre lo stesso mese
    frame(s, -166, -236, 84, 108, (x, y) => { s.glow(x, y - 10, 60, '#8b8085', .5); bust(s, x, y + 10, .68, { hair: 2 }); }, { rot: -5, t: 10 }); frame(s, -52, -284, 122, 156, (x, y) => { s.glow(x, y - 24, 100, '#9a8f92', .55); bust(s, x, y + 14, 1, { hair: 1, tie: '#8d6432' }); }, { rot: 1 }); frame(s, 82, -272, 108, 136, (x, y) => { s.glow(x, y - 20, 90, '#8b8085', .5); bust(s, x, y + 12, .86, { hair: 0 }); }, { rot: -2 }); s.part(box(-92, -196, 80, 17), M.brass, { lw: 1.8, hat: 0 }); s.letters('IMPIEGATO DEL MESE', -52, -187, 10.5, '#2b1812', { jit: .02 });
    s.flat(box(150, -256, 56, 72), '#5b5564', .55); s.pen([[178, -258], [177, -264]], 3); // il posto di un quadro tolto
  }
  if (kind === 'boiserie') { for (const [x, y, r] of [[-120, -250, -3], [20, -240, 2]]) { frame(s, x, y, 104, 84, () => { s.scribble(x - 34, y - 18, 68, 5, { gap: 9, c: '#b9a98f', a: .5 }); }, { rot: r, t: 9 }); } s.part(oval(150, -258, 34), M.iron, { lw: 3 }); s.part(oval(150, -258, 25), M.paper, { lw: 1.8, hat: .3 }); s.pen([[150, -258], [150, -277]], 2.4); s.pen([[150, -258], [138, -246]], 3); }
  s.crack(-200, -330, 70, 90); s.clip(O, () => { s.lit(-262, 0, 120, '#120f16', .7, 2); s.lit(262, 0, 120, '#120f16', .7, 2); s.lit(0, -420, 170, '#120f16', .6, .8); }); return s.haze(AIR, .07, .18);
}
/** pannello con la bifora: il vetro è vuoto, dietro si vede piovere */
export function windowPanel(seed = 6) {
  const s = panel('nudo', seed), O = gothic(0, -140, 296, 262, 1.04), F = gothic(0, -134, 340, 296, 1.04), G2 = [];
  s.part(F, S, { lw: 3, hat: .5 }); s.part(O, D, { lw: 2.6, hat: .6 }); for (const x of [-70, 70]) G2.push(gothic(x, -146, 116, 176, 1.1)); const c = [0, -330], q = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; q.push(oval(c[0] + Math.cos(a) * 17, c[1] + Math.sin(a) * 17, 15, 15)); }
  for (const p of [...G2, ...q]) s.hole(p); s.hole(oval(...c, 13));
  for (const p of G2) { const x = (p[0][0] + p[p.length - 1][0]) / 2; s.clip(p, () => { for (let i = -3; i < 12; i++) { s.pen([[x - 60, -330 + i * 27], [x + 60, -330 + i * 27 + 78]], 2.1, { a: .92, tin: 0, tout: 0 }); s.pen([[x + 60, -330 + i * 27], [x - 60, -330 + i * 27 + 78]], 2.1, { a: .92, tin: 0, tout: 0 }); } for (let i = 0; i < 8; i++) { const u = x + s.rnd(-48, 48), v = s.rnd(-300, -160); s.flat([[u, v - 13], [u + 10, v], [u, v + 13], [u - 10, v]], s.pick(['#d9a85c', '#8a4350', '#dfe2ea', '#6f8d8c']), .34); } }); s.contour(p, 3); s.chisel(p.slice().reverse(), { c: '#efe6da', w: 2.2, a: .75, dir: [.5, .5], inset: -1.6 }); }
  for (const p of q) s.contour(p, 2.2); mould(s, -178, 178, -146, [[8, 8], [10, 2], [7, -8]], S);
  for (const [x, l] of [[-120, 40], [36, 62], [128, 30]]) s.pen([[x, -120], [x + 2, -120 + l * .6], [x - 1, -120 + l]], 3.4, { c: '#15131a', a: .3, tin: .05, tout: .7 }); return s;
}
