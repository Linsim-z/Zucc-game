/** SALA FORMAZIONE: disegna tutti i pezzi e li imballa in public/assets/gym/. Dove stanno lo decide src/scenes/gym.set.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { ROOT, build } from './pack.mjs';
import * as C from './kit/chapel.mjs';
import * as L from './kit/life.mjs';
import * as O from './kit/office.mjs';

const many = (n, k, f) => Object.fromEntries(Array.from({ length: k }, (_, i) => [n + i, () => f(i)]));
const JSN = ROOT + 'src/scenes/gym.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); if (!old.f) old = null; } catch { /* prima volta */ }
const t0 = Date.now(), out = await build(import.meta.url, 'gym', {
  wall: { q: 80, pieces: { apse: () => C.apse(), ...many('pupil', 3, i => C.pupil([307, 41, 53][i], i)), rood: () => C.rood(), organ: () => C.organ(), chancel: () => C.chancel(), nave: () => C.nave(), glassA: () => C.glassA(), glassB: () => C.glassB(), pierG: () => C.pierG(), ...many('drape', 2, i => C.drape(311 + i * 7, i)), endWall: () => O.endWall(17) } },
  mid: { q: 84, pieces: { screen: () => C.screen(), projector: () => C.projector(), step: () => C.step(), door: () => O.gymDoor(17, 'ATRIO'), ...many('tables', 2, i => C.tables(i)), flipchart: () => C.flipchart(), lectern: () => C.lectern(), candelabrum: () => C.candelabrum(), sitter: () => C.sitter(), whiteboard: () => C.whiteboard(), overhead: () => C.overhead(), chairs: () => C.chairs(), tape: () => C.tape(), lamp: () => O.lamp(70, 19), boxes: () => L.boxes(18, 1), ...many('heap', 2, i => L.heap([21, 22][i], [86, 40][i], [58, 72][i])), ...many('litter', 3, i => L.litter(31 + i, [0, 1, 3][i])), strip: () => L.strip(19) } },
  front: { q: 70, pieces: { fgBeam: () => C.fgBeam(), fgHand: () => C.fgHand(), fgBook: () => C.fgBook(), fgCrowd: () => L.fgCrowd(77) } },
}, { floor: { q: 86, make: () => C.planks() }, under: { q: 80, make: () => C.crypt() } }, old);
C.step(); C.lectern(); C.candelabrum(); writeFileSync(JSN, JSON.stringify({ ...out, flames: { step: C.STEP_FLAMES, lectern: C.LECTERN_FLAME, candelabrum: C.STAND_FLAMES } })); console.log('sala formazione', Date.now() - t0, 'ms');
