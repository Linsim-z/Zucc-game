/**
 * PROVA GENERALE — apre il gioco costruito (dist/) in un browser vero e lo gioca da solo, in circa un minuto.
 *
 *   npm run build && npm test
 *
 * Serve Playwright, che non è fra le dipendenze per non appesantire l'installazione:
 *   npm i --no-save playwright && npx playwright install chromium
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url)), require = createRequire(import.meta.url);
if (!existsSync(join(DIST, 'index.html'))) { console.error('Manca dist/: prima lancia "npm run build".'); process.exit(2); }
let chromium; try { ({ chromium } = require('playwright')); } catch { console.error('Playwright non è installato. Per provare:\n  npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer((q, r) => { const f = join(DIST, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')), p = existsSync(f) && statSync(f).isDirectory() ? join(f, 'index.html') : f; if (!existsSync(p)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const URL0 = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0, good = 0; const check = (ok, msg, extra = '') => { ok ? good++ : bad++; console.log(ok ? '  ok ' : '  NO ', msg, ok ? '' : extra); };

/** apre una pagina ferma: il tempo lo fa scorrere la prova, così il risultato non dipende dalla velocità del computer */
async function open(query, size = { width: 640, height: 360 }) {
  const page = await browser.newPage({ viewport: size }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('requestfailed', r => errors.push('non caricato: ' + r.url()));
  await page.goto(`${URL0}?manual&q=.3&${query}`); await page.waitForFunction(() => window.__game?.scene, null, { timeout: 40000 });
  await page.evaluate(() => { const g = window.__game; window.run = async (s) => { for (let t = 0; t < s; t += 1 / 60) { g.tick(1 / 60); for (let i = 0; i < 4; i++) await null; if (Math.random() < .1) await new Promise(r => setTimeout(r)); } }; window.tap = async b => { g.input.simulate(b, true); await run(1 / 60); g.input.simulate(b, false); await run(1 / 60); }; });
  return { page, errors };
}

const HEROES = ['tacmar', 'sarluc', 'bardal', 'madste', 'capfra', 'cicgiu', 'linsim', 'becale', 'benmir', 'fraiva'];
async function moves(id) {
  const { page, errors } = await open('scene=hub&id=' + id);
  const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, m = s.me, I = g.input, seen = new Set(), out = {}; const go = async t => { for (let i = 0; i < t * 60; i++) { await run(1 / 60); seen.add(m.state); if (![m.x, m.y, m.vx, m.vy].every(Number.isFinite)) out.nan = true; } }; await go(.4);
    const x0 = m.x; I.simulate('right', true); await go(.8); out.right = m.x - x0; I.simulate('right', false); await go(.3); I.simulate('left', true); await go(.5); I.simulate('left', false); out.facing = m.facing; await go(.4);
    // doppio salto a piena altezza, poi scatto, poi accucciata
    const jump = async (x, y) => { m.setPos(x, y); await go(.3); let top = m.y; I.simulate('jump', true); for (let i = 0; i < 60; i++) { await go(1 / 60); top = Math.min(top, m.y); if (m.vy > -40 && i > 5) break; } I.simulate('jump', false); await go(1 / 60); I.simulate('jump', true); for (let i = 0; i < 70; i++) { await go(1 / 60); top = Math.min(top, m.y); } I.simulate('jump', false); await go(.7); return [y - top, m.y]; };
    const a = await jump(2790, 880); out.height = Math.round(a[0]); out.lockers = a[1]; out.coffee = (await jump(2230, 880))[1]; out.chandelier = (await jump(3940, 512))[1];
    I.simulate('down', true); await go(.1); await tap('jump'); I.simulate('down', false); await go(.5); out.dropped = m.y; m.setPos(4300, 880); await go(.3); const x1 = m.x; await tap('dash'); await go(.4); out.dash = Math.abs(m.x - x1); m.playFlair(); await go(.5); out.states = [...seen]; return out;
  });
  const want = ['idle', 'run', 'air', 'djump', 'dash', 'land', 'crouch', 'flair'];
  check(!errors.length && !r.nan && r.right > 200 && r.facing === -1 && r.dash > 120 && want.every(w => r.states.includes(w)) && r.height > 340 && r.lockers === 576 && r.coffee === 548 && r.chandelier === 330 && r.dropped === 512, `${id}: corre, salta, risalta (${r.height} px), scatta, scende e arriva sui ripiani`, JSON.stringify({ errors, ...r })); await page.close();
}
async function menu() {
  const { page, errors } = await open(''); const r = await page.evaluate(async () => { const g = window.__game, out = {}; await run(.5); out.title = g.scene.stateName; await tap('ok'); await run(1.6); out.select = g.scene.stateName; const a = []; for (let i = 0; i < 10; i++) { a.push(g.scene.current.id); await tap('right'); await run(.4); } out.all = new Set(a).size; out.loop = g.scene.current.id === a[0]; const id = g.scene.current.id; await tap('ok'); for (let i = 0; i < 60 && g.scene?.name !== 'hub'; i++) { await run(.1); await new Promise(r => setTimeout(r, 30)); } await run(1.5); out.hub = g.scene?.name === 'hub' && g.scene.info.free; out.same = g.scene?.snapshot().id === id; return out; });
  check(!errors.length && r.title === 'title' && r.select === 'select', 'titolo e selezione si aprono', JSON.stringify({ errors, ...r })); check(r.all === 10 && r.loop, 'nel menu si scorrono tutti e dieci', JSON.stringify(r)); check(r.hub && r.same, 'dopo il timbro si arriva in atrio con chi si è scelto', JSON.stringify(r)); await page.close();
}
async function hub() {
  const { page, errors } = await open('scene=hub&id=linsim'); const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, m = s.me, out = {}; await run(.6); for (const [k, x] of [['portone', 300], ['timbratrice', 690], ['bacheca', 1040], ['portineria', 1500], ['caffe', 2230], ['server', 3940]]) { m.setPos(x, 880); await run(.4); const near = s.info.near; await tap('use'); await run(.3); const talk = s.info.talk; for (let i = 0; i < 24 && s.info.talk; i++) { await tap('ok'); await run(.1); } out[k] = near === k && talk && !s.info.talk; }
    await run(.4); await tap('pause'); await run(.3); const x = m.x; g.input.simulate('right', true); await run(.4); g.input.simulate('right', false); out.pausa = m.x === x && !s.info.free; await tap('pause'); await run(.4); out.riprende = s.info.free;
    m.setPos(4780, 834); await run(.5); out.vicino = s.info.near; await tap('use'); let top = 0; for (let i = 0; i < 170 && !(i > 20 && s.info.free); i++) { await run(.1); top = Math.max(top, s.info.floor); } out.piano = top; out.torna = s.info.free && s.info.floor === 0 && m.y === 834; m.setPos(2790, 880); await run(.4); await tap('use'); for (let i = 0; i < 60 && g.scene?.name !== 'select'; i++) { await run(.1); await new Promise(r => setTimeout(r, 30)); } out.armadietti = g.scene?.name === 'select'; return out; });
  const talk = ['portone', 'timbratrice', 'bacheca', 'portineria', 'caffe', 'server']; check(!errors.length && talk.every(k => r[k]), 'atrio: si parla e si legge dappertutto', JSON.stringify({ errors, ...r })); check(r.pausa && r.riprende, 'atrio: la pausa ferma il gioco e si riprende', JSON.stringify(r)); check(r.vicino === 'ascensore' && r.piano > .99 && r.torna, "atrio: l'ascensore sale al piano 1 e torna", JSON.stringify(r)); check(r.armadietti, 'atrio: dagli armadietti si cambia personaggio', JSON.stringify(r)); await page.close();
}
async function sizes() {
  for (const [w, h] of [[390, 844], [844, 390], [720, 900], [2560, 1080]]) { const { page, errors } = await open('scene=hub&id=benmir', { width: w, height: h }); const ok = await page.evaluate(async () => { await run(.3); const g = window.__game; g.app.render(); return g.W * g.scale <= innerWidth + 1 && 1080 * g.scale <= innerHeight + 1; }); check(ok && !errors.length, `si adatta a ${w}×${h}`, errors.join(' | ')); await page.close(); }
}
const t0 = Date.now(), half = [HEROES.slice(0, 5), HEROES.slice(5)];
await Promise.all([menu(), hub(), sizes(), ...half.map(async l => { for (const id of l) await moves(id); })].map(p => p.catch(e => check(false, 'la prova si è interrotta', e.message))));
await browser.close(); server.close(); console.log(`\n${good} riuscite, ${bad} fallite, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
