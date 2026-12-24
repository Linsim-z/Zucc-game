/**
 * RIUNIONE RICORRENTE a pezzi: un tavolo che si è mangiato chi ci stava seduto. Il coperchio e la mascella sono due assi
 * di quercia, in mezzo c'è la bocca; la lingua è l'ordine del giorno. Come si muove lo decide src/foes/meeting.ts.
 *
 * Tutti i pezzi del tavolo hanno la stessa origine, il centro del piano, così combaciano senza misure da ricordare.
 */
import { DEG, INK, M, Sheet, box, clamp, curve, lerp, oval, round, smooth, turn } from '../brush.mjs';
import { CARD, FLESH, RED, UI, fangs, mat } from './beast.mjs';
import { PAPERS, mug, sheet, zed } from './bits.mjs';
import { cut, rim } from './folk.mjs';
import { hull } from './things.mjs';

const K = .78, leaf = (area, seed, o = {}) => new Sheet(area, { scale: K, seed, warp: 1.8, wave: 150, ...o });
const OAK = { ...mat('#7d5336', { l: '#ffdfb2' }), streak: .62, ang: 0, bloom: .42 }, OAKD = { ...mat('#5a3722', { l: '#f3c493' }), streak: .6, ang: 0 }, OAKK = { ...mat('#3a2418', { l: '#b98a62' }), streak: .5, ang: 0 };
export const RX = 620, RY = 88, SEATS = [-430, -146, 146, 430];
/** bordo del piano: un ovale squadrato, visto poco dall'alto */
const at = (a, kx = 1, ky = 1) => { const c = Math.cos(a), s = Math.sin(a); return [RX * kx * Math.sign(c) * Math.abs(c) ** .58, RY * ky * Math.sign(s) * Math.abs(s) ** .82]; };
const ring = (kx = 1, ky = 1, n = 120) => Array.from({ length: n }, (_, i) => at(i / n * 6.2832, kx, ky)), front = (kx = 1, n = 60) => Array.from({ length: n + 1 }, (_, i) => at(Math.PI - i / n * Math.PI, kx));
/** quanto scende la fascia davanti: gli angoli salgono, e il tavolo ghigna anche da chiuso */
const drop = x => lerp(96 - 30 * (x / 410) ** 2, 40, smooth(400, 620, Math.abs(x)));
const yf = x => { const t = clamp(Math.abs(x) / RX), c = t ** (1 / .58); return RY * Math.sqrt(Math.max(0, 1 - c * c)) ** .82; }, lip = (x0, x1, dy = 0, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, yf(x) + drop(x) + dy]; });

/** il piano, con la fascia intagliata a finestrelle gotiche e i due nodi del legno dove stanno gli occhi */
export function tableTop(seed = 211) {
  const S = leaf([-660, -130, 660, 230], seed), F = front(), low = F.map(([x, y]) => [x * .972, y + drop(x)]), ap = [...F, ...low.reverse()], top = ring();
  rim(S, hull([...top, ...low]), 6); S.part(ap, OAKD, { lw: 6, hat: 1, hg: 7, ha: 82, hi: 0 });
  S.clip(ap, () => { for (let i = -8; i <= 8; i++) { const x = i * 42; if (Math.abs(x) > 345) continue; const y = yf(x) + 18, h = drop(x) - 36, w = 15; S.part(curve([[x - w, y + h, 1], [x - w, y + h * .42], [x - w * .5, y + h * .12], [x, y, 1], [x + w * .5, y + h * .12], [x + w, y + h * .42], [x + w, y + h, 1]], true), OAKK, { lw: 3, hat: .9, hi: 0 }); S.pen(curve([[x + w + 2, y + h, 1], [x + w + 2, y + h * .4], [x + 2, y - 3]]), 2.4, { c: '#e8b98a', a: .75 }); }
    S.pen(low.map(([x, y]) => [x, y - 9]), 3, { a: .7 }); S.pen(F.map(([x, y]) => [x, y + 9]), 3.4, { a: .8 }); S.pen(F.map(([x, y]) => [x, y + 12]), 2.4, { c: '#e8b98a', a: .55 }); for (const f of [-1, 1]) for (let i = 0; i < 5; i++) S.pen(curve([[f * 560, yf(560) + 10 + i * 9], [f * 520, yf(520) + 4 + i * 13], [f * 480, yf(480) + 2 + i * 17]]), 2.2, { a: .5 }); });
  // i nodi: anelli del legno attorno agli occhi
  for (const f of [-1, 1]) { const x = f * 452, y = yf(452) + 40; for (const [r, w] of [[60, 2.4], [51, 3], [43, 4]]) S.pen([...oval(x, y, r, r * .66), [x + r, y]], w, { a: .8, tin: 0, tout: 0 }); S.part(oval(x, y, 38, 25), OAKK, { lw: 3.4, hat: .6, hi: 0 }); }
  S.part(top, OAK, { lw: 6, hat: .35, hg: 9, ha: 4, hi: 1, hiw: 5 }); S.clip(top, () => {
    // assi, filo d'ottone, lucido
    for (const v of [-46, -14, 20, 52]) S.pen(curve([[-RX, v * .9], [-200, v], [220, v + 1], [RX, v * .92]]), 2.6, { a: .55 }); S.dry([[-600, -80], [600, -80], [600, 84], [-600, 84]], '#2a160d', { n: 44, w: [3, 8], len: [90, 260], ang: 0, a: .22 }); S.dry([[-600, -80], [600, -80], [600, 84], [-600, 84]], '#ffd9a4', { n: 26, w: [3, 7], len: [80, 240], ang: 0, a: .16 });
    S.pen([...ring(.93, .84), at(0, .93, .84)], 5, { c: '#3a2114', a: .9, tin: 0, tout: 0 }); S.pen([...ring(.928, .83), at(0, .928, .83)], 2.8, { c: '#e2b061', a: .9, tin: 0, tout: 0 });
    for (const [x, y, r] of [[-262, 30, 23], [-240, 41, 23], [282, -30, 21], [60, 50, 20], [520, 12, 20]]) S.pen(oval(x, y, r, r * .36, .4, 5.9), 3.4, { c: '#301a10', a: .55, tin: .1, tout: .1 });
    // ogni volta che la riunione riparte qualcuno incide una tacca
    for (let i = 0; i < 17; i++) { const x = 300 + i * 9 + Math.floor(i / 5) * 9, y = 49 - (i % 3); if (i % 5 === 4) S.pen([[x - 44, y + 8], [x - 4, y - 8]], 2.6, { a: .8 }); else S.pen([[x, y - 8], [x - 3, y + 7]], 2.6, { a: .8 }); }
    S.grad(top, 0, -90, 0, 90, [[0, 'rgba(255,226,176,.20)'], [.5, 'rgba(255,226,176,0)'], [1, 'rgba(24,10,8,.30)']]); });
  S.contour(top, 5.2); return S;
}
/** la mascella: l'asse di sotto, con le zanne che puntano in su */
export function tableJaw(seed = 213) {
  const S = leaf([-470, 40, 470, 330], seed), u = lip(-404, 404), d = lip(-404, 404).map(([x, y]) => [x * .985, y + 70 - 26 * (Math.abs(x) / 404) ** 3]); fangs(S, lip(-372, 372, 14), 17, 62, -1, { lw: 3.4, jag: .5, c: '#eadfc4' });
  const p = [...u, ...d.reverse()]; rim(S, p, 6); S.part(p, OAKD, { lw: 6, hat: 1, hg: 7, ha: 82, hi: 1, hiw: 5 }); S.clip(p, () => { S.pen(lip(-404, 404, 12), 3, { a: .7 }); S.pen(lip(-404, 404, 16), 2.4, { c: '#e8b98a', a: .5 }); for (let i = -6; i <= 6; i++) { const x = i * 58, y = yf(x) + drop(x) + 40; S.part([[x, y - 13], [x + 14, y], [x, y + 13], [x - 14, y]], OAKK, { lw: 2.8, hat: .7, hi: 0 }); } });
  // quello che è rimasto fra i denti: un verbale e una cravatta
  sheet(S, -214, 196, 62, 44, { rot: 18, c: PAPERS[1], rows: 3, lw: 2.6 }); S.part(curve([[186, 172, 1], [212, 170, 1], [218, 214], [204, 252, 1], [186, 214]], true), mat('#7a2f36'), { lw: 3.4, hat: .8 }); return S;
}
export function tableFangs(seed = 215) { const S = leaf([-420, 60, 420, 300], seed); fangs(S, lip(-384, 384, -12), 19, 66, 1, { lw: 3.4, jag: .5, c: '#eadfc4' }); return S; }
/** dentro alla bocca. Origine in alto al centro: il gioco la allunga mentre si apre */
export function tableMaw(seed = 217) {
  const S = leaf([-410, -30, 410, 190], seed), p = curve([[-392, -24, 1], [392, -24, 1], [372, 80], [250, 158], [0, 176], [-250, 158], [-372, 80]], true); S.part(p, { ...FLESH, c: '#6d2630', s: '#1a070d' }, { lw: 5, hat: 1.1, hi: 0, tone: () => .55 }); S.clip(p, () => { for (let i = 0; i < 6; i++) S.pen(curve([[-340 + i * 26, 4 + i * 26], [0, 26 + i * 28], [340 - i * 26, 4 + i * 26]]), 7, { c: '#3a0f18', a: .75 }); S.glow(0, 60, 230, '#e0683c', .5, .5); S.grad(p, 0, -24, 0, 176, [[0, 'rgba(12,4,8,.85)'], [.45, 'rgba(12,4,8,.1)'], [1, 'rgba(12,4,8,.55)']]); }); return S;
}
/** la lingua: l'ordine del giorno, che non finisce. Si piega lungo una curva */
export function tableTongue(seed = 219, len = 860, left = false) {
  const S = leaf([-30, -70, len + 40, 70], seed, { light: [.1, -.99], warp: 1.2 }), T = Array.from({ length: 13 }, (_, i) => [len + (i % 2 ? 20 : -8) + S.rnd(-5, 5), lerp(-50, 50, i / 12)]), p = [[0, -50], ...T, [0, 50]]; rim(S, p, 5); S.part(p, { ...M.paper, c: '#e3d5b8', s: '#94737a' }, { lw: 5, hat: .3, hg: 8 }); S.pen([[0, -33], [len - 14, -33]], 2.4, { c: '#96423f', a: .8 }); S.pen([[0, 34], [len - 14, 34]], 2.4, { c: '#96423f', a: .8 });
  let tx = 40; for (const t of ['1. varie', '2. eventuali', '3. varie', '4. aggiornamento', '5. varie']) { S.g.font = '600 38px "Barlow Condensed"'; const w = S.g.measureText(t).width; S.letters(t, tx + w / 2, 1, 38, '#3b2a2f', { weight: 600, rot: left ? 180 : 0 }); tx += w + 30; } for (let i = 0; i < 6; i++) S.pen(curve([[60 + i * 150, -50], [66 + i * 150, 0], [58 + i * 150, 50]]), 2, { a: .28 }); return S;
}
// ------------------------------------------------------------------ occhi: il bianco, la pupilla, le palpebre di legno. Origine: il centro dell'occhio
export function tableEye(seed = 221) { const S = leaf([-50, -40, 50, 40], seed), p = oval(0, 0, 36, 23); S.part(p, { ...CARD, c: '#f3dfa8', s: '#8a5a34' }, { lw: 4.4, hat: .4, hi: 0 }); for (const [a, l] of [[-150, 18], [170, 15], [20, 16], [-25, 13]]) S.pen(curve([[34 * Math.cos(a * DEG), 21 * Math.sin(a * DEG)], [(34 - l) * Math.cos(a * DEG) + 2, (21 - l * .6) * Math.sin(a * DEG) + 3]]), 2, { c: '#a83c34', a: .8 }); return S; }
export function tablePupil(seed = 223) { const S = leaf([-22, -22, 22, 22], seed); S.part(oval(0, 0, 14, 14), mat('#c4752a'), { lw: 3, hat: .5, hi: 0 }); S.flat(oval(0, 0, 6.4, 9), INK); S.flat(oval(-4, -5, 3, 3), '#fff6dc', .95); return S; }
export function tableLid(q, seed = 225) { const S = leaf([-54, -44, 54, 44], seed), y = lerp(-20, 25, q), p = curve([[-41, 2, 1], [-34, -20], [0, -30], [34, -20], [41, 2, 1], [24, y * .8], [0, y], [-24, y * .8]], true); S.part(p, OAKD, { lw: 4.6, hat: .8, hg: 6, hi: .8 }); S.pen(curve([[-30, -12], [0, -20], [30, -12]]), 2.4, { a: .6 }); return S; }
export function tableWince(f, seed = 229) { const S = leaf([-54, -44, 54, 44], seed); S.part(oval(0, 0, 40, 27), OAKD, { lw: 3.4, hat: .8, hi: 0 }); S.pen([[-f * 24, -17], [f * 20, 1], [-f * 24, 18]], 9, { tin: .05, tout: .05 }); return S; }

// ------------------------------------------------------------------ gambe: tubi che si piegano, su rotelle
export function tableLeg(seed = 231) { const S = leaf([-34, -34, 260, 34], seed, { light: [.12, .99], warp: 1 }), p = [[-16, -21], [226, -14], [226, 14], [-16, 21]]; cut(S, p, { ...M.iron, c: '#4d4955' }, { lw: 5, hat: .8, hi: 1, hiw: 4 }, 5); for (const x of [44, 164]) S.part(box(x, -23, 16, 46), M.brass, { lw: 3.4, hat: .4 }); return S; }
export function tableWheel(seed = 233) { const S = leaf([-60, -60, 60, 40], seed); cut(S, curve([[-26, -44, 1], [26, -44, 1], [20, -8, 1], [-20, -8, 1]], true), M.iron, { lw: 4.4, hat: .6 }, 4); for (const f of [-1, 1]) cut(S, oval(f * 16, 4, 17, 21), M.iron, { lw: 4.6, hat: .5, hi: 1, hiw: 3 }, 4); S.flat(oval(-16, 4, 5, 6), '#a7a3b0'); S.flat(oval(16, 4, 5, 6), '#a7a3b0'); return S; }

// ------------------------------------------------------------------ legno sciolto attorno alla vita, e la giacca che si allunga quando qualcuno tira
export function tableRing(seed = 235) {
  const S = leaf([-150, -50, 150, 70], seed), o = oval(0, 0, 118, 34, 0, 3.1416, 40), w = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI, q = 1 + .05 * Math.sin(i * .9) * Math.sin(a); return [Math.cos(a) * 138 * q, 4 + Math.sin(a) * 46 * q]; }), p = [...o, ...w.reverse()]; S.part(p, OAK, { lw: 5, hat: .8, hg: 6, ha: 10, hi: 1, hiw: 4 }); for (const r of [1.02, 1.1]) S.pen(oval(0, 1, 118 * r, 35 * r, .25, 2.9), 2.6, { a: .6 }); return S;
}
export function waist(seed = 237) { const S = leaf([-20, -100, 220, 100], seed, { light: [.12, .99], warp: 1.2 }), p = curve([[-8, -96, 1], [60, -84], [120, -80], [196, -88, 1], [196, 88, 1], [120, 80], [60, 84], [-8, 96, 1]], true); cut(S, p, { ...mat('#cfc9cc', { l: '#ffffff' }), s: '#575060' }, { lw: 5, hat: 1, hg: 7, ha: 4, hi: 1, hiw: 4 }, 5); for (let i = 0; i < 5; i++) S.pen(curve([[20 + i * 38, -84], [30 + i * 38, -20], [22 + i * 38, 40], [30 + i * 38, 84]]), 3.2, { a: .6 }); return S; }

// ------------------------------------------------------------------ quello che sta sul tavolo
export function mic(on, seed = 239) { const S = leaf([-60, -170, 60, 20], seed); cut(S, curve([[-30, 8, 1], [-26, -10], [26, -10], [30, 8, 1]], true), mat('#2f2b36', { l: '#b5abc0' }), { lw: 4, hat: .5 }, 4); const n = curve([[4, -8], [8, -70], [-4, -112], [-26, -128]]); S.pen(n, 11, { c: '#e6d9c6', tin: 0, tout: 0 }); S.pen(n, 8.4, { tin: 0, tout: 0 }); if (on) S.glow(-32, -132, 46, '#ff5a3c', .75); cut(S, turn(round(-52, -146, 34, 24, 11), 24 * DEG, -34, -132), mat('#3a3542'), { lw: 4, hat: .7 }, 3); S.pen([[-18, -140], [-28, -116]], 7, { c: on ? '#ff6a45' : '#6f6874', tin: 0, tout: 0 }); if (on) S.flat(oval(14, -1, 5, 4), '#ff6a45'); return S; }
/** il segnaposto: non il nome, il ruolo */
export function placard(t, seed = 241) { const S = leaf([-90, -60, 90, 20], seed), p = [[-74, 6], [74, 6], [66, -44], [-66, -44]]; S.part([[-66, -44], [66, -44], [60, -50], [-60, -50]], { ...CARD, c: '#a79c90' }, { lw: 3, hat: .4, hi: 0 }); cut(S, p, CARD, { lw: 4.4, hat: .4 }, 4); S.letters(t, 0, -18, Math.min(38, 250 / t.length), '#33262c', { weight: 600, jit: .02 }); return S; }
export function spider(seed = 243) { const S = leaf([-120, -60, 120, 40], seed); for (const [x, y] of [[-88, 14], [88, 14], [0, -36]]) { const p = curve([[-x * .1 - 22, -6], [x * .7, y * .9 - 8], [x, y], [x * .7 + 14, y * .9 + 10], [22, 8]], true); cut(S, p, mat('#35303c', { l: '#b5abc0' }), { lw: 4.2, hat: .7 }, 4); } cut(S, oval(0, -4, 44, 22), mat('#3d3845', { l: '#b5abc0' }), { lw: 4.4, hat: .6 }, 4); S.part(oval(0, -7, 22, 10), mat('#1e1b24'), { lw: 3, hat: 0 }); S.glow(0, -8, 26, '#e0683c', .8); S.flat(oval(0, -8, 7, 4), '#ffb27a'); return S; }
export function mugM(c, seed = 245) { const S = leaf([-60, -80, 70, 14], seed); mug(S, 0, 4, 2.1, c); return S; }
export function jug(seed = 247) { const S = leaf([-60, -150, 70, 14], seed); S.pen(curve([[26, -100], [56, -96], [56, -46], [30, -34]]), 11, { tin: 0, tout: 0 }); S.pen(curve([[26, -100], [56, -96], [56, -46], [30, -34]]), 5, { c: '#c9d6d2', tin: 0, tout: 0 }); const p = curve([[-24, -126, 1], [24, -126, 1], [30, -90], [40, -40], [34, 4, 1], [-34, 4, 1], [-40, -40], [-30, -90]], true); cut(S, p, { ...mat('#8fa6a4', { l: '#f2fbf4' }), s: '#3d4f55' }, { lw: 4.4, hat: .4, a: .8 }, 4); S.clip(p, () => { S.flat(box(-50, -62, 100, 70), '#c6dcd4', .55); S.pen([[-44, -62], [44, -62]], 3, { c: '#f2fbf4', a: .9 }); }); S.pen([[-22, -110], [-32, -44]], 6, { c: '#fbfff8', a: .8 }); return S; }
export function minutes(seed = 249) { const S = leaf([-110, -60, 110, 24], seed); sheet(S, -10, -10, 150, 34, { rot: -5, c: PAPERS[1], rows: 2, lw: 3 }); sheet(S, 8, -20, 150, 34, { rot: 4, c: PAPERS[2], rows: 2, lw: 3 }); S.pen([[30, -28], [84, -6]], 9, { tin: 0, tout: 0 }); S.pen([[32, -27], [80, -8]], 5, { c: '#96423f', tin: 0, tout: 0 }); return S; }
export function calendar(t, seed = 251) {
  const S = leaf([-90, -40, 90, 170], seed); S.pen([[0, -30], [-36, 8]], 3, { a: .8 }); S.pen([[0, -30], [36, 8]], 3, { a: .8 }); S.part(oval(0, -30, 7, 7), M.brass, { lw: 2.6, hat: 0 }); cut(S, box(-64, 4, 128, 146), CARD, { lw: 4.6, hat: .5 }, 5); S.part(box(-64, 4, 128, 38), mat(UI.wine), { lw: 3.4, hat: .4 }); S.letters(t, 0, 24, Math.min(34, 200 / t.length), '#fbf3e4'); const c = [0, 98]; S.pen(oval(c[0], c[1], 32, 30, -.5, 4.5, 30), 8, { c: UI.blue, tin: 0, tout: 0 }); const e = 4.5, x = c[0] + Math.cos(e) * 32, y = c[1] + Math.sin(e) * 30; S.flat([[x - 6, y - 15], [x + 17, y - 2], [x - 4, y + 13]], UI.blue); return S;
}

// ------------------------------------------------------------------ quello che lancia
/** fumetti che rotolano */
export function balloon(t, seed = 261) {
  const w = 60 + t.length * 21, S = leaf([-w / 2 - 40, -110, w / 2 + 40, 70], seed + t.length), a = w / 2, p = [[-a, -58], [-a + 24, -84], [a - 14, -80], [a, -56], [a - 5, 8], [a - 24, 28], [6, 26], [-16, 58], [-16, 26], [-a + 20, 28], [-a + 3, 10]]; rim(S, p, 5); S.part(p, CARD, { lw: 5.4, hat: .5, hg: 7 }); S.letters(t, 0, -26, 62, '#2c242b', { weight: 600, jit: .05 }); return S;
}
/** bolla di sonno */
export function snore(i, seed = 271) { const r = [54, 42][i], S = leaf([-80, -80, 80, 80], seed + i), p = curve(Array.from({ length: 12 }, (_, j) => { const a = j / 12 * 6.283, q = r * (1 + .05 * Math.sin(j * 2.3 + i)); return [Math.cos(a) * q, Math.sin(a) * q]; }), true); S.flat(p, '#a9c3bb', .5); S.hatch(p, { ang: 50, gap: 8, w: 2.6, a: .4, tone: (u, v) => clamp((u + v) / r) }); S.contour(p, 5); S.pen(oval(0, 0, r * .72, r * .72, 3.5, 4.7), 6, { c: '#fbfff4', a: .9 }); S.flat(zed(0, 0, r * .36), '#26313a'); return S; }
/** una diapositiva: cade di piatto. Origine sotto al centro */
export function slide(i, seed = 281) {
  const S = leaf([-190, -290, 190, 20], seed + i), p = [[-160, -262], [160, -266], [164, -4], [-162, 0]]; rim(S, p, 6, '#f6ffe8'); S.part(p, { ...CARD, c: '#dfe6d6', s: '#7d9294' }, { lw: 6, hat: .4, hg: 9 }); S.part([[-160, -262], [160, -266], [160, -222], [-160, -218]], mat('#46617a'), { lw: 4, hat: .5 });
  S.letters(['PROSSIMA SLIDE', 'IN SINTESI', 'DOMANDE?'][i], 0, -241, 34, '#f2ecd8'); S.letters(['1 / 87', '2 / 87', '87 / 87'][i], 118, -24, 28, '#33424c');
  if (i === 0) { const c = [-40, -112]; for (const [a, b, col] of [[-1.57, 2.4, '#96423f'], [2.4, 3.6, '#c4913f'], [3.6, 4.71, '#46669f']]) S.part([c, ...oval(c[0], c[1], 78, 78, a, b, 26)], mat(col), { lw: 4, hat: .6 }); for (const [y, col] of [[-150, '#96423f'], [-118, '#c4913f'], [-86, '#46669f']]) { S.flat(box(62, y - 9, 18, 18), col); S.pen([[90, y], [140, y + 1]], 5); } }
  if (i === 1) { [150, 118, 84, 56, 26].forEach((h, j) => S.part(box(-128 + j * 46, -40 - h, 32, h), mat(['#46669f', '#6c8a66', '#c4913f', '#a8653f', '#96423f'][j]), { lw: 4, hat: .6 })); S.pen([[-138, -38], [112, -40]], 5); S.pen(curve([[-116, -196], [-30, -176], [40, -128], [92, -92]]), 7, { c: '#96423f', tin: 0 }); S.flat([[108, -84], [82, -90], [96, -112]], '#96423f'); }
  if (i === 2) { S.letters('?', 0, -112, 170, '#96423f', { font: 'Grenze Gotisch' }); for (const [x, y, z] of [[-96, -140, 60], [94, -96, 54]]) S.letters('?', x, y, z, '#46617a', { font: 'Grenze Gotisch' }); }
  return S;
}
/** il cartello sullo schienale della sedia che ti aspetta */
export function forYou(seed = 291) { const S = leaf([-80, -20, 80, 90], seed); S.pen([[-40, 6], [0, -14], [40, 6]], 4); cut(S, turn(box(-62, 4, 124, 66), -3 * DEG, 0, 36), CARD, { lw: 4.4, hat: .4 }, 4); S.letters('PER TE', 0, 38, 42, RED, { rot: -3 }); return S; }

// ------------------------------------------------------------------ chi partecipa con la videocamera spenta: al posto della testa ha il suo riquadro
const proj = (x, y, z) => [x, -y - z * .22];
export function camHead({ y = 1, mood = 'flat', seed = 301 } = {}) {
  const S = leaf([-180, -290, 190, 40], seed), a = 36 * y * DEG, sn = Math.sin(a), cs = Math.cos(a), P = (r, h, f) => proj(cs * r + sn * f, h, sn * r - cs * f), W = 112, H0 = 34, H1 = 200, D = 34, on = mood === 'awake', bad = mood === 'ouch', talk = mood === 'yell', shell = mat('#2f2b36', { l: '#c9bccb' });
  cut(S, [[-13, 6], [13, 6], [10, -60], [-10, -60]], M.iron, { lw: 4.4, hat: .7 }, 4); const F = f => [P(-W, H0, f), P(W, H0, f), P(W, H1, f), P(-W, H1, f)]; cut(S, hull([...F(D), ...F(-D)]), { ...shell, c: '#211e27' }, { lw: 5.6, hat: .9 }, 5); S.part(F(D), shell, { lw: 5, hat: .5, hi: 1, hiw: 4 });
  const Q = (u, v) => { const p = P(u * 96, lerp(H0 + 14, H1 - 14, (1 - v) / 2), D); return p; }, scr = [Q(-1, 1), Q(1, 1), Q(1, -1), Q(-1, -1)], T = (t, u, v, z, c) => { const [x, yy] = Q(u, v); S.g.save(); S.g.font = `600 ${z}px "Barlow Condensed"`; const k = Math.min(1, (192 * cs - 26) / S.g.measureText(t).width); S.letters(t, x, yy, z * k, c, { font: 'Barlow Condensed' }); S.g.restore(); }; // di tre quarti lo schermo è più stretto: la scritta si adatta
  S.part(scr, mat(on ? '#e8b878' : bad ? '#54303a' : '#3f4f63'), { lw: 4, hat: .3, hi: 0 }); S.clip(scr, () => {
    const c = P(0, 122, D); S.glow(c[0], c[1], 120, on ? '#fff0c4' : talk ? '#bfe0e0' : '#8fb0d8', .5, .8);
    if (mood === 'flat' || mood === 'doze') { S.part(oval(...Q(0, -.18), 40 * cs, 40), mat(UI.gold), { lw: 3.6, hat: .4 }); T('??', 0, -.18, 48, '#2c1f1c'); T('cam spenta', 0, .7, 31, '#eadfcb'); }
    if (talk) { const n = 15; for (let i = 0; i < n; i++) { const u = lerp(-.8, .8, i / (n - 1)), h = (.16 + .42 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6))); S.pen([Q(u, -.2 - h), Q(u, -.2 + h)], 8, { c: '#f3f7e4', tin: 0, tout: 0 }); } T('MI SENTITE?', 0, .68, 33, '#fbf3e4'); }
    if (bad) { for (const [v, h, o, c2] of [[-.7, .12, .2, '#8fd0c8'], [-.3, .2, -.16, '#e0683c'], [.2, .1, .3, '#e6dccb'], [.55, .22, -.1, '#8fd0c8']]) S.flat([Q(-.9 + o, v), Q(.9 + o, v), Q(.9 + o, v + h), Q(-.9 + o, v + h)], c2, .75); for (const f of [-1, 1]) S.pen([Q(f * .62, -.5), Q(f * .22, -.2), Q(f * .62, .1)], 10, { c: '#fbf3e4', tin: 0, tout: 0 }); T('linea caduta', 0, .72, 29, '#fbf3e4'); }
    if (on) { S.part(curve([Q(-.6, 1.1), Q(-.45, .5), Q(0, .3), Q(.45, .5), Q(.6, 1.1)], true), mat('#6a3f4a'), { lw: 3.6, hat: .6 }); S.part(oval(...Q(0, -.12), 34 * cs, 40), mat('#e4bfa0'), { lw: 3.6, hat: .3 }); S.part(curve([Q(-.44, -.1), Q(-.42, -.66), Q(0, -.84), Q(.42, -.66), Q(.44, -.1), Q(.24, -.42), Q(-.2, -.46)], true), mat('#4a332c'), { lw: 3.6, hat: .7 }); for (const f of [-1, 1]) S.pen(curve([Q(f * .1, -.12), Q(f * .17, -.2), Q(f * .25, -.12)]), 4.4); S.pen(curve([Q(-.17, .1), Q(0, .22), Q(.18, .08)]), 4.4); }
    for (let i = 0; i < 9; i++) S.pen([Q(-1, -1 + i * .24), Q(1, -1 + i * .24)], 1.6, { a: .22 }); S.pen([Q(.52, -.86), Q(.86, -.3)], 9, { c: '#ffffff', a: .22, tin: 0, tout: 0 }); });
  const w = P(0, H1, 0); cut(S, round(w[0] - 24, w[1] - 24, 48, 26, 10), shell, { lw: 4.2, hat: .5 }, 4); S.part(oval(w[0] + 4 * y, w[1] - 11, 8, 8), mat('#1a1820'), { lw: 2.6, hat: 0 }); S.flat(oval(w[0] - 14, w[1] - 12, 3.6, 3.6), on ? '#a9e08a' : '#e0683c'); if (!on && mood !== 'ouch') S.part(turn(box(w[0] - 9, w[1] - 25, 26, 22), 8 * DEG, w[0], w[1] - 12), { ...M.paper, c: '#e0bd55' }, { lw: 2.6, hat: .2 }); return S;
}
