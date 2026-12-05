import { describe, expect, it } from 'vitest';
import { Folder, angleAbout, eases, rotation, tabulate, turn, v3, vertex, type Face, type P2, type StepBuilder, type Vec3 } from '../src/index';
import { identity, mul } from '../src/math';

/** How far apart two angles in degrees are, as turns: 180 and -180 are the same turn. */
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
/** +1 if the line a → b points the same way as c → d, -1 if the other way. */
const along = (a: P2, b: P2, c: P2, d: P2) => (Math.sign((b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1])) || 1);
/** Moments across a step, 0 to 1. */
const moments = (n: number) => Array.from({ length: n }, (_, i) => i / (n - 1));

/**
 * The four turns composed directly, as the engine composes joints for a face that rides on them:
 * R0·R1·R2·R3, each Rk a right-handed turn by t[k] degrees about V → creases[k]. For paper that closes up
 * round the vertex, this is no turn at all. Returns how far it is from that, entry by entry.
 */
function closure(V: P2, creases: readonly P2[], t: readonly number[]) {
  let M = identity();
  creases.forEach((c, k) => {
    const x = c[0] - V[0], y = c[1] - V[1], l = Math.hypot(x, y);
    M = mul(M, rotation([V[0], V[1], 0], [x / l, y / l, 0], (t[k] * Math.PI) / 180));
  });
  const I = identity();
  return Math.max(...M.map((v, i) => Math.abs(v - I[i])));
}

/** A small seeded random number generator, so a failure can be run again. */
function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe('vertex: the closed form against the four turns composed directly', () => {
  // Random flat-foldable vertices: corners a, b, 180 - a, 180 - b, laid either way round, each crease
  // given by a point on either of its two ends, at any distance.
  const rnd = random(20261205);
  const cases = Array.from({ length: 300 }, () => {
    const a = 5 + 170 * rnd(), b = 5 + 170 * rnd(), corners = [a, b, 180 - a, 180 - b];
    const V: P2 = [2 * rnd() - 1, 2 * rnd() - 1], way = rnd() < 0.5 ? 1 : -1;
    let at = 360 * rnd();
    const creases = corners.map((c) => {
      const end = rnd() < 0.3 ? 180 : 0, r = 0.2 + rnd(), p: P2 = [V[0] + r * Math.cos(((at + end) * Math.PI) / 180), V[1] + r * Math.sin(((at + end) * Math.PI) / 180)];
      at += way * c;
      return p;
    }) as [P2, P2, P2, P2];
    return { V, creases, corners };
  });
  const turns = [-180, -150, -97, -45, -10, 3, 30, 60, 90, 133, 170, 180];

  it('closes up exactly, both ways, whichever crease is driven', () => {
    let worst = 0, n = 0;
    for (const { V, creases } of cases) {
      const v = vertex(V, creases);
      for (const i of [0, 1, 2, 3]) for (const others of ['ahead', 'behind'] as const) for (const deg of turns) {
        let t: number[];
        try { t = v.turns(i, deg, others); } catch { continue; }   // only where a way is a plain fold on a line
        worst = Math.max(worst, closure(V, creases, t));
        n++;
      }
    }
    expect(n).toBeGreaterThan(28000);
    expect(worst).toBeLessThan(1e-12);
  });

  it('turns the driven crease as given, the one across from it as far, and the pair beside it further (ahead) or less far (behind)', () => {
    for (const { V, creases } of cases) {
      const v = vertex(V, creases);
      for (const i of [0, 1, 2, 3]) for (const deg of turns) {
        const ahead = v.turns(i, deg, 'ahead'), behind = v.turns(i, deg, 'behind');
        for (const t of [ahead, behind]) {
          expect(t[i]).toBe(deg);
          expect(Math.abs(t[(i + 2) % 4])).toBe(Math.abs(deg));
          expect(Math.abs(t[(i + 1) % 4])).toBeCloseTo(Math.abs(t[(i + 3) % 4]), 9);
        }
        if (Math.abs(deg) < 180) {
          expect(Math.abs(ahead[(i + 1) % 4])).toBeGreaterThan(Math.abs(deg));
          expect(Math.abs(behind[(i + 1) % 4])).toBeLessThan(Math.abs(deg));
        } else {
          // Driven all the way, every crease is at ±180 in both ways: every panel in the same place.
          for (const t of [ahead, behind]) expect(t.map(Math.abs)).toEqual([180, 180, 180, 180]);
        }
      }
    }
  });

  it('gives drive() as the same turns, moment by moment', () => {
    const { V, creases } = cases[0];
    const v = vertex(V, creases), rise = (d: number) => -180 * eases.inOut(d);
    for (const others of [undefined, 'ahead', 'behind'] as const) {
      const f = v.drive(2, rise, others);
      for (const d of moments(21)) expect(f.map((g) => g(d))).toEqual(v.turns(2, rise(d), others));
    }
  });
});

// Each round 2 model below worked one compound step out by hand. For each, vertex() gets only the creases,
// as points in the model at the start of the step, and must give the author's angles at every moment.
// The constants and the author's formulas are copied from the model files (evals/ is not imported).
describe('vertex: the three round 2 squashes, from their creases alone', () => {
  const N = 24;

  it('kimono, step 8: the body rises on the shoulder line and the corner triangles open out', () => {
    // From evals/round2/kimono/kimono.ts: the constants, and squash()'s closed form. E, the edge the two
    // triangle pieces share, lies where two 45° cones meet; each piece's turn is angleAbout of E's far end.
    const S = 0.14, TOP = 1 - S, MID = TOP - 0.5, RISE = -1;
    const r0: P2 = [-1, MID], r1: P2 = [1, MID];
    const author = (σ: number, θ: number) => {
      const V: P2 = [σ * 0.5, MID], C: P2 = [σ * S, 1 - 2 * S], B: P2 = [σ * S, 0];
      const P0: Vec3 = [σ * S, MID, 0], len = 0.5 - S;
      const sn = Math.sin((θ * Math.PI) / 360), cs = Math.cos((θ * Math.PI) / 360), k = 1 + sn * sn;
      const e: Vec3 = [(-σ * (1 - sn * sn)) / k, (2 * sn * sn) / k, (2 * sn * cs) / k];
      const Q: Vec3 = [V[0] + len * e[0], V[1] + len * e[1], len * e[2]];
      return { upper: angleAbout(V, C, P0, Q), lower: angleAbout(V, B, P0, turn(r0, r1, -RISE * θ, Q)) };
    };
    // The model's joints: rise = s.rot(r0, r1, RISE·θ); upper = s.rot(V, C, upper) on the paper that stays;
    // lower = s.rot(V, B, lower) riding on rise. θ = 180·eases.inOut(d).
    for (const σ of [-1, 1]) {
      const V: P2 = [σ * 0.5, MID], C: P2 = [σ * S, 1 - 2 * S], B: P2 = [σ * S, 0];
      // Round V from the paper that stays: the shoulder line (inward) into the rise, V → B into the lower
      // piece, E (inward along the shoulder line) into the upper piece, V → C back to the paper that stays.
      const inward: P2 = [0, MID], E: P2 = [σ * S, MID];
      const v = vertex(V, [inward, B, E, C]);
      for (const d of moments(N)) {
        const θ = 180 * eases.inOut(d), a = author(σ, θ);
        const t = v.turns(0, along(V, inward, r0, r1) * RISE * θ);
        expect(apart(t[1], a.lower)).toBeLessThan(1e-6);    // lower rides on the rise about V → B: B rides on A
        expect(apart(-t[3], a.upper)).toBeLessThan(1e-6);   // upper hangs on what stays about V → C: C, walked forwards
      }
    }
  });

  it('parrot, step 6: the kite flap opens on the dotted line while the layers under it fold down again', () => {
    // From evals/round2/parrot/parrot.ts: the constants, squashAngles()'s θ(φ) (the far corner of A lies on
    // the mirror of CENTRE's direction across the bisector of TOP's two positions), ψ = φ, and φOf, which
    // drives (θ + φ) / 2.
    const K = Math.SQRT2 - 1, TOP: P2 = [0, K], CENTRE: P2 = [0, 2 * K - 1];
    const KC = (σ: number): P2 => [σ * (2 - Math.SQRT2), K];
    const PV = (σ: number): P2 => [σ * K, 0];
    const v3p = (p: P2): Vec3 => [p[0], p[1], 0];
    const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const unit3 = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
    const lifting = (a: P2, b: P2, p: P2): [P2, P2] => (turn(a, b, 10, v3p(p))[2] > 0 ? [a, b] : [b, a]);
    const author = (σ: number) => {
      const v = v3p(PV(σ));
      const mAxis = lifting(TOP, PV(σ), KC(σ)), bAxis = lifting(CENTRE, PV(σ), TOP);
      const c1 = unit3(sub3(v3p(TOP), v)), c2 = unit3(sub3(v3p(CENTRE), v));
      const θ = (φ: number) => {
        if (φ <= 1e-9) return 0;
        if (φ >= 180 - 1e-9) return 180;
        const c1p = unit3(sub3(turn(bAxis[0], bAxis[1], φ, v3p(TOP)), v));
        const m = unit3([c1[0] + c1p[0], c1[1] + c1p[1], c1[2] + c1p[2]]);
        const k2 = 2 * (c2[0] * m[0] + c2[1] * m[1] + c2[2] * m[2]);
        const k: Vec3 = [v[0] + k2 * m[0] - c2[0], v[1] + k2 * m[1] - c2[1], v[2] + k2 * m[2] - c2[2]];
        const a = angleAbout(mAxis[0], mAxis[1], v3p(KC(σ)), k);
        return a < -1 ? a + 360 : a;
      };
      const φOf = (t: number) => {
        let lo = 0, hi = 180;
        for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ((m + θ(m)) / 2 < t) lo = m; else hi = m; }
        return (lo + hi) / 2;
      };
      return { mAxis, bAxis, θ, φOf };
    };
    // The model's joints: M = s.rot(mAxis, θ) and B = s.rot(bAxis, φ) on the paper that stays;
    // A = s.rot(V, KC, σ·φ) riding on M.
    for (const σ of [-1, 1]) {
      const V = PV(σ), { mAxis, bAxis, θ, φOf } = author(σ);
      // Round V from the paper that stays: the dotted line into B, the step 4 crease in the kite layer into A,
      // the kite crease into M, the step 4 crease in the main layer back to the paper that stays.
      const v = vertex(V, [CENTRE, TOP, KC(σ), TOP]);
      for (const d of moments(N)) {
        const φ = φOf(180 * eases.inOut(d));
        const t = v.turns(0, along(V, CENTRE, bAxis[0], bAxis[1]) * φ);
        expect(apart(along(TOP, V, mAxis[0], mAxis[1]) * t[3], θ(φ))).toBeLessThan(1e-6);   // M: C, walked forwards
        expect(apart(-t[2], σ * φ)).toBeLessThan(1e-6);                                    // A on M: crease 2 walked backwards
      }
    }
  });

  it('goldfish, step 11: the pocket opens and the tube flattens into a square', () => {
    // From evals/round2/goldfish/goldfish.ts: the points, α, β (tan(β/2) = √2·tan(α/2)) and γ by angleAbout.
    const T: P2 = [0, 0], M: P2 = [0, -0.5], L: P2 = [-0.5, -0.5], R: P2 = [0.5, -0.5];
    const β = (a: number) => (a >= 180 - 1e-9 ? 180 : (2 * Math.atan(Math.SQRT2 * Math.tan((a * Math.PI) / 360)) * 180) / Math.PI);
    const γ = (a: number) => {
      if (a < 1e-9) return 0;
      const flOuter = turn(T, M, a, v3(L));
      const inBR = turn(T, R, -β(a), flOuter);
      return angleAbout(T, M, v3(L), inBR);
    };
    // The model's joints: FL = s.rot(T, M, α) and BR = s.rot(T, R, β) on FR, which stays; BL = s.rot(T, M, γ)
    // riding on BR. α = 180·eases.inOut(d).
    // Round T from FR: the front's TM into FL, TL into BL, the back's TM into BR, TR back to FR.
    const v = vertex(T, [M, L, M, R]);
    for (const d of moments(N)) {
      const α = 180 * eases.inOut(d);
      const t = v.turns(0, α);
      expect(apart(-t[3], β(α))).toBeLessThan(1e-6);   // BR on FR: C, walked forwards
      expect(apart(-t[2], γ(α))).toBeLessThan(1e-6);   // BL on BR: crease 2 walked backwards
    }
  });
});

describe('vertex: two creases on one line', () => {
  // The squash in skills/fold/snippets/fold-squash-flap.ts: a triangle folded in half twice, its top flap squashed.
  const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const V: P2 = [0, 0], CENTRE: P2 = [0, -1], FOLD: P2 = [-0.5, -0.5], EDGE: P2 = [-1, 0];
  const squash = vertex(V, [CENTRE, FOLD, EDGE, FOLD]);

  it('never gives the plain fold on that line unless asked', () => {
    // Creases 1 and 3 lie on one line. Whichever crease is driven, left out, every crease turns.
    for (const i of [0, 1, 2, 3]) expect(squash.turns(i, -90).every((x) => x !== 0)).toBe(true);
    // Asked for, the plain fold: creases 1 and 3 turn as one line, 0 and 2 stay shut.
    const plain = squash.turns(1, 90, 'behind');
    expect([plain[0], plain[2]]).toEqual([0, 0]);
    expect(closure(V, [CENTRE, FOLD, EDGE, FOLD], plain)).toBeLessThan(1e-12);
    // Driving crease 0, the plain fold would keep it shut: asking for it says so.
    expect(() => squash.turns(0, 90, 'ahead')).toThrow(/cannot turn with the creases next to it ahead/);
  });

  it('gives the same squash whichever crease is driven', () => {
    for (const deg of [-170, -120, -60, -5]) {
      const t = squash.turns(0, deg);
      for (const i of [1, 2, 3]) squash.turns(i, t[i]).forEach((x, k) => expect(x).toBeCloseTo(t[k], 9));
    }
  });

  it('lands every crease at ±180 exactly when the driven one gets there', () => {
    const t = squash.drive(0, (d) => -180 * eases.inOut(d));
    expect(t.map((f) => f(1))).toEqual([-180, 180, -180, 180]);
    expect(t.map((f) => f(0))).toEqual([0, 0, 0, 0]);
  });

  /** The squash flap's first three steps, then a squash step built by `build`. Returns the solved angles, in degrees. */
  function solved(build: (s: StepBuilder, part: (name: string) => Face[]) => void) {
    const part = ([x, y]: P2) => (x < 0 ? 'stays' : y < 0 ? (y < -x ? 'page' : 'right') : y > x ? 'stays' : 'left');
    const F = new Folder({}, DIAMOND);
    F.step({ diagram: 1, label: 'Fold the top corner down', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold the right corner over', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, -0.2], toward: 1 }); });
    F.step({ diagram: 3, label: 'Squash', duration: 1 }, (s) => {
      s.split(s.select((f) => f.sheet[0] > 0), V, FOLD);
      build(s, (name) => s.select((f) => part(f.sheet) === name));
    });
    return F.compile().steps[2].table.map((tb) => Array.from(tb, (x) => (x * 180) / Math.PI));
  }
  const corner = (faces: Face[], pt: P2) => faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7))!;
  const SAMPLES = 41;   // the engine's solved table: evenly spaced over the step's progress
  const at = (i: number) => i / (SAMPLES - 1);

  it('a solver driven by one of the two creases on the line takes the plain fold, wherever the pin is', () => {
    const left = (d: number) => squash.turns(0, -180 * d)[3];   // the squash's own turn of crease 3
    // Pin on the line: page and right share a point of crease 1.
    const onLine = solved((s, part) => {
      const jL = s.rot(FOLD, V, left), jP = s.rot(V, CENTRE, 'free'), jR = s.rot(EDGE, V, 'free');
      s.attach(part('left'), jL); s.attach(part('page'), jP); s.attach(part('right'), jR, jL);
      s.pin(corner(part('page'), [0.5, -0.5]), corner(part('right'), [0.5, -0.5]), [0.5, -0.5]);
    });
    // Pin off the line: right and left share the far end of the flap's folded edge.
    const offLine = solved((s, part) => {
      const jL = s.rot(FOLD, V, left), jP = s.rot(V, CENTRE, 'free'), jR = s.rot(V, FOLD, 'free');
      s.attach(part('left'), jL); s.attach(part('page'), jP); s.attach(part('right'), jR, jP);
      s.pin(corner(part('right'), [1, 0]), corner(part('left'), [1, 0]), [1, 0]);
    });
    for (let i = 1; i < SAMPLES - 1; i++) {
      expect(Math.abs(onLine[0][i])).toBeLessThan(1e-6);    // the page never moves
      expect(Math.abs(offLine[0][i])).toBeLessThan(1e-6);   // the page never moves
      // ...while the squash would have turned it this far:
      expect(Math.abs(squash.turns(3, left(at(i)))[0])).toBeGreaterThan(4);
    }
  });

  it('a solver driven by a crease off the line finds the squash, and agrees with vertex', () => {
    const page = (d: number) => -180 * d;
    const table = solved((s, part) => {
      const jP = s.rot(V, CENTRE, page), jR = s.rot(V, FOLD, 'free'), jL = s.rot(FOLD, V, 'free');
      s.attach(part('page'), jP); s.attach(part('right'), jR, jP); s.attach(part('left'), jL);
      s.pin(corner(part('right'), [1, 0]), corner(part('left'), [1, 0]), [1, 0]);
    });
    for (let i = 0; i < SAMPLES; i++) {
      const t = squash.turns(0, page(at(i)));
      expect(apart(table[0][i], t[1])).toBeLessThan(1e-6);
      expect(apart(table[1][i], t[3])).toBeLessThan(1e-6);
    }
  });
});

describe('vertex: what it refuses', () => {
  it('four creases that cannot fold flat together, and says the corners', () => {
    expect(() => vertex([0, 0], [[1, 0], [0, 1], [-1, 0.2], [0, -1]])).toThrow(/cannot fold flat together\. Opened out, the corners between them are 90°, 78\.69°, 101\.31°, 90°/);
  });
  it('two lines that cross, as a reverse fold\'s own creases are, and names insideReverse', () => {
    // The point's spine (creases 0 and 2) and the reverse fold's crease in both layers (1 and 3).
    expect(() => vertex([0, 0], [[-1, 0], [0.5, 0.8], [1, 0], [0.5, 0.8]])).toThrow(/two lines that cross.*insideReverse/);
  });
  it('a crease given by the vertex itself, two creases in a row on one line, a fifth crease, a bad way', () => {
    expect(() => vertex([0, 0], [[0, 0], [0, 1], [-1, 0], [0, -1]])).toThrow(/creases\[0\] is the vertex itself/);
    expect(() => vertex([0, 0], [[1, 0], [-1, 0], [0, 1], [0, -1]])).toThrow(/creases\[0\] and creases\[1\] lie on one line/);
    const v = vertex([0, 0], [[1, 0], [0, 1], [-1, 0], [0, -1]]);
    expect(() => v.turns(4, 10)).toThrow(/crease 4 is not one of the four/);
    expect(() => v.turns(0, 10, 'forward' as 'ahead')).toThrow(/`others` is 'ahead' or 'behind'/);
  });
});

describe('tabulate', () => {
  it('makes an angle that jumps by whole turns into one smooth turn', () => {
    // A turn from 0 to 300°, as angleAbout would answer it: between -180 and 180.
    const jumpy = (u: number) => ((((300 * u) % 360) + 540) % 360) - 180;
    const g = tabulate(jumpy);
    for (const u of moments(37)) expect(g(u)).toBeCloseTo(300 * u, 9);
    expect(g(-1)).toBe(g(0));
    expect(g(2)).toBeCloseTo(300, 9);
  });
  it('keeps the first sample as it comes, and reads between samples on straight lines', () => {
    const g = tabulate((u) => 200 + 100 * u * u, { samples: 3 });   // samples 200, 225, 300
    expect(g(0)).toBe(200);
    expect(g(0.25)).toBe(212.5);
    expect(g(0.75)).toBe(262.5);
    expect(g(1)).toBe(300);
  });
  it('refuses an angle that is not a number', () => {
    expect(() => tabulate(() => NaN)).toThrow(/not a number at 0/);
  });
});
