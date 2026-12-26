import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Alert } from './alert';
import { Chair } from './chair';
import { Numb } from './numb';
import { Moth } from './postits';
import { Progress } from './progress';
import { Radio } from './radio';
import { Stars } from './stars';
import { Toast } from './toast';
import { Toggle } from './toggle';

/** chi abita i piani, per nome (gli stessi nomi del Registro) */
export const FOES: Record<string, (A: Arena, x: number, i?: number) => Foe> = {
  numb: (A, x, i = 0) => new Numb(A, x, { look: i }), toast: (A, x) => new Toast(A, x), postits: (A, x, i = 0) => new Moth(A, x, A.G - 300 - (i % 3) * 60, i, i * .2), chair: (A, x) => new Chair(A, x), priority: (A, x) => new Alert(A, x),
  toggle: (A, x) => new Toggle(A, x), radio: (A, x) => new Radio(A, x), progress: (A, x) => new Progress(A, x), stars: (A, x) => new Stars(A, x),
};
/** i fogli da disegno che servono a ciascuno (gruppi di tools/art/build_foes.mjs). Chi non è in elenco usa i pezzi comuni e un gruppo con il suo nome */
const SHEETS: Record<string, string[]> = { numb: ['folk'], toast: ['desk'], postits: ['desk'], chair: ['chair'], priority: ['desk'], meeting: ['folk', 'chair', 'desk', 'board', 'table'] };
export const sheetsOf = (ids: string[]) => [...new Set(ids.flatMap(k => SHEETS[k] ?? ['kit', k]))];
