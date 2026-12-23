/**
 * Disegna la SALA DI SELEZIONE (e le porte dell'ascensore usate come transizione).
 *   npm run art:select  [-- sky hall plinth niche door tv]
 * Risultato in public/assets/select/. Un proprio disegno in art/override/select/ (hall.png, sky.png…) prende il
 * posto di quello generato: vedi docs/IMMAGINI.md.
 */
import { fileURLToPath } from 'node:url';
import { GlobalFonts } from '@napi-rs/canvas';
import { Ink, C, arch, circle, flipX, hex, lerp, mix, move, rect, TAU } from './ink.mjs';
import { block, Zed } from './hub_props.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = ROOT + 'public/assets/select/';
for (const [f, n] of [['barlow-condensed/files/barlow-condensed-latin-600-normal', 'Barlow Condensed'], ['grenze-gotisch/files/grenze-gotisch-latin-600-normal', 'Grenze Gotisch']]) GlobalFonts.registerFromPath(`${ROOT}node_modules/@fontsource/${f}.woff2`, n);
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), H = 1080, L = [-.62, -.78];

// ================================================================== FUORI: la Torre
async function sky() {
  const W = 1500, k = new Ink(W, H, { scale: 1.25, seed: 7 });
  k.grad(rect(0, 0, W, H), 0, 0, 0, 860, [[0, '#4a434e'], [.3, '#6b626d'], [.62, '#998e90'], [.86, '#c9bdb2'], [1, '#d8ccc0']]);
  k.glow(430, 300, 520, '#e8ddd0', .75); k.poly(circle(430, 300, 88, 44), '#efe6da', { wob: 0, alpha: .92 }); k.poly([[372, 330], [430, 318], [506, 336], [470, 372], [392, 370]], '#cfc3b8', { alpha: .4 });
  // nubi a pennellate larghe
  for (const [y, col, n, a] of [[150, '#3b353f', 34, .3], [300, '#57505a', 30, .26], [430, '#e6dccf', 22, .2], [560, '#7b7279', 24, .24]]) k.brush(rect(-100, y - 130, W + 200, 260), col, { n, len: [260, 820], w: [22, 88], ang: -.06, jit: .07, alpha: a });
  for (let i = 0; i < 9; i++) { const x = k.rnd(0, W), y = k.rnd(120, 520), s = k.rnd(.6, 1.3), p = [[x - 190 * s, y], [x - 120 * s, y - 26 * s], [x - 30 * s, y - 22 * s], [x + 30 * s, y - 46 * s], [x + 110 * s, y - 24 * s], [x + 210 * s, y - 8 * s], [x + 120 * s, y + 10 * s], [x - 40 * s, y + 6 * s]]; k.poly(p, i % 3 ? '#5b545f' : '#b3a8a4', { wob: 5, alpha: .3 }); }

  // pianura e paese
  k.grad(rect(0, 760, W, 330), 0, 760, 0, 900, [[0, '#8a8083'], [1, '#4d464f']]);
  const poplar = (x, y, h, col) => { const w = h * .16, p = [[x - 2, y], [x - w * .5, y - h * .2], [x - w * .6, y - h * .45], [x - w * .3, y - h * .78], [x + 1, y - h], [x + w * .36, y - h * .74], [x + w * .56, y - h * .4], [x + w * .4, y - h * .16], [x + 2, y]]; k.poly(p, col); k.rim(p, { dir: L, w: w * .16, color: '#e6dccf', alpha: .4 }); };
  for (let i = 0; i < 44; i++) poplar(k.rnd(-20, W), 778 + k.rnd(0, 6), k.rnd(40, 84), '#7d7479'); k.grad(rect(0, 690, W, 110), 0, 690, 0, 800, [[0, hex('#c9bdb2', 0)], [1, hex('#c9bdb2', .5)]]);
  for (const [x, w, h, r] of [[90, 90, 46, 16], [200, 70, 60, 22], [286, 110, 40, 18], [620, 96, 52, 20], [1150, 120, 48, 20], [1300, 84, 62, 24]]) { const p = [[x, 800], [x, 800 - h], [x + w * .5, 800 - h - r], [x + w, 800 - h], [x + w, 800]]; k.poly(p, '#544d56'); k.rim(p, { dir: L, w: 3, color: '#d8ccbd', alpha: .6 }); for (let i = 0; i < 3; i++) if (k.r() < .55) k.poly(rect(x + 12 + i * w * .28, 800 - h * .62, 9, 13), '#e8b768', { wob: 0, alpha: .9 }); }
  const cb = [[520, 800], [521, 640], [530, 634], [542, 588], [554, 634], [563, 640], [564, 800]]; k.poly(cb, '#4a434d'); k.rim(cb, { dir: L, w: 4, color: '#d8ccbd', alpha: .7 }); k.poly(arch(542, 684, 16, 32, 1.2, 6), '#1f1c22', { wob: 0 });
  for (let i = 0; i < 17; i++) poplar(40 + i * 92 + k.rnd(-26, 26), 826 + k.rnd(0, 8), k.rnd(90, 160), '#4a434d');
  tower(k, TOWER.x, 850); k.grad(rect(0, 660, W, 220), 0, 660, 0, 880, [[0, hex('#b9ada6', 0)], [.7, hex('#b9ada6', .34)], [1, hex('#8d8286', .2)]]);
  k.brush(rect(0, 60, W, 840), '#efe6da', { n: 110, len: [90, 320], w: [1, 2.2], ang: 1.74, jit: .02, alpha: .16 });
  return k.save(OUT + 'sky.webp', { q: 86 });
}
/** la Torre: mezza cattedrale, mezzo palazzo di uffici, un po' storta */
export const TOWER = { x: 955, floors: [] };
function tower(k, cx, y0) {
  const T = 9, top = 366, b = '#2b2730', at = t => { const e = Math.pow(t, .86); return { y: lerp(y0, top, t), w: lerp(206, 96, e), x: cx + Math.sin(t * 2.2) * 9 }; }, shp = [];
  for (let i = 0; i <= T; i++) shp.push(at(i / T));
  // contrafforti laterali con pinnacoli
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = shp[i], c = shp[i + 1], x = a.x + s * (a.w / 2 + 18 - i * 1.7), p = [[x - 7, y0], [x - 6, c.y - 4], [x, c.y - 32 + i * 2], [x + 6, c.y - 4], [x + 7, y0]]; k.poly(p, mix(b, '#4a434d', i / 9)); k.rim(p, { dir: L, w: 2.6, color: '#e6dccf', alpha: s < 0 ? .9 : .5 }); const q = [[x, c.y + 15], [x - s * 9, c.y + 4], [a.x + s * c.w / 2, c.y - 8], [a.x + s * c.w / 2, c.y + 3], [x - s * 5, c.y + 22]]; k.poly(q, '#37323a'); }
  for (let i = 0; i < T; i++) {
    const a = shp[i], c = shp[i + 1], p = [[a.x - a.w / 2, a.y], [c.x - c.w / 2 - 3, c.y], [c.x + c.w / 2 + 3, c.y], [a.x + a.w / 2, a.y]]; k.poly(p, mix(b, '#514a56', i / 11)); k.grad(p, a.x - a.w / 2, 0, a.x + a.w / 2, 0, [[0, hex('#8d8286', .5)], [.32, hex('#4a434d', .1)], [1, hex('#131116', .7)]]);
    const n = Math.round(a.w / 17), rows = 2, hh = (a.y - c.y - 13) / rows; for (let r = 0; r < rows; r++) for (let j = 0; j < n; j++) { const u = (j + .5) / n, yy = a.y - 5 - r * hh, ww = lerp(a.w, c.w, (a.y - yy) / (a.y - c.y)), x = lerp(a.x, c.x, (a.y - yy) / (a.y - c.y)) - ww / 2 + u * ww; if (Math.abs(u - .5) < .11) continue; const lit = k.r(); k.poly(arch(x, yy, ww / n * .5, hh * .72, 1.2, 5), lit < .3 ? '#eebc6c' : lit < .36 ? '#c6d58e' : lit < .4 ? '#a6dedb' : '#17151a', { wob: 0, alpha: lit < .4 ? .95 : .85 }); }
    const co = [[c.x - c.w / 2 - 9, c.y + 3], [c.x - c.w / 2 - 6, c.y - 5], [c.x + c.w / 2 + 6, c.y - 5], [c.x + c.w / 2 + 9, c.y + 3]]; k.poly(co, '#3f3943'); k.rim(co, { dir: [-.3, -1], w: 3, color: '#e6dccf', alpha: .85 }); k.rim(p, { dir: [-1, 0], w: 3, color: '#e6dccf', alpha: .7 }); TOWER.floors.push([Math.round((a.x + c.x) / 2), Math.round((a.y + c.y) / 2)]);
  }
  // pozzo dell'ascensore, in vista
  const sh = [[shp[0].x - 13, y0], [shp[T].x - 7, top], [shp[T].x + 7, top], [shp[0].x + 13, y0]]; const mid = []; for (let i = 0; i <= T; i++) mid.push([shp[i].x, shp[i].y]); k.stroke(mid, '#131116', 17, 1, 0); k.stroke(mid.map(([x, y]) => [x - 8, y]), '#8d8286', 1.8, .8, 0); k.stroke(mid.map(([x, y]) => [x + 8, y]), '#5b545d', 1.6, .8, 0); void sh;
  for (let i = 0; i < 62; i++) { const t = i / 62, a = at(t); k.line([[a.x - 7, a.y], [a.x + 7, a.y - 3.5]], '#4a434d', 1.3, .8); }
  // corona: rosone acceso, guglie, antenne
  const e = shp[T], cr = [[e.x - 62, top + 3], [e.x - 56, top - 26], [e.x + 56, top - 26], [e.x + 62, top + 3]]; k.poly(cr, '#37323a'); k.rim(cr, { dir: L, w: 3.4, color: '#e6dccf', alpha: .85 });
  for (const [dx, h, w] of [[-50, 46, 14], [50, 46, 14], [-27, 62, 14], [27, 62, 14], [0, 84, 22]]) { const p = [[e.x + dx - w / 2, top - 24], [e.x + dx - w * .4, top - 34], [e.x + dx, top - 24 - h], [e.x + dx + w * .4, top - 34], [e.x + dx + w / 2, top - 24]]; k.poly(p, '#37323a'); k.rim(p, { dir: L, w: 2.6, color: '#e6dccf', alpha: .9 }); }
  k.glow(e.x, top + 30, 110, '#eebc6c', .55); k.poly(circle(e.x, top + 30, 29, 30), '#1f1c22'); k.rim(circle(e.x, top + 30, 29, 30), { dir: L, w: 3.4, color: '#e6dccf' }); k.poly(circle(e.x, top + 30, 23, 28), '#eebc6c', { wob: 0 }); k.poly(Zed(e.x, top + 30, 10), '#2b2730', { wob: 0 });
  for (const [dx, dy, r] of [[-104, 640, 1], [92, 520, -1]]) { const x = cx + dx, y = dy; k.stroke([[x + 22 * r, y + 8], [x + 7 * r, y + 4], [x, y]], '#37323a', 4); const d = [[x - 11 * r, y - 12], [x + 6 * r, y - 7], [x + 10 * r, y + 7], [x + 1 * r, y + 14]]; k.poly(d, '#8d8286'); }
}

// ================================================================== LA SALA
export const HALL = { w: 3040, cx: 1320, sill: 806 };
async function hall() {
  const { w: W, cx, sill } = HALL, k = new Ink(W, H, { scale: 1.25, seed: 17 }), full = rect(0, 0, W, H);
  k.grad(full, 0, 0, 0, H, [[0, '#17151a'], [.45, '#29252d'], [.78, '#37323b'], [1, '#1b181e']]); k.brush(full, '#131116', { n: 300, len: [120, 520], w: [8, 40], alpha: .2 }); k.brush(full, '#5b545d', { n: 150, len: [90, 360], w: [4, 18], alpha: .1 }); k.stones(rect(0, 60, W, sill - 60), '#100f12', { rowH: 60, alpha: .7, keep: .34 }); k.stones(rect(0, 60, W, sill - 60), '#6b6169', { rowH: 60, alpha: .2, keep: .16 });
  // lancette laterali, più buie
  for (const x of [330, 2470]) { const F = arch(x, 720, 250, 560, 1.15), O = arch(x, 716, 196, 510, 1.15); k.poly(F, '#211d24'); k.rim(F, { dir: L, w: 5, color: '#8d8386', alpha: .5 }); k.poly(O, '#131116', { wob: 0 }); k.grad(O, 0, 200, 0, 716, [[0, hex('#4a434d', .1)], [1, hex('#5b545d', .5)]]); if (x < 3000) { k.clip(O, () => { for (let i = -8; i < 24; i++) { k.line([[x - 98, 200 + i * 36], [x + 98, 200 + i * 36 + 250]], '#29252d', 2.4, .9); k.line([[x + 98, 200 + i * 36], [x - 98, 200 + i * 36 + 250]], '#29252d', 2.4, .9); } }); } else if (x < 2300) shelf(k, x, 716, 180); }
  // grande arco aperto sulla pianura
  const O = arch(cx, sill, 880, 772, 1.02, 26), F1 = arch(cx, sill + 4, 950, 818, 1.02, 26), F2 = arch(cx, sill + 4, 1040, 876, 1.02, 26);
  k.poly(F2, '#2b2730'); k.rim(F2, { dir: L, w: 9, color: '#a99e98', alpha: .65 }); k.stones(F2, '#17151a', { rowH: 64, alpha: .8, keep: .5 }); k.poly(F1, '#1f1c22'); k.rim(flipX(F1, cx), { dir: [.7, -.4], w: 7, color: '#b3a9a4', alpha: .55 }); k.hole(O);
  // merletto di cuspidi lungo l'intradosso: il cielo (e la testa di chi sta sul piedistallo) resta libero
  const T = new Ink(W, H, { scale: 1.25, seed: 3 }), I = arch(cx, sill, 880 - 58, 772 - 42, 1.02, 26), pts = []; let acc = 0; for (let i = 1; i < I.length; i++) { const [x0, y0] = I[i - 1], [x1, y1] = I[i], d = Math.hypot(x1 - x0, y1 - y0); for (; acc < d; acc += 61) pts.push([lerp(x0, x1, acc / d), lerp(y0, y1, acc / d)]); acc -= d; }
  T.poly(O, '#1f1c22', { wob: 0 }); T.hole(I); for (const [x, y] of pts) T.hole(circle(x, y, 27, 20)); k.g.save(); k.g.setTransform(1, 0, 0, 1, 0, 0); k.g.drawImage(T.c, 0, 0); k.g.restore();
  for (const [x, y] of pts) { const a = Math.atan2(y - 460, x - cx), q = []; for (let i = 0; i <= 10; i++) { const u = a - .95 + i * .19; q.push([x + Math.cos(u) * 27, y + Math.sin(u) * 27]); } k.stroke(q, '#cfc4ba', 2.6, .75, .6); }
  k.line(O, '#e6dccf', 5, .75); k.line(O.map(([x, y]) => [cx + (x - cx) * 1.012, y - 5]), '#100f12', 4, .8);
  // pavimento
  k.grad(rect(0, sill, W, H - sill), 0, sill, 0, H, [[0, '#4a434d'], [.24, '#37323b'], [1, '#131116']]); k.poly(rect(0, sill - 2, W, 6), '#cfc4ba', { wob: 0, alpha: .55 });
  for (let i = -30; i <= 30; i++) k.stroke([[cx + i * 74, sill + 4], [cx + i * 122, sill + 110], [cx + i * 190, H]], '#17151a', 3.4, .8, .1); for (const y of [832, 872, 930, 1010]) k.stroke([[0, y], [W / 2, y + 1], [W, y]], '#17151a', 3, .7, 0); k.grad([[cx - 430, sill + 4], [cx + 430, sill + 4], [cx + 760, H], [cx - 760, H]], 0, sill, 0, H, [[0, hex('#d8ccbd', .34)], [1, hex('#d8ccbd', 0)]]); k.brush(rect(0, sill, W, H - sill), '#100f12', { n: 60, len: [200, 700], w: [4, 14], ang: 0, jit: .01, alpha: .3 });
  // pilastri a fascio
  for (const [x, w] of [[cx - 600, 104], [cx - 1180, 92], [cx + 1310, 92]]) { for (const [d, q, c] of [[-.42, .36, '#37323b'], [.42, .36, '#211d24'], [0, .6, '#3f3943']]) { const p = rect(x + w * d - w * q / 2, -10, w * q, sill + 34); k.poly(p, c); k.grad(p, x + w * d - w * q / 2, 0, x + w * d + w * q / 2, 0, [[0, hex('#8d8286', .5)], [.4, hex('#37323b', 0)], [1, hex('#100f12', .65)]]); k.stroke([[x + w * d - w * q / 2 + 3, 0], [x + w * d - w * q / 2 + 2, 400], [x + w * d - w * q / 2 + 3, sill]], '#cfc4ba', 3.4, .6, .1); } for (const [y, m] of [[226, 1.1], [262, .92], [sill - 28, .98], [sill + 18, 1.16]]) block(k, [[x - w * .62 * m, y], [x - w * .7 * m, y - 12], [x - w * .7 * m, y - 26], [x + w * .7 * m, y - 26], [x + w * .7 * m, y - 12], [x + w * .62 * m, y]], '#3f3943', { rim: 5, a: .7, tex: 4 }); }
  k.grad(rect(0, 0, W, 330), 0, 0, 0, 330, [[0, hex('#100f12', .92)], [1, hex('#100f12', 0)]]);
  for (let i = 0; i < 15; i++) { const x = k.rnd(-60, W), l = k.rnd(240, 760), s = k.rnd(40, 130), p = []; for (let t = 0; t <= 1.001; t += .08) p.push([x + t * l, 6 + Math.sin(t * Math.PI) * s]); k.stroke(p, '#0d0c0f', k.rnd(4, 9), .95, .1); }
  return k.save(OUT + 'hall.webp', { q: 86 });
}
function shelf(k, x, y, w) { for (let r = 0; r < 4; r++) { const yy = y - 12 - r * 108; k.poly(rect(x - w / 2, yy, w, 9), '#4a434d'); k.poly(rect(x - w / 2, yy, w, 2.6), '#a99e98', { wob: 0, alpha: .6 }); let q = x - w / 2 + 6; while (q < x + w / 2 - 18) { const b = k.rnd(11, 20), h = k.rnd(54, 82); if (k.r() < .84) { k.poly(rect(q, yy - h, b - 2, h), ['#3f3233', '#37323b', '#4a3a33', '#453f49'][Math.floor(k.r() * 4)]); k.poly(rect(q, yy - h, 2.2, h), '#a99e98', { wob: 0, alpha: .3 }); } q += b; } } }

async function plinth() {
  const W = 760, HH = 300, k = new Ink(W, HH, { scale: 1.5, seed: 27 }), x = W / 2, y = 60; k.glow(x, y + 46, 340, C.ink, .7, .22);
  for (const [w, t, b, c] of [[430, y, y + 40, '#4f4852'], [500, y + 40, y + 74, '#443e48'], [590, y + 74, y + 118, '#37323b']]) { const p = [[x - w / 2, t], [x + w / 2, t], [x + w / 2 + 6, b], [x - w / 2 - 6, b]]; block(k, p, c, { rim: 0, tex: 22 }); k.poly(rect(x - w / 2, t, w, 5), '#e6dccf', { wob: 0, alpha: .95 }); k.poly(rect(x - w / 2 + 4, t + 5, w - 8, 7), C.ink, { wob: 0, alpha: .35 }); }
  const pl = [[x - 92, y + 13], [x + 92, y + 13], [x + 88, y + 36], [x - 88, y + 36]]; void pl; const cd = (cx, by, h, w) => { const p = [[cx - w / 2, by], [cx - w / 2, by - h], [cx + w / 2, by - h + 2], [cx + w / 2, by]]; k.poly(p, '#cbbfae'); k.poly([[cx + w * .1, by], [cx + w * .1, by - h + 2], [cx + w / 2, by - h + 2], [cx + w / 2, by]], '#8d8177', { wob: 0, alpha: .75 }); k.poly([[cx - w / 2 - 2, by - h + 10], [cx - w / 2, by - h], [cx - w / 2 + 4, by - h + 1], [cx - w / 2 + 1, by - h + 26]], '#efe6da', { wob: 0 }); };
  CANDLES.length = 0; for (const [dx, dy, h, w] of [[-262, 74, 60, 15], [-236, 74, 36, 14], [-286, 118, 46, 16], [-314, 118, 26, 15], [252, 74, 46, 15], [276, 118, 66, 16], [302, 118, 34, 15]]) { cd(x + dx, y + dy, h, w); CANDLES.push([dx, dy - h]); } return k.save(OUT + 'plinth.webp', { q: 90 });
}
export const CANDLES = [];

/** nicchia dei ritratti: base neutra + versione accesa */
async function niche() {
  const w = 108, h = 154, one = async (n, on) => { const k = new Ink(w + 28, h + 34, { scale: 2, seed: 9 }), x = w / 2 + 14, y = h + 18, O = arch(x, y, w + 10, h + 12, 1.12, 12), D = arch(x, y - 4, w - 8, h - 6, 1.12, 12); k.poly(O, on ? '#6a4f33' : '#3a343d'); k.rim(O, { dir: L, w: 5, color: on ? '#f3d29a' : '#a99e98', alpha: on ? 1 : .7 }); k.poly(D, on ? '#51404a' : '#1f1c22', { wob: 0 }); k.grad(D, 0, y - h, 0, y, on ? [[0, '#4a3b40'], [.6, '#8f6f52'], [1, '#c99a5c']] : [[0, '#17151a'], [1, '#37323b']]); k.line(D, on ? '#f3d29a' : '#5b545d', on ? 3 : 2, .9); const s = [[x - w / 2 - 12, y - 4], [x + w / 2 + 12, y - 4], [x + w / 2 + 7, y + 11], [x - w / 2 - 7, y + 11]]; k.poly(s, on ? '#7d5f3d' : '#443e48'); k.rim(s, { dir: [0, -1], w: 3, color: on ? '#ffe7bd' : '#cfc4ba', alpha: .9 }); await k.save(OUT + n + '.webp', { q: 90 }); };
  await one('niche', false); await one('niche-on', true); const m = new Ink(w + 28, h + 34, { scale: 2 }); m.poly(arch(w / 2 + 14, h + 14, w - 8, h - 6, 1.12, 12), '#ffffff', { wob: 0 }); return m.save(OUT + 'niche-mask.webp', { q: 90 });
}

/** mezza porta d'ascensore a tutto schermo (l'altra metà è lo specchio) */
async function door() {
  const W = 1280, k = new Ink(W, H, { scale: 1, seed: 37 }), full = rect(0, 0, W, H); k.grad(full, 0, 0, W, 0, [[0, '#231d1e'], [.6, '#3b302e'], [.93, '#574639'], [1, '#33292a']]); k.brush(full, '#17120f', { n: 120, len: [200, 700], w: [4, 18], jit: .01, alpha: .35 }); k.brush(full, '#8a7362', { n: 60, len: [160, 520], w: [2, 9], jit: .01, alpha: .16 });
  for (const [x, w] of [[W - 330, 560], [W - 960, 560]]) { const a = arch(x, 836, w * .8, 700, 1.1, 22), b = arch(x, 828, w * .8 - 40, 672, 1.1, 22); k.poly(a, '#1d1617'); k.rim(a, { dir: [.7, .5], w: 6, color: '#a5806a', alpha: .55 }); k.poly(b, '#2b2223'); k.rim(b, { dir: L, w: 5, color: '#c9a98e', alpha: .55 }); k.clip(b, () => { for (let i = -6; i <= 6; i++) k.stroke([[x + i * 34, 840], [x + i * 34, 480], [x + i * 34, 120]], '#c99a55', 5, .42, 0); for (const y of [320, 470, 620, 770]) k.stroke([[x - w / 2, y], [x, y], [x + w / 2, y]], '#c99a55', 5, .42, 0); k.grad(b, 0, 150, 0, 828, [[0, hex('#d9a85c', .3)], [1, hex('#d9a85c', .04)]]); }); const lo = rect(x - w * .4, 880, w * .8, 130); k.poly(lo, '#2b2223'); k.rim(lo, { dir: [.6, .8], w: 5, color: '#a5806a', alpha: .6 }); k.poly([[x, 900], [x + 70, 945], [x, 990], [x - 70, 945]], '#8a6636', { alpha: .8 }); k.poly([[x, 916], [x + 44, 945], [x, 974], [x - 44, 945]], '#2b2223'); k.poly(circle(x, 945, 9, 14), '#d9b57e'); }
  for (const y of [70, 856, 1034]) { k.poly(rect(0, y, W, 13), '#6a5038'); k.poly(rect(0, y, W, 3.4), '#e8c99a', { wob: 0, alpha: .8 }); } k.poly(rect(W - 15, 0, 15, H), '#17120f', { wob: 0 }); k.poly(rect(W - 22, 0, 6, H), '#d8bf9d', { wob: 0, alpha: .7 }); k.grad(full, 0, 0, 0, H, [[0, hex('#0f0c0d', .75)], [.3, hex('#0f0c0d', .1)], [.8, hex('#0f0c0d', .1)], [1, hex('#0f0c0d', .7)]]);
  await k.save(OUT + 'door.webp', { q: 84 }); const R = 150, d = new Ink(420, 250, { scale: 1.5, seed: 2 }), x = 210, y = 196, half = (r, n = 34) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(Math.PI + i / n * Math.PI) * r, y + Math.sin(Math.PI + i / n * Math.PI) * r]);
  const o = [[x - R - 26, y + 34], ...half(R + 26), [x + R + 26, y + 34]]; d.poly(o, '#3b302e'); d.rim(o, { dir: L, w: 8, color: '#e8c99a' }); d.poly([[x - R, y + 14], ...half(R), [x + R, y + 14]], '#d8ccbd', { wob: 0 }); d.grad([[x - R, y + 14], ...half(R), [x + R, y + 14]], 0, y - R, 0, y, [[0, hex('#8d7f70', .55)], [.5, hex('#d8ccbd', 0)]]); for (let i = 0; i <= 16; i++) { const a = Math.PI + (i + .5) / 17 * Math.PI, q = i % 2 ? 10 : 20; d.line([[x + Math.cos(a) * (R - 8), y + Math.sin(a) * (R - 8)], [x + Math.cos(a) * (R - 8 - q), y + Math.sin(a) * (R - 8 - q)]], '#2a262d', i % 2 ? 2 : 3.4); } return d.save(OUT + 'dial.webp', { q: 90 });
}

/** monitor di sorveglianza che mostra i movimenti */
export const TV = { w: 560, h: 316, sx: 28, sy: 24, sw: 504, sh: 252 };
async function tv() {
  const k = new Ink(TV.w, TV.h, { scale: 1.5, seed: 19 }), o = [[10, 6], [TV.w - 8, 8], [TV.w - 4, TV.h - 12], [TV.w - 20, TV.h - 4], [16, TV.h - 6], [5, TV.h - 14]]; block(k, o, '#443e48', { rim: 6, lit: '#dfd2c7', tex: 26 }); const i = [[TV.sx - 9, TV.sy - 8], [TV.sx + TV.sw + 9, TV.sy - 8], [TV.sx + TV.sw + 9, TV.sy + TV.sh + 8], [TV.sx - 9, TV.sy + TV.sh + 8]]; k.poly(i, '#17151a'); k.rim(i, { dir: [.6, .8], w: 4, color: '#8d8386', alpha: .7 }); k.hole(rect(TV.sx, TV.sy, TV.sw, TV.sh)); for (let j = 0; j < 3; j++) k.poly(circle(TV.w - 44 - j * 18, TV.h - 19, 5, 10), j ? '#2a262d' : '#a4483c', { wob: 0 }); for (let j = 0; j < 9; j++) k.poly(rect(30 + j * 9, TV.h - 25, 4, 12), '#2a262d', { wob: 0 }); return k.save(OUT + 'tv.webp', { q: 92 });
}

const JOBS = { sky, hall, plinth, niche, door, tv };
for (const [n, f] of Object.entries(JOBS)) if (!only.length || only.includes(n)) { const t = Date.now(); console.log(n, JSON.stringify(await f()), Date.now() - t + 'ms'); }
console.log('candele', JSON.stringify(CANDLES), 'torre', JSON.stringify(TOWER));
