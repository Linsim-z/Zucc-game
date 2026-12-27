/**
 * LE PAGINE D'INSIEME DEL PDF: copertina, come si legge, indice dei nuovi arrivati, fila per altezza, aperture delle famiglie, il boss
 * e la chiusura. Le parole che non vengono dal Registro del gioco stanno tutte qui sotto, in WORDS.
 */
import { BASE, H, W } from './tavole.mjs';
import { INK, M, PEN, ROMAN, SEPIA, TINT, TW, WINE, fit, ink, label, wide, wrap } from './pagine.mjs';

export const WORDS = {
  title: 'L’Ultimo Piano', legal: 'Parodia affettuosa. Non è un prodotto ufficiale Zucchetti.', plate: 'La Torre, vista dal parcheggio. Di sera non la guarda nessuno.',
  read: 'Come si legge', you: 'Quello in rosso sei tu.', spread: 'A sinistra com’è fatto, a destra che cosa combina: sei momenti presi dal vivo, da leggere come un fumetto.',
  fresh: 'Appena arrivati', freshText: 'Trenta presenze nuove: venti comuni e dieci alfa, quelle con il sigillo. Si muovono, attaccano, e hanno tutte una fissazione.', freshNote: 'Tocca una figura e vai alla sua pagina.',
  row: 'In fila per altezza', rowText: 'Tutti alla stessa scala. La riga rossa è alta quanto te.', rowNote: 'Il Consulente ha chiesto di stare in fondo. Nessuno ha avuto da ridire.',
  here: 'presenze', page: 'pag.', coffee: 'Questa pagina l’ha presa il caffè.', turn: 'Il prossimo è grosso. Volta quando te la senti.',
  end: 'Per incontrarli', steps: [['Nell’atrio', 'Accanto alla portineria c’è un leggio, e sul leggio questo registro. È incatenato, ma si apre.'], ['Sulla pagina', 'Lì le creature sono vive: si muovono, provano le mosse addosso all’omino rosso, e a toccarle si offendono.'], ['«Affronta»', 'Il bottone in fondo alla pagina le fa entrare in sala formazione, davanti al personaggio che hai scelto.']],
  count: n => `${n.all} presenze a registro: ${n.live} si muovono e attaccano, ${n.floor} si incontrano già al Piano 1, ${n.still} per ora sono solo disegni.`, endNote: 'Dei boss parliamo con calma.\nLoro, tanto, non hanno fretta.',
};

/** le miniature in griglia, con il nome, la pagina e il collegamento; `slots` dice quante colonne occupa chi è largo */
export function grid(L, list, x0, y0, { cols, cw, ch, z = 15, seal, fresh, tint = false, slots = () => 1 }) {
  let u = 0, v = 0; for (const { e, t, page } of list) {
    const n = slots(e); if (u + n > cols) { u = 0; v++; } const w = cw * n, x = x0 + u * cw, y = y0 + v * ch, name = e.short ? e.short.split('\n') : wrap(e.name, 'forte', z, w - 10, true), foot = y + ch - 14 - Math.max(2, name.length) * z * 1.14, k = Math.min((w - 16) / t.w, (foot - y - 10) / t.h, 1); u += n;
    L.img(t, x + w / 2 - t.x * k + (t.x - t.w / 2) * k, foot - t.y * k, t.w * k, t.h * k); if (tint) L.path(ink([[x + 16, foot + 5], [x + w - 16, foot + 4.4]], 2.2, L.n + u * 3 + v, { tin: .1, tout: .14 }), TINT[e.fam], .85);
    L.say(x + w / 2, foot + z + 7, name, 'forte', name.some(s => wide(s, 'forte', z) > w - 2) ? fit(name.reduce((a, b) => a.length > b.length ? a : b), 'forte', z, w - 2) : z, INK, { a: 'center', lh: z * 1.14 }); L.say(x + w / 2, foot + z + 7 + name.length * z * 1.14 - 1, `${WORDS.page} ${page}`, 'corsivo', 13, SEPIA, { a: 'center' }); if (e.alfa && seal) L.bit(seal, x + 17, y + 20, .27, -8); if (fresh && e.alive) L.bit(fresh, x + w - 22, y + 16, .46, 5); L.link(x + 2, y, w - 4, ch - 4, 'c-' + e.id);
  } return y0 + (v + 1) * ch;
}

export function cover(L, art) { L.img(art, 0, 0); L.say(M, 885, WORDS.title, 'gotico', 32, '#e6c98f'); L.say(W - M, 883, WORDS.legal, 'corsivo', 15, '#c9b596', { a: 'right' }); return L; }
export function frontis(L, art) { L.img(art, (W - art.w) / 2, 34); L.say(W / 2, 34 + art.h + 38, WORDS.plate, 'mano', 24, SEPIA, { a: 'center' }); return L; }

/** frontespizio e legenda */
export function reading(L, B, BOOK, men) {
  L.head(...BOOK.head); const [a, b] = BOOK.title.split('\n'); L.say(M - 4, 146, a, 'gotico', 104, INK, { tag: 'h1' }); L.say(M - 2, 210, b, 'gotico', 65, INK); L.say(M, 246, BOOK.sub, 'corsivo', 23, SEPIA); let y = L.say(M, 292, wrap(BOOK.intro, 'corpo', 22, TW), 'corpo', 22, INK, { lh: 28 });
  y += 62; L.say(M, y, WORDS.read, 'gotico', 38, WINE); L.path(ink([[M + wide(WORDS.read, 'gotico', 38) + 14, y - 10], [W - M, y - 11]], 1.8, 3, { tin: .02, tout: .3 }), '#5a4740', .8); y += 36; y = L.say(M, y, wrap(WORDS.spread, 'corpo', 21, TW), 'corpo', 21, INK, { lh: 26 });
  y += 40; const G = [[B.fang1, .56, -14], [B.ico0, .44, 0], [B.ico2, .44, 0], [B.ico1, .44, 0]], S = [0, 1, 3, 2]; S.forEach((s, i) => { const x = M + (i % 2) * 300, Y = y + (i >> 1) * 36; L.bit(G[i][0], x + 14, Y - 7 + G[i][2], G[i][1]); L.say(x + 38, Y, BOOK.legend[s], 'corsivo', 21, SEPIA); }); y += 78; L.bit(B.seal, M + 14, y - 9, .27); L.say(M + 38, y, BOOK.legend[4], 'corsivo', 21, SEPIA);
  y += 14; L.img(men, W - M - men.w * .74, y - 78, men.w * .74, men.h * .74); L.say(M, y + 44, WORDS.you, 'mano', 31, PEN, { rot: -1 }); y += 122; y = L.say(M, y, wrap(BOOK.rule, 'corpo', 21, TW), 'corpo', 21, INK, { lh: 26 }); const s = BOOK.sign.split('\n'); L.say(M, y + 44, s, 'mano', 27, PEN, { lh: 26, rot: -.8 }); L.say(W - M - 40, y + 64, BOOK.by, 'mano', 31, INK, { a: 'right', rot: -3 }); L.foot(); return L;
}
/** le trenta nuove in due pagine */
export function arrivals(L, R, B, list) {
  L.head('PORTINERIA', 'NUOVI ARRIVI'); R.head('PORTINERIA', 'NUOVI ARRIVI'); L.say(M - 2, 116, WORDS.fresh, 'gotico', 66, INK, { tag: 'h1' }); const t = wrap(WORDS.freshText, 'corpo', 20, TW - 6), n = 16, o = { cols: 4, cw: TW / 4, ch: 180, seal: B.seal, tint: true }; R.say(M, 86, t, 'corpo', 20, INK, { lh: 25 }); grid(L, list.slice(0, n), M, 146, o); const y = grid(R, list.slice(n), M, 146, o); R.say(W - M - 6, y - 84, wrap(WORDS.freshNote, 'mano', 27, 250, true), 'mano', 27, PEN, { a: 'right', lh: 27, rot: -2 });
  let x = M; TINT.forEach((c, i) => { const s = names[i]; L.path(ink([[x, 136], [x + 22, 135.4]], 3, i + 9, { tin: .1, tout: .1 }), c, .9); L.say(x + 28, 141, s, 'corsivo', 15, SEPIA); x += 44 + wide(s, 'corsivo', 15); }); L.foot(); R.foot();
}
let names = []; export const families = l => { names = l; };

/**
 * In fila per altezza, a cavallo di due pagine: i più bassi in alto. Prova la scala più grande con cui ci stanno tutti; torna, per ogni
 * pagina, le righe da dare a tavole.lineup e i nomi da scrivere.
 */
export function queue(figs, { w = TW + 24, h, gap = 13, top = 0, z = 13 }) {
  const by = [...figs].sort((a, b) => a.f.h - b.f.h), hang = f => Math.max(0, Math.min(f.foot, 74)), cell = (o, s) => Math.max(o.f.w * s, Math.max(...o.name.map(n => wide(n, 'forte', z))) + 4), lay = s => {
    const rows = [[[], []]]; let x = 0, side = 0; for (const o of by) { const c = cell(o, s); if (x && x + c > w) { x = 0; if (side) { rows.push([[], []]); side = 0; } else side = 1; } rows.at(-1)[side].push({ o, c }); x += c + gap; } let y = top; const out = rows.map(r => { const tall = Math.max(...r.flat().map(({ o }) => (o.f.h + hang(o.f)) * s)), Y = y + tall + 16; y = Y + 44; return { y: Y, r }; }); return { s, out, end: y };
  }; let lo = .2, hi = 1.1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (lay(m).end > h) hi = m; else lo = m; } const { s, out } = lay(lo);
  return { s, sides: [0, 1].map(k => out.filter(o => o.r[k].length).map(({ y, r }) => { const list = r[k], sum = list.reduce((a, b) => a + b.c, 0), g = Math.min(46, (w - sum) / Math.max(1, list.length - 1)); let x = (w - sum - g * (list.length - 1)) / 2; return { y, list: list.map(({ o, c }) => { const X = x + c / 2; x += c + g; return { ...o, x: X, c, hang: hang(o.f) }; }) }; })) };
}
export function lineup(L, R, arts, sides, y0) { L.head('PORTINERIA', 'STATURA'); R.head('PORTINERIA', 'STATURA'); L.say(M - 2, 116, WORDS.row, 'gotico', 60, INK, { tag: 'h1' }); R.say(M, 88, WORDS.rowText, 'corpo', 21, INK); R.say(M, 122, WORDS.rowNote, 'mano', 25, PEN, { rot: -.5 }); [L, R].forEach((P, k) => { P.img(arts[k], M - 12, y0); for (const { y, list } of sides[k]) for (const o of list) { P.say(M - 12 + o.x, y0 + y + 22, o.name, 'forte', 13, o.id ? INK : PEN, { a: 'center', lh: 14.4 }); if (o.id) P.link(M - 12 + o.x - o.c / 2 - 4, y0 + y - o.f.h * .5, o.c + 8, o.f.h * .5 + 40, 'c-' + o.id); } P.foot(); }); }

/** apertura di una famiglia: a sinistra chi sono e la foto di classe, a destra tutte le miniature */
export function opening(L, R, B, f, k, list, photo, prop) {
  L.ids.push('f' + k); L.head('REGISTRO DELLE PRESENZE', `FAMIGLIA ${ROMAN[k]}`); R.head(`FAMIGLIA ${ROMAN[k]} · ${f.name.toUpperCase()}`, `${list.length} ${WORDS.here.toUpperCase()}`); const w = wide(ROMAN[k] + '.', 'gotico', 100); L.say(M - 2, 158, ROMAN[k] + '.', 'gotico', 100, TINT[k]); L.say(M + w + 16, 158, f.name, 'gotico', fit(f.name, 'gotico', 100, TW - w - 16), INK, { tag: 'h1' }); L.say(M, 202, `${list.length} ${WORDS.here}, ${f.tag}`, 'corsivo', 24, SEPIA);
  const y = L.say(M, 250, wrap(f.text, 'corpo', 24, TW), 'corpo', 24, INK, { lh: 31 }); const h = photo.h, y1 = y + 40 + Math.max(0, (H - 190 - y - 40 - h) * .42); L.img(photo, (W - photo.w) / 2, y1, photo.w, photo.h, k % 2 ? .8 : -.9); L.say(M + 8, y1 + h + 62, wrap(f.pen, 'mano', 31, TW - 190, true), 'mano', 31, PEN, { lh: 31, rot: -1.4 }); if (prop) L.bit(prop, W - M - 74, y1 + h + 78, .74, -7); L.foot();
  const [cols, rows] = k === 0 ? [4, 6] : list.length > 9 ? [4, 4] : [3, 3], cw = TW / cols, ch = Math.min(262, (H - 66 - 44) / rows); grid(R, list, M, 66 + (H - 66 - 40 - ch * rows) / 2, { cols, cw, ch, z: k === 0 ? 14.5 : 16, seal: B.seal, fresh: B.fresh, slots: e => e.role === 'boss' ? 2 : 1 }); R.foot();
}
/** il boss, a cavallo delle due pagine */
export function boss(L, R, B, e, fam, num, half) {
  L.ids.push('c-' + e.id); L.head(`FAMIGLIA ${ROMAN[fam]} · ${names[fam].toUpperCase()}`); R.head('', 'N. ' + String(num).padStart(2, '0')); L.say(M - 2, 126, e.name, 'gotico', fit(e.name, 'gotico', 88, TW), INK, { tag: 'h2' }); L.say(M, 162, `${e.kind}, ${e.where}`, 'corsivo', 23, SEPIA); const y = 176; L.img(half[0], 0, y); R.img(half[1], 0, y); L.path(ink([[W, y], [W, y]], 1)); const Y = y + half[0].h + 34;
  L.say(M, Math.min(Y, H - 118), wrap(e.text, 'corpo', 22, TW), 'corpo', 22, INK, { lh: 28 }); let v = Math.min(Y, H - 118); for (const [i, s] of [['ico0', e.hit], ['ico1', e.weak]]) { R.bit(B[i], M + 12, v - 7, .46); const t = wrap(s, 'corpo', 21.5, TW - 38); R.say(M + 38, v, t, 'corpo', 21.5, INK, { lh: 26 }); v += t.length * 26 + 8; }
  for (let i = 0; i < 5; i++) R.bit(i < e.danger ? B.fang1 : B.fang0, W - M - 12 - (4 - i) * 26, 76, .54); R.bit(B['role' + e.roleN], W - M - 210, 90, .62, -4); R.say(W - M - 2, 146, wrap(e.note, 'mano', 28, 330, true), 'mano', 28, PEN, { a: 'right', lh: 27, rot: 1 }); label(L, 'PER ORA È SOLO UN DISEGNO', W - M, 27, SEPIA, 1.2); L.foot(); R.foot();
}
export function coffee(L, art, boss) { L.img(art, 0, 56); L.say(M + 10, 742, WORDS.coffee, 'mano', 36, PEN, { rot: -2 }); if (boss) L.say(W - M, 846, wrap(WORDS.turn, 'mano', 29, 320, true), 'mano', 29, INK, { a: 'right', lh: 28, rot: -1 }); L.foot(); }
/** la pagina bianca, e dove si incontrano per davvero */
export function closing(L, R, BOOK, art, n) {
  const b = BOOK.blank; L.head('REGISTRO DELLE PRESENZE', 'N. ' + String(n.all + 1)); L.say(M - 2, 112, b.name, 'gotico', 70, INK, { tag: 'h1' }); L.say(M, 144, b.kind, 'corsivo', 22, SEPIA); const t = wrap(b.text, 'corpo', 21, TW), z = Math.min(1, 560 / art.h); L.img(art, (W - art.w * z) / 2, 160, art.w * z, art.h * z); L.say(M, 762, t, 'corpo', 21, INK, { lh: 26 }); L.say(M, 762 + t.length * 26 + 20, b.note.split('\n'), 'mano', 29, PEN, { lh: 28, rot: -1 }); L.foot();
  R.head('PORTINERIA', 'NEL GIOCO'); R.say(M - 2, 124, WORDS.end, 'gotico', 70, INK, { tag: 'h1' }); let y = 186; WORDS.steps.forEach(([h, s], i) => { R.say(M, y, String(i + 1) + '.', 'gotico', 46, WINE); R.say(M + 48, y - 4, h, 'forte', 23, WINE); const l = wrap(s, 'corpo', 22, TW - 48); R.say(M + 48, y + 26, l, 'corpo', 22, INK, { lh: 28 }); y += 26 + l.length * 28 + 34; }); R.path(ink([[M, y - 8], [W - M, y - 9]], 1.6, 5, { tin: .02, tout: .2 }), '#5a4740', .7); y = R.say(M, y + 32, wrap(WORDS.count(n), 'corpo', 22, TW), 'corpo', 22, INK, { lh: 28 }); R.say(M, y + 66, WORDS.endNote.split('\n'), 'mano', 34, PEN, { lh: 33, rot: -1.4 }); R.say(W - M - 10, y + 158, BOOK.by, 'mano', 36, INK, { a: 'right', rot: -3 }); R.foot(); return y;
}
export { BASE };
