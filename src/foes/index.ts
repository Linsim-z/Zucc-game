import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Alert } from './alert';
import { Chair } from './chair';
import { Numb } from './numb';
import { Moth } from './postits';
import { Toast } from './toast';

/** chi abita i piani, per nome (gli stessi nomi del Registro) */
export const FOES: Record<string, (A: Arena, x: number, i?: number) => Foe> = {
  numb: (A, x, i = 0) => new Numb(A, x, { look: i }), toast: (A, x) => new Toast(A, x), postits: (A, x, i = 0) => new Moth(A, x, A.G - 300 - (i % 3) * 60, i, i * .2), chair: (A, x) => new Chair(A, x), priority: (A, x) => new Alert(A, x),
};
