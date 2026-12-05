import { apply, rotation, type Vec3 } from '../math';
import type { P2 } from '../geom';

/**
 * Small 3D helpers for compound folds worked out exactly (waterbomb base,
 * rabbit ear, squash): where a point goes when the paper turns about a crease,
 * and how far to turn so it lands somewhere.
 */

export const v3 = (p: P2 | Vec3): Vec3 => [p[0], p[1], p[2] ?? 0];
export const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
export const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const cross = (p: Vec3, q: Vec3): Vec3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
export const unit = (p: Vec3): Vec3 => { const n = Math.hypot(p[0], p[1], p[2]); return [p[0] / n, p[1] / n, p[2] / n]; };

/** Where p goes when the paper turns `deg` (right-handed) about the crease from → to. */
export function turn(from: P2 | Vec3, to: P2 | Vec3, deg: number, p: Vec3): Vec3 {
  const R = rotation(v3(from), unit(sub(v3(to), v3(from))), (deg * Math.PI) / 180);
  return apply(R, p[0], p[1], p[2]);
}

/** Degrees to turn `from` about the crease o → e (right-handed) so it lands on `to`. */
export function angleAbout(o: P2 | Vec3, e: P2 | Vec3, from: Vec3, to: Vec3): number {
  const u = unit(sub(v3(e), v3(o)));
  const flat = (p: Vec3) => { const r = sub(p, v3(o)); const k = dot(r, u); return sub(r, [u[0] * k, u[1] * k, u[2] * k]); };
  const r0 = flat(from), t = flat(to);
  return (Math.atan2(dot(u, cross(r0, t)), dot(r0, t)) * 180) / Math.PI;
}

/**
 * Follow a root of f(x) = 0 as a parameter runs from 0 to 1, starting at x0:
 * a table of x at evenly spaced parameter values, each found near the last
 * (scan a window for a sign change, then bisect). For one-degree-of-freedom
 * folds where the angle of one crease decides another's.
 */
export function track(f: (t: number, x: number) => number, x0: number, o: { samples?: number; window?: number; step?: number; ok?: (t: number, x: number) => boolean } = {}): (t: number) => number {
  const n = o.samples ?? 181, win = o.window ?? 30, step = o.step ?? 0.25;
  const xs = new Float64Array(n);
  xs[0] = x0;
  for (let i = 1; i < n; i++) {
    const t = i / (n - 1), prev = xs[i - 1];
    let best = prev, bestD = Infinity;
    for (let d = -win; d < win; d += step) {
      const a = prev + d, b = a + step;
      const fa = f(t, a), fb = f(t, b);
      if (fa === 0 || fa * fb < 0) {
        let lo = a, hi = b, flo = fa;
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2, fm = f(t, mid);
          if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
        }
        const x = (lo + hi) / 2;
        if (o.ok && !o.ok(t, x)) continue;
        if (Math.abs(x - prev) < bestD) { bestD = Math.abs(x - prev); best = x; }
      }
    }
    xs[i] = best;
  }
  return read(xs);
}

/** A table of values at evenly spaced moments from 0 to 1, read back with straight lines between them. */
const read = (xs: Float64Array) => (t: number) => {
  const n = xs.length;
  const x = Math.min(1, Math.max(0, t)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  return xs[i] + (xs[i + 1] - xs[i]) * (x - i);
};

/**
 * An angle in degrees worked out moment by moment, made into one smooth turn. `angleAbout` answers
 * between −180° and 180°, so an angle that passes half a turn, or ends on it, jumps by 360°.
 * This samples f at evenly spaced moments from 0 to 1, moves each sample by whole turns until it is
 * within half a turn of the one before, and reads the table back with straight lines between samples.
 * The first sample is f(0) as it comes. Give the result to `s.rot`, with the step's ease applied
 * first: `(d) => g(eases.inOut(d))`.
 */
export function tabulate(f: (u: number) => number, o: { samples?: number } = {}): (u: number) => number {
  const n = o.samples ?? 181;
  const xs = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = f(u);
    if (!Number.isFinite(x)) throw new Error(`tabulate: the angle is not a number at ${u}`);
    xs[i] = i ? x - 360 * Math.round((x - xs[i - 1]) / 360) : x;
  }
  return read(xs);
}

/** How far each of a vertex's four creases has turned, in degrees, in the order the creases were given. */
export type Turns = [number, number, number, number];

export interface Vertex {
  /**
   * The turn at every crease once creases[crease] has turned `deg`.
   * `others` picks between the two ways a vertex folds: the two creases next to the driven one run
   * 'ahead' of it (they turn further at every moment) or stay 'behind' it. Left out, it is 'ahead'
   * where the driven crease can turn that way, and 'behind' where it cannot.
   */
  turns(crease: number, deg: number, others?: 'ahead' | 'behind'): Turns;
  /** The same for a turn that changes through the step: four functions of the step's progress, one for each crease's `s.rot`. */
  drive(crease: number, deg: (d: number) => number, others?: 'ahead' | 'behind'): [(d: number) => number, (d: number) => number, (d: number) => number, (d: number) => number];
}

/**
 * The folds about one point. Four creases meet at V and the four panels between them turn together:
 * a squash, a pocket opened and flattened the other way, any step where one fold drags three more.
 * Give how far one crease has turned and this gives how far each of the others has, exactly.
 *
 * `creases` is a point on each crease, in the model as it lies flat at the start of the step, in the
 * order the paper joins them: from a panel S across creases[0] into panel A, across creases[1] into B,
 * across creases[2] into C, and across creases[3] back into S. Two of them may lie on one line (a flap's
 * crease over the crease beneath it). A panel can be several layers that stay shut.
 *
 * `turns(i, deg)` returns t, where t[k] is the right-handed turn about V → creases[k] of the panel
 * after that crease, seen from the panel before it. With S the paper that stays:
 *
 *   const jA = s.rot(V, creases[0], t[0]);  s.attach(A, jA);         A hangs on S
 *   const jB = s.rot(V, creases[1], t[1]);  s.attach(B, jB, jA);     B rides on A
 *   const jC = s.rot(creases[3], V, t[3]);  s.attach(C, jC);         C hangs on S from the other side:
 *                                                                    the same crease, walked backwards
 *
 * B and C meet on creases[2]; no joint is needed there. `drive(i, deg)` gives the four as functions of
 * the step's progress, for a `deg` that is one: `const t = vertex(V, creases).drive(0, rise)`.
 *
 * From flat a vertex can fold two ways. In both, creases across from each other turn by the same amount,
 * and one pair runs ahead of the other: tan(half the turn) of one pair is a fixed multiple of the other's.
 * `others` says which pair is ahead (see `turns`). Where two creases lie on one line, one of the two ways
 * moves nothing but the paper on that line, the last fold again: this never picks it unless asked.
 * A numerical solver started from flat does pick it, which is why this is worked out in closed form.
 *
 * How it is worked out: open the vertex flat, with corners α₀…α₃ between the creases. It folds flat only if
 * α₀ + α₂ = α₁ + α₃ = 180°. Turn one crease direction end for end and the four directions make a figure
 * on the sphere whose opposite sides are equal. A diagonal cuts it into two triangles with the same three
 * sides, lying on opposite sides of the diagonal or on the same side: the two ways. Napier's analogies for
 * one triangle give, for the pair {p, p + 2} that stays behind:
 *   tan(ρₚ/2) = sin((αₚ − αₚ₊₁)/2) / sin((αₚ + αₚ₊₁)/2) · tan(ρₚ₊₁/2),  ρₚ₊₂ = −ρₚ,  ρₚ₊₃ = ρₚ₊₁.
 * test/vertex.test.ts checks this against the four rotations composed directly.
 *
 * Throws when the four creases cannot fold flat together from where the paper lies.
 */
export function vertex(V: P2, creases: readonly [P2, P2, P2, P2]): Vertex {
  const EPS = 1e-7, TAU = 2 * Math.PI, RAD = Math.PI / 180;
  const where = `(${+V[0].toFixed(4)}, ${+V[1].toFixed(4)})`;
  if (creases.length !== 4) throw new Error(`vertex: give four creases, in order round the vertex (got ${creases.length})`);
  const at = creases.map((c, i) => {
    const x = c[0] - V[0], y = c[1] - V[1];
    if (Math.hypot(x, y) < 1e-9) throw new Error(`vertex: creases[${i}] is the vertex itself. Give another point on that crease.`);
    return Math.atan2(y, x);
  });
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    if (Math.abs(Math.sin(at[j] - at[k])) < EPS) throw new Error(`vertex: creases[${k}] and creases[${j}] lie on one line at ${where}. The panel between two creases has to be a corner narrower than 180°.`);
  }
  // Open the vertex flat: take each crease by the end that lies less than half a turn on from the one
  // before, going round one way. `flip` marks the creases taken by the other end from the one given.
  const open = (way: number) => {
    const flip = [1, 1, 1, 1], α: number[] = [];
    let from = at[0], sum = 0;
    for (let k = 1; k < 4; k++) {
      let gap = (((way * (at[k] - from)) % TAU) + TAU) % TAU;
      if (gap > Math.PI) { gap -= Math.PI; flip[k] = -1; }
      α.push(gap);
      from += way * gap;
      sum += gap;
    }
    α.push(TAU - sum);
    return α[3] > 0 && α[3] < Math.PI ? { flip, α } : undefined;
  };
  const laid = open(1) ?? open(-1);
  if (!laid) throw new Error(`vertex: the four creases at ${where} cannot fold together: opened out, one of the four corners would be wider than 180°.`);
  const { flip, α } = laid;
  if (Math.abs(α[0] + α[2] - Math.PI) > EPS) {
    const corners = α.map((a) => `${+(a / RAD).toFixed(3)}°`).join(', ');
    throw new Error(`vertex: the four creases at ${where} cannot fold flat together. Opened out, the corners between them are ${corners}; corners across from each other must add up to 180°.`);
  }
  /** tan(ρₚ/2) = pace(p) · tan(ρₚ₊₁/2) in the way where creases p and p + 2 stay behind. 0 when they do not turn at all. */
  const pace = (p: number) => {
    const a = α[p % 4], b = α[(p + 1) % 4];
    return Math.abs(a - b) < EPS ? 0 : Math.sin((a - b) / 2) / Math.sin((a + b) / 2);
  };
  /** The angle whose half-tangent is m times that of r, followed smoothly through half a turn. */
  const scaled = (m: number, r: number) => {
    if (m === 0) return 0;
    const c = Math.cos(r / 2), s = m * Math.sin(r / 2);
    return Math.abs(c) < 1e-12 ? Math.sign(s) * Math.PI : 2 * Math.atan2(s, c);
  };
  const turns = (i: number, deg: number, others?: 'ahead' | 'behind'): Turns => {
    if (i !== 0 && i !== 1 && i !== 2 && i !== 3) throw new Error(`vertex: crease ${i} is not one of the four: give 0, 1, 2 or 3`);
    const r = flip[i] * deg * RAD, ρ = [0, 0, 0, 0];
    if ((others ?? (pace(i) ? 'ahead' : 'behind')) === 'ahead') {
      if (!pace(i)) throw new Error(`vertex: creases[${i}] at ${where} cannot turn with the creases next to it ahead: that way it stays shut while they fold on one line. Leave \`others\` out.`);
      const q = scaled(1 / pace(i), r);
      ρ[i] = r; ρ[(i + 1) % 4] = q; ρ[(i + 2) % 4] = -r; ρ[(i + 3) % 4] = q;
    } else {
      const q = scaled(pace(i + 3), r);
      ρ[(i + 3) % 4] = q; ρ[i] = r; ρ[(i + 1) % 4] = -q; ρ[(i + 2) % 4] = r;
    }
    return ρ.map((x, k) => (x === 0 ? 0 : (flip[k] * x) / RAD)) as Turns;
  };
  return {
    turns,
    drive: (i, deg, others) => {
      const f = (k: number) => (d: number) => turns(i, deg(d), others)[k];
      return [f(0), f(1), f(2), f(3)];
    },
  };
}
