/** COMPONENTI che si muovono: interruttori, pallini, barre, stelle… Le stesse forme che si vedono sugli schermi, disegnate a mano e a pezzi */
import { HAND, RED, UI, bone, fangs, pill } from './beast.mjs';
import { BONE, CARD, FLESH, INK, M, RIM, box, clamp, curve, cut, leaf, lerp, mat, mix, oval, rim, rod, round, screw, turn } from './crew.mjs';

const BLUE = mat('#4a6ca8', { l: '#c9d8ee' }), GOLD = mat('#c08a35', { l: '#ffe6ac' }), GREY = mat('#8b838c', { l: '#e6dfe2' }), CREAMY = { ...CARD, c: '#eee4d2' };
/** graffi e macchie: niente esce nuovo da un cassetto */
const wear = (S, p, b, n = 5) => S.clip(p, () => { for (let i = 0; i < n; i++) { const x = S.rnd(b[0], b[2]), y = S.rnd(b[1], b[3]), a = S.rnd(-.6, .6), l = S.rnd(12, 40); S.pen([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 2, { a: .5 }); S.pen([[x + 1, y + 2], [x + Math.cos(a) * l, y + 2 + Math.sin(a) * l]], 1.4, { c: '#fff6e2', a: .5 }); } });

// ================================================================== INTERRUTTORE
export function toggleTrack(on) {
  const S = leaf([-190, -112, 190, 112], 501), p = round(-172, -92, 344, 184, 91), q = round(-150, -70, 300, 140, 69), m = on ? BLUE : GREY; cut(S, p, mat('#d8cdbd', { l: '#fff8ea' }), { lw: 6, hat: .8, hg: 7, hi: 1, hiw: 4 }, 6); wear(S, p, [-160, -88, 160, 88], 6);
  S.part(q, { ...m, s: on ? '#1c2a4c' : '#3a333c' }, { lw: 5, hat: 1, hg: 7, hw: 2.6, hi: 0, tone: (x, y) => clamp((-y + 12) / 90) * .9 + clamp((Math.abs(x) - 90) / 60) * .4 }); if (on) S.clip(q, () => S.glow(-70, 6, 110, '#a9c8f5', .5, .8));
  // 1 e 0, incisi: chi li ha messi al rovescio non lavora più qui
  if (on) { S.pen([[-112, -26], [-112, 28]], 13, { c: '#f3eadc', tin: .02, tout: .02 }); } else S.pen(oval(112, 1, 19, 25, 0, 6.4, 40), 10, { c: '#e6dfe2', tin: 0, tout: 0 });
  for (const [x, a] of [[-160, 20], [160, -50]]) S.flat(oval(x, 0, 5, 5), INK, .8); return S;
}
export function toggleKnob() {
  const S = leaf([-96, -96, 96, 96], 503), p = oval(0, 0, 80, 79); S.flat(oval(4, 10, 84, 82), '#0f0d12', .35); cut(S, p, CREAMY, { lw: 6, hat: .9, hg: 7, hw: 2.4, hi: 1, hiw: 4, bloom: .24 }, 5); S.contour(oval(0, 0, 68, 67), 2.6, { c: '#a2938c', a: .8, gap: .3, twice: 0 }); return S;
}
/** saetta */
export function bolt(i = 0) { const S = leaf([-30, -60, 40, 62], 505 + i), p = [[[4, -54], [-20, 4], [-2, 2], [-12, 54], [26, -12], [6, -9], [22, -54]], [[-6, -50], [-22, 10], [0, 4], [-4, 52], [24, -4], [8, -4], [14, -50]]][i]; S.flat(p.map(([x, y]) => [x * 1.24, y * 1.12]), INK); S.part(p, { ...GOLD, c: '#f1c860' }, { lw: 0, hat: 0, hi: 1, hiw: 3 }); return S; }

// ================================================================== UNA SOLA RISPOSTA
export function radioRing(on) {
  const S = leaf([-100, -100, 100, 100], 511 + on), o = oval(0, 0, 84, 83), n = oval(0, 0, 54, 53); if (on) { cut(S, o, CREAMY, { lw: 6, hat: .8, hg: 7, hi: 1, hiw: 4 }, 6); S.part(oval(0, 0, 66, 65), BLUE, { lw: 4.4, hat: .6, hi: 0 }); S.part(n, { ...CARD, c: '#faf2e2' }, { lw: 4.4, hat: .4, hi: 0 }); wear(S, o, [-80, -80, 80, 80], 3); }
  else { cut(S, o, mat('#7f7884', { l: '#cfc7d2' }), { lw: 5, hat: 1.1, hg: 7, hi: .7, hiw: 3 }, 4); S.part(oval(0, 0, 66, 65), mat('#565060'), { lw: 4, hat: .8, hi: 0 }); S.part(n, { ...FLESH, c: '#2a2430', s: '#120f16' }, { lw: 5, hat: 1, hg: 6, hi: 0, tone: (x, y) => .55 + clamp(-y / 70) }); S.crack(-40, -58, 70, 40, { w: 3 }); }
  // tre tacche sul bordo: si vede che gira
  for (const a of [200, 320, 80]) { const c = Math.cos(a / 57.3), s = Math.sin(a / 57.3); S.pen([[c * 70, s * 70], [c * 82, s * 82]], 6, { a: .85, tin: 0, tout: 0 }); } return S;
}
export function radioTag(t) { const S = leaf([-34, -14, 34, 60], 515 + t.charCodeAt(0)), p = [[-20, 6], [0, -8], [20, 6], [22, 50], [-21, 48]]; cut(S, p, { ...M.paper, c: '#e4d5b6' }, { lw: 4, hat: .5 }, 4); S.part(oval(0, 6, 5, 5), M.iron, { lw: 2, hat: 0 }); S.letters(t, 0, 31, 36, RED, { weight: 600, jit: .02 }); return S; }

// ================================================================== NOVANTANOVE PER CENTO
/** la barra stesa, 560 di lungo: vuota (0) o piena (1). Il gioco la piega e scopre la parte piena fin dove serve */
export function barStrip(full) {
  const S = leaf([-20, -64, 600, 64], 521 + full), p = round(0, -52, 580, 104, 51), q = round(14, -37, 552, 74, 36); if (!full) { cut(S, p, mat('#cfc4b6', { l: '#fff8ea' }), { lw: 6, hat: .9, hg: 7, hi: 1, hiw: 4 }, 6); S.part(q, { ...FLESH, c: '#4b434e', s: '#1b161e' }, { lw: 4.4, hat: .9, hg: 7, hi: 0, tone: (x, y) => .4 + clamp(-y / 40) * .7 }); for (let i = 1; i < 10; i++) S.pen(curve([[14 + i * 55, -50], [16 + i * 55, -44], [15 + i * 55, -38]]), 3.4, { a: .8 }); wear(S, p, [20, -50, 560, -38], 8); }
  else { S.part(q, { ...GOLD, c: '#c98d33' }, { lw: 0, hat: 0, hi: 0 }); S.clip(q, () => { for (let i = -1; i < 14; i++) S.flat([[i * 46, 40], [i * 46 + 24, 40], [i * 46 + 62, -40], [i * 46 + 38, -40]], '#8f4a35', .85); }); S.hatch(q, { ang: 4, gap: 7, w: 2.4, tone: (x, y) => clamp((y - 2) / 40) }); S.pen([[30, -25], [548, -25]], 5, { c: '#ffe9b8', a: .7 }); S.contour(q, 4.6, { gap: 0 }); } return S;
}
export function barHead() { const S = leaf([-110, -100, 110, 100], 525), p = curve([[-84, 6], [-72, -58], [-8, -82], [62, -62], [86, 0], [66, 62], [0, 80], [-66, 60]], true); cut(S, p, mat('#cfc4b6', { l: '#fff8ea' }), { lw: 6.4, hat: 1, hg: 7, hw: 2.6, hi: 1, hiw: 4 }, 6); S.pen(curve([[-58, 40], [-30, 56], [2, 60]]), 3, { a: .6 }); wear(S, p, [-70, -60, 70, 60], 4); return S; }
/** cappellino di carta delle feste: lo tiene in testa dal lancio del 2016 */
export function partyHat() { const S = leaf([-56, -120, 56, 20], 527), p = [[-44, 6, 1], [2, -96, 1], [42, 4, 1], [0, 15]], q = curve(p, true); cut(S, q, mat('#8f3f43', { l: '#f0b0a0' }), { lw: 5, hat: .8, hi: 1, hiw: 3 }, 5); S.clip(q, () => { for (const [x, y] of [[-14, -10], [12, -32], [4, -64], [26, -6], [-24, 6]]) S.part(oval(x, y, 7, 7), CARD, { lw: 0, hat: 0, hi: 0 }); }); for (const a of [-150, -115, -80, -45]) S.pen([[2, -94], [2 + Math.cos(a / 57.3) * 22, -94 + Math.sin(a / 57.3) * 22]], 5, { c: '#e2b45a' }); S.pen(curve([[-44, 6], [0, 16], [42, 4]]), 5); return S; }
export function confetti(i) { const S = leaf([-16, -16, 16, 16], 529 + i), c = ['#c98d33', '#8f3f43', '#4a6ca8', '#6c8a66'][i]; S.part([[-11, -6], [9, -10], [12, 6], [-8, 10]], mat(c), { lw: 2.6, hat: 0, hi: .8 }); return S; }

// ================================================================== CINQUE STELLE
const starP = (R, r = .52, n = 5, a0 = -90) => Array.from({ length: n * 2 }, (_, i) => { const a = (a0 + i * 180 / n) / 57.2958, q = i % 2 ? R * r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
/** punte appena arrotondate, come nelle icone */
const soft = (R, r = .56) => curve(starP(R, r).flatMap(([x, y], i, L) => { if (i % 2) return [[x, y]]; const u = L[(i + 9) % 10], v = L[(i + 1) % 10], k = .16; return [[lerp(x, u[0], k), lerp(y, u[1], k)], [x * .97, y * .97], [lerp(x, v[0], k), lerp(y, v[1], k)]]; }), true);
export function starBody() {
  const S = leaf([-200, -200, 200, 190], 541), p = soft(182, .6); cut(S, p, { ...GOLD, c: '#c9923a', bloom: .4 }, { lw: 7, hat: 1, hg: 7.4, hw: 2.8, hi: 1, hiw: 5, cross: .5 }, 7); for (const [a, l] of [[-90, 92], [-18, 96], [54, 88], [126, 88], [198, 96]]) { const c = Math.cos(a / 57.3), s = Math.sin(a / 57.3); S.pen([[c * 66, s * 66], [c * (66 + l * .7), s * (66 + l * .7)]], 4, { a: .6, tin: .2, tout: .7 }); S.pen([[c * 66 - 3, s * 66 - 3], [c * (62 + l * .7) - 3, s * (62 + l * .7) - 3]], 2.6, { c: '#ffe6ac', a: .7, tin: .2, tout: .7 }); }
  wear(S, p, [-120, -100, 120, 120], 7); return S;
}
export function starMini(on) { const S = leaf([-58, -58, 58, 58], 543 + on), p = soft(46, .56); if (on) { S.glow(0, 0, 56, '#ffd98a', .4); cut(S, p, { ...GOLD, c: '#e8b34c' }, { lw: 4.6, hat: .5, hg: 6, hi: 1, hiw: 3 }, 4); } else { S.flat(p, '#241e26', .75); S.contour(p, 5, { c: '#9a8f97', gap: .3 }); } return S; }
export function monocle() { const S = leaf([-60, -56, 60, 130], 545); S.pen(curve([[40, 20], [52, 60], [30, 100], [44, 124]]), 4.4, { c: '#ffe2a6' }); S.pen(oval(0, 0, 44, 43, 0, 6.5, 50), 17, { tin: 0, tout: 0 }); S.pen(oval(0, 0, 44, 43, 0, 6.5, 50), 9, { c: '#c99a3a', tin: 0, tout: 0 }); S.pen(oval(-1, -2, 44, 43, 3.4, 5.4, 30), 3, { c: '#fff0c4' }); return S; }
export function tache() { const S = leaf([-80, -30, 80, 40], 547); for (const f of [-1, 1]) { const p = curve([[0, -8, 1], [f * 22, -18], [f * 46, -4], [f * 70, -14, 1], [f * 56, 18], [f * 26, 20], [0, 6, 1]], true); cut(S, p, mat('#2c2430', { l: '#a99fae' }), { lw: 4, hat: .3, hi: 1, hiw: 3 }, 3); } return S; }
export function scorePad() { const S = leaf([-66, -92, 66, 20], 549), p = turn(box(-46, -78, 92, 88), -.06, 0, 0); cut(S, p, mat('#6a4838'), { lw: 5, hat: .8 }, 5); S.part(turn(box(-38, -68, 76, 72), -.04, 0, 0), M.paper, { lw: 3.4, hat: .4 }); S.scribble(-28, -46, 56, 3, { gap: 13, lw: 2.6 }); S.letters('2/5', 6, -4, 26, RED, { font: HAND, weight: 400 }); S.part(round(-18, -88, 36, 20, 5), M.brass, { lw: 3.4, hat: .4 }); return S; }

export const groups = {
  toggle: { 'tg-on': () => toggleTrack(1), 'tg-off': () => toggleTrack(0), 'tg-knob': () => toggleKnob(), 'tg-bolt0': () => bolt(0), 'tg-bolt1': () => bolt(1) },
  radio: { 'rd-on': () => radioRing(1), 'rd-off': () => radioRing(0), 'rd-A': () => radioTag('A'), 'rd-B': () => radioTag('B'), 'rd-C': () => radioTag('C') },
  progress: { 'pg-bar': () => barStrip(0), 'pg-fill': () => barStrip(1), 'pg-head': () => barHead(), 'pg-hat': () => partyHat(), ...Object.fromEntries([0, 1, 2, 3].map(i => ['pg-c' + i, () => confetti(i)])) },
  stars: { 'st-body': () => starBody(), 'st-lit': () => starMini(1), 'st-dim': () => starMini(0), 'st-mono': () => monocle(), 'st-tache': () => tache(), 'st-pad': () => scorePad() },
};
export { bone, fangs, mix, rim, rod, screw, RIM, UI, pill, BONE };

// ================================================================== CERCA
export function lens() { const S = leaf([-176, -176, 176, 176], 561), o = oval(0, 0, 134, 133, 0, 6.6, 90); for (const [w, c] of [[60, RIM], [48, INK], [36, '#3f5b8c']]) S.pen(o, w, { c, tin: 0, tout: 0 }); S.pen(oval(0, 0, 146, 145, 0, 6.6, 90), 5, { c: '#1c2a4c', tin: 0, tout: 0 }); S.pen(oval(0, 0, 134, 133, 3.3, 5.1, 40), 9, { c: '#a9c0e4', a: .85 }); S.pen(oval(0, 0, 121, 120, .3, 2.2, 40), 6, { c: '#16213c', a: .8 }); for (const a of [20, 110, 200, 290]) screw(S, Math.cos(a / 57.3) * 134, Math.sin(a / 57.3) * 134, 9, a, '#c99a3a'); return S; }
export function lensGlass() { const S = leaf([-124, -124, 124, 124], 563), o = oval(0, 0, 118, 117); S.flat(o, '#a9c0d4', .2); S.clip(o, () => { S.glow(-40, -56, 90, '#f6fbff', .5); for (const [x, w] of [[-60, 26], [-20, 10]]) S.flat([[x, -120], [x + w, -120], [x + w - 80, 40], [x - 80, 40]], '#f3f8fb', .26); S.pen(oval(0, 0, 104, 103, .4, 1.7, 30), 9, { c: '#f3f8fb', a: .5 }); }); return S; }
export function handle() { const S = leaf([-44, -14, 44, 214], 565); cut(S, round(-17, -10, 34, 54, 8), M.brass, { lw: 5, hat: .7, cyl: 1, hi: 1 }, 5); const p = curve([[-20, 40, 1], [-27, 80], [-24, 150], [-30, 196, 1], [30, 196, 1], [24, 150], [27, 80], [20, 40, 1]], true); cut(S, p, mat('#6d3a46', { l: '#e6a79c' }), { lw: 6, hat: 1, hg: 7, hi: 1, hiw: 4 }, 5); for (const y of [60, 176]) S.pen(curve([[-26, y], [0, y + 5], [26, y]]), 4, { a: .85 }); return S; }
/** il campo di ricerca: il gioco ci scrive dentro */
export function field() { const S = leaf([-176, -48, 176, 48], 567), p = round(-164, -36, 328, 72, 36); cut(S, p, CREAMY, { lw: 6, hat: .7, hg: 7, hi: 1, hiw: 3.6 }, 5); S.contour(round(-155, -28, 310, 56, 28), 3, { c: '#7d8fb0', a: .8, gap: .3, twice: 0 }); S.pen(oval(-130, -3, 12, 12, 0, 6.5, 30), 6, { c: '#46669f', tin: 0, tout: 0 }); S.pen([[-121, 7], [-110, 18]], 7, { c: '#46669f', tin: 0, tout: 0 }); return S; }

// ================================================================== PALLINO ROSSO
export function dotBall() { const S = leaf([-92, -92, 92, 92], 571), o = oval(0, 0, 76, 75); cut(S, o, { ...mat('#a8342f', { l: '#ffb7a0' }), s: '#3a0d12' }, { lw: 6, hat: 1, hg: 7, hw: 2.6, hi: 1, hiw: 5, bloom: .4 }, 6); S.flat(oval(-30, -42, 17, 9, 0, 6.3, 20), '#ffe4d4', .75); S.flat(oval(-50, -20, 6, 9), '#ffe4d4', .5); return S; }
export function dotHorn() { const S = leaf([-26, -58, 26, 12], 573), p = curve([[-17, 4, 1], [-14, -24], [8, -48, 1], [12, -20], [17, 4, 1]], true); cut(S, p, mat('#3a1a20', { l: '#e09a86' }), { lw: 4.6, hat: .6, hi: 1, hiw: 3 }, 4); return S; }

// ================================================================== FOGLIO DI CALCOLO
const CELLS = ['1.204', '0', '=A1+B2', '31/02', '−7%', '???', '0', '12,5', 'VERO', '#####', '3', 'n/d'];
export function cell(i) { const S = leaf([-88, -58, 88, 58], 581 + i), p = round(-78, -46, 156, 92, 8); cut(S, p, i % 4 === 3 ? { ...CARD, c: '#dfe3d2' } : i % 3 === 1 ? { ...CARD, c: '#e3dccf' } : CARD, { lw: 5, hat: .7, hg: 7, hi: 1, hiw: 3 }, 5); S.contour(round(-70, -38, 140, 76, 5), 2.6, { c: '#7d8fb0', a: .7, gap: .4, twice: 0 }); S.letters(CELLS[i], 0, 24, 27, i === 9 ? RED : '#4b4048', { jit: .02 }); return S; }
export function cellHead(i) { const S = leaf([-88, -44, 88, 44], 595 + i), p = round(-78, -32, 156, 64, 8); cut(S, p, BLUE, { lw: 5, hat: .8, hg: 7, hi: 1, hiw: 3 }, 5); S.letters('ABCD'[i], 0, 2, 42, '#fbf3e4', { jit: .02 }); return S; }
export function cellEyes(k) { const S = leaf([-54, -30, 54, 30], 601), y = 0; for (const f of [-1, 1]) { const x = f * 24; if (k === 'shut') S.pen(curve([[x - 15, y - 2], [x, y + 6], [x + 15, y - 2]]), 6); else if (k === 'ouch') for (const s of [-1, 1]) S.pen([[x - 12, y - 12 * s], [x + 12, y + 12 * s]], 6.4, { tin: 0, tout: 0 }); else { S.flat(oval(x, y, 20, 20), INK); S.part(oval(x, y, 16, 16), { ...CARD, c: '#f6ecda' }, { lw: 0, hat: 0, hi: 0 }); S.flat(oval(x + 1, y + 3, 7.4, 7.4), INK); S.flat(oval(x - 2, y, 2.6, 2.2), '#fffaf0'); if (k === 'mad') { S.flat([[x - 24, y - 24], [x + 24, y - 24], [x + (f < 0 ? 20 : -20), y - 2], [x + (f < 0 ? -20 : 20), y - 14]], INK); } else S.flat([[x - 22, y - 24], [x + 22, y - 24], [x + 20, y - 8], [x - 20, y - 8]], '#a99fae'); } } return S; }
/** le zampette in due pose: marciano a scatti, come in una vecchia sala giochi */
export function cellLegs(i) { const S = leaf([-60, -10, 60, 44], 605 + i); for (const f of [-1, 1]) { const q = i ? [[f * 34, -4], [f * 50, 10], [f * 40, 28]] : [[f * 34, -4], [f * 26, 12], [f * 34, 28]]; S.pen(curve(q), 16, { c: RIM, tin: 0, tout: 0 }); S.flat(oval(q[2][0] + f * 4, 29, 14, 9), RIM); S.pen(curve(q), 9, { tin: 0, tout: 0 }); S.flat(oval(q[2][0] + f * 4, 29, 10.5, 6.4), INK); } return S; }
export function cellErr(i) { const S = leaf([-66, -32, 66, 32], 609 + i), p = [[-56, -14], [-40, -25], [-20, -17], [4, -26], [24, -17], [44, -24], [57, -8], [50, 12], [36, 22], [12, 17], [-10, 25], [-30, 16], [-50, 21]]; cut(S, p, mat('#96342f', { l: '#ffb7a0' }), { lw: 4.6, hat: .6, hi: 1, hiw: 3 }, 4); S.letters(['#REF!', '#N/D', '#DIV/0!'][i], 0, 0, i === 2 ? 27 : 32, '#fbf3e4', { jit: .03 }); return S; }

// ================================================================== TRASCINA E RILASCIA
export function pointer() { const S = leaf([-30, -20, 190, 290], 611), p = [[0, 0], [0, 214], [48, 172], [82, 254], [122, 236], [88, 158], [152, 154]]; cut(S, p, { ...CARD, c: '#f3ebdb' }, { lw: 9, hat: 1, hg: 7.4, hw: 2.8, hi: 1, hiw: 5 }, 7); wear(S, p, [6, 60, 90, 200], 5); return S; }
export function glove(shut) { const S = leaf([-110, -130, 110, 120], 613 + shut), w = { ...CARD, c: '#f3ebdb' }; const palm = curve([[-58, 20], [-56, -18], [-20, -34], [34, -32], [62, -8], [60, 40], [40, 78], [-30, 80], [-54, 52]], true); if (!shut) for (const [x, l, a] of [[-44, 74, -14], [-14, 92, -4], [18, 90, 5], [48, 70, 15]]) { const p = turn(round(x - 15, -20 - l, 30, l + 20, 15), a / 57.3, x, -10); cut(S, p, w, { lw: 6, hat: .5, hi: 1, hiw: 3.6 }, 5); } else for (const [i, x] of [-44, -14, 17, 46].entries()) { const p = round(x - 17, -62 + (i % 3 ? 0 : 6), 34, 52, 16); cut(S, p, w, { lw: 6, hat: .6, hi: 1, hiw: 3.6 }, 5); } cut(S, palm, w, { lw: 6.4, hat: 1, hg: 7, hi: 1, hiw: 4 }, 4); const th = turn(round(-100, -6, 66, 30, 15), shut ? .5 : -.5, -50, 10); cut(S, th, w, { lw: 6, hat: .5, hi: 1, hiw: 3 }, 4); for (const x of [-22, 4, 30]) S.pen([[x, 4], [x + 1, 36]], 4.4, { a: .8 }); cut(S, round(-44, 78, 80, 26, 10), mat('#2c2733', { l: '#cbbfd2' }), { lw: 5, hat: .4 }, 4); return S; }
export function hourglass() { const S = leaf([-80, -120, 80, 120], 617), g = curve([[-46, -84, 1], [-44, -52], [-10, -8], [-10, 8], [-44, 52], [-46, 84, 1], [46, 84, 1], [44, 52], [10, 8], [10, -8], [44, -52], [46, -84, 1]], true); S.flat(g, '#c9d4d2', .55); S.clip(g, () => { S.part(curve([[-40, -52, 1], [-8, -8], [8, -8], [40, -52, 1], [0, -44]], true), mat('#d9a254'), { lw: 3, hat: .4 }); S.part(curve([[-46, 86, 1], [-20, 46], [0, 34], [22, 48], [46, 86, 1]], true), mat('#d9a254'), { lw: 3, hat: .6 }); S.pen([[0, -8], [0, 40]], 4, { c: '#d9a254' }); S.flat([[-34, -84], [-22, -84], [-30, -40], [-38, -46]], '#fffaf0', .7); }); S.contour(g, 6, { gap: 0 }); for (const y of [-98, 84]) cut(S, round(-62, y, 124, 20, 8), M.woodD, { lw: 5.4, hat: .7, hi: 1, hiw: 3 }, 5); for (const x of [-54, 54]) rod(S, [[x, -80], [x, 80]], 7, '#6a4838', { line: 3, rimW: 0, l: '#d8a878' }); return S; }
Object.assign(groups, {
  search: { 'sr-lens': () => lens(), 'sr-glass': () => lensGlass(), 'sr-handle': () => handle(), 'sr-field': () => field() },
  badge: { 'bd-ball': () => dotBall(), 'bd-horn': () => dotHorn() },
  cells: { ...Object.fromEntries(CELLS.map((_, i) => ['cl-' + i, () => cell(i)])), ...Object.fromEntries([0, 1, 2, 3].map(i => ['cl-h' + i, () => cellHead(i)])), ...Object.fromEntries(['open', 'shut', 'mad', 'ouch'].map(k => ['cl-e-' + k, () => cellEyes(k)])), 'cl-l0': () => cellLegs(0), 'cl-l1': () => cellLegs(1), ...Object.fromEntries([0, 1, 2].map(i => ['cl-x' + i, () => cellErr(i)])) },
  cursor: { 'cu-arrow': () => pointer(), 'cu-open': () => glove(0), 'cu-shut': () => glove(1), 'cu-glass': () => hourglass() },
});
