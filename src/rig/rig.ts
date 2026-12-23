import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader, Texture } from 'pixi.js';
import { DEG, clamp, lerp, noise1, sstep } from '../engine/math';
import { Pose, zeroPose } from './pose';

export type V2 = [number, number];

/** json prodotto da tools/art/build_characters.py */
export interface AtlasDef {
  scale: number; width: number; height: number; ground: V2; flip: boolean; leg: number;
  frames: Record<string, { x: number; y: number; w: number; h: number; ox: number; oy: number; cells: string }>;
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
}

interface Bender {
  def: Required<Omit<BenderDef, 'keep' | 'part'>>; ax: number; ay: number; dx: number; dy: number; len: number;
  phi: number; vel: number; seed: number; px: number; py: number; vx: number; vy: number; bone: number; fresh: boolean;
}

const vertex = /* glsl */`
in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
uniform vec4 uBoil; // ampiezza, seme, -, -
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
void main(){
  vec2 c = floor(aPosition / 9.0) + uBoil.y * 17.0;
  vec2 j = (vec2(h(c), h(c + 41.3)) - .5) * uBoil.x;   // linea "viva", come in un cartone ripassato a mano
  vec3 p = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition + j, 1.0);
  gl_Position = vec4(p.xy, 0.0, 1.0); vUV = aUV;
}`;
const fragment = /* glsl */`
in vec2 vUV; out vec4 finalColor;
uniform sampler2D uTexture; uniform vec4 uColor;
uniform vec4 uFlash;   // colore pieno (rgb) e quantità (a)
uniform vec4 uAmb;     // tinta dell'ambiente (rgb) e luminosità dei neri (a)
void main(){
  vec4 t = texture(uTexture, vUV, -0.7);
  vec3 c = t.rgb * uAmb.rgb + vec3(uAmb.a) * t.a;
  c = mix(c, uFlash.rgb * t.a, uFlash.a);
  finalColor = vec4(c, t.a) * uColor;
}`;
let program: GlProgram | null = null;

export class Rig {
  readonly mesh: Mesh<Geometry, Shader>;
  readonly parts: Part[] = [];
  readonly def: RigDef; readonly atlas: AtlasDef;
  /** altezza del bacino da terra, in px tavola */
  readonly H: number;
  readonly L: number;
  facing = 1;
  wind = 0;
  /** posa della tavola: tutte le animazioni partono da qui */
  readonly rest: Pose;
  /** velocità del personaggio in px tavola/s, già nel verso in cui guarda */
  vx = 0; vy = 0;
  private pos: Float32Array; private posBuf: Buffer; private idxBuf: Buffer; private allIdx: Uint16Array;
  private bones = new Float64Array(BONES.length * 6);     // a b c d tx ty (spazio di riposo -> modello)
  private bind = new Float64Array(BONES.length * 2);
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
    const aR = (def.runArmF ?? def.armF).map(P) as V2[]; set('vF', aR[0]); set('mF', aR[1]); set('kF', aR[2]);
    const lN = def.legN.map(P) as V2[], lF = def.legF.map(P) as V2[];
    set('tN', lN[0]); set('sN', lN[1]); set('oN', lN[2]); set('tF', lF[0]); set('sF', lF[1]); set('oF', lF[2]);
    const L = this.L, run: V2[] = [[0, -L], [0, -L * .5], [0, -21.5], [28, -4]];
    for (const s of ['N', 'F'] as const) { set(('T' + s) as BoneName, run[0]); set(('S' + s) as BoneName, run[1]); set(('O' + s) as BoneName, run[2]); }
    const ang = (a: V2, b: V2) => Math.atan2(b[0] - a[0], b[1] - a[1]) / DEG;
    const dist = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.bendA = { N: [ang(aN[0], aN[1]), ang(aN[1], aN[2]), ang(aN[2], aN[3])], F: [ang(aF[0], aF[1]), ang(aF[1], aF[2]), ang(aF[2], aF[3])], R: [ang(aR[0], aR[1]), ang(aR[1], aR[2]), ang(aR[2], aR[3])] };
    for (const [k, j] of [['refN', lN], ['refF', lF], ['runN', run], ['runF', run]] as [string, V2[]][])
      this.lens[k] = [dist(j[0], j[1]), dist(j[1], j[2]), ang(j[0], j[1]), ang(j[1], j[2]), -j[2][1]];

    const r = this.rest = zeroPose();
    [r.aN0, r.aN1, r.aN2] = this.bendA.N; [r.aF0, r.aF1, r.aF2] = this.bendA.F;
    r.fNx = lN[2][0]; r.fFx = lF[2][0];

    const chains: Record<string, [BoneName[], V2[]]> = {
      armN: [['uN', 'lN', 'hN'], aN], armF: [['uF', 'lF', 'hF'], aF], runArmF: [['vF', 'mF', 'kF'], aR],
      legN: [['tN', 'sN', 'oN'], lN], legF: [['tF', 'sF', 'oF'], lF],
      runN: [['TN', 'SN', 'ON'], run], runF: [['TF', 'SF', 'OF'], run],
    };

    // ---- mesh: una griglia per ogni parte, tutto in un'unica draw call
    const posA: number[] = [], uvA: number[] = [], idxA: number[] = [];
    const CELL = 30, sc = atlas.scale;
    for (const [name, f] of Object.entries(atlas.frames)) {
      if (name === 'kite') continue;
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
      const spec = def.bind?.[name] ?? (name in chains ? chains[name][0] : name === 'head' || name === 'hairBack' ? 'head' : name === 'mega' ? ['lF', 'hF'] : name === 'gloveN' ? 'lN' : name === 'gloveF' ? 'lF' : name === 'sash' ? 'hips' : 'torso');
      let nb = 1, bone: Uint8Array, w: Float32Array;
      if (typeof spec === 'string' && spec !== 'coat') { bone = new Uint8Array(count).fill(BI[spec]); w = new Float32Array(count).fill(1); }
      else if (spec === 'coat') {           // cappotto: in basso segue un po' le cosce
        nb = 3; bone = new Uint8Array(count * 3); w = new Float32Array(count * 3);
        const y0 = this.bind[BI.torso * 2 + 1] + 6;
        for (let i = 0; i < count; i++) {
          const s = sstep(y0, -18, by[i]) * .62, side = sstep(-40, 45, bx[i] - hips[0]);
          bone.set([BI.torso, BI.TN, BI.TF], i * 3); w.set([1 - s, s * (1 - side), s * side], i * 3);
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
      this.parts.push({ name, first, count, idxFirst, idxCount: idxA.length - idxFirst, bx, by, bone, w, nb, bend: [], unflip, cx: f.ox + f.w / sc / 2, visible: true });
    }

    // ---- zone morbide
    for (const b of def.benders) {
      const a = P(b.a), t = P(b.t), parts = Array.isArray(b.part) ? b.part : [b.part];
      const bone = b.bone ?? (parts[0] === 'head' || parts[0] === 'hairBack' ? 'head' : parts[0] === 'sash' ? 'hips' : parts[0] === 'armN' ? 'uN' : parts[0] === 'armF' ? 'uF' : 'torso');
      const def2 = { pow: 1.4, k: 90, c: 7, air: 1, inert: 1, breeze: 1, grav: 1, max: 55, ...b, bone } as Bender['def'];
      const B: Bender = { def: def2, ax: a[0], ay: a[1], dx: t[0] - a[0], dy: t[1] - a[1], len: dist(a, t), phi: 0, vel: 0, seed: this.benders.length * 3.7, px: 0, py: 0, vx: 0, vy: 0, bone: BI[bone], fresh: true };
      this.benders.push(B);
      const keep = b.keep ? [...P([b.keep[0], b.keep[1]]), b.keep[2], b.keep[3]] : null;
      for (const p of this.parts) if (parts.includes(p.name)) {
        const s = new Float32Array(p.count); let any = false;
        for (let i = 0; i < p.count; i++) {
          const rx = p.bx[i] - B.ax, ry = p.by[i] - B.ay, u = (rx * B.dx + ry * B.dy) / (B.len * B.len);
          if (u <= 0) continue;
          const lat = Math.abs(rx * B.dy - ry * B.dx) / B.len, rr = b.r * (0.75 + 0.45 * Math.min(u, 1.2));
          let v = Math.pow(Math.min(u, 1.25), def2.pow) * Math.exp(-Math.pow(lat / rr, 2));
          if (keep) v *= sstep(keep[2], keep[3], Math.hypot(p.bx[i] - keep[0], p.by[i] - keep[1]));
          if (v > 0.004) { s[i] = v; any = true; }
        }
        if (any) p.bend.push({ b: B, s });
      }
    }

    this.pos = new Float32Array(posA); this.allIdx = new Uint16Array(idxA);
    this.posBuf = new Buffer({ data: this.pos, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    this.idxBuf = new Buffer({ data: new Uint16Array(idxA), usage: BufferUsage.INDEX | BufferUsage.COPY_DST });
    const geometry = new Geometry({ attributes: { aPosition: { buffer: this.posBuf, format: 'float32x2', stride: 8, offset: 0 }, aUV: { buffer: new Float32Array(uvA), format: 'float32x2', stride: 8, offset: 0 } }, indexBuffer: this.idxBuf });
    program ??= GlProgram.from({ vertex, fragment, name: 'zucc-rig' });
    this.mesh = new Mesh({ geometry, shader: Rig.makeShader(texture) });
    this.mesh.cullable = false;
    this.solve(this.rest, 0);
  }

  static makeShader(texture: Texture) {
    return new Shader({
      glProgram: program!, resources: {
        uTexture: texture.source, uSampler: texture.source.style,
        rig: { uBoil: { value: new Float32Array([0, 0, 0, 0]), type: 'vec4<f32>' }, uFlash: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' }, uAmb: { value: new Float32Array([1, 1, 1, 0]), type: 'vec4<f32>' } },
      },
    });
  }
  get uniforms() { return (this.mesh.shader as Shader).resources.rig.uniforms as { uBoil: Float32Array; uFlash: Float32Array; uAmb: Float32Array }; }

  /** da coordinate tavola a coordinate modello (origine a terra, sempre rivolto a destra) */
  toModel(v: V2): V2 { return [this.flip ? this.g[0] - v[0] : v[0] - this.g[0], v[1] - this.g[1]]; }

  /** posizione attuale di un punto attaccato a un osso (coordinate modello) */
  point(bone: BoneName, v: V2, model = false): V2 {
    const [x, y] = model ? v : this.toModel(v), o = BI[bone] * 6, m = this.bones;
    return [m[o] * x + m[o + 2] * y + m[o + 4], m[o + 1] * x + m[o + 3] * y + m[o + 5]];
  }
  /** mano (o attrezzo) del braccio lontano, qualunque sia il disegno in uso */
  handF(k = 1): V2 { const run = this.def.runArmF && this.orderKey.startsWith('run'), c = run ? this.def.runArmF! : this.def.armF; return this.point(run ? 'kF' : 'hF', [lerp(c[2][0], c[3][0], k), lerp(c[2][1], c[3][1], k)]); }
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

  private arm(s: 'N' | 'F' | 'R', ta: number, a0: number, a1: number, a2: number) {
    const [u, l, h] = (s === 'R' ? ['vF', 'mF', 'kF'] : ['u' + s, 'l' + s, 'h' + s]).map(n => BI[n as BoneName]), B = this.bendA[s], b = this.bind;
    const sh = this.at(BI.torso, b[u * 2], b[u * 2 + 1]);
    this.setBone(u, sh[0], sh[1], ta - (a0 - B[0]));
    const el = this.at(u, b[l * 2], b[l * 2 + 1]); this.setBone(l, el[0], el[1], ta - (a1 - B[1]));
    const wr = this.at(l, b[h * 2], b[h * 2 + 1]); this.setBone(h, wr[0], wr[1], ta - (a2 - B[2]));
  }

  private leg(set: 'ref' | 'run', s: 'N' | 'F', hx: number, hy: number, fx: number, fy: number, fr: number) {
    const [l1o, l2o, a1, a2, ah] = this.lens[set + s];
    const pre = set === 'ref' ? ['t', 's', 'o'] : ['T', 'S', 'O'], [T, S, O] = pre.map(p => BI[(p + s) as BoneName]);
    const r = fr * DEG, ax = fx + Math.sin(r) * ah, ay = fy - Math.cos(r) * ah;
    const dx = ax - hx, dy = ay - hy; let l1 = l1o, l2 = l2o, d = Math.hypot(dx, dy) || .001;
    const mx = (l1 + l2) * .9995; if (d > mx) { const k = Math.min(d / mx, 1.35); l1 *= k; l2 *= k; }
    d = Math.min(d, (l1 + l2) * .9995); d = Math.max(d, Math.abs(l1 - l2) + 2);
    const base = Math.atan2(dx, dy), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const th = base + q, kx = hx + Math.sin(th) * l1, ky = hy + Math.cos(th) * l1, sh = Math.atan2(ax - kx, ay - ky);
    this.setBone(T, hx, hy, -(th / DEG - a1)); this.setBone(S, kx, ky, -(sh / DEG - a2));
    this.setBone(O, ax, ay, fr);
  }

  /** calcola lo scheletro dalla posa */
  private skeleton(P: Pose) {
    const { hips, waist } = this.def, h = this.toModel(hips);
    this.setBone(BI.hips, h[0] + P.x, h[1] + P.y, P.hip);
    const w = this.at(BI.hips, ...this.toModel(waist)); this.setBone(BI.torso, w[0], w[1], P.hip + P.tor, P.tsx, P.tsy);
    const n = this.at(BI.torso, this.bx('head'), this.by('head')); this.setBone(BI.head, n[0] + P.hx, n[1] + P.hy, P.head);
    this.arm('N', P.hip + P.tor, P.aN0, P.aN1, P.aN2); this.arm('F', P.hip + P.tor, P.aF0, P.aF1, P.aF2); if (this.def.runArmF) this.arm('R', P.hip + P.tor, P.aF0, P.aF1, P.aF2);
    if (P.legs === 'ref') {
      for (const s of ['N', 'F'] as const) { const b = ('t' + s) as BoneName, j = this.at(BI.hips, this.bx(b), this.by(b)); s === 'N' ? this.leg('ref', s, j[0], j[1], P.fNx, P.fNy, P.fNr) : this.leg('ref', s, j[0], j[1], P.fFx, P.fFy, P.fFr); }
    }
    const rn = this.def.runHipN ?? [-5, 0], rf = this.def.runHipF ?? [7, 0];
    const jn = this.at(BI.hips, h[0] + rn[0], h[1] + rn[1]), jf = this.at(BI.hips, h[0] + rf[0], h[1] + rf[1]);
    this.leg('run', 'N', jn[0], jn[1], P.fNx, P.fNy, P.fNr); this.leg('run', 'F', jf[0], jf[1], P.fFx, P.fFy, P.fFr);

    // trasformazione globale: schiaccia/allunga + capriola
    const py = -140 * P.air, cy = -150, r = P.rot * DEG, c = Math.cos(r), s = Math.sin(r);
    if (P.sx !== 1 || P.sy !== 1 || P.rot !== 0) {
      const ga = c * P.sx, gb = s * P.sx, gc = -s * P.sy, gd = c * P.sy;
      const ty0 = py - P.sy * py; // scala attorno a (0,py)
      const gx = -(-s) * cy + (-s) * ty0, gy = cy - c * cy + c * ty0;
      const m = this.bones;
      for (let i = 0; i < BONES.length; i++) {
        if (P.legs !== 'ref' && i >= BI.tN && i <= BI.oF) continue;   // gambe nascoste: non sono state ricalcolate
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
      const d = b.def, p = this.at(b.bone, b.ax, b.ay), o = b.bone * 6;
      if (b.fresh) { b.px = p[0]; b.py = p[1]; b.vx = this.vx; b.vy = this.vy; b.fresh = false; }
      const vx = this.vx + clamp((p[0] - b.px) / dt, -1500, 1500), vy = this.vy + clamp((p[1] - b.py) / dt, -1500, 1500);
      const ax = clamp((vx - b.vx) / dt, -9000, 9000), ay = clamp((vy - b.vy) / dt, -9000, 9000);
      b.px = p[0]; b.py = p[1]; b.vx = vx; b.vy = vy;
      const ba = Math.atan2(this.bones[o + 1], this.bones[o]);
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

  /** quali parti si vedono e in che ordine */
  private setVisible(P: Pose) {
    const key = P.legs + P.armFz;
    if (key === this.orderKey) return; this.orderKey = key;
    const own = this.order.includes('runArmF'), ref = P.legs === 'ref';
    let names = this.order.filter(n => ref ? n !== 'runN' && n !== 'runF' && n !== 'runArmF' : n !== 'legN' && n !== 'legF' && !(own && n === 'armF'));
    if (P.armFz) {
      const mine = (n: string) => n === 'armF' || n === 'runArmF' || n === 'gloveF' || (n === 'emblem' && this.def.bind?.emblem === 'hF');
      const arm = names.filter(mine), rest = names.filter(n => !mine(n)), near = rest.indexOf('armN');
      const at = P.armFz < 0 ? (rest[0] === 'hairBack' ? 1 : 0) : near < 0 ? rest.length : near;
      names = [...rest.slice(0, at), ...arm, ...rest.slice(at)];
    }
    const out = new Uint16Array(this.allIdx.length); let k = 0;
    for (const p of this.parts) p.visible = names.includes(p.name);
    for (const n of names) { const p = this.parts.find(q => q.name === n); if (!p) continue; out.set(this.allIdx.subarray(p.idxFirst, p.idxFirst + p.idxCount), k); k += p.idxCount; }
    this.idxBuf.data = out; this.idxBuf.update();
  }

  /** posa -> vertici. Va chiamata una volta per fotogramma. */
  solve(P: Pose, dt: number) {
    this.skeleton(P); this.physics(dt); this.setVisible(P);
    const m = this.bones, out = this.pos;
    for (const p of this.parts) {
      if (!p.visible) continue;
      const bends = p.bend.filter(b => Math.abs(b.b.phi) > 1e-4);
      for (let i = 0; i < p.count; i++) {
        let x = p.bx[i], y = p.by[i];
        if (bends.length) {
          let ddx = 0, ddy = 0;
          for (const { b, s } of bends) { const q = s[i]; if (!q) continue; const a = b.phi * q, c = Math.cos(a) - 1, sn = Math.sin(a), rx = x - b.ax, ry = y - b.ay; ddx += rx * c - ry * sn; ddy += rx * sn + ry * c; }
          x += ddx; y += ddy;
        }
        if (p.unflip && this.facing < 0) x = 2 * p.cx - x;
        let X = 0, Y = 0;
        for (let q = 0; q < p.nb; q++) { const w = p.w[i * p.nb + q]; if (w < .002) continue; const o = p.bone[i * p.nb + q] * 6; X += w * (m[o] * x + m[o + 2] * y + m[o + 4]); Y += w * (m[o + 1] * x + m[o + 3] * y + m[o + 5]); }
        const v = (p.first + i) * 2; out[v] = X; out[v + 1] = Y;
      }
    }
    this.posBuf.update();
    this.boilT += dt; const u = this.uniforms; u.uBoil[0] = this.boil; u.uBoil[1] = Math.floor(this.boilT * 8) % 7;
  }

  /** copia della sagoma attuale, per le scie degli scatti */
  ghost(texture: Texture) {
    const g = this.mesh.geometry, geo = new Geometry({ attributes: { aPosition: { buffer: new Float32Array(this.pos), format: 'float32x2', stride: 8, offset: 0 }, aUV: g.attributes.aUV }, indexBuffer: new Uint16Array(this.idxBuf.data as Uint16Array) });
    return new Mesh({ geometry: geo, shader: Rig.makeShader(texture) });
  }
}
