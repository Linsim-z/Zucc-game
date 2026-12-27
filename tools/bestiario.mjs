/**
 * IL BESTIARIO IN PDF:  npm run bestiario   →  dist-pdf/registro-delle-presenze.pdf
 *
 * Fa recitare le creature vive e le fotografa (bestiario/film.mjs, gli istanti stanno in bestiario/scatti.mjs), scatta otto
 * scene al Piano 1 (bestiario/scene.mjs), monta le tavole (bestiario/tavole.mjs), impagina (bestiario/pagine.mjs per le creature,
 * bestiario/capitoli.mjs per il resto) e stampa. I testi sono quelli del gioco: src/ui/registry.text.ts.
 *
 *   npm run bestiario -- --solo cv,tabs       solo le pagine di queste creature (in dist-pdf/prova.pdf), per guardarle al volo
 *   npm run bestiario -- --foto-pronte        non rifà le fotografie: bastano se sono cambiati testi o impaginazione
 *   npm run bestiario -- --provini cv         tutti gli istanti della scenetta in dist-pdf/provini/cv.png, per scegliere le vignette
 *   npm run bestiario -- --scene dino         le scene dal vivo a schermo intero in dist-pdf/scene/, per scegliere istante e ritaglio
 *   npm run bestiario -- --gioco <indirizzo>  sotto a ogni creatura viva mette il collegamento per affrontarla nel gioco pubblicato
 *
 * Serve Playwright, come per le prove (vedi tests/run.mjs).
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT } from './art/pack.mjs';
import { crew, proof, studio } from './bestiario/film.mjs';
import { SHOTS } from './bestiario/scatti.mjs';
import { STAGES, stages } from './bestiario/scene.mjs';
import * as T from './bestiario/tavole.mjs';
import * as P from './bestiario/pagine.mjs';
import * as C from './bestiario/capitoli.mjs';

const args = process.argv.slice(2), value = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; }, list = n => value(n)?.split(',').filter(Boolean) ?? null;
const OUT = ROOT + 'dist-pdf/', WORK = OUT + 'lavoro/', solo = list('--solo'), game = value('--gioco'), ready = args.includes('--foto-pronte'), t0 = Date.now(), clock = s => console.log(`  ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${s}`);
const S = await studio();
if (list('--provini')) { mkdirSync(OUT + 'provini', { recursive: true }); await crew(list('--provini'), async id => writeFileSync(`${OUT}provini/${id}.png`, await proof(S, id))); await S.close(); console.log('  provini in dist-pdf/provini/'); process.exit(); }
if (args.includes('--scene')) { mkdirSync(OUT + 'scene', { recursive: true }); const v = value('--scene'), n = v && !v.startsWith('--') ? v.split(',') : Object.keys(STAGES); for (const [k, b] of Object.entries(await stages(S, n, { whole: true }))) writeFileSync(`${OUT}scene/${k}.jpg`, b); await S.close(); console.log('  scene in dist-pdf/scene/'); process.exit(); }
for (const d of ['foto/', 'tavole/']) mkdirSync(WORK + d, { recursive: true }); T.into(WORK + 'tavole/');

// ------------------------------------------------------------------ chi c'è
const { FAMILIES, BOOK, ROLES } = await S.load('/src/ui/registry.text.ts'), all = FAMILIES.flatMap((f, fam) => f.list.map((e, i) => ({ ...e, fam, num: i + 1, roleN: ROLES.indexOf(e.role), alive: !!e.trick }))), byId = Object.fromEntries(all.map(e => [e.id, e])); P.names(FAMILIES.map(f => f.name));
const some = solo ? all.filter(e => solo.includes(e.id)) : all, live = some.filter(e => e.alive);

// ------------------------------------------------------------------ fotografie
const shots = {}, png = (name, url) => { const f = `${WORK}foto/${name}.png`; writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); return f; };
await crew(live.map(e => e.id), async id => {
  const j = `${WORK}foto/${id}.json`; if (ready && existsSync(j)) { shots[id] = JSON.parse(readFileSync(j, 'utf8')); return; } const r = await S.roll(id, SHOTS[id]), keep = (n, { url, ...o }) => ({ ...o, file: png(`${id}-${n}`, url) });
  for (const l of r.lost) { console.error(`  ${id}, ${l}: la scenetta finisce prima. Rifare la scelta con --provini ${id}`); process.exitCode = 1; } shots[id] = { still: keep('ritratto', r.still), whole: r.whole && keep('intero', r.whole), frames: r.frames.filter(Boolean).map((f, i) => keep(i, f)) }; writeFileSync(j, JSON.stringify(shots[id]));
});
/** l'omino in posa, e il pallino rosso con quante novità ci sono: per la copertina e la legenda */
const extra = { men: [], dot: null }; if (!solo) { const j = WORK + 'foto/extra.json'; if (ready && existsSync(j)) Object.assign(extra, JSON.parse(readFileSync(j, 'utf8'))); else { const m = await S.men(['fermo', 'corre', 'salta', 'colpisce', 'lancia']), { url, ...o } = await S.dot(live.length); extra.men = Object.entries(m).map(([n, u]) => png('omino-' + n, u)); extra.dot = { ...o, file: png('pallino', url) }; writeFileSync(j, JSON.stringify(extra)); } }
clock(`${live.length} creature fotografate`);
if (!solo && !(ready && Object.keys(STAGES).every(n => existsSync(`${WORK}foto/scena-${n}.jpg`)))) { for (const [n, b] of Object.entries(await stages(S, Object.keys(STAGES)))) writeFileSync(`${WORK}foto/scena-${n}.jpg`, b); clock('otto scene dal vivo'); }

// ------------------------------------------------------------------ carta e pezzi che tornano
const B = {}; for (const n of ['seal', 'fresh', 'fang0', 'fang1', 'ico0', 'ico1', 'ico2', ...ROLES.map((_, i) => 'role' + i)]) B[n] = await T.bit(n);
const sheets = []; for (const s of [803, 811, 827, 839, 853]) sheets.push({ src: await T.paper(`carta-${s}.jpg`, s) }); const paper = n => sheets[(n * 3 + (n >> 3)) % sheets.length]; clock('carta pronta');

// ------------------------------------------------------------------ che cosa va a che pagina
/** le pagine in ordine. Chi ne occupa due comincia sempre a sinistra: se non torna, in mezzo ci finisce una pagina presa dal caffè */
const plan = [], add = (k, w = 1, o = {}) => { const next = () => plan.reduce((n, q) => n + q.w, solo ? 2 : 1); if (w > 1 && next() % 2) plan.push({ k: 'coffee', w: 1, n: next(), boss: k === 'boss' }); plan.push({ k, w, n: next(), ...o }); }, who = e => add(e.alive ? 'live' : e.role === 'boss' ? 'boss' : 'still', e.alive || e.role === 'boss' ? 2 : 1, { e });
if (solo) some.forEach(who); else { add('cover'); add('frontis'); add('reading'); add('arrivals', 2); add('lineup', 2); add('seen', 2); FAMILIES.forEach((f, k) => { add('family', 2, { f, fam: k }); const mine = all.filter(e => e.fam === k); for (const q of [e => e.alive, e => !e.alive && e.role !== 'boss', e => e.role === 'boss']) mine.filter(q).forEach(who); }); add('closing', 2); }
const at = Object.fromEntries(plan.filter(q => q.e).map(q => [q.e.id, q.n])), FLOOR1 = ['numb', 'toast', 'postits', 'chair', 'priority', 'meeting'], tag = e => FLOOR1.includes(e.id) ? ['SI INCONTRA AL PIANO 1', P.WINE] : ['PER ORA È SOLO UN DISEGNO', P.SEPIA];

// ------------------------------------------------------------------ pagine
const pages = [], leaf = (n, o = {}) => { const L = new P.Leaf(n, { paper: paper(n), ...o }); pages.push(L); return L; }, cards = {}; C.families(FAMILIES.map(f => f.name)); if (!solo) for (const e of all) cards[e.id] = { e, t: await T.thumb(e.id), page: at[e.id] };
const draw = {
  async cover(q) { C.cover(leaf(q.n, { paper: null, bare: true }), await T.cover(extra.dot)); },
  async frontis(q) { C.frontis(leaf(q.n), await T.drawing('torre.jpg', T.book.frontis(550, 2.1), 556)); },
  async reading(q) { C.reading(leaf(q.n), B, BOOK, await T.men('omino.jpg', extra.men, 104)); },
  arrivals(q) { C.arrivals(leaf(q.n), leaf(q.n + 1), B, all.filter(e => e.alive).map(e => cards[e.id])); },
  async lineup(q) { const you = await T.person(extra.men[0]), figs = [{ f: you, name: ['tu'] }]; for (const e of all) if (e.alive) figs.push({ id: e.id, name: e.short ? e.short.split('\n') : P.wrap(e.name, 'forte', 13, 84, true), f: await T.figure(shots[e.id].whole ?? shots[e.id].still) }); const y0 = 140, h = T.H - y0 - 34, { s, sides } = C.queue(figs, { h: h - 34 }), marks = [100, 200, 300].map(m => [m, false]).concat([[you.h, true]]), arts = []; for (const k of [0, 1]) arts.push(await T.lineup(`fila-${k}.jpg`, P.TW + 24, h, s, sides[k], marks)); C.lineup(leaf(q.n), leaf(q.n + 1), arts, sides, y0); },
  async seen(q) { const r = [-.7, 1.1, -1.4, -1.2, .9, .6, 1.3, -.8], P = []; for (const [i, [n, s]] of Object.entries(STAGES).entries()) { const w = [556, 272, 272, 262, 262, 520, 262, 262][i], e = byId[s.foe]; P.push({ art: await T.print(`scena-${n}.jpg`, `${WORK}foto/scena-${n}.jpg`, w, w * 9 / 16, r[i], i), say: s.say, who: s.who, e, page: at[e.id] }); } C.seen(leaf(q.n), leaf(q.n + 1), P); },
  async family(q) { const l = all.filter(e => e.fam === q.fam); C.opening(leaf(q.n, { fam: q.fam }), leaf(q.n + 1, { fam: q.fam }), B, q.f, q.fam, l.map(e => cards[e.id]), await T.team(q.fam, l.map(e => e.id), 590), await T.bit(['specs', 'ink', 'cards', 'mug'][q.fam])); },
  async live({ n, e }) {
    const s = shots[e.id], a = P.roomA(e), b = P.roomB(e); P.pageA(leaf(n, { fam: e.fam }), B, e, e.fam, e.num, await T.portrait(e.id, s.still, a.w, a.h));
    const art = P.comic(s.frames, b.y0, b.y1); await Promise.all(art.map(async p => { p.art = await T.panel(e.id, p.i, s.frames[p.i], p.w, p.h, p); })); P.pageB(leaf(n + 1, { fam: e.fam }), B, e, art, game && `${game.replace(/\/*$/, '/')}?scene=prova&foe=${e.id}&skip`);
  },
  async still({ n, e }) { const r = P.roomC(e); P.pageC(leaf(n, { fam: e.fam }), B, e, e.fam, e.num, await T.plate(e.id, r.w, r.h), tag(e)); },
  async boss({ n, e }) { C.boss(leaf(n, { fam: e.fam }), leaf(n + 1, { fam: e.fam }), B, e, e.fam, e.num, await T.spread(e.id, 1092)); },
  async coffee(q) { C.coffee(leaf(q.n), await T.coffee(), q.boss); },
  async closing(q) { const n = { all: all.length, live: all.filter(e => e.alive).length, floor: FLOOR1.length }; C.closing(leaf(q.n), leaf(q.n + 1), BOOK, await T.drawing('bianca.jpg', T.book.blank(551, 2), 400), { ...n, still: n.all - n.live - n.floor }); },
};
for (const q of plan) await draw[q.k](q); clock(`${pages.length} pagine montate`);

// ------------------------------------------------------------------ stampa
const html = `<!doctype html><html lang="it"><meta charset="utf-8"><title>Registro delle Presenze</title><style>${P.fonts(WORK + 'tavole/')}${P.css}</style><body>${pages.map(p => p.html()).join('\n')}</body></html>`, doc = WORK + 'tavole/libro.html', pdf = OUT + (solo ? 'prova.pdf' : 'registro-delle-presenze.pdf'); writeFileSync(doc, html);
const p = await S.browser.newPage(); p.on('requestfailed', r => { console.error('  manca', r.url()); process.exitCode = 1; }); await p.goto(pathToFileURL(doc).href, { waitUntil: 'load' }); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); }); await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true }); await S.close();
/** si apre a doppia pagina, con la copertina da sola: in coda al PDF si aggiunge un catalogo uguale a quello di prima, con questo in più */
{ const s = readFileSync(pdf).toString('latin1'), end = s.slice(s.lastIndexOf('trailer')), pick = r => r.exec(end)?.[1], n = pick(/\/Root (\d+) 0 R/), from = s.lastIndexOf(`\n${n} 0 obj`) + 1, cat = s.slice(from, s.indexOf('endobj', from) + 6);
  if (n && from && cat.includes('/Catalog') && !cat.includes('/PageLayout')) { const add = `\n${cat.replace('<<', '<</PageLayout /TwoPageRight\n')}\n`, x = s.length + add.length; appendFileSync(pdf, `${add}xref\n${n} 1\n${String(s.length + 1).padStart(10, '0')} 00000 n \ntrailer\n<</Size ${pick(/\/Size (\d+)/)}\n/Root ${n} 0 R\n/Info ${pick(/\/Info (\d+)/)} 0 R\n/Prev ${pick(/startxref\s+(\d+)/)}>>\nstartxref\n${x}\n%%EOF\n`, 'latin1'); } }
for (const g of P.grumbles) { console.warn('  ATTENZIONE', g); process.exitCode = 1; } clock(`${pdf.replace(ROOT, '')}: ${pages.length} pagine, ${(statSync(pdf).size / 1048576).toFixed(1)} MB`);
