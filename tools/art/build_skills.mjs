/**
 * Dipinge i pezzi delle abilità (libro pop-up, palmo gigante, lucchetto…) e i manichini della sala formazione.
 *   npm run art:skills            tutto
 *   npm run art:skills -- foe     solo un foglio
 *
 * Ogni file di tools/art/skills/ esporta una tabella  nome: [w, h, ax, ay, disegno(k, ax, ay), scala?]
 * dove (ax, ay) è il punto che nel gioco finisce sulla posizione dell'oggetto. I pezzi di un foglio vengono
 * impacchettati in una sola immagine; le misure finiscono in src/characters/skills/art.generated.json.
 * Un disegno proprio in art/override/skills/<foglio>-<nome>.png prende il posto di quello generato.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GlobalFonts, createCanvas, loadImage } from '@napi-rs/canvas';
import { Ink } from './ink.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = ROOT + 'public/assets/skills/', META = ROOT + 'src/characters/skills/art.generated.json', DIR = ROOT + 'tools/art/skills/';
for (const [f, n] of [['barlow-condensed/files/barlow-condensed-latin-500-italic', 'Barlow Condensed'], ['barlow-condensed/files/barlow-condensed-latin-600-normal', 'Barlow Condensed'], ['barlow-condensed/files/barlow-condensed-latin-700-normal', 'Barlow Condensed'], ['grenze-gotisch/files/grenze-gotisch-latin-600-normal', 'Grenze Gotisch']]) GlobalFonts.registerFromPath(`${ROOT}node_modules/@fontsource/${f}.woff2`, n);
const only = process.argv.slice(2).filter(a => !a.startsWith('-')); mkdirSync(OUT, { recursive: true });
let meta = {}; try { meta = JSON.parse(readFileSync(META, 'utf8')); } catch { /* prima volta */ }

/** riduce al contenuto: niente bordi vuoti nel foglio */
function trim(c) {
  const { width: W, height: H } = c, d = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? [0, 0, 1, 1] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
for (const f of readdirSync(DIR).filter(f => f.endsWith('.mjs')).sort()) {
  const id = f.replace('.mjs', ''); if (only.length && !only.includes(id)) continue; const t = Date.now(), { default: table } = await import(DIR + f), items = [];
  for (const [name, [w, h, ax, ay, draw, scale = 1.5]] of Object.entries(table)) {
    const k = new Ink(w, h, { scale, seed: 41 }); const mine = ['png', 'webp', 'jpg'].map(e => `${ROOT}art/override/skills/${id}-${name}.${e}`).find(p => existsSync(p));
    if (mine) { const im = await loadImage(mine); k.g.drawImage(im, 0, 0, w, h); } else draw(k, ax, ay);
    const [x, y, cw, ch] = trim(k.c); items.push({ name, c: k.c, x, y, w: cw, h: ch, ax: ax * scale - x, ay: ay * scale - y, s: scale });
  }
  // impacchetta a ripiani, dal più alto al più basso; larghezza scelta per restare vicino al quadrato
  items.sort((a, b) => b.h - a.h); const P = 3, area = items.reduce((s, i) => s + (i.w + P) * (i.h + P), 0), W = Math.min(2048, Math.max(Math.ceil(Math.sqrt(area) * 1.12), ...items.map(i => i.w + P * 2))); let x = P, y = P, row = 0;
  for (const i of items) { if (x + i.w + P > W) { x = P; y += row + P; row = 0; } i.X = x; i.Y = y; x += i.w + P; row = Math.max(row, i.h); }
  const H = y + row + P, c = createCanvas(W, H), g = c.getContext('2d'); for (const i of items) g.drawImage(i.c, i.x, i.y, i.w, i.h, i.X, i.Y, i.w, i.h);
  const buf = await c.encode('webp', 90); writeFileSync(`${OUT}${id}.webp`, buf); const R = v => Math.round(v * 10) / 10;
  meta[id] = Object.fromEntries(items.sort((a, b) => a.name < b.name ? -1 : 1).map(i => [i.name, [i.X, i.Y, i.w, i.h, R(i.ax), R(i.ay), i.s]]));
  console.log(`${id}: ${items.length} pezzi, ${W}×${H}, ${Math.round(buf.length / 1024)} KB, ${Date.now() - t} ms${H > 4096 ? '  ATTENZIONE: più alto di 4096' : ''}`);
}
writeFileSync(META, '{\n' + Object.keys(meta).sort().map(k => `  "${k}": ${JSON.stringify(meta[k])}`).join(',\n') + '\n}\n');
