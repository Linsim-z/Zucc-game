import type { Container } from 'pixi.js';
import { game } from '../engine/app';
import type { Registry } from './registry';

/** IL REGISTRO A PORTATA DI MANO: una scena lo tiene qui; codice e disegni si scaricano solo la prima volta che serve. */
const fetchBook = () => import('./registry').then(async m => ({ m, props: await m.loadRegistry() }));
export class Shelf {
  book: Registry | null = null; private asked = false; private gone = false;
  /** `onFight`: dove si va quando si sceglie di affrontare una creatura (senza, nel libro il bottone non c'è) */
  constructor(private hud: Container, private onFight: ((id: string) => void) | null = null) {}
  /** vero da quando lo si chiede a quando si è richiuso */
  get on() { return this.asked || !!this.book?.on; }
  /** copre tutto lo schermo: la scena sotto può smettere di disegnarsi */
  get full() { return this.book?.info.phase === 'idle'; }
  /** scaricarlo con calma, prima che qualcuno lo apra */
  warm() { setTimeout(() => { if (!this.gone) fetchBook().catch(() => {}); }, 2500); }
  async open() {
    if (this.on) return; this.asked = true;
    try { if (!this.book) { const { m, props } = await fetchBook(); if (this.gone) return; this.book = new m.Registry(props, this.onFight); this.hud.addChild(this.book.c); } this.book.open(); }
    catch (e) { console.error(e); game.audio.play('no'); } finally { this.asked = false; }
  }
  update(dt: number) { this.book?.update(dt); }
  device() { this.book?.device(); }
  layout(W: number) { this.book?.layout(W); }
  destroy() { this.gone = true; this.book?.destroy(); this.book = null; }
}
