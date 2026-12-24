import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader, Texture } from 'pixi.js';
import { DEG, clamp, lerp, noise1, sstep } from '../engine/math';
import { Pose, zeroPose } from './pose';
import { Kind, REST, View, ViewTable, lateral, side, wrap } from './yaw';

export type V2 = [number, number];

/** json prodotto da tools/art/build_characters.py */
export interface AtlasDef {
  scale: number; width: number; height: number; ground: V2; flip: boolean; leg: number;
  frames: Record<string, { x: number; y: number; w: number; h: number; ox: number; oy: number; cells: string; s?: number }>;
  /** misure per passare dal tre quarti alle viste di fronte e di schiena */
  views: { head: ViewTable; torso: ViewTable; hair?: ViewTable };
}

/** Zona morbida (ciocca, lembo, catena): ruota attorno ad `a`, sempre di più verso la punta `t`. */
export interface BenderDef {
  part: string | string[];
  a: V2; t: V2;             // attaccatura e punta, in coordinate tavola
  r: number;                // raggio d'influenza laterale
  bone?: BoneName;          // osso a cui è attaccata (default: quello della parte)
  pow?: number;             // >1 = si piega soprattutto la punta
  k?: number; c?: number;   // rigidezza e smorzamento
  air?: number;             // quanto sente l'aria
  inert?: number;           // quanto sente gli scossoni
  breeze?: number;          // ondeggio a riposo
  grav?: number;            // peso
  max?: number;             // gradi massimi
  keep?: [number, number, number, number]; // cerchio protetto: x, y, raggio interno, raggio esterno
}

/** Tutte le coordinate sono quelle della tavola: si leggono direttamente dall'immagine. */
export interface RigDef {
  hips: V2; waist: V2; neck: V2;
  armN: [V2, V2, V2, V2]; armF: [V2, V2, V2, V2];   // spalla, gomito, polso, punta
  legN: [V2, V2, V2, V2]; legF: [V2, V2, V2, V2];   // anca, ginocchio, caviglia, punta (posa ferma)
  /** anche delle gambe di profilo rispetto al centro del bacino */
  runHipN?: V2; runHipF?: V2;
  /** giunti del braccio lontano "da movimento" (parte runArmF), se il disegno ne ha uno a sé */
  runArmF?: [V2, V2, V2, V2];
  order: string[];          // dal fondo verso chi guarda
  bind?: Record<string, BoneName | BoneName[] | 'coat'>;
  /** zone rigide di un arto (racchetta, bottiglia, mano): cerchio x, y, r che segue solo quell'osso */
  rigid?: { part: string; bone: BoneName; at: [number, number, number] }[];
  benders: BenderDef[];
  unflip?: string[];        // parti da non specchiare quando si gira (la Z!)
  /**
   * Le braccia a metà di un giro, viste di fronte. Lì il disegno del braccio vicino e quello del
   * lontano si scambiano di posto: se le mani sono simmetriche (o al centro, quando reggono qualcosa
   * che passa da una all'altra) lo scambio non si vede. Per ogni mano: distanza dal centro, altezza
   * da terra (negativa), angolo della mano. Se manca la mano resta lungo il fianco; se manca tutto,
   * il braccio lontano resta anche dietro al busto.
   */
  front?: { N?: [number, number, number]; F?: [number, number, number] };
  /**
   * Portare qualcosa alla bocca (la bottiglia di BECALE). Con il canale `sip` della posa l'attrezzo finisce
   * con `tip` esattamente su `mouth`, dovunque sia la testa, e il braccio alzato lo raggiunge in `grip`.
   * Il braccio alzato è un disegno a parte (armUp, con palm dietro e grip davanti all'attrezzo): `arm` sono
   * spalla, gomito e presa di quel disegno.
   */
  sip?: { mouth: V2; tip: V2; grip: V2; arm: [V2, V2, V2] };
  shoulders?: number;       // mezza larghezza delle spalle di fronte (se manca si misura sul busto)
  stance?: number;          // mezza distanza fra i piedi di fronte
}

const BONES = ['hips', 'torso', 'head', 'uN', 'lN', 'hN', 'uF', 'lF', 'hF', 'tN', 'sN', 'oN', 'tF', 'sF', 'oF', 'TN', 'SN', 'ON', 'TF', 'SF', 'OF', 'vF', 'mF', 'kF'] as const;
export type BoneName = (typeof BONES)[number];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;

interface Part {
  name: string; first: number; count: number; idxFirst: number; idxCount: number;
  bx: Float32Array; by: Float32Array;          // posizione di riposo
  bone: Uint8Array; w: Float32Array; nb: number; // nb ossa per vertice
  bend: { b: Bender; s: Float32Array }[];
  unflip: boolean; cx: number; visible: boolean;
  view: View | null; head: boolean;            // vista (testa e busto) e se gira con la testa
  center: number; fade: V2 | null;             // cose attaccate al davanti del busto: quanto si avvicinano all'asse, quando spariscono
  coat: boolean;
  horn: Kind | null;                           // il megafono: di lato (Q) o puntato verso di noi (F)
}

interface Bender {
  def: Required<Omit<BenderDef, 'keep' | 'part'>>; ax: number; ay: number; dx: number; dy: number; len: number;
  phi: number; vel: number; seed: number; px: number; py: number; vx: number; vy: number; bone: number; fresh: boolean;
}

const vertex = /* glsl */`
in vec2 aPosition; in vec2 aUV; in vec2 aShow; out vec2 vUV; out vec2 vShow;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
uniform vec4 uBoil; // ampiezza, seme, -, -
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
void main(){
  vec2 c = floor(aPosition / 9.0) + uBoil.y * 17.0;
  vec2 j = (vec2(h(c), h(c + 41.3)) - .5) * uBoil.x;   // linea "viva", come in un cartone ripassato a mano
  vec3 p = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition + j, 1.0);
  gl_Position = vec4(p.xy, 0.0, 1.0); vUV = aUV; vShow = aShow;
}`;
const fragment = /* glsl */`
in vec2 vUV; in vec2 vShow; out vec4 finalColor;  // vShow: opacità, riflessi dei capelli da spegnere
uniform sampler2D uTexture; uniform vec4 uColor;
uniform vec4 uFlash;   // colore pieno (rgb) e quantità (a)
uniform vec4 uAmb;     // tinta dell'ambiente (rgb) e luminosità dei neri (a)
uniform vec4 uHair;    // colore pieno dei capelli
void main(){
  vec4 t = texture(uTexture, vUV, -0.7);
  t.rgb = mix(t.rgb, min(t.rgb, uHair.rgb * t.a), vShow.y);
  vec3 c = t.rgb * uAmb.rgb + vec3(uAmb.a) * t.a;
  c = mix(c, uFlash.rgb * t.a, uFlash.a);
  finalColor = vec4(c, t.a) * uColor * vShow.x;
}`;
let program: GlProgram | null = null;
const FAMILY = { head: 'head', torso: 'torso', hairBack: 'hair' } as const;
/** "headF" -> vista di fronte della testa, e così via */
const viewOf = (name: string) => { const m = /^(head|torso|hairBack)([FB]?)$/.exec(name); return m ? { base: m[1] as keyof typeof FAMILY, kind: (m[2] || 'Q') as Kind } : null; };
/** parti che stanno in mano o fanno parte del braccio lontano; quelle del braccio alzato */
const FAR = new Set(['armF', 'runArmF', 'gloveF', 'mega', 'megaF', 'armUp', 'palm', 'bottle', 'grip']), UP = new Set(['armUp', 'palm', 'grip']);
const SHOE = 11.5;                              // centro della scarpa rispetto alla caviglia, di profilo

export class Rig {
  readonly mesh: Mesh<Geometry, Shader>;
  readonly parts: Part[] = [];
  readonly def: RigDef; readonly atlas: AtlasDef;
  /** altezza del bacino da terra, in px tavola */
  readonly H: number;
  readonly L: number;
  /** verso in cui è specchiato il disegno: lo decide turn() */
  facing = 1;
  /** +1: il braccio e la gamba "vicini" sono davvero dal lato di chi guarda; -1: sono passati dietro (piroette) */
  lat = 1;
  /** quanto rendere simmetriche braccia (sym) e altezza dei piedi (symFeet) quando è di fronte */
  sym = 1; symFeet = 1;
  /** segno della capriola rispetto al disegno */
  rotK = 1;
  wind = 0;
  /** posa della tavola: tutte le animazioni partono da qui */
  readonly rest: Pose;
  /** velocità del personaggio in px tavola/s, già nel verso in cui guarda */
  vx = 0; vy = 0;
  private pos: Float32Array; private posBuf: Buffer; private show: Float32Array; private showBuf: Buffer; private idxBuf: Buffer; private allIdx: Uint16Array;
  private tb = REST; private th = REST; private cb = 1; private ch = 1; private mr = 1;   // angolo e "di fianco" di corpo e testa; mr = testa specchiata rispetto al corpo
  private plain = true; private faded = false; private runArm = false; private up = false;
  private frontArm: Record<'N' | 'F' | 'R', { b: V2; l: V2; h: number }>; private span: number; private reach: number; private upLen: V2;
  private bones = new Float64Array(BONES.length * 6);     // a b c d tx ty (spazio di riposo -> modello)
  private bind = new Float64Array(BONES.length * 2); private bind0: Float64Array;
  private benders: Bender[] = [];
  private order: string[]; private orderKey = '';
  private g: V2; private flip: boolean;
  private bendA: { N: number[]; F: number[]; R: number[] };
  private lens: Record<string, [number, number, number, number, number]> = {}; // l1,l2,ang1,ang2,altezza caviglia
  private boilT = 0; private time = Math.random() * 50;
  boil = 0.9;

  constructor(texture: Texture, atlas: AtlasDef, def: RigDef) {
    this.atlas = atlas; this.def = def; this.g = atlas.ground; this.flip = atlas.flip;
    this.order = def.order.flatMap(n => n === 'armF' && atlas.frames.runArmF ? ['armF', 'runArmF'] : [n]);
    const P = (v: V2): V2 => this.toModel(v);
    const set = (b: BoneName, v: V2) => { this.bind[BI[b] * 2] = v[0]; this.bind[BI[b] * 2 + 1] = v[1]; };
    const hips = P(def.hips); this.H = -hips[1]; this.L = atlas.leg;
    set('hips', hips); set('torso', P(def.waist)); set('head', P(def.neck));
    const aN = def.armN.map(P) as V2[], aF = def.armF.map(P) as V2[];
    set('uN', aN[0]); set('lN', aN[1]); set('hN', aN[2]); set('uF', aF[0]); set('lF', aF[1]); set('hF', aF[2]);
    const aR = (def.sip ? [...def.sip.arm, def.sip.arm[2]] : def.runArmF ?? def.armF).map(P) as V2[]; set('vF', aR[0]); set('mF', aR[1]); set('kF', aR[2]);
    const lN = def.legN.map(P) as V2[], lF = def.legF.map(P) as V2[];
    set('tN', lN[0]); set('sN', lN[1]); set('oN', lN[2]); set('tF', lF[0]); set('sF', lF[1]); set('oF', lF[2]);
    const L = this.L, run: V2[] = [[0, -L], [0, -L * .5], [0, -21.5], [28, -4]];
    for (const s of ['N', 'F'] as const) { set(('T' + s) as BoneName, run[0]); set(('S' + s) as BoneName, run[1]); set(('O' + s) as BoneName, run[2]); }
    const ang = (a: V2, b: V2) => Math.atan2(b[0] - a[0], b[1] - a[1]) / DEG;
    const dist = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.bendA = { N: [ang(aN[0], aN[1]), ang(aN[1], aN[2]), ang(aN[2], aN[3])], F: [ang(aF[0], aF[1]), ang(aF[1], aF[2]), ang(aF[2], aF[3])], R: [ang(aR[0], aR[1]), ang(aR[1], aR[2]), ang(aR[2], aR[3])] };
    for (const [k, j] of [['refN', lN], ['refF', lF], ['runN', run], ['runF', run]] as [string, V2[]][])
      this.lens[k] = [dist(j[0], j[1]), dist(j[1], j[2]), ang(j[0], j[1]), ang(j[1], j[2]), -j[2][1]];

    this.upLen = [dist(aR[0], aR[1]), dist(aR[1], aR[2])];
    const r = this.rest = zeroPose();
    [r.aN0, r.aN1, r.aN2] = this.bendA.N; [r.aF0, r.aF1, r.aF2] = this.bendA.F;
    r.fNx = lN[2][0]; r.fFx = lF[2][0];
    this.bind0 = this.bind.slice();

    // ---- braccia di fronte: le mani vanno al loro posto e i gomiti restano in fuori
    const tt = atlas.views.torso, sy = (aN[0][1] + aF[0][1]) / 2, ti = clamp(Math.round((sy - tt.y) / 10), 0, tt.C.length - 1);
    this.span = def.shoulders ?? Math.max(12, (tt.C[ti] - tt.L[ti]) * tt.k - 10); this.reach = def.stance ?? 13;
    const hang: [number, number, number] = [this.span + 3, sy + .96 * Math.min(...[aN, aF].map(j => dist(j[0], j[1]) + dist(j[1], j[2]))), 6];   // altrimenti: lungo i fianchi
    const bent = (j: V2[], [x, y, h]: [number, number, number], e = 1) => {
      let l1 = dist(j[0], j[1]), l2 = dist(j[1], j[2]); const dx = this.span - x, dy = y - sy, d0 = Math.hypot(dx, dy), k = Math.min(1.3, Math.max(1, d0 / (l1 + l2) * 1.001)), f: V2 = [k, k]; l1 *= k; l2 *= k;
      const d = clamp(d0, Math.abs(l1 - l2) + 1, l1 + l2 - .01), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), a = Math.atan2(dx, dy) - q;
      return { b: [a / DEG, Math.atan2(dx - Math.sin(a) * l1, dy - Math.cos(a) * l1) / DEG] as V2, l: f, h: h * e };
    };
    this.frontArm = { N: bent(aN, def.front?.N ?? hang), F: bent(aF, def.front?.F ?? hang, def.front?.F ? -1 : 1), R: bent(aR, def.front?.F ?? hang, def.front?.F ? -1 : 1) };

    const chains: Record<string, [BoneName[], V2[]]> = {
      armN: [['uN', 'lN', 'hN'], aN], armF: [['uF', 'lF', 'hF'], aF], runArmF: [['vF', 'mF', 'kF'], aR], armUp: [['vF', 'mF'], aR],
      legN: [['tN', 'sN', 'oN'], lN], legF: [['tF', 'sF', 'oF'], lF],
      runN: [['TN', 'SN', 'ON'], run], runF: [['TF', 'SF', 'OF'], run],
    };

    // ---- mesh: una griglia per ogni parte, tutto in un'unica draw call
    const posA: number[] = [], uvA: number[] = [], idxA: number[] = [];
    for (const [name, f] of Object.entries(atlas.frames)) {
      if (name === 'kite') continue;
      const sc = f.s ?? atlas.scale, CELL = Math.round(10 * sc), v = viewOf(name), base = v?.base ?? name;
      const cols = Math.ceil(f.w / CELL), rows = Math.ceil(f.h / CELL), map = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
      const first = posA.length / 2, idxFirst = idxA.length;
      const vid = (i: number, j: number) => {
        const k = j * (cols + 1) + i; if (map[k] >= 0) return map[k];
        const px = Math.min(i * CELL, f.w), py = Math.min(j * CELL, f.h);
        map[k] = posA.length / 2; posA.push(f.ox + px / sc, f.oy + py / sc); uvA.push((f.x + px) / atlas.width, (f.y + py) / atlas.height);
        return map[k];
      };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (f.cells[j * cols + i] === '1') {
        const a = vid(i, j), b = vid(i + 1, j), c = vid(i + 1, j + 1), d = vid(i, j + 1); idxA.push(a, b, c, a, c, d);
      }
      const count = posA.length / 2 - first;
      const bx = new Float32Array(count), by = new Float32Array(count);
      for (let i = 0; i < count; i++) { bx[i] = posA[(first + i) * 2]; by[i] = posA[(first + i) * 2 + 1]; }
      const spec = def.bind?.[base] ?? (name in chains ? chains[name][0] : base === 'head' || base === 'hairBack' ? 'head' : name === 'mega' || name === 'megaF' ? (def.bind?.mega ?? 'hF') : name === 'bottle' ? 'hF' : name === 'palm' || name === 'grip' ? 'kF' : name === 'gloveN' ? 'lN' : name === 'gloveF' ? 'lF' : name === 'sash' ? 'hips' : 'torso');
      let nb = 1, bone: Uint8Array, w: Float32Array;
      if (typeof spec === 'string' && spec !== 'coat') { bone = new Uint8Array(count).fill(BI[spec]); w = new Float32Array(count).fill(1); }
      else if (spec === 'coat') {           // cappotto: in basso segue un po' le cosce
        nb = 3; bone = new Uint8Array(count * 3); w = new Float32Array(count * 3);
        const y0 = this.bind[BI.torso * 2 + 1] + 6;
        for (let i = 0; i < count; i++) {
          const s = sstep(y0, -18, by[i]) * .62, e = sstep(-40, 45, bx[i] - (v?.kind === 'Q' ? hips[0] : 0)), far = v?.kind === 'B' ? 1 - e : e;
          bone.set([BI.torso, BI.TN, BI.TF], i * 3); w.set([1 - s, s * (1 - far), s * far], i * 3);
        }
      } else {
        const ch = spec as BoneName[]; nb = ch.length; bone = new Uint8Array(count * nb); w = new Float32Array(count * nb);
        const src = Object.values(chains).find(c => c[0].includes(ch[0]))!, off = src[0].indexOf(ch[0]);
        const rigid = (def.rigid ?? []).filter(q => q.part === name).map(q => ({ q: ch.indexOf(q.bone), c: P([q.at[0], q.at[1]]), r: q.at[2] }));
        for (let i = 0; i < count; i++) {
          let sum = 0; const ws: number[] = [];
          for (let q = 0; q < nb; q++) {
            const A = src[1][off + q], B = src[1][off + q + 1], ex = B[0] - A[0], ey = B[1] - A[1], l2 = ex * ex + ey * ey;
            const t = clamp(((bx[i] - A[0]) * ex + (by[i] - A[1]) * ey) / l2), d = Math.hypot(bx[i] - A[0] - ex * t, by[i] - A[1] - ey * t);
            const v = 1 / Math.pow(d + 1.5, 6); ws.push(v); sum += v;
          }
          let hold = 0, hq = 0; for (const z of rigid) { const h = 1 - sstep(z.r, z.r + 9, Math.hypot(bx[i] - z.c[0], by[i] - z.c[1])); if (h > hold) { hold = h; hq = z.q; } }
          for (let q = 0; q < nb; q++) { bone[i * nb + q] = BI[ch[q]]; w[i * nb + q] = ws[q] / sum * (1 - hold) + (q === hq ? hold : 0); }
        }
      }
      const unflip = (def.unflip ?? ['emblem']).includes(name);
      const onChest = name === 'emblem' && spec === 'torso';
      this.parts.push({
        name, first, count, idxFirst, idxCount: idxA.length - idxFirst, bx, by, bone, w, nb, bend: [], unflip, cx: f.ox + f.w / sc / 2, visible: true, coat: spec === 'coat', horn: name === 'mega' ? 'Q' : name === 'megaF' ? 'F' : null,
        view: v && new View(v.kind, atlas.views[FAMILY[v.base]]!, bx, by, base === 'head'), head: base === 'head' || base === 'hairBack',
        center: onChest ? 0 : name === 'sash' ? .3 : 1, fade: onChest ? [60, 85] : name === 'sash' ? [80, 110] : null,
      });
    }

    for (const p of this.parts) if (p.view) this.views.set(p.name, p.view);

    // ---- zone morbide
    for (const b of def.benders) {
      const a = P(b.a), t = P(b.t), parts = Array.isArray(b.part) ? b.part : [b.part];
      const bone = b.bone ?? (parts[0] === 'head' || parts[0] === 'hairBack' ? 'head' : parts[0] === 'sash' ? 'hips' : parts[0] === 'armN' ? 'uN' : parts[0] === 'armF' ? 'uF' : 'torso');
      const def2 = { pow: 1.4, k: 90, c: 7, air: 1, inert: 1, breeze: 1, grav: 1, max: 55, ...b, bone } as Bender['def'];
      const B: Bender = { def: def2, ax: a[0], ay: a[1], dx: t[0] - a[0], dy: t[1] - a[1], len: dist(a, t), phi: 0, vel: 0, seed: this.benders.length * 3.7, px: 0, py: 0, vx: 0, vy: 0, bone: BI[bone], fresh: true };
      this.benders.push(B);
      const keep = b.keep ? [...P([b.keep[0], b.keep[1]]), b.keep[2], b.keep[3]] : null;
      for (const p of this.parts) if (parts.includes(viewOf(p.name)?.base ?? p.name)) {
        const s = new Float32Array(p.count), X = p.view ? p.view.ex : p.bx; let any = false;
        for (let i = 0; i < p.count; i++) {
          const rx = X[i] - B.ax, ry = p.by[i] - B.ay, u = (rx * B.dx + ry * B.dy) / (B.len * B.len);
          if (u <= 0) continue;
          const lat = Math.abs(rx * B.dy - ry * B.dx) / B.len, rr = b.r * (0.75 + 0.45 * Math.min(u, 1.2));
          let v = Math.pow(Math.min(u, 1.25), def2.pow) * Math.exp(-Math.pow(lat / rr, 2));
          if (keep) v *= sstep(keep[2], keep[3], Math.hypot(X[i] - keep[0], p.by[i] - keep[1]));
          if (v > 0.004) { s[i] = v; any = true; }
        }
        if (any) p.bend.push({ b: B, s });
      }
    }

    this.pos = new Float32Array(posA); this.allIdx = new Uint16Array(idxA);
    this.posBuf = new Buffer({ data: this.pos, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    this.show = new Float32Array(posA.length); for (let i = 0; i < posA.length; i += 2) this.show[i] = 1; this.showBuf = new Buffer({ data: this.show, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    this.idxBuf = new Buffer({ data: new Uint16Array(idxA), usage: BufferUsage.INDEX | BufferUsage.COPY_DST });
    const geometry = new Geometry({ attributes: { aPosition: { buffer: this.posBuf, format: 'float32x2', stride: 8, offset: 0 }, aUV: { buffer: new Float32Array(uvA), format: 'float32x2', stride: 8, offset: 0 }, aShow: { buffer: this.showBuf, format: 'float32x2', stride: 8, offset: 0 } }, indexBuffer: this.idxBuf });
    program ??= GlProgram.from({ vertex, fragment, name: 'zucc-rig' });
    this.mesh = new Mesh({ geometry, shader: Rig.makeShader(texture, this.atlas.views.head.hair) });
    this.mesh.cullable = false;
    this.solve(this.rest, 0);
  }

  static makeShader(texture: Texture, hair?: ViewTable['hair']) {
    return new Shader({
      glProgram: program!, resources: {
        uTexture: texture.source, uSampler: texture.source.style,
        rig: { uBoil: { value: new Float32Array([0, 0, 0, 0]), type: 'vec4<f32>' }, uFlash: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' }, uAmb: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' }, uHair: { value: new Float32Array([...(hair ?? [1, 1, 1]), 1]), type: 'vec4<f32>' } },
      },
    });
  }
  get uniforms() { return (this.mesh.shader as Shader).resources.rig.uniforms as { uBoil: Float32Array; uFlash: Float32Array; uAmb: Float32Array }; }

  /** da coordinate tavola a coordinate modello (origine a terra, sempre rivolto a destra) */
  toModel(v: V2): V2 { return [this.flip ? this.g[0] - v[0] : v[0] - this.g[0], v[1] - this.g[1]]; }

  /** posizione attuale di un punto attaccato a un osso (coordinate modello) */
  point(bone: BoneName, v: V2, model = false): V2 {
    let [x, y] = model ? v : this.toModel(v); const o = BI[bone] * 6, m = this.bones;
    if (bone === 'head') x *= this.ch; else if (bone === 'torso' || bone === 'hips') x *= this.cb;
    return [m[o] * x + m[o + 2] * y + m[o + 4], m[o + 1] * x + m[o + 3] * y + m[o + 5]];
  }
  /** da che parte guarda, in modo continuo: 1 = destra, 0 = verso di noi (o di spalle), -1 = sinistra */
  get side() { return this.facing * this.cb; }
  /** quanto è girato, 0..180 (0 = di fronte, 40 = tavola, 180 = di spalle) */
  get angle() { return this.tb; }

  /**
   * Gira il personaggio: gradi con segno, vedi yaw.ts. Restituisce il verso in cui specchiare il disegno.
   * La testa ha un angolo tutto suo, così può arrivare prima del corpo.
   */
  turn(body: number, head = body) {
    const b = wrap(body), h = wrap(head), m = Math.abs(b) < 1e-6 ? this.facing : Math.sign(b);
    if (m !== this.facing) { this.facing = m; for (const q of this.benders) { q.px = -q.px; q.vx = -q.vx; } }
    this.tb = Math.abs(b); this.th = Math.abs(h); this.cb = side(this.tb); this.ch = side(this.th); this.mr = (h < 0 ? -1 : 1) * m;
    if (Math.abs(this.tb - REST) < .01) this.tb = REST; if (Math.abs(this.th - REST) < .01) this.th = REST;
    return m;
  }
  /** mano (o attrezzo) del braccio lontano, qualunque sia il disegno in uso */
  handF(k = 1): V2 { const run = this.runArm, c = run ? this.def.runArmF! : this.def.armF; return this.point(run ? 'kF' : 'hF', [lerp(c[2][0], c[3][0], k), lerp(c[2][1], c[3][1], k)]); }
  handN(k = 1): V2 { const c = this.def.armN; return this.point('hN', [lerp(c[2][0], c[3][0], k), lerp(c[2][1], c[3][1], k)]); }
  boneAngle(bone: BoneName) { const o = BI[bone] * 6; return Math.atan2(this.bones[o + 1], this.bones[o]) / DEG; }

  private setBone(b: number, x: number, y: number, cw: number, sx = 1, sy = 1) {
    const r = cw * DEG, c = Math.cos(r), s = Math.sin(r), o = b * 6, m = this.bones, bx = this.bind[b * 2], by = this.bind[b * 2 + 1];
    const A = c * sx, B = s * sx, C = -s * sy, D = c * sy;
    m[o] = A; m[o + 1] = B; m[o + 2] = C; m[o + 3] = D; m[o + 4] = x - (A * bx + C * by); m[o + 5] = y - (B * bx + D * by);
  }
  private at(b: number, x: number, y: number): V2 { const o = b * 6, m = this.bones; return [m[o] * x + m[o + 2] * y + m[o + 4], m[o + 1] * x + m[o + 3] * y + m[o + 5]]; }
  private bx(b: BoneName) { return this.bind[BI[b] * 2]; }
  private by(b: BoneName) { return this.bind[BI[b] * 2 + 1]; }

  /** come setBone, ma allunga o accorcia l'osso lungo la sua direzione (scorcio) */
  private setLimb(b: number, x: number, y: number, cw: number, rest: number, f: number) {
    if (f === 1) return this.setBone(b, x, y, cw);
    const r = cw * DEG, c = Math.cos(r), s = Math.sin(r), o = b * 6, m = this.bones, bx = this.bind[b * 2], by = this.bind[b * 2 + 1], ux = Math.sin(rest * DEG), uy = Math.cos(rest * DEG);
    const p = 1 + (f - 1) * ux * ux, q = (f - 1) * ux * uy, t = 1 + (f - 1) * uy * uy, A = c * p - s * q, B = s * p + c * q, C = c * q - s * t, D = s * q + c * t;
    m[o] = A; m[o + 1] = B; m[o + 2] = C; m[o + 3] = D; m[o + 4] = x - (A * bx + C * by); m[o + 5] = y - (B * bx + D * by);
  }

  /**
   * Un braccio. Gli angoli della posa valgono nel piano in cui il personaggio cammina: qui diventano
   * una direzione nello spazio (avanti, giù, verso il centro) e poi si guardano dall'angolo giusto.
   */
  private arm(s: 'N' | 'F' | 'R', ta: number, a: [number, number, number], ab: number) {
    const [u, l, h] = (s === 'R' ? ['vF', 'mF', 'kF'] : ['u' + s, 'l' + s, 'h' + s]).map(n => BI[n as BoneName]), B = this.bendA[s], b = this.bind, F = this.frontArm[s];
    const c = this.cb, out = (s === 'N' ? -1 : 1) * this.lat, xn = this.bx('uN'), xf = b[(s === 'R' ? BI.vF : BI.uF) * 2], my = (this.by('uN') + b[(s === 'R' ? BI.vF : BI.uF) * 2 + 1]) / 2, half = (xf - xn) / 2;
    const sh = this.at(BI.torso, (xn + xf) / 2 * c + out * half * lateral(this.tb, this.span / half), lerp(my, b[u * 2 + 1], c));
    const w = (1 - c) * this.sym, kd = clamp(Math.cos(this.tb * DEG) / Math.cos(REST * DEG), -1, 1), cab = Math.cos(ab * DEG), sab = Math.sin(ab * DEG);
    const dir = (ang: number, front: number, len = 1): V2 => {               // -> angolo sullo schermo, scorcio
      if (c === 1 && !ab) return [ang, 1];
      let f = Math.sin(ang * DEG) * cab, d = Math.cos(ang * DEG) * cab, i = -sab;
      if (w > 0) { f *= 1 - w; d = lerp(d, Math.cos(front * DEG), w); i = lerp(i, Math.sin(front * DEG), w); }
      const n = Math.hypot(f, d, i) || 1, x = (f * c - i * out * kd) / n, y = d / n, e = Math.hypot(x, y);
      return [Math.atan2(x, y) / DEG, clamp(e, .38, 1) * lerp(1, len, w)];
    };
    const [a0, f0] = dir(a[0], F.b[0], F.l[0]); this.setLimb(u, sh[0], sh[1], ta - (a0 - B[0]), B[0], f0);
    const el = this.at(u, b[l * 2], b[l * 2 + 1]), [a1, f1] = dir(a[1], F.b[1], F.l[1]); this.setLimb(l, el[0], el[1], ta - (a1 - B[1]), B[1], f1);
    const wr = this.at(l, b[h * 2], b[h * 2 + 1]), [a2] = dir(a[2], F.h); this.setBone(h, wr[0], wr[1], ta - (a2 - B[2]));
  }

  /** porta l'attrezzo alla bocca e fa arrivare il braccio alzato fino alla presa */
  private raise(w: number) {
    const d = this.def.sip!, [M, T, G] = [d.mouth, d.tip, d.grip].map(v => this.toModel(v)), m = this.bones, h = BI.hF * 6, k = BI.kF * 6;
    if (w > 0) { const a = this.at(BI.head, M[0] * this.ch, M[1]), b = this.at(BI.hF, T[0], T[1]); m[h + 4] += (a[0] - b[0]) * w; m[h + 5] += (a[1] - b[1]) * w; }
    // due ossa dalla spalla alla presa, col gomito in basso; quando la presa è vicina il braccio è in scorcio
    const s = this.at(BI.uF, this.bx('uF'), this.by('uF')), g = this.at(BI.hF, G[0], G[1]), dx = g[0] - s[0], dy = g[1] - s[1], D = Math.hypot(dx, dy) || 1, [R1, R2] = this.upLen, q = lerp(.6, 1, clamp((D - 36) / (.9 * (R1 + R2) - 36)));
    const f = Math.max(q, D * 1.004 / (R1 + R2)), l1 = R1 * f, l2 = R2 * f, c = Math.max(D, Math.abs(l1 - l2) + 1), base = Math.atan2(dx, dy), b = Math.acos(clamp((l1 * l1 + c * c - l2 * l2) / (2 * l1 * c), -1, 1));
    const el = [base + b, base - b].map((a): V2 => [s[0] + Math.sin(a) * l1, s[1] + Math.cos(a) * l1]).sort((p, r) => r[1] + r[0] * .5 - p[1] - p[0] * .5)[0], B = this.bendA.R;
    const seg = (n: number, p: V2, r: V2, rest: number, len: number) => this.setLimb(n, p[0], p[1], -(Math.atan2(r[0] - p[0], r[1] - p[1]) / DEG - rest), rest, Math.hypot(r[0] - p[0], r[1] - p[1]) / len);
    seg(BI.vF, s, el, B[0], R1); seg(BI.mF, el, g, B[1], R2);
    // la mano segue l'attrezzo; se il braccio arriva dall'altra parte si specchia rispetto al suo asse
    let ux = G[0] - T[0], uy = G[1] - T[1]; const n = Math.hypot(ux, uy); ux /= n; uy /= n;
    const vx = m[h] * -uy + m[h + 2] * ux, vy = m[h + 1] * -uy + m[h + 3] * ux, flip = (el[0] - g[0]) * vx + (el[1] - g[1]) * vy < 0;
    const r = flip ? [2 * ux * ux - 1, 2 * ux * uy, 2 * ux * uy, 2 * uy * uy - 1] : [1, 0, 0, 1];
    m[k] = m[h] * r[0] + m[h + 2] * r[1]; m[k + 1] = m[h + 1] * r[0] + m[h + 3] * r[1]; m[k + 2] = m[h] * r[2] + m[h + 2] * r[3]; m[k + 3] = m[h + 1] * r[2] + m[h + 3] * r[3];
    m[k + 4] = g[0] - m[k] * G[0] - m[k + 2] * G[1]; m[k + 5] = g[1] - m[k + 1] * G[0] - m[k + 3] * G[1];
  }

  private leg(set: 'ref' | 'run', s: 'N' | 'F', hx: number, hy: number, fx: number, fy: number, fr: number) {
    const [l1o, l2o, a1, a2, ah] = this.lens[set + s], c = this.cb;
    const pre = set === 'ref' ? ['t', 's', 'o'] : ['T', 'S', 'O'], [T, S, O] = pre.map(p => BI[(p + s) as BoneName]);
    if (c < 1) fy *= lerp(.5, 1, c);                                          // di fronte un piede alzato resta dietro al ginocchio
    const r = fr * DEG, ax = fx + Math.sin(r) * ah, ay = fy - Math.cos(r) * ah;
    const dx = ax - hx, dy = ay - hy; let l1 = l1o, l2 = l2o, d = Math.hypot(dx, dy) || .001;
    const mx = (l1 + l2) * .9995; if (d > mx) { const k = Math.min(d / mx, 1.35); l1 *= k; l2 *= k; }
    d = Math.min(d, (l1 + l2) * .9995); d = Math.max(d, Math.abs(l1 - l2) + 2);
    const base = Math.atan2(dx, dy), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const th = base + q, kx = hx + Math.sin(th) * l1, ky = hy + Math.cos(th) * l1, sh = Math.atan2(ax - kx, ay - ky);
    if (c === 1) { this.setBone(T, hx, hy, -(th / DEG - a1)); this.setBone(S, kx, ky, -(sh / DEG - a2)); this.setBone(O, ax, ay, fr); return; }
    // il ginocchio si piega nel piano in cui cammina: di fronte si vede solo più corto
    const e = (s === 'N' ? -1 : 1) * this.lat * (this.tb < 90 ? 1 : -1) * this.reach * (1 - c), H = hx * c + e * .8, K = kx * c + e, A = ax * c + e;
    const bone = (b: number, x0: number, y0: number, x1: number, y1: number, l: number, a: number) => this.setBone(b, x0, y0, -(Math.atan2(x1 - x0, y1 - y0) / DEG - a), 1, clamp(Math.hypot(x1 - x0, y1 - y0) / l, .4, 1.35));
    bone(T, H, hy, K, ky, l1o, a1); bone(S, K, ky, A, ay, l2o, a2);
    const o = O * 2; this.bind[o] = this.bind0[o] + SHOE * (1 - c); this.setBone(O, A, ay, fr * c, lerp(.55, 1, c)); this.bind[o] = this.bind0[o];
  }

  /** calcola lo scheletro dalla posa */
  private skeleton(P: Pose, ref: boolean) {
    const c = this.cb, B0 = this.bind0, b = this.bind, hx = B0[0], hy = B0[1], ta = (P.hip + P.tor) * c;
    b[BI.hips * 2] = hx * c; b[BI.torso * 2] = B0[BI.torso * 2] * c; b[BI.head * 2] = B0[BI.head * 2] * this.ch;   // l'asse del corpo, visto di fronte, sta al centro
    this.setBone(BI.hips, (hx + P.x) * c, hy + P.y, P.hip * c);
    const w = this.at(BI.hips, b[BI.torso * 2], b[BI.torso * 2 + 1]); this.setBone(BI.torso, w[0], w[1], ta, P.tsx, P.tsy);
    const n = this.at(BI.torso, B0[BI.head * 2] * c, B0[BI.head * 2 + 1]); this.setBone(BI.head, n[0] + P.hx * c, n[1] + P.hy, P.head * this.ch * this.mr, this.mr);
    const aF: [number, number, number] = [P.aF0, P.aF1, P.aF2]; this.arm('N', ta, [P.aN0, P.aN1, P.aN2], P.ab); this.arm('F', ta, aF, P.ab); if (this.def.runArmF) this.arm('R', ta, aF, P.ab); if (this.def.sip) this.raise(P.sip);
    if (ref) for (const s of ['N', 'F'] as const) { const t = ('t' + s) as BoneName, j = this.at(BI.hips, this.bx(t), this.by(t)); s === 'N' ? this.leg('ref', s, j[0], j[1], P.fNx, P.fNy, P.fNr) : this.leg('ref', s, j[0], j[1], P.fFx, P.fFy, P.fFr); }
    const rn = this.def.runHipN ?? [-5, 0], rf = this.def.runHipF ?? [7, 0], hr = P.hip * DEG, co = Math.cos(hr), si = Math.sin(hr), J = (v: V2): V2 => [hx + P.x + co * v[0] - si * v[1], hy + P.y + si * v[0] + co * v[1]];
    const m = (P.fNy + P.fFy) / 2, k = (1 - c) * this.symFeet, jn = J(rn), jf = J(rf);
    this.leg('run', 'N', jn[0], jn[1], P.fNx, lerp(P.fNy, m, k), P.fNr); this.leg('run', 'F', jf[0], jf[1], P.fFx, lerp(P.fFy, m, k), P.fFr);

    // trasformazione globale: schiaccia/allunga + capriola
    const py = -140 * P.air, cy = -150, r = P.rot * this.rotK * DEG, rc = Math.cos(r), s = Math.sin(r);
    if (P.sx !== 1 || P.sy !== 1 || P.rot !== 0) {
      const ga = rc * P.sx, gb = s * P.sx, gc = -s * P.sy, gd = rc * P.sy;
      const ty0 = py - P.sy * py; // scala attorno a (0,py)
      const gx = -(-s) * cy + (-s) * ty0, gy = cy - rc * cy + rc * ty0;
      const m = this.bones;
      for (let i = 0; i < BONES.length; i++) {
        if (!ref && i >= BI.tN && i <= BI.oF) continue;   // gambe nascoste: non sono state ricalcolate
        const o = i * 6, A = m[o], B = m[o + 1], C = m[o + 2], D = m[o + 3], X = m[o + 4], Y = m[o + 5];
        m[o] = ga * A + gc * B; m[o + 1] = gb * A + gd * B; m[o + 2] = ga * C + gc * D; m[o + 3] = gb * C + gd * D;
        m[o + 4] = ga * X + gc * Y + gx; m[o + 5] = gb * X + gd * Y + gy;
      }
    }
  }

  private physics(dt: number) {
    if (dt <= 0) return;
    this.time += dt;
    for (const b of this.benders) {
      const d = b.def, onHead = b.bone === BI.head, mr = onHead ? this.mr : 1, p = this.at(b.bone, b.ax * (onHead ? this.ch : b.bone <= BI.torso ? this.cb : 1), b.ay), o = b.bone * 6;
      if (b.fresh) { b.px = p[0]; b.py = p[1]; b.vx = this.vx; b.vy = this.vy; b.fresh = false; }
      let vx = this.vx + clamp((p[0] - b.px) / dt, -1500, 1500); const vy = this.vy + clamp((p[1] - b.py) / dt, -1500, 1500);
      const ax = clamp((vx - b.vx) / dt, -9000, 9000) * mr, ay = clamp((vy - b.vy) / dt, -9000, 9000);
      b.px = p[0]; b.py = p[1]; b.vx = vx; b.vy = vy; vx *= mr;
      const ba = Math.atan2(-this.bones[o + 2] * mr, this.bones[o + 3]);
      // direzione a riposo ruotata con l'osso
      const cr = Math.cos(ba + b.phi), sr = Math.sin(ba + b.phi), nx = (b.dx * cr - b.dy * sr) / b.len, ny = (b.dx * sr + b.dy * cr) / b.len;
      const wind = this.wind * 1 + (noise1(this.time * .9, b.seed) * 60 + Math.sin(this.time * 2.1 + b.seed) * 26) * d.breeze;
      const fx = -vx * .55 * d.air + wind - ax * .045 * d.inert, fy = -vy * .5 * d.air - ay * .045 * d.inert;
      const g = 300 * d.grav, tq = nx * fy - ny * fx, tg = g * (nx - b.dx / b.len);   // gravità solo rispetto al riposo
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n, mx = d.max * DEG;
      for (let i = 0; i < n; i++) {
        b.vel += ((tq + tg) * .16 - d.k * b.phi - d.c * b.vel) * h; b.phi += b.vel * h;
        if (b.phi > mx) { b.phi = mx; b.vel *= -.2; } else if (b.phi < -mx) { b.phi = -mx; b.vel *= -.2; }
      }
    }
  }
  /** spinta istantanea a capelli e stoffa (atterraggi, scatti, girate) */
  shake(v: number) { for (const b of this.benders) b.vel += v * (0.7 + (b.seed % 1) * .6); }
  settle() { for (const b of this.benders) { b.phi = b.vel = 0; b.fresh = true; } }

  /** quali parti si vedono e in che ordine: girandosi, quello che stava dietro passa davanti e viceversa */
  private layers(P: Pose, ref: boolean) {
    const own = this.order.includes('runArmF'), zone = this.tb < 22 ? 1 : this.tb > 150 ? 3 : this.tb > 115 ? 2 : 0, back = this.th > 100;
    const seen = (n: string) => { const v = viewOf(n), t = n[0] === 't' ? this.tb : this.th; return !v || (this.plain ? v.kind === 'Q' : this.views.get(n)!.shown(t)); };
    const sips = !!this.def.sip && P.sip > .1, up = sips || (!!this.def.sip && zone === 1), lips = P.sip > .3;
    let key = `${ref}${P.armFz}${zone}${this.lat}${back}${up}${sips}${lips}`; for (const n of this.views.keys()) key += seen(n) ? 1 : 0;
    if (key === this.orderKey) return; this.orderKey = key; this.runArm = own && !ref; this.up = up;
    let names = this.order.filter(n => ref ? n !== 'runN' && n !== 'runF' && n !== 'runArmF' : n !== 'legN' && n !== 'legF' && !(own && n === 'armF'));
    if (this.def.sip) names = names.filter(n => up ? n !== 'armF' && (sips || n !== 'palm') : !UP.has(n));   // di fronte il palmo è dietro alla bottiglia: si vedono solo le dita
    const held = this.def.bind?.emblem === 'hF', ofN = (n: string) => n === 'armN' || n === 'gloveN', ofF = (n: string) => (FAR.has(n) && n !== 'mega' && n !== 'megaF') || (n === 'emblem' && held);
    if (!zone && this.lat > 0) {
      if (P.armFz) {
        const arm = names.filter(ofF), rest = names.filter(n => !ofF(n)), near = rest.indexOf('armN');
        const at = P.armFz < 0 ? (rest[0] === 'hairBack' ? 1 : 0) : near < 0 ? rest.length : near;
        names = [...rest.slice(0, at), ...arm, ...rest.slice(at)];
      }
    } else {
      const isF = (n: string) => FAR.has(n) || ofF(n), F = names.filter(isF), N = names.filter(ofN), hair = names.filter(n => n === 'hairBack'), body = names.filter(n => !isF(n) && !ofN(n) && n !== 'hairBack' && n !== 'head');
      const near = this.lat > 0 ? N : F, far = this.lat > 0 ? F : N, over = zone === 1 && !!this.def.front && P.armFz >= 0;   // di fronte: le mani al centro stanno davanti al busto, a meno che la posa le voglia dietro
      if (this.lat < 0) { const a = body.indexOf('runN'), b = body.indexOf('runF'); body[a] = 'runF'; body[b] = 'runN'; }
      names = [...(back ? [] : hair), ...(over ? [] : far), ...(zone === 3 ? near : []), ...body, ...(back ? hair : []), 'head', ...(over ? far : []), ...(zone === 3 ? [] : near)];
    }
    if (lips && zone < 2) {                                                                                  // alla bocca: attrezzo e dita davanti al viso, la manica resta dov'è
      const top = names.filter(n => n === 'bottle' || n === 'grip' || (n === 'emblem' && held)); names = names.filter(n => !top.includes(n)); names.splice(names.indexOf('head') + 1, 0, ...top);
    }
    if (zone !== 1) names = names.filter(n => n !== 'megaF');
    names = names.flatMap(n => n in FAMILY ? [n, n + 'F', n + 'B'].filter(seen) : [n]);
    const out = new Uint16Array(this.allIdx.length); let k = 0;
    for (const p of this.parts) p.visible = names.includes(p.name);
    for (const n of names) { const p = this.parts.find(q => q.name === n); if (!p) continue; out.set(this.allIdx.subarray(p.idxFirst, p.idxFirst + p.idxCount), k); k += p.idxCount; }
    this.idxBuf.data = out; this.idxBuf.update();
  }
  private views = new Map<string, View>();

  /** posa -> vertici. Va chiamata una volta per fotogramma. */
  solve(P: Pose, dt: number) {
    this.plain = this.tb === REST && this.th === REST && this.lat > 0 && this.mr > 0; const ref = P.legs === 'ref' && this.plain, plain = this.plain;
    this.skeleton(P, ref); this.physics(dt); this.layers(P, ref);
    const m = this.bones, out = this.pos, al = this.show;
    for (const p of this.parts) {
      if (!p.visible) continue;
      const bends = p.bend.filter(b => Math.abs(b.b.phi) > 1e-4), V = p.view, th = p.head ? this.th : this.tb, c = p.head ? this.ch : this.cb, swap = p.coat && this.lat < 0;
      const px = this.bind0[BI.hF * 2], flat = p.horn === 'Q' ? lerp(.45, 1, c) : p.horn ? lerp(1, .6, c) : 1;
      const fade = plain ? 1 : p.horn ? (p.horn === 'Q' ? sstep(8, 12, th) : 1 - sstep(11, 16, th)) : p.fade ? 1 - sstep(p.fade[0], p.fade[1], th) : 1, dx = p.cx * (lerp(p.center, 1, c) - 1);
      for (let i = 0; i < p.count; i++) {
        let x = p.bx[i], y = p.by[i];
        const X0 = V ? V.ex[i] : x, v = p.first + i; let ddx = 0, ddy = 0;
        for (const { b, s } of bends) { const q = s[i]; if (!q) continue; const a = b.phi * q, co = Math.cos(a) - 1, sn = Math.sin(a), rx = X0 - b.ax, ry = y - b.ay; ddx += rx * co - ry * sn; ddy += rx * sn + ry * co; }
        if (!plain) { if (V) { x = V.x(i, th, c); ddx *= V.sway(i, th); al[v * 2] = V.alpha(i, th); al[v * 2 + 1] = V.dim(i, th); } else { al[v * 2] = fade; if (flat !== 1) x = px + (x - px) * flat; } }
        x += ddx; y += ddy;
        if (p.unflip && this.facing < 0) x = 2 * p.cx - x;
        x += dx;
        let X = 0, Y = 0;
        for (let q = 0; q < p.nb; q++) { const w = p.w[i * p.nb + (swap && q ? 3 - q : q)]; if (w < .002) continue; const o = p.bone[i * p.nb + q] * 6; X += w * (m[o] * x + m[o + 2] * y + m[o + 4]); Y += w * (m[o + 1] * x + m[o + 3] * y + m[o + 5]); }
        out[v * 2] = X; out[v * 2 + 1] = Y;
      }
    }
    this.posBuf.update();
    if (!plain) { this.showBuf.update(); this.faded = true; } else if (this.faded) { for (let i = 0; i < al.length; i++) al[i] = i & 1 ? 0 : 1; this.showBuf.update(); this.faded = false; }
    this.boilT += dt; const u = this.uniforms; u.uBoil[0] = this.boil; u.uBoil[1] = Math.floor(this.boilT * 8) % 7;
  }

  /** copia della sagoma attuale, per le scie degli scatti */
  ghost(texture: Texture) {
    const g = this.mesh.geometry, geo = new Geometry({ attributes: { aPosition: { buffer: new Float32Array(this.pos), format: 'float32x2', stride: 8, offset: 0 }, aUV: g.attributes.aUV, aShow: { buffer: new Float32Array(this.show), format: 'float32x2', stride: 8, offset: 0 } }, indexBuffer: new Uint16Array(this.idxBuf.data as Uint16Array) });
    return new Mesh({ geometry: geo, shader: Rig.makeShader(texture, this.atlas.views.head.hair) });
  }
}
