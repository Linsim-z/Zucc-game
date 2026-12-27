/**
 * FOTOGRAFIE DELLE CREATURE VIVE. Quelle montate dal gioco non hanno un disegno intero: per le miniature dell'indice si mettono
 * in posa e si fotografano con la macchina del bestiario (tools/bestiario/film.mjs: chi si mette in posa e come sta scritto lì).
 * Le salva in art/scatti/<id>.webp; poi `npm run art:bestiary thumbs`.
 *
 *   node tools/art/shots.mjs            tutte quelle che hanno una pagina viva
 *   node tools/art/shots.mjs cv tabs    solo queste
 *   node tools/art/shots.mjs --pagine <cartella> [scala]   la pagina intera (652 × 894), per comporre i disegni attorno
 *
 * Serve Playwright, come per le prove (vedi tests/run.mjs).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { crew, studio } from '../bestiario/film.mjs';
import { ROOT } from './pack.mjs';

let args = process.argv.slice(2), dir = null, k = .72; const at = args.indexOf('--pagine'); if (at >= 0) { dir = args[at + 1]; k = Number(args[at + 2]) || 2; args = args.filter((a, i) => i < at || (i > at + 1 && !Number(a))); }
const known = [...readFileSync(ROOT + 'src/ui/live.acts.ts', 'utf8').matchAll(/^  \*([a-z]+)\(S/gm)].map(m => m[1]), ids = args.length ? args : known, OUT = dir ?? ROOT + 'art/scatti/'; mkdirSync(OUT, { recursive: true });
const S = await studio(); let bytes = 0;
await crew(ids, async id => {
  const png = await S.sheet(id, k, !dir); if (dir) { writeFileSync(`${OUT}/${id}.png`, png); return; }
  // si ritaglia tutto quello che è vuoto attorno
  const im = await loadImage(png), c = createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 14) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, o = createCanvas(w, h), q = o.getContext('2d'); q.drawImage(c, -x0, -y0);
  // l'ombra a terra è più larga del ritaglio: sfuma ai lati, invece di finire con un taglio
  const e = q.getImageData(0, 0, w, h), F = 26; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3, u = Math.min(x, w - 1 - x) / F; if (u < 1 && e.data[i] < 130) e.data[i] *= u * u * (3 - 2 * u); } q.putImageData(e, 0, 0); const b = o.toBuffer('image/webp', 88); bytes += b.length; writeFileSync(`${OUT}${id}.webp`, b);
}); await S.close(); console.log(`  ${ids.length} creature in ${OUT}${bytes ? `, ${Math.round(bytes / 1024)} KB` : ''}`);
