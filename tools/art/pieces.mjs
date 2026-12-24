/**
 * PEZZI: ritaglia dai fogli del gioco i singoli disegni, un PNG trasparente ciascuno, per ritoccarli o ridisegnarci sopra.
 *
 *   npm run art:pieces hub             tutti i pezzi dell'atrio, in art/parts/hub/
 *   npm run art:pieces hub coffee      solo la macchina del caffè
 *   npm run art:pieces hub elenco      i nomi e le misure, senza esportare niente
 *
 * Il file ritoccato si salva con lo stesso nome in art/override/hub/ e si rilancia npm run art:hub (vedi docs/IMMAGINI.md).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createCanvas, loadImage } from './brush.mjs';
import { ROOT } from './pack.mjs';

const DATA = { hub: 'src/scenes/hub.generated.json', gym: 'src/scenes/gym.generated.json', openspace: 'src/scenes/floor1.generated.json', foes: 'src/foes/art.generated.json', select: 'src/scenes/select.generated.json', bestiary: 'src/ui/registry.generated.json' };
const [dir, ...names] = process.argv.slice(2);
if (!DATA[dir]) { console.error('Quale cartella? ' + Object.keys(DATA).join(', ')); process.exit(1); }
const d = JSON.parse(readFileSync(ROOT + DATA[dir], 'utf8')), IN = `${ROOT}public/assets/${dir}/`, OUT = `${ROOT}art/parts/${dir}/`, strips = { ...d.t, ...d.u };
const all = [...Object.keys(d.f), ...Object.keys(strips)];
if (names[0] === 'elenco') { for (const n of all) { const [w, h] = d.f[n] ? d.f[n].slice(3) : strips[n]; console.log(`  ${n.padEnd(14)}${w}×${h}`); } process.exit(0); }
const want = names.length ? names : all, wrong = want.filter(n => !all.includes(n));
if (wrong.length) { console.error(`Non esiste: ${wrong.join(', ')}. I nomi giusti: npm run art:pieces ${dir} elenco`); process.exit(1); }
mkdirSync(OUT, { recursive: true }); const sheets = new Map();
const open = async f => { if (!sheets.has(f)) sheets.set(f, await loadImage(IN + f)); return sheets.get(f); };
for (const n of want) {
  const own = ['png', 'webp'].map(e => `${ROOT}art/override/${dir}/${n}.${e}`).find(existsSync), v = d.f[n]; let im, x = 0, y = 0, w, h;
  if (v) { im = await open(d.atlas[v[0]]); [, x, y, w, h] = v; } else { im = await open(n + '.webp'); w = im.width; h = im.height; }
  const c = createCanvas(w, h); c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, w, h); writeFileSync(`${OUT}${n}.png`, await c.encode('png')); console.log(`  art/parts/${dir}/${n}.png  ${w}×${h}${own ? '  (è già un originale fatto a mano)' : ''}`);
}
