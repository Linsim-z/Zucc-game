/**
 * Disegna la SALA FORMAZIONE, dove si provano le abilità.   npm run art:gym  [-- wall mid cam]
 *
 * Era una cappella: al posto dell'altare c'è lo schermo del proiettore. Le immagini finiscono in public/assets/gym/;
 * per usare un proprio disegno si mette in art/override/gym/ (wall.png, mid.png) e si rilancia: vedi docs/IMMAGINI.md.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { archive, cables, column, radiator } from './build_hub.mjs';
import * as P from './hub_props.mjs';
import { Ink, C, arch, circle, hex, move, rect, TAU } from './ink.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = ROOT + 'public/assets/gym/', LAY = JSON.parse(readFileSync(ROOT + 'src/scenes/gym.layout.json', 'utf8')), G = LAY.ground, H = 1080, S = LAY.screen;
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), want = n => !only.length || only.includes(n), SANS = '"Barlow Condensed"', GOTH = '"Grenze Gotisch"';
const FL = []; // fiammelle: le accende il gioco
const candle = (k, x, y, h, w = 9, s = .8) => { k.poly([[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h + 2], [x + w / 2, y]], '#cbbfae'); k.poly([[x, y], [x, y - h + 1], [x + w / 2, y - h + 2], [x + w / 2, y]], '#8d8177', { wob: 0, alpha: .7 }); FL.push([Math.round(x), Math.round(y - h), s]); };
const shade = (k, x, y, w, a = .6) => k.glow(x, y + 2, w * .62, C.ink, a, .07);

// ================================================================== PARETE
async function wall() {
  const { width: W, scale } = LAY.layers.wall, k = new Ink(W, H, { scale, seed: 61 }), base = 806, full = rect(0, 0, W, H);
  k.grad(full, 0, 0, 0, base, [[0, '#19161b'], [.25, '#2b252c'], [.6, '#41373d'], [1, '#54474a']]);
  k.brush(full, '#221d24', { n: 380, len: [120, 520], w: [6, 34], alpha: .18 }); k.brush(full, '#7d6d6b', { n: 170, len: [80, 360], w: [3, 16], alpha: .08 }); k.stones(rect(0, 200, W, 380), '#241f26', { alpha: .5, keep: .3 }); k.stones(rect(0, 200, W, 380), '#8d7d78', { alpha: .16, keep: .14 });
  // nicchia dell'altare: ci sta lo schermo
  const cx = S.x, N = arch(cx, base, 1090, 770, .94, 26), N2 = arch(cx, base, 1160, 806, .94, 26);
  k.poly(N2, '#37303a', { wob: 0 }); k.rim(N2, { dir: [-.6, -.8], w: 7, color: '#a08f86', alpha: .55 }); k.poly(N, '#1a161b', { wob: 0 }); k.grad(N, 0, 60, 0, base, [[0, hex('#120f13', .9)], [1, hex('#352b30', .8)]]); k.brush(N, '#4a3b40', { n: 90, len: [90, 340], w: [4, 14], alpha: .14 });
  // organo di canne d'ottone dietro lo schermo: spunta ai lati e in alto
  for (let i = 0; i < 27; i++) { const u = i / 26 * 2 - 1, x = cx + u * 500, h = 150 + 300 * (1 - Math.abs(u) ** 1.4) + (i % 2) * 26, y = base - 190, p = [[x - 13, y], [x - 13, y - h], [x - 6, y - h - 12], [x + 6, y - h - 12], [x + 13, y - h], [x + 13, y]]; k.poly(p, i % 2 ? '#4b3a2d' : '#3f3129', { wob: .4 }); k.rim(p, { dir: [-1, -.2], w: 3, color: '#b98f55', alpha: .5 }); k.poly([[x - 8, y - h * .45], [x, y - h * .45 - 26], [x + 8, y - h * .45], [x, y - h * .45 + 8]], '#17131a', { wob: 0, alpha: .9 }); }
  // boiserie
  const rail = 596; k.grad(rect(0, rail, W, base - rail), 0, rail, 0, base, [[0, '#33262a'], [1, '#241c21']]); k.brush(rect(0, rail, W, base - rail), '#5a4040', { n: 190, len: [60, 200], w: [2, 8], alpha: .2 });
  for (let x = 12; x < W; x += 116) { const o = rect(x, rail + 30, 92, base - rail - 58), a = arch(x + 46, base - 46, 62, base - rail - 92, 1.1); k.poly(o, '#2a2025'); k.rim(o, { dir: [.6, .8], w: 3, color: '#8a6a58', alpha: .32 }); k.poly(a, '#1f181d', { wob: .4 }); k.rim(a, { dir: [.6, .8], w: 3, color: '#a07c62', alpha: .4 }); }
  k.poly(rect(0, rail - 6, W, 14), '#4a3636', { wob: 0 }); k.poly(rect(0, rail - 6, W, 4), '#c8a584', { wob: 0, alpha: .6 }); k.poly(rect(0, rail + 10, W, 5), '#17131a', { wob: 0, alpha: .7 }); k.poly(rect(0, base - 24, W, 26), '#1d171c', { wob: 0 }); k.poly(rect(0, base - 24, W, 3), '#a98a72', { wob: 0, alpha: .4 });
  // attestati tutti uguali, uno storto
  const at = (x, y, r = 0, w = 104, h = 76) => { const c = Math.cos(r), s = Math.sin(r), q = (a, b) => [x + a * c - b * s, y + a * s + b * c], b = (u, v) => [q(-u, -v), q(u, -v), q(u, v), q(-u, v)]; k.poly(move(b(w / 2, h / 2), 5, 7), C.ink, { alpha: .45 }); k.poly(b(w / 2, h / 2), '#5d4330'); k.rim(b(w / 2, h / 2), { dir: [-.6, -.8], w: 4, color: '#d9b57e', alpha: .8 }); k.poly(b(w / 2 - 8, h / 2 - 8), '#bfb3a4', { wob: 0 }); k.text('Attestato', ...q(0, -13), `600 19px ${GOTH}`, '#3a2f2d', { rot: r }); for (const [yy, l] of [[2, 30], [10, 22]]) k.stroke([q(-l, yy), q(0, yy + .4), q(l, yy)], '#7a6c66', 2, .8, .2); k.poly(circle(...q(28, 19), 7, 10), '#8a4a38', { wob: 0 }); };
  k.text('PARTECIPAZIONE GARANTITA', 356, 226, `600 25px ${SANS}`, '#b7a596', { spacing: 3, alpha: .85 }); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if (r !== 2 || c !== 3) at(176 + c * 120, 296 + r * 92, r === 1 && c === 2 ? .17 : (k.r() - .5) * .02);
  k.poly(rect(488, 446, 98, 70), '#6a5a57', { alpha: .3 }); k.poly(circle(537, 452, 3, 8), '#b3a9a4', { wob: 0 }); // chiodo rimasto senza attestato
  // lavagna bianca: obiettivi del corso
  const bx = 2030, by = 366, bw = 470, bh = 330, B = rect(bx - bw / 2, by - bh / 2, bw, bh); k.poly(move(B, 9, 13), C.ink, { alpha: .5 }); k.poly(B, '#7f7678'); k.rim(B, { dir: [-.6, -.8], w: 6, color: '#dfd2c7', alpha: .8 }); const I = rect(bx - bw / 2 + 13, by - bh / 2 + 13, bw - 26, bh - 26); k.poly(I, '#a69b91', { wob: 0 }); k.brush(I, '#c9beb1', { n: 26, len: [80, 260], w: [8, 30], ang: .25, jit: .5, alpha: .22 });
  const mk = (s, x, y, z, c = '#2f2a33', r = -.012) => k.text(s, bx + x, by + y, `600 ${z}px ${SANS}`, c, { align: 'left', rot: r }); mk('Obiettivi del corso', -196, -112, 40, '#6d2f2a'); k.stroke([[bx - 196, by - 88], [bx - 60, by - 91], [bx + 92, by - 90]], '#6d2f2a', 4, .9, .3); mk('1. capire', -190, -54, 33); mk('2. fare di sì con la testa', -190, -14, 33); mk('3. attestato', -190, 26, 33); k.stroke([[bx - 192, by - 51], [bx - 130, by - 55], [bx - 62, by - 54]], '#6d2f2a', 4, .95, .3);
  const nd = (x, y, w, h) => { const o = rect(bx + x - w / 2, by + y - h / 2, w, h); k.line([...o, o[0]], '#3b5560', 3.4, .9); }; nd(98, 34, 84, 28); nd(52, 88, 62, 28); nd(148, 88, 62, 28); k.line([[bx + 98, by + 48], [bx + 98, by + 62], [bx + 52, by + 62], [bx + 52, by + 74]], '#3b5560', 3, .9); k.line([[bx + 98, by + 62], [bx + 148, by + 62], [bx + 148, by + 74]], '#3b5560', 3, .9); k.stroke([[bx + 184, by + 90], [bx + 214, by + 44], [bx + 176, by + 4], [bx + 146, by + 28]], '#3b5560', 3.4, .9, .2); mk('?', 91, 34, 24, '#3b5560'); mk('?', 46, 88, 24, '#3b5560'); mk('?', 142, 88, 24, '#3b5560'); mk('NON CANCELLARE', -190, 118, 24, '#6d2f2a'); mk('2009', -36, 118, 24, '#6d2f2a');
  k.poly(rect(bx - 150, by + bh / 2, 300, 9), '#5b545d'); for (const [d, c] of [[-120, '#6d2f2a'], [-84, '#3b5560'], [-40, '#2f2a33']]) k.poly(rect(bx + d, by + bh / 2 - 6, 30, 7), c); k.poly(rect(bx + 70, by + bh / 2 - 15, 54, 16), '#2b2730');
  archive(k, 2630, base, 470);
  // orologio della pausa
  const ox = 2030, oy = 128; k.poly(circle(ox, oy, 45, 40), '#2b2730'); k.rim(circle(ox, oy, 45, 40), { dir: [-.6, -.8], w: 6, color: '#cfc4ba', alpha: .8 }); k.poly(circle(ox, oy, 36, 40), '#b7aca0', { wob: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.line([[ox + Math.cos(a) * 29, oy + Math.sin(a) * 29], [ox + Math.cos(a) * 34, oy + Math.sin(a) * 34]], '#2f2a33', i % 3 ? 2 : 4); } k.line([[ox, oy], [ox - 15, oy - 14]], '#2f2a33', 5); k.line([[ox, oy], [ox, oy + 27]], '#2f2a33', 3.4); k.poly(circle(ox, oy, 4, 10), '#8a4a38');
  // volte e colonne
  const cols = [58, 620, 1764, 2300, 2944]; for (let i = 0; i < cols.length - 1; i++) { const a = cols[i], b = cols[i + 1], c = (a + b) / 2, big = b - a > 800, inner = arch(c, 330, b - a - 44, big ? 330 : 286, .82, 24), m = [[a - 1, 334], [a - 1, -10], [b + 1, -10], [b + 1, 334], [b - 22, 330], ...[...inner].reverse().slice(1, -1), [a + 22, 330]]; if (!big) { k.poly(m, '#161217', { wob: 0 }); k.grad(m, 0, 0, 0, 330, [[0, hex('#0f0d11', .8)], [1, hex('#33292e', .7)]]); k.stroke(inner.slice(1, -1), '#463b40', 16, 1, .05); k.stroke(inner.slice(1, -1).map(([x, y]) => [x, y + 7]), '#b39f92', 3, .45, .4); } }
  for (const d of [-1, 1]) { const h = N2.filter(([x, y]) => (d < 0 ? x <= cx + 1 : x >= cx - 1) && y < 420), e = d < 0 ? cols[1] : cols[2], q = d < 0 ? [[cx, -10], [e, -10], [e, 420], ...h] : [[cx, -10], ...h, [e, 420], [e, -10]]; k.poly(q, '#161217', { wob: 0 }); k.grad(q, 0, 0, 0, 330, [[0, hex('#0f0d11', .8)], [1, hex('#33292e', .6)]]); }
  k.stroke(N2.slice(2, -2), '#463b40', 16, 1, .05); k.stroke(N2.slice(2, -2).map(([x, y]) => [x, y + 7]), '#b39f92', 3, .45, .4);
  k.poly(rect(-10, -10, cols[0] + 10, H), '#1d191e'); for (const x of cols) column(k, x, 300, base + 4, 74, { base: '#3b3136', lit: '#85736f' });
  // tendaggi bordeaux ai lati dello schermo
  for (const s of [-1, 1]) { const x0 = cx + s * 440, top = 96, w = 120, p = [[x0 - s * 14, top], [x0 + s * w, top + 40], [x0 + s * (w + 14), 470], [x0 + s * (w - 30), 600], [x0 + s * (w + 4), base - 6], [x0 + s * 6, base - 6], [x0 + s * 30, 610], [x0 - s * 8, 470]]; k.poly(p, C.wineD); k.clip(p, () => { for (let i = 0; i < 7; i++) { const x = x0 + s * (4 + i * 18), f = [[x, top - 20], [x + s * 8, 300], [x - s * 4, 470], [x0 + s * (44 + i * 7), 602], [x + s * 4, base]]; k.stroke(f, i % 2 ? '#5b3238' : '#1f1218', 13, .9, .1); k.stroke(f.map(([a, b]) => [a - 5, b]), '#8a4d50', 2.6, .5, .3); } }); k.rim(s > 0 ? p : [...p].reverse(), { dir: [-.7, -.6], w: 4, color: '#c08a80', alpha: .5 }); const c = [[x0 + s * 22, 590], [x0 + s * (w - 20), 584], [x0 + s * (w - 18), 612], [x0 + s * 26, 618]]; k.poly(c, '#8a6636'); k.rim(s > 0 ? c : [...c].reverse(), { dir: [0, -1], w: 4, color: '#e7c48c', alpha: .9 }); k.stroke([[x0 + s * 60, 612], [x0 + s * 64, 650], [x0 + s * 58, 690]], '#a8803f', 7, 1, .1); k.poly([[x0 + s * 48, 684], [x0 + s * 68, 684], [x0 + s * 72, 724], [x0 + s * 44, 724]], '#8a6636'); }
  cables(k, W);
  // telo del proiettore: cassonetto, bordo nero, cordino
  const x0 = S.x - S.w / 2, y0 = S.y - S.h / 2, F = rect(x0 - 26, y0 - 26, S.w + 52, S.h + 58); k.poly(move(F, 12, 16), C.ink, { alpha: .5 }); k.poly(F, '#a3988c'); k.grad(F, x0, 0, x0 + S.w, 0, [[0, hex('#d8cdbf', .5)], [.5, hex('#a3988c', 0)], [1, hex('#4b444d', .5)]]); k.poly(rect(x0, y0, S.w, S.h), '#1b181e', { wob: 0 });
  const R = [[x0 - 52, y0 - 62], [x0 + S.w + 52, y0 - 62], [x0 + S.w + 52, y0 - 26], [x0 - 52, y0 - 26]]; k.poly(R, '#2b2730'); k.rim(R, { dir: [-.4, -1], w: 5, color: '#cfc4ba', alpha: .75 }); k.poly(rect(x0 - 34, y0 + S.h + 26, S.w + 68, 14), '#2b2730'); k.poly(rect(x0 - 34, y0 + S.h + 26, S.w + 68, 3), '#cfc4ba', { wob: 0, alpha: .7 }); k.stroke([[cx, y0 + S.h + 40], [cx + 1, y0 + S.h + 66], [cx, y0 + S.h + 88]], '#a8803f', 3, 1, .1); k.poly(circle(cx, y0 + S.h + 95, 8, 10), '#d9a85c');
  for (const s of [-1, 1]) k.line([[cx + s * 330, 0], [cx + s * 330, y0 - 60]], '#100f12', 4, 1);
  k.grad(rect(0, 520, W, 300), 0, 520, 0, 820, [[0, hex('#8a7470', 0)], [1, hex('#8a7470', .24)]]);
  k.grad(rect(0, base, W, H - base), 0, base, 0, H, [[0, '#5f5051'], [.12, '#443a3e'], [1, '#221d22']]); k.stroke([[0, base], [W / 2, base + 1], [W, base]], '#c7b3a3', 4, .45, 0); radiator(k, 356, base - 2, 210);
  return k.save(OUT + 'wall.webp', { q: 86 });
}

// ================================================================== PIANO DI GIOCO
/** due tavoli da riunione uno sull'altro: il sopra regge chi ci salta */
function tables(k, x0, x1, y0, y, stuff) {
  const c = (x0 + x1) / 2, w = x1 - x0, y1 = y0 + 118; shade(k, c, y, w * 1.05, .65);
  const leg = (x, a, b, d) => { k.stroke([[x, a], [x + d * 5, (a + b) / 2], [x + d * 12, b]], '#1d191f', 11, 1, .04); k.stroke([[x - 3, a], [x + d * 5 - 3, (a + b) / 2], [x + d * 12 - 3, b]], '#a89d99', 2.6, .6, .2); };
  const top = (a, b, t, th) => { const p = [[a, t], [b, t], [b - 5, t + th], [a + 5, t + th]]; P.block(k, p, '#5a4338', { rim: 0, tex: 16 }); k.poly(rect(a, t, b - a, 5), '#d9b58c', { wob: 0, alpha: .85 }); k.poly(rect(a + 5, t + th - 4, b - a - 10, 4), '#17131a', { wob: 0, alpha: .7 }); };
  for (const s of [-1, 1]) { leg(c + s * (w / 2 - 6), y1 + 14, y, s); leg(c + s * (w / 2 - 74), y1 + 14, y, -s * .3); } k.stroke([[c - w / 2 + 14, y - 40], [c, y - 42], [c + w / 2 - 14, y - 40]], '#1d191f', 7, 1, .02);
  top(x0 - 26, x1 + 26, y1, 20); for (const s of [-1, 1]) leg(c + s * (w / 2 - 40), y0 + 14, y1, s * .6); stuff(c, y1); top(x0, x1, y0, 20);
}
const box = (k, x, y, w, h, s, col = '#7a6048') => { P.block(k, rect(x - w / 2, y - h, w, h), col, { rim: 4, lit: '#d9b58c' }); k.poly(rect(x - w / 2, y - h * .62, w, h * .34), '#a08d7d', { wob: 0, alpha: .35 }); k.text(s, x, y - h * .44, `600 ${Math.min(22, w * .17)}px ${SANS}`, '#2a211f', { spacing: 1 }); };
/** lavagna a fogli */
function flip(k, x, y) {
  shade(k, x, y, 150, .5); for (const s of [-1, 1]) k.stroke([[x + s * 20, y - 330], [x + s * 44, y - 150], [x + s * 66, y]], '#2f2628', 10, 1, .04); k.stroke([[x + 6, y - 320], [x + 10, y - 160], [x + 20, y - 26]], '#231c1f', 8, 1, .04);
  const p = rect(x - 78, y - 338, 156, 196); k.poly(move(p, 6, 8), C.ink, { alpha: .4 }); k.poly(p, '#b9ad9f'); k.rim(p, { dir: [-.6, -.8], w: 4, color: '#efe3d2' }); k.poly(rect(x - 84, y - 350, 168, 18), '#47414a'); k.rim(rect(x - 84, y - 350, 168, 18), { dir: [0, -1], w: 3, color: '#cfc4ba' });
  k.text('Come dire di no', x, y - 308, `600 25px ${SANS}`, '#6d2f2a', { rot: -.02 }); k.stroke([[x - 62, y - 290], [x, y - 293], [x + 62, y - 291]], '#6d2f2a', 3, .9, .3); k.text('(pagina 1 di 1)', x, y - 160, `500 19px ${SANS}`, '#4c454f'); const f = [[x + 78, y - 142], [x + 78, y - 176], [x + 46, y - 142]]; k.poly(f, '#8d8177'); k.rim(f, { dir: [-.6, -.8], w: 3, color: '#efe3d2' });
}
/** boccione dell'acqua */
function cooler(k, x, y) {
  shade(k, x, y, 110); P.block(k, [[x - 40, y], [x - 38, y - 152], [x + 38, y - 152], [x + 40, y]], '#4b444d'); k.poly(rect(x - 27, y - 132, 54, 46), '#19161b'); for (const [d, c] of [[-13, '#58716f'], [13, '#8a4a38']]) { k.poly(rect(x + d - 6, y - 130, 12, 14), c, { wob: 0 }); k.poly(rect(x + d - 3, y - 118, 6, 9), '#8d8386', { wob: 0 }); } k.poly(rect(x - 27, y - 90, 54, 6), '#a89d99', { wob: 0 });
  const b = [[x - 13, y - 152], [x - 15, y - 166], [x - 37, y - 184], [x - 39, y - 268], [x - 26, y - 280], [x + 26, y - 280], [x + 39, y - 268], [x + 37, y - 184], [x + 15, y - 166], [x + 13, y - 152]]; k.poly(b, '#5f7a7b', { alpha: .55 }); k.poly([[x - 13, y - 152], [x - 15, y - 166], [x - 37, y - 184], [x - 38, y - 232], [x + 38, y - 236], [x + 37, y - 184], [x + 15, y - 166], [x + 13, y - 152]], '#7fa3a2', { wob: 0, alpha: .5 }); k.rim(b, { dir: [-1, -.2], w: 5, color: '#dfe6dd', alpha: .85 }); for (const yy of [-206, -250]) k.stroke([[x - 37, y + yy], [x, y + yy + 3], [x + 37, y + yy]], '#c9d6d0', 2.4, .5, .1);
  for (let i = 0; i < 5; i++) k.poly([[x + 50, y - 128 + i * 9], [x + 70, y - 128 + i * 9], [x + 67, y - 104 + i * 9], [x + 53, y - 104 + i * 9]], i % 2 ? '#bfb3a4' : '#dfd2c7', { wob: .3 }); k.poly(rect(x + 40, y - 84, 32, 6), '#2b2730');
}
/** chi aspetta l'attestato dal 1998 */
function sitter(k, x, y) {
  shade(k, x, y, 170); const B = '#cbbfae', D = '#8d8177', q = (a, b) => [x + a, y + b], bone = (p, w = 9) => { k.stroke(p, '#17131a', w + 5, 1, .06); k.stroke(p, B, w, 1, .12); };
  for (const [a, b] of [[-34, -46], [38, 48], [-24, -30], [30, 34]]) k.stroke([q(a, -92), q((a + b) / 2, -46), q(b, 0)], '#231c1f', 9, 1, .03); const seat = [q(-48, -100), q(46, -100), q(42, -84), q(-44, -84)]; P.block(k, seat, '#5a4338', { rim: 4, lit: '#d9b58c' }); const back = [q(40, -96), q(52, -214), q(66, -212), q(56, -94)]; P.block(k, back, '#4a3636', { rim: 4, lit: '#d9b58c' });
  bone([q(4, -112), q(-46, -108), q(-52, -56), q(-50, -10)], 10); bone([q(10, -108), q(-32, -100), q(-36, -52), q(-32, -8)], 10); for (const d of [-60, -42]) k.poly([q(d - 14, 0), q(d - 8, -12), q(d + 14, -13), q(d + 16, 0)], '#17131a'); 
  const J = [q(-24, -192), q(2, -204), q(36, -190), q(44, -110), q(-18, -106), q(-30, -150)]; k.poly(J, '#2b2730'); k.rim(J, { dir: [-.7, -.6], w: 5, color: '#b3a9a4', alpha: .8 }); k.poly([q(-14, -198), q(-2, -152), q(12, -200)], '#bfb3a4'); k.poly([q(-4, -190), q(2, -190), q(5, -150), q(-2, -142), q(-8, -150)], '#6d3d40'); for (let i = 0; i < 3; i++) k.stroke([q(-20, -146 + i * 11), q(-6, -141 + i * 11), q(4, -144 + i * 11)], D, 4, .5, .1);
  bone([q(26, -180), q(16, -138), q(-24, -118)], 8); k.poly([q(-34, -124), q(-22, -128), q(-14, -116), q(-26, -110)], B); const sk = [q(-30, -232), q(-26, -256), q(-6, -268), q(18, -260), q(24, -238), q(16, -220), q(12, -208), q(-16, -206), q(-22, -218)]; k.poly(sk, B); k.rim(sk, { dir: [-.7, -.6], w: 5, color: '#f3eadc' }); k.poly([q(-20, -240), q(-8, -242), q(-7, -229), q(-17, -228)], '#17131a'); k.poly([q(2, -242), q(14, -240), q(12, -228), q(3, -229)], '#17131a'); k.poly([q(-6, -224), q(-1, -224), q(-3, -217)], '#17131a'); for (let i = 0; i < 6; i++) k.line([q(-14 + i * 5, -214), q(-14 + i * 5, -208)], '#17131a', 1.8);
  k.line([q(-6, -196), q(4, -150)], '#6d3d40', 3); k.poly([q(4, -152), q(34, -156), q(37, -130), q(7, -127)], '#dfd2c7'); k.text('CORSISTA', x + 20.5, y - 141, `600 9.5px ${SANS}`, '#2a262d', { rot: -.1 }); // cartellino
  for (const [a, b, c, d] of [[24, -258, 60, -206], [24, -248, 58, -190], [26, -238, 56, -172]]) k.stroke([q(a, b), q((a + c) / 2 + 4, (b + d) / 2 + 9), q(c, d)], '#b3a9a4', 1.6, .55, .1); k.stroke([q(36, -240), q(38, -230), q(40, -216)], '#b3a9a4', 1.4, .5, .1); k.stroke([q(46, -224), q(47, -212), q(48, -196)], '#b3a9a4', 1.4, .5, .1);
}
/** leggio con microfono: chi forma, da qui, non si è mai visto */
function lectern(k, x, y) {
  shade(k, x, y, 150); const b = [[x - 40, y], [x - 26, y - 26], [x - 22, y - 150], [x + 22, y - 150], [x + 26, y - 26], [x + 40, y]], t = [[x - 58, y - 150], [x + 54, y - 176], [x + 58, y - 160], [x - 52, y - 132]]; P.block(k, b, '#3d2c2d', { rim: 5, lit: '#d9b58c' }); P.block(k, t, '#4a3636', { rim: 5, lit: '#d9b58c' }); { const z = 15, q = z * .55, d = z * .38; k.poly([[-z, -z], [z, -z], [z, -q], [-d, q], [z, q], [z, z], [-z, z], [-z, q], [d, -q], [-z, -q]].map(([a, b]) => [x + a, y - 86 + b]), '#a8803f'); } k.poly([[x - 40, y - 153], [x + 6, y - 164], [x + 8, y - 168], [x - 40, y - 157]], '#dfd2c7'); k.stroke([[x + 30, y - 170], [x + 34, y - 206], [x + 18, y - 226]], '#17151a', 4, 1, .05); k.poly(circle(x + 14, y - 231, 9, 12), '#2b2730'); k.rim(circle(x + 14, y - 231, 9, 12), { dir: [-.6, -.8], w: 3, color: '#cfc4ba' }); candle(k, x + 48, y - 172, 24, 10, .8);
}
/** candeliere da terra */
function stand(k, x, y) { shade(k, x, y, 80, .5); k.stroke([[x, y - 8], [x + 1, y - 120], [x, y - 214]], '#17151a', 9, 1, .02); k.stroke([[x - 3, y - 12], [x - 2, y - 120], [x - 3, y - 210]], '#b3a9a4', 2, .5, .2); for (const s of [-1, 1]) { k.stroke([[x, y - 170], [x + s * 26, y - 172], [x + s * 36, y - 204]], '#17151a', 7, 1, .05); k.poly(rect(x + s * 36 - 11, y - 208, 22, 6), '#2b2730'); candle(k, x + s * 36, y - 208, 24, 9, .75); k.poly([[x, y - 20], [x + s * 34, y], [x + s * 22, y]], '#17151a'); } k.poly(rect(x - 12, y - 218, 24, 6), '#2b2730'); candle(k, x, y - 218, 34, 10, .85); }

async function mid() {
  const { width: W, scale } = LAY.layers.mid, k = new Ink(W, H, { scale, seed: 71 }); P.floor(k, W, G); const L = [[70, -10], [-10, -10], [-10, G + 62], [96, G + 62], [96, G - 40], [70, G - 70]]; P.block(k, L, '#29252d', { rim: 0, tex: 40 }); k.stones(L, '#17151a', { alpha: .8, keep: .6 }); k.stroke([[68, 0], [68, 400], [68, G - 72]], '#8d8386', 5, .5, .1); P.endWall(k, W - 70, W, G);
  P.door(k, LAY.door.x, G - 4, 'ATRIO'); const [a, b] = LAY.solids;
  tables(k, a.x0, a.x1, a.y0, G - 2, (c, y) => { box(k, c - 92, y, 112, 72, 'MANUALI'); box(k, c + 74, y, 132, 54, 'CAVI (FORSE)', '#6a5444'); }); tables(k, b.x0, b.x1, b.y0, G - 2, (c, y) => { box(k, c + 112, y, 120, 80, 'PENNE FINITE'); k.poly([[c - 150, y], [c - 142, y - 62], [c - 60, y - 66], [c - 54, y]], '#2b2730'); k.rim([[c - 150, y], [c - 142, y - 62], [c - 60, y - 66], [c - 54, y]], { dir: [-.6, -.8], w: 4, color: '#b3a9a4' }); k.poly([[c - 134, y - 12], [c - 128, y - 52], [c - 72, y - 55], [c - 68, y - 12]], '#141217', { wob: 0 }); });
  stand(k, 836, G - 14); k.g.save(); k.g.translate(1140, G - 14); k.g.scale(.82, .82); flip(k, 0, 0); k.g.restore(); lectern(k, 1890, G - 12); cooler(k, 2330, G - 12); stand(k, 2476, G - 14); sitter(k, 3052, G - 6);
  for (const x of LAY.foes) for (const s of [-1, 1]) k.poly([[x + s * 8 - 34, G - 5], [x + s * 8 - 22, G - 5], [x - s * 8 + 34, G + 25], [x - s * 8 + 22, G + 25]].map(([u, v]) => [x + (u - x) * s, v]), '#d9a85c', { wob: .5, alpha: .55 }); // croci di nastro
  for (const [x, y] of LAY.lamps) P.lamp(k, x, y); return k.save(OUT + 'mid.webp', { q: 90 });
}

/** la stanza intera, piccola e senza parallasse: è lo sfondo del monitor nel menu di selezione quando si provano le abilità */
async function cam() {
  const { createCanvas, loadImage } = await import('@napi-rs/canvas'), z = .45, c = createCanvas(Math.round(LAY.width * z), Math.round(H * z)), g = c.getContext('2d'), at = 1560 - S.x; g.scale(z, z);
  for (const [l, dx] of [['wall', at], ['mid', 0]]) for (let i = 0, x = dx; ; i++) { const f = `${OUT}${l}-${i}.webp`; if (!existsSync(f)) break; const im = await loadImage(f), k = LAY.layers[l].scale; g.drawImage(im, x, 0, im.width / k, im.height / k); x += im.width / k; }
  g.globalCompositeOperation = 'lighter'; const lamp = (x, y, r, c, a, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hex(c, a)); q.addColorStop(1, hex(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
  for (const [x, y, k] of JSON.parse(readFileSync(ROOT + 'src/scenes/gym.generated.json', 'utf8')).flames) { lamp(x, y - 10, 120, '#ff9d4a', .3); g.fillStyle = '#ffd9a0'; g.beginPath(); g.ellipse(x, y - 11 * k, 5 * k, 14 * k, 0, 0, TAU); g.fill(); }
  for (const [x, y] of LAY.lamps) lamp(x, y + 60, 260, '#f6d69c', .3); lamp(1560, S.y, 620, '#d9cfe0', .13, .75);
  const f = ROOT + 'public/assets/select/cam-gym.webp'; writeFileSync(f, c.toBuffer('image/webp', 80)); return [f.slice(ROOT.length), c.width, c.height];
}

for (const [n, f] of Object.entries({ wall, mid, cam })) if (want(n)) { const t = Date.now(), r = await f(); console.log(n, JSON.stringify(r), Date.now() - t + 'ms'); if (n === 'mid') writeFileSync(ROOT + 'src/scenes/gym.generated.json', JSON.stringify({ flames: FL })); }
