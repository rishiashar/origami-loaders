import { DEG, apply, identity, mul, normalize, rotation, translate, type Mat, type Vec3 } from './math';
import { ccw, centroid, clipConvex, inside, intersect, side, signedArea, splitConvex, type P2 } from './geom';
import { defaultPose, eases, type EaseName, type Pose } from './motion';
import { angleAbout, cross, turn, unit, v3 } from './models/kinematics';

/**
 * The folding engine.
 *
 * A model is written the way origami is taught: one step at a time, against
 * the paper as it currently lies. Each step cuts the faces it folds along the
 * fold line (so the crease pattern emerges by itself), then attaches the
 * moving faces to joints — hinges about a line, in-plane swings, or moves.
 *
 * Compound folds (square base, petal fold) chain several joints and leave
 * some angles free; `pin` says which corners must stay together, and a small
 * Gauss–Newton solver works out the free angles along the motion so the paper
 * never tears.
 *
 * After every step the stacking order of the paper is recomputed: where two
 * faces overlap, the one that ended up nearer the viewer is above. That order
 * becomes a per-face layer height, so flat stacks have real (tiny) thickness
 * and paint back-to-front correctly.
 *
 * `compile()` returns everything the runtime needs to play the sequence.
 */

export interface Joint {
  /** Rotation about an axis, or a straight move. */
  rot: boolean;
  /** Axis point and unit direction (rotation), or the full offset (move). */
  p: Vec3;
  u: Vec3;
  /** Angle at full progress, radians. */
  angle: number;
  /** Index of a solved angle, or -1. */
  free: number;
  /** Portion of the step this joint moves in. */
  at: [number, number];
  ease: EaseName;
  /** Angle (radians) as a function of the joint's own progress, for motions worked out exactly. */
  script?: (d: number) => number;
}

export interface StepMeta {
  /** Number of the matching step on the classic paper diagram. */
  diagram: number;
  label: string;
  /** Seconds. */
  duration: number;
  /** Pose targets reached by the end of the step. */
  pose?: Partial<Pose>;
  /** Pose offsets that swell and return within the step. */
  arc?: Partial<Pose>;
  /** Pose offsets as any function of the step's progress (0–1), for flight paths. */
  path?: (u: number) => Partial<Pose>;
  /** Easing for the pose, layer heights and solved joints. */
  ease?: EaseName;
  /** Intro/outro steps are skipped when `progress` maps onto the sequence. */
  phase?: 'intro' | 'outro';
}

export interface Step extends StepMeta {
  joints: Joint[];
  /** When, within the step, the paper's layers trade places (default: across the whole step). */
  restack?: [number, number];
  /** Solved angles per free variable, sampled evenly over the step's progress. */
  table: Float64Array[];
  /** How many tucks the step makes, when it makes any: the painter looks for them only then. */
  tucks?: number;
}

/** One face during one step: where it starts, which joints carry it, and its layer height. */
export interface Track {
  T: Mat;
  chain: number[];
  z0: number;
  z1: number;
  /** The tuck (its index in the step) that carries this face in under a pocket's front layer. */
  tuck?: number;
  /** The tucks that slide in under this face: it is the front of their pocket. */
  under?: number[];
}

export interface Edge { a: number; b: number; faces: number[]; born: number }

export interface Folded {
  steps: Step[];
  starts: number[];
  duration: number;
  /** Time span that `progress` 0–1 maps onto. */
  content: [number, number];
  pose: Pose;
  verts: P2[];
  /** Vertex indices per face, counter-clockwise on the sheet. */
  faces: number[][];
  /** tracks[face][step] */
  tracks: Track[][];
  edges: Edge[];
  faceEdges: number[][];
  /** The sheet starts coloured side down: the side facing the viewer at the start is the back. */
  colourDown?: boolean;
  /** Diagram steps the model leaves out on purpose, by diagram number, each with the reason. */
  leftOut?: LeftOut;
}

/** Diagram steps a model leaves out on purpose: diagram number to the reason, e.g. `{ 2: 'a pinch, only a reference point' }`. */
export type LeftOut = Record<number, string>;

export interface FaceInfo {
  /** Centroid on the flat sheet. */
  sheet: P2;
  /** Centroid where the face lies now. */
  model: P2;
  /** Lying flat in the model plane. */
  flat: boolean;
  /** Front of the paper facing +z. */
  up: boolean;
}
export type Filter = (f: FaceInfo) => boolean;

/** Height of one paper layer, in sheet units (a 15 cm sheet of 0.1 mm paper). */
export const LAYER = 0.0015;
/** How many moments of a step are sampled, start and end included: a solved step's tables, and the player's look at each packet's turn. */
export const SAMPLES = 41;
const NEAR_END = 0.9;

interface Sim { id: number; poly: P2[]; T: Mat; level: number; rank: number; hist: Track[] }
/** A piece of paper while a model is being folded. */
export type Face = Readonly<Sim>;

export function jointMatrix(j: Joint, d: number, free: number): Mat {
  if (!j.rot) return translate(j.u[0] * d, j.u[1] * d, j.u[2] * d);
  return rotation(j.p, j.u, j.free >= 0 ? free : j.script ? j.script(d) : j.angle * d);
}

/** The inverse of a rigid transform: rotation (or reflection) and translation, no scale. */
export function invRigid(T: Mat): Mat {
  const r = [T[0], T[4], T[8], 0, T[1], T[5], T[9], 0, T[2], T[6], T[10], 0];
  r[3] = -(r[0] * T[3] + r[1] * T[7] + r[2] * T[11]);
  r[7] = -(r[4] * T[3] + r[5] * T[7] + r[6] * T[11]);
  r[11] = -(r[8] * T[3] + r[9] * T[7] + r[10] * T[11]);
  return r;
}

const sameMat = (a: Mat, b: Mat) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const isFlat = (T: Mat) => Math.abs(T[10]) > 1 - 1e-6 && Math.abs(T[11]) < 1e-5;

/** Remove numerical drift from a transform that ends (nearly) flat in the model plane. */
function settle(T: Mat): Mat {
  if (Math.abs(T[10]) < 1 - 1e-4 || Math.abs(T[11]) > 1e-3) return T;
  const σ = T[10] > 0 ? 1 : -1;
  const a = Math.atan2(T[4], T[0]);
  let c = Math.cos(a), s = Math.sin(a);
  for (const v of [0, 1, -1]) { if (Math.abs(c - v) < 1e-12) c = v; if (Math.abs(s - v) < 1e-12) s = v; }
  return [c, -σ * s, 0, T[3], s, σ * c, 0, T[7], 0, 0, σ, 0];
}

export function sampleTable(table: Float64Array, d: number): number {
  const x = Math.min(1, Math.max(0, d)) * (table.length - 1);
  const i = Math.min(table.length - 2, Math.floor(x));
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-18;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / piv;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-18));
}

function gaussNewton(x0: number[], f: (x: number[]) => number[]): number[] {
  let x = x0.slice();
  let r = f(x);
  let err = r.reduce((s, v) => s + v * v, 0);
  const n = x.length;
  for (let it = 0; it < 60 && err > 1e-24; it++) {
    const J: number[][] = [];
    for (let j = 0; j < n; j++) {
      const xp = x.slice();
      xp[j] += 1e-7;
      J.push(f(xp).map((v, i) => (v - r[i]) / 1e-7));
    }
    const A = J.map((a) => J.map((b) => a.reduce((s, v, i) => s + v * b[i], 0)));
    const g = J.map((a) => -a.reduce((s, v, i) => s + v * r[i], 0));
    const damp = 1e-10 + 1e-8 * Math.max(...A.map((row, i) => row[i]));
    A.forEach((row, i) => (row[i] += damp));
    const dx = solveLinear(A, g);
    let t = 1, ok = false;
    for (let ls = 0; ls < 12; ls++) {
      const xn = x.map((v, i) => v + t * dx[i]);
      const rn = f(xn);
      const en = rn.reduce((s, v) => s + v * v, 0);
      if (en < err) { x = xn; r = rn; err = en; ok = true; break; }
      t /= 2;
    }
    if (!ok) break;
  }
  return x;
}

export class Folder {
  faces: Sim[];
  readonly steps: Step[] = [];
  readonly chords: { a: P2; b: P2; step: number }[] = [];
  nextId = 1;
  readonly pose: Pose;

  /**
   * @param pose  Starting pose of the model.
   * @param sheet The paper, counter-clockwise, inside [-1, 1]² (that square is
   *              what the paper texture covers). Defaults to the full square.
   */
  constructor(pose: Partial<Pose> = {}, sheet: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    this.pose = { ...defaultPose, ...pose };
    this.faces = [{ id: 0, poly: ccw(sheet), T: identity(), level: 0, rank: 0, hist: [] }];
  }

  step(meta: StepMeta, build?: (s: StepBuilder) => void): this {
    const s = new StepBuilder(this, meta);
    build?.(s);
    s.finish();
    return this;
  }

  /**
   * `colourDown` for models folded the way real ones are from coloured paper: the sheet starts
   * white side up, and the folds bring the colour out.
   * `leftOut` names the diagram steps the model leaves out on purpose, and why.
   */
  compile(opts: { colourDown?: boolean; leftOut?: LeftOut } = {}): Folded {
    const verts: P2[] = [];
    const index = new Map<string, number>();
    const vid = (p: P2) => {
      const k = `${Math.round(p[0] * 1e7)},${Math.round(p[1] * 1e7)}`;
      let i = index.get(k);
      if (i === undefined) { i = verts.length; verts.push(p); index.set(k, i); }
      return i;
    };
    let faces = this.faces.map((f) => {
      const ids = ccw(f.poly).map(vid);
      return ids.filter((v, i) => v !== ids[(i + 1) % ids.length]);
    });
    // Conform: put every vertex that lies on another face's edge into that edge (no T-junctions).
    faces = faces.map((poly) => {
      const out: number[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        out.push(a);
        const A = verts[a], B = verts[b];
        const dx = B[0] - A[0], dy = B[1] - A[1], len2 = dx * dx + dy * dy;
        const on: [number, number][] = [];
        for (let v = 0; v < verts.length; v++) {
          if (v === a || v === b) continue;
          const P = verts[v];
          const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2;
          if (t <= 1e-9 || t >= 1 - 1e-9) continue;
          if (Math.abs(side(A, B, P)) / Math.sqrt(len2) < 1e-7) on.push([t, v]);
        }
        on.sort((x, y) => x[0] - y[0]);
        for (const [, v] of on) out.push(v);
      }
      return out;
    });

    const edges: Edge[] = [];
    const ekey = new Map<string, number>();
    const faceEdges = faces.map((poly, fi) =>
      poly.map((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        let e = ekey.get(k);
        if (e === undefined) { e = edges.length; ekey.set(k, e); edges.push({ a, b, faces: [], born: Infinity }); }
        edges[e].faces.push(fi);
        return e;
      }),
    );
    const onChord = (P: P2, c: { a: P2; b: P2 }) => {
      const dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], len2 = dx * dx + dy * dy;
      const t = ((P[0] - c.a[0]) * dx + (P[1] - c.a[1]) * dy) / len2;
      return t > -1e-7 && t < 1 + 1e-7 && Math.abs(side(c.a, c.b, P)) / Math.sqrt(len2) < 1e-7;
    };
    for (const e of edges) {
      if (e.faces.length < 2) continue;
      for (const c of this.chords) {
        if (c.step < e.born && onChord(verts[e.a], c) && onChord(verts[e.b], c)) e.born = c.step;
      }
    }

    const starts: number[] = [];
    let t = 0, c0 = 0, c1 = 0;
    for (const s of this.steps) {
      starts.push(t);
      if (s.phase === 'intro') c0 = t + s.duration;
      if (s.phase !== 'outro') c1 = t + s.duration;
      t += s.duration;
    }
    return {
      steps: this.steps, starts, duration: t, content: [c0, c1], pose: this.pose,
      verts, faces, tracks: this.faces.map((f) => f.hist), edges, faceEdges, colourDown: opts.colourDown,
      ...(opts.leftOut ? { leftOut: opts.leftOut } : {}),
    };
  }
}

export class StepBuilder {
  readonly joints: Joint[] = [];
  private chains = new Map<Sim, number[]>();
  private pins: { a: Sim; b: Sim; pt: P2 }[] = [];
  private layers: { above: () => Sim[]; below: () => Sim[] }[] = [];
  /** Per tuck in this step: the faces of its pocket's front, found once the step's cuts are done. */
  private tucks: (() => Sim[])[] = [];
  /** Which tuck carries a face. Kept through cuts, like its joints. */
  private tucked = new Map<Sim, number>();
  private nFree = 0;
  /** Which way each solved angle given a `sign` leaves zero, by its free index. */
  private signs = new Map<number, 1 | -1>();
  private restack?: [number, number];

  constructor(private F: Folder, private meta: StepMeta) {}

  private get index() { return this.F.steps.length; }

  info(f: Sim): FaceInfo {
    const c = centroid(f.poly);
    const m = apply(f.T, c[0], c[1], 0);
    return { sheet: c, model: [m[0], m[1]], flat: isFlat(f.T), up: f.T[10] > 0 };
  }

  /** Faces of the paper matching a filter. */
  select(where?: Filter): Sim[] {
    return this.F.faces.filter((f) => !where || where(this.info(f)));
  }

  /**
   * Cut flat faces along a model-space line. Returns what the given faces became.
   * A `soft` cut is where paper flexes without being creased: it leaves no crease mark.
   */
  split(faces: Sim[], a: P2, b: P2, soft = false): Sim[] {
    const want = new Set(faces);
    const out: Sim[] = [];
    const next: Sim[] = [];
    for (const f of this.F.faces) {
      if (!want.has(f)) { next.push(f); continue; }
      if (!isFlat(f.T)) { next.push(f); out.push(f); continue; }
      const inv = invRigid(f.T);
      const pa = apply(inv, a[0], a[1], 0), pb = apply(inv, b[0], b[1], 0);
      const { left, right, chord } = splitConvex(f.poly, [pa[0], pa[1]], [pb[0], pb[1]]);
      if (!left || !right || Math.abs(signedArea(left)) < 1e-10 || Math.abs(signedArea(right)) < 1e-10) {
        next.push(f); out.push(f); continue;
      }
      if (chord && !soft) this.F.chords.push({ a: chord[0], b: chord[1], step: this.index });
      const chain = this.chains.get(f);
      this.chains.delete(f);
      const tuck = this.tucked.get(f);
      this.tucked.delete(f);
      for (const poly of [left, right]) {
        const g: Sim = { ...f, id: this.F.nextId++, poly, hist: f.hist.slice() };
        if (chain) this.chains.set(g, chain);
        if (tuck !== undefined) this.tucked.set(g, tuck);
        next.push(g);
        out.push(g);
      }
    }
    this.F.faces = next;
    return out;
  }

  /**
   * A rotation about the axis a→b (right-handed): by `deg`, by a solved angle, or by
   * an angle in degrees worked out for every moment of the step, `(d) => deg` with d from 0 to 1.
   *
   * A solved angle (`'free'`) starts at 0. From flat paper it can often leave 0 more than one way,
   * and the solver takes whichever it meets first. `sign` (1 or −1) says which way it goes. While the
   * angle is still at 0, the solver looks for a way to leave it on that side; after that, it keeps the
   * angle on that side wherever the pins allow. Joints that share a free index share its sign. If the
   * angle never leaves 0 that way, finishing the step throws.
   */
  rot(a: P2 | Vec3, b: P2 | Vec3, deg: number | 'free' | ((d: number) => number), o: { at?: [number, number]; ease?: EaseName; free?: number; sign?: 1 | -1 } = {}): number {
    const p: Vec3 = [a[0], a[1], a[2] ?? 0];
    const q: Vec3 = [b[0], b[1], b[2] ?? 0];
    let free = -1;
    if (deg === 'free') {
      free = o.free ?? this.nFree;
      this.nFree = Math.max(this.nFree, free + 1);
      if (o.sign !== undefined) {
        if (o.sign !== 1 && o.sign !== -1) throw new Error(`rot: sign is 1 or -1, the way the solved angle leaves 0 (got ${o.sign})`);
        const had = this.signs.get(free);
        if (had !== undefined && had !== o.sign) throw new Error(`rot: free angle ${free} is given sign ${had} on one joint and ${o.sign} on another. Joints that share a free index turn by the same angle: give them one sign, or turn one joint's axis round.`);
        this.signs.set(free, o.sign);
      }
    } else if (o.sign !== undefined) {
      throw new Error(`rot: sign is for a solved angle ('free'). A turn you give goes the way its own sign says.`);
    }
    const script = typeof deg === 'function' ? (d: number) => deg(d) * DEG : undefined;
    this.joints.push({
      rot: true, p, u: normalize([q[0] - p[0], q[1] - p[1], q[2] - p[2]]),
      angle: typeof deg === 'number' ? deg * DEG : script ? script(1) : 0, free,
      at: o.at ?? [0, 1], ease: script ? 'linear' : o.ease ?? 'fold', script,
    });
    return this.joints.length - 1;
  }

  /** A hinge on the line a→b that swings the `sidePt` side `deg` degrees toward +z (toward = 1) or −z. */
  hinge(a: P2, b: P2, sidePt: P2, toward = 1, deg = 180, o: { at?: [number, number]; ease?: EaseName } = {}): number {
    return this.rot(a, b, deg * toward * Math.sign(side(a, b, sidePt)), o);
  }

  /** An in-plane swing about a point (used for reverse folds). Positive = counter-clockwise. */
  swing(pivot: P2, deg: number, o: { at?: [number, number]; ease?: EaseName } = {}): number {
    return this.rot([pivot[0], pivot[1], 0], [pivot[0], pivot[1], 1], deg, o);
  }

  /**
   * A reverse fold, drawn the quick way: the part of the flap beyond the crease is
   * mirrored across the crease, so it ends turned inside out and joined along it,
   * but its crease opens on the way there. For an inside reverse fold that never
   * comes apart, use `insideReverse`.
   * `inside` tucks it between the flap's front and back layers (a crane's neck),
   * `outside` wraps it around them (a swan's neck pulled out).
   *
   * The paper gets there the way your fingers move it: the point rolls over about
   * its own axis, then swings round into place. A reflection is exactly that: a
   * half turn about the axis, then a swing about where the axis meets the crease.
   * With `roll: 'last'` it swings first and rolls once it is clear (for a flap that
   * starts out lying on top of other paper, like a swan's neck along its body).
   * With `book`, the axis is the flap's folded spine and its two halves open away
   * from each other like a book and close on the other side, as real paper turns
   * inside out, instead of rolling over together.
   *
   * @param faces  The flap: every layer that the crease runs through.
   * @param crease Two points on the crease (model space).
   * @param o.side A point on the part that moves.
   * @param o.axis Two points on the moving part's own axis, roughly down its middle.
   * @param o.front Which faces lie on the front half of the model (the rest are the back half).
   */
  reverse(faces: Sim[], crease: [P2, P2], o: { side: P2; axis: [P2, P2]; front: Filter; kind: 'inside' | 'outside'; roll?: 'first' | 'last'; book?: boolean; at?: [number, number]; ease?: EaseName }): Sim[] {
    const [a, b] = crease;
    const parts = this.split(faces.filter((f) => isFlat(f.T)), a, b);
    const s = Math.sign(side(a, b, o.side));
    const moved = parts.filter((f) => Math.sign(side(a, b, this.info(f).model)) === s);
    const [m0, m1] = o.axis;
    const q = intersect(m0, m1, a, b);
    if (!q) throw new Error('reverse: the axis runs parallel to the crease');
    // Reflecting across the axis, then across the crease, is a rotation by twice the angle between them.
    const am = Math.atan2(m1[1] - m0[1], m1[0] - m0[0]), al = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let turn = 2 * (al - am);
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)) / DEG;
    const [t0, t1] = o.at ?? [0, 1];
    const at = (u: number) => t0 + (t1 - t0) * u;
    const isFront = (f: Sim) => o.front(this.info(f));
    const mf = moved.filter(isFront), mb = moved.filter((f) => !isFront(f));
    // A half turn either way ends in the same place. Opening like a book, the front half
    // turns toward the viewer and the back half away, so neither passes through the other.
    const left = moved.length ? Math.sign(side(m0, m1, this.info(moved[0]).model)) || 1 : 1;
    const turns: [Sim[], number][] = o.book ? [[mf, 180 * left], [mb, -180 * left]] : [[moved, 180]];
    // The layers trade places while the point turns over, not while it swings.
    this.restack = o.roll === 'last' ? [at(0.6), t1] : [t0, at(0.35)];
    for (const [group, deg] of turns) {
      if (o.roll === 'last') {
        // Swing, then roll about where the axis has swung to.
        const c = Math.cos(turn * DEG), sn = Math.sin(turn * DEG);
        const turned = (p: P2): P2 => [q[0] + c * (p[0] - q[0]) - sn * (p[1] - q[1]), q[1] + sn * (p[0] - q[0]) + c * (p[1] - q[1])];
        const swing = this.swing(q, turn, { at: [t0, at(0.8)], ease: o.ease ?? 'inOut' });
        const roll = this.rot(turned(m0), turned(m1), deg, { at: [at(0.6), t1], ease: 'inOut' });
        this.attach(group, swing, roll);
      } else {
        const roll = this.rot(m0, m1, deg, { at: [t0, at(0.35)], ease: 'inOut' });
        const swing = this.swing(q, turn, { at: [at(0.2), t1], ease: o.ease ?? 'inOut' });
        this.attach(group, roll, swing);
      }
    }

    // Where the turned part sits among the layers.
    const movedSet = new Set(moved);
    const rest = this.F.faces.filter((f) => !movedSet.has(f));
    const rf = rest.filter(isFront), rb = rest.filter((f) => !isFront(f));
    if (o.kind === 'inside') {
      this.layer(rf, [...mf, ...mb]);
      this.layer(mf, mb);
      this.layer([...mf, ...mb], rb);
    } else {
      this.layer(mf, rest);
      this.layer(rest, mb);
      this.layer(mf, mb);
    }
    return moved;
  }

  /**
   * Pull a point up, as paper does it. The point lies folded back along the model, which is folded
   * in half around it; pulling it up swings the crease at its base round about the spine. The old
   * crease opens flat, a new one forms at half the angle the point turns through, and the wedge of
   * paper between the two folds over with it. (A swan's neck, then its head.)
   *
   * Worked out exactly, so no crease opens on the way: on each side the wedge turns over about the
   * new crease, and the point unfolds about the old one by whatever keeps its spine in the plane
   * between the two sides. The spine is square to the old crease, so it lies along ẑ × that crease
   * wherever the wedge has carried it.
   *
   * @param point The layers of the point itself.
   * @param base  The layers the point is folded back over; the wedge is cut from them.
   * @param o.pivot Where the old crease meets the spine (model space).
   * @param o.crease Direction of the old crease from the pivot, across the paper (degrees from +x, turning toward +y).
   * @param o.turn  Which way the point lies now, and which way it should end up (degrees, same measure).
   * @param o.front Which faces lie on the half of the model nearer +z (the rest are the far half).
   */
  pull(point: Sim[], base: Sim[], o: { pivot: P2; crease: number; turn: [number, number]; front: Filter; at?: [number, number]; ease?: EaseName }): Sim[] {
    const Q = o.pivot;
    const from = (deg: number): P2 => [Q[0] + Math.cos(deg * DEG), Q[1] + Math.sin(deg * DEG)];
    const old = from(o.crease);
    let θ = o.turn[1] - o.turn[0];
    θ = ((((θ + 180) % 360) + 360) % 360) - 180;
    const fresh = from(o.crease + θ / 2);
    const sgn = Math.sign(side(Q, fresh, old));
    const wedge = this.split(base, Q, fresh).filter((f) => Math.sign(side(Q, fresh, this.info(f).model)) === sgn);

    // Toward +z for the near side; the far side mirrors it.
    const up = turn(Q, fresh, 10, v3(old))[2] > 0 ? 1 : -1;
    const lie: Vec3 = [Math.cos(o.turn[0] * DEG), Math.sin(o.turn[0] * DEG), 0];
    // Of the two directions square to the carried crease, follow the one the spine starts along.
    const n = 181, bs = new Float64Array(n);
    let spine = lie;
    for (let i = 1; i < n; i++) {
      const a = (180 * i) / (n - 1);
      const c = turn(Q, fresh, up * a, v3(old));
      let v = unit(cross([0, 0, 1], [c[0] - Q[0], c[1] - Q[1], c[2]]));
      if (v[0] * spine[0] + v[1] * spine[1] + v[2] * spine[2] < 0) v = [-v[0], -v[1], -v[2]];
      spine = v;
      // Seen from the wedge (undo its turn), how far the point has opened about the old crease.
      const target = turn(Q, fresh, -up * a, [Q[0] + v[0], Q[1] + v[1], v[2]]);
      let b = angleAbout(Q, old, [Q[0] + lie[0], Q[1] + lie[1], 0], target);
      while (b - bs[i - 1] > 180) b -= 360;
      while (b - bs[i - 1] < -180) b += 360;
      bs[i] = b;
    }
    const open = (u: number) => {
      const x = Math.min(1, Math.max(0, u)) * (n - 1), i = Math.min(n - 2, Math.floor(x));
      return bs[i] + (bs[i + 1] - bs[i]) * (x - i);
    };
    const e = eases[o.ease ?? 'inOut'];
    const isFront = (f: Sim) => o.front(this.info(f));
    const moved: Sim[] = [];
    for (const σ of [1, -1]) {
      const mine = (f: Sim) => isFront(f) === σ > 0;
      const over = this.rot(Q, fresh, (d) => σ * up * 180 * e(d), { at: o.at });
      const out = this.rot(Q, old, (d) => σ * open(e(d)), { at: o.at });
      this.attach(wedge.filter(mine), over);
      this.attach(point.filter(mine), out, over);
      moved.push(...wedge.filter(mine), ...point.filter(mine));
    }
    // The pulled paper stays wrapped round the outside: nearest +z on the near side, furthest on the far side.
    const set = new Set(moved);
    const rest = this.F.faces.filter((f) => !set.has(f));
    const near = moved.filter(isFront), far = moved.filter((f) => !isFront(f));
    this.layer(near, rest);
    this.layer(rest, far);
    this.layer(near, far);
    return moved;
  }

  /**
   * An inside reverse fold, as paper does it: the point is mirrored across the crease and ends
   * tucked between its own two sides, its spine turned inside out.
   *
   * Flat, stiff paper cannot get there with everything else shut: the point has to pass between
   * two layers that touch. Real paper flexes. The layers beside the crease spread like a mouth,
   * the point swings through, and they close again. Here that flex is one soft line on each side,
   * from where the crease meets the spine into the paper on the far side of the crease from the tip.
   * The paper between that line and the crease (the wedge) lifts about it, the point folds in under
   * it about the crease, and the lift is whatever keeps the point's spine in the plane between the
   * two sides. So every crease stays shut all the way.
   *
   * Call ν the angle between the spine and the crease. The point lands within ν of the crease, so the
   * soft line must be further from the crease than that: any angle γ between ν and 180° − ν works. The
   * largest lift is asin(sin ν / sin γ): ν when the soft line is square to the crease, nearly 90° when
   * it is only just past ν. Square, with the point folded by a, the lift is atan(sin a / tan κ), where
   * κ = 90° − ν: nothing at the start, ν halfway, nothing again at the end.
   *
   * Without `local`, the soft line is square to the crease and every flat face of the model in the
   * wedge lifts. With `local`, only the point's own paper lifts: the faces passed that reach into the
   * wedge and are joined to the point through paper inside it. Every other face stays still, so none
   * may overlap that paper (above or below it) or be joined to it inside the wedge. The soft line
   * starts square to the crease and turns toward it until that holds: it stops where the first face in
   * the way begins. The faces that cross it are cut there, softly, and their parts beyond stay still.
   * A flap that lies against the head stops the spread at the flap, and so does the crease where the
   * point's paper turns into other paper. It throws if the soft line would have to come within 1° of ν.
   *
   * @param faces  The point: every layer that the crease runs through.
   * @param crease Two points on the crease (model space).
   * @param o.side A point on the part that moves, toward its tip.
   * @param o.spine Two points on the point's spine, the folded edge that joins its two sides.
   * @param o.front Which faces lie on the half of the model nearer +z (the rest are the far half).
   * @param o.local The spread stays in the point's own paper and turns its soft line to stay clear of
   *                everything else (above). Otherwise every layer in the wedge spreads.
   */
  insideReverse(faces: Sim[], crease: [P2, P2], o: { side: P2; spine: [P2, P2]; front: Filter; local?: boolean; at?: [number, number]; ease?: EaseName }): Sim[] {
    const [a, b] = crease;
    const V = intersect(o.spine[0], o.spine[1], a, b);
    if (!V) throw new Error('insideReverse: the spine runs parallel to the crease');
    const parts = this.split(faces.filter((f) => isFlat(f.T)), a, b);
    const s = Math.sign(side(a, b, o.side));
    const onSide = (f: Sim, sgn: number) => Math.sign(side(a, b, this.info(f).model)) === sgn;
    const moved = parts.filter((f) => onSide(f, s));
    if (!moved.length) return moved;

    // From where they meet: n along the spine toward the tip, c along the crease into the paper.
    const unit2 = (x: number, y: number): P2 => { const l = Math.hypot(x, y); return [x / l, y / l]; };
    const cx = (p: P2, q: P2) => p[0] * q[1] - p[1] * q[0];
    let n = unit2(o.spine[1][0] - o.spine[0][0], o.spine[1][1] - o.spine[0][1]);
    if ((o.side[0] - V[0]) * n[0] + (o.side[1] - V[1]) * n[1] < 0) n = [-n[0], -n[1]];
    let c = unit2(b[0] - a[0], b[1] - a[1]);
    const mid = centroid(moved.map((f) => this.info(f).model));
    if ((mid[0] - V[0]) * c[0] + (mid[1] - V[1]) * c[1] < 0) c = [-c[0], -c[1]];
    const sinκ = n[0] * c[0] + n[1] * c[1];
    if (sinκ < 1e-6) throw new Error(this.outsideReverse(moved, V, n, c));
    // Square to the crease, away from the tip: the soft line without `local`, and where a local one starts.
    let w: P2 = [-c[1], c[0]];
    if (w[0] * n[0] + w[1] * n[1] > 0) w = [-w[0], -w[1]];

    const set = new Set(moved);
    const stays = (o.local ? parts : this.F.faces).filter((f) => !set.has(f) && isFlat(f.T) && onSide(f, -s));
    let g = w, spread = stays;
    if (o.local) {
      const ν = Math.acos(Math.min(1, sinκ)) / DEG;
      const lim = this.spreadLimit(V, c, w, stays, set, ν + 1);
      if (lim.stuck) {
        const { face, joined, passed, α } = lim.stuck, i = this.info(face);
        const at = (p: P2) => `(${p[0].toFixed(3)}, ${p[1].toFixed(3)})`;
        throw new Error(`insideReverse: with local, the face at sheet ${at(i.sheet)}, lying at ${at(i.model)}, ${joined ? 'is joined to' : 'lies against'} the paper that has to spread, from ${α.toFixed(1)}° off the crease, and the spread must reach past ${ν.toFixed(1)}° (the angle between the spine and the crease) to let the point in, with 1° to spare. `
          + (passed ? 'That face is not joined to the point inside the spread, so it cannot lift with it. ' : 'That face is not among the faces passed. Pass it if it is part of the point\'s own paper. ')
          + 'Or leave out local, so that every layer in the way spreads.');
      }
      if (lim.γ < 90) g = [Math.cos(lim.γ * DEG) * c[0] + Math.sin(lim.γ * DEG) * w[0], Math.cos(lim.γ * DEG) * c[1] + Math.sin(lim.γ * DEG) * w[1]];
      spread = lim.lift;
    }
    const C: P2 = [V[0] + c[0], V[1] + c[1]], G: P2 = [V[0] + g[0], V[1] + g[1]];
    const lip = Math.sign(side(V, G, C));
    const wedge = this.split(spread, V, G, true).filter((f) => onSide(f, -s) && Math.sign(side(V, G, this.info(f).model)) === lip);

    // On the near side the point folds away from you, in under its own side, and that side lifts toward you.
    const tip = -Math.sign(cx(c, n)) || 1;
    const lever = Math.sign(cx(g, n)) || 1;
    const lift = (deg: number) => {
      const φ = tip * deg * DEG, k = sinκ * (1 - Math.cos(φ));
      const mx = n[0] * Math.cos(φ) + c[0] * k, my = n[1] * Math.cos(φ) + c[1] * k, mz = cx(c, n) * Math.sin(φ);
      return Math.atan2(-lever * mz, lever * (g[0] * my - g[1] * mx)) / DEG;
    };
    const e = eases[o.ease ?? 'inOut'];
    const isFront = (f: Sim) => o.front(this.info(f));
    for (const σ of [1, -1]) {
      const mine = (f: Sim) => isFront(f) === σ > 0;
      const open = this.rot(V, G, (d) => σ * lift(180 * e(d)), { at: o.at });
      const fold = this.rot(V, C, (d) => σ * tip * 180 * e(d), { at: o.at });
      this.attach(wedge.filter(mine), open);
      this.attach(moved.filter(mine), fold, open);
    }

    // The point ends between the two sides it came from.
    const rest = this.F.faces.filter((f) => !set.has(f));
    const mf = moved.filter(isFront), mb = moved.filter((f) => !isFront(f));
    this.layer(rest.filter(isFront), moved);
    this.layer(mf, mb);
    this.layer(moved, rest.filter((f) => !isFront(f)));
    return moved;
  }

  /**
   * Where a local spread can reach. V is where the crease meets the spine, c the crease's direction
   * into the paper, w square to it on the far side from the tip. `spread` are the faces that may lift,
   * `point` the faces that fold. The wedge at γ is the paper between c and the soft line γ degrees from
   * it toward w.
   *
   * At each γ, a face of `spread` lifts when it reaches into the wedge and is joined to the point through
   * paper inside it. Any other face that overlaps one that lifts, inside the wedge, or is joined to it
   * there, is in the way. γ starts at 90 and moves to the angle where the nearest such face begins, until
   * nothing is in the way, or until it would pass `floor`: then `stuck` names that face.
   */
  private spreadLimit(V: P2, c: P2, w: P2, spread: Sim[], point: Set<Sim>, floor: number) {
    const angle = (p: P2) => {
      const x = p[0] - V[0], y = p[1] - V[1];
      return Math.hypot(x, y) < 1e-9 ? Infinity : Math.atan2(x * w[0] + y * w[1], x * c[0] + y * c[1]) / DEG;
    };
    const placed = new Map<Sim, P2[]>();
    for (const f of this.F.faces) {
      if (isFlat(f.T)) placed.set(f, ccw(f.poly.map((p) => { const q = apply(f.T, p[0], p[1], 0); return [q[0], q[1]] as P2; })));
    }
    // Which faces are joined to which, along what (model space): every pair with a face that may lift in it.
    const may = new Set(spread);
    const joins = new Map<Sim, { to: Sim; along: [P2, P2] }[]>();
    for (const f of spread) {
      const list: { to: Sim; along: [P2, P2] }[] = [];
      for (const h of this.F.faces) {
        if (h === f) continue;
        const e = sharedEdge(f.poly, h.poly);
        if (e) list.push({ to: h, along: e.map((p) => { const q = apply(f.T, p[0], p[1], 0); return [q[0], q[1]] as P2; }) as [P2, P2] });
      }
      joins.set(f, list);
    }
    const R = 100;
    let γ = 90;
    for (let round = 0; round < 100; round++) {
      const g: P2 = γ < 90 ? [Math.cos(γ * DEG) * c[0] + Math.sin(γ * DEG) * w[0], Math.cos(γ * DEG) * c[1] + Math.sin(γ * DEG) * w[1]] : w;
      const wedge = ccw([V, [V[0] + R * c[0], V[1] + R * c[1]], [V[0] + R * (c[0] + g[0]), V[1] + R * (c[1] + g[1])], [V[0] + R * g[0], V[1] + R * g[1]]]);
      const within = new Map<Sim, P2[]>();
      for (const f of spread) {
        const q = clipConvex(placed.get(f)!, wedge);
        if (q.length >= 3 && Math.abs(signedArea(q)) > 1e-10) within.set(f, q);
      }
      const inWedge = (e: [P2, P2]) => {
        const k = clipSegment(e[0], e[1], wedge);
        return k && Math.hypot(k[1][0] - k[0][0], k[1][1] - k[0][1]) > 1e-7 ? k : undefined;
      };
      // The faces that lift: joined to the point through paper inside the wedge.
      const lift = new Set<Sim>();
      const todo = [...within.keys()].filter((f) => joins.get(f)!.some((j) => point.has(j.to) && inWedge(j.along)));
      todo.forEach((f) => lift.add(f));
      while (todo.length) {
        for (const j of joins.get(todo.pop()!)!) {
          if (within.has(j.to) && !lift.has(j.to) && inWedge(j.along)) { lift.add(j.to); todo.push(j.to); }
        }
      }
      let near: { face: Sim; joined: boolean; passed: boolean; α: number } | undefined;
      const blocks = (face: Sim, joined: boolean, α: number) => { if (!near || α < near.α) near = { face, joined, passed: may.has(face), α }; };
      for (const f of lift) {
        const mine = within.get(f)!;
        for (const [h, poly] of placed) {
          if (lift.has(h) || point.has(h)) continue;
          const both = clipConvex(poly, mine);
          if (both.length >= 3 && Math.abs(signedArea(both)) > 1e-8) blocks(h, false, Math.min(...both.map(angle)));
        }
        for (const j of joins.get(f)!) {
          if (lift.has(j.to) || point.has(j.to)) continue;
          const k = inWedge(j.along);
          if (k) blocks(j.to, true, Math.min(angle(k[0]), angle(k[1])));
        }
      }
      if (!near || near.α >= γ - 1e-9) return { γ, lift: [...lift] };
      if (near.α <= floor) return { γ: near.α, lift: [], stuck: near };
      γ = near.α;
    }
    throw new Error('insideReverse: the local spread found no soft line in 100 tries');
  }

  /**
   * Why a call to insideReverse looks like an outside reverse fold. The crease direction into the paper
   * is taken toward the middle of the point's faces, so paper the crease line cuts across the spine can
   * turn it round.
   */
  private outsideReverse(moved: Sim[], V: P2, n: P2, c: P2): string {
    const half = (p: P2) => Math.sign(n[0] * (p[1] - V[1]) - n[1] * (p[0] - V[0]));
    const toward = half([V[0] + c[0], V[1] + c[1]]);
    const area = (f: Sim) => Math.abs(signedArea(f.poly));
    const largest = (fs: Sim[]) => fs.reduce((x, y) => (area(y) > area(x) ? y : x));
    const at = (p: P2) => `(${p[0].toFixed(3)}, ${p[1].toFixed(3)})`;
    const named = (f: Sim) => { const i = this.info(f); return `sheet ${at(i.sheet)}, lying at ${at(i.model)}`; };
    const line = 'The crease is taken as the whole line through crease[0] and crease[1], cut across every face passed, and every piece on the tip\'s side of it is the point.';
    const there = moved.filter((f) => half(this.info(f).model) === toward);
    const other = moved.filter((f) => half(this.info(f).model) !== toward);
    if (toward === 0 || !there.length) return `insideReverse: the crease runs square to the spine, so the point would land on its own spine. That is not an inside reverse fold. ${line}`;
    if (other.length) {
      return `insideReverse: the point would land outside its own sides, as in an outside reverse fold. ${line} Here the pieces lie on both sides of the spine, and ${there.length} of them, the largest at ${named(largest(there))}, `
        + 'lie where the crease leans away from the tip, which makes the fold look like an outside reverse fold. Pass only the faces of the point itself: a within() of the paper the earlier folds made into it.';
    }
    return `insideReverse: the point would land outside its own sides (that is an outside reverse fold, which the engine cannot do): from the spine, the crease leans away from the tip. ${line} The largest piece is at ${named(largest(there))}. If that is not paper of the point, pass only the point's own faces.`;
  }

  /** A straight move. */
  move(v: Vec3, o: { at?: [number, number]; ease?: EaseName } = {}): number {
    this.joints.push({ rot: false, p: [0, 0, 0], u: v, angle: 0, free: -1, at: o.at ?? [0, 1], ease: o.ease ?? 'fold' });
    return this.joints.length - 1;
  }

  /** Fold: cut the matching faces on a→b and swing the side containing `side` over. */
  fold(a: P2, b: P2, o: { where?: Filter; side: P2; toward?: number; deg?: number; at?: [number, number]; ease?: EaseName }): Sim[] {
    const faces = this.split(this.select(o.where).filter((f) => isFlat(f.T)), a, b);
    const s = Math.sign(side(a, b, o.side));
    const moved = faces.filter((f) => Math.sign(side(a, b, this.info(f).model)) === s);
    this.attach(moved, this.hinge(a, b, o.side, o.toward ?? 1, o.deg ?? 180, o));
    return moved;
  }

  /**
   * Fold a flap up and tuck it inside: it comes up toward `toward` and slides in under the front
   * layer of a pocket. It cuts and turns exactly as `fold` does. `under` names the pocket's front
   * faces. For the whole step the flap is painted beneath them wherever they overlap on screen, as a
   * hand sees it once the flap passes the crease, and it ends behind them in the stack.
   */
  tuck(a: P2, b: P2, o: { where?: Filter; side: P2; toward?: number; under: Filter; at?: [number, number]; ease?: EaseName }): Sim[] {
    const moved = this.fold(a, b, o);
    const t = this.tucks.length;
    for (const f of moved) this.tucked.set(f, t);
    const flap = () => this.F.faces.filter((f) => this.tucked.get(f) === t);
    const front = () => this.select(o.under).filter((f) => this.tucked.get(f) !== t);
    this.tucks.push(front);
    // Behind the front layer: further from the viewer, who is on the side the flap turns toward.
    if ((o.toward ?? 1) > 0) this.layers.push({ above: front, below: flap });
    else this.layers.push({ above: flap, below: front });
    return moved;
  }

  /** Carry faces on joints, innermost first. Appends to any joints they already ride. */
  attach(faces: Sim[], ...joints: number[]): void {
    for (const f of faces) this.chains.set(f, [...(this.chains.get(f) ?? []), ...joints]);
  }

  /** Keep a sheet point shared by two faces together while solving free angles. */
  pin(a: Sim, b: Sim, pt: P2): void {
    this.pins.push({ a, b, pt });
  }

  /**
   * Force `above` faces to stack over `below` faces wherever they overlap. Each is a list of faces,
   * or a filter that picks from every face once the step's cuts are done.
   */
  layer(above: Sim[] | Filter, below: Sim[] | Filter): void {
    const pick = (x: Sim[] | Filter) => (Array.isArray(x) ? () => x : () => this.select(x));
    this.layers.push({ above: pick(above), below: pick(below) });
  }

  /**
   * Joints composed at progress d. With `eased`, each joint's own easing is
   * applied over its own `at` window (so an out-and-back ease like 'breathe' really ends where it began);
   * solved steps always share one progress value.
   */
  private compose(chain: number[], d: number, free: number[], eased = false): Mat {
    let M = identity();
    for (const j of chain) {
      const J = this.joints[j];
      const dj = eased && this.nFree === 0 ? eases[J.ease](Math.min(1, Math.max(0, (d - J.at[0]) / Math.max(1e-6, J.at[1] - J.at[0])))) : d;
      M = mul(jointMatrix(J, dj, free[J.free] ?? 0), M);
    }
    return M;
  }

  private place(f: Sim, d: number, free: number[], eased = false): Mat {
    const ch = this.chains.get(f);
    return ch ? mul(this.compose(ch, d, free, eased), f.T) : f.T;
  }

  private solve(): Float64Array[] {
    if (!this.nFree) return [];
    const tables = Array.from({ length: this.nFree }, () => new Float64Array(SAMPLES));
    let x = new Array(this.nFree).fill(0);
    /** How far apart each pin's two faces hold its point at progress d, with the solved angles v. */
    const pinnedAt = (d: number) => (v: number[]) => {
      const r: number[] = [];
      for (const { a, b, pt } of this.pins) {
        const pa = apply(this.place(a, d, v), pt[0], pt[1], 0);
        const pb = apply(this.place(b, d, v), pt[0], pt[1], 0);
        r.push(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
      }
      return r;
    };
    /** How far every joint that is not solved has turned (radians) or moved at progress d. */
    const given = (d: number) => this.joints.map((j) => (j.free >= 0 ? 0 : !j.rot ? Math.hypot(...j.u) * d : j.script ? j.script(d) : j.angle * d));
    for (let i = 0; i < SAMPLES; i++) {
      const pinned = pinnedAt(i / (SAMPLES - 1));
      const before = x;
      x = gaussNewton(x, pinned);
      if (this.signs.size && i > 0) {
        const now = given(i / (SAMPLES - 1)), then = given((i - 1) / (SAMPLES - 1));
        x = this.keepSigns(before, x, pinned, Math.max(...now.map((v, j) => Math.abs(v - then[j]))));
      }
      x.forEach((v, k) => (tables[k][i] = v));
    }
    // A flat-folded end state is singular for the solver, and it can stop a few degrees short of it.
    // Put the angles within 0.1 rad of a multiple of 90° on it, if the pins hold there at least as well.
    const miss = (v: number[]) => pinnedAt(1)(v).reduce((s, r) => s + r * r, 0);
    const end = x, flat = end.map((v) => { const q = Math.round(v / (Math.PI / 2)) * (Math.PI / 2); return Math.abs(v - q) < 0.1 ? q : v; });
    if (flat.some((q, k) => q !== end[k]) && miss(flat) <= Math.max(miss(end), 1e-24)) flat.forEach((q, k) => (tables[k][SAMPLES - 1] = q));
    for (const t of tables) {
      const q = Math.round(t[SAMPLES - 1] / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(t[SAMPLES - 1] - q) < 1e-3) t[SAMPLES - 1] = q;
    }
    for (const [k, s] of this.signs) {
      if (!tables[k].some((v) => s * v > 1e-9)) {
        throw new Error(`step "${this.meta.label}": free angle ${k} is given sign ${s}, but it never leaves 0 that way. No motion the pins allow turns it that way: give the other sign, or check the pins and the turns you give.`);
      }
    }
    return tables;
  }

  /**
   * Keep the solved angles given a sign on their side of 0. `x` is what the solver found from `before`,
   * the angles a moment earlier, and `moved` is the most any joint that is not solved turned (radians)
   * or moved in that moment. A signed angle is on its side when it is at least a twentieth of `moved`
   * past 0 that way; nearer 0 is the paper still flat. If one is not, solve again from starts that lean
   * each signed angle its own way, by half of `moved` up to eight times it, and take the answer nearest
   * `before` that has every signed angle on its side. No answer may move an angle more than eight times
   * `moved`: one that does is another state of the paper, not the next moment of this one. With no
   * such answer, `x` stands.
   */
  private keepSigns(before: number[], x: number[], pinned: (v: number[]) => number[], moved: number): number[] {
    const right = (v: number[]) => [...this.signs].every(([k, s]) => s * v[k] >= moved / 20);
    if (!(moved > 1e-12) || right(x)) return x;
    const miss = (v: number[]) => pinned(v).reduce((s, r) => s + r * r, 0);
    const enough = Math.min(1e-16, Math.max(miss(x), 1e-20));
    let best = x, bestD = Infinity;
    for (const c of [0.5, 1, 2, 4, 8]) {
      for (const from of [x, before]) {
        const seed = from.slice();
        for (const [k, s] of this.signs) seed[k] = before[k] + s * c * moved;
        const y = gaussNewton(seed, pinned);
        const dist = Math.max(...y.map((v, k) => Math.abs(v - before[k])));
        if (right(y) && miss(y) <= enough && dist <= 8 * moved && dist < bestD) { best = y; bestD = dist; }
      }
    }
    return best;
  }

  finish(): void {
    const F = this.F;
    const table = this.solve();
    const at = (d: number) => table.map((t) => sampleTable(t, d));
    const end = at(1);
    const Tend = new Map<Sim, Mat>(F.faces.map((f) => [f, settle(this.place(f, 1, end, true))]));

    // Stacking: compare every overlapping pair of faces that ends flat.
    // A face that ends where it began (a flick out and back) keeps the order it had.
    type Item = { f: Sim; poly: P2[]; box: number[]; still: boolean; moved: boolean; T0: Mat; land: [number, number] };
    const items: Item[] = [];
    for (const f of F.faces) {
      const T = Tend.get(f)!;
      if (!isFlat(T)) continue;
      const poly = ccw(f.poly.map((p) => { const q = apply(T, p[0], p[1], 0); return [q[0], q[1]] as P2; }));
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of poly) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
      const ch = this.chains.get(f);
      // Carry the current stacking along as a tiny offset so rigidly moved stacks keep (or reverse) their order.
      const T0 = mul(translate(0, 0, f.rank * 1e-7), f.T);
      // The window of the joint that lands it last: a face is judged just before it lands.
      let land: [number, number] = [0, 1];
      if (ch && !this.nFree) land = ch.map((j) => this.joints[j].at).reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && b[0] > a[0]) ? b : a));
      items.push({ f, poly, box, still: !ch || sameMat(T, f.T), moved: !!ch, T0, land });
    }
    const forced = new Map<string, number>();
    for (const layer of this.layers) {
      const above = layer.above(), below = layer.below();
      for (const a of above) for (const b of below) { forced.set(`${a.id}|${b.id}`, 1); forced.set(`${b.id}|${a.id}`, -1); }
    }
    const zAt = (T: Mat, c: P2) => {
      const nz = T[10];
      if (Math.abs(nz) < 1e-3) return T[11];
      return T[11] - (T[2] * (c[0] - T[3]) + T[6] * (c[1] - T[7])) / nz;
    };
    // A pair is compared just before the later of the two lands, with the other where it is then:
    // two hands in one step stack as the same two folds in two steps would.
    const Tn = (A: Item, d: number) => (A.moved ? mul(this.compose(this.chains.get(A.f)!, d, at(d), true), A.T0) : A.T0);
    const n = items.length;
    const ups: number[][] = items.map(() => []);
    const downs: number[][] = items.map(() => []);
    const indeg = new Int32Array(n);
    // Forced edges not yet placed, per face: a cycle is broken at an edge the motion chose, never at a forced one.
    const hard = new Int32Array(n);
    const hardUps: number[][] = items.map(() => []);
    for (let i = 0; i < n; i++) {
      const A = items[i];
      for (let j = i + 1; j < n; j++) {
        const B = items[j];
        if (A.box[2] <= B.box[0] + 1e-9 || B.box[2] <= A.box[0] + 1e-9 || A.box[3] <= B.box[1] + 1e-9 || B.box[3] <= A.box[1] + 1e-9) continue;
        const inter = clipConvex(A.poly, B.poly);
        if (inter.length < 3 || Math.abs(signedArea(inter)) < 1e-8) continue;
        let o = forced.get(`${A.f.id}|${B.f.id}`);
        const isForced = o !== undefined;
        if (o === undefined) {
          if (A.still && B.still) o = A.f.rank > B.f.rank || (A.f.rank === B.f.rank && A.f.id > B.f.id) ? 1 : -1;
          else {
            // The window is that of the face that lands somewhere new; of two, the later.
            const w = B.still || (!A.still && (A.land[1] > B.land[1] || (A.land[1] === B.land[1] && A.land[0] >= B.land[0]))) ? A.land : B.land;
            const d = w[0] + NEAR_END * (w[1] - w[0]);
            const c = centroid(inter);
            o = zAt(Tn(A, d), c) > zAt(Tn(B, d), c) ? 1 : -1;
          }
        }
        const [lo, hi] = o > 0 ? [j, i] : [i, j];
        ups[lo].push(hi); downs[hi].push(lo); indeg[hi]++;
        if (isForced) { hardUps[lo].push(hi); hard[hi]++; }
      }
    }
    const order: number[] = [];
    const done = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      let pick = -1;
      for (let i = 0; i < n; i++) {
        if (done[i] || indeg[i] > 0) continue;
        if (pick < 0 || items[i].f.rank < items[pick].f.rank || (items[i].f.rank === items[pick].f.rank && items[i].f.id < items[pick].f.id)) pick = i;
      }
      if (pick < 0) { for (let i = 0; i < n; i++) if (!done[i] && hard[i] === 0 && (pick < 0 || items[i].f.rank < items[pick].f.rank)) pick = i; }
      if (pick < 0) { for (let i = 0; i < n; i++) if (!done[i] && (pick < 0 || items[i].f.rank < items[pick].f.rank)) pick = i; }
      done[pick] = 1;
      order.push(pick);
      for (const u of ups[pick]) indeg[u]--;
      for (const u of hardUps[pick]) hard[u]--;
    }
    const level = new Int32Array(n);
    const pos = new Int32Array(n);
    order.forEach((i, k) => (pos[i] = k));
    for (const i of order) for (const d of downs[i]) if (pos[d] < pos[i]) level[i] = Math.max(level[i], level[d] + 1);

    const pockets = new Map<Sim, number[]>();
    this.tucks.forEach((front, t) => { for (const f of front()) pockets.set(f, [...(pockets.get(f) ?? []), t]); });

    const newLevel = new Map<Sim, number>();
    const newRank = new Map<Sim, number>();
    order.forEach((i, k) => { newLevel.set(items[i].f, level[i]); newRank.set(items[i].f, k); });
    for (const f of F.faces) {
      const nl = newLevel.get(f) ?? f.level;
      const tr: Track = { T: f.T, chain: this.chains.get(f) ?? [], z0: f.level * LAYER, z1: nl * LAYER };
      const tuck = this.tucked.get(f), under = pockets.get(f);
      if (tuck !== undefined) tr.tuck = tuck;
      if (under) tr.under = under;
      f.hist.push(tr);
      f.T = Tend.get(f)!;
      f.level = nl;
      f.rank = newRank.get(f) ?? f.rank;
    }
    F.steps.push({ ...this.meta, joints: this.joints, table, restack: this.restack, ...(this.tucks.length ? { tucks: this.tucks.length } : {}) });
  }
}

/** The stretch of boundary two faces share on the sheet, when they are joined there; otherwise undefined. */
function sharedEdge(p: P2[], q: P2[]): [P2, P2] | undefined {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1e-12) continue;
    for (let j = 0; j < q.length; j++) {
      const c = q[j], d = q[(j + 1) % q.length];
      if (Math.abs(side(a, b, c)) / len > 1e-7 || Math.abs(side(a, b, d)) / len > 1e-7) continue;
      const tc = ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (len * len);
      const td = ((d[0] - a[0]) * dx + (d[1] - a[1]) * dy) / (len * len);
      const lo = Math.max(0, Math.min(tc, td)), hi = Math.min(1, Math.max(tc, td));
      if ((hi - lo) * len > 1e-7) return [[a[0] + dx * lo, a[1] + dy * lo], [a[0] + dx * hi, a[1] + dy * hi]];
    }
  }
  return undefined;
}

/** The part of the segment a→b inside a counter-clockwise convex polygon, or undefined. */
function clipSegment(a: P2, b: P2, poly: P2[]): [P2, P2] | undefined {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // On the edge counts as inside.
    const near = (v: number) => (Math.abs(v) / len < 1e-9 ? 0 : v);
    const sa = near(side(p, q, a)), sb = near(side(p, q, b));
    if (sa < 0 && sb < 0) return undefined;
    if (sa < 0) t0 = Math.max(t0, sa / (sa - sb));
    else if (sb < 0) t1 = Math.min(t1, sa / (sa - sb));
  }
  if (t1 <= t0) return undefined;
  const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return [at(t0), at(t1)];
}

/**
 * A filter for "the paper these faces are made of", to keep for later steps. It matches every face
 * whose middle lies on the part of the sheet they cover. Later folds cut faces in two and the old
 * objects go stale; where the paper came from on the sheet never changes.
 *
 *   let inFlap: Filter;
 *   F.step(..., (s) => { inFlap = within(s.fold(a, b, { side, toward: 1 })); });
 *   F.step(..., (s) => { s.fold(c, d, { where: inFlap, side, toward: 1 }); });
 */
export function within(faces: readonly Face[]): Filter {
  const polys = faces.map((f) => f.poly);
  return (f) => polys.some((poly) => inside(poly, f.sheet));
}
