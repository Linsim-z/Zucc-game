import { MOVES } from './moves';

/**
 * LA SQUADRA. Nomi e ruoli sono quelli della tavola; frasi e nomi delle mosse si possono riscrivere liberamente.
 * L'ordine è quello delle nicchie nel menu.
 */
export interface Hero { id: string; name: string; role: string; quote: string; accent: number; dash: string; djump: string }
export const ROSTER: Hero[] = [
  { id: 'tacmar', name: 'TACMAR', role: 'Boxer', accent: 0xc8694a, quote: 'Il colloquio annuale? Vado ai punti.', dash: 'Diretto', djump: 'Montante' },
  { id: 'sarluc', name: 'SARLUC', role: 'Figma Wielder', accent: 0xf39a3c, quote: 'È già tutto allineato. Siete voi che pendete.', dash: 'Rettangolo di selezione', djump: 'Curva di Bézier' },
  { id: 'bardal', name: 'BARDAL', role: 'Padel Player', accent: 0xdbe07a, quote: 'Il campo è prenotato per le diciotto. Facciamo in fretta.', dash: 'Scivolata a rete', djump: 'Smash in avvitamento' },
  { id: 'madste', name: 'MADSTE', role: 'Scientist', accent: 0xc05a4c, quote: "L'IPOTESI È CHE MI SENTANO FINO AL DECIMO PIANO!", dash: 'Contraccolpo sonoro', djump: 'Decibel verticali' },
  { id: 'capfra', name: 'CAPFRA', role: 'Avatarmancer', accent: 0x7fc9c8, quote: "Ho mandato il mio avatar alla riunione. Nessuno se n'è accorto.", dash: 'Invio avatar', djump: "Gradino d'avatar" },
  { id: 'cicgiu', name: 'CICGIU', role: 'CSS Purifier', accent: 0xc6d58e, quote: 'Perdono ogni cosa. Tranne !important.', dash: 'display: none', djump: 'z-index: 9999' },
  { id: 'linsim', name: 'LINSIM', role: 'Storyteller', accent: 0xc6cf9a, quote: "C'era una volta un ticket. Non fu mai chiuso.", dash: 'Colpo di scena', djump: 'Volta pagina' },
  { id: 'becale', name: 'BECALE', role: 'Afterhours Specialist', accent: 0xe0a04e, quote: "Le diciotto sono uno stato d'animo.", dash: 'Capitombolo', djump: 'Stappata' },
  { id: 'benmir', name: 'BENMIR', role: 'Dancer / Kitesurfer', accent: 0xc9c2c4, quote: 'Quando tira vento non cado: improvviso.', dash: 'Piroetta', djump: 'Colpo di vento' },
  { id: 'fraiva', name: 'FRAIVA', role: 'Power Source', accent: 0xffc46b, quote: 'Se salta la corrente, chiamate me. Non il quadro elettrico.', dash: 'Spallata', djump: "Onda d'urto" },
];
export const hero = (id: string) => ROSTER.find(h => h.id === id) ?? ROSTER[0];

/** le tre barre del menu, ricavate dai numeri veri del movimento */
const all = Object.values(MOVES).map(m => m.par), norm = (f: (p: (typeof all)[number]) => number) => { const v = all.map(f), a = Math.min(...v), b = Math.max(...v); return (id: string) => .34 + .66 * (f(MOVES[id].par) - a) / (b - a || 1); };
export const STATS: [string, (id: string) => number][] = [['Passo', norm(p => p.speed)], ['Salto', norm(p => p.jump)], ['Scatto', norm(p => p.dash * p.dashT)]];
