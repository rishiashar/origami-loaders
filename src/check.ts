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
 *   their side is learnt again when they next overlap.
 */
import { apply, mul, type Mat, type Vec3 } from './math';
import { ccw, centroid, clipConvex, signedArea, type P2 } from './geom';
import { invRigid, jointMatrix, type Folded } from './fold';
import { Player } from './player';
import { defaultCamera, layoutFrame } from './scene';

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
/** Smallest on-screen overlap worth checking, in sheet units². */
const MIN_AREA = 2e-4;
/** Depth difference below which two faces count as touching, not stacked. */
const MIN_DEPTH = 2e-5;

/** Moments sampled in every step for tearing alone, which is cheap to check. */
const TEAR_MOMENTS = Array.from({ length: 40 }, (_, i) => ((i + 1) / 40) * 0.999);
/** Largest gap between two faces along a shared crease that still counts as joined. */
const MAX_GAP = 2e-3;
/** How far past a still layer's plane paper must go, in sheet units, before it counts as through it. */
const THROUGH_DEPTH = 0.02;
/** Smallest patch of a still layer that paper must cross to count, in sheet units². */
const THROUGH_AREA = 1e-3;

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
 * The faults in a model, step by step. `moments` are the fractions of each step where paint order is
 * looked at. `o.steps` limits the check to those steps, by index, so one step can be looked at again
 * more closely; every step when it is left out.
 */
export function inspect(m: Folded, moments = MOMENTS, o: { steps?: readonly number[] } = {}): Issue[] {
  const player = new Player(m);
  const issues: Issue[] = [];
  const D = defaultCamera.distance;
  const edgeGap = (T: Mat[], i: number) => {
    const e = m.edges[i];
    let gap = 0;
    for (const v of [e.a, e.b]) {
      const [x, y] = m.verts[v];
      const a = apply(T[e.faces[0]], x, y, 0), b = apply(T[e.faces[1]], x, y, 0);
      gap = Math.max(gap, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
    return gap;
  };
  /**
   * A packet of layers that turns together is rigid: its layers keep the order they had along its
   * own normal when the step began, whatever heights the player gives them. For two faces that lay
   * flat at the start and ride the same joints, which one the eye should see in front, worked out
   * from that order and the side of the packet now facing the eye. Undefined for any other pair.
   */
  const packetOrder = (f: number, g: number, k: number, pts: Vec3[][], normals: Vec3[], D: number) => {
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
  };

  // Each face on its own sheet, where its transform puts it at z = 0.
  const sheets = m.faces.map((F) => ccw(F.map((v) => m.verts[v])));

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
      const t = m.starts[k] + step.duration * u;
      const frame = player.evaluate(t);
      const { W, pts, scr, panels, order } = layoutFrame(m, frame);
      const panelOf = new Int32Array(m.faces.length);
      panels.forEach((p, i) => p.faces.forEach((f) => (panelOf[f] = i)));
      const rank = new Int32Array(panels.length);
      order.forEach((p, i) => (rank[p] = i));

      // Overlaps painted in the wrong order.
      const polys = scr.map((s) => ccw(s.slice()));
      const boxes = polys.map((poly) => {
        const b = [Infinity, Infinity, -Infinity, -Infinity];
        for (const [x, y] of poly) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
        return b;
      });
      const normals: Vec3[] = W.map((w) => [w[2], w[6], w[10]]);
      let worst: { f: number; g: number; gap: number } | undefined;
      let count = 0;
      let inside: { f: number; g: number } | undefined;
      let insideCount = 0;
      for (let f = 0; f < polys.length; f++) {
        for (let g = f + 1; g < polys.length; g++) {
          if (panelOf[f] === panelOf[g]) continue;
          const A = boxes[f], B = boxes[g];
          if (A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1]) continue;
          const inter = clipConvex(polys[f], polys[g]);
          if (inter.length < 3 || Math.abs(signedArea(inter)) < MIN_AREA) continue;
          const packed = packetOrder(f, g, k, pts, normals, D);
          if (packed && rank[panelOf[packed.near]] < rank[panelOf[packed.far]]) {
            insideCount++;
            inside ??= { f: packed.near, g: packed.far };
          }
          const [sx, sy] = centroid(inter);
          const df = depthAt(pts[f][0], normals[f], sx, sy, D);
          const dg = depthAt(pts[g][0], normals[g], sx, sy, D);
          if (!isFinite(df) || !isFinite(dg) || Math.abs(df - dg) < MIN_DEPTH * Math.max(1, Math.abs(df))) continue;
          const near = df < dg ? f : g, far = near === f ? g : f;
          if (rank[panelOf[near]] > rank[panelOf[far]]) continue;
          const tuck = m.tracks[near][k].tuck;
          if (tuck !== undefined && m.tracks[far][k].under?.includes(tuck)) continue;
          count++;
          const gap = Math.abs(df - dg);
          if (!worst || gap > worst.gap) worst = { f: near, g: far, gap };
        }
      }
      if (worst) {
        issues.push({ kind: 'order', step: k, label: step.label, at: u, detail: `${count} overlap(s) painted back to front, e.g. face ${worst.g} drawn over nearer face ${worst.f}` });
      }
      if (inside) {
        issues.push({ kind: 'order', step: k, label: step.label, at: u, detail: `a packet's layers are painted inside out: ${insideCount} overlap(s) in a packet turning as one, e.g. face ${inside.g} drawn over face ${inside.f}, which lies nearer the eye in the packet` });
      }

    }

    // Tearing: no crease may open at any moment.
    for (const u of TEAR_MOMENTS) {
      const frame = player.evaluate(m.starts[k] + step.duration * u);
      let gap = 0, at = -1;
      m.edges.forEach((e, i) => {
        if (e.faces.length < 2) return;
        const g = edgeGap(frame.T, i);
        if (g > gap) { gap = g; at = i; }
      });
      if (gap > MAX_GAP) { issues.push({ kind: 'tear', step: k, label: step.label, at: u, detail: `crease ${at} opens by ${gap.toFixed(4)}` }); break; }
    }

    // Paper through paper. Take every moving face that began the step flat, and every flat face on other
    // joints that it lay on or under then, whether that face stays still or moves too. Its layer says which
    // side of that face it is on, and it has to stay there. Each pair is looked at in the frame of the face
    // lain on, which is then the plane z = 0 of its own sheet however it moves; two faces that both move are
    // looked at both ways, each in the other's frame. Paint heights play no part: faces are placed by
    // `frame.T`, where stacked layers lie in one plane and only their layer order tells them apart.
    const tr = m.tracks.map((t) => t[k]);
    const joints = tr.map((t) => t.chain.join());
    const lying = (f: number) => ccw(m.faces[f].map((v) => { const p = apply(tr[f].T, m.verts[v][0], m.verts[v][1], 0); return [p[0], p[1]] as P2; }));
    const flat = tr.map((t, f) => (isFlat(t.T) ? lying(f) : undefined));
    const pairs: { f: number; g: number; side: number; on: boolean }[] = [];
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
    if (pairs.length) {
      // A pair whose faces no longer overlap has side 0. Apart, two faces can pass each other's edges and meet
      // again the other way round, as the two layers of a point do when a reverse fold opens it out flat and
      // turns it inside out. So the side is learnt again when they next overlap, once f is clearly on one side.
      const sides = pairs.map((p) => p.side);
      const met = pairs.map(() => -1);   // when the side was learnt again; -1 while it is the one from the start
      through: for (const u of TEAR_MOMENTS) {
        const frame = player.evaluate(m.starts[k] + step.duration * u);
        for (let i = 0; i < pairs.length; i++) {
          const { f, g, on } = pairs[i];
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
          const how = met[i] < 0 ? `which it lay ${on ? 'on' : 'under'} when the step began` : `which it met again at ${Math.round(met[i] * 100)}% of the step, after the two had moved apart`;
          const also = tr[g].chain.length ? `${met[i] < 0 ? '' : ','} and which also moves, on different joints` : '';
          issues.push({ kind: 'through', step: k, label: step.label, at: u, detail: `face ${f} passes through face ${g}, ${how}${also}` });
          break through;
        }
      }
    }
  });
  return issues;
}

export const describeIssues = (name: string, issues: Issue[]) =>
  issues.map((i) => `${name} · step ${i.step} "${i.label}" @${i.at}: ${i.kind}: ${i.detail}`).join('\n');
