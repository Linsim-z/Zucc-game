/**
 * FOTOGRAFIE DELLE CREATURE VIVE. Quelle montate dal gioco non hanno un disegno intero: per le miniature dell'indice si mettono
 * in posa e si fotografano. Apre da solo /dev/leaf.html, le scatta e le salva in art/scatti/<id>.webp; poi `npm run art:bestiary thumbs`.
 *
 *   node tools/art/shots.mjs            tutte quelle che hanno una pagina viva
 *   node tools/art/shots.mjs cv tabs    solo queste
 *   node tools/art/shots.mjs --pagine <cartella> [scala]   la pagina intera (652 × 894), per comporre i disegni attorno e per il PDF
 *
 * Serve Playwright, come per le prove (vedi tests/run.mjs).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { createServer } from 'vite';
import { ROOT } from './pack.mjs';

/** chi non si riconosce da ferma si mette in posa: che cosa fare, e quando scattare */
const POSE = { deadline: [f => { f.days = 0; f.show(); f.begin('oggi'); }, f => f.mode === 'secca', 1.1] };
let args = process.argv.slice(2), dir = null, k = .72; const at = args.indexOf('--pagine'); if (at >= 0) { dir = args[at + 1]; k = Number(args[at + 2]) || 2; args = args.filter((a, i) => i < at || (i > at + 1 && !Number(a))); }
const known = [...readFileSync(ROOT + 'src/ui/live.acts.ts', 'utf8').matchAll(/^  \*([a-z]+)\(S/gm)].map(m => m[1]), ids = args.length ? args : known, OUT = dir ?? ROOT + 'art/scatti/'; mkdirSync(OUT, { recursive: true });
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { console.error('Playwright non è installato: npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } }); await server.listen(); const base = server.resolvedUrls.local[0], browser = await pw.chromium.launch(), todo = [...ids]; let bytes = 0;
const one = async id => {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1080 } }); p.on('pageerror', e => console.error(id, String(e).slice(0, 300))); await p.goto(`${base}dev/leaf.html?id=${id}&manual&q=.3`); await p.waitForFunction(() => window.leaf?.live && window.__game?.scene, null, { timeout: 40000, polling: 60 });
  const url = await p.evaluate(async ([id, k, pose]) => { const g = window.__game, run = t => { for (let i = 0; i < t * 60; i++) g.tick(1 / 60); }; await window.leaf.show(id, false); run(2.6); if (pose) { const f = window.leaf.live.f; (0, eval)('(' + pose[0] + ')')(f); const ok = (0, eval)('(' + pose[1] + ')'); for (let i = 0; i < 900 && !ok(f); i++) g.tick(1 / 60); run(pose[2]); } return window.leaf.photo(k); }, [id, k, !dir && POSE[id] ? [String(POSE[id][0]), String(POSE[id][1]), POSE[id][2]] : null]); await p.close();
  const im = await loadImage(Buffer.from(url.split(',')[1], 'base64')), c = createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); if (dir) { writeFileSync(`${OUT}/${id}.png`, c.toBuffer('image/png')); return; }
  // si ritaglia tutto quello che è vuoto attorno
  const d = g.getImageData(0, 0, im.width, im.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 14) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = createCanvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); const b = o.toBuffer('image/webp', 88); bytes += b.length; writeFileSync(`${OUT}${id}.webp`, b);
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const id = todo.shift(); try { await one(id); } catch (e) { console.error(id, 'non riuscita:', String(e).slice(0, 300)); process.exitCode = 1; } } }));
await browser.close(); await server.close(); console.log(`  ${ids.length} creature in ${OUT}${bytes ? `, ${Math.round(bytes / 1024)} KB` : ''}`);
