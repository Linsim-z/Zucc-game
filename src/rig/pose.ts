/**
 * POSA = l'insieme dei canali che descrivono un fotogramma.
 *
 * Unità: pixel della tavola originale (un personaggio è alto ~330) e gradi.
 * Convenzioni (personaggio rivolto a DESTRA):
 *  - arti (a*):  0 = braccio lungo il corpo, +90 = in avanti, -90 = indietro, 180 = in alto
 *  - corpo/testa/piede: positivo = si piega in avanti (senso orario)
 *  - piedi (f*): posizione della suola rispetto al punto a terra sotto il personaggio
 */
export const CH = [
  'x', 'y',            // spostamento bacino
  'rot',               // rotazione di tutto il corpo (capriole)
  'yaw',               // giro su se stesso (piroette): 0 = tre quarti, -40 = di fronte, -220 = di schiena, -360 = giro intero
  'sx', 'sy',          // schiaccia e allunga
  'air',               // 0 = schiaccia dai piedi, 1 = dal centro del corpo
  'hip', 'tor',        // inclinazione bacino / busto
  'tsx', 'tsy',        // respiro del busto
  'head', 'hx', 'hy',  // testa (rotazione assoluta) e spostamento
  'aN0', 'aN1', 'aN2', // braccio vicino: omero, avambraccio, mano
  'aF0', 'aF1', 'aF2', // braccio lontano
  'ab',                // braccia aperte di lato (0 = lungo i fianchi, 90 = a croce)
  'sip',               // 1 = quello che ha in mano è alla bocca (vedi `sip` in rig.ts)
  'fNx', 'fNy', 'fNr', // piede vicino
  'fFx', 'fFy', 'fFr', // piede lontano
  'e0', 'e1', 'e2', 'e3', // canali liberi per gli accessori (ologrammi, aquilone, ...)
] as const;

export type Ch = (typeof CH)[number];
export type Pose = { [K in Ch]: number } & {
  /** gambe della tavola (posa ferma) oppure gambe di profilo (movimento) */
  legs: 'ref' | 'run';
  /** dove sta il braccio lontano: 0 = come nella tavola, 1 = davanti al busto, -1 = dietro a tutto */
  armFz: 0 | 1 | -1;
};

export function zeroPose(): Pose {
  const p = { legs: 'ref', armFz: 0 } as Pose;
  for (const c of CH) p[c] = 0;
  p.sx = p.sy = p.tsx = p.tsy = 1;
  return p;
}

export function copyPose(dst: Pose, src: Pose) {
  for (const c of CH) dst[c] = src[c];
  dst.legs = src.legs; dst.armFz = src.armFz;
  return dst;
}

/**
 * Passaggio morbido fra animazioni ("inerziale"): quando cambia clip si memorizza la
 * differenza fra la posa mostrata e quella nuova, e la si fa sparire in poco tempo.
 * Niente scatti, e la nuova animazione risponde subito.
 */
export class PoseBlender {
  private off: Record<string, number> = {};
  private vel: Record<string, number> = {};
  private last = zeroPose();
  private prev = zeroPose();
  private t = 1; private dur = 0.0001; private started = false;

  begin(target: Pose, dur: number, dt: number) {
    if (!this.started) return;
    for (const c of CH) {
      let d = this.last[c] - target[c];
      const ang = c === 'rot' || c === 'yaw'; if (ang) d = ((d + 180) % 360 + 360) % 360 - 180;
      this.off[c] = d;
      this.vel[c] = dt > 0 ? (this.last[c] - this.prev[c]) / dt * 0.35 : 0;
      if (ang) this.vel[c] = 0;
    }
    this.t = 0; this.dur = Math.max(0.0001, dur);
  }

  apply(p: Pose, dt: number): Pose {
    copyPose(this.prev, this.last);
    if (this.started && this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.dur);
      const u = this.t, k = (1 - u) * (1 - u) * (1 + 2 * u);       // 1 -> 0 con derivate nulle
      const v = u * (1 - u) * (1 - u) * this.dur;                    // eredita un po' della velocità
      for (const c of CH) p[c] += (this.off[c] || 0) * k + (this.vel[c] || 0) * v;
    }
    this.started = true;
    copyPose(this.last, p);
    return p;
  }
  /** a metà di un giro la gamba vicina diventa la lontana e viceversa: anche gli scarti in corso si scambiano */
  swapLegs() {
    for (const o of [this.off, this.vel, this.last, this.prev] as Record<string, number>[]) for (const k of ['x', 'y', 'r']) { const a = o['fN' + k]; o['fN' + k] = o['fF' + k]; o['fF' + k] = a; }
  }
  get current() { return this.last; }
  reset() { this.started = false; this.t = 1; }
}
