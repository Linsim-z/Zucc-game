/**
 * IMBALLO: prende i pezzi disegnati, li ritaglia e li sistema in pochi fogli da 2048.
 * Per sostituire un pezzo con un disegno vero basta un file con lo stesso nome in art/override/<cartella>/
 * (png o webp con sfondo trasparente): prende il posto esatto di quello generato, stessa misura e stesso appoggio.
 */
import { mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { GlobalFonts } from '@napi-rs/canvas';
import { createCanvas, free, loadImage } from './brush.mjs';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
for (const [f, n] of [['barlow-condensed/files/barlow-condensed-latin-600-normal', 'Barlow Condensed'], ['grenze-gotisch/files/grenze-gotisch-latin-600-normal', 'Grenze Gotisch'], ['covered-by-your-grace/files/covered-by-your-grace-latin-400-normal', 'Covered By Your Grace']]) GlobalFonts.registerFromPath(`${ROOT}node_modules/@fontsource/${f}.woff2`, n);
const override = (dir, n) => ['png', 'webp'].map(e => `${ROOT}art/override/${dir}/${n}.${e}`).find(existsSync);
/** l'immagine fatta a mano con questo nome, se c'è */
export const drawn = async (dir, n) => { const f = override(dir, n); return f ? loadImage(f) : null; };
const round = v => Math.round(v * 100) / 100;
/** l'originale prende la misura del pezzo che sostituisce; se le proporzioni non tornano lo dice, invece di stirarlo in silenzio */
const fit = (im, c, name) => { const o = createCanvas(c.width, c.height), a = im.width / im.height, b = c.width / c.height; o.getContext('2d').drawImage(im, 0, 0, c.width, c.height); console.log('  a mano:', name); if (Math.abs(a / b - 1) > .03) console.warn(`  ATTENZIONE ${name}: il file è ${im.width}×${im.height} ma il pezzo è ${c.width}×${c.height}, quindi viene stirato. Conviene partire da: npm run art:pieces`); return o; };

/** disegna, ritaglia, e se c'è un originale fatto a mano usa quello */
async function trimmed(dir, name, make) { const s = await make(), t = s.trim(); free(s.c); const own = s.hand ? null : await drawn(dir, name); if (own) t.c = fit(own, t.c, name); return { name, ...t }; }

/** rettangoli in fogli quadrati: ogni pezzo nel buco dove avanza meno spazio */
function pack(items, S = 2048, pad = 8) {
  const pages = [], cut = (free, r) => { const o = []; for (const f of free) { if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) { o.push(f); continue; } if (r.x > f.x) o.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h }); if (r.x + r.w < f.x + f.w) o.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h }); if (r.y > f.y) o.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y }); if (r.y + r.h < f.y + f.h) o.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h }); } return o.filter((a, i) => !o.some((b, j) => i !== j && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (i > j || a.w !== b.w || a.h !== b.h || a.x !== b.x || a.y !== b.y))); };
  for (const it of [...items].sort((a, b) => Math.max(b.c.width, b.c.height) - Math.max(a.c.width, a.c.height))) {
    const w = it.c.width + pad, h = it.c.height + pad; if (w > S + pad || h > S + pad) throw new Error(`${it.name}: ${w}×${h} non sta in un foglio da ${S}`); let best = null;
    pages.forEach((p, i) => { for (const f of p.free) if (f.w >= Math.min(w, S) && f.h >= Math.min(h, S)) { const k = Math.min(f.w - w, f.h - h); if (!best || k < best.k) best = { k, i, x: f.x, y: f.y }; } }); if (!best) { pages.push({ free: [{ x: 0, y: 0, w: S, h: S }], items: [], w: 0, h: 0 }); best = { i: pages.length - 1, x: 0, y: 0 }; }
    const p = pages[best.i]; p.free = cut(p.free, { x: best.x, y: best.y, w, h }); p.items.push({ it, x: best.x, y: best.y }); p.w = Math.max(p.w, best.x + it.c.width); p.h = Math.max(p.h, best.y + it.c.height);
  } return pages;
}
async function sheets(dir, g, { q = 80, pieces }) {
  const OUT = `${ROOT}public/assets/${dir}/`, list = []; for (const [n, f] of Object.entries(pieces)) list.push(await trimmed(dir, n, f)); const r = [];
  for (const [i, p] of pack(list).entries()) { const c = createCanvas(p.w, p.h), x = c.getContext('2d'), file = `${g}-${i}.webp`, f = {}; for (const { it, x: X, y: Y } of p.items) { x.drawImage(it.c, X, Y); f[it.name] = [X, Y, it.c.width, it.c.height, round(it.ax), round(it.ay), it.k]; } writeFileSync(OUT + file, await c.encode('webp', q)); r.push({ file, f, w: p.w, h: p.h }); } return r;
}
async function strips(dir, tiles) { const OUT = `${ROOT}public/assets/${dir}/`, r = {}; for (const [n, { q = 82, make }] of Object.entries(tiles)) { const s = make(), own = await drawn(dir, n), c = own ? fit(own, s.c, n) : s.c; writeFileSync(`${OUT}${n}.webp`, await c.encode('webp', q)); r[n] = [c.width, c.height, s.k]; } return r; }
/**
 * groups: { nome: { q: qualità, pieces: { nome: () => Sheet } } }; tiles: pezzi che si ripetono, un file ciascuno.
 * Ogni gruppo si disegna in un filo a parte. Con un argomento (`node build_….mjs mid`) rifà solo quello, partendo da `old`.
 * Torna { atlas, f: { pezzo: [foglio, x, y, w, h, ax, ay, scala] }, t: { pezzo: [w, h, scala] } }
 */
export async function build(entry, dir, groups, tiles = {}, old = null) {
  const OUT = `${ROOT}public/assets/${dir}/`; mkdirSync(OUT, { recursive: true });
  if (!isMainThread) { const g = workerData.g; parentPort.postMessage(g === '#' ? await strips(dir, tiles) : await sheets(dir, g, groups[g])); process.exit(0); }
  const only = process.argv.slice(2), all = [...Object.keys(groups), ...(Object.keys(tiles).length ? ['#'] : [])], todo = all.filter(g => !only.length || !old || only.includes(g)), done = {}, one = g => new Promise((ok, no) => { const w = new Worker(fileURLToPath(entry), { workerData: { g } }); w.on('message', ok); w.on('error', no); }), hand = async () => { while (todo.length) { const g = todo.shift(); done[g] = await one(g); } }; await Promise.all([hand(), hand(), hand()]); // tre mani: di più non ci stanno in memoria
  const out = { atlas: [], f: {}, t: done['#'] ?? old?.t ?? {} }; for (const g of Object.keys(groups)) { const pages = done[g] ?? old.atlas.map((file, i) => ({ file, i })).filter(p => p.file.startsWith(g + '-')).map(({ file, i }) => ({ file, f: Object.fromEntries(Object.entries(old.f).filter(([, v]) => v[0] === i).map(([n, v]) => [n, v.slice(1)])) })); for (const p of pages) { for (const [n, v] of Object.entries(p.f)) out.f[n] = [out.atlas.length, ...v]; out.atlas.push(p.file); if (p.w) console.log(`  ${p.file} ${p.w}×${p.h}, ${Object.keys(p.f).length} pezzi, ${Math.round(statSync(OUT + p.file).size / 1024)} KB`); } }
  const keep = new Set([...out.atlas, ...Object.keys(out.t).map(n => n + '.webp')]); for (const f of readdirSync(OUT)) if (!keep.has(f)) unlinkSync(OUT + f); // i fogli di una versione precedente non servono più
  console.log(`  ${dir}: ${Math.round([...keep].reduce((a, f) => a + statSync(OUT + f).size, 0) / 1024)} KB in ${keep.size} file`); return out;
}
