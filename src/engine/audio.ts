import { clamp, lerp } from './math';

/**
 * SUONO — tutto sintetizzato al volo: nessun file da scaricare.
 * Pioggia, un carillon malinconico in 3/4 e i rumori di chi si muove.
 */
type Sfx = 'step' | 'jump' | 'djump' | 'dash' | 'land' | 'turn' | 'tick' | 'pick' | 'stamp' | 'ding' | 'doors' | 'doorsEnd' | 'blip' | 'coffee' | 'thunder' | 'paper' | 'clock' | 'lift' | 'no';
/** equilibrio fra i suoni, misurato: chi si muove resta sopra la musica, i colpi non saturano */
const MIX: Partial<Record<Sfx, number>> = { step: 1.15, jump: 1.6, djump: 1.7, dash: 1.1, turn: 1.6, pick: 1.2, stamp: .8, doors: 2.6, lift: 2.6, blip: 1.4, coffee: 1.6, thunder: 1.7, clock: 1.6, ding: .85 };
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// valzer in re minore: [accordo], melodia [nota, quarti]
const BARS: [number[], [number, number][]][] = [
  [[50, 57, 62, 65], [[69, 2], [65, 1]]], [[46, 53, 58, 62], [[74, 2], [72, 1]]], [[53, 57, 60, 65], [[69, 1.5], [67, .5], [65, 1]]], [[48, 55, 60, 64], [[64, 3]]],
  [[55, 58, 62, 67], [[70, 2], [67, 1]]], [[50, 57, 62, 65], [[69, 2], [65, 1]]], [[45, 52, 57, 61], [[64, 1], [65, 1], [67, 1]]], [[45, 55, 57, 61], [[69, 3]]],
  [[50, 57, 62, 65], [[74, 2], [76, 1]]], [[46, 53, 58, 62], [[77, 2], [74, 1]]], [[55, 58, 62, 67], [[70, 1], [72, 1], [74, 1]]], [[45, 52, 57, 61], [[73, 3]]],
  [[50, 57, 62, 65], [[74, 1], [69, 1], [65, 1]]], [[55, 58, 62, 67], [[67, 1], [70, 1], [74, 1]]], [[45, 55, 57, 61], [[73, 1], [76, 1], [67, 1]]], [[50, 57, 62, 65], [[62, 3]]],
];

export class Sound {
  private ac: AudioContext | null = null; private out!: GainNode; private sfx!: GainNode; private mus!: GainNode; private tone!: BiquadFilterNode; private rev!: ConvolverNode; private rain!: GainNode; private rainF!: BiquadFilterNode;
  private noise!: AudioBuffer; muted = false; private bar = 0; private next = 0; private room: 'menu' | 'hub' = 'menu'; private last: Record<string, number> = {};
  volume = .8;
  get ready() { return !!this.ac && this.ac.state === 'running'; }

  /** da chiamare in risposta a un gesto: i browser non fanno partire l'audio da solo */
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended' && !document.hidden) this.ac.resume().catch(() => {}); return; }
    try { this.build(new AudioContext({ latencyHint: 'interactive' })); this.ac!.resume?.().catch(() => {}); } catch { this.ac = null; }
  }
  hush(off: boolean) { if (!this.ac) return; if (off) this.ac.suspend().catch(() => {}); else this.ac.resume().catch(() => {}); }
  setMuted(m: boolean) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : this.volume, this.ac.currentTime, .04); }

  build(ac: BaseAudioContext) {
    this.ac = ac as AudioContext; const g = (v: number, to: AudioNode) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination); this.out = g(this.muted ? 0 : this.volume, comp); this.sfx = g(.8, this.out);
    this.rev = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 2.6, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * lerp(.7, .12, t); d[i] = lp * Math.pow(1 - t, 2.6); } } this.rev.buffer = ir; const wet = g(.5, this.out); this.rev.connect(wet);
    this.tone = ac.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 3200; this.mus = g(0, this.tone); this.tone.connect(this.out); this.tone.connect(this.rev); g(.22, this.rev); this.sfx.connect(g(.16, this.rev));
    this.noise = ac.createBuffer(1, ac.sampleRate * 2.4, ac.sampleRate); const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = this.noise; src.loop = true; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380; this.rainF = ac.createBiquadFilter(); this.rainF.type = 'lowpass'; this.rainF.frequency.value = 2600; this.rain = g(0, this.out); src.connect(hp); hp.connect(this.rainF); this.rainF.connect(this.rain); src.start();
    const t = ac.currentTime; this.rain.gain.setTargetAtTime(.075, t, 1.6); this.mus.gain.setTargetAtTime(.5, t, 2.2); this.next = t + .8; this.setRoom(this.room);
  }
  setRoom(r: 'menu' | 'hub') { this.room = r; if (!this.ac) return; const t = this.ac.currentTime; this.rainF.frequency.setTargetAtTime(r === 'hub' ? 1300 : 3000, t, .8); this.tone.frequency.setTargetAtTime(r === 'hub' ? 1900 : 3400, t, .8); }

  /** da chiamare a ogni fotogramma: prenota le note in anticipo */
  update() {
    const ac = this.ac; if (!ac || ac.state !== 'running') return; const beat = 60 / 92; if (this.next < ac.currentTime - 1) this.next = ac.currentTime + .2;
    while (this.next < ac.currentTime + .7) { this.playBar(this.next, beat, this.bar++); this.next += beat * 3; }
  }
  private playBar(t: number, beat: number, i: number) {
    const [ch, mel] = BARS[i % BARS.length], round = Math.floor(i / BARS.length) % 3, v = .9 + Math.random() * .2;
    this.pluck(midi(ch[0] - 12), t, 2.2, .16 * v); this.pad([ch[1], ch[2], ch[3]], t, beat * 3.2, .022);
    for (const b of [1, 2]) for (const n of [ch[2], ch[3]]) this.box(midi(n), t + beat * b + Math.random() * .02, .035, .9);
    if (round === 2 && i % 4 !== 3) return;                             // ogni tanto il carillon tace
    let q = 0; for (const [n, d] of mel) { this.box(midi(n + (round === 1 ? 12 : 0)), t + q * beat + Math.random() * .025, .1 * v, 1.9); q += d; }
  }
  private env(t: number, a: number, peak: number, d: number, to: AudioNode) { const g = this.ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g; }
  private osc(type: OscillatorType, f: number, t: number, d: number, to: AudioNode, f1?: number) { const o = this.ac!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(to); o.start(t); o.stop(t + d + .05); return o; }
  private box(f: number, t: number, v: number, d: number) { const g = this.env(t, .004, v, d, this.mus); this.osc('sine', f, t, d, g); this.osc('sine', f * 3.01, t, d * .35, this.env(t, .002, v * .28, d * .3, this.mus)); this.osc('sine', f * 6.27, t, .12, this.env(t, .001, v * .12, .1, this.mus)); }
  private pluck(f: number, t: number, d: number, v: number) { this.osc('triangle', f, t, d, this.env(t, .012, v, d, this.mus)); }
  private pad(ns: number[], t: number, d: number, v: number) { const g = this.ac!.createGain(), lp = this.ac!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d); g.connect(lp); lp.connect(this.mus); for (const n of ns) for (const k of [-3, 4]) { const o = this.osc('sawtooth', midi(n), t, d, g); o.detune.value = k; } }

  /** x: -1 sinistra … 1 destra */
  play(name: Sfx, v = 1, x = 0, p = 1) {
    const ac = this.ac; if (!ac || ac.state !== 'running' || this.muted) return; const t = ac.currentTime + .001; if (t - (this.last[name] ?? -1) < .028) return; this.last[name] = t;
    const pan = ac.createStereoPanner(); pan.pan.value = clamp(x, -1, 1) * .7; pan.connect(this.sfx); setTimeout(() => pan.disconnect(), 4200); this.fire(name, t, v, p, pan);
  }
  private hiss(t: number, d: number, v: number, type: BiquadFilterType, f0: number, f1: number, to: AudioNode, a = .005, q = 1) { const s = this.ac!.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = .8 + Math.random() * .4; const f = this.ac!.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(f); f.connect(this.env(t, a, v, d, to)); s.start(t, Math.random() * 1.2, a + d + .1); }
  fire(name: Sfx, t: number, v: number, p: number, to: AudioNode) {
    const r = 1 + (Math.random() - .5) * .16; v *= MIX[name] ?? 1;
    switch (name) {
      case 'step': this.hiss(t, .055, .22 * v, 'lowpass', 900 * r, 300, to, .002); this.osc('sine', 95 * r / p, t, .06, this.env(t, .002, .16 * v * p, .055, to), 55); break;
      case 'turn': this.hiss(t, .16, .2 * v, 'bandpass', 1500 * r, 700, to, .02, 1.4); break;
      case 'jump': this.hiss(t, .15, .2 * v, 'bandpass', 420 * r, 1500, to, .012, 1.2); this.osc('sine', 150 * r, t, .11, this.env(t, .004, .12 * v, .1, to), 270); break;
      case 'djump': this.hiss(t, .2, .24 * v, 'bandpass', 700 * r, 2600, to, .012, 1.4); [0, 7, 12].forEach((n, i) => this.osc('sine', midi(74 + n), t + i * .035, .3, this.env(t + i * .035, .004, .045 * v, .28, to))); break;
      case 'dash': this.hiss(t, .24, .4 * v, 'bandpass', 2400 * r, 480, to, .012, 1); this.osc('sine', 120, t, .12, this.env(t, .004, .2 * v, .1, to), 60); break;
      case 'land': this.osc('sine', 105 * r / p, t, .17, this.env(t, .002, .42 * v, .16, to), 42); this.hiss(t, .09, .24 * v, 'lowpass', 1100, 240, to, .002); break;
      case 'tick': this.osc('triangle', 620 * r * p, t, .05, this.env(t, .001, .16 * v, .05, to), 420); this.hiss(t, .02, .07 * v, 'highpass', 3000, 3000, to, .001); break;
      case 'pick': this.osc('triangle', midi(69), t, .16, this.env(t, .002, .14 * v, .16, to)); this.osc('triangle', midi(76), t + .07, .22, this.env(t + .07, .002, .14 * v, .22, to)); break;
      case 'stamp': this.osc('sine', 130, t, .26, this.env(t, .001, .8 * v, .24, to), 38); this.hiss(t, .12, .55 * v, 'lowpass', 2600, 300, to, .001); this.osc('square', 1900, t + .012, .04, this.env(t + .012, .001, .05 * v, .04, to), 900); this.hiss(t + .2, .05, .1 * v, 'highpass', 2500, 2500, to, .001); break;
      case 'ding': for (const [m, a, d] of [[1, .3, 1.9], [2.76, .12, 1.1], [5.4, .06, .5], [.5, .08, 1.4]]) this.osc('sine', 830.6 * m * p, t, d, this.env(t, .002, a * v, d, to)); break;
      case 'doors': this.hiss(t, .55, .3 * v, 'lowpass', 190, 420, to, .12); this.osc('sawtooth', 46, t, .6, this.env(t, .1, .05 * v, .5, to), 62); break;
      case 'doorsEnd': this.osc('sine', 92, t, .3, this.env(t, .001, .6 * v, .28, to), 36); this.hiss(t, .1, .3 * v, 'lowpass', 1600, 260, to, .001); break;
      case 'lift': this.osc('sawtooth', 42, t, 2.2, this.env(t, .5, .05 * v, 1.6, to), 78); this.hiss(t, 1.9, .14 * v, 'lowpass', 160, 330, to, .4); break;
      case 'blip': this.osc('triangle', 300 * p * r, t, .045, this.env(t, .002, .1 * v, .04, to), 260 * p); break;
      case 'coffee': for (let i = 0; i < 9; i++) { const u = t + i * .075 + Math.random() * .03; this.osc('sine', 240 + Math.random() * 260, u, .06, this.env(u, .004, .1 * v, .055, to), 180); } this.hiss(t, .8, .1 * v, 'bandpass', 1400, 900, to, .1, .8); break;
      case 'thunder': this.hiss(t, 2.8, .5 * v, 'lowpass', 320, 60, to, .06); this.hiss(t + .25, 2.2, .3 * v, 'lowpass', 150, 50, to, .3); break;
      case 'paper': this.hiss(t, .09, .16 * v, 'highpass', 2200 * r, 3600, to, .01); this.hiss(t + .08, .07, .1 * v, 'highpass', 3000, 2400, to, .01); break;
      case 'clock': this.osc('triangle', 1350, t, .02, this.env(t, .001, .05 * v, .02, to), 900); break;
      case 'no': this.osc('triangle', 170, t, .12, this.env(t, .003, .2 * v, .11, to), 130); this.osc('triangle', 150, t + .11, .16, this.env(t + .11, .003, .2 * v, .15, to), 110); break;
    }
  }
}
