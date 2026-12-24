/** Quello che serve a tutte le prove: un piccolo server per dist/ e un browser vero senza finestra. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url)), require = createRequire(import.meta.url);
if (!existsSync(join(DIST, 'index.html'))) { console.error('Manca dist/: prima lancia "npm run build".'); process.exit(2); }
let pw; try { pw = require('playwright'); } catch { console.error('Playwright non è installato. Per provare:\n  npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer((q, r) => { const f = join(DIST, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')), p = existsSync(f) && statSync(f).isDirectory() ? join(f, 'index.html') : f; if (!existsSync(p)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));

export const chromium = pw.chromium;
export const URL0 = `http://127.0.0.1:${server.address().port}/`;
export const HEROES = ['tacmar', 'sarluc', 'bardal', 'madste', 'capfra', 'cicgiu', 'linsim', 'becale', 'benmir', 'fraiva'];
export const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** una pagina in cui anche il caso è sempre lo stesso: due prove uguali danno lo stesso risultato */
export async function fair(viewport, seed = 1) { const page = await browser.newPage({ viewport }); await page.addInitScript(n => { let q = n * 7919 + 1; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; }, seed); return page; }
export async function close(code) { await browser.close(); server.close(); process.exit(code); }
