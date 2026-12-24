/**
 * Disegna gli strati dell'ATRIO DELLA TORRE.   npm run art:hub  [-- far wall mid front props]
 *
 * Ogni strato finisce in public/assets/hub/ come immagine. Per usare un proprio disegno al posto di quello
 * generato si mette in art/override/hub/ (wall.png, mid.png, desk.png…) e si rilancia: vedi docs/IMMAGINI.md.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GlobalFonts } from '@napi-rs/canvas';
import * as P from './hub_props.mjs';
import { Ink, C, arch, circle, clamp, flipX, hex, lerp, mix, move, rect, rng, scaleP, TAU } from './ink.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = ROOT + 'public/assets/hub/';
const LAY = JSON.parse(readFileSync(ROOT + 'src/scenes/hub.layout.json', 'utf8')), G = LAY.ground, H = 1080;
for (const [f, n] of [['barlow-condensed/files/barlow-condensed-latin-500-italic', 'Barlow Condensed'], ['barlow-condensed/files/barlow-condensed-latin-600-normal', 'Barlow Condensed'], ['grenze-gotisch/files/grenze-gotisch-latin-600-normal', 'Grenze Gotisch']]) GlobalFonts.registerFromPath(`${ROOT}node_modules/@fontsource/${f}.woff2`, n);
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), want = n => !only.length || only.includes(n);

// ================================================================== FUORI: la pianura sotto la pioggia
async function far() {
  const { width: W, scale } = LAY.layers.far, k = new Ink(W, H, { scale, seed: 11 });
  k.grad(rect(0, 0, W, H), 0, 0, 0, H, [[0, '#6f6872'], [.35, '#958b8f'], [.62, '#c2b7af'], [.74, '#d8cdc1'], [1, '#a89d9a']]);
  k.brush(rect(0, 0, W, 560), '#5b545f', { n: 90, len: [300, 900], w: [20, 90], ang: .05, jit: .06, alpha: .13 });
  k.brush(rect(0, 120, W, 520), '#e2d8cc', { n: 70, len: [300, 900], w: [10, 50], ang: -.03, jit: .05, alpha: .12 });
  k.glow(1580, 470, 420, '#f0e6d8', .55); k.poly(circle(1580, 452, 62, 36), '#efe6d9', { wob: 0, alpha: .75 });
  // strisce di nebbia e file di pioppi, dal lontano al vicino
  const poplar = (x, y, h, col, a = 1) => { const w = h * k.rnd(.13, .19), p = [[x - w * .12, y], [x - w * .5, y - h * .18], [x - w * .62, y - h * .42], [x - w * .34, y - h * .74], [x + w * .04, y - h], [x + w * .38, y - h * .7], [x + w * .58, y - h * .38], [x + w * .42, y - h * .15], [x + w * .1, y]]; k.poly(p, col, { wob: h * .012, alpha: a }); k.rim(p, { dir: [.8, -.3], w: w * .14, color: '#d9cec3', alpha: a * .35 }); };
  for (const [y, h, col, n, a] of [[668, 74, '#b1a6a2', 74, .8], [690, 128, '#968c8c', 46, .85], [716, 215, '#7a7176', 28, .92]]) {
    let x = -40; for (let i = 0; i < n; i++) { x += W / n * k.rnd(.45, 1.5); if (k.r() < .82) poplar(x, y, h * k.rnd(.72, 1.15), col, a); }
    k.grad(rect(0, y - h * .5, W, h * .8), 0, y - h * .5, 0, y + h * .3, [[0, hex('#cbc0b7', 0)], [.6, hex('#cbc0b7', .55)], [1, hex('#cbc0b7', .8)]]);
  }
  // cascina, campanile e tralicci: la Bassa
  const house = (x, y, s, col) => { k.poly([[x, y], [x, y - 40 * s], [x + 10 * s, y - 62 * s], [x + 86 * s, y - 62 * s], [x + 100 * s, y - 38 * s], [x + 100 * s, y]], col); k.poly([[x + 120 * s, y], [x + 120 * s, y - 150 * s], [x + 130 * s, y - 178 * s], [x + 140 * s, y - 150 * s], [x + 140 * s, y]], col); for (let i = 0; i < 5; i++) k.poly(arch(x + 16 * s + i * 17 * s, y, 10 * s, 26 * s), '#5d565d', { wob: 0, alpha: .6 }); };
  house(620, 712, 1, '#857b7e'); house(2320, 706, .8, '#8d8385');
  for (let i = 0; i < 7; i++) { const x = 180 + i * 470, y = 716, h = 170 - (i % 2) * 14; k.line([[x - 18, y], [x - 5, y - h], [x + 5, y - h], [x + 18, y]], '#7d7479', 3, .75); for (const q of [.72, .84]) k.line([[x - 30, y - h * q], [x + 30, y - h * q]], '#7d7479', 2.4, .75); for (let j = 1; j < 6; j++) k.line([[x - 18 + j * 2.4, y - h * j / 6], [x + 18 - j * 2.4, y - h * (j - .7) / 6]], '#7d7479', 1.3, .6); if (i < 6) for (const q of [.72, .84]) { const w = []; for (let t = 0; t <= 1.001; t += .1) w.push([x + 30 + t * 410, y - h * q + Math.sin(t * Math.PI) * 26]); k.line(w, '#6f676d', 1.4, .55); } }
  // campi allagati
  k.grad(rect(0, 712, W, 370), 0, 712, 0, H, [[0, '#b9aea7'], [.3, '#9a9092'], [1, '#6a626a']]);
  for (let i = 0; i < 46; i++) { const y = 722 + Math.pow(k.r(), 1.7) * 300, l = k.rnd(80, 460) * (y - 640) / 160, x = k.rnd(0, W); k.stroke([[x, y], [x + l * .5, y + 1], [x + l, y]], k.r() < .5 ? '#d8cec3' : '#7b7279', k.rnd(2, 7), .4); }
  k.brush(rect(0, 200, W, 700), '#efe6da', { n: 170, len: [90, 300], w: [1, 2.4], ang: 1.72, jit: .03, alpha: .2 }); // pioggia
  k.blur(1.3); return k.save(OUT + 'far.webp', { q: 82 });
}

// ================================================================== PARETE DI FONDO
/** bifora con rosetta: buca la parete e ci appoggia piombature e luce */
function window2(k, cx, y, w, h, { lit = 1, glass = true } = {}) {
  const O = arch(cx, y, w, h, 1.12), F = arch(cx, y + 6, w + 46, h + 34, 1.12), F2 = arch(cx, y + 6, w + 84, h + 62, 1.12);
  k.poly(F2, '#3f3943', { wob: 0 }); k.rim(F2, { dir: [-.6, -.8], w: 5, color: '#8a8084', alpha: .6 }); k.poly(F, '#2e2a32', { wob: 0 }); k.rim(flipX(F, cx), { dir: [.7, -.5], w: 4, color: '#a89d9a', alpha: .5 });
  k.hole(O);
  const m = 15, lw = (w - m) / 2, ly = y, lh = h * .72, r = w * .165, ry = y - h * .775;
  const g = k.g; // pannello traforato: tutto pieno meno le luci
  const T = new Ink(k.w, k.h, { scale: k.k, seed: 5 }); T.poly(O, '#26222a', { wob: 0 }); T.brush(O, '#4b444e', { n: 30, len: [80, 240], w: [3, 9], alpha: .35 });
  const holes = [arch(cx - (lw + m) / 2, ly, lw - m * .8, lh, 1.2), arch(cx + (lw + m) / 2, ly, lw - m * .8, lh, 1.2)];
  const petals = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + TAU / 12; petals.push(circle(cx + Math.cos(a) * r * .62, ry + Math.sin(a) * r * .62, r * .36, 18)); } petals.push(circle(cx, ry, r * .24, 14));
  for (const p of [...holes, ...petals]) T.hole(p);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(T.c, 0, 0); g.restore();
  for (const p of holes) {
    if (glass) k.clip(p, () => { const xs = p.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...p.map(q => q[1])), s = 34; k.grad(p, 0, y0, 0, y, [[0, hex('#8b8490', .5)], [.5, hex('#d9cfc4', .12)], [1, hex('#f0e7da', .3)]]); for (let d = -20; d < (y - y0 + x1 - x0) / s; d++) { k.line([[x0, y0 + d * s], [x1, y0 + d * s + (x1 - x0) * 1.5]], '#2a262d', 2, .5); k.line([[x1, y0 + d * s], [x0, y0 + d * s + (x1 - x0) * 1.5]], '#2a262d', 2, .5); } for (let i = 0; i < 9; i++) { const px = k.rnd(x0, x1), py = k.rnd(y0 + 80, y); k.poly([[px, py - 25], [px + 11, py], [px, py + 25], [px - 11, py]], k.r() < .3 ? '#c49a63' : k.r() < .5 ? '#7d5a5a' : '#eee5d9', { wob: 0, alpha: .32 }); } });
    k.rim([...p].reverse(), { dir: [0, 0], w: 0 }); outline(k, p, '#efe5d8', 3.2, .8 * lit);
  }
  for (const p of petals) outline(k, p, '#efe5d8', 2, .6 * lit);
  // davanzale
  const s = [[cx - w / 2 - 54, y + 2], [cx + w / 2 + 54, y + 2], [cx + w / 2 + 40, y + 32], [cx - w / 2 - 40, y + 32]]; k.poly(s, '#4c454f'); k.poly(rect(cx - w / 2 - 54, y, w + 108, 8), '#c9beb4', { wob: 0, alpha: .75 }); k.poly([[cx - w / 2 - 40, y + 32], [cx + w / 2 + 40, y + 32], [cx + w / 2 + 26, y + 48], [cx - w / 2 - 26, y + 48]], '#2a262d');
}
function outline(k, p, color, w, alpha) { k.line([...p, p[0]], color, w, alpha); }

function column(k, x, y0, y1, w, { base = '#3a353e', lit = '#7f7678' } = {}) {
  const shaft = (cx, sw, b, l) => { const p = rect(cx - sw / 2, y0, sw, y1 - y0); k.poly(p, b, { wob: .6 }); k.grad(p, cx - sw / 2, 0, cx + sw / 2, 0, [[0, hex(l, .55)], [.28, hex(l, .12)], [.55, hex('#17151a', 0)], [1, hex('#17151a', .55)]]); k.stroke([[cx - sw / 2 + 2.4, y0], [cx - sw / 2 + 2.2, (y0 + y1) / 2], [cx - sw / 2 + 2.4, y1]], '#b7aca6', 3, .5, .3); };
  shaft(x - w * .42, w * .34, base, lit); shaft(x + w * .42, w * .34, mix(base, '#17151a', .25), mix(lit, base, .4)); shaft(x, w * .56, mix(base, '#5b545d', .18), lit);
  const cap = (y, s, up) => { const f = up ? 1 : -1, p = [[x - w * .62 * s, y], [x - w * .74 * s, y - 14 * f], [x - w * .74 * s, y - 26 * f], [x + w * .74 * s, y - 26 * f], [x + w * .74 * s, y - 14 * f], [x + w * .62 * s, y]]; k.poly(p, mix(base, '#5b545d', .3)); k.rim(p, { dir: [-.6, -.8], w: 5, color: '#b7aca6', alpha: .7 }); };
  cap(y0 + 18, 1, true); cap(y0 + 52, .82, true); cap(y1 - 34, 1, false); cap(y1 - 4, 1.16, false);
}

async function wall() {
  const { width: W, scale } = LAY.layers.wall, k = new Ink(W, H, { scale, seed: 21 }), base = 806;
  const full = rect(0, 0, W, H);
  k.grad(full, 0, 0, 0, base, [[0, '#1f1c23'], [.22, '#332e37'], [.55, '#4c4650'], [.85, '#615963'], [1, '#6d646c']]);
  k.brush(full, '#2a262e', { n: 520, len: [120, 520], w: [6, 34], alpha: .16 }); k.brush(full, '#857b80', { n: 260, len: [80, 360], w: [3, 16], alpha: .1 });
  k.stones(rect(0, 240, W, base - 240), '#2b2730', { alpha: .5, keep: .34 }); k.stones(rect(0, 240, W, base - 240), '#8d8386', { alpha: .22, keep: .16 });
  const cols = [40, 640, 1240, 1690, 2410, 2960, 3560, 4160], bays = [];
  for (let i = 0; i < cols.length - 1; i++) bays.push([(cols[i] + cols[i + 1]) / 2, cols[i + 1] - cols[i]]);

  // luce che entra e sfuma sulla pietra
  for (const i of [0, 1, 5, 6]) k.glow(bays[i][0], 480, 430, '#cfc3b8', .3, 1.1);
  k.glow(bays[3][0], 330, 520, '#cfc3b8', .3);
  window2(k, bays[0][0], 700, 300, 500); window2(k, bays[1][0], 700, 300, 500); window2(k, bays[5][0], 700, 300, 500); window2(k, bays[6][0], 700, 300, 500);
  rose(k, bays[3][0], 352, 206); for (const dx of [-210, 0, 210]) lancet(k, bays[3][0] + dx, 742, 96, dx ? 150 : 176);
  gallery(k, bays[2][0], 470); archive(k, bays[4][0], base, bays[4][1] - 120);
  for (const i of [0, 1, 5, 6]) radiator(k, bays[i][0], base - 4, 210);
  bench(k, bays[2][0], base); 

  // volte: archi che nascono dalle colonne, più scuri verso l'alto
  for (let i = 0; i < cols.length - 1; i++) {
    const a = cols[i], b = cols[i + 1], cx = (a + b) / 2, w = b - a, inner = arch(cx, 330, w - 44, 300 + (w > 700 ? 36 : 0), .82, 22), mask = [[a - 1, 334], [a - 1, -10], [b + 1, -10], [b + 1, 334], [b - 22, 330], ...[...inner].reverse().slice(1, -1), [a + 22, 330]];
    k.poly(mask, '#1b181e', { wob: 0 }); k.grad(mask, 0, 0, 0, 330, [[0, hex('#100f12', .8)], [1, hex('#3b353e', .7)]]); k.brush(mask, '#4b444d', { n: 40, len: [80, 260], w: [4, 14], ang: 1.2, jit: .5, alpha: .16 });
    const rib = [...inner]; k.stroke(rib.slice(1, -1), '#4a434d', 17, 1, .05); k.stroke(rib.slice(1, -1).map(([x, y]) => [x, y + 7]), '#b3a8a3', 3.4, .5, .4); k.stroke(rib.slice(1, -1).map(([x, y]) => [x + (cx - x) * .045, y + 13]), '#17151a', 5, .7, .3);
  }
  for (const x of cols) column(k, x, 300, base + 4, 78);
  for (const x of [cols[1], cols[4], cols[6]]) banner(k, x, 392, 92, 236);
  // cavi di rete come edera
  cables(k, W);
  // nebbia bassa e pavimento lontano
  k.grad(rect(0, 560, W, 260), 0, 560, 0, 820, [[0, hex('#8d8387', 0)], [1, hex('#8d8387', .42)]]);
  k.grad(rect(0, base, W, H - base), 0, base, 0, H, [[0, '#7d7479'], [.12, '#5d565e'], [1, '#2a262d']]);
  k.stroke([[0, base], [W / 2, base + 1], [W, base]], '#cfc4ba', 4, .5, 0);
  return k.save(OUT + 'wall.webp', { q: 86 });
}
function lancet(k, cx, y, w, h) { const F = arch(cx, y + 4, w + 34, h + 26, 1.2), O = arch(cx, y, w, h, 1.2); k.poly(F, '#2c2830', { wob: 0 }); k.rim(F, { dir: [-.6, -.8], w: 4, color: '#8a8084', alpha: .6 }); k.hole(O); k.clip(O, () => { for (let i = -4; i < 14; i++) { k.line([[cx - w / 2, y - h + i * 26], [cx + w / 2, y - h + i * 26 + w * 1.4]], '#2a262d', 2, .55); k.line([[cx + w / 2, y - h + i * 26], [cx - w / 2, y - h + i * 26 + w * 1.4]], '#2a262d', 2, .55); } }); outline(k, O, '#efe5d8', 3, .75); k.poly(rect(cx - w / 2 - 22, y, w + 44, 10), '#a79c97', { wob: 0, alpha: .8 }); }
/** rosone-orologio, fermo alle 17:59. Le lancette le muove il gioco (hub/clock-*.webp) */
function rose(k, cx, cy, R) {
  k.poly(circle(cx, cy, R + 44, 60), '#28242b', { wob: 0 }); k.rim(circle(cx, cy, R + 44, 60), { dir: [-.6, -.8], w: 7, color: '#9a8f90', alpha: .75 }); k.poly(circle(cx, cy, R + 26, 60), '#3c3640', { wob: 0 }); k.poly(circle(cx, cy, R + 8, 60), '#1f1c22', { wob: 0 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.poly(circle(cx + Math.cos(a) * (R + 34), cy + Math.sin(a) * (R + 34), 6, 8), '#a99e98', { wob: 0, alpha: .6 }); }
  const T = new Ink(k.w, k.h, { scale: k.k }); T.poly(circle(cx, cy, R, 60), '#231f26', { wob: 0 }); const holes = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + TAU / 24, p = []; const q = (r, d) => [cx + Math.cos(a + d) * r, cy + Math.sin(a + d) * r]; p.push(q(R * .36, -.12), q(R * .62, -.19), q(R * .8, -.2), q(R * .93, -.1), q(R * .95, 0), q(R * .93, .1), q(R * .8, .2), q(R * .62, .19), q(R * .36, .12)); holes.push(p); }
  for (const p of holes) T.hole(p); k.hole(circle(cx, cy, R * .97, 60)); k.g.save(); k.g.setTransform(1, 0, 0, 1, 0, 0); k.g.drawImage(T.c, 0, 0); k.g.restore();
  holes.forEach((p, i) => { k.poly(p, ['#d9a85c', '#e8ddd0', '#a4645c', '#e8ddd0'][i % 4], { wob: 0, alpha: i % 2 ? .18 : .38 }); outline(k, p, '#efe5d8', 2.6, .75); });
  k.poly(circle(cx, cy, R * .33, 40), '#1b181e', { wob: 0 }); k.rim(circle(cx, cy, R * .33, 40), { dir: [.6, -.8], w: 4, color: '#d9a85c', alpha: .8 }); outline(k, circle(cx, cy, R * .27, 40), '#8a6636', 2, .8);
  // la Z nel cuore del rosone
  const z = R * .13, Z = [[-z, -z], [z, -z], [z, -z * .5], [-z * .2, z * .5], [z, z * .5], [z, z], [-z, z], [-z, z * .5], [z * .2, -z * .5], [-z, -z * .5]].map(([x, y]) => [cx + x, cy + y]); k.poly(Z, '#cda883', { wob: 0 });
}
/** impiegati del mese: stessa cornice, stesso mese */
function gallery(k, cx, y) {
  const fr = (x, y, w, h, f) => { const o = rect(x - w / 2, y - h / 2, w, h); k.poly(move(o, 7, 10), '#17151a', { alpha: .5 }); k.poly(o, '#6a4f33'); k.rim(o, { dir: [-.6, -.8], w: 6, color: '#d9b57e' }); const i = rect(x - w / 2 + 11, y - h / 2 + 11, w - 22, h - 22); k.poly(i, '#2b2630', { wob: 0 }); k.clip(i, () => { k.glow(x, y - 8, w * .6, '#8b8085', .5); f(x, y, w - 22, h - 22); }); };
  const sil = (col, hair) => (x, y, w, h) => { const s = h / 130, q = (a, b) => [x + a * s, y + b * s]; k.poly([q(-50, 66), q(-44, 34), q(-16, 20), q(-12, 4), q(12, 4), q(16, 20), q(44, 34), q(50, 66)], col, { wob: .3 }); k.poly(circle(...q(0, -16), 24 * s, 20, 1.18), col, { wob: .3 }); hair?.(q, col); };
  fr(cx - 108, y - 86, 128, 158, sil('#141217')); fr(cx + 58, y - 110, 150, 190, sil('#1a171d', (q, c) => k.poly([q(-26, -22), q(-28, -44), q(-6, -54), q(20, -48), q(30, -26), q(26, -12), q(18, -34)], c)));
  fr(cx - 88, y + 98, 150, 118, (x, y, w, h) => { k.poly([[x - w, y + h * .2], [x - w * .2, y - h * .1], [x + w * .1, y + h * .1], [x + w, y - h * .12], [x + w, y + h], [x - w, y + h]], '#17151a'); k.poly(rect(x + 14, y - h * .42, 22, h), '#141217'); });
  fr(cx + 92, y + 92, 116, 146, sil('#141217', (q, c) => { k.poly([q(-30, 40), q(-34, -20), q(-22, -46), q(0, -52), q(24, -44), q(34, -18), q(32, 40), q(18, 10), q(-18, 10)], c); }));
}
/** archivio pratiche: arriva fino alla volta */
function archive(k, cx, y, w) {
  const x0 = cx - w / 2, y0 = 250, p = rect(x0, y0, w, y - y0); k.poly(p, '#29252d'); k.rim(p, { dir: [-.7, -.6], w: 6, color: '#8d8386', alpha: .7 }); const cols = 5, cw = (w - 20) / cols, rh = 88;
  for (let r = 0, yy = y0 + 14; yy < y - 60; r++, yy += rh) for (let c = 0; c < cols; c++) {
    const x = x0 + 10 + c * cw, cell = rect(x + 3, yy, cw - 6, rh - 8); k.poly(cell, '#19171c', { wob: 0 }); let q = x + 7; const end = x + cw - 8;
    if (k.r() < .12) continue; while (q < end - 8) { const bw = k.rnd(9, 17), bh = k.rnd(rh * .56, rh * .84), lean = k.r() < .14 ? k.rnd(-9, 9) : 0, col = ['#5b4a43', '#4c454f', '#6d4a41', '#3c3740', '#70655f', '#574049', '#7a6a52'][Math.floor(k.r() * 7)]; if (k.r() < .9) { const b = [[q + lean, yy + rh - 9 - bh], [q + bw - 2 + lean, yy + rh - 9 - bh], [q + bw - 2, yy + rh - 9], [q, yy + rh - 9]]; k.poly(b, col, { wob: .4 }); k.poly([b[0], [b[0][0] + 2.4, b[0][1]], [b[3][0] + 2.4, b[3][1]], b[3]], '#b9ada5', { wob: 0, alpha: .32 }); if (k.r() < .5) k.poly(rect(q + 2 + lean * .5, yy + rh - 9 - bh * .7, bw - 6, 10), '#c9beb0', { wob: 0, alpha: .6 }); } q += bw + .6; }
    if (k.r() < .2) { const px = k.rnd(x + 10, end - 30); k.poly([[px, yy + rh - 9], [px + 4, yy + rh + 16], [px + 24, yy + rh + 13], [px + 27, yy + rh - 9]], '#cfc4b8', { alpha: .75 }); }
    k.poly(rect(x + 1, yy + rh - 9, cw - 2, 6), '#5a525a', { wob: 0 }); k.poly(rect(x + 1, yy + rh - 9, cw - 2, 2), '#a89d99', { wob: 0, alpha: .5 });
  }
  // scala appoggiata
  const lx = cx + w * .22; for (const d of [0, 46]) k.stroke([[lx + d, y], [lx + d + 40, 520], [lx + d + 74, 296]], '#17151a', 11, 1, .05); for (let i = 0; i < 12; i++) { const t = i / 12, yy = lerp(y - 20, 320, t), xx = lerp(lx, lx + 72, t); k.stroke([[xx, yy], [xx + 24, yy], [xx + 48, yy - 2]], '#5a4a3c', 6, 1, .1); }
}
function radiator(k, cx, y, w) { const n = 9, s = w / n; k.poly(rect(cx - w / 2 - 6, y - 14, w + 12, 7), '#1f1c22'); for (let i = 0; i < n; i++) { const p = rect(cx - w / 2 + i * s + 2, y - 86, s - 5, 78); k.poly(p, '#3b363f'); k.rim(p, { dir: [-.6, -.8], w: 4, color: '#a79c98', alpha: .55 }); } }
function bench(k, cx, y) { k.poly(rect(cx - 130, y - 58, 260, 14), '#3a2f2d'); k.rim(rect(cx - 130, y - 58, 260, 14), { dir: [0, -1], w: 4, color: '#a08d7d', alpha: .8 }); for (const d of [-112, 104]) k.poly(rect(cx + d, y - 46, 12, 46), '#1b181e'); k.poly([[cx - 60, y - 58], [cx - 54, y - 92], [cx + 4, y - 96], [cx + 8, y - 58]], '#4c3f3a'); k.poly([[cx - 40, y - 92], [cx - 34, y - 106], [cx - 16, y - 107], [cx - 12, y - 94]], '#2b2630'); }
function banner(k, x, y, w, h) { const p = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h - 30], [x, y + h], [x - w / 2, y + h - 30]]; k.stroke([[x - w / 2 - 14, y - 2], [x, y - 3], [x + w / 2 + 14, y - 2]], '#8a6636', 8, 1, .1); k.poly(p, '#432830'); k.grad(p, x - w / 2, 0, x + w / 2, 0, [[0, hex('#7a4a48', .6)], [.4, hex('#432830', 0)], [1, hex('#1b1419', .6)]]); k.brush(p, '#2a181e', { n: 14, len: [100, 240], w: [5, 12], jit: .04, alpha: .5 }); k.rim(p, { dir: [-.8, .1], w: 3, color: '#c98d73', alpha: .7 }); const z = w * .2, cy = y + h * .4, Z = [[-z, -z], [z, -z], [z, -z * .5], [-z * .2, z * .5], [z, z * .5], [z, z], [-z, z], [-z, z * .5], [z * .2, -z * .5], [-z, -z * .5]].map(([a, b]) => [x + a, cy + b]); k.poly(Z, '#b88f62', { wob: 0, alpha: .9 }); k.stroke([[x - w * .36, y + 14], [x, y + 13], [x + w * .36, y + 14]], '#b88f62', 3, .7, .2); }
function cables(k, W) { for (let i = 0; i < 26; i++) { const x = k.rnd(0, W), l = k.rnd(180, 620), s = k.rnd(30, 110), p = []; for (let t = 0; t <= 1.001; t += .08) p.push([x + t * l, k.rnd(0, 6) + 20 + Math.sin(t * Math.PI) * s]); k.stroke(p, k.r() < .75 ? '#131116' : '#3f4a4b', k.rnd(3, 6), .9, .1); if (k.r() < .55) { const q = p[Math.floor(p.length / 2)], d = k.rnd(60, 210); k.stroke([[q[0], q[1]], [q[0] + k.rnd(-8, 8), q[1] + d * .5], [q[0] + k.rnd(-12, 12), q[1] + d]], '#131116', 4, .9, .2); k.poly(rect(q[0] - 6, q[1] + d - 4, 12, 17), '#8b8085', { alpha: .8 }); } } }

// ================================================================== PIANO DI GIOCO
const NAMES = ['tacmar', 'sarluc', 'bardal', 'madste', 'capfra', 'cicgiu', 'linsim', 'becale', 'benmir', 'fraiva'];
export const LAMPS = [[690, 330], [1040, 300], [1600, 250], [2230, 300], [2790, 330], [3430, 390], [4480, 360]];
async function mid() {
  const { width: W, scale } = LAY.layers.mid, k = new Ink(W, H, { scale, seed: 31 }), X = LAY.props;
  P.floor(k, W, G); P.endWall(k, W - 110, W, G); P.entrance(k, X.entrance.x, G); P.clockin(k, X.clockin.x, G); P.board(k, X.board.x, G); P.keyrack(k, X.desk.x, G);
  P.coffee(k, X.coffee.x, G); P.lockers(k, X.lockers.x, G, NAMES); P.door(k, X.gym.x, G - 4, 'SALA FORMAZIONE', .82); P.cabinet(k, 3430, 3590, 632, G); P.cabinet(k, 3270, 3430, 752, G); P.servers(k, 3940, G); P.balcony(k, 3640, 4240, 512, G); P.chandelier(k, 3840, 4040, 330);
  P.dais(k, X.elevator.x, G); P.elevatorBack(k, X.elevator.x, G - 46); for (const [x, y] of LAMPS) P.lamp(k, x, y);
  return k.save(OUT + 'mid.webp', { q: 90 });
}
/** pezzi che si muovono o stanno davanti al personaggio */
async function props() {
  const o = {}, one = async (n, w, h, ax, ay, f, scale = 1.5) => { const k = new Ink(w, h, { scale, seed: 41 }); f(k, ax, ay); await k.save(`${OUT}${n}.webp`, { q: 90, max: 4096 }); o[n] = { w, h, ax, ay, scale }; };
  await one('elev-door', 140, 390, 134, 384, P.elevatorDoor); await one('elev-frame', 540, 680, 270, 672, P.elevatorFrame); await one('desk', 640, 180, 320, 150, P.desk); await one('desk-top', 520, 120, 250, 114, P.deskTop); await one('npc-body', 230, 140, 115, 132, P.npcBody); await one('npc-head', 210, 160, 100, 150, P.npcHead, 2);
  await one('hand-h', 40, 150, 20, 120, (k, x, y) => { k.poly([[x - 7, y + 18], [x - 9, y - 40], [x, y - 96], [x + 9, y - 40], [x + 7, y + 18]], '#17151a'); k.rim([[x - 7, y + 18], [x - 9, y - 40], [x, y - 96], [x + 9, y - 40], [x + 7, y + 18]], { dir: [-1, 0], w: 3, color: '#e0bd8a' }); }); await one('hand-m', 40, 210, 20, 176, (k, x, y) => { k.poly([[x - 5, y + 24], [x - 6, y - 80], [x, y - 164], [x + 6, y - 80], [x + 5, y + 24]], '#17151a'); k.rim([[x - 5, y + 24], [x - 6, y - 80], [x, y - 164], [x + 6, y - 80], [x + 5, y + 24]], { dir: [-1, 0], w: 2.4, color: '#e0bd8a' }); });
  return o;
}

// ================================================================== QUINTE IN PRIMO PIANO
async function front() {
  const { width: W, scale } = LAY.layers.front, k = new Ink(W, H, { scale, seed: 51 }), D = '#0d0c0f';
  // posizioni scelte perché, con la telecamera ferma su un arredo, la colonna non lo copra mai
  for (const x of [1435, 3006, 5434]) { k.poly(rect(x - 40, -10, 80, 1100), D); for (const s of [-1, 1]) k.poly(rect(x + s * 50 - 11, -10, 22, 1100), D); for (const [y, w] of [[96, 92], [128, 74], [968, 80], [1010, 100]]) k.poly([[x - w, y], [x - w + 10, y - 22], [x + w - 10, y - 22], [x + w, y]], D); k.stroke([[x - 39, 0], [x - 39, 500], [x - 39, 1080]], '#6b6169', 4, .5, .02); }
  for (let i = 0; i < 30; i++) { const x = k.rnd(-100, W), l = k.rnd(300, 900), s = k.rnd(40, 150), p = []; for (let t = 0; t <= 1.001; t += .06) p.push([x + t * l, -12 + Math.sin(t * Math.PI) * s]); k.stroke(p, D, k.rnd(7, 15), 1, .05); if (k.r() < .4) { const q = p[8], d = k.rnd(60, 170); k.stroke([[q[0], q[1]], [q[0] + 5, q[1] + d / 2], [q[0] - 4, q[1] + d]], D, 9, 1, .1); k.poly(rect(q[0] - 14, q[1] + d - 6, 22, 32), D); } }
  const plant = (x, s) => { for (let i = 0; i < 15; i++) { const a = lerp(-1.25, 1.25, i / 14) + k.rnd(-.1, .1), l = k.rnd(110, 210) * s, bx = x, by = 1090, ex = bx + Math.sin(a) * l, ey = by - Math.cos(a) * l * .92, mx = bx + Math.sin(a) * l * .45, my = by - Math.cos(a) * l * .72; k.poly([[bx - 5, by], [mx - 13 * s, my], [ex, ey], [mx + 13 * s, my + 8], [bx + 5, by]], D); } };
  plant(560, 1.05); plant(1990, .8); plant(3700, 1.1); plant(5300, .85);
  for (const [x, w] of [[2300, 190], [4980, 170]]) { k.poly([[x, 1090], [x + 8, 940], [x + 24, 926], [x + w - 24, 926], [x + w - 8, 940], [x + w, 1090]], D); k.stroke([[x + 14, 934], [x + w / 2, 928], [x + w - 14, 934]], '#6b6169', 5, .5); }
  k.blur(2.2); return k.save(OUT + 'front.webp', { q: 80 });
}

import { writeFileSync } from 'node:fs';
export const JOBS = { far, wall, mid, props, front };
export { archive, banner, cables, column, outline, radiator };   // servono anche alla sala formazione
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [n, f] of Object.entries(JOBS)) if (want(n)) { const t = Date.now(); const r = await f(); console.log(n, JSON.stringify(r).slice(0, 260), Date.now() - t + 'ms'); if (n === 'mid' || n === 'props') { const F = ROOT + 'src/scenes/hub.generated.json'; let o = {}; try { o = JSON.parse(readFileSync(F, 'utf8')); } catch { /* prima volta */ } if (n === 'mid') Object.assign(o, { lamps: LAMPS, flames: P.FLAMES, leds: P.LEDS }); else Object.assign(o, { sprites: r, arch: arch(0, 0, P.EL.w, P.EL.h, 1.05).flat().map(Math.round) }); writeFileSync(F, JSON.stringify(o)); } }
