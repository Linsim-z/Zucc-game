import 'pixi.js/unsafe-eval';
import { Application, Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import { Doors } from '../ui/doors';
import { retune } from '../ui/ui';
import { loadTexture } from './assets';
import { Sound } from './audio';
import { Input } from './input';
import { clamp, noise1 } from './math';

/** Altezza di gioco: sempre 1080. La larghezza segue lo schermo (fra 4:3 e 21:9). */
export const VH = 1080;
export interface Scene {
  readonly name: string; readonly root: Container;
  layout(W: number): void; update(dt: number): void; destroy(): void;
  /** le porte si sono aperte: si può cominciare */
  ready?(): void;
  device?(): void;
  /** vero quando si comanda il personaggio: solo allora compaiono i pulsanti a schermo */
  readonly pad?: boolean;
  /** vero dove si usano le abilità: compaiono anche i loro pulsanti */
  readonly kit?: boolean | 'solo';
  snapshot?(): Record<string, unknown>;
}

class Game {
  readonly app = new Application(); readonly view = new Container(); readonly stage = new Container(); private bars = new Graphics();
  readonly input = new Input(); readonly audio = new Sound(); doors!: Doors;
  W = 1920; scale = 1; ui = 1; scene: Scene | null = null; busy = false;
  /** chi preferisce meno movimento non vede tremolii né lampi */
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private grain!: TilingSprite; private vig!: Sprite; private grainT = 0; private trauma = 0; private shakeT = 0; private last = 0; private waits: { t: number; ok: () => void }[] = [];
  private quality = 1; private slow = 0; private frames = 0; private spent = 0; private locked = false; manual = false; T = 0;

  async init(host: HTMLElement, params: URLSearchParams) {
    this.manual = params.has('manual'); this.locked = this.manual || params.has('q'); this.quality = Number(params.get('q')) || 1;
    // solo WebGL (fra quadre è un obbligo, senza è una preferenza): i ripieghi di Pixi non sanno disegnare i personaggi e lo schermo resterebbe nero. Se manca, main.ts lo spiega
    await this.app.init({ width: innerWidth, height: innerHeight, background: '#0d0c0f', preference: ['webgl'], antialias: true, autoDensity: true, resolution: this.res(), autoStart: false, sharedTicker: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.manual });
    this.app.ticker.stop(); host.append(this.app.canvas); this.app.canvas.tabIndex = 0; this.app.canvas.setAttribute('role', 'img'); this.app.canvas.setAttribute('aria-label', "L'Ultimo Piano, videogioco"); this.app.stage.addChild(this.view, this.bars);
    const [door, dial] = await Promise.all([loadTexture('./assets/select/door.webp'), loadTexture('./assets/select/dial.webp')]); this.doors = new Doors(door, dial); this.doors.onSlam = () => { this.audio.play('doorsEnd'); this.shake(.35); };
    this.grain = new TilingSprite({ texture: grainTex(), width: 100, height: VH }); this.grain.alpha = .055; this.grain.tileScale.set(1.6); this.vig = new Sprite(vignetteTex()); this.view.addChild(this.stage, this.vig, this.doors.c, this.grain);
    this.input.attach(host); this.input.onGesture = () => this.audio.unlock(); this.input.onDevice = () => this.scene?.device?.();
    this.input.over = (x, y) => { try { const e = this.app.renderer.events, p = { x: 0, y: 0 }; e.mapPositionToPoint(p as any, x, y); e.rootBoundary.rootTarget = this.app.stage; return !!e.rootBoundary.hitTest(p.x, p.y); } catch { return false; } };
    document.addEventListener('visibilitychange', () => this.audio.hush(document.hidden)); addEventListener('resize', () => this.resize()); this.resize();
    if (!this.manual) requestAnimationFrame(t => { this.last = t; this.loop(t); });
  }
  private res() { const d = Math.min(devicePixelRatio || 1, 2.5), px = innerWidth * innerHeight * d * d; return Math.max(.5, d * Math.min(1, Math.sqrt(9e6 / px)) * this.quality); }
  resize() {
    const w = Math.max(200, innerWidth), h = Math.max(150, innerHeight), r = this.app.renderer; r.resolution = this.res(); r.resize(w, h);
    this.W = Math.round(VH * clamp(w / h, 4 / 3, 21 / 9)); this.scale = Math.min(w / this.W, h / VH); this.ui = clamp(.52 / this.scale, 1, 1.45);
    const x = (w - this.W * this.scale) / 2, y = (h - VH * this.scale) / 2; this.view.scale.set(this.scale); this.view.position.set(x, y); retune(this.scale * r.resolution);
    this.bars.clear(); if (y > .5) this.bars.rect(0, 0, w, y).rect(0, h - y, w, y).fill(0x0d0c0f); if (x > .5) this.bars.rect(0, 0, x, h).rect(w - x, 0, x, h).fill(0x0d0c0f);
    this.grain.width = this.W; this.vig.width = this.W; this.vig.height = VH; this.doors.layout(this.W); this.scene?.layout(this.W);
  }
  /** da pixel della finestra a coordinate di gioco */
  toView(x: number, y: number) { return { x: (x - this.view.x) / this.scale, y: (y - this.view.y) / this.scale }; }

  private loop = (now: number) => {
    requestAnimationFrame(this.loop); const raw = (now - this.last) / 1000; this.last = now; this.tick(Math.min(raw, .05)); this.app.render();
    // se il dispositivo arranca si abbassa la risoluzione, non la fluidità
    if (!this.locked && raw < .25) { this.frames++; this.spent += raw; if (this.frames >= 80) { const f = this.spent / this.frames; this.slow = f > 1 / 44 ? this.slow + 1 : 0; this.frames = this.spent = 0; if (this.slow >= 2 && this.quality > .5) { this.quality *= .82; this.slow = 0; this.resize(); } } }
  };
  private padOn = false; private touchPad() { const on = this.input.device === 'touch' && !!this.scene?.pad && !this.busy; if (on === this.padOn) return; this.padOn = on; const el = document.getElementById('pad'); el?.classList.toggle('on', on); el?.classList.toggle('kit', !!this.scene?.kit); el?.classList.toggle('solo', this.scene?.kit === 'solo'); if (!on) this.input.release(); }
  tick(dt: number) {
    this.T += dt; this.input.poll(dt); if (this.input.hit('mute')) this.toggleMute(); if (this.input.hit('full')) this.fullscreen();
    for (const w of this.waits) w.t -= dt; const due = this.waits.filter(w => w.t <= 0); this.waits = this.waits.filter(w => w.t > 0); due.forEach(w => w.ok());
    this.scene?.update(dt); this.doors.update(dt); this.audio.update(); this.touchPad();
    this.trauma = Math.max(0, this.trauma - dt * 1.9); this.shakeT += dt * 26; const s = this.calm ? 0 : this.trauma * this.trauma * 26; this.stage.position.set(noise1(this.shakeT, 1) * s, noise1(this.shakeT, 2) * s);
    this.grainT += dt; if (this.grainT > 1 / 12) { this.grainT = 0; this.grain.tilePosition.set(Math.random() * 512, Math.random() * 512); }
  }
  shake(v: number) { this.trauma = Math.min(1, Math.max(this.trauma, v)); }
  wait(s: number) { return new Promise<void>(ok => this.waits.push({ t: s, ok })); }
  onMute: (m: boolean) => void = () => {};
  toggleMute() { this.audio.setMuted(!this.audio.muted); try { localStorage.setItem('up.mute', this.audio.muted ? '1' : ''); } catch { /* memoria non disponibile */ } this.onMute(this.audio.muted); this.scene?.device?.(); }
  fullscreen() { try { const d = document; if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); else d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch { /* non permesso qui */ } }

  mount(s: Scene) { this.scene = s; this.stage.removeChildren(); this.stage.addChild(s.root); s.layout(this.W); s.update(0); }
  /** cambia scena passando dalle porte dell'ascensore */
  async go(make: () => Promise<Scene>, label: string, cap: string) {
    if (this.busy) return; this.busy = true; this.audio.play('doors'); await this.doors.close(label, cap); const old = this.scene; this.scene = null; this.stage.removeChildren(); old?.destroy();
    try { const [s] = await Promise.all([make(), this.wait(.75)]); this.mount(s); await this.wait(.1); this.audio.play('ding'); await this.wait(.22); this.audio.play('doors'); const o = this.doors.open(); await this.wait(.42); this.busy = false; s.ready?.(); await o; }
    catch (e) { console.error(e); this.doors.fail('Guasto: ricarica la pagina'); }
  }
}
export const game = new Game();

function grainTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return Texture.from(c); }
function vignetteTex() { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d')!; g.scale(1, 288 / 512); const q = g.createRadialGradient(256, 246, 150, 256, 256, 366); q.addColorStop(0, 'rgba(13,12,15,0)'); q.addColorStop(.7, 'rgba(13,12,15,.12)'); q.addColorStop(1, 'rgba(13,12,15,.6)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); return Texture.from(c); }
