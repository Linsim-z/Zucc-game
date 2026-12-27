/**
 * REGISTRO DELLE PRESENZE: disegna il libro e le creature e li imballa in public/assets/bestiary/.
 * Ogni creatura ha un file suo, che il gioco scarica solo quando si arriva alla sua pagina.
 * Per rifarne una sola: node tools/art/build_bestiary.mjs printer thumbs
 * Chi si muove (le creature di src/ui/live.acts.ts) qui ha solo gli sfondi: kit/beasts-live.mjs.
 *
 * Una creatura può anche non avere codice: basta art/override/bestiary/<id>.png (figura intera, sfondo trasparente)
 * e una voce con lo stesso id in src/ui/registry.text.ts.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { loadImage } from '@napi-rs/canvas';
import { Sheet, createCanvas, free } from './brush.mjs';
import { ROOT, build, drawn } from './pack.mjs';
import { bare } from './kit/beast.mjs';
import * as UI from './kit/beasts-ui.mjs';
import * as THINGS from './kit/beasts-things.mjs';
import * as PEOPLE from './kit/beasts-people.mjs';
import * as L from './kit/ledger.mjs';
import { pages } from './kit/beasts-live.mjs';

const BEASTS = { card: UI.card, skeleton: UI.skeleton, chips: UI.chips, donut: UI.donut, dropdown: UI.dropdown, modal: UI.modal, toast: UI.toast, timeline: UI.timeline, priority: UI.priority, counter: UI.counter, printer: THINGS.printer, chair: THINGS.chair, postits: THINGS.postits, tangle: THINGS.tangle, shredder: THINGS.shredder, phone: THINGS.phone, binder: THINGS.binder, plant: THINGS.plant, numb: PEOPLE.numb, commuter: PEOPLE.commuter, stacker: PEOPLE.stacker, copies: PEOPLE.copies, contact: PEOPLE.contact, overtime: PEOPLE.overtime, holiday: PEOPLE.holiday, meeting: PEOPLE.meeting };
const many = (n, k, f) => Object.fromEntries(Array.from({ length: k }, (_, i) => [n + i, () => f(i)]));
const own = ROOT + 'art/override/bestiary/', FIXED = /^(t_.+|desk|cover|front|page[LRP]|frontis|blank|tab[LR]\d|role\d|fang\d|ico\d|seal|fresh|group\d|n_.+|flourish|ribbon|ring|moth\d|mug|keys|ink|rubber|specs|cards)$/;
/** una creatura disegnata da qualcuno: sta in piedi sulla riga di terra, grande quanto lo permette la pagina */
async function fromImage(n) { const im = await drawn('bestiary', n); if (!im) return null; const s = new Sheet([-345, -790, 345, 62], { scale: 1.5, warp: 0 }), k = Math.min(660 / im.width, 770 / im.height), w = im.width * k, h = im.height * k; s.g.imageSmoothingQuality = 'high'; s.g.drawImage(im, -w / 2, -h, w, h); s.hand = true; return s; }
for (const f of existsSync(own) ? readdirSync(own) : []) { const n = /^(.+)\.(png|webp)$/.exec(f)?.[1]; if (n && !BEASTS[n] && !FIXED.test(n)) BEASTS[n] = () => fromImage(n); }
/** miniatura per l'indice: solo la creatura, rimpicciolita a metà per volta così il tratto resta pulito */
const thumb = (n, make, w, h) => async () => { bare(true); const s = await fromImage(n) ?? await make(), t = s.trim(); bare(false); free(s.c); let c = t.c; const k = Math.min(w / (c.width / t.k), h / (c.height / t.k)), o = new Sheet([-w / 2, -h, w / 2, 2], { scale: 1.7, warp: 0 }), W = c.width / t.k * k, H = c.height / t.k * k; while (c.width > W * 3.4) { const n = createCanvas(Math.ceil(c.width / 2), Math.ceil(c.height / 2)), g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; } o.g.imageSmoothingQuality = 'high'; o.g.drawImage(c, -W / 2, -H, W, H); return o; };
/** le creature vive si fotografano nel gioco (tools/art/shots.mjs): da lì vengono le miniature */
const LIVE = Object.keys(pages).map(n => [n, async () => { const im = await loadImage(ROOT + `art/scatti/${n}.webp`), s = new Sheet([0, -im.height, im.width, 0], { scale: 1, warp: 0 }); s.g.drawImage(im, 0, -im.height); return s; }]);
const JSN = ROOT + 'src/ui/registry.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); } catch { /* prima volta */ }
const t0 = Date.now(), out = await build(import.meta.url, 'bestiary', {
  desk: { q: 86, pieces: { desk: () => L.desk() } },
  book: { q: 88, pieces: { cover: () => L.cover(), front: () => L.front(), pageL: () => L.page(-1), pageR: () => L.page(1), pageP: () => L.page(1, false, 509) } },
  bits: { q: 84, pieces: { frontis: () => L.frontis(), blank: () => L.blank(), ...many('tabR', L.FAMS.length, i => L.tab(i)), ...many('tabL', L.FAMS.length, i => L.tab(i, -1)), ...many('role', L.ROLES.length, i => L.role(i)), fang0: () => L.fang(false), fang1: () => L.fang(true), ...many('ico', 3, i => L.ico(i)), seal: () => L.seal(), fresh: () => L.fresh(), flourish: () => L.flourish(), ribbon: () => L.ribbon(), ring: () => L.ring(), ...many('moth', 3, i => L.moth(i)), mug: () => L.dMug(), keys: () => L.dKeys(), ink: () => L.dInk(), rubber: () => L.dStamp(), specs: () => L.dSpecs(), cards: () => L.dCards() } },
  groups: { q: 80, pieces: many('group', 4, i => L.group(i)) },
  thumbs: { q: 86, pieces: Object.fromEntries([...Object.entries(BEASTS), ...LIVE].map(([n, f]) => ['t_' + n, thumb(n, f, n === 'counter' ? 290 : 142, n === 'counter' ? 138 : 120)])) },
  ...Object.fromEntries(Object.entries(BEASTS).map(([n, f]) => [n, { q: 80, pieces: { [n]: () => f() } }])),
  // le creature vive le muove il gioco: qui c'è solo quello che hanno attorno
  ...Object.fromEntries(Object.entries(pages).map(([n, pieces]) => [n, { q: 78, pieces }])),
}, {}, old);
writeFileSync(JSN, JSON.stringify(out)); console.log('registro', Date.now() - t0, 'ms');
