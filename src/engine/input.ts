/** Tastiera, gamepad e tocco: tutto diventa gli stessi pochi "tasti" di gioco. */
export type Btn = 'left' | 'right' | 'up' | 'down' | 'jump' | 'dash' | 'use' | 'ok' | 'back' | 'pause' | 'mute' | 'full' | 'a1' | 'a2' | 'a3' | 'ult' | 'opt' | 'hit';
export type Device = 'keys' | 'pad' | 'touch';

const KEYS: Record<string, Btn[]> = {
  ArrowLeft: ['left'], KeyA: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  ArrowUp: ['up', 'jump'], KeyW: ['up', 'jump'], ArrowDown: ['down'], KeyS: ['down'],
  Space: ['jump', 'ok'], ShiftLeft: ['dash'], ShiftRight: ['dash'], KeyK: ['dash'], KeyX: ['dash'], KeyJ: ['jump'], KeyZ: ['jump'],
  KeyE: ['use', 'ok'], Enter: ['use', 'ok'], NumpadEnter: ['use', 'ok'], Escape: ['back', 'pause'], KeyP: ['pause'], Backspace: ['back'], KeyM: ['mute'], KeyG: ['full'],
  // attacco base: F per chi ha la sinistra su WASD o su Z X C V, H accanto a J K; e il tasto sinistro del mouse
  KeyF: ['hit'], KeyH: ['hit'],
  // abilità: numeri (con WASD), U I O (mano destra), C V B (con le frecce)
  Digit1: ['a1'], KeyU: ['a1'], KeyC: ['a1'], Digit2: ['a2'], KeyI: ['a2'], KeyV: ['a2'], Digit3: ['a3'], KeyO: ['a3'], KeyB: ['a3'], Digit4: ['ult'], KeyR: ['ult'], KeyL: ['ult'], KeyN: ['ult'], KeyT: ['opt'],
};
const PAD: [number, Btn[]][] = [[0, ['jump', 'ok']], [1, ['back', 'dash']], [2, ['hit']], [3, ['use']], [4, ['a1']], [5, ['a2']], [6, ['a3']], [7, ['ult']], [8, ['opt']], [9, ['pause']], [12, ['up']], [13, ['down']], [14, ['left']], [15, ['right']]];

export class Input {
  device: Device = 'keys';
  /** tasti premuti in questo fotogramma */
  readonly pressed = new Set<Btn>();
  /** in questo fotogramma si è toccato (o cliccato) da qualche parte */
  tapped = false; private taps = 0; private mouse = false;
  private keys = new Set<string>(); private queue: Btn[] = []; private touch = new Map<number, Btn>(); private padHeld = new Set<Btn>(); private padX = 0;
  private repeatT = 0; private repeatB: Btn | null = null; private script = new Set<Btn>();
  onDevice: (d: Device) => void = () => {}; onGesture: () => void = () => {};
  /** in quel punto della finestra c'è qualcosa da premere? Allora il clic è per lui, non è un attacco */ over: (x: number, y: number) => boolean = () => false;

  attach(host: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const b = KEYS[e.code]; this.onGesture(); if (!b) return;
      e.preventDefault(); this.setDevice('keys'); if (e.repeat || this.keys.has(e.code)) return; this.keys.add(e.code); this.queue.push(...b);
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); });
    const drop = () => { this.keys.clear(); this.touch.clear(); this.mouse = false; this.drawTouch(); }; addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);
    addEventListener('pointerdown', e => { this.taps++; window.focus(); this.onGesture(); if (e.pointerType === 'touch') this.setDevice('touch'); else if (this.device === 'touch') this.setDevice('keys'); if (e.pointerType === 'mouse' && e.button === 0 && !this.over(e.clientX, e.clientY)) { this.mouse = true; this.queue.push('hit'); } });
    addEventListener('pointerup', e => { this.onGesture(); if (e.pointerType === 'mouse') this.mouse = false; }); host.addEventListener('contextmenu', e => e.preventDefault());
  }
  private setDevice(d: Device) { if (d !== this.device) { this.device = d; this.onDevice(d); } }
  held(b: Btn) {
    if (this.padHeld.has(b) || this.script.has(b) || b === 'hit' && this.mouse) return true; for (const k of this.keys) if (KEYS[k]?.includes(b)) return true;
    for (const t of this.touch.values()) if (t === b) return true; return false;
  }
  get axis() { if (Math.abs(this.padX) > .28) return Math.abs(this.padX) > .75 ? Math.sign(this.padX) : this.padX; return (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0); }
  hit(b: Btn) { return this.pressed.has(b); }
  /** un tasto usato non deve valere anche per chi viene dopo */
  eat(...b: Btn[]) { for (const x of b.length ? b : [...this.pressed]) this.pressed.delete(x); }
  /** per i test e per i copioni */
  simulate(b: Btn, down: boolean) { if (down) { if (!this.script.has(b)) this.queue.push(b); this.script.add(b); } else this.script.delete(b); }

  poll(dt: number) {
    this.tapped = this.taps > 0; this.taps = 0; this.pressed.clear(); for (const b of this.queue) this.pressed.add(b); this.queue.length = 0; this.pollPad();
    // ripetizione per i menu: tenendo premuto si scorre
    const dir = (['left', 'right', 'up', 'down'] as Btn[]).find(b => this.held(b)) ?? null;
    if (dir !== this.repeatB) { this.repeatB = dir; this.repeatT = .38; } else if (dir) { this.repeatT -= dt; if (this.repeatT <= 0) { this.repeatT = .13; this.repeated = dir; return; } } this.repeated = null;
  }
  private repeated: Btn | null = null;
  menu(b: Btn) { return this.pressed.has(b) || this.repeated === b; }

  private pollPad() {
    let gp: Gamepad | null = null; try { gp = [...(navigator.getGamepads?.() ?? [])].find(g => g?.connected) ?? null; } catch { /* vietato dal riquadro */ }
    const now = new Set<Btn>(); this.padX = 0;
    if (gp) {
      for (const [i, bs] of PAD) if (gp.buttons[i]?.pressed) bs.forEach(b => now.add(b));
      const x = gp.axes[0] ?? 0, y = gp.axes[1] ?? 0; this.padX = x; if (x < -.5) now.add('left'); if (x > .5) now.add('right'); if (y < -.6) now.add('up'); if (y > .6) now.add('down');
      for (const b of now) if (!this.padHeld.has(b)) { this.pressed.add(b); this.setDevice('pad'); this.onGesture(); }
    }
    this.padHeld = now;
  }

  // ------------------------------------------------------------ comandi a schermo
  private pads: [HTMLButtonElement, Btn][] = [];
  buildTouch(el: HTMLElement) {
    // dove stanno lo dice index.html: dove si combatte (#pad.kit) l'attacco prende il posto comodo sotto al pollice
    const defs: [Btn, string][] = [['left', '◀'], ['right', '▶'], ['down', '▼'], ['jump', 'SALTA'], ['dash', 'SCATTO'], ['use', 'USA'], ['hit', 'ATTACCO'], ['a1', '1'], ['a2', '2'], ['a3', '3'], ['ult', 'SUPER'], ['pause', 'II']];
    for (const [b, label] of defs) {
      const n = document.createElement('button'); n.type = 'button'; n.tabIndex = -1; n.textContent = label; n.dataset.b = b; el.append(n); this.pads.push([n, b]);
      n.addEventListener('pointerdown', e => { e.preventDefault(); n.setPointerCapture(e.pointerId); this.setDevice('touch'); this.touch.set(e.pointerId, b); this.queue.push(b); if (b === 'jump') this.queue.push('ok'); if (b === 'use') this.queue.push('ok'); this.drawTouch(); });
      const up = (e: PointerEvent) => { this.touch.delete(e.pointerId); this.drawTouch(); }; n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up); n.addEventListener('lostpointercapture', up);
      // il pollice scivola da sinistra a destra senza staccarsi
      n.addEventListener('pointermove', e => { const cur = this.touch.get(e.pointerId); if (cur !== 'left' && cur !== 'right') return; const o = document.elementFromPoint(e.clientX, e.clientY), q = this.pads.find(p => p[0] === o)?.[1]; if (q && q !== cur && (q === 'left' || q === 'right')) { this.touch.set(e.pointerId, q); this.drawTouch(); } });
    }
  }
  /** i pulsanti a schermo spariscono: nessuno resta premuto */
  release() { this.touch.clear(); this.drawTouch(); }
  private drawTouch() { for (const [n, b] of this.pads) n.classList.toggle('hit', [...this.touch.values()].includes(b)); }
}
