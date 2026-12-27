/**
 * LA MACCHINA FOTOGRAFICA DEL BESTIARIO. Apre da sola /dev/leaf.html, fa recitare a ogni creatura la scenetta che si vede nel
 * Registro (src/ui/live.acts.ts) e la fotografa negli istanti chiesti. Il caso è fisso: la stessa scenetta viene sempre uguale.
 * Gli istanti si scrivono come [didascalia, secondi]: «mezzo secondo dopo la terza didascalia», così reggono ai ritocchi.
 * Serve Playwright, come per le prove (vedi tests/run.mjs).
 */
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { ROOT } from '../art/pack.mjs';

/** la pagina viva, in unità del libro: sinistra, alto, larghezza, altezza; l'origine è il punto di terra al centro */
export const AREA = [-326, -790, 652, 852];
/** chi non si riconosce da ferma si mette in posa per la miniatura: che cosa fare, quando è pronta, quanto aspettare ancora */
export const POSE = { deadline: [f => { window.leaf.live.fr.z = 1.9; f.days = 0; f.show(); f.begin('oggi'); }, f => f.mode === 'secca', 1.1] };

/** quello che gira nella pagina */
const inPage = AREA => {
  let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const tick = n => { for (let i = 0; i < n; i++) window.__game.tick(1 / 60); };
  /** fa andare la scenetta e chiama `each(t, pagina, didascalie)` a ogni sessantesimo; se torna `false` si ferma */
  const run = async (id, loop, each) => {
    s = 7; await window.leaf.show(id, loop); const L = window.leaf.live, caps = [], say = L.cap.bind(L); let t = 0; L.cap = (w = '') => { if (w) caps.push([t, w]); say(w); };
    for (let i = 0; i < 60 * 75; i++) { tick(1); t = (i + 1) / 60; if (each(t, L, caps) === false) break; if (i % 30 === 29) await new Promise(r => setTimeout(r)); } return { caps, T: t };
  };
  /** un rettangolo della pagina su fondo trasparente, `k` pixel per unità */
  const shoot = (L, area, k) => window.leaf.shot(L.c, area, k);
  /** parole e fumetti che stanno già svanendo: in una foto ferma sembrano macchie, meglio senza. Torna come rimetterli */
  const hush = L => { const off = []; (function walk(c) { for (const o of c.children) { if (o.text !== undefined && c.visible && c.alpha * o.alpha < .82) { c.visible = false; off.push(c); return; } walk(o); } })(L.A.world); return () => { for (const c of off) c.visible = true; }; };
  /** dove c'è disegno davvero (non le ombre): [sinistra, alto, destra, basso] in unità */
  const bounds = (c, k) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, o.width, o.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < o.height; y++) for (let x = 0; x < o.width; x++, i += 4) if (d[i] > 80) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? [-60, -200, 60, 0] : [AREA[0] + x0 / k, AREA[1] + y0 / k, AREA[0] + x1 / k, AREA[1] + y1 / k]; };
  /** la pagina senza didascalia. Il velo scuro di certe mosse resta nella foto, ma non conta come disegno */
  const snap = (L, k) => { const back = hush(L), veil = L.A.veil, dark = veil.visible && veil.alpha > .02; L.words.visible = false; veil.visible = false; let c = shoot(L, AREA, k); const box = bounds(c, k); veil.visible = true; if (dark) c = shoot(L, AREA, k); L.words.visible = true; back(); return { box, dark, z: L.cam.z, up: L.cam.y, at: L.f.c?.destroyed ? null : (L.f.x - L.cam.x) * L.cam.z, url: c.toDataURL('image/png') }; };
  /** senza una scelta fatta a mano: un istante per didascalia, e i tratti più lunghi ne danno due */
  const guess = ({ caps, T }) => { const g = caps.map(([t, w], i) => ({ i, w, d: (caps[i + 1]?.[0] ?? T) - t, at: [.45] })); while (g.length && g.reduce((n, c) => n + c.at.length, 0) < 6) { const c = g.reduce((a, b) => a.d / a.at.length >= b.d / b.at.length ? a : b); c.at = c.at.length === 1 ? [.25, .7] : [.2, .5, .8]; } return g.flatMap(c => c.at.map((u, j) => [c.i, Math.min(c.d - .05, u * Math.min(c.d, 4)), j ? '…' : c.w])).slice(0, 6); };
  /** da ferma, in primo piano e a occhi aperti; con `pose` fa prima la sua mossa. Torna la pagina */
  const still = async (id, pose) => {
    await run(id, false, t => t < 2.6 || (t < 5 && !window.leaf.awake())); const L = window.leaf.live; if (!pose) return L;
    const ok = (0, eval)('(' + pose[1] + ')'); (0, eval)('(' + pose[0] + ')')(L.f); for (let i = 0; i < 900 && !ok(L.f); i++) tick(1); tick(Math.round(pose[2] * 60)); for (let i = 0; i < 90 && !window.leaf.awake(); i++) tick(1); return L;
  };
  /** ritratto da vicino, figura intera per la fila, e le vignette */
  const roll = async (id, picks, pose, k) => {
    const out = { still: snap(await still(id), k) }; if (pose) out.whole = snap(await still(id, pose), k);
    picks ??= guess(await run(id, true, (t, L) => !!L.it || t < 3)); out.frames = []; const left = picks.map((p, i) => [i, ...p]);
    const { caps } = await run(id, true, (t, L, caps) => { for (const p of [...left]) { const [i, n, dt, say] = p; if (caps[n] && t - caps[n][0] >= dt - 1e-6) { out.frames[i] = { ...snap(L, k), say }; left.splice(left.indexOf(p), 1); } } return left.length > 0 && (!!L.it || t < 3); });
    out.lost = left.map(p => `vignetta ${p[0] + 1}: didascalia ${p[1]} + ${p[2]} s`); out.caps = caps.map(c => c[1]); return out;
  };
  /** l'omino rosso da solo, in posa: fermo, di corsa, in salto, che picchia, che lancia. L'origine sono i piedi */
  const man = (pose, k) => {
    const m = new (window.leaf.live.me.constructor)(), step = t => { for (let i = 0; i < t * 60; i++) { m.step(1 / 60, null, [-9e5, 9e5]); m.draw(1 / 60, false); } }; m.goal = m.x; step(.5);
    if (pose === 'corre') { m.goal = m.x + 9e4; step(.86); } if (pose === 'salta') { m.goal = m.x + 9e4; step(.4); m.jump(); step(.22); } if (pose === 'colpisce') { m.swing(); step(.1); } if (pose === 'lancia') { m.throw(); step(.1); } if (pose === 'guarda') { m.eyes = m.x - 400; step(.4); }
    return window.leaf.shot(m.view, [-100, -240, 200, 260], k).toDataURL('image/png');
  };
  window.film = { run, still, shoot, snap, roll, man };
};

const spell = id => POSE[id] ? [String(POSE[id][0]), String(POSE[id][1]), POSE[id][2]] : null;

export async function studio(q = .3) {
  let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { console.error('Playwright non è installato: npm i --no-save playwright && npx playwright install chromium'); process.exit(2); }
  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } }); await server.listen(); const base = server.resolvedUrls.local[0], browser = await pw.chromium.launch();
  return {
    browser, base, /** un modulo TypeScript del gioco, letto da Node */ load: f => server.ssrLoadModule(f),
    /** una pagina pronta con la creatura `id` */
    async open(id) { const p = await browser.newPage({ viewport: { width: 1440, height: 1080 } }); p.on('pageerror', e => console.error(id, String(e).slice(0, 300))); await p.addInitScript(inPage, AREA); await p.goto(`${base}dev/leaf.html?id=${id}&manual&q=${q}`); await p.waitForFunction(() => window.leaf?.live && window.__game?.scene, null, { timeout: 40000 }); return p; },
    /** tutte le foto che servono al PDF per una creatura; `k` pixel per unità */
    async roll(id, picks, k = 1.5) { const p = await this.open(id), r = await p.evaluate(([id, picks, pose, k]) => window.film.roll(id, picks, pose, k), [id, picks ?? null, spell(id), k]); await p.close(); return r; },
    /** la pagina intera (652 × 894) con la creatura ferma; `posed` = in posa, se da ferma non si riconosce */
    async sheet(id, k, posed = true) { const p = await this.open(id), r = await p.evaluate(async ([id, pose, k]) => { await window.film.still(id, pose); return window.leaf.photo(k); }, [id, posed ? spell(id) : null, k]); await p.close(); return Buffer.from(r.split(',')[1], 'base64'); },
    /** l'omino rosso nelle pose chieste: area 200 × 260, piedi in (100, 240) */
    async men(poses, k = 3) { const p = await this.open('toggle'), r = await p.evaluate(([poses, k]) => poses.map(q => window.film.man(q, k)), [poses, k]); await p.close(); return Object.fromEntries(poses.map((q, i) => [q, r[i]])); },
    /** il pallino rosso con un numero a scelta */
    async dot(n) { const p = await this.open('badge'), r = await p.evaluate(async n => { await window.film.run('badge', false, t => t < 1); const L = window.leaf.live; L.fr.still = f => { f.num = n; }; for (let i = 0; i < 90; i++) window.__game.tick(1 / 60); return window.film.snap(L, 3); }, n); await p.close(); return r; },
    async close() { await browser.close(); await server.close(); },
  };
}
/** fa girare `job` su tutti gli `ids`, tre alla volta */
export async function crew(ids, job, n = 3) { const todo = [...ids]; await Promise.all(Array.from({ length: n }, async () => { while (todo.length) { const id = todo.shift(); try { await job(id); } catch (e) { console.error(id, 'non riuscita:', String(e).slice(0, 400)); process.exitCode = 1; } } })); }

/** PROVINO: tutti gli istanti di una scenetta in un foglio, una riga per didascalia; il numero blu sono i secondi da scrivere in scatti.mjs */
export async function proof(S, id, step = .25) {
  const p = await S.open(id), url = await p.evaluate(async ([id, step]) => {
    const W = 176, H = 150, AR = [-326, -452, 652, 556], k = W / 652, rows = []; let row = null, next = 0;
    const res = await film.run(id, true, (t, L, caps) => {
      if (caps.length && (!row || row.n !== caps.length)) { row = { n: caps.length, s: caps.at(-1)[1], t: caps.at(-1)[0], im: [] }; rows.push(row); next = t; }
      if (row && t >= next - 1e-6) { next += step; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#d9cbb0'; g.fillRect(0, 0, W, H); g.drawImage(film.shoot(L, AR, k * 1.5), 0, 0, W, H); g.fillStyle = '#46669f'; g.font = 'bold 15px sans-serif'; g.fillText((t - row.t).toFixed(2), 4, 14); row.im.push(c); } return !!L.it || t < 3;
    });
    const cols = 11, lines = rows.reduce((n, r) => n + Math.ceil(r.im.length / cols), 0), o = document.createElement('canvas'); o.width = cols * (W + 2); o.height = lines * (H + 2) + rows.length * 20 + 26; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.fillStyle = '#000'; g.font = 'bold 20px sans-serif'; g.fillText(id + '  ' + res.T.toFixed(1) + ' s', 6, 20); let y = 26;
    rows.forEach((r, i) => { g.fillStyle = '#7a2c2a'; g.font = 'bold 16px sans-serif'; g.fillText(i + '  «' + r.s + '»', 6, y + 15); y += 20; r.im.forEach((c, j) => g.drawImage(c, (j % cols) * (W + 2), y + Math.floor(j / cols) * (H + 2))); y += Math.ceil(r.im.length / cols) * (H + 2); }); return o.toDataURL('image/png');
  }, [id, step]); await p.close(); return Buffer.from(url.split(',')[1], 'base64');
}
