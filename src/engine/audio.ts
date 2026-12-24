import { clamp, lerp } from './math';

/**
 * SUONO — tutto sintetizzato al volo: nessun file da scaricare.
 * Pioggia, un carillon malinconico in 3/4 e i rumori di chi si muove.
 */
export type Sfx = 'step' | 'jump' | 'djump' | 'dash' | 'land' | 'turn' | 'tick' | 'pick' | 'stamp' | 'ding' | 'doors' | 'doorsEnd' | 'blip' | 'coffee' | 'thunder' | 'paper' | 'clock' | 'lift' | 'no'
  // abilità
  | 'punch' | 'cut' | 'ball' | 'zap' | 'palm' | 'flip' | 'fwoosh' | 'chime' | 'clink' | 'thud' | 'holo' | 'squeak' | 'super' | 'ready' | 'readyBig' | 'whoosh' | 'bell' | 'gong' | 'boom' | 'pop' | 'hic' | 'shout' | 'inhale' | 'hush' | 'glass' | 'crowd' | 'key' | 'snap' | 'chain' | 'saw' | 'drum' | 'clap' | 'tock' | 'rewind' | 'call' | 'rip' | 'drone' | 'zip'
  // la vita dell'atrio
  | 'drip' | 'flap'
  // chi abita i piani
  | 'groan' | 'creak' | 'spring' | 'toast' | 'siren' | 'growl' | 'wheels' | 'buzz' | 'gate' | 'gavel' | 'yawn' | 'stick' | 'peel';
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
  volume = .8; /** quanto è acceso lo scontro, da 0 a 1: sotto al carillon entrano una grancassa e i tasti di una macchina per scrivere */ heat = 0;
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
  /** battute trascorse dall'inizio della musica (null se non suona): serve a chi balla a tempo */
  get beatT(): number | null { const ac = this.ac; return ac && ac.state === 'running' && this.bar > 0 ? this.bar * 3 - (this.next - ac.currentTime) / (60 / 92) : null; }
  /** abbassa tutto per s secondi: il silenzio in sala */
  duck(k: number, s: number) { const ac = this.ac; if (!ac) return; const t = ac.currentTime; for (const [g, v] of [[this.mus, .5], [this.rain, .075]] as const) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * k, t, .06); g.gain.setTargetAtTime(v, t + s, .25); } }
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
    if (this.heat > .06) this.march(t, beat, i, ch[0]); if (round === 2 && i % 4 !== 3) return;                             // ogni tanto il carillon tace
    let q = 0; for (const [n, d] of mel) { this.box(midi(n + (round === 1 ? 12 : 0)), t + q * beat + Math.random() * .025, .1 * v, 1.9); q += d; }
  }
  /** stanza chiusa: grancassa sul primo quarto, un basso che insiste, i tasti di una macchina per scrivere e, a fine riga, il campanello */
  private march(t: number, beat: number, i: number, root: number) {
    const h = clamp(this.heat), to = this.mus; for (const [b, v] of [[0, 1], [1, .34], [2, .56]]) this.osc('sine', 84, t + b * beat, .3, this.env(t + b * beat, .003, .42 * h * v, .27, to), 36);
    for (const [b, n] of [[.5, 0], [1.5, 7], [2.5, 12]]) this.pluck(midi(root - 12 + n), t + b * beat, .42, .085 * h);
    for (let k = 0; k < 6; k++) if (k % 2 || Math.random() < .5) { const u = t + k * beat / 2 + Math.random() * .014; this.hiss(u, .016, (k % 3 ? .1 : .16) * h, 'bandpass', 2700, 1900, to, .001, 2.2); this.osc('triangle', 460 + 60 * Math.random(), u, .03, this.env(u, .001, .035 * h, .03, to), 300); }
    if (i % 4 === 3) { const u = t + 2.5 * beat; this.osc('sine', 1661, u, .7, this.env(u, .002, .06 * h, .65, to)); this.osc('sine', 4584, u, .2, this.env(u, .001, .02 * h, .18, to)); }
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
      // ---- abilità: colpi, oggetti, magie da ufficio
      case 'punch': this.osc('sine', 170 * r * p, t, .13, this.env(t, .001, .6 * v, .12, to), 48); this.hiss(t, .07, .5 * v, 'lowpass', 3200 * p, 420, to, .001); this.osc('square', 330 * p, t, .03, this.env(t, .001, .08 * v, .03, to), 90); break;
      case 'cut': this.hiss(t, .13, .34 * v, 'highpass', 2400 * p, 6200, to, .002, 2); this.osc('sawtooth', 1500 * p * r, t, .09, this.env(t, .001, .07 * v, .08, to), 380); break;
      case 'ball': this.osc('sine', 520 * p * r, t, .08, this.env(t, .001, .5 * v, .08, to), 190); this.hiss(t, .05, .4 * v, 'bandpass', 1900 * p, 900, to, .001, 1.4); break;
      case 'tock': this.osc('sine', 400 * p * r, t, .06, this.env(t, .001, .3 * v, .06, to), 210); this.hiss(t, .03, .16 * v, 'bandpass', 1500, 900, to, .001); break;
      case 'zap': this.osc('sawtooth', 95 * p, t, .2, this.env(t, .002, .22 * v, .19, to), 60); for (let i = 0; i < 6; i++) { const u = t + i * .026 + Math.random() * .012; this.osc('square', 700 + Math.random() * 2400, u, .02, this.env(u, .001, .07 * v, .02, to), 300); } this.hiss(t, .16, .3 * v, 'highpass', 3400, 2200, to, .002); break;
      case 'palm': this.osc('sine', 88 * p, t, .34, this.env(t, .002, .7 * v, .32, to), 40); this.osc('sine', 392 * p, t, .7, this.env(t, .003, .1 * v, .65, to)); this.hiss(t, .1, .3 * v, 'lowpass', 1200, 200, to, .002); break;
      case 'flip': this.hiss(t, .06, .3 * v, 'highpass', 1900 * r * p, 4200, to, .004); this.hiss(t + .05, .07, .24 * v, 'highpass', 2600, 1900, to, .004); break;
      case 'rip': this.hiss(t, .34, .4 * v, 'bandpass', 1500 * p, 4600, to, .02, .8); for (let i = 0; i < 8; i++) this.hiss(t + i * .036, .02, .22 * v, 'highpass', 3000, 3000, to, .001); break;
      case 'fwoosh': this.hiss(t, .5, .5 * v, 'lowpass', 500 * p, 1900, to, .08, .9); this.hiss(t + .05, .5, .22 * v, 'bandpass', 900, 380, to, .05, .7); break;
      case 'chime': [0, 4, 7, 12].forEach((n, i) => this.osc('sine', midi(76 + n) * p, t + i * .03, .5, this.env(t + i * .03, .002, .07 * v, .48, to))); break;
      case 'clink': for (const m of [1, 2.32, 3.9]) this.osc('sine', 1950 * m * p * r, t, .3, this.env(t, .001, .13 * v / m, .28, to)); break;
      case 'glass': for (let i = 0; i < 12; i++) { const u = t + Math.pow(Math.random(), 1.6) * .5; this.osc('sine', 1800 + Math.random() * 4200, u, .16, this.env(u, .001, .09 * v, .15, to)); } this.hiss(t, .3, .5 * v, 'highpass', 2600, 5200, to, .001); break;
      case 'thud': this.osc('sine', 120 * p * r, t, .18, this.env(t, .001, .5 * v, .17, to), 45); this.hiss(t, .06, .28 * v, 'lowpass', 900 * p, 240, to, .001); break;
      case 'holo': this.osc('triangle', 620 * p, t, .16, this.env(t, .004, .13 * v, .15, to), 1240 * p); this.osc('sine', 1860 * p, t + .05, .16, this.env(t + .05, .002, .06 * v, .15, to), 930); this.hiss(t, .1, .08 * v, 'highpass', 5000, 7000, to, .01); break;
      case 'squeak': this.osc('sine', 700 * p * r, t, .1, this.env(t, .006, .13 * v, .09, to), 1150 * p); this.osc('sine', 1100 * p * r, t + .08, .09, this.env(t + .08, .004, .09 * v, .08, to), 760 * p); break;
      case 'super': this.hiss(t, .5, .5 * v, 'bandpass', 380, 3800, to, .2, .8); this.osc('sawtooth', 73, t, .9, this.env(t, .02, .16 * v, .85, to), 146); [62, 69, 74, 77].forEach((n, i) => this.osc('triangle', midi(n), t + .1 + i * .045, .8, this.env(t + .1 + i * .045, .004, .13 * v, .75, to))); this.osc('sine', 60, t + .1, .4, this.env(t + .1, .002, .7 * v, .38, to), 34); break;
      case 'ready': this.osc('triangle', midi(81), t, .1, this.env(t, .002, .1 * v, .1, to)); this.osc('triangle', midi(86), t + .06, .16, this.env(t + .06, .002, .1 * v, .16, to)); break;
      case 'readyBig': [69, 74, 77, 81].forEach((n, i) => this.osc('triangle', midi(n), t + i * .07, .5, this.env(t + i * .07, .003, .13 * v, .48, to))); break;
      case 'whoosh': this.hiss(t, .2, .42 * v, 'bandpass', 700 * p * r, 2300 * p, to, .05, 1.1); break;
      case 'bell': for (let i = 0; i < 3; i++) for (const [m, a, d] of [[1, .3, .9], [2.4, .16, .5], [3.8, .08, .3]]) this.osc('sine', 1240 * m * p, t + i * .17, d, this.env(t + i * .17, .001, a * v, d, to)); break;
      case 'gong': for (const [m, a, d] of [[1, .4, 3.2], [1.48, .22, 2.6], [2.13, .16, 2], [2.9, .1, 1.4], [4.1, .05, .9]]) this.osc('sine', 98 * m * p, t, d, this.env(t, .012, a * v, d, to)); this.hiss(t, .9, .12 * v, 'bandpass', 900, 300, to, .03, .8); break;
      case 'boom': this.osc('sine', 92 * p, t, .7, this.env(t, .002, 1 * v, .68, to), 26); this.hiss(t, .5, .6 * v, 'lowpass', 1500, 90, to, .002); this.hiss(t + .08, .9, .24 * v, 'lowpass', 420, 60, to, .05); break;
      case 'pop': this.osc('sine', 260 * p * r, t, .07, this.env(t, .001, .4 * v, .07, to), 820 * p); this.hiss(t, .02, .2 * v, 'highpass', 2000, 2000, to, .001); break;
      case 'hic': this.osc('square', 310 * p * r, t, .07, this.env(t, .004, .09 * v, .07, to), 560 * p); this.osc('triangle', 520 * p, t + .06, .06, this.env(t + .06, .002, .16 * v, .05, to), 240); break;
      case 'shout': for (const [f, a] of [[1, .22], [1.5, .12], [2.02, .1]]) { const o = this.osc('sawtooth', 210 * f * p * r, t, .34, this.env(t, .012, a * v, .32, to), 150 * f * p); o.detune.value = 9 * f; } this.hiss(t, .26, .34 * v, 'bandpass', 1100 * p, 700, to, .01, 1.5); break;
      case 'inhale': this.hiss(t, .9, .45 * v, 'bandpass', 300, 2600, to, .7, 1.2); break;
      case 'hush': this.hiss(t, .7, .3 * v, 'highpass', 3600, 5200, to, .12, .7); this.osc('sine', 440, t, .9, this.env(t, .02, .08 * v, .85, to), 110); break;
      case 'crowd': for (let i = 0; i < 5; i++) this.hiss(t + i * .02, 1.1, .16 * v, 'bandpass', 600 + i * 260, 900 + i * 220, to, .22, 2.4); for (const f of [220, 277, 330]) this.osc('sawtooth', f, t, .9, this.env(t, .18, .03 * v, .7, to), f * 1.04); break;
      case 'zip': this.osc('sine', 520 * p, t, .13, this.env(t, .004, .09 * v, .13, to), 1900 * p); for (let i = 0; i < 5; i++) this.hiss(t + i * .018, .008, .07 * v, 'bandpass', 3200 + i * 260, 3000, to, .001, 3); break;
      case 'key': this.hiss(t, .022, .26 * v, 'bandpass', 2600 * r * p, 1800, to, .001, 1.4); this.osc('sine', 230 * r, t, .03, this.env(t, .001, .1 * v, .03, to), 120); break;
      case 'snap': this.hiss(t, .035, .6 * v, 'bandpass', 2300 * p, 1500, to, .001, 2.4); this.osc('sine', 1300 * p, t, .03, this.env(t, .001, .2 * v, .03, to), 700); break;
      case 'chain': for (let i = 0; i < 9; i++) { const u = t + i * .034; this.osc('square', 1300 + Math.random() * 1900, u, .03, this.env(u, .001, .045 * v, .03, to)); this.hiss(u, .02, .12 * v, 'highpass', 3000, 3000, to, .001); } break;
      case 'saw': for (let i = 0; i < 6; i++) this.hiss(t + i * .1, .08, .4 * v, 'bandpass', i % 2 ? 1500 : 2100, i % 2 ? 1900 : 1500, to, .02, 3); break;
      case 'drum': this.osc('sine', 150 * p, t, .22, this.env(t, .001, .6 * v, .2, to), 52); this.hiss(t, .1, .2 * v, 'lowpass', 1500, 500, to, .001); break;
      case 'clap': for (const d of [0, .011, .024]) this.hiss(t + d, .06, .36 * v, 'bandpass', 1300 * r, 1100, to, .001, 1.2); break;
      case 'rewind': this.osc('sawtooth', 240, t, .42, this.env(t, .05, .1 * v, .36, to), 1500); this.hiss(t, .4, .26 * v, 'bandpass', 700, 4200, to, .16, 1.6); break;
      case 'call': [76, 81, 76, 81].forEach((n, i) => this.osc('sine', midi(n), t + i * .12, .16, this.env(t + i * .12, .006, .16 * v, .14, to))); break;
      case 'drone': this.osc('sawtooth', 55 * p, t, 1.4, this.env(t, .3, .12 * v, 1, to), 82 * p); this.osc('sine', 110 * p, t, 1.4, this.env(t, .3, .16 * v, 1, to), 165 * p); break;
      case 'drip': this.osc('sine', 620 * r * p, t, .07, this.env(t, .001, .16 * v, .07, to), 1480 * p); this.osc('sine', 1240 * r * p, t + .05, .05, this.env(t + .05, .001, .05 * v, .05, to), 2100); break;
      case 'flap': for (let i = 0; i < 6; i++) this.hiss(t + i * .072, .05, .3 * v * (1 - i * .12), 'bandpass', 900 * r, 420, to, .012, .8); break;
      case 'groan': { const o = this.osc('sawtooth', 128 * p * r, t, .55, this.env(t, .07, .1 * v, .46, to), 92 * p); o.detune.linearRampToValueAtTime(70, t + .25); this.osc('triangle', 256 * p * r, t, .5, this.env(t, .09, .07 * v, .4, to), 180 * p); this.hiss(t, .4, .1 * v, 'bandpass', 520 * p, 360, to, .08, 2); break; }
      case 'yawn': this.osc('triangle', 210 * p, t, .9, this.env(t, .3, .12 * v, .55, to), 130 * p); this.hiss(t, .8, .14 * v, 'bandpass', 480, 260, to, .3, 1.6); break;
      case 'creak': for (let i = 0; i < 9; i++) { const u = t + i * .042 + Math.random() * .012; this.osc('sawtooth', (230 + i * 22 + Math.random() * 40) * p, u, .026, this.env(u, .002, .06 * v, .026, to), 180 * p); } this.hiss(t, .36, .07 * v, 'bandpass', 900 * p, 1500, to, .05, 4); break;
      case 'spring': this.osc('sine', 190 * p, t, .34, this.env(t, .002, .3 * v, .32, to), 620 * p); for (let i = 0; i < 6; i++) this.osc('triangle', (900 + (i % 2) * 260) * p, t + .02 + i * .034, .04, this.env(t + .02 + i * .034, .001, .07 * v * (1 - i * .14), .04, to)); this.hiss(t, .05, .3 * v, 'bandpass', 2100, 1300, to, .001, 1.6); break;
      case 'toast': this.osc('sine', 1318 * p, t, 1.1, this.env(t, .002, .24 * v, 1.05, to)); this.osc('sine', 1318 * 2.76 * p, t, .5, this.env(t, .001, .07 * v, .45, to)); this.osc('square', 210, t, .05, this.env(t, .001, .1 * v, .05, to), 380); break;
      case 'siren': for (let i = 0; i < 2; i++) { const o = this.osc('sawtooth', 520 * p, t + i * .34, .32, this.env(t + i * .34, .02, .09 * v, .28, to), 860 * p); o.frequency.exponentialRampToValueAtTime(520 * p, t + i * .34 + .33); } this.hiss(t, .5, .06 * v, 'bandpass', 1500, 2200, to, .1, 2); break;
      case 'growl': { const o = this.osc('sawtooth', 64 * p * r, t, .5, this.env(t, .04, .2 * v, .44, to), 46 * p); for (let i = 1; i < 8; i++) o.detune.setValueAtTime(i % 2 ? 180 : -120, t + i * .055); this.hiss(t, .42, .22 * v, 'lowpass', 520 * p, 240, to, .05, 2); break; }
      case 'wheels': for (let i = 0; i < 7; i++) this.hiss(t + i * .055, .04, .16 * v, 'bandpass', 760 * p * r + (i % 2) * 220, 620, to, .006, 2.6); this.hiss(t, .42, .16 * v, 'lowpass', 420 * p, 300, to, .05); break;
      case 'buzz': this.osc('square', 118 * p, t, .16, this.env(t, .004, .1 * v, .15, to)); this.osc('square', 121 * p, t, .16, this.env(t, .004, .1 * v, .15, to)); break;
      case 'gate': this.hiss(t, .32, .34 * v, 'bandpass', 520, 900, to, .06, 1.4); for (let i = 0; i < 5; i++) this.hiss(t + i * .06, .03, .2 * v, 'bandpass', 1300, 900, to, .002, 2); this.osc('sine', 96, t + .3, .28, this.env(t + .3, .001, .6 * v, .26, to), 38); this.hiss(t + .3, .08, .4 * v, 'lowpass', 1900, 300, to, .001); break;
      case 'gavel': for (const d of [0, .16]) { this.osc('sine', 250 * p, t + d, .12, this.env(t + d, .001, .55 * v, .11, to), 90); this.hiss(t + d, .05, .4 * v, 'bandpass', 1700, 800, to, .001, 1.3); } break;
      case 'stick': this.osc('sine', 330 * p * r, t, .06, this.env(t, .001, .22 * v, .06, to), 200); this.hiss(t, .04, .22 * v, 'lowpass', 1700, 600, to, .001); break;
      case 'peel': this.hiss(t, .16, .26 * v, 'highpass', 1700 * p, 5200, to, .05, 1); this.osc('sine', 480 * p, t, .1, this.env(t, .004, .06 * v, .1, to), 820); break;
      case 'no': this.osc('triangle', 170, t, .12, this.env(t, .003, .2 * v, .11, to), 130); this.osc('triangle', 150, t + .11, .16, this.env(t + .11, .003, .2 * v, .15, to), 110); break;
    }
  }
}
