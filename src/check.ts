/**
 * Quick, browser-free checks that a model looks right as it folds.
 *
 *   import { inspect, describeIssues } from 'origami-loaders/check';
 *   const issues = inspect(buildTulip());
 *   if (issues.length) throw new Error(describeIssues('tulip', issues));
 *
 * An empty list means the paper behaves. Run it on every model you write; it
 * takes well under a second.
 *
 * For a handful of moments in every step this lays the frame out exactly as
 * the renderer does (same panels, same paint order) and looks for:
 *
 * - order: two faces overlap on screen and the one further away is painted
 *   over the nearer one, so the wrong side or layer of the paper shows. One
 *   pair only is allowed it: during a tuck step, the tucked flap painted under
 *   the pocket's front face it slides beneath (`s.tuck`).
 *   Also, on its own, without the heights the painter used: two overlapping
 *   layers that turn together as one packet must be painted in the order they
 *   had across the packet at the start of the step, seen from the side that
 *   now faces the eye. Otherwise the packet is painted inside out.
 *   Either way, only the part of the overlap that shows counts. Where a face
 *   painted after both covers it, the two could be painted either way round
 *   and the picture would be the same. And of what shows, only the part half
 *   a pixel wide or more counts, in pixels of the bench's 720 px pictures
 *   (see misdrawn).
 * - cancel: a face rides joints that undo each other within one step. That is
 *   almost always a fold line running on into a flap it was not meant for.
 * - tear:  two faces that share a crease drift apart. Paper never does this,
 *   so every crease is checked at many moments of every step, with no
 *   exceptions.
 * - through: a face that lay on, or under, another layer comes out on that
 *   layer's far side, whether the layer stays still or moves too: a flap
 *   turned the wrong way, a wing that beats down through the body it rests
 *   on, two flaps that swing through each other. Paper cannot pass through
 *   paper. Two faces that move apart may meet again the other way round, so
 *   their side is learnt again when they next overlap. So it is when a face
 *   goes round a layer's edge between two moments, as paper lying across a
 *   crease does when the paper past the crease folds away under it.
 *   Also: two faces that did not lie on each other when the step began, and
 *   meet during it, must not cross, as two flaps folded in from both sides
 *   at once do when they meet over the middle. Two faces on different joints
 *   that do not share an edge cross when each reaches through the other's
 *   plane, inside the other's outline, on both sides of it. And two that come
 *   to lie on each other during the step must each stay on the side it came
 *   from, as the side test above has it.
 *   And two faces joined along a crease fold until they lie flat on each
 *   other, and no further. Each crease's fold angle is followed from the flat
 *   sheet through every moment looked at; past 180 degrees either way, one
 *   face has turned on into the other (see creaseFaults). A crease that has
 *   come open is left to the tearing test.
 *   Tearing and paper through paper are looked at 40 times a step, and more
 *   often inside the window of a joint that moves over a short part of the
 *   step (see momentsOf).
 */
import { DEG, apply, mul, type Mat, type Vec3 } from './math';
import { ccw, centroid, clipConvex, grow, minusConvex, shrink, signedArea, type P2 } from './geom';
import { invRigid, jointMatrix, LAYER, type Folded, type Step } from './fold';
import { Player, type Frame } from './player';
import { defaultCamera, layoutFrame, type Layout } from './scene';

export interface Issue {
  kind: 'order' | 'cancel' | 'tear' | 'through';
  step: number;
  label: string;
  /** Progress through the step. */
  at: number;
  detail: string;
}

/** Moments sampled in every step, through the fold to its very end. */
export const MOMENTS = [0.25, 0.5, 0.75, 0.999];
/** Smallest on-screen overlap worth checking, and the least of one that must show to count, in view-box units². */
const MIN_AREA = 2e-4;
/**
 * One pixel of the bench's large pictures, in view-box units: the loader's view box is 3.2 across (element.ts), and
 * `render --big` and final.png draw it 720 px across (scripts/fold.mjs).
 */
const PIXEL = 3.2 / 720;
/** Half the least width of what shows that counts, which is half a pixel (see misdrawn). */
const TRIM = PIXEL / 4;
/** Depth difference below which two faces count as touching, not stacked. */
const MIN_DEPTH = 2e-5;

/** Moments sampled in every step for tearing and paper through paper, with more in a short joint window (momentsOf). */
const TEAR_MOMENTS = Array.from({ length: 40 }, (_, i) => ((i + 1) / 40) * 0.999);
/** Largest gap between two faces along a shared crease that still counts as joined. */
const MAX_GAP = 2e-3;
/** How far past a still layer's plane paper must go, in sheet units, before it counts as through it. */
const THROUGH_DEPTH = 0.02;
/** Smallest patch of a still layer that paper must cross to count, in sheet units². */
const THROUGH_AREA = 1e-3;
/**
 * How far each of two faces that cross must reach past the other's plane, on both sides of it and inside its
 * outline, in sheet units: one layer. In `frame.T` stacked layers lie in one plane, so they reach no way past.
 */
const CROSS_DEPTH = LAYER;
/**
 * The least number of moments looked at inside a joint's window, for tearing and paper through paper: as many as
 * TEAR_MOMENTS put inside a window 0.3 of a step long (see momentsOf).
 */
const MIN_INSIDE = 12;
/**
 * How far past flat, in degrees, two faces joined along a crease may fold before it counts. Turned 0.01° past flat,
 * paper as long as the frame's diagonal (4.5 view-box units) moves 0.0008 out of its plane, under a fifth of a pixel
 * of the bench's large pictures. Every model in this repository that passes the check folds at most 1e-13° past flat,
 * which is float noise: the check reads `frame.T`, which holds no layer offsets (those are moves along a stack, not
 * turns), so a flat fold is 180° exactly.
 */
const PAST_FLAT = 0.01;
/**
 * The most a crease may turn between two moments looked at before the check looks between them too, in degrees. A
 * crease's angle is known only up to whole turns at each moment; followed in steps of less than half a turn, it has
 * no jumps. In the models in this repository no crease turns more than 46° between two moments.
 */
const MAX_TURN = 90;
/** How many times the check halves the gap between two moments to follow a crease that turns more than MAX_TURN in it. */
const MAX_HALVINGS = 8;

const isFlat = (T: Mat) => Math.abs(Math.abs(T[10]) - 1) < 1e-6 && Math.abs(T[11]) < 1e-5;

/** The part of a polygon in space lying more than `depth` beyond the plane z = 0 on the side `sign` points away from, seen from above. */
function beyond(P: Vec3[], sign: number, depth: number): P2[] {
  const out: P2[] = [];
  const h = (p: Vec3) => sign * p[2] + depth;   // < 0: through
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const ha = h(a), hb = h(b);
    if (ha < 0) out.push([a[0], a[1]]);
    if ((ha < 0) !== (hb < 0)) { const t = ha / (ha - hb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/**
 * How far a flat polygon in space goes above the plane z = 0 and below it, where it lies over a convex outline in
 * that plane (counter-clockwise): [lowest, highest], both 0 when it goes no way past the plane on that side.
 * Undefined when no part of it lies over the outline.
 */
function heights(P: Vec3[], outline: P2[]): [number, number] | undefined {
  let part = P;
  for (let i = 0; i < outline.length && part.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const input = part;
    part = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const sp = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const sq = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
      if (sp >= 0) part.push(p);
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        part.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
      }
    }
  }
  if (part.length < 3) return undefined;
  let lo = 0, hi = 0;
  for (const p of part) { if (p[2] < lo) lo = p[2]; if (p[2] > hi) hi = p[2]; }
  return [lo, hi];
}

/** How far a flat polygon in space reaches through the plane z = 0 inside a convex outline: the lesser of how far above and how far below. */
function reach(P: Vec3[], outline: P2[]): number {
  const h = heights(P, outline);
  return h ? Math.min(h[1], -h[0]) : 0;
}

/** Which side of the plane z = 0 a flat polygon in space lies on over a convex outline: 1 above, -1 below, 0 neither or both. */
function sideOver(P: Vec3[], outline: P2[]): number {
  const h = heights(P, outline);
  if (!h) return 0;
  return h[1] > CROSS_DEPTH && h[0] > -CROSS_DEPTH ? 1 : h[0] < -CROSS_DEPTH && h[1] < CROSS_DEPTH ? -1 : 0;
}

/**
 * The part of face f's own sheet that lies over face g's outline, both counter-clockwise, with f placed in g's frame
 * by M. Empty when f stands on edge to g.
 */
function overPart(M: Mat, sheetF: P2[], outlineG: P2[]): P2[] {
  const det = M[0] * M[5] - M[1] * M[4];
  if (Math.abs(det) < 1e-9) return [];
  const back = outlineG.map(([X, Y]): P2 => [(M[5] * (X - M[3]) - M[1] * (Y - M[7])) / det, (M[0] * (Y - M[7]) - M[4] * (X - M[3])) / det]);
  return clipConvex(sheetF, ccw(back));
}

/** Every face as it lies at one moment: its middle, its plane's normal, and its corners, which for face f start at first[f]. */
interface Placed { mid: Float64Array; normal: Float64Array; corner: Float64Array; first: Int32Array }

/** Whether face f's corners lie on both sides of face g's plane, each side by more than CROSS_DEPTH. */
function straddles(at: Placed, f: number, g: number): boolean {
  const { mid, normal, corner, first } = at;
  const G = 3 * g, nx = normal[G], ny = normal[G + 1], nz = normal[G + 2];
  const w = nx * mid[G] + ny * mid[G + 1] + nz * mid[G + 2];
  let lo = 0, hi = 0;
  for (let i = first[f]; i < first[f + 1]; i += 3) {
    const h = nx * corner[i] + ny * corner[i + 1] + nz * corner[i + 2] - w;
    if (h < lo) lo = h; else if (h > hi) hi = h;
  }
  return hi > CROSS_DEPTH && lo < -CROSS_DEPTH;
}

/**
 * The pairs of faces in `pairs` (f, g, f, g ...) to look at more closely at one moment, each as the index of its
 * f. `cross`: each face's corners lie on both sides of the other's plane, so the two may cross. `landed`: the two
 * have come to lie in one plane since the moment before, so they may have come to lie on each other. `together`
 * holds, for each pair, whether it lay in one plane at the moment before, and is brought up to date. `radius` is
 * how far each face's corners lie from its middle. Nearly every pair fails one of the cheap tests that come first.
 */
function scan(pairs: Int32Array, radius: Float64Array, at: Placed, together: Uint8Array): { cross: number[]; landed: number[] } {
  const { mid, normal } = at;
  const cross: number[] = [], landed: number[] = [];
  for (let p = 0; p < pairs.length; p += 2) {
    const f = pairs[p], g = pairs[p + 1], F = 3 * f, G = 3 * g;
    const nfx = normal[F], nfy = normal[F + 1], nfz = normal[F + 2], ngx = normal[G], ngy = normal[G + 1], ngz = normal[G + 2];
    const dx = mid[F] - mid[G], dy = mid[F + 1] - mid[G + 1], dz = mid[F + 2] - mid[G + 2];
    const hf = ngx * dx + ngy * dy + ngz * dz;
    // Planes all but parallel: neither face can reach both ways past the other's. They lie in one plane when
    // f's middle lies in g's.
    const cos = nfx * ngx + nfy * ngy + nfz * ngz;
    if (cos > 1 - 1e-9 || cos < -1 + 1e-9) {
      const one = hf < CROSS_DEPTH && hf > -CROSS_DEPTH ? 1 : 0;
      if (one && !together[p >> 1]) landed.push(p);
      together[p >> 1] = one;
      continue;
    }
    together[p >> 1] = 0;
    // Too far apart to touch, or the ball round one face's corners all on one side of the other's plane.
    const rf = radius[f], rg = radius[g];
    if (dx * dx + dy * dy + dz * dz >= (rf + rg) * (rf + rg)) continue;
    const hg = nfx * dx + nfy * dy + nfz * dz;
    if (hf >= rf - CROSS_DEPTH || hf <= CROSS_DEPTH - rf || hg >= rg - CROSS_DEPTH || hg <= CROSS_DEPTH - rg) continue;
    if (straddles(at, f, g) && straddles(at, g, f)) cross.push(p);
  }
  return { cross, landed };
}

function sameMat(a: Mat, b: Mat, eps = 1e-7) {
  for (let i = 0; i < 12; i++) if (Math.abs(a[i] - b[i]) > eps) return false;
  return true;
}

/** Distance along the eye ray through a screen point to a face's plane (∞ if edge-on). */
function depthAt(p0: Vec3, n: Vec3, sx: number, sy: number, D: number): number {
  const dir: Vec3 = [sx, -sy, -D];
  const den = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2];
  if (Math.abs(den) < 1e-9) return Infinity;
  return (n[0] * p0[0] + n[1] * p0[1] + n[2] * (p0[2] - D)) / den;
}

/**
 * A packet of layers that turns together is rigid: its layers keep the order they had along its
 * own normal when the step began, whatever heights the player gives them. For two faces that lay
 * flat at the start and ride the same joints, which one the eye should see in front, worked out
 * from that order and the side of the packet now facing the eye. Undefined for any other pair.
 */
function packetOrder(m: Folded, f: number, g: number, k: number, pts: Vec3[][], normals: Vec3[], D: number) {
  const a = m.tracks[f][k], b = m.tracks[g][k];
  if (!a.chain.length || a.chain.join() !== b.chain.join() || a.z0 === b.z0) return undefined;
  if (Math.abs(a.T[10]) < 1 - 1e-6 || Math.abs(b.T[10]) < 1 - 1e-6) return undefined;
  // Layers of the packet overlap where they lay at the start, not where perspective makes two neighbours touch.
  const flat = (tr: typeof a, f: number) => ccw(m.faces[f].map((v) => { const q = apply(tr.T, m.verts[v][0], m.verts[v][1], 0); return [q[0], q[1]] as P2; }));
  const inter = clipConvex(flat(a, f), flat(b, g));
  if (inter.length < 3 || Math.abs(signedArea(inter)) < 1e-6) return undefined;
  // The packet's normal now: the start's +z, carried by the joints, which turn f's own normal too.
  const n = normals[f], σ = Math.sign(a.T[10]), p = pts[f][0];
  const toEye = σ * (n[0] * -p[0] + n[1] * -p[1] + n[2] * (D - p[2])) / Math.hypot(n[0], n[1], n[2]);
  if (Math.abs(toEye) < 1e-6) return undefined;
  const high = a.z0 > b.z0 ? f : g, low = high === f ? g : f;
  return toEye > 0 ? { near: high, far: low } : { near: low, far: high };
}

type Box = [number, number, number, number];
const boxOf = (poly: P2[]): Box => {
  const b: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of poly) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};
const apart = (A: Box, B: Box) => A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1];

/**
 * What of a convex screen polygon shows past `covers`, the outlines of faces painted over it: the pieces left once
 * each cover is cut away, convex and apart, and their area. Once less than `least` is left it stops and returns
 * what is left then: the covers still to come could only leave less.
 */
function uncovered(poly: P2[], covers: P2[][], least: number): { pieces: P2[][]; left: number } {
  let pieces = poly.length < 3 ? [] : [poly];
  let left = pieces.length ? Math.abs(signedArea(poly)) : 0;
  for (const c of covers) {
    if (left < least) break;
    const box = boxOf(c);
    pieces = pieces.flatMap((q) => (apart(boxOf(q), box) ? [q] : minusConvex(q, c).filter((r) => Math.abs(signedArea(r)) > 1e-12)));
    left = pieces.reduce((s, q) => s + Math.abs(signedArea(q)), 0);
  }
  return { pieces, left };
}

/** The area the convex polygons `polys` cover between them, each counter-clockwise, worked out until it reaches `enough`. */
function unionArea(polys: P2[][], enough: number): number {
  let total = 0;
  for (let i = 0; i < polys.length && total < enough; i++) total += uncovered(polys[i], polys.slice(0, i), 0).left;
  return total;
}

/** Two faces painted the wrong way round at one moment: `far` is drawn over `near`, which should hide it where they overlap. */
export interface Misdrawn {
  near: number;
  far: number;
  /** How much the two overlap on screen, in view-box units². */
  area: number;
  /**
   * How much of that overlap shows: the part that no face painted after both covers. MIN_AREA or more of that part
   * is half a pixel wide or more (see misdrawn).
   */
  shown: number;
}

/**
 * The overlaps painted the wrong way round in one frame of step k, laid out as the renderer lays it out
 * (`layoutFrame`). `back`: the face further away along the eye ray through the middle of the overlap is drawn
 * over the nearer one; `gap` is how much further. `inside`: two layers of a packet turning as one are drawn
 * inside out (see packetOrder). Both in the order the pairs are met, face by face. A pair counts only when at
 * least MIN_AREA of its overlap shows: at every point that a face painted after both covers, the picture shows
 * that face, so the order of the two changes nothing there.
 * What shows is judged by width as well as area, in pixels of the bench's 720 px pictures: only the part of it half
 * a pixel wide or more counts, and that part must have MIN_AREA. A strip under half a pixel wide goes, however long,
 * whether paper painted after both lies along both its sides, one, or none. Such a strip covers less than half of
 * each pixel it crosses when it runs along a row or column of pixels, and less than 0.6 of one at any slant. A strip
 * half a pixel wide or more keeps its area, but for a little at its corners, so it meets the same bar as before.
 * The part half a pixel wide or more is the points a quarter pixel or more inside what shows, grown back by a
 * quarter pixel. With convex polygons both steps are cheap. The points a quarter pixel or more inside what shows
 * are those a quarter pixel or more inside the overlap (one convex polygon, shrunk) and a quarter pixel or more
 * from every cover (each one convex polygon, grown), so they are cut out as what shows is (see uncovered).
 * Shrinking the pieces of what shows one by one would not do: they are cut along every cover's sides, and a wide
 * part cut into thin pieces would vanish. The pieces left are grown back each on its own, and the area they cover
 * between them is the area of the part that counts. A grown polygon is exact along its sides and cut straight
 * across at its corners (see grow). So a strip between straight edges of paper is judged by its width exactly, and
 * one beside the corner of a cover counts from somewhere between 0.35 and 0.5 pixel wide.
 */
export function misdrawn(m: Folded, k: number, lay: Layout, D = defaultCamera.distance): { back: (Misdrawn & { gap: number })[]; inside: Misdrawn[] } {
  const { W, pts, scr, panels, order } = lay;
  const panelOf = new Int32Array(m.faces.length);
  panels.forEach((p, i) => p.faces.forEach((f) => (panelOf[f] = i)));
  const rank = new Int32Array(panels.length);
  order.forEach((p, i) => (rank[p] = i));
  const polys = scr.map((s) => ccw(s.slice()));
  const boxes = polys.map(boxOf);
  const normals: Vec3[] = W.map((w) => [w[2], w[6], w[10]]);
  // Each face grown by TRIM, worked out the first time it covers an overlap.
  const grown: P2[][] = [];
  // How much shows of the overlap of f and g: what no face painted after both covers. -1 when the part of that half a
  // pixel wide or more has less than MIN_AREA: the pair does not count.
  const showing = (f: number, g: number, inter: P2[]) => {
    const top = Math.max(rank[panelOf[f]], rank[panelOf[g]]), [x0, y0, x1, y1] = boxOf(inter), r = TRIM;
    const near: Box = [x0 - r, y0 - r, x1 + r, y1 + r];
    const over: number[] = [];
    for (let c = 0; c < polys.length; c++) if (rank[panelOf[c]] > top && !apart(boxes[c], near)) over.push(c);
    const poly = ccw(inter);
    const shown = uncovered(poly, over.map((c) => polys[c]), MIN_AREA).left;
    if (shown < MIN_AREA) return -1;
    // The points of what shows that lie TRIM or more inside it, then those grown back by TRIM.
    const inner = uncovered(shrink(poly, r), over.map((c) => (grown[c] ??= grow(polys[c], r))).filter((c) => c.length >= 3), 0).pieces;
    return unionArea(inner.map((q) => grow(q, r)), MIN_AREA) < MIN_AREA ? -1 : shown;
  };
  const back: (Misdrawn & { gap: number })[] = [];
  const inside: Misdrawn[] = [];
  for (let f = 0; f < polys.length; f++) {
    for (let g = f + 1; g < polys.length; g++) {
      if (panelOf[f] === panelOf[g]) continue;
      if (apart(boxes[f], boxes[g])) continue;
      const inter = clipConvex(polys[f], polys[g]);
      const area = inter.length < 3 ? 0 : Math.abs(signedArea(inter));
      if (area < MIN_AREA) continue;
      // Worked out once, and only for a pair painted the wrong way round; undefined until then.
      let shown: number | undefined;
      const packed = packetOrder(m, f, g, k, pts, normals, D);
      if (packed && rank[panelOf[packed.near]] < rank[panelOf[packed.far]]) {
        shown = showing(f, g, inter);
        if (shown >= MIN_AREA) inside.push({ ...packed, area, shown });
      }
      const [sx, sy] = centroid(inter);
      const df = depthAt(pts[f][0], normals[f], sx, sy, D);
      const dg = depthAt(pts[g][0], normals[g], sx, sy, D);
      if (!isFinite(df) || !isFinite(dg) || Math.abs(df - dg) < MIN_DEPTH * Math.max(1, Math.abs(df))) continue;
      const near = df < dg ? f : g, far = near === f ? g : f;
      if (rank[panelOf[near]] > rank[panelOf[far]]) continue;
      const tuck = m.tracks[near][k].tuck;
      if (tuck !== undefined && m.tracks[far][k].under?.includes(tuck)) continue;
      shown ??= showing(f, g, inter);
      if (shown < MIN_AREA) continue;
      back.push({ near, far, area, shown, gap: Math.abs(df - dg) });
    }
  }
  return { back, inside };
}

/**
 * The moments of a step looked at for tearing and paper through paper: TEAR_MOMENTS, and more inside the window of
 * any joint that moves over a short part of the step. A window that holds fewer than MIN_INSIDE of TEAR_MOMENTS gets
 * MIN_INSIDE more, evenly spaced inside it, so that a flap folded over a fiftieth of a step is not passed over between
 * two of them. In a solved step every joint moves over the whole step.
 */
function momentsOf(step: Step): readonly number[] {
  if (step.table.length) return TEAR_MOMENTS;
  const extra: number[] = [];
  for (const { at } of step.joints) {
    const a = Math.max(0, at[0]), b = Math.min(TEAR_MOMENTS[TEAR_MOMENTS.length - 1], at[1]);
    if (b <= a || TEAR_MOMENTS.filter((u) => u > a && u < b).length >= MIN_INSIDE) continue;
    for (let i = 1; i <= MIN_INSIDE; i++) extra.push(a + ((b - a) * i) / (MIN_INSIDE + 1));
  }
  return extra.length ? [...new Set([...TEAR_MOMENTS, ...extra])].sort((x, y) => x - y) : TEAR_MOMENTS;
}

/** Two faces joined along an edge: the edge, the faces, and the edge's direction on the sheet, a unit vector. */
interface Crease { edge: number; f: number; g: number; ux: number; uy: number }

/**
 * How far face f is folded from face g about their crease, in degrees from -180 to 180: 0 where the two lie open in
 * one plane, 180 or -180 where f lies flat on g. It is the turn that takes g's frame to f's, read off a sheet
 * direction square to the crease, which that turn carries round the crease's line.
 */
function foldAngle(T: Mat[], c: Crease): number {
  const A = T[c.f], B = T[c.g], wx = -c.uy, wy = c.ux;
  const px = A[0] * wx + A[1] * wy, py = A[4] * wx + A[5] * wy, pz = A[8] * wx + A[9] * wy;
  const x = B[0] * px + B[4] * py + B[8] * pz, y = B[1] * px + B[5] * py + B[9] * pz, z = B[2] * px + B[6] * py + B[10] * pz;
  return Math.atan2(z, x * wx + y * wy) / DEG;
}

/** How far crease i has come open in the frame T: the most its two faces put one of its ends apart. */
function edgeGap(m: Folded, T: Mat[], i: number): number {
  const e = m.edges[i];
  let gap = 0;
  for (const v of [e.a, e.b]) {
    const [x, y] = m.verts[v];
    const a = apply(T[e.faces[0]], x, y, 0), b = apply(T[e.faces[1]], x, y, 0);
    gap = Math.max(gap, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  return gap;
}

/**
 * A crease folded past flat in one step: when it first went more than PAST_FLAT further than the step allows, how far
 * past flat then, the most in the step, and how far past flat it was when the step began (below 0 if short of flat).
 */
interface CreaseFault { at: number; crease: Crease; past: number; most: number; began: number }

/** creaseFaults, worked out once for each model: it reads every step, whichever steps the check is asked about. */
const creaseFaultsOf = new WeakMap<Folded, (CreaseFault | undefined)[]>();

/**
 * For each step, the first crease that folds past flat in it, if one does. Every crease's fold angle is followed
 * without jumps from the flat sheet, where it is 0, through every moment of every step looked at (momentsOf), each
 * step's start included: at each moment it moves to the value nearest the last one. Where some crease turns more than
 * MAX_TURN between two moments, the check looks halfway between them as well, up to MAX_HALVINGS times. So a crease
 * folded flat one way is told from one folded flat the other way, and a turn on past flat is seen as one.
 * In each step a crease may fold as far as 180° either way, or as far as it was folded when the step began if that is
 * further: a fault in an earlier step is that step's, not this one's. It counts once it goes more than PAST_FLAT
 * further, at a moment when the crease is shut (as tearing has it). The crease named is the one that does so first,
 * and of two at once the one gone further.
 */
function creaseFaults(m: Folded, player: Player): (CreaseFault | undefined)[] {
  const known = creaseFaultsOf.get(m);
  if (known) return known;
  const creases: Crease[] = [];
  m.edges.forEach((e, edge) => {
    if (e.faces.length !== 2) return;
    const [ax, ay] = m.verts[e.a], [bx, by] = m.verts[e.b], len = Math.hypot(bx - ax, by - ay);
    creases.push({ edge, f: e.faces[0], g: e.faces[1], ux: (bx - ax) / len, uy: (by - ay) / len });
  });
  const n = creases.length;
  const angles = (T: Mat[]) => Float64Array.from(creases, (c) => foldAngle(T, c));
  const wrap = (d: number) => d - 360 * Math.round(d / 360);
  const frameAt = (k: number, u: number) => player.evaluate(m.starts[k] + m.steps[k].duration * u).T;
  // Each crease's angle followed, its angle at the last moment reached (-180 to 180), how far it may fold in the step
  // either way, and the most it has gone past flat in the step.
  const fold = angles(m.tracks.map((t) => t[0].T)), raw = fold.slice();
  const lo = new Float64Array(n), hi = new Float64Array(n), most = new Float64Array(n);
  let first: { at: number; c: number; past: number } | undefined;
  // Every crease moved on to its angle `a` in the frame T, at moment u of the step. A crease that has come open there
  // is tearing's fault, not this one's: its two faces are not joined.
  const reach = (a: Float64Array, T: Mat[], u: number) => {
    for (let c = 0; c < n; c++) {
      fold[c] += wrap(a[c] - raw[c]);
      raw[c] = a[c];
      const past = Math.abs(fold[c]) - 180;
      if (past > most[c]) most[c] = past;
      if (Math.max(fold[c] - hi[c], lo[c] - fold[c]) > PAST_FLAT && (!first || (first.at === u && past > first.past)) && edgeGap(m, T, creases[c].edge) <= MAX_GAP) first = { at: u, c, past };
    }
  };
  // From the last moment reached, u0, on to the frame T at moment u of step k, looking halfway between first where a
  // crease turns too far to follow.
  const go = (k: number, u0: number, u: number, T: Mat[], halvings: number) => {
    const a = angles(T);
    if (halvings < MAX_HALVINGS && a.some((x, c) => Math.abs(wrap(x - raw[c])) > MAX_TURN)) {
      const mid = (u0 + u) / 2;
      go(k, u0, mid, frameAt(k, mid), halvings + 1);
      go(k, mid, u, T, halvings + 1);
      return;
    }
    reach(a, T, u);
  };
  const found = m.steps.map((step, k) => {
    // The step's start, where the step before ended.
    const start = frameAt(k, 0);
    reach(angles(start), start, 0);
    for (let c = 0; c < n; c++) { lo[c] = Math.min(-180, fold[c]); hi[c] = Math.max(180, fold[c]); most[c] = -Infinity; }
    const began = Float64Array.from(fold, (x) => Math.abs(x) - 180);
    first = undefined;
    let u0 = 0;
    for (const u of momentsOf(step)) { go(k, u0, u, frameAt(k, u), 0); u0 = u; }
    const f = first as { at: number; c: number; past: number } | undefined;
    return f && { at: f.at, crease: creases[f.c], past: f.past, most: most[f.c], began: began[f.c] };
  });
  creaseFaultsOf.set(m, found);
  return found;
}

/** A crease fault, as the issue that names it. The face named first moves in the step. */
function creaseIssue(m: Folded, k: number, c: CreaseFault): Issue {
  const moves = (f: number) => m.tracks[f][k].chain.length > 0;
  const [a, b] = moves(c.crease.f) || !moves(c.crease.g) ? [c.crease.f, c.crease.g] : [c.crease.g, c.crease.f];
  const deg = (x: number) => (x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toPrecision(2));
  const how = !moves(b) ? `Face ${b} stays still` : `Both move, on different joints`;
  // A crease an earlier step left past flat: say so, as `past` and `most` count from flat, not from there.
  const began = c.began > PAST_FLAT ? ` It began the step ${deg(c.began)}° past flat.` : '';
  return {
    kind: 'through', step: k, label: m.steps[k].label, at: c.at,
    detail: `face ${a} turns past flat into face ${b}, about crease ${c.crease.edge}, which the two share: ${deg(c.past)}° past flat here, and ${deg(c.most)}° at most in this step.${began} ${how}. Two faces joined along a crease fold until they lie flat on each other, and no further`,
  };
}

/**
 * The faults in a model, step by step. `moments` are the fractions of each step where paint order is
 * looked at. `o.steps` limits the check to those steps, by index, so one step can be looked at again
 * more closely; every step when it is left out.
 */
export function inspect(m: Folded, moments = MOMENTS, o: { steps?: readonly number[] } = {}): Issue[] {
  const player = new Player(m);
  const issues: Issue[] = [];
  const D = defaultCamera.distance;
  // Each face on its own sheet, where its transform puts it at z = 0.
  const sheets = m.faces.map((F) => ccw(F.map((v) => m.verts[v])));
  // For the crossing test: each face's middle on the sheet, how far its corners lie from it, and the faces it
  // shares an edge with. Kept in flat arrays: the test looks at every pair at every moment.
  const nf = m.faces.length;
  const mids = sheets.map((s) => centroid(s));
  const radius = Float64Array.from(sheets, (s, f) => Math.max(...s.map((p) => Math.hypot(p[0] - mids[f][0], p[1] - mids[f][1]))));
  const joined = new Uint8Array(nf * nf);   // 1 at f * nf + g when faces f and g share an edge
  for (const e of m.edges) for (const f of e.faces) for (const g of e.faces) if (f !== g) joined[f * nf + g] = 1;
  // Where each face's corners start in `corner` below, three numbers a corner.
  const first = new Int32Array(nf + 1);
  m.faces.forEach((F, f) => (first[f + 1] = first[f] + 3 * F.length));

  m.steps.forEach((step, k) => {
    if (o.steps && !o.steps.includes(k)) return;
    // Joints that cancel: a face moves during the step but ends exactly where it began,
    // without any out-and-back easing to explain it.
    const outAndBack = step.joints.some((j) => j.ease === 'breathe' || j.ease === 'flap');
    if (!outAndBack && step.table.length === 0) {
      m.tracks.forEach((tr, f) => {
        const { chain, T } = tr[k];
        if (chain.length < 2) return;
        let M: Mat = T;
        for (const j of chain) M = mul(jointMatrix(step.joints[j], 1, 0), M);
        if (sameMat(M, T)) issues.push({ kind: 'cancel', step: k, label: step.label, at: 1, detail: `face ${f} rides joints ${chain.join(', ')} that undo each other` });
      });
    }

    for (const u of moments) {
      // Overlaps painted in the wrong order, where they show.
      const { back, inside } = misdrawn(m, k, layoutFrame(m, player.evaluate(m.starts[k] + step.duration * u)), D);
      if (back.length) {
        const worst = back.reduce((w, p) => (p.gap > w.gap ? p : w));
        issues.push({ kind: 'order', step: k, label: step.label, at: u, detail: `${back.length} overlap(s) painted back to front, e.g. face ${worst.far} drawn over nearer face ${worst.near}` });
      }
      if (inside.length) {
        issues.push({ kind: 'order', step: k, label: step.label, at: u, detail: `a packet's layers are painted inside out: ${inside.length} overlap(s) in a packet turning as one, e.g. face ${inside[0].far} drawn over face ${inside[0].near}, which lies nearer the eye in the packet` });
      }
    }

    // Tearing: no crease may open at any moment the step is looked at (momentsOf). The frames are kept for paper
    // through paper, below.
    const us = momentsOf(step);
    const frames: Frame[] = [];
    for (const u of us) {
      const frame = player.evaluate(m.starts[k] + step.duration * u);
      frames.push(frame);
      let gap = 0, at = -1;
      m.edges.forEach((e, i) => {
        if (e.faces.length < 2) return;
        const g = edgeGap(m, frame.T, i);
        if (g > gap) { gap = g; at = i; }
      });
      if (gap > MAX_GAP) { issues.push({ kind: 'tear', step: k, label: step.label, at: u, detail: `crease ${at} opens by ${gap.toFixed(4)}` }); break; }
    }

    // Paper through paper, by two tests, and a third for faces joined along a crease (creaseFaults). Paint heights
    // play no part in any: faces are placed by `frame.T`, where stacked layers lie in one plane and only their layer
    // order tells them apart.
    // The side test. Take every moving face that began the step flat, and every flat face on other joints that it
    // lay on or under then, whether that face stays still or moves too. Its layer says which side of that face it
    // is on, and it has to stay there. Each pair is looked at in the frame of the face lain on, which is then the
    // plane z = 0 of its own sheet however it moves; two faces that both move are looked at both ways, each in the
    // other's frame.
    const tr = m.tracks.map((t) => t[k]);
    const joints = tr.map((t) => t.chain.join());
    const lying = (f: number) => ccw(m.faces[f].map((v) => { const p = apply(tr[f].T, m.verts[v][0], m.verts[v][1], 0); return [p[0], p[1]] as P2; }));
    const flat = tr.map((t, f) => (isFlat(t.T) ? lying(f) : undefined));
    // `came`: for a pair that came to lie together during the step (below), when.
    const pairs: { f: number; g: number; side: number; on: boolean; came?: number }[] = [];
    tr.forEach((a, f) => {
      if (!a.chain.length || !flat[f]) return;
      tr.forEach((b, g) => {
        if (!flat[g] || joints[g] === joints[f] || a.z0 === b.z0) return;
        const where = clipConvex(flat[f]!, flat[g]!);
        if (where.length < 3 || Math.abs(signedArea(where)) <= THROUGH_AREA) return;
        // The side of g's own sheet that f lies on: that sheet's +z is the model's -z when g lies face down.
        pairs.push({ f, g, side: Math.sign(a.z0 - b.z0) * Math.sign(b.T[10]), on: a.z0 > b.z0 });
      });
    });
    // Every other pair of faces on different joints that do not share an edge, one of them moving at least, gets
    // two more tests. The crossing test: the two must not cross. They cross when each reaches through the other's
    // plane inside the other's outline, on both sides of it, by more than CROSS_DEPTH. This sees two flaps that
    // meet during the step and pass through each other. And two that come to lie on each other during the step,
    // as a flap does when it lands on paper beside it, join the side test's list then: each moving one has to
    // stay on the side it came from, where it lay over the other at the moment before. This sees a later fold in
    // the step lift that paper up through the flap, which the crossing test cannot: the paper turns about a line
    // under the flap, so it never reaches both sides of the flap's plane. A pair on the side test's list is left
    // to that test while it knows their side, and gets the crossing test while the two are apart.
    const onList = new Map<number, number[]>();
    pairs.forEach((p, i) => {
      const key = Math.min(p.f, p.g) * nf + Math.max(p.f, p.g);
      onList.set(key, [...(onList.get(key) ?? []), i]);
    });
    // Each face's joints as a number: faces on the same joints move together.
    const chainId = new Map<string, number>();
    const rides = Int32Array.from(joints, (j) => { if (!chainId.has(j)) chainId.set(j, chainId.size); return chainId.get(j)!; });
    const list: number[] = [];
    for (let f = 0; f < nf; f++) {
      const still = !tr[f].chain.length;
      for (let g = f + 1; g < nf; g++) {
        if (rides[f] !== rides[g] && !(still && !tr[g].chain.length) && !joined[f * nf + g]) list.push(f, g);
      }
    }
    const cross = Int32Array.from(list);   // the pairs, as f, g, f, g ...
    // A pair's entries in the side test's list, or undefined.
    const listed = (p: number) => onList.get(cross[p] * nf + cross[p + 1]);
    // The first crease in the step that folds past flat, if one does (creaseFaults). It is named at its moment,
    // unless one of the two tests above finds paper through paper before then.
    const bent = creaseFaults(m, player)[k];
    if (pairs.length || cross.length || bent) {
      // A pair whose faces no longer overlap has side 0. Apart, two faces can pass each other's edges and meet
      // again the other way round, as the two layers of a point do when a reverse fold opens it out flat and
      // turns it inside out. So the side is learnt again when they next overlap, once f is clearly on one side.
      const sides = pairs.map((p) => p.side);
      const met = pairs.map(() => -1);   // when the side was learnt again; -1 while it is the one from the start
      const pc = (u: number) => `${Math.round(u * 100)}%`;
      // Every face as it lies at the moment looked at, for the two tests that look at every pair.
      const at: Placed = { mid: new Float64Array(3 * nf), normal: new Float64Array(3 * nf), corner: new Float64Array(first[nf]), first };
      const place = (T: Mat[]) => {
        const { mid, normal, corner } = at;
        for (let f = 0; f < nf; f++) {
          const A = T[f], [x, y] = mids[f], F = 3 * f;
          mid[F] = A[0] * x + A[1] * y + A[3]; mid[F + 1] = A[4] * x + A[5] * y + A[7]; mid[F + 2] = A[8] * x + A[9] * y + A[11];
          normal[F] = A[2]; normal[F + 1] = A[6]; normal[F + 2] = A[10];
          let i = first[f];
          for (const v of m.faces[f]) {
            const [vx, vy] = m.verts[v];
            corner[i++] = A[0] * vx + A[1] * vy + A[3]; corner[i++] = A[4] * vx + A[5] * vy + A[7]; corner[i++] = A[8] * vx + A[9] * vy + A[11];
          }
        }
      };
      // Face f's corners in face g's own frame, where g is the plane z = 0 of its sheet.
      const inFrame = (T: Mat[], f: number, g: number) => {
        const M = mul(invRigid(T[g]), T[f]);
        return m.faces[f].map((v) => apply(M, m.verts[v][0], m.verts[v][1], 0));
      };
      // Which pairs lie in one plane, as the step begins and then at the moment before.
      const together = new Uint8Array(cross.length / 2);
      // Every face's placement at the moment looked at last: the step's start, then each moment in turn.
      let last = tr.map((t) => t.T);
      if (cross.length) { place(last); scan(cross, radius, at, together); }
      through: for (let n = 0; n < us.length; n++) {
        const u = us[n];
        if (bent && bent.at <= u) { issues.push(creaseIssue(m, k, bent)); break; }
        const frame = frames[n] ?? player.evaluate(m.starts[k] + step.duration * u);
        const prev = last;   // the moment before this one
        last = frame.T;
        for (let i = 0; i < pairs.length; i++) {
          const { f, g, on, came } = pairs[i];
          const M = mul(invRigid(frame.T[g]), frame.T[f]);
          const P = m.faces[f].map((v) => apply(M, m.verts[v][0], m.verts[v][1], 0));
          // Only paper over g counts: a flap folded right over lands past g's edge, and that is not through g.
          const over = (poly: P2[]) => {
            if (poly.length < 3) return 0;
            const inter = clipConvex(ccw(poly), sheets[g]);
            return inter.length < 3 ? 0 : Math.abs(signedArea(inter));
          };
          if (over(P.map((p) => [p[0], p[1]] as P2)) < THROUGH_AREA) { sides[i] = 0; continue; }
          if (sides[i] === 0) {
            const above = over(beyond(P, -1, THROUGH_DEPTH)), below = over(beyond(P, 1, THROUGH_DEPTH));
            sides[i] = above > THROUGH_AREA && below < THROUGH_AREA ? 1 : below > THROUGH_AREA && above < THROUGH_AREA ? -1 : 0;
            if (sides[i]) met[i] = u;
            continue;
          }
          if (over(beyond(P, sides[i], THROUGH_DEPTH)) < THROUGH_AREA) continue;
          // All of f that lies over g is on the other side now, and of that paper less than THROUGH_AREA lay over
          // g at the moment before: f has gone round g's edge, not through g. Paper lying across a crease does this
          // when the paper past the crease folds away under it. The two parted in between, so this is their side now.
          if (over(beyond(P, -sides[i], CROSS_DEPTH)) < THROUGH_AREA) {
            const was = overPart(mul(invRigid(prev[g]), prev[f]), sheets[f], sheets[g]);
            const lap = was.length < 3 ? [] : clipConvex(overPart(M, sheets[f], sheets[g]), was);
            if (lap.length < 3 || Math.abs(signedArea(lap)) < THROUGH_AREA) { sides[i] = -sides[i]; met[i] = u; continue; }
          }
          const fresh = met[i] < 0 || met[i] === came;
          const how = met[i] < 0 ? `which it lay ${on ? 'on' : 'under'} when the step began`
            : met[i] === came ? `which it came to lie ${on ? 'on' : 'under'} at ${pc(met[i])} of the step`
            : `which it met again at ${pc(met[i])} of the step, after the two had moved apart`;
          const also = tr[g].chain.length ? `${fresh ? '' : ','} and which also moves, on different joints` : '';
          issues.push({ kind: 'through', step: k, label: step.label, at: u, detail: `face ${f} passes through face ${g}, ${how}${also}` });
          break through;
        }
        if (!cross.length) continue;
        place(frame.T);
        const near = scan(cross, radius, at, together);
        for (const p of near.cross) {
          const f = cross[p], g = cross[p + 1];
          const ids = listed(p);
          if (ids && ids.some((i) => sides[i] !== 0)) continue;
          if (reach(inFrame(frame.T, f, g), sheets[g]) <= CROSS_DEPTH || reach(inFrame(frame.T, g, f), sheets[f]) <= CROSS_DEPTH) continue;
          // Named moving face first.
          const [a, b] = tr[f].chain.length ? [f, g] : [g, f];
          const came = ids && pairs[ids[0]].came;
          const meet = !ids ? 'They did not lie on each other when the step began: they meet during it'
            : came === undefined ? 'They lay one on the other when the step began, moved apart, and meet again here'
            : `They came to lie one on the other at ${pc(came)} of the step, moved apart, and meet again here`;
          const how = tr[b].chain.length ? 'Both move, on different joints' : `Face ${a} moves; face ${b} stays still`;
          issues.push({ kind: 'through', step: k, label: step.label, at: u, detail: `face ${a} and face ${b} pass through each other, each crossing the other inside its outline. ${meet}. ${how}` });
          break through;
        }
        // Pairs that have come to lie in one plane, where they overlap, lie on each other there. At the last moment
        // there is no later one to look at them in.
        if (n === us.length - 1) continue;
        for (const p of near.landed) {
          const f = cross[p], g = cross[p + 1];
          const lap = clipConvex(ccw(inFrame(frame.T, f, g).map((q) => [q[0], q[1]] as P2)), sheets[g]);
          if (lap.length < 3 || Math.abs(signedArea(lap)) <= THROUGH_AREA) continue;
          const ids = listed(p);
          if (ids) {
            // On the list already: a pair that is apart learns its side again here.
            for (const i of ids) {
              const s = sides[i] ? 0 : sideOver(inFrame(prev, pairs[i].f, pairs[i].g), sheets[pairs[i].g]);
              if (s) { sides[i] = s; met[i] = u; }
            }
            continue;
          }
          const added: number[] = [];
          for (const [a, b] of [[f, g], [g, f]]) {
            const s = tr[a].chain.length ? sideOver(inFrame(prev, a, b), sheets[b]) : 0;
            if (!s) continue;
            pairs.push({ f: a, g: b, side: s, on: s * frame.T[b][10] > 0, came: u });
            sides.push(s);
            met.push(u);
            added.push(pairs.length - 1);
          }
          if (added.length) onList.set(f * nf + g, added);
        }
      }
    }
  });
  return issues;
}

export const describeIssues = (name: string, issues: Issue[]) =>
  issues.map((i) => `${name} · step ${i.step} "${i.label}" @${i.at}: ${i.kind}: ${i.detail}`).join('\n');
