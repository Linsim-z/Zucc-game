/** CHI ABITA I PIANI: disegna i pezzi smontabili dei nemici e li imballa in public/assets/foes/. Come si muovono lo decide src/foes/ */
import { readFileSync, writeFileSync } from 'node:fs';
import { ROOT, build } from './pack.mjs';
import * as F from './kit/folk.mjs';
import * as T from './kit/things.mjs';
import * as R from './kit/meeting.mjs';
import { kit } from './kit/crew.mjs';
import { groups as ui } from './kit/mob-ui.mjs';
import { groups as desk } from './kit/mob-desk.mjs';
import { groups as people } from './kit/mob-folk.mjs';
import { groups as legends } from './kit/mob-legend.mjs';

/** tre teste (di fronte, a metà, di tre quarti) per ogni espressione, tre busti, una manica e una gamba */
const TURN = [0, .5, 1], MOODS = ['numb', 'yell', 'ouch', 'doze', 'flat', 'awake'];
export const CAST = {
  tuft: { head: { hair: 'tuft' }, body: { c: '#474453', badge: 1, cobweb: 1 }, legs: '#38343f' },
  bald: { head: { hair: 'bald', specs: 1, iris: '#8a8f5a' }, body: { c: '#5c4a40', tie: '#46606a', shirt: '#cfc6b2' }, legs: '#3c3230' },
  bob: { head: { hair: 'bob', headset: 1, beard: 0, iris: '#6f8f8a' }, body: { c: '#6a3f4a', knit: 1, tie: 0, shirt: '#d9d0bd' }, legs: '#322c38' },
};
/** chi è rimasto nella riunione dal 2009: chi parla, chi presenta, chi dorme, e chi ha la videocamera spenta */
export const BOARD = {
  loud: { head: { hair: 'bowl', iris: '#6f8f9a' }, body: { c: '#5c4a40', tie: '#46669f' }, legs: '#3a322e', moods: ['flat', 'yell', 'ouch', 'awake'] },
  slides: { head: { hair: 'part', iris: '#8a8f5a' }, body: { c: '#3d4a5e', tie: '#7a2f36' }, legs: '#2c323e', moods: ['flat', 'yell', 'ouch', 'awake'] },
  nap: { head: { hair: 'short' }, body: { c: '#4c5a4a', tie: '#8a6a3c' }, legs: '#353c34', moods: ['doze', 'yell', 'ouch', 'awake'] },
};
const camera = { ...Object.fromEntries(TURN.flatMap((y, i) => ['flat', 'yell', 'ouch', 'awake'].map(mood => [`cam-h${i}-${mood}`, () => R.camHead({ y, mood })]))), ...Object.fromEntries([1, 2].flatMap(i => ['flat', 'yell', 'ouch', 'awake'].map(mood => [`cam-h${i}L-${mood}`, () => R.camHead({ y: -TURN[i], mood })]))), ...Object.fromEntries(TURN.map((y, i) => [`cam-t${i}`, () => F.torso({ c: '#6a3f4a', tie: '#46606a', y })])), 'cam-arm': () => F.tube({ len: 186, w0: 66, w1: 50, c: '#6a3f4a', cuff: 13 }), 'cam-leg': () => F.tube({ len: 222, w0: 80, w1: 60, c: '#322c38', cuff: 0, folds: 4, seed: 19 }) };
const person = (id, { head, body, legs }, moods = MOODS) => ({
  ...Object.fromEntries(TURN.flatMap((y, i) => moods.map((mood, j) => [`${id}-h${i}-${mood}`, () => F.head({ ...head, y, mood, seed: 3 + j })]))), ...Object.fromEntries(TURN.map((y, i) => [`${id}-t${i}`, () => F.torso({ ...body, y })])),
  [`${id}-arm`]: () => F.tube({ len: 186, w0: 66, w1: 50, c: body.c, cuff: 13 }), ...(legs ? { [`${id}-leg`]: () => F.tube({ len: 222, w0: 80, w1: 60, c: legs, cuff: 0, folds: 4, seed: 19 }) } : {}),
});
const JSN = ROOT + 'src/foes/art.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); } catch { /* prima volta */ }
const t0 = Date.now(), out = await build(import.meta.url, 'foes', {
  folk: { q: 86, pieces: { ...Object.assign({}, ...Object.entries(CAST).map(([id, c]) => person(id, c))), badge: () => F.badge(), memo: () => F.memo(), memo2: () => F.memo(['non', 'qui'], '#e0a48c'), memo3: () => F.memo(['chiamare', 'casa'], '#a9bd86'), keyboard: () => F.keyboard(), files: () => F.loadFiles(), tube: () => F.loadTube(), carton: () => F.loadBox() } },
  // quello che serve a chiunque abbia due mani e due piedi
  hands: { q: 86, pieces: { ...Object.fromEntries(['open', 'fist', 'flop', 'point'].map(k => ['hand-' + k, () => F.hand(k)])), mug: () => F.mugHand(), shoe: () => F.shoe(), shoeF: () => F.shoe(true), paper0: () => F.leafPaper(0), paper1: () => F.leafPaper(1), paper2: () => F.leafPaper(2), ball: () => F.ballPaper(), bag: () => F.bag() } },
  // la sedia si gira su se stessa: sedici lati, otto con la bocca aperta, otto da sedia qualunque
  chair: { q: 86, pieces: { 'chair-base': () => T.chairBase(), ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => ['chair-' + i, () => T.chair(i * 22.5)])), ...Object.fromEntries([1, 2, 3, 4, 12, 13, 14, 15].map(i => ['chairO-' + i, () => T.chair(i * 22.5, { open: 1 })])), ...Object.fromEntries([0, 2, 4, 6, 10, 12, 14].map(i => ['chairC-' + i, () => T.chair(i * 22.5, { calm: 1 })])) } },
  desk: { q: 86, pieces: { ...Object.fromEntries(TURN.flatMap((y, i) => ['calm', 'load', 'fire', 'ouch', 'off'].map(m => [`toast${i}-${m}`, () => T.toaster(y, m)]))), lever: () => T.lever(), ...Object.fromEntries([0, 1, 2].map(i => ['slice' + i, () => T.slice(i)])), ...Object.fromEntries(T.NOTES.flatMap((_, i) => [['wing' + i, () => T.wing(i)], ['wingL' + i, () => T.wing(i, 1)], ['stuck' + i, () => T.stuck(i, ['ieri', 'chi?', 'subito', 'firma', 'call'][i])]])), moth: () => T.moth(), corkboard: () => T.corkboard(),
    ...Object.fromEntries(TURN.flatMap((y, i) => ['grin', 'yell', 'panic', 'ouch', 'off'].map(m => [`alert${i}-${m}`, () => T.alert(y, m)]))), limbB: () => T.limbB(), clawB: () => T.clawB(), siren: () => T.siren(), sirenOff: () => T.siren(0), flagS: () => T.flagS(), p2: () => T.minor('P2', '#c98f3a'), p3: () => T.minor('P3', '#8c9a4a') } },
  // la Riunione ricorrente: chi ci sta seduto, e il tavolo
  board: { q: 86, pieces: { ...Object.assign({}, ...Object.entries(BOARD).map(([id, c]) => person(id, c, c.moods))), ...camera } },
  table: { q: 88, pieces: { 'mt-top': () => R.tableTop(), 'mt-jaw': () => R.tableJaw(), 'mt-fangs': () => R.tableFangs(), 'mt-maw': () => R.tableMaw(), 'mt-tongue': () => R.tableTongue(), 'mt-tongueL': () => R.tableTongue(219, 860, true), 'mt-eye': () => R.tableEye(), 'mt-pupil': () => R.tablePupil(), 'mt-lid': () => R.tableLid(.35), 'mt-shut': () => R.tableLid(1), 'mt-winceL': () => R.tableWince(-1), 'mt-winceR': () => R.tableWince(1), 'mt-leg': () => R.tableLeg(), 'mt-wheel': () => R.tableWheel(), 'mt-ring': () => R.tableRing(), 'mt-waist': () => R.waist(), mic0: () => R.mic(0), mic1: () => R.mic(1), 'mt-phone': () => R.spider(), 'mt-mugG': () => R.mugM('#c9bda9'), 'mt-mugR': () => R.mugM('#a8443a'), 'mt-jug': () => R.jug(), 'mt-minutes': () => R.minutes(), 'mt-cal0': () => R.calendar('OGNI LUN'), 'mt-cal1': () => R.calendar('ANCORA'), 'mt-foryou': () => R.forYou(),
    ...Object.fromEntries(['PARLA', 'PRESENTA', 'NON C’È', 'DORME'].map((t, i) => ['mt-name' + i, () => R.placard(t)])), ...Object.fromEntries(['bla', 'bla bla', 'quindi…', 'in sintesi', 'sinergia'].map((t, i) => ['bla' + i, () => R.balloon(t)])), snore0: () => R.snore(0), snore1: () => R.snore(1), ...Object.fromEntries([0, 1, 2].map(i => ['slab' + i, () => R.slide(i)])) } },
  // le creature montate dal gioco: un gruppo di pezzi comuni, poi uno per ciascuna, che si carica solo quando serve
  kit: { q: 88, pieces: kit }, ...Object.fromEntries(Object.entries({ ...ui, ...desk, ...people, ...legends }).map(([k, pieces]) => [k, { q: 86, pieces }])),
}, {}, old);
writeFileSync(JSN, JSON.stringify(out)); console.log('nemici', Date.now() - t0, 'ms');
