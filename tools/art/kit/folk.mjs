/**
 * COLLEGHI SMONTABILI: le stesse persone del Registro, disegnate a pezzi per potersi muovere (src/foes/folk.ts).
 *
 * `y` è quanto sono girate: 0 di fronte, 1 di tre quarti verso destra. Non si schiacciano mai: naso, occhi, bavero e
 * cravatta scorrono sul volume della testa e del petto (`round3`), e il gioco cambia disegno mentre si voltano.
 * Misure: una persona è alta circa 620; il gioco la rimpicciolisce. (0, 0) è sempre il perno del pezzo.
 */
import { DEG, INK, M, Sheet, box, clamp, curve, lerp, mix, move, oval, round, turn } from '../brush.mjs';
import { CARD, FLESH, HAND, PALE, RED, eye, mat, pill } from './beast.mjs';
import { PAPERS, cable, crumple, pile, sheet, web } from './bits.mjs';

const RIM = '#e6d9c6', K = .78, leaf = (area, seed, o = {}) => new Sheet(area, { scale: K, seed, warp: 1.8, wave: 120, ...o });
/** filo di luce crema fuori dal contorno, dal lato della luce: è quello che stacca le figure dal buio, come nella tavola dei personaggi */
export const rim = (S, p, w = 5, c = RIM) => S.flat(move(p, S.light[0] * w, S.light[1] * w), c, .95);
/** parte con il filo di luce */
export const cut = (S, p, m, o = {}, w = 5) => { rim(S, p, w); S.part(p, m, o); };
const mixP = (a, b, t) => a.map((p, i) => { const q = b[i], r = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; if (p[2] || q[2]) r.push(1); return r; });
/** fa scorrere un punto su un cilindro di raggio R girato di `a` gradi */
export const round3 = (R, a) => p => p.map(([x, y, k]) => { const u = Math.asin(clamp(x / R, -1, 1)) + a * DEG, v = R * Math.sin(clamp(u, -Math.PI / 2, Math.PI / 2)); return k ? [v, y, 1] : [v, y]; });

export const SICK = { ...PALE, c: '#c8c4ac', s: '#5a4f60', l: '#f8f3dd' };
/** chi si è svegliato riprende colore */
export const WELL = { ...PALE, c: '#e4bfa0', s: '#80535a', l: '#fff0d8' };

// ------------------------------------------------------------------ capelli: una forma di fronte e una di tre quarti
const HAIR = {
  tuft: { c: '#4d3b38', f: [[-56, 0, 1], [-62, -48], [-44, -92], [0, -108], [44, -92], [62, -48], [56, 0, 1], [46, -40], [30, -52, 1], [14, -38], [-4, -58, 1], [-22, -36], [-40, -46, 1]], q: [[-52, 4, 1], [-58, -50], [-40, -92], [4, -107], [48, -94], [62, -56], [58, -26, 1], [44, -56], [31, -38, 1], [18, -62], [2, -40, 1], [-12, -64], [-34, -34, 1]], spikes: 1 },
  bald: { c: '#6d5f58', side: 1 },
  bob: { c: '#332a35', f: [[-62, 70, 1], [-70, -10], [-56, -84], [0, -110], [56, -84], [70, -10], [62, 70, 1], [46, 74], [48, -8, 1], [34, -46], [2, -56, 1], [-32, -44], [-50, -6, 1], [-46, 74]], q: [[-66, 74, 1], [-72, -8], [-56, -86], [2, -110], [54, -88], [64, -36], [60, 30, 1], [50, 26], [54, -26, 1], [38, -56], [10, -62, 1], [-18, -40], [-30, -2, 1], [-34, 76]] },
  bowl: { c: '#8a5a34', f: [[-58, 24, 1], [-68, -30], [-50, -92], [0, -110], [50, -92], [68, -30], [58, 24, 1], [48, -18], [30, -34], [0, -38], [-30, -34], [-46, -20]], q: [[-54, 26, 1], [-66, -30], [-50, -90], [0, -109], [52, -92], [66, -44], [60, -16, 1], [46, -34], [28, -44], [0, -44], [-26, -28], [-38, 24, 1]] },
  part: { c: '#9a948e', f: [[-54, 2, 1], [-60, -46], [-40, -92], [6, -106], [44, -88], [60, -44], [54, 2, 1], [46, -34], [34, -56], [6, -66, 1], [-20, -46], [-42, -30]], q: [[-50, 0, 1], [-56, -48], [-36, -92], [12, -105], [52, -86], [62, -44], [58, -28, 1], [48, -46], [32, -62], [2, -62, 1], [-24, -40], [-40, 4, 1]] },
  /** all'indietro, con la punta sulla fronte */ peak: { c: '#28222d', f: [[-56, 8, 1], [-61, -46], [-42, -94], [0, -108], [42, -94], [61, -46], [56, 8, 1], [48, -34], [30, -62], [0, -34, 1], [-30, -62], [-48, -34]], q: [[-52, 14, 1], [-58, -46], [-36, -94], [12, -107], [54, -88], [64, -42], [58, -26, 1], [48, -56], [30, -28, 1], [2, -62], [-22, -40], [-42, 14, 1]] },
  short: { c: '#3a3338', f: [[-54, -4, 1], [-58, -50], [-40, -92], [0, -104], [40, -92], [58, -50], [54, -4, 1], [48, -36], [36, -58], [0, -66], [-36, -58], [-48, -36]], q: [[-50, 0, 1], [-54, -48], [-34, -91], [14, -103], [54, -85], [61, -40], [57, -30, 1], [44, -58], [18, -66], [-10, -56], [-32, -30], [-42, 4, 1]] },
};
const SKULL_F = [[-54, -34], [-44, -74], [0, -92], [44, -74], [54, -34], [55, -10, 1], [53, 4], [56, 20, 1], [50, 50], [32, 80], [11, 91, 1], [-11, 91], [-50, 50, 1], [-56, 14]], SKULL_Q = [[-46, -34], [-34, -76], [6, -90], [44, -76], [57, -40], [55, -13, 1], [50, 2], [58, 18, 1], [51, 45], [37, 78], [17, 90, 1], [-6, 85], [-31, 58, 1], [-45, 24]];

/**
 * Testa. Il perno è la base del collo. Espressioni: numb (assente), yell (parla o si sforza), ouch (ha preso un colpo),
 * doze (dorme), flat (ascolta per educazione), awake (gli è tornata in mente casa).
 */
export function head({ hair = 'tuft', y = 1, mood = 'numb', seed = 3, specs = 0, headset = 0, iris = '#7f9a63', beard = 1, well = 0 } = {}) {
  const S = leaf([-150, -260, 160, 40], seed), H = HAIR[hair], ok = mood === 'awake', pink = ok || !!well, skin = pink ? WELL : SICK, k = 1.04, X = 4 * y, Y = -112, T = p => p.map(([u, v, c]) => c ? [X + u * k, Y + v * k, 1] : [X + u * k, Y + v * k]), P = (p, w, o) => S.pen(curve(T(p)), w, o), hm = mat(H.c, { l: '#d9b896' });
  // collo
  cut(S, curve([[-24 + 4 * y, -44, 1], [24 + 4 * y, -44, 1], [30, 6, 1], [-32, 6, 1]], true), { ...skin, c: mix(skin.c, skin.s, .28) }, { lw: 4.4, hat: 1.1, hi: 0 }, 4);
  const back = H.f && hair === 'bob'; if (back) cut(S, curve(T(mixP([[-60, 70, 1], [-68, -10], [0, -90], [68, -10], [60, 70, 1], [0, 84]], [[-64, 76, 1], [-68, -10], [0, -90], [58, -10], [44, 60, 1], [-10, 84]], y)), true), hm, { lw: 4.6, hat: 1.1, hi: .6 }, 5);
  // orecchie: di fronte se ne vedono due
  for (const f of y < .9 ? [-1, 1] : [-1]) { const o = f > 0 ? 1 - y * 1.6 : 1; if (o <= .1) continue; const cx = f * lerp(57, 53, y) - (f < 0 ? 2 : 0) * y, e = curve(T([[cx - f * 14, -4], [cx + f * 6 * o, -18], [cx + f * 14 * o, 2], [cx + f * 7 * o, 28], [cx - f * 12, 34]]), true); cut(S, e, skin, { lw: 4, hat: .7, hg: 5 }, 4); P([[cx - f * 1, -5], [cx + f * 7 * o, 6], [cx + f * 1, 20]], 2.6, { a: .7 }); }
  const sk = curve(T(mixP(SKULL_F, SKULL_Q, y)), true); cut(S, sk, skin, { lw: 5.6, hat: pink ? .45 : .8, hg: 6, hi: 1, hiw: 4 }, 5);
  // guance scavate
  if (!pink) { S.hatch(curve(T(mixP([[-46, 24], [-26, 34], [-22, 64], [-30, 74], [-46, 50]], [[-34, 24], [-12, 34], [6, 66], [-6, 82], [-30, 56]], y)), true), { ang: 64, gap: 6, w: 2.6, a: .6, tone: () => .55 }); S.hatch(curve(T(mixP([[46, 24], [28, 34], [24, 64], [32, 74], [46, 50]], [[50, 26], [57, 22], [50, 50], [40, 60], [44, 40]], y)), true), { ang: 64, gap: 6, w: 2.4, a: .6, tone: () => .5 }); }
  // occhi
  const E = [[lerp(-25, -6, y), lerp(0, 1, y), lerp(19, 20.5, y)], [lerp(25, 36, y), lerp(0, -1, y), lerp(19, 15.5, y)]], shut = mood === 'doze', hurt = mood === 'ouch', lid = { numb: .44, yell: .12, flat: .5, awake: .14 }[mood] ?? .3, look = ok ? [.35 * y, 0] : mood === 'yell' ? [.4 * y, .1] : [.45 * y, .45];
  E.forEach(([ex, ey, er], f) => {
    const [cx, cy] = T([[ex, ey]])[0], R = er * k; if (!pink) S.wash(curve(T([[ex - er * 1.2, ey - er * .5], [ex, ey - er * 1.2], [ex + er * 1.15, ey - er * .5], [ex + er * 1.1, ey + er * .9], [ex + er * .1, ey + er * 1.8], [ex - er * 1.1, ey + er * 1.05]]), true), mat(mix(skin.c, '#5a3b55', .55)), { edge: 0, bloom: .6, a: .85 });
    if (hurt) { const g = f ? -1 : 1; P([[ex - g * er * .9, ey - er * .55], [ex + g * er * .75, ey + er * .1], [ex - g * er * .8, ey + er * .75]], 7, { tin: .05, tout: .05 }); }
    else if (shut) { S.part(oval(cx, cy, R * .98, R * .84), { ...skin, c: mix(skin.c, '#6a5666', .3) }, { lw: 3, hat: .8, hg: 5 }); P([[ex - er * .95, ey + er * .1], [ex, ey + er * .66], [ex + er * .95, ey + er * .05]], 6); for (const u of [-.5, 0, .5]) P([[ex + u * er, ey + er * .6], [ex + u * er * 1.3, ey + er * 1.02]], 2.6); }
    else { eye(S, cx, cy, R * .95, { look, lid, tilt: f ? 8 : -8, iris: ok ? '#6b4a2e' : iris, pupil: ok ? .5 : .32, lidC: pink ? '#d3a68c' : '#9d8a8c', bag: 0, vein: pink ? 0 : 1 }); if (!pink) S.flat(box(cx + look[0] * R * .4 - R * .28, cy + look[1] * R * .4 + R * .02, R * .56, R * .34), '#e9fbc6', .92); }
    if (!pink) for (const d of [1.32, 1.62]) P([[ex - er * .8, ey + er * d * .84], [ex, ey + er * d * 1.03], [ex + er * .8, ey + er * d * .82]], 2.6, { a: .8 });
    const up = ok ? -9 : mood === 'yell' ? 5 : 0, sl = hurt ? 9 : mood === 'yell' ? 8 : ok ? -2 : -3; P(f ? [[ex - er * .7, ey - er * 1.55 + up + sl], [ex + er * .1, ey - er * 1.6 + up], [ex + er * 1, ey - er * .95 + up - sl * .3]] : [[ex - er * 1.05, ey - er * .85 + up - sl * .3], [ex - er * .1, ey - er * 1.55 + up], [ex + er * .8, ey - er * 1.5 + up + sl]], 7.4);
  });
  // naso
  P(mixP([[-7, -6], [-9, 12], [-13, 26, 1], [0, 35], [13, 27]], [[20, -8], [30, 10], [41, 25, 1], [32, 34], [17, 31]], y), 4.8); if (y < .3) P([[5, 0], [9, 14]], 2.6, { a: .6 });
  // bocca
  const mx = lerp(0, 23, y), mw = lerp(1.14, 1, y), Q = p => T(p.map(([u, v, c]) => c ? [mx + u * mw, v, 1] : [mx + u * mw, v])), L = (p, w) => S.pen(curve(Q(p)), w);
  if (mood === 'numb' || shut) { S.part(curve(Q([[-19, 55, 1], [0, 47], [19, 53, 1], [13, 68], [-4, 72]]), true), mat('#4a1c22'), { lw: 4, hat: 0, hi: 0 }); for (const u of [-9, 0]) S.part(Q([[u, 64], [u + 8, 64], [u + 7, 71], [u + 1, 71]]), { ...M.paper, c: '#d9caa4' }, { lw: 1.6, hat: 0, hi: 0 }); if (shut) S.part(curve(Q([[8, 66, 1], [6, 82], [11, 94], [16, 82], [13, 66, 1]]), true), mat('#b9c6b0'), { lw: 2, hat: 0, hi: 1 }); }
  if (mood === 'flat') L([[-19, 58], [0, 54], [19, 60]], 5.6);
  if (mood === 'yell') { S.part(curve(Q([[-23, 42, 1], [0, 36], [23, 42, 1], [21, 72], [0, 86], [-20, 72]]), true), FLESH, { lw: 4.4, hat: .8 }); S.part(Q([[-18, 43], [18, 42], [16, 52], [-15, 53]]), { ...M.paper, c: '#e6dab8' }, { lw: 2.2, hat: 0 }); for (const u of [-8, 1, 10]) S.pen(Q([[u, 42], [u, 52]]), 2); }
  if (hurt) { S.part(curve(Q([[-18, 60, 1], [-6, 46], [14, 50], [20, 66, 1], [4, 78], [-12, 74]]), true), mat('#4a1c22'), { lw: 4.4, hat: 0, hi: 0 }); S.part(Q([[-10, 54], [10, 53], [9, 60], [-8, 61]]), { ...M.paper, c: '#e6dab8' }, { lw: 1.8, hat: 0 }); }
  if (ok) { L([[-21, 52], [-4, 65], [22, 50]], 5.6); L([[17, 46], [25, 50], [24, 56]], 3); }
  if (beard && !pink) for (let i = 0; i < 26; i++) { const [u, v] = T([[mx + S.rnd(-36, 24), S.rnd(60, 86)]])[0]; S.pen([[u, v], [u + 1.6, v + 5]], 2, { a: .5 }); }
  // capelli davanti
  if (H.f) { const p = curve(T(mixP(H.f, H.q, y)), true); cut(S, p, hm, { lw: 5, hat: 1, ha: 80, hi: 1, hiw: 3.4 }, 5); if (H.spikes) for (const [a, b, h, u] of [[-34, -14, 22, -46], [-20, 2, 30, -28]]) cut(S, curve(T([[a, -90, 1], [a - 4, -102], [u, -98 - h, 1], [b - 8, -108], [b, -100, 1]]), true), hm, { lw: 4.4, hat: .6 }, 4); }
  if (H.side) { for (const f of y < .9 ? [-1, 1] : [-1]) cut(S, curve(T(f < 0 ? mixP([[-50, -38, 1], [-68, -34], [-70, -4], [-58, 18, 1], [-50, 0]], [[-40, -40, 1], [-66, -36], [-70, -4], [-54, 24, 1], [-38, 4]], y) : [[50, -38, 1], [66, -32], [68, -6], [58, 14, 1], [50, 0]]), true), hm, { lw: 4.6, hat: 1, ha: 70 }, 4); for (const u of [-18, 0, 16]) P([[u + 6 * y, -90], [u * 1.4 + 14 * y, -104], [u * 1.9 + 20 * y, -94]], 3.4, { c: H.c }); }
  if (specs) { const g = E.map(([ex, ey, er]) => T([[ex, ey, 0]])[0].slice(0, 2).concat(er * 1.42)); for (const [cx, cy, r] of g) { S.flat(oval(cx, cy, r, r), '#dff0c0', ok ? .1 : .24); S.pen([...oval(cx, cy, r, r), [cx + r, cy]], 5.4, { c: '#1c1820', tin: 0, tout: 0 }); S.pen(oval(cx, cy, r - 1, r - 1, 3.5, 4.6), 2.4, { c: '#f4ecd8', a: .9 }); } S.pen([[g[0][0] + g[0][2], g[0][1] - 3], [g[1][0] - g[1][2], g[1][1] - 3]], 5, { tin: 0, tout: 0 }); if (y > .3) S.pen([[g[0][0] - g[0][2], g[0][1] - 3], T([[-52, -2]])[0]], 4.4, { tin: 0, tout: 0 }); }
  if (headset) { const e = T([[lerp(-58, -50, y), 6]])[0], a = curve(T(mixP([[-58, 0], [-60, -62], [0, -114], [60, -62], [58, 0]], [[-50, 0], [-50, -66], [4, -114], [52, -92], [64, -62]], y))); S.pen(a, 11, { tin: 0, tout: 0 }); S.pen(a.map(([u, v]) => [u - 1.5, v - 2]), 4, { c: '#8f8799', a: .9 }); cut(S, oval(e[0], e[1], 17, 23), mat('#2c2833'), { lw: 4, hat: .6, hi: 1 }, 4); if (y < .4) cut(S, oval(T([[58, 6]])[0][0], e[1], 14, 22), mat('#2c2833'), { lw: 4, hat: .6 }, 0); const m = T([[lerp(-20, 8, y), 72]])[0]; S.pen(curve([[e[0], e[1] + 18], [e[0] + 8, m[1] + 6], m]), 4.4, { tin: 0, tout: 0 }); S.flat(oval(m[0], m[1], 7, 6), INK); }
  return S;
}

/** Busto con giacca, camicia e cravatta. Perno: la base del collo. Il bacino è a 236 più in basso */
export function torso({ y = 1, c = '#46424f', shirt = '#d8cfbd', tie = '#7a2f36', knit = 0, seed = 7, badge = 0, cobweb = 0, len = 232 } = {}) {
  const S = leaf([-160, -50, 160, 290], seed), th = 36 * y, W = lerp(106, 95, y), R = round3(118, th), T = p => R(p).map(([u, v, k], i) => { const x = Math.abs(p[i][0]) > 110 ? Math.sign(p[i][0]) * (W + 26) : u * W / 106; return k ? [x, v, 1] : [x, v]; }), G = mat(c, { l: '#d8cbbf' }), D = curve([[-W * .5, -16, 1], [-W * .86, 0], [-W, 34], [-W * 1.03, 120], [-W * .92, len, 1], [0, len + 14], [W * .92, len, 1], [W * 1.03, 120], [W, 34], [W * .86, 0], [W * .5, -16, 1], [0, -4]], true), pc = S.shape(D);
  rim(S, D, 5); S.part(D, { ...M.paper, c: shirt, s: '#7b6a6c' }, { lw: 5, hat: .8, hg: 6 });
  S.clip(D, () => {
    for (const v of [74, 118, 160, 202]) S.flat(oval(...T([[3, v]])[0], 4, 4), '#5a4c52'); if (tie) { S.part(curve(T([[-9, 12, 1], [11, 12, 1], [17, 40], [19, 146], [2, 180, 1], [-15, 148], [-9, 40]]), true), mat(tie), { lw: 3.6, hat: .8 }); S.part(T([[-14, 6], [15, 5], [11, 30], [-8, 31]]), mat(tie), { lw: 3.4, hat: .4 }); }
    if (knit) { for (const f of [-1, 1]) { S.part(curve(T([[f * 22, -30, 1], [f * 118, -30, 1], [f * 118, len + 20, 1], [f * 12, len + 20, 1], [f * 10, 128], [f * 36, 40]]), true), G, { lw: 4.6, hat: 1, hi: 0 }); for (const v of [92, 128, 164, 200]) if (f < 0) S.part(oval(...T([[-3, v]])[0], 6, 6), mat('#cdbb98'), { lw: 2, hat: 0 }); } for (let v = 20; v < len; v += 13) S.pen(T([[-112, v], [-60, v + 5], [-30, v + 2]]), 1.6, { a: .3 }); for (let v = 20; v < len; v += 13) S.pen(T([[30, v + 2], [70, v + 5], [112, v]]), 1.6, { a: .3 }); }
    else for (const f of [-1, 1]) { S.part(curve(T([[f * 24, -34, 1], [f * 118, -34, 1], [f * 118, len + 20, 1], [f * 26, len + 20, 1], [f * 14, 186], [f * 9, 128], [f * 34, 60]]), true), G, { lw: 4.6, hat: 1.05, hg: 6, hi: 0 }); S.part(curve(T([[f * 26, -26, 1], [f * 64, 14], [f * 60, 42, 1], [f * 72, 54, 1], [f * 10, 130, 1], [f * 22, 60]]), true), mat(mix(c, '#fff3dc', .14)), { lw: 3.8, hat: .7, hi: 1 }); S.pen(T([[f * 48, len - 66], [f * 92, len - 72]]), 4); S.pen(curve(T([[f * 96, 46], [f * 84, 80], [f * 92, 118]])), 3.2, { a: .8 }); }
  });
  S.chisel(D, { w: 4, c: '#cdbfb2', a: .8 }); S.contour(D, 5.6); void pc;
  // colletto
  for (const f of [-1, 1]) S.part(T([[f * 33, -24], [f * 2, 10], [f * 17, 32], [f * 44, 2]]), { ...M.paper, c: shirt }, { lw: 3.6, hat: .3 });
  if (cobweb) web(S, -W * .92, 8, 58, 200, 280, { c: '#efe6d6', a: .85, n: 5 });
  if (badge) { for (const f of [-1, 1]) S.pen(curve(T([[f * 25, -10], [f * 22, 60], [f * 3 - 6, 122]])), 5, { c: '#7a2f36', tin: 0, tout: 0 }); }
  return S;
}
/** cartellino da visitatore, penzola dal laccio. Perno in alto */
export function badge(seed = 9, t = 'VISITATORE', n = '2009') { const S = leaf([-60, -14, 60, 130], seed); cut(S, box(-41, 0, 82, 108), CARD, { lw: 4, hat: .5 }, 4); S.part(round(-12, -8, 24, 14, 5), mat('#a7a3b0'), { lw: 2.6, hat: 0 }); S.letters(t, 0, 19, 17, RED); S.part(box(-20, 32, 40, 38), mat('#a59b8f'), { lw: 2.4, hat: .7 }); S.flat(oval(0, 46, 8, 9), '#4a3f45'); S.flat(curve([[-15, 70, 1], [-10, 58], [10, 58], [15, 70, 1]], true), '#4a3f45'); S.letters(n, 0, 90, 29, '#3b3036'); return S; }

/** manica o gamba distesa in orizzontale: dal perno (0, 0) all'altro capo (len, 0). La luce sta "sotto" perché, appesa, finisce a sinistra */
export function tube({ len = 190, w0 = 68, w1 = 52, c = '#46424f', cuff = 14, cuffC = '#e6dccb', folds = 5, seed = 11, light = [.12, .99] } = {}) {
  const S = leaf([-60, -60, len + 50, 60], seed, { light, warp: 1.2 }), n = 26, w = t => lerp(w0, w1, t) / 2 * (1 + .05 * Math.sin(t * 15 + seed)); if (cuff) cut(S, box(len - 6, -w1 * .43, cuff + 6, w1 * .86), { ...M.paper, c: cuffC }, { lw: 4, hat: .5 }, 4);
  const up = Array.from({ length: n }, (_, i) => [len * i / (n - 1), -w(i / (n - 1))]), dn = up.map(([x, y]) => [x, -y]).reverse(), cap = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 + Math.PI * (i + 1) / 10; return [Math.cos(a) * w0 / 2, Math.sin(a) * w0 / 2]; }), p = [...up, ...dn, ...cap]; cut(S, p, mat(c, { l: '#d8cbbf' }), { lw: 5, hat: 1, hg: 6, hi: 1, hiw: 3.6 }, 5);
  for (let i = 0; i < folds; i++) { const t = .16 + .74 * i / Math.max(1, folds - 1), x = len * t, f = i % 2 ? 1 : -1, z = w(t); S.pen(curve([[x - 8, -f * z * .95], [x + 4, -f * z * .2], [x - 2, f * z * .4]]), 3.4, { a: .85 }); } return S;
}
/** Mano. Perno: il polso; le dita vanno verso destra. open, fist (stringe), flop (morta), point */
export function hand(kind = 'open', { skin = SICK, seed = 13 } = {}) {
  const S = leaf([-34, -54, 74, 54], seed, { light: [.12, .99] }), c = skin.c, fin = { open: [[-20, 46, .2], [-7, 52, .1], [7, 51, -.06], [19, 44, -.2]], flop: [[-12, 44, .5], [-3, 48, .42], [6, 46, .36], [15, 40, .3]], fist: [], point: [[-8, 56, 0]] }[kind], th = { open: [[4, -13], [16, -32], [30, -38]], flop: [[4, -10], [14, -22], [28, -20]], fist: [[4, -12], [18, -22], [30, -14]], point: [[4, -12], [18, -20], [30, -12]] }[kind];
  const F = [...fin.map(([o, l, b]) => curve([[8, o * .7], [8 + l * .55, o + b * 14], [8 + l, o * 1.05 + b * 46]])), curve(th)], go = (w, col) => { S.flat(oval(8, 0, w + 14, w + 13), col); if (kind === 'fist' || kind === 'point') S.flat(round(6 - w + 6, -20 - w + 6, 30 + w * 2 - 12, 40 + w * 2 - 12, 12), col); for (const q of F) { S.pen(q, w * 2, { c: col, tin: 0, tout: 0 }); S.flat(oval(...q[q.length - 1], w, w), col); } };
  go(11, RIM); go(8.6, INK); go(5.4, c); if (kind === 'fist' || kind === 'point') for (const v of kind === 'point' ? [2, 13] : [-10, 1, 12]) S.pen([[20, v], [36, v + 1]], 3, { a: .9 }); for (const q of F) S.pen(q.map(([u, v]) => [u, v + 2]), 2, { c: '#fbf6e2', a: .75 }); S.hatch(oval(6, 0, 16, 15), { ang: 50, gap: 6, w: 2, a: .5, tone: () => .4 }); return S;
}
/** la tazza è diventata una mano */
export function mugHand(seed = 15) {
  const S = leaf([-44, -96, 96, 66], seed), px = 26, py = -8, skin = SICK; S.pen(curve([[px + 40, py - 32], [px + 68, py - 26], [px + 64, py + 10], [px + 36, py + 16]]), 17, { tin: 0, tout: 0 }); S.pen(curve([[px + 40, py - 32], [px + 68, py - 26], [px + 64, py + 10], [px + 36, py + 16]]), 9, { c: '#e6dccb', tin: 0, tout: 0 });
  cut(S, curve([[px - 42, py - 50, 1], [px + 42, py - 52, 1], [px + 40, py + 20], [px + 24, py + 38], [px - 22, py + 40], [px - 40, py + 20]], true), CARD, { lw: 5, hat: .8, hi: 1, hiw: 3 }, 5); S.part(oval(px, py - 51, 42, 11), mat('#3a211a'), { lw: 4, hat: 0 }); for (const a of [-22, -4, 14]) { const q = curve([[px - 48, py + a + 4], [px - 16, py + a - 2], [px + 12, py + a + 1]]); S.pen(q, 17, { tin: 0, tout: 0 }); S.flat(oval(px + 12, py + a + 1, 8.4, 8.4), INK); S.pen(q, 11, { c: mix(skin.c, '#efe7d8', .5), tin: 0, tout: 0 }); S.flat(oval(px + 12, py + a + 1, 5.4, 5.4), mix(skin.c, '#efe7d8', .5)); }
  S.crack(px + 4, py + 10, 70, 40, { w: 2.6 }); return S;
}
/** Scarpa. Perno: la caviglia, 24 sopra la suola. side = di profilo verso destra, front = di fronte */
export function shoe(front = false, c = '#2a2028', seed = 17) {
  const S = leaf([-46, -34, 66, 40], seed); if (front) { cut(S, curve([[-24, 24, 1], [-25, 2], [-15, -18], [15, -18], [25, 2], [24, 24, 1]], true), mat(c), { lw: 4.4, hat: .5, hi: 1, hiw: 3 }, 4); S.pen([[-25, 22], [25, 22]], 5.4, { tin: 0, tout: 0 }); for (const v of [-8, 0]) S.pen([[-8, v], [8, v]], 2.6, { c: '#cbb9ae', a: .8 }); return S; }
  cut(S, curve([[-25, 24, 1], [-28, 2], [-20, -16], [14, -16], [32, 2], [54, 10], [57, 24, 1]], true), mat(c), { lw: 4.4, hat: .5, hi: 1, hiw: 3 }, 4); S.pen([[-26, 22], [57, 22]], 5.4, { tin: 0, tout: 0 }); for (const u of [10, 19]) S.pen([[u - 5, -10], [u + 6, -4]], 2.6, { c: '#cbb9ae', a: .8 }); return S;
}

/** il promemoria sulla fronte: cade quando qualcuno si sveglia. Perno al centro */
export function memo(t = ['svegliare', 'alle 18'], c = '#e0bd55', seed = 23) { const S = leaf([-50, -48, 50, 48], seed), p = [[-35, -33], [35, -33], [36, 24], [22, 33], [-35, 33]]; S.drop(p, 3, 5, .4, 3); S.part(p, { ...M.paper, c, s: mix(c, '#4a231f', .6) }, { lw: 3.4, hat: .3, hi: .9 }); S.part([[36, 24], [22, 33], [21, 21]], { ...M.paper, c: mix(c, '#fff6da', .5) }, { lw: 2.4, hat: 0 }); t.forEach((l, i) => S.letters(l, 0, (i - (t.length - 1) / 2) * 23, Math.min(29, 170 / l.length), '#4a231f', { font: HAND, weight: 400 })); return S; }

// ------------------------------------------------------------------ quello che portano in braccio: il loro lavoro. Perno: sotto, al centro
export function keyboard(seed = 31, w = 176) { const S = leaf([-110, -34, 110, 16], seed), p = [[-w / 2, 0, 1], [-w / 2 + 6, -22, 1], [w / 2 - 6, -22, 1], [w / 2, 0, 1]]; cut(S, p, mat('#b9ae9f', { l: '#f6ecd8' }), { lw: 4.4, hat: .5 }, 4); for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) { const u = -w / 2 + 13 + i * (w - 26) / 11 + (1 - r) * 2; S.part(box(u, -19 + r * 9, (w - 26) / 11 - 3, 6.4), CARD, { lw: 1.6, hat: 0, hi: 0 }); } return S; }
/** pratiche: cinque faldoni, i fogli che scappano e una tastiera in cima */
export function loadFiles(seed = 33) {
  const S = leaf([-150, -190, 150, 24], seed), C = ['#6b2c36', '#3f4c5a', '#8c6a3c', '#4d5a4c', '#5d4650']; let y = 0; C.forEach((c, i) => { const w = 184 - (i * 37 % 26), h = 23 + (i * 13 % 9), o = [4, -9, 7, -4, 9][i]; if (i % 2) sheet(S, o + 74 * (i % 4 ? 1 : -1), y - 7, 64, 38, { rot: i * 21 % 17 - 8, c: PAPERS[i % 4], rows: 2, lw: 2.4 }); pile(S, o, y - 4, w - 26, h - 9, { t: 5, jit: 5, lw: 1.6 }); const p = box(o - w / 2, y - h, 26, h); cut(S, [[o - w / 2, y], [o + w / 2 - 8, y], [o + w / 2 - 8, y - 5], [o - w / 2 + 24, y - 6], [o - w / 2 + 24, y - h + 6], [o + w / 2, y - h + 5], [o + w / 2, y - h], [o - w / 2, y - h]], mat(c, { l: '#e0cdb8' }), { lw: 4.2, hat: .7 }, 4); S.part(box(p[0][0] + 5, y - h + 7, 13, h - 14), CARD, { lw: 1.8, hat: 0 }); y -= h; });
  cable(S, -80, y - 6, -128, -40, 26, { w: 5 }); S.paste(keyboard(seed + 1), 4, y - 1, { r: -4 }); return S;
}
/** un monitor col tubo, pesante come il mese di chiusura */
export function loadTube(seed = 35) {
  const S = leaf([-140, -190, 150, 24], seed), c = mat('#a89c8d', { l: '#f2e6d0' }); cut(S, [[-52, 0], [60, 0], [48, -14], [-40, -14]], c, { lw: 4 }, 4); cut(S, curve([[64, -30, 1], [112, -46], [118, -96], [66, -138, 1]], true), { ...c, c: '#83786d' }, { lw: 4.4, hat: 1 }, 0); cut(S, round(-92, -146, 172, 134, 14), c, { lw: 5, hat: .8 }, 5); const g = round(-74, -130, 128, 92, 20); S.part(g, mat('#1e2f2b'), { lw: 4.4, hat: 0, hi: 0 }); S.clip(g, () => { S.glow(-12, -86, 90, '#9fe0a0', .6); S.letters('attendere', -10, -100, 24, '#dcf5c4'); S.letters('prego', -10, -76, 24, '#dcf5c4'); for (let v = -128; v < -38; v += 7) S.pen([[-74, v], [54, v]], 1.6, { a: .28 }); }); S.chisel(g, { c: '#eafbd2', a: .7 }); pill(S, 20, -32, 26, 9, '', { c: '#6c8a66' }); S.flat(oval(-60, -27, 5, 5), '#e0683c'); cable(S, 104, -60, 126, 6, 34, { w: 5.5 }); S.paste(keyboard(seed + 1), -6, -146, { r: 3 }); return S;
}
/** lo scatolone di chi trasloca da anni: «varie ed eventuali» */
export function loadBox(seed = 37) {
  const S = leaf([-140, -210, 150, 24], seed), c = mat('#9a7350', { l: '#ecc99a' }); S.pen(curve([[58, -90], [66, -140], [50, -176], [18, -170]]), 9, { tin: 0, tout: 0 }); cut(S, [[24, -182], [-2, -160], [8, -146], [42, -166]], mat('#4d5a4c'), { lw: 4 }, 4); for (const [x, y, r] of [[-70, -118, -30], [-52, -136, -8], [-34, -122, 18]]) cut(S, turn(oval(x, y, 11, 30), r * DEG, x, y + 24), mat('#5d6f4d', { l: '#c9d79a' }), { lw: 3.4, hat: .6 }, 3); sheet(S, 6, -104, 52, 74, { rot: 9, c: PAPERS[1], rows: 4, lw: 2.6 }); S.paste(keyboard(seed + 1, 150), 0, -92, { r: -9 });
  cut(S, box(-88, -94, 176, 94), c, { lw: 5, hat: .8 }, 5); S.part([[-88, -94], [-112, -72], [-92, -62], [-74, -92]], { ...c, c: '#b58a62' }, { lw: 4 }); S.part([[88, -94], [116, -76], [94, -64], [72, -92]], { ...c, c: '#7d5b3e' }, { lw: 4 }); S.part(box(-14, -94, 28, 94), mat('#c4a878'), { lw: 2, hat: .3, a: .8 }); S.part(turn(box(-66, -62, 132, 36), -2 * DEG, 0, -44), CARD, { lw: 3 }); S.letters('VARIE ED', 0, -52, 17, '#3b3036', { rot: -2 }); S.letters('EVENTUALI', 0, -36, 17, '#3b3036', { rot: -2 }); return S;
}
/** foglio volante e pallina di carta */
export const leafPaper = (i = 0) => { const S = leaf([-36, -44, 36, 44], 41 + i); sheet(S, 0, 0, 48, 62, { rot: [4, -8, 12][i % 3], c: PAPERS[i % 4], rows: 5, lw: 2.8 }); return S; };
export const ballPaper = () => { const S = leaf([-34, -60, 34, 12], 47); crumple(S, 0, 6, 26); return S; };
/** la borsa per andare a casa. Perno: la maniglia */
export function bag(seed = 49) { const S = leaf([-70, -20, 70, 96], seed); S.pen(curve([[-22, 26], [-18, 2], [18, 2], [22, 26]]), 10, { tin: 0, tout: 0 }); S.pen(curve([[-22, 26], [-18, 2], [18, 2], [22, 26]]), 4, { c: '#8d6a4c', tin: 0, tout: 0 }); cut(S, curve([[-54, 22, 1], [54, 22, 1], [58, 84, 1], [-58, 84, 1]], true), mat('#6d4a34', { l: '#e3b98a' }), { lw: 4.6, hat: .8 }, 4); S.part(curve([[-55, 22, 1], [55, 22, 1], [50, 50], [0, 60], [-50, 50]], true), mat('#7d583e', { l: '#e3b98a' }), { lw: 4 }); S.part(box(-7, 48, 14, 15), M.brass, { lw: 2.6 }); return S; }
