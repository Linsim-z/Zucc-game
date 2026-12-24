/** MOVIMENTI A TEMPO: durano quanto si chiede e si possono aspettare, `await tw.run(.6, q => …)`. Chi li possiede chiama `update` a ogni fotogramma. */
export class Tweens {
  private all: { t: number; T: number; f: (q: number) => void; ok: () => void }[] = [];
  run(T: number, f: (q: number) => void) { return new Promise<void>(ok => { this.all.push({ t: 0, T, f, ok }); }); }
  update(dt: number) { for (const w of [...this.all]) { w.t += dt; w.f(Math.min(1, w.t / w.T)); if (w.t >= w.T) { this.all.splice(this.all.indexOf(w), 1); w.ok(); } } }
}
