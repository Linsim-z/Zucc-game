import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Alert } from './alert';
import { Badge } from './badge';
import { Lunch } from './lunch';
import { Captcha } from './captcha';
import { Cells } from './cells';
import { Chair } from './chair';
import { Cursor } from './cursor';
import { Numb } from './numb';
import { Moth } from './postits';
import { Progress } from './progress';
import { Radio } from './radio';
import { Search } from './search';
import { Mouse } from './mouse';
import { Stamp } from './stamp';
import { Stapler } from './stapler';
import { Turnstile } from './turnstile';
import { Vending } from './vending';
import { WetFloor } from './wetfloor';
import { Stars } from './stars';
import { Tabs } from './tabs';
import { Toast } from './toast';
import { Toggle } from './toggle';

/** chi abita i piani, per nome (gli stessi nomi del Registro) */
export const FOES: Record<string, (A: Arena, x: number, i?: number) => Foe> = {
  numb: (A, x, i = 0) => new Numb(A, x, { look: i }), toast: (A, x) => new Toast(A, x), postits: (A, x, i = 0) => new Moth(A, x, A.G - 300 - (i % 3) * 60, i, i * .2), chair: (A, x) => new Chair(A, x), priority: (A, x) => new Alert(A, x),
  toggle: (A, x) => new Toggle(A, x), radio: (A, x) => new Radio(A, x), progress: (A, x) => new Progress(A, x), stars: (A, x) => new Stars(A, x),
  search: (A, x) => new Search(A, x), badge: (A, x) => new Badge(A, x), cells: (A, x) => new Cells(A, x), cursor: (A, x) => new Cursor(A, x), captcha: (A, x) => new Captcha(A, x), tabs: (A, x) => new Tabs(A, x),
  stapler: (A, x) => new Stapler(A, x), mouse: (A, x) => new Mouse(A, x), lunch: (A, x) => new Lunch(A, x), wetfloor: (A, x) => new WetFloor(A, x), stamp: (A, x) => new Stamp(A, x), vending: (A, x) => new Vending(A, x), turnstile: (A, x) => new Turnstile(A, x),
};
/** i fogli da disegno che servono a ciascuno (gruppi di tools/art/build_foes.mjs). Chi non è in elenco usa i pezzi comuni e un gruppo con il suo nome */
const SHEETS: Record<string, string[]> = { numb: ['folk'], toast: ['desk'], postits: ['desk'], chair: ['chair'], priority: ['desk'], meeting: ['folk', 'chair', 'desk', 'board', 'table'] };
export const sheetsOf = (ids: string[]) => [...new Set(ids.flatMap(k => SHEETS[k] ?? ['kit', k]))];
