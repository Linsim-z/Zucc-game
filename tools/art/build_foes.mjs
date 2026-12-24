/** CHI ABITA I PIANI: disegna i pezzi smontabili dei nemici e li imballa in public/assets/foes/. Come si muovono lo decide src/foes/ */
import { readFileSync, writeFileSync } from 'node:fs';
import { ROOT, build } from './pack.mjs';
import * as F from './kit/folk.mjs';

/** tre teste (di fronte, a metà, di tre quarti) per ogni espressione, tre busti, una manica e una gamba */
const TURN = [0, .5, 1], MOODS = ['numb', 'yell', 'ouch', 'doze', 'flat', 'awake'];
export const CAST = {
  tuft: { head: { hair: 'tuft' }, body: { c: '#474453', badge: 1, cobweb: 1 }, legs: '#38343f' },
  bald: { head: { hair: 'bald', specs: 1, iris: '#8a8f5a' }, body: { c: '#5c4a40', tie: '#46606a', shirt: '#cfc6b2' }, legs: '#3c3230' },
  bob: { head: { hair: 'bob', headset: 1, beard: 0, iris: '#6f8f8a' }, body: { c: '#6a3f4a', knit: 1, tie: 0, shirt: '#d9d0bd' }, legs: '#322c38' },
};
const person = (id, { head, body, legs }, moods = MOODS) => ({
  ...Object.fromEntries(TURN.flatMap((y, i) => moods.map((mood, j) => [`${id}-h${i}-${mood}`, () => F.head({ ...head, y, mood, seed: 3 + j })]))), ...Object.fromEntries(TURN.map((y, i) => [`${id}-t${i}`, () => F.torso({ ...body, y })])),
  [`${id}-arm`]: () => F.tube({ len: 186, w0: 66, w1: 50, c: body.c, cuff: 13 }), ...(legs ? { [`${id}-leg`]: () => F.tube({ len: 222, w0: 80, w1: 60, c: legs, cuff: 0, folds: 4, seed: 19 }) } : {}),
});
const JSN = ROOT + 'src/foes/art.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); } catch { /* prima volta */ }
const t0 = Date.now(), out = await build(import.meta.url, 'foes', {
  folk: { q: 86, pieces: { ...Object.assign({}, ...Object.entries(CAST).map(([id, c]) => person(id, c))), ...Object.fromEntries(['open', 'fist', 'flop', 'point'].map(k => ['hand-' + k, () => F.hand(k)])), mug: () => F.mugHand(), shoe: () => F.shoe(), shoeF: () => F.shoe(true), badge: () => F.badge(), memo: () => F.memo(), memo2: () => F.memo(['non', 'qui'], '#e0a48c'), memo3: () => F.memo(['chiamare', 'casa'], '#a9bd86'), keyboard: () => F.keyboard(), files: () => F.loadFiles(), tube: () => F.loadTube(), carton: () => F.loadBox(), paper0: () => F.leafPaper(0), paper1: () => F.leafPaper(1), paper2: () => F.leafPaper(2), ball: () => F.ballPaper(), bag: () => F.bag() } },
}, {}, old);
writeFileSync(JSN, JSON.stringify(out)); console.log('nemici', Date.now() - t0, 'ms');
