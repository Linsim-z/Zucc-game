/**
 * LE PAGINE DEL PDF: dove sta ogni cosa. Il testo è testo vero (si cerca, si seleziona), i bordi sono tratti di china vettoriali, i
 * disegni arrivano da tavole.mjs. Le righe si spezzano qui, misurando i caratteri: così si sa quanto posto resta al disegno e, se una
 * frase nuova non ci sta, lo si dice (`grumbles`). Le misure sono in pixel di pagina: 680 × 908.
 */
import { GlobalFonts } from '@napi-rs/canvas';
import { copyFileSync } from 'node:fs';
import { createCanvas, dense, noise, oval, round } from '../art/brush.mjs';
import { ROOT } from '../art/pack.mjs';
import { AREA } from './film.mjs';
import { BASE, H, W } from './tavole.mjs';

export const M = 44, TW = W - M * 2, INK = '#2a1d20', WINE = '#7a2f36', SEPIA = '#5f4b42', PEN = '#8a2f2c';
/** il colore di ogni famiglia, quello delle linguette del libro */ export const TINT = ['#46669f', '#8a5a32', '#5d6b57', '#6a4668'];
export const ROMAN = ['I', 'II', 'III', 'IV'];
/** frasi che non ci stanno */ export const grumbles = [];

// ------------------------------------------------------------------ caratteri
const FONTS = { corpo: 'barlow-condensed/files/barlow-condensed-latin-500-normal', corsivo: 'barlow-condensed/files/barlow-condensed-latin-500-italic', forte: 'barlow-condensed/files/barlow-condensed-latin-700-normal', gotico: 'grenze-gotisch/files/grenze-gotisch-latin-600-normal', mano: 'covered-by-your-grace/files/covered-by-your-grace-latin-400-normal' }, MET = { corpo: [1, .2], corsivo: [1, .2], forte: [1, .2], gotico: [1.1, .38], mano: [.972, .375] };
const file = f => `${ROOT}node_modules/@fontsource/${f}.woff2`; for (const [n, f] of Object.entries(FONTS)) GlobalFonts.registerFromPath(file(f), 'z' + n);
/** i caratteri accanto alle tavole, e le regole per usarli */
export const fonts = dir => Object.entries(FONTS).map(([n, f]) => { copyFileSync(file(f), `${dir}${n}.woff2`); return `@font-face{font-family:${n};src:url(${n}.woff2)}`; }).join('');
const rule = createCanvas(8, 8).getContext('2d'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const wide = (s, f, z, gap = 0) => { rule.font = `${z}px z${f}`; return rule.measureText(s).width + gap * (s.length - 1); };
/** spezza in righe larghe al più `w`; con `even` vengono lunghe più o meno uguali */
export function wrap(s, f, z, w, even = false) {
  const go = v => s.split('\n').flatMap(p => { const o = []; let l = ''; for (const q of p.split(' ')) { const n = l ? l + ' ' + q : q; if (l && wide(n, f, z) > v) { o.push(l); l = q; } else l = n; } return [...o, l]; }), a = go(w); if (!even || a.length < 2) return a;
  let lo = w * .35, hi = w; for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2, b = go(m); if (b.length > a.length || b.some(l => wide(l, f, z) > w)) lo = m; else hi = m; } return go(hi);
}
/** il corpo più grande, fino a `z`, con cui la scritta sta in `w` */
export const fit = (s, f, z, w) => Math.min(z, z * w / wide(s, f, z));

// ------------------------------------------------------------------ china
/** un tratto: lo spessore respira, la mano non è un righello, gli estremi si assottigliano. Torna il contorno da riempire */
export function ink(pts, w, sd = 1, { tin = .04, tout = .08, wob = .8 } = {}) {
  const P = dense(pts, false, 7), n = P.length, L = [], R = []; if (n < 2) return '';
  P.forEach(([x, y], i) => { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, u = -(by - ay) / l, v = (bx - ax) / l, t = i / (n - 1), o = wob * (noise(i * .11 + sd * 3.7, sd) + .4 * noise(i * .43 + sd, 9)), h = w / 2 * (.86 + .34 * noise(i * .15 + sd * 2.3, 5) + .16 * noise(i * .7 + sd, 2)) * Math.min(1, (t + .004) / tin, (1.004 - t) / tout); L.push([x + u * (o + h), y + v * (o + h)]); R.push([x + u * (o - h), y + v * (o - h)]); });
  return 'M' + [...L, ...R.reverse()].map(p => p.map(q => q.toFixed(1)).join(' ')).join('L') + 'Z';
}
/** un riquadro fatto con quattro righe che si incrociano un po' agli angoli */
export const frame = (x, y, w, h, t = 2.4, sd = 1) => { const o = i => 2 + 3.4 * Math.abs(noise(sd * 1.9 + i * 2.7, 4)), j = i => 1.1 * noise(sd + i * 3.1, 7); return [[[x - o(0), y + j(0)], [x + w + o(1), y + j(1)]], [[x + w + j(2), y - o(2)], [x + w + j(3), y + h + o(3)]], [[x + w + o(4), y + h + j(4)], [x - o(5), y + h + j(5)]], [[x + j(6), y + h + o(6)], [x + j(7), y - o(7)]]].map((p, i) => ink(p, t, sd + i * 1.7, { tin: .02, tout: .03 })).join(''); };

// ------------------------------------------------------------------ una pagina
export class Leaf {
  /** `fam` 0…3 accende la linguetta della famiglia; `paper` è il foglio di grana da moltiplicare sopra */
  constructor(n, { fam = -1, paper = '', bare = false } = {}) { this.n = n; this.right = n % 2 === 1; this.fam = fam; this.paper = paper; this.bare = bare; this.under = []; this.lines = []; this.over = []; this.links = []; this.ids = []; }
  /** testo con la linea di base in `y`; `a` lo allinea attorno a `x` */
  say(x, y, s, f, z, c = INK, { a = 'left', lh = z * 1.25, gap = 0, rot = 0, tag = 'div' } = {}) {
    const L = Array.isArray(s) ? s : [s], [A, D] = MET[f], top = y - (lh - (A + D) * z) / 2 - A * z, side = a === 'left' ? `left:${x.toFixed(1)}px` : a === 'right' ? `right:${(W - x).toFixed(1)}px` : `left:${(x - 600).toFixed(1)}px;width:1200px`; const w = Math.max(...L.map(l => wide(l, f, z, gap))); if (a === 'left' && x + w > W - 14 || a === 'center' && w > W - 28) grumbles.push(`p. ${this.n}: «${L.join(' ').slice(0, 46)}…» esce dal foglio`);
    this.over.push(`<${tag} style="${side};top:${top.toFixed(1)}px;font:${z.toFixed(1)}px ${f};line-height:${lh.toFixed(1)}px;color:${c};text-align:${a}${gap ? `;letter-spacing:${gap}px` : ''}${rot ? `;transform:rotate(${rot}deg);transform-origin:${a === 'center' ? '50%' : a} ${(y - top).toFixed(0)}px` : ''}">${L.map(esc).join('<br>')}</${tag}>`); return y + lh * (L.length - 1);
  }
  img(o, x, y, w = o.w, h = o.h, rot = 0) { this.under.push(`<img src="${o.src}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px${rot ? `;transform:rotate(${rot}deg)` : ''}">`); }
  /** un pezzo dell'imballo (tavole.bit) con il punto d'appoggio in x, y; sta sopra ai disegni */
  bit(b, x, y, k = 1, rot = 0) { this.over.push(`<img src="${b.src}" style="left:${(x - b.x * k).toFixed(1)}px;top:${(y - b.y * k).toFixed(1)}px;width:${(b.w * k).toFixed(1)}px;height:${(b.h * k).toFixed(1)}px${rot ? `;transform:rotate(${rot}deg);transform-origin:${(b.x * k).toFixed(1)}px ${(b.y * k).toFixed(1)}px` : ''}">`); }
  path(d, c = INK, op = 1) { this.lines.push(`<path d="${d}" fill="${c}"${op < 1 ? ` fill-opacity="${op}"` : ''}/>`); }
  link(x, y, w, h, to) { this.links.push(`<a href="${to.startsWith('http') ? to : '#' + to}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"></a>`); }
  /** intestazione stampata, come nei registri veri */
  head(l, r = '') { this.say(M, 33, l, 'forte', 15.5, WINE, { gap: 1.7 }); if (r) this.say(W - M + 1.7, 33, r, 'forte', 15.5, WINE, { a: 'right', gap: 1.7 }); this.path(ink([[24, 45], [W - 24, 44]], 2, this.n, { tin: .01, tout: .01, wob: .5 }), '#5a4740', .8); this.path(ink([[24, 49], [W - 24, 48.4]], .9, this.n + 40, { tin: .01, tout: .01, wob: .5 }), '#5a4740', .7); }
  /** numero di pagina e linguette: si toccano, e portano all'apertura della famiglia */
  foot() {
    const r = this.right; this.say(r ? W - 26 : 26, 893, String(this.n), 'mano', 21, SEPIA, { a: r ? 'right' : 'left' });
    TINT.forEach((c, i) => { const on = i === this.fam, w = on ? 19 : 11, y = 214 + i * 122, h = 108, x = v => r ? W - v : v, s = this.n * 3 + i, p = [[-3, 0], [w - 4, 2], [w, 9], [w + .8 * noise(s, 1), h - 9], [w - 4, h - 2], [-3, h]].map(([a, b]) => [x(a), y + b]); this.path('M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', c, on ? 1 : .5); if (on) this.path(ink([...p.slice(0, 1), ...p.slice(1)], 1.3, s, { wob: .3 }), INK, .85); if (on) this.over.push(`<div style="left:${r ? W - 9.5 - 60 : 9.5 - 60}px;top:${y + h / 2 - 8}px;width:120px;text-align:center;font:12px forte;line-height:16px;letter-spacing:1.4px;color:#f3e6cc;transform:rotate(${r ? 90 : -90}deg)">${NAMES[i]}</div>`); this.links.push(`<a href="#f${i}" style="left:${r ? W - 20 : 0}px;top:${y}px;width:20px;height:${h}px"></a>`); });
  }
  html() {
    const v = this.n * 7 % 4, t = [this.right ? '' : 'scaleX(-1)', v > 1 ? 'scaleY(-1)' : ''].filter(Boolean).join(' '), P = this.paper;
    return `<section id="p${this.n}"${this.bare ? ' class="n"' : ''}>${this.ids.map(i => `<b id="${i}"></b>`).join('')}${this.under.join('')}${this.lines.length ? `<svg viewBox="0 0 ${W} ${H}">${this.lines.join('')}</svg>` : ''}${this.over.join('')}${P ? `<img class="c" src="${P.src}"${P.fixed || !t ? '' : ` style="transform:${t}"`}>` : ''}${this.links.join('')}</section>`;
  }
}
let NAMES = []; export const names = l => { NAMES = l.map(s => s.toUpperCase()); };
export const css = `@page{size:${W}px ${H}px;margin:0}*{margin:0;padding:0;box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{width:${W}px;background:#3a2c26}section{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${BASE};isolation:isolate;break-after:page;break-inside:avoid}section.n{background:#120b0c}section:last-child{break-after:auto}section>*{position:absolute;display:block;white-space:pre;font-weight:400}section>b{left:0;top:0;width:1px;height:1px}svg{left:0;top:0;width:${W}px;height:${H}px}.c{left:0;top:0;width:${W}px;height:${H}px;mix-blend-mode:multiply}h1,h2{font-weight:400}`;

// ------------------------------------------------------------------ il fumetto
/** come si possono dividere sei vignette in righe */
const ROWS = [[2, 2, 2], [3, 3], [2, 1, 3], [3, 1, 2], [1, 2, 3], [3, 2, 1], [1, 3, 2], [2, 3, 1]], GAP = 13, SAY = 22, LH = 21, SIDE = 11, TOP = 11, LOW = 17, EDGE = [AREA[0], AREA[0] + AREA[2]];
const CUTS = { 1: [[1]], 2: [.36, .4, .45, .5, .55, .6, .64].map(a => [a, 1 - a]), 3: [] }; for (const a of [.24, .28, 1 / 3, .38, .43, .48]) for (const b of [.24, .28, 1 / 3, .38, .43, .48]) { const c = 1 - a - b; if (c > .235 && c < .5) CUTS[3].push([a, b, c]); }
/**
 * Impagina le vignette fra `y0` e `y1`: prova tutte le divisioni e tiene quella in cui si vede più grande la scena che si vede più
 * piccola. Una scena larga si prende un riquadro largo; nessuna viene ingrandita più di tanto rispetto alle altre. Se la creatura esce
 * dal bordo della pagina viva, il riquadro finisce esattamente lì.
 */
export function comic(shots, y0, y1, x0 = M, w = TW) {
  const box = shots.map(s => { const [a, b, c, d] = s.box; return { w: Math.max(150, c - a), h: Math.max(215, -b), cx: (a + c) / 2, low: Math.min(34, Math.max(4, d)), z: s.z, cut: s.dark ? [] : [a < EDGE[0] + 5 && c < EDGE[1] - 30, c > EDGE[1] - 5 && a > EDGE[0] + 30] }; }), view = (b, pw, ph) => Math.min((pw - SIDE * 2) / b.w, (ph - TOP - LOW) / (b.h + b.low * .35), 1.02 / b.z);
  let best = null; const lines = (i, pw) => wrap(shots[i].say, 'mano', SAY, pw + 8, true).length;
  for (const rows of ROWS) for (let pass = 0, cap = null; pass < 2; pass++) {
    const at = rows.map((n, r) => rows.slice(0, r).reduce((a, b) => a + b, 0)), W1 = n => w - GAP * (n - 1); cap ??= rows.map((n, r) => Math.max(...Array.from({ length: n }, (_, j) => lines(at[r] + j, W1(n) / n)))); const free = y1 - y0 - cap.reduce((a, c) => a + 9 + c * LH, 0) - (rows.length - 1) * 9; let mine = null;
    const heights = rows.length === 2 ? [.78, .88, 1, 1.14, 1.28].map(a => [a, 2 - a]) : [.7, .85, 1, 1.2, 1.45].flatMap(a => [.7, .85, 1, 1.2, 1.45].flatMap(b => [.7, .85, 1, 1.2, 1.45].map(c => [a, b, c])));
    for (const H0 of heights) { const sum = H0.reduce((a, b) => a + b, 0), hs = H0.map(q => q / sum * free), cut = [], v = []; rows.forEach((n, r) => { let top = null; for (const c of CUTS[n]) { const k = c.map((q, j) => view(box[at[r] + j], q * W1(n), hs[r]) * box[at[r] + j].z), sc = Math.min(...k) + .12 * k.reduce((a, b) => a + b, 0) / n - .1 * c.reduce((a, q) => a + Math.abs(q - 1 / n), 0); if (!top || sc > top.sc) top = { sc, c, k }; } cut.push(top.c); v.push(...top.k); }); const lo = Math.min(...v), sc = v.reduce((a, q) => a + Math.log(Math.min(q, lo * 1.4)), 0) / v.length - (rows.every(n => n === rows[0]) ? 0 : .05); if (!mine || sc > mine.sc) mine = { sc, rows, at, hs, cut, lo, cap }; }
    const real = rows.map((n, r) => Math.max(...mine.cut[r].map((q, j) => lines(at[r] + j, q * W1(n))))); if (pass || real.every((c, r) => c === cap[r])) { if (real.every((c, r) => c <= cap[r]) && (!best || mine.sc > best.sc)) best = mine; break; } cap = real.map((c, r) => Math.max(c, cap[r]));
  }
  const o = [], { rows, at, cut, lo, cap } = best, size = (b, pw, ph) => Math.min(view(b, pw, ph), lo * 1.4 / b.z), need = rows.map((n, r) => Math.max(...cut[r].map((q, j) => { const b = box[at[r] + j]; return (b.h + b.low * .35) * size(b, q * (w - GAP * (n - 1)), best.hs[r]) + TOP + LOW; }))), air = (best.hs.reduce((a, b) => a + b, 0) - need.reduce((a, b) => a + b, 0)) / rows.length, hs = need.map(h => h + air); // lo spazio che avanza si divide fra le righe, invece di finire tutto sopra a una
  let y = y0; rows.forEach((n, r) => { let x = x0; const W1 = w - GAP * (n - 1); cut[r].forEach((q, j) => { const i = at[r] + j, b = box[i], pw = q * W1, ph = hs[r], s = size(b, pw, ph); o.push({ i, x, y, w: pw, h: ph, s, cut: b.cut, cx: b.cut[0] ? EDGE[0] + pw / 2 / s : b.cut[1] ? EDGE[1] - pw / 2 / s : b.cx, floor: ph - LOW - b.low * s * .35, say: wrap(shots[i].say, 'mano', SAY, pw + 8, true) }); x += pw + GAP; }); y += hs[r] + 9 + cap[r] * LH + 9; }); return o;
}

// ------------------------------------------------------------------ le pagine di una creatura
const where = (L, e, y) => { const w = wide('Dove ', 'forte', 19); L.say(M, y, 'Dove', 'forte', 19, WINE); L.say(M + w + 4, y, e.where, 'corsivo', 20, SEPIA); };
const fangs = (L, B, n, x, y, k = .46) => { for (let i = 0; i < 5; i++) L.bit(i < n ? B.fang1 : B.fang0, x - (4 - i) * 47 * k, y, k); };
/** nome, specie e pericolo: uguali per tutte */
function title(L, B, e, fam, num) {
  L.ids.push('c-' + e.id); L.head(`FAMIGLIA ${ROMAN[fam]} · ${NAMES[fam]}`, 'N. ' + String(num).padStart(2, '0')); L.say(M - 2, 110, e.name, 'gotico', fit(e.name, 'gotico', 68, TW - (e.alfa ? 88 : 0)), INK, { tag: 'h2' }); if (e.alfa) L.bit(B.seal, W - M - 34, 92, .66, 6);
  L.say(M, 141, e.kind, 'corsivo', 22, SEPIA); fangs(L, B, e.danger, W - M - 12 - (e.alfa ? 84 : 0), 130);
}
/** quanto spazio resta al ritratto, sotto al nome e sopra al testo */
export const roomA = e => { const t = wrap(e.text, 'corpo', 21, TW); return { t, first: 866 - (t.length - 1) * 26, w: W - 40, h: 866 - (t.length - 1) * 26 - 30 - 148 }; };
export function pageA(L, B, e, fam, num, art) { const r = roomA(e); title(L, B, e, fam, num); L.img(art, (W - art.w) / 2, 148 + (r.h - art.h) / 2); L.say(M, r.first, r.t, 'corpo', 21, INK, { lh: 26 }); L.foot(); return L; }
/** le tre frasi e la nota: da qui si sa dove comincia e dove finisce il fumetto */
export const roomB = e => { let y = 112; const say = [['ico0', e.hit], ['ico2', e.trick], ['ico1', e.weak]].filter(q => q[1]).map(([k, s]) => { const t = wrap(s, 'corpo', 20.5, TW - 36), o = { k, t, y }; y += t.length * 24.5 + 6; return o; }), n = wrap(e.note, 'mano', 27, TW - 12, true); return { say, n, y0: y - 9, y1: 862 - (n.length - 1) * 26 - 38 }; };
/** `play`: l'indirizzo a cui affrontarla davvero, se c'è */
export function pageB(L, B, e, art, play) {
  const r = roomB(e); L.head('CHE COSA COMBINA'); L.bit(B['role' + e.roleN], W - M - 62, 37, .5, -3); where(L, e, 80); for (const { k, t, y } of r.say) { L.bit(B[k], M + 12, y - 7, .44); L.say(M + 36, y, t, 'corpo', 20.5, INK, { lh: 24.5 }); }
  for (const p of art) { L.img(p.art, p.x, p.y, p.w, p.h); L.path(frame(p.x, p.y, p.w, p.h, 2.5, L.n + p.i * 2.3), INK, .94); const c = [p.x + 6, p.y + 7]; L.path('M' + oval(c[0], c[1], 13, 12.6).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', BASE); L.path(ink(oval(c[0], c[1], 13.4, 13, 1.2, 7.7), 2, L.n + p.i, { tin: .05, tout: .1, wob: .7 }), PEN); L.say(c[0], c[1] + 7, String(p.i + 1), 'mano', 22, PEN, { a: 'center' }); L.say(p.x + p.w / 2, p.y + p.h + 25, p.say, 'mano', SAY, INK, { a: 'center', lh: LH }); }
  L.say(M, 864 - (r.n.length - 1) * 26, r.n, 'mano', 27, PEN, { lh: 26, rot: -.6 }); if (e.from) L.say(M, 890, `Da dove viene: ${e.from}`, 'corsivo', 15.5, SEPIA); if (play) { const t = 'Affronta nel gioco ›', w = wide(t, 'corsivo', 17); L.say(W - M - 34, 889, t, 'corsivo', 17, WINE, { a: 'right' }); L.link(W - M - 42 - w, 868, w + 16, 30, play); } L.foot(); return L;
}
/** chi sta fermo sulla pagina: una pagina sola, disegno sopra e parole sotto */
export const roomC = e => { const n = wrap(e.note, 'mano', 26, TW - 40, true), cw = (TW - 26) / 2, hw = [['ico0', e.hit], ['ico1', e.weak]].map(([k, s]) => ({ k, t: wrap(s, 'corpo', 19.5, cw - 34) })), m = Math.max(...hw.map(q => q.t.length)), t = wrap(e.text, 'corpo', 20.5, TW), yn = 872 - (n.length - 1) * 25, yh = yn - 37 - (m - 1) * 23, yt = yh - 35 - (t.length - 1) * 25, yd = yt - 33; return { n, hw, t, yn, yh, yt, yd, cw, w: W - 60, h: yd - 27 - 150 }; };
export function pageC(L, B, e, fam, num, art, tag) {
  const r = roomC(e); title(L, B, e, fam, num); L.img(art, (W - art.w) / 2, 150 + (r.h - art.h) / 2); where(L, e, r.yd); L.bit(B['role' + e.roleN], W - M - 62, r.yd - 8, .5, -3); L.say(M, r.yt, r.t, 'corpo', 20.5, INK, { lh: 25 }); r.hw.forEach(({ k, t }, i) => { const x = M + i * (r.cw + 26); L.bit(B[k], x + 12, r.yh - 7, .44); L.say(x + 34, r.yh, t, 'corpo', 19.5, INK, { lh: 23 }); }); L.say(M, r.yn, r.n, 'mano', 26, PEN, { lh: 25, rot: -.6 }); label(L, tag[0], W - M - 66, 27, tag[1], 1.6); L.foot(); return L;
}
/** un timbro piccolo, storto: dice se si incontra già da qualche parte */
export function label(L, s, x, y, c, rot = 4) { const w = wide(s, 'forte', 13, 1.3) + 22, R = rot * Math.PI / 180, T = p => p.map(([a, b]) => [x + a * Math.cos(R) - b * Math.sin(R), y + a * Math.sin(R) + b * Math.cos(R)]); L.path('M' + T(round(-w, -13, w, 26, 6)).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', BASE, .8); L.path(ink(T([...round(-w, -13, w, 26, 6), [-w, -8]]), 1.9, L.n, { wob: .4 }), c, .92); L.over.push(`<div style="left:${(x - w).toFixed(1)}px;top:${(y - 9).toFixed(1)}px;width:${w.toFixed(1)}px;text-align:center;font:13px forte;line-height:18px;letter-spacing:1.3px;color:${c};transform:rotate(${rot}deg);transform-origin:100% 50%">${esc(s)}</div>`); }
