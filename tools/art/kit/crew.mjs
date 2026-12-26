/**
 * PEZZI COMUNI delle creature montate dal gioco (src/foes/parts.ts): occhi, denti, bocche, arti d'inchiostro, scarpe.
 * Un'unità del disegno vale circa un terzo di unità di gioco: linee grosse, poche minuzie, bordo chiaro verso la luce.
 */
import { DEG, INK, M, Sheet, box, clamp, curve, lerp, mix, oval, round, turn } from '../brush.mjs';
import { BONE, CARD, FLESH, mat } from './beast.mjs';
import { cut, rim } from './folk.mjs';

export const RIM = '#e6d9c6', K = 1;
export const leaf = (area, seed, o = {}) => new Sheet(area, { scale: K, seed, warp: 1.8, wave: 130, ...o });
/** linea nera con il bordo chiaro: manici, aste, cerniere */
export function rod(S, p, w, c = '#322b38', { l = '#b5abc0', line = 3.4, rimW = 5 } = {}) { for (const [k, col] of [[w + line * 2 + rimW * 2, RIM], [w + line * 2, INK], [w, c]]) { S.pen(p, k, { c: col, tin: 0, tout: 0 }); for (const q of [p[0], p[p.length - 1]]) S.flat(oval(q[0], q[1], k / 2, k / 2), col); } S.pen(p.map(([x, y]) => [x + S.light[0] * w * .24, y + S.light[1] * w * .24]), w * .22, { c: l, a: .8, tin: .1, tout: .2 }); }
/** vite con il taglio */
export function screw(S, x, y, r = 9, an = 35, c = '#8d8590') { S.part(oval(x, y, r, r), mat(c), { lw: 2.6, hat: .3, hi: .8, hiw: 1.6 }); const a = an * DEG; S.pen([[x - Math.cos(a) * r * .7, y - Math.sin(a) * r * .7], [x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7]], 2.8, { tin: 0, tout: 0 }); }

// ------------------------------------------------------------------ occhi: raggio 40
const E = (o = {}) => new Sheet([-46, -46, 46, 46], { scale: 1.7, warp: 1, wave: 90, ...o });
export function eyeBall(seed = 401) {
  const S = E({ seed }), o = oval(0, 0, 40, 39); S.flat(oval(0, 0, 44, 43), INK); S.part(o, { ...CARD, c: '#f6ecda', s: '#8d7a7c' }, { lw: 0, hat: .7, hg: 5, hw: 1.8, hi: 0, tone: (x, y) => clamp((-y - 8) / 34) * .9 + clamp((x - 14) / 40) * .5 });
  for (let i = 0; i < 6; i++) { const a = S.rnd(0, 6.283); S.pen(curve([[Math.cos(a) * 39, Math.sin(a) * 39], [Math.cos(a + .2) * 30, Math.sin(a + .2) * 30], [Math.cos(a - .1) * 23, Math.sin(a - .1) * 23]]), 1.8, { c: '#a5453f', a: .6, tin: 0 }); } S.contour(oval(0, 0, 41, 40), 5, { gap: 0, twice: 0 }); return S;
}
export const IRIS = { blue: '#4b70ad', amber: '#d98a2c', green: '#7d9a5c', red: '#b8382e', grey: '#9a9298', violet: '#8a6aa8' };
export function eyeIris(k, seed = 403) { const S = E({ seed }), c = IRIS[k]; S.part(oval(0, 0, 24, 24), mat(c, { bloom: .5 }), { lw: 3.6, hat: 0, hi: 0 }); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + S.rnd(0, .16); S.pen([[Math.cos(a) * 11, Math.sin(a) * 11], [Math.cos(a) * 21, Math.sin(a) * 21]], 1.8, { c: mix(c, '#fff3dc', .5), a: .7 }); } S.flat(oval(3, 5, 17, 15), '#0f0d12', .16); return S; }
export function eyePupil() { const S = E({ seed: 405 }); S.flat(oval(0, 0, 13, 13), INK); S.flat(oval(-5.5, -6, 5, 4), '#fffaf0'); S.flat(oval(5, 6, 2.2, 1.8), '#fffaf0', .6); return S; }
/** palpebra chiusa, chiara: il gioco le dà il colore della creatura */
export function eyeLid() { const S = new Sheet([-44, -44, 44, 44], { scale: 1.5, seed: 407, warp: 1, wave: 90 }); S.part(oval(0, 0, 43.5, 43.5), { ...CARD, c: '#d9d0c6', s: '#4a4048', l: '#fff8ea' }, { lw: 0, hat: .9, hg: 5, hw: 2, hi: 0, ha: 8 }); S.hole(box(43.8, -44, 1, 88)); return S; }
export function eyeSwirl() { const S = E({ seed: 409 }), p = []; for (let i = 0; i <= 70; i++) { const a = i / 70 * 15.2, r = 2 + i / 70 * 31; p.push([Math.cos(a) * r, Math.sin(a) * r]); } S.pen(p, t => 4 + 2.6 * t, { tin: .05, tout: .1 }); return S; }
export function eyeWince() { const S = E({ seed: 411 }), a = [[-26, -24], [16, 1]], b = [[-28, 24], [16, 1]]; for (const [w, c] of [[24, RIM], [15, INK]]) for (const q of [a, b]) { S.pen(curve([q[0], [lerp(q[0][0], q[1][0], .5), lerp(q[0][1], q[1][1], .5) + (q === a ? -3 : 3)], q[1]]), w, { c, tin: .02, tout: 0 }); S.flat(oval(...q[1], w / 2, w / 2), c); } return S; }

// ------------------------------------------------------------------ bocche
export function maw() { const S = leaf([0, 0, 240, 120], 413), p = [[-9, -9], [249, -9], [249, 129], [-9, 129]]; S.part(p, { ...FLESH, c: '#5b1f28', s: '#16070d' }, { lw: 0, hat: 1, hg: 7, hw: 3, hi: 0, tone: (x, y) => 1 - clamp(y / 120) * 1.1 }); for (let i = 0; i < 5; i++) S.pen(curve([[20 + i * 50, 10], [30 + i * 46, 60], [40 + i * 40, 110]]), 3, { c: '#a8575a', a: .3 }); return S; }
export function tongue() { const S = leaf([-60, -66, 60, 8], 415), p = curve([[-46, 4, 1], [-50, -26], [-26, -52], [0, -42], [26, -52], [50, -26], [46, 4, 1]], true); S.part(p, { ...FLESH, c: '#b3514c' }, { lw: 4, hat: .6, hg: 6 }); S.pen(curve([[0, -38], [-2, -20], [1, -2]]), 3, { a: .7 }); return S; }
export function fang(i) { const S = leaf([-20, -6, 20, 44], 417 + i), h = [36, 32, 39][i], b = [-3, 4, 0][i], p = curve([[-13, -3, 1], [-10, h * .5], [b, h, 1], [11, h * .46], [13, -3, 1]], true); S.part(p, { ...M.paper, c: '#f2e7d0', s: '#8d6a56' }, { lw: 3.6, hat: .3, hi: .8, hiw: 2, bloom: .1 }); return S; }
export function tooth(i) { const S = leaf([-20, -6, 20, 44], 421 + i), p = curve([[-13, -3, 1], [-13, 24], [-9, 35], [9, 36], [13, 24], [13, -3, 1]], true); S.part(p, { ...M.paper, c: ['#f2e7d0', '#e9dcbf', '#efe4cc'][i], s: '#8d6a56' }, { lw: 3.6, hat: .4, hi: .8, hiw: 2, bloom: .14 }); return S; }

// ------------------------------------------------------------------ arti: neri, di gomma, con un filo di luce
export function limb(len, w = 23, seed = 431) { const S = new Sheet([-30, -26, len + 30, 26], { scale: K, seed, warp: 1, wave: 120, light: [.12, -.99] }); S.pen([[0, 0], [len, 0]], w + 9, { c: RIM, tin: 0, tout: 0 }); S.flat(oval(0, 0, w / 2 + 4.5, w / 2 + 4.5), RIM); S.flat(oval(len, 0, w / 2 + 4.5, w / 2 + 4.5), RIM); S.pen([[0, 1.5], [len, 1.5]], w, { tin: 0, tout: 0 }); for (const x of [0, len]) S.flat(oval(x, 1.5, w / 2, w / 2), INK); S.pen([[2, 1], [len - 2, 1]], w * .5, { c: '#322b38', tin: .02, tout: .02 }); S.pen([[len * .06, -w * .26], [len * .94, -w * .26]], 2.8, { c: '#a99fae', a: .85, tin: .1, tout: .3 }); return S; }
const paw = (S, F, base, tip = null) => { for (const [w, c] of [[1.28, RIM], [1, INK]]) { for (const q of F) S.pen(q, t => 22 * w * (1 - t * .78), { c, tin: 0, tout: .16 }); S.flat(oval(1, 0, base * w * (w > 1 ? .98 : 1), base * .95 * w), c); } S.flat(oval(-1, -4, base * .5, base * .4), '#3a3340'); if (tip) for (const q of F) S.pen(q.slice(Math.round(q.length * .52)).map(([u, v]) => [u - 1, v - 2]), t => 6 * (1 - t) + 1, { c: tip, a: .9, tin: .2, tout: .2 }); };
export function claw(seed = 433) { const S = leaf([-32, -62, 92, 62], seed); paw(S, [[-34, 56], [-6, 68], [22, 58], [68, 36]].map(([a, l]) => { const u = [Math.cos(a * DEG), Math.sin(a * DEG)]; return curve([[0, 0], [u[0] * l * .6 - u[1] * 7, u[1] * l * .6 + u[0] * 7], [u[0] * l, u[1] * l]]); }), 18, '#e9dcc6'); return S; }
/** la mano spalancata, a palmo in fuori */
export function palm(seed = 434) { const S = leaf([-34, -76, 90, 76], seed); paw(S, [[-72, 54], [-36, 68], [-4, 74], [30, 66], [74, 46]].map(([a, l]) => { const u = [Math.cos(a * DEG), Math.sin(a * DEG)]; return curve([[0, 0], [u[0] * l * .6, u[1] * l * .6], [u[0] * l, u[1] * l]]); }), 21, '#e9dcc6'); return S; }
export function fist(seed = 435) { const S = leaf([-32, -40, 60, 40], seed), p = round(-16, -25, 52, 50, 18); S.flat(round(-21, -30, 62, 60, 22), RIM); S.flat(p, INK); S.flat(round(-10, -19, 30, 18, 8), '#3a3340'); for (const v of [-11, 1, 13]) S.pen([[18, v], [35, v + 1]], 3.4, { c: '#8d8392', a: .9 }); S.pen(curve([[-6, 16], [8, 22], [22, 17]]), 3, { c: '#8d8392', a: .8 }); return S; }
export function point(seed = 437) { const S = leaf([-32, -40, 92, 40], seed); paw(S, [curve([[0, -8], [40, -12], [76, -9]]), curve([[0, 4], [14, 16], [30, 14]])], 21, '#e9dcc6'); for (const v of [4, 14]) S.pen([[14, v], [26, v + 1]], 3, { c: '#8d8392', a: .8 }); return S; }
/** scarpa lucida da ufficio, di lato (punta a destra) e di fronte: appoggio nella caviglia */
export function shoe(front = false, c = '#2a2028', seed = 439) {
  const S = leaf([-50, -30, 74, 34], seed); if (front) { cut(S, curve([[-25, 18, 1], [-26, -2], [-16, -20], [16, -20], [26, -2], [25, 18, 1]], true), mat(c), { lw: 4.6, hat: .5, hi: 1, hiw: 3 }, 4.5); S.pen([[-26, 16], [26, 16]], 5.6, { tin: 0, tout: 0 }); for (const v of [-10, -2]) S.pen([[-8, v], [8, v]], 2.8, { c: '#cbb9ae', a: .85 }); return S; }
  cut(S, curve([[-24, 18, 1], [-27, -4], [-18, -21], [14, -21], [31, -4], [54, 4], [58, 18, 1]], true), mat(c), { lw: 4.6, hat: .5, hi: 1, hiw: 3 }, 4.5); S.pen([[-25, 16], [58, 16]], 5.6, { tin: 0, tout: 0 }); for (const u of [10, 19]) S.pen([[u - 5, -15], [u + 6, -9]], 2.8, { c: '#cbb9ae', a: .85 }); return S;
}
/** spina elettrica, in fondo a una coda di cavo */
export function plug(c = '#2c2733') { const S = leaf([-20, -40, 84, 40], 441); for (const v of [-13, 13]) rod(S, [[44, v], [70, v]], 6, '#cbbfd2', { line: 2.6, rimW: 3 }); cut(S, curve([[-6, -14, 1], [8, -20], [22, -27, 1], [48, -27, 1], [48, 27, 1], [22, 27, 1], [8, 20], [-6, 14, 1]], true), mat(c, { l: '#cbbfd2' }), { lw: 4.6, hat: .7, hi: 1 }, 4.5); for (const v of [30, 38]) S.pen([[v, -16], [v, 16]], 3, { c: '#0f0d12', a: .9 }); return S; }
export const kit = {
  'eye-ball': () => eyeBall(), 'eye-pupil': () => eyePupil(), 'eye-lid': () => eyeLid(), 'eye-swirl': () => eyeSwirl(), 'eye-wince': () => eyeWince(), ...Object.fromEntries(Object.keys(IRIS).map(k => ['eye-iris-' + k, () => eyeIris(k)])),
  maw, tongue, ...Object.fromEntries([0, 1, 2].flatMap(i => [['fang' + i, () => fang(i)], ['tooth' + i, () => tooth(i)]])), 'k-limb1': () => limb(110), 'k-limb2': () => limb(170, 23, 432), 'k-limb3': () => limb(250, 24, 436), 'k-claw': () => claw(), 'k-palm': () => palm(), 'k-fist': () => fist(), 'k-point': () => point(), 'k-shoe': () => shoe(), 'k-shoeF': () => shoe(true), 'k-plug': () => plug(),
};
export { BONE, CARD, FLESH, INK, M, box, clamp, curve, cut, lerp, mat, mix, oval, rim, round, turn };
