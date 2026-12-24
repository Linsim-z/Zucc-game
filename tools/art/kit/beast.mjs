/**
 * ANATOMIA: i pezzi con cui si costruisce una creatura del Registro. Arti d'inchiostro sottili, occhi stanchi, zanne,
 * e tutto quello che sta attorno a un disegno vero su un quaderno: macchia d'acquerello, matita, frecce, appunti a mano.
 */
import { DEG, INK, M, Sheet, box, clamp, curve, dense, hex, lerp, mix, noise, oval, round, smooth, turn } from '../brush.mjs';

export const HAND = 'Covered By Your Grace', PENCIL = '#6f5c52', RED = '#7a2c2a', BLACK = '#17131a';
/** colori delle interfacce, spenti quanto basta per stare in un libro vecchio */
export const UI = { blue: '#46669f', sky: '#8fa8c4', wine: '#96423f', gold: '#c4913f', green: '#6c8a66', bone: '#c4bdb4', line: '#b3a89c' };
export const CARD = { c: '#efe7d8', s: '#a2938c', l: '#fffcf3', k: INK, bloom: .16, streak: .03, ang: 10 };
export const BONE = { c: '#c6beb3', s: '#6f6364', l: '#f4ecdf', k: INK, bloom: .26, streak: .04, ang: 90 };
export const FLESH = { c: '#8d3a3b', s: '#2c0f17', l: '#e09a86', k: '#14080c', bloom: .4, streak: .14, ang: 0 };
/** pelle di chi sta troppo sotto i neon */
export const PALE = { c: '#cfc4b6', s: '#6c5c66', l: '#fbf2e2', k: INK, bloom: .28, streak: .04, ang: 90 };
export const mat = (c, o = {}) => ({ c, s: mix(c, '#130d14', .72), l: mix(c, '#fff3dc', .62), k: INK, bloom: .3, streak: .1, ang: 86, ...o });
export const leafOf = (seed, area = [-345, -790, 345, 62], o = {}) => new Sheet(area, { scale: 1.5, seed, warp: 2.6, wave: 130, ...o });

/** per le miniature dell'indice: solo la creatura, senza macchie, matita e appunti */
let plain = false; export const bare = v => { plain = v; };
/** macchia d'acquerello dietro la creatura, con gli schizzi */
export function splash(s, x, y, rx, ry, c, { a = .5, n = 26, rough = .13, drops = 26 } = {}) {
  if (plain) return;
  const q = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283, k = 1 + rough * (noise(Math.cos(t) * 2.1 + s.sd, Math.sin(t) * 2.1) * 1.5 + .5 * noise(Math.cos(t) * 6, Math.sin(t) * 6 + s.sd)); const m = 20, soft = (v, a, b) => v < a + m ? a + m * Math.exp((v - a - m) / m) : v > b - m ? b - m * Math.exp((b - m - v) / m) : v; return [soft(x + Math.cos(t) * rx * k, s.area[0], s.area[2]), soft(y + Math.sin(t) * ry * k, s.area[1], s.area[3])]; }), p = curve(q, true);
  s.wash(p, { c, s: mix(c, '#3a2b33', .5), l: mix(c, '#f6ead2', .6), k: INK }, { a, bloom: .95, edge: .95, sh: .3, streak: 0, size: 1.6 }); s.contour(p, 3, { c: mix(c, '#3a2b33', .5), a: a * .5, gap: .4, twice: 0, thin: .5, fat: 1 });
  for (let i = 0; i < drops; i++) { const t = s.rnd(0, 6.283), k = s.rnd(1.02, 1.34), r = 1 + 7 * Math.pow(s.r(), 4); s.flat(oval(x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k, r, r * s.rnd(.7, 1), 0, 6.283, 14), mix(c, '#3a2b33', .3), a * s.rnd(.4, 1)); }
}
/** linee di costruzione a matita: cerchi, assi, ripensamenti */
export const pencil = (s, p, w = 1.4, a = .42) => plain ? s : s.pen(p, w, { c: PENCIL, a, tin: .1, tout: .2, wob: .5 });
export function construct(s, x, y, r, { axis = 1 } = {}) { for (let i = 0; i < 2; i++) pencil(s, oval(x + s.rnd(-4, 4), y + s.rnd(-4, 4), r * s.rnd(.97, 1.04), r * s.rnd(.97, 1.04), s.rnd(0, 6), s.rnd(11.4, 12.6), 60), 1.2, .34); if (axis) { pencil(s, [[x - r * 1.25, y + 3], [x, y - 2], [x + r * 1.25, y]], 1.1, .3); pencil(s, [[x + 2, y - r * 1.25], [x - 2, y], [x + 1, y + r * 1.25]], 1.1, .3); } }
/** ombra a terra fatta di trattini, come si fa a penna */
export function shade(s, x, w, y = 0, h = 20, a = .85) { const o = oval(x, y, w / 2, h); s.flat(o, '#3b2c33', .16); s.hatch(o, { ang: 6, gap: 4.4, w: 2.2, a, tone: (u, v) => 1.15 * (1 - Math.hypot((u - x) / (w / 2), (v - y) / h)) + .06, bow: 1.4, len: 110 }); }

const normal = (q, i) => { const A = q[Math.max(0, i - 1)], B = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [-(B[1] - A[1]) / l, (B[0] - A[0]) / l]; };
/** arto d'inchiostro: nero, sottile, con un filo di luce sul lato giusto */
export function limb(s, pts, w0 = 17, w1 = 9, { c = BLACK, l = '#cbb9ae', a = .85, line = 0 } = {}) {
  const q = curve(pts, false, 6), n = q.length - 1, W = t => lerp(w0, w1, t); if (line) s.pen(q, t => W(t) + line * 2, { c: INK, tin: 0, tout: 0 }); s.pen(q, W, { c, tin: 0, tout: 0 });
  const m = normal(q, n >> 1), sd = m[0] * s.light[0] + m[1] * s.light[1] > 0 ? 1 : -1, r = q.map((p, i) => { const [u, v] = normal(q, i), d = W(i / n) * .27 * sd; return [p[0] + u * d, p[1] + v * d]; }); s.pen(r.slice(Math.round(n * .07), Math.max(3, Math.round(n * .94))), t => W(t) * .17 + .7, { c: l, a, tin: .15, tout: .35 }); return q;
}
/** artigli: `an` è dove puntano, in gradi */
export function claws(s, x, y, an = 90, k = 1, n = 3, { spread = 24, len = 34, c = BLACK, bend = 1, tip = '#e9dcc6' } = {}) {
  s.flat(oval(x, y, 9 * k, 8 * k), c); for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, a = (an + o * spread) * DEG, b = a + bend * (o <= 0 ? -1 : 1) * .5, L = len * k * (1 - Math.abs(o) * .1) * s.rnd(.9, 1.1), m = [x + Math.cos(b) * L * .55, y + Math.sin(b) * L * .55], e = [x + Math.cos(a) * L, y + Math.sin(a) * L], q = curve([[x, y], m, e]); s.pen(q, t => 10 * k * (1 - t) + 1, { c, tin: 0, tout: .1 }); s.pen(q.slice(Math.round(q.length * .55)).map(([u, v]) => [u - .8 * k, v - .8 * k]), t => 3 * k * (1 - t) + .5, { c: tip, a: .85, tin: .2, tout: .2 }); }
}
/** scarpa lucida da ufficio: quasi tutte le creature ne portano almeno una */
export function shoe(s, x, y, k = 1, f = 1, c = '#2a2028') { const T = p => p.map(([u, v, z]) => z ? [x + u * f * k, y + v * k, 1] : [x + u * f * k, y + v * k]); const p = curve(T([[-15, 0, 1], [-17, -14], [-9, -23], [6, -20], [22, -11], [36, -7], [38, 0, 1]]), true); s.part(p, mat(c), { lw: 2.8 * k, hat: .5, hi: 1, hiw: 2.2 * k }); s.pen(T([[-15, -1.5], [38, -1.5]]), 3.4 * k, { tin: 0, tout: 0 }); s.pen(curve(T([[-8, -19], [2, -16], [9, -18]])), 1.8 * k, { c: '#e9dcc6', a: .7 }); }
/** occhio tondo: `look` sposta la pupilla (-1..1), `lid` abbassa la palpebra (0..1) */
export function eye(s, x, y, r, { look = [0, 0], lid = .25, tilt = 0, iris = UI.blue, white = '#f7efdf', pupil = .46, bag = 1, vein = 1, lash = 0, lidC = '#b7a9a0' } = {}) {
  const o = oval(x, y, r, r * .98), T = p => turn(p, tilt * DEG, x, y); s.part(o, { ...CARD, c: white, s: '#8d7a7c' }, { lw: 0, hat: .5, hg: 4, hw: 1.4, hi: 0, tone: (u, v) => smooth(r * .3, -r * .9, v - y) * .8 }); s.clip(o, () => {
    if (vein) for (let i = 0; i < 5; i++) { const a = s.rnd(0, 6.283); s.pen(curve([[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + .2) * r * .75, y + Math.sin(a + .2) * r * .75], [x + Math.cos(a - .1) * r * .55, y + Math.sin(a - .1) * r * .55]]), r * .05, { c: '#a5453f', a: .55, tin: 0 }); }
    const px = x + look[0] * r * .42, py = y + look[1] * r * .42; s.part(oval(px, py, r * .62, r * .62), mat(iris, { bloom: .5 }), { lw: r * .07, hat: 0, hi: 0 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + s.rnd(0, .2); s.pen([[px + Math.cos(a) * r * .34, py + Math.sin(a) * r * .34], [px + Math.cos(a) * r * .58, py + Math.sin(a) * r * .58]], r * .04, { c: mix(iris, '#fff3dc', .5), a: .6 }); } s.flat(oval(px, py, r * pupil * .72, r * pupil * .72), INK); s.flat(oval(px - r * .2, py - r * .22, r * .13, r * .1), '#fffaf0');
    if (lid > 0) { const Y = y - r + 2 * r * lid, L = T([[x - r * 1.4, y - r * 1.5], [x + r * 1.4, y - r * 1.5], [x + r * 1.4, Y], [x, Y + r * .16], [x - r * 1.4, Y]]); s.part(L, mat(lidC), { lw: 0, hat: .8, hg: 4, hi: 0 }); s.pen(T([[x - r * 1.2, Y], [x, Y + r * .16], [x + r * 1.2, Y]]), r * .13, { tin: 0, tout: 0 }); } });
  s.contour(o, Math.max(2.4, r * .11), { gap: 0 }); if (bag) for (const d of [1.16, 1.32]) s.pen(curve([[x - r * .7, y + r * d * .78], [x, y + r * d], [x + r * .7, y + r * d * .78]]), r * .06 + .8, { a: .75 });
}
/** zanne lungo una linea; `d` 1 pendono, -1 spuntano da sotto */
export function fangs(s, path, n, h, d = 1, { c = '#f2e7d0', jag = .4, w = 1, lw = 1.8 } = {}) { const q = dense(path, false, 3), N = q.length - 1; for (let i = 0; i < n; i++) { const a = q[Math.round(N * (i + .5 - .47 * w) / n)], b = q[Math.round(N * (i + .5 + .47 * w) / n)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * d, ny = (b[0] - a[0]) / L * d, H = h * s.rnd(1 - jag, 1 + jag), t = s.rnd(.35, .65), e = [lerp(a[0], b[0], t) + nx * H, lerp(a[1], b[1], t) + ny * H]; s.part([a, [lerp(a[0], e[0], .5) - ny * -.6, lerp(a[1], e[1], .5)], e, [lerp(b[0], e[0], .5), lerp(b[1], e[1], .5)], b], { ...M.paper, c, s: '#8d6a56' }, { lw, hat: 0, hi: .6, hiw: 1.4, bloom: .1 }); } }
/** filo di bava, o d'inchiostro, o di toner */
export function drip(s, x, y, l, w = 5, c = '#d9cdb8') { const p = curve([[x - w * .5, y, 1], [x - w * .28, y + l * .6], [x - w * .55, y + l * .86], [x, y + l], [x + w * .55, y + l * .86], [x + w * .28, y + l * .6], [x + w * .5, y, 1]], true); s.part(p, mat(c), { lw: 1.5, hat: 0, hi: .9, hiw: 1.4 }); }

/** appunto del custode: righe a penna e, volendo, una freccia che parte da `from` e arriva dove serve */
export function note(s, x, y, text, { size = 33, rot = -2, align = 'center', c = RED, arrow = null, lh = .92 } = {}) {
  if (plain) return;
  text.split('\n').forEach((t, i) => s.letters(t, x, y + i * size * lh, size, c, { font: HAND, weight: 400, rot, align, jit: .025 })); if (!arrow) return; const q = curve(arrow), e = q[q.length - 1], b = q[Math.max(0, q.length - 4)], a = Math.atan2(e[1] - b[1], e[0] - b[0]); s.pen(q, 2.3, { c, tin: .1, tout: .05 }); for (const o of [2.55, -2.6]) s.pen([e, [e[0] + Math.cos(a + o) * 13, e[1] + Math.sin(a + o) * 13]], 2.3, { c, tin: 0, tout: .4 });
}
export const fig = (s, x, y, n) => plain ? s : s.letters('fig. ' + n, x, y, 23, '#5b4a45', { style: 'italic', weight: 600, jit: .02 });

// ------------------------------------------------------------------ pezzi d'interfaccia, disegnati
/** cartoncino con gli angoli tondi e il filetto grigio */
export function slab(s, x, y, w, h, r = 16, { m = CARD, lw = 3.4, hat = .55, line = 1 } = {}) { const p = round(x, y, w, h, r); s.part(p, m, { lw, hat, hg: 6, hiw: 2 }); if (line) s.contour(round(x + 6, y + 6, w - 12, h - 12, Math.max(2, r - 5)), 1.5, { c: UI.line, a: .8, gap: .3, twice: 0 }); return p; }
export function pill(s, x, y, w, h, t = '', { c = UI.blue, ink = '#fbf3e4', size = h * .62, lw = 2.2, m = null } = {}) { s.part(round(x, y, w, h, h / 2 - .5), m ?? mat(c), { lw, hat: .35, hg: 5, hi: .7, hiw: 1.6 }); if (t) s.letters(t, x + w / 2, y + h * .53, size, ink, { jit: .02 }); }
export const bone = (s, x, y, w, h, m = BONE) => s.part(round(x, y, w, h, h / 2 - .4), m, { lw: 1.8, hat: .5, hg: 4.4, hi: .6, hiw: 1.4 });
/** riga di dettaglio: icona e scritta */
export function row(s, x, y, t, { k = 1, i = 0, c = '#4b4048', ic = UI.blue } = {}) { const z = 9 * k; if (i % 4 === 0) s.pen([...oval(x + z, y, z * .8, z * .8), [x + z * 1.8, y]], 2 * k, { c: ic, tin: 0, tout: 0 }); if (i % 4 === 1) { const b = box(x + z * .25, y - z * .7, z * 1.5, z * 1.4); s.pen([...b, b[0]], 2 * k, { c: ic, tin: 0, tout: 0 }); s.pen([[x + z * .25, y - z * .2], [x + z * 1.75, y - z * .2]], 1.6 * k, { c: ic }); } if (i % 4 === 2) { s.pen([[x + z * .3, y - z], [x + z * .3, y + z]], 2 * k, { c: ic }); s.flat([[x + z * .3, y - z], [x + z * 1.8, y - z * .5], [x + z * .3, y]], ic); } if (i % 4 === 3) { s.pen([...oval(x + z, y - z * .4, z * .42, z * .42), [x + z * 1.42, y - z * .4]], 2 * k, { c: ic, tin: 0, tout: 0 }); s.pen(curve([[x + z * .2, y + z * .9], [x + z, y + z * .2], [x + z * 1.8, y + z * .9]]), 2 * k, { c: ic }); } s.letters(t, x + z * 2.7, y + 1, 19 * k, c, { align: 'left', jit: .02 }); }
/** sagoma di chi lavora qui, per capire quanto è grande */
export function mate(s, x, y, h = 92) { const k = h / 100, P = p => p.map(([u, v, c]) => c ? [x + u * k, y + v * k, 1] : [x + u * k, y + v * k]); s.flat(curve(P([[-9, 0, 1], [-8, -30], [-13, -34], [-12, -58], [-5, -66], [5, -66], [12, -58], [13, -34], [8, -30], [9, 0, 1], [2, 0, 1], [0, -26, 1], [-2, 0, 1]]), true), '#4d3f45', .85); s.flat(oval(x, y - 81 * k, 12 * k, 13 * k), '#4d3f45', .85); s.pen(P([[-26, 0], [30, 0]]), 2, { c: PENCIL, a: .7 }); }
export const sub = (area, o) => new Sheet(area, { scale: 1.5, warp: 1.6, wave: 120, ...o });
