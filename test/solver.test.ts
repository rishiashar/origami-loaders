import { describe, expect, it } from 'vitest';
import { Folder, angleAbout, dot, sub, track, turn, vertex, type Face, type P2, type StepBuilder } from '../src/index';

// The two tools for folds whose angles have no closed form: track (one angle follows a root of f) and
// the solver behind s.rot(..., 'free') and s.pin. Every model here is built in the test.

const SAMPLES = 41;   // the solver's table: evenly spaced over the step's progress
const deg = (x: number) => (x * 180) / Math.PI;

describe('track', () => {
  it('follows a root where f touches 0 and does not change sign', () => {
    const x = track((t, x) => (x - 170 * t) ** 2, 0);
    for (const t of [0.1, 0.5, 0.9, 1]) expect(x(t)).toBeCloseTo(170 * t, 6);
  });

  // The butterfly's bottom collapse: the strip below y = -0.5 turns up by 180°, and a corner flap turns
  // about V → (0, 0) so that its point Q stays 0.5 from the strip's point P. Both land flat at the end,
  // where the root is double: f touches 0 at 180° and does not cross it.
  const V: P2 = [0.5, -0.5];
  const P = (u: number) => turn([-1, -0.5], [1, -0.5], -180 * u, [0.5, -1, 0]);
  const Q = (ψ: number) => turn(V, [0, 0], ψ, [0, -1, 0]);
  const f = (u: number, ψ: number) => { const d = sub(Q(ψ), P(u)); return dot(d, d) - 0.25; };
  const up = { ok: (_u: number, ψ: number) => Q(ψ)[2] >= -1e-9 };

  it('ends exactly flat when the tracked angle lands flat on a double root', () => {
    const ψ = track(f, 0, up);
    expect(ψ(1)).toBe(180);
    expect(Math.abs(f(1, ψ(1)))).toBeLessThan(1e-12);
    expect(ψ(0.5)).toBeGreaterThan(0);
  });

  it('a fold driven by it ends flat, so the next step can fold it', () => {
    const ψ = track(f, 0, up);
    const F = new Folder();
    let notFlat = -1;
    F.step({ diagram: 1, label: 'Fold the corner over', duration: 1 }, (s) => {
      s.split(s.select(), [1, -1], [-1, 1]);
      s.attach(s.select((g) => g.sheet[1] < -g.sheet[0]), s.rot(V, [0, 0], (d) => ψ(d)));
    });
    F.step({ diagram: 2, label: 'Look', duration: 1 }, (s) => { notFlat = s.select((g) => !g.flat).length; });
    const m = F.compile();
    expect(notFlat).toBe(0);
    for (const tr of m.tracks) expect(Math.abs(tr[1].T[10])).toBe(1);
  });

  it('leaves a root that ends near a multiple of 90° but not on it where it is', () => {
    const x = track((t, x) => x - 179.97 * t, 0);
    expect(x(1)).toBeCloseTo(179.97, 9);
    expect(x(1)).not.toBe(180);
  });

  it('throws where the root it follows comes to an end', () => {
    const f = (t: number, x: number) => (t <= 0.5 ? x - 90 * t : x * x + 1);
    expect(() => track(f, 0)).toThrow(/track: no root of f within 30 of 45 at t = 0\.5056\. The motion has no solution there/);
    expect(() => track(f, 0, { ok: () => true })).toThrow(/that ok accepts/);
  });
});

describe('angleAbout', () => {
  const o: P2 = [0, 0], e: P2 = [0, 1], from: [number, number, number] = [1, 0, 0];

  it('gives half a turn as 180 or -180, and the one nearer `near` when asked', () => {
    const to = turn(o, e, 180, from);
    expect(Math.abs(angleAbout(o, e, from, to))).toBeCloseTo(180, 9);
    expect(angleAbout(o, e, from, to, 90)).toBeCloseTo(180, 9);
    expect(angleAbout(o, e, from, to, -90)).toBeCloseTo(-180, 9);
  });

  it('stays continuous past ±180 when each moment is asked near the one before', () => {
    let prev = 0;
    for (let i = 1; i <= 60; i++) {
      const want = 5 * i;   // 5° to 300°
      const got = angleAbout(o, e, from, turn(o, e, want, from), prev);
      expect(got).toBeCloseTo(want, 9);
      prev = got;
    }
  });
});

describe('solved angles: which way they leave flat paper', () => {
  // The squash in skills/fold/snippets/fold-squash-flap.ts: a triangle folded in half twice, its top flap
  // squashed. The squash's left flap is driven; the page and the right flap are solved. Two creases of
  // this vertex lie on one line, so from flat it can also fold as one plain fold on that line, with the
  // page still: the solver takes that unless told the page's way.
  const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const V: P2 = [0, 0], CENTRE: P2 = [0, -1], FOLD: P2 = [-0.5, -0.5], EDGE: P2 = [-1, 0];
  const squash = vertex(V, [CENTRE, FOLD, EDGE, FOLD]);
  const left = (d: number) => squash.turns(0, -180 * d)[3];
  const corner = (faces: Face[], pt: P2) => faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7))!;

  /** The squash flap's first two steps, then a squash step built by `build`. Returns the solved angles in degrees, and the model. */
  function solved(build: (s: StepBuilder, part: (name: string) => Face[]) => void) {
    const part = ([x, y]: P2) => (x < 0 ? 'stays' : y < 0 ? (y < -x ? 'page' : 'right') : y > x ? 'stays' : 'left');
    const F = new Folder({}, DIAMOND);
    F.step({ diagram: 1, label: 'Fold the top corner down', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold the right corner over', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, -0.2], toward: 1 }); });
    F.step({ diagram: 3, label: 'Squash', duration: 1 }, (s) => {
      s.split(s.select((f) => f.sheet[0] > 0), V, FOLD);
      build(s, (name) => s.select((f) => part(f.sheet) === name));
    });
    F.step({ diagram: 4, label: 'Look', duration: 1 }, () => {});
    const m = F.compile();
    return { table: m.steps[2].table.map((tb) => Array.from(tb, deg)), m };
  }
  const onLine = (sign?: 1 | -1) => solved((s, part) => {
    const jL = s.rot(FOLD, V, left), jP = s.rot(V, CENTRE, 'free', sign ? { sign } : {}), jR = s.rot(EDGE, V, 'free');
    s.attach(part('left'), jL); s.attach(part('page'), jP); s.attach(part('right'), jR, jL);
    s.pin(corner(part('page'), [0.5, -0.5]), corner(part('right'), [0.5, -0.5]), [0.5, -0.5]);
  });
  const offLine = (sign?: 1 | -1) => solved((s, part) => {
    const jL = s.rot(FOLD, V, left), jP = s.rot(V, CENTRE, 'free', sign ? { sign } : {}), jR = s.rot(V, FOLD, 'free');
    s.attach(part('left'), jL); s.attach(part('page'), jP); s.attach(part('right'), jR, jP);
    s.pin(corner(part('right'), [1, 0]), corner(part('left'), [1, 0]), [1, 0]);
  });

  it('without a sign, the page stays still: the plain fold, ending exactly flat', () => {
    for (const { table, m } of [onLine(), offLine()]) {
      for (let i = 0; i < SAMPLES; i++) expect(Math.abs(table[0][i])).toBeLessThan(1e-6);
      for (const tr of m.tracks) expect(Math.abs(tr[3].T[10])).toBe(1);   // every face lies flat after the step
    }
  });

  it('with sign -1 on the page, the solver finds the squash, agrees with vertex, and lands it exactly flat', () => {
    for (const { table, m } of [onLine(-1), offLine(-1)]) {
      for (let i = 0; i < SAMPLES; i++) expect(Math.abs(table[0][i] - squash.turns(0, (-180 * i) / (SAMPLES - 1))[0])).toBeLessThan(1e-6);
      expect(table[0][SAMPLES - 1]).toBe(-180);
      for (const tr of m.tracks) expect(Math.abs(tr[3].T[10])).toBe(1);   // every face lies flat after the step
    }
  });

  it('throws when the angle never leaves 0 the way it is told', () => {
    expect(() => onLine(1)).toThrow(/step "Squash": free angle 0 is given sign 1, but it never leaves 0 that way/);
  });

  it('refuses a sign that is not 1 or -1, two signs for one angle, and a sign on a turn that is given', () => {
    const F = new Folder();
    expect(() => F.step({ diagram: 1, label: 'a', duration: 1 }, (s) => { s.rot([0, 0], [0, 1], 'free', { sign: 2 as 1 }); })).toThrow(/sign is 1 or -1/);
    expect(() => new Folder().step({ diagram: 1, label: 'a', duration: 1 }, (s) => {
      s.rot([0, 0], [0, 1], 'free', { free: 0, sign: 1 });
      s.rot([0, 0], [1, 0], 'free', { free: 0, sign: -1 });
    })).toThrow(/free angle 0 is given sign 1 on one joint and -1 on another/);
    expect(() => new Folder().step({ diagram: 1, label: 'a', duration: 1 }, (s) => { s.rot([0, 0], [0, 1], 90, { sign: 1 }); })).toThrow(/sign is for a solved angle/);
  });
});

describe('solved angles: mirrored sides', () => {
  // The butterfly's top collapse in miniature, on the square [-1, 1]²: the top strip T (|x| < 0.5,
  // y > 0.5) folds down, each side quarter A folds in, and on each side the corner square's two
  // triangles B and C turn on solved angles about V = (±0.5, 0.5), C pinned to T at (±0.5, 1).
  type Part = 'T' | 'A' | 'B' | 'C' | 'base';
  const part = ([x, y]: P2, σ: number): Part => {
    const u = σ * x;
    if (u < 0.5) return Math.abs(x) < 0.5 && y > 0.5 ? 'T' : 'base';
    return y > u ? 'C' : y > 1 - u ? 'B' : 'A';
  };
  const corner = (faces: Face[], pt: P2) => faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7))!;
  const clamp = (t: number) => Math.min(1, Math.max(0, t));

  /**
   * Solved angles [B, C] of each side, left then right, in degrees, at every sample. With `shared`, the
   * left side's axes run the other way and both sides use free angles 0 and 1, so one angle drives both.
   */
  function collapse(shared: boolean, sign: (σ: number) => { B?: 1 | -1; C?: 1 | -1 } = () => ({})) {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Collapse', duration: 1, ease: 'inOut' }, (s) => {
      s.split(s.select(), [-1, 0.5], [1, 0.5]);
      for (const σ of [-1, 1]) {
        s.split(s.select(), [σ * 0.5, -1], [σ * 0.5, 1]);
        s.split(s.select((f) => σ * f.sheet[0] > 0.5 && f.sheet[1] > 0), [σ * 0.5, 0.5], [σ, 0]);
        s.split(s.select((f) => σ * f.sheet[0] > 0.5 && f.sheet[1] > 0.5), [σ * 0.5, 0.5], [σ, 1]);
      }
      const T = s.select((f) => part(f.sheet, 1) === 'T');
      s.attach(T, s.rot([-1, 0.5], [1, 0.5], (d) => 180 * clamp((d - 0.3) / 0.7)));
      for (const σ of [-1, 1]) {
        const V: P2 = [σ * 0.5, 0.5], h = sign(σ);
        const axis = (b: P2): [P2, P2] => (shared && σ < 0 ? [b, V] : [V, b]);
        const jA = s.rot([σ * 0.5, -1], [σ * 0.5, 1], (d) => -σ * 180 * clamp(d / 0.7));
        const jB = s.rot(...axis([σ, 0]), 'free', { ...(shared ? { free: 0 } : {}), ...(h.B ? { sign: h.B } : {}) });
        const jC = s.rot(...axis([σ, 1]), 'free', { ...(shared ? { free: 1 } : {}), ...(h.C ? { sign: h.C } : {}) });
        const sel = (p: Part) => s.select((f) => part(f.sheet, σ) === p);
        const C = sel('C');
        s.attach(sel('A'), jA);
        s.attach(sel('B'), jB, jA);
        s.attach(C, jC, jB, jA);
        s.pin(corner(C, [σ * 0.5, 1]), corner(T, [σ * 0.5, 1]), [σ * 0.5, 1]);
      }
    });
    const t = F.compile().steps[0].table.map((tb) => Array.from(tb, deg));
    // Free angles are numbered as the joints are made: left B, left C, right B, right C (or 0 and 1, shared).
    return shared ? { left: [t[0], t[1]].map((a) => a.map((x) => -x)), right: [t[0], t[1]] } : { left: [t[0], t[1]], right: [t[2], t[3]] };
  }
  /** How far apart two angles in degrees are, as turns: 180 and -180 are the same turn. */
  const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
  /** Largest gap between the left side and the mirror image of the right side, in degrees. */
  const unmirrored = ({ left, right }: ReturnType<typeof collapse>) =>
    Math.max(...[0, 1].flatMap((k) => left[k].map((x, i) => apart(x, -right[k][i]))));

  it('with their own free angles and no sign, the two sides can leave flat different ways', () => {
    expect(unmirrored(collapse(false))).toBeGreaterThan(30);
  });

  it('given mirrored signs, they are mirror images at every moment', () => {
    const m = collapse(false, (σ) => ({ B: σ > 0 ? -1 : 1, C: σ > 0 ? 1 : -1 }));
    expect(unmirrored(m)).toBeLessThan(1e-9);
    expect(m.right[1][SAMPLES - 1]).toBe(180);
    // The same answer as one shared angle with the left axes turned round.
    const one = collapse(true, () => ({ B: -1, C: 1 }));
    for (const k of [0, 1]) for (let i = 0; i < SAMPLES; i++) expect(one.right[k][i]).toBeCloseTo(m.right[k][i], 6);
  });

  it('one sign on each side picks the branch; the opposite signs pick the other one', () => {
    const one = collapse(false, (σ) => ({ C: σ > 0 ? 1 : -1 }));
    const other = collapse(false, (σ) => ({ C: σ > 0 ? -1 : 1 }));
    expect(unmirrored(one)).toBeLessThan(1e-9);
    expect(unmirrored(other)).toBeLessThan(1e-9);
    expect(Math.sign(one.right[1][20])).toBe(1);
    expect(Math.sign(other.right[1][20])).toBe(-1);
  });
});
