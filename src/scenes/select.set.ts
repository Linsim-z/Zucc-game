import { Diorama, Props, Put, shaftOf } from '../fx/diorama';
import GEN from './select.generated.json';

/**
 * SCENOGRAFIA DEL TITOLO E DEL MENU, dal cielo alla pedana. Nel titolo la telecamera sta alla finestra e guarda la Torre;
 * quando si preme un tasto arretra dentro la sala, e ogni foglio si stringe di quanto è vicino.
 * Fuori le misure sono quelle del foglio (x = 0 è la Torre), dentro quelle del mondo (x = 0 è chi sta sulla pedana).
 * I pezzi li disegnano tools/art/kit/dusk.mjs (fuori), loggia.mjs (dentro) e frames.mjs (nicchie, monitor, porte).
 */
export const PLINTH = 806, FLOOR = 812, ARCH = -80, GATE = 192;
/** dove poggia a terra, fuori, chi sta a profondità p */
export const outY = (p: number) => 544 + 420 * p;
const whole = (n: string, p: number): Put => ({ n, x: 0, p, y: 0 }), out = (n: string, x: number, p: number, o: Partial<Put> = {}): Put => ({ n, x: x / p, p, y: outY(p), k: 1, ...o }), wall = (n: string, x: number, o: Partial<Put> = {}): Put => ({ n, x: ARCH + x / .8, p: .8, y: 0, ...o });

/** lampioni lungo la strada: [x, y, grandezza, girato] nel foglio della strada */
export const POSTS: [number, number, number, boolean][] = [[-150, 722, .8, false], [100, 690, .58, true], [26, 668, .4, false], [70, 655, .28, true]];
/** le nuvole viaggiano da sole: [pezzo, profondità, y, x di partenza, velocità, opacità]. Quella oltre .1 passa davanti alla Torre */
export const CLOUDS: [string, number, number, number, number, number][] = [['cloud1', .02, 150, -420, 3.2, .8], ['cloud3', .025, 432, 520, 2.6, .85], ['cloud0', .03, 356, -760, 5, .92], ['cloud2', .035, 214, 560, 6, .9], ['cloud1', .036, 500, -240, 4, .7], ['cloud4', .04, 78, 180, 8, .95], ['cloud3', .115, 168, -140, 9, .5]];
export const OUTSIDE: Put[] = [
  whole('sky', .01), out('moon', -190, .012, { y: 235 }), whole('plainA', .05), whole('tower', .1), whole('plainB', .17), out('stop', 528, .3, { z: .255, k: .74 }), whole('road', .26),
  ...POSTS.map(([x, y, k, f]): Put => ({ n: 'post', x: x / .26, p: .26, z: .261, y, k, f })), whole('yard', .4),
  ...[-GATE - 218, GATE + 218, -GATE - 570, GATE + 570].map((x, i): Put => out('fence', x, .4, { z: .401, y: 714, f: i % 2 === 1 })), out('treeA', -566, .4, { z: .402, y: 722, sway: .02 }), out('treeB', 604, .4, { z: .402, y: 720, f: true, sway: .024 }), out('pillarL', -GATE, .4, { z: .403, y: 716 }), out('pillarR', GATE, .4, { z: .403, y: 716 }),
];
export const INSIDE: Put[] = [
  { n: 'rail', x: ARCH, p: .78, y: 0 }, wall('bay1', -900), wall('bay0', 900), wall('bay0', 1424, { f: true }), wall('arch', 0), ...[-1164, -640, 640, 1164].map(x => wall('lesena', x, { z: .8005 })),
  { n: 'punch', x: -492, p: .95, id: 'punch' }, { n: 'dais', x: 0, y: PLINTH, k: 1 },
];
/** monta la scena, con l'aria fra un foglio e l'altro */
export function loggia(props: Props) {
  const d = new Diorama(props).put(OUTSIDE).put(INSIDE).ground('floor', null, 812);
  d.veil(.06, 470, 190, 0xd9c2b0, [[0, 0], [.55, .42], [1, .5]]); d.mist(.075, 500, 150, 0xe3cdbb, .5, 5); d.mist(.116, 126, 84, 0xb9b0c4, .5, 9); d.veil(.12, 500, 200, 0xc7b0ad, [[0, 0], [.6, .3], [1, .34]]); d.mist(.125, 520, 150, 0xd9c5bd, .42, -7); d.mist(.2, 560, 170, 0xb9a5ad, .34, 9); d.mist(.27, 600, 190, 0x9c8b98, .26, -12); d.mist(.41, 640, 220, 0x8a7b8a, .22, 16);
  d.mood([[1010, 430, 520, .5, 1.3], [1650, 430, 520, .5, 1.3], [-1130, 430, 520, .5, 1.3]], [[ARCH - 370, 770, 330, 0xf0a050, .2, .9], [ARCH + 470, 770, 330, 0xf0a050, .2, .9]], .8, .803);
  const ray = shaftOf(120, -60, 620, 1060, .42, 0xd8cbe0, .16); d.plane(.9, .9).addChild(ray); return { d, ray };
}
export const DATA = GEN;
