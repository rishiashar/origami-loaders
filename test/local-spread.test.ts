import { describe, expect, it } from 'vitest';
import { Folder, within, type Filter, type Folded } from '../src/fold';
import { centroid, side, type P2 } from '../src/geom';
import { apply } from '../src/math';
import { inspect } from '../src/check';

// insideReverse with local: true, where the paper that has to spread runs on into paper that must stay
// shut. The soft line turns toward the crease until nothing else is in the spread's way.

const DEG = Math.PI / 180;
const front: Filter = (f) => f.sheet[0] > 0;
/** The faces of a finished model whose centre on the sheet lies in the box [x0, x1] × [y0, y1]. */
const facesIn = (m: Folded, x0: number, x1: number, y0: number, y1: number) =>
  m.faces.map((f, i) => ({ i, c: centroid(f.map((v) => m.verts[v])) })).filter(({ c }) => c[0] > x0 && c[0] < x1 && c[1] > y0 && c[1] < y1).map(({ i }) => i);
/** The face of a finished model that holds the sheet point p. */
const faceAt = (m: Folded, p: P2) => m.faces.findIndex((f) => f.every((v, i) => side(m.verts[v], m.verts[f[(i + 1) % f.length]], p) > 0));
/** Does face f move in step k? */
const moves = (m: Folded, f: number, k: number) => m.tracks[f][k].chain.length > 0;
/** The angle in degrees between the two lines a step's first two scripted turns are about: the soft line and the crease. */
function softAngle(m: Folded, k: number): number {
  const [open, fold] = m.steps[k].joints.filter((j) => j.rot && j.script);
  return Math.acos(Math.abs(open.u[0] * fold.u[0] + open.u[1] * fold.u[1])) / DEG;
}
/** The creases a step draws, as model-space segments at the end of the step before. */
function drawn(m: Folded, k: number): [P2, P2][] {
  return m.edges.filter((e) => e.born === k).map((e) => {
    const T = m.tracks[e.faces[0]][k].T;
    return [e.a, e.b].map((v) => { const q = apply(T, m.verts[v][0], m.verts[v][1], 0); return [q[0], q[1]] as P2; }) as [P2, P2];
  });
}

// The parrot's beak, small. A square folded in half on x = 0, right half over; before that its bottom strip
// is folded up on top, so it ends inside, between the halves, hinged on y = -0.5. The top corner is reversed
// in about a crease from V = (0, 0.4). The big layers of the two halves run from the point down into the body.
// A soft line square to the crease (at 215° round V) would lift the halves over the strip and open the body.
describe('a local inside reverse fold whose layers run on into the body', () => {
  const V: P2 = [0, 0.4];
  const CREASE: [P2, P2] = [V, [V[0] + Math.cos(125 * DEG), V[1] + Math.sin(125 * DEG)]];
  const build = (local: boolean) => {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold the bottom strip up', duration: 1 }, (s) => { s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold in half', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    F.step({ diagram: 3, label: 'Reverse fold the corner', duration: 1 }, (s) => {
      s.insideReverse(s.select((f) => f.flat), CREASE, { side: [-0.05, 0.9], spine: [[0, -1], [0, 1]], front, local });
    });
    return F.compile();
  };

  it('passes the check with local, the strip and the body below the soft line staying still', () => {
    const m = build(true);
    expect(inspect(m)).toEqual([]);
    // The strip, on both halves: the sheet below y = -0.5.
    const strip = facesIn(m, -1, 1, -1, -0.5);
    expect(strip.length).toBeGreaterThan(0);
    for (const f of strip) expect(moves(m, f, 2)).toBe(false);
    // The halves' big layers beside the strip's top corner, inside the square wedge but past the turned soft
    // line, stay still; the same layers nearer the crease spread. Sheet (±0.9, -0.15) lies at (-0.9, -0.15).
    for (const p of [[-0.9, -0.15], [0.9, -0.15]] as P2[]) expect(moves(m, faceAt(m, p), 2)).toBe(false);
    for (const p of [[-0.5, 0.5], [0.5, 0.5]] as P2[]) expect(moves(m, faceAt(m, p), 2)).toBe(true);
  });

  it('turns the soft line to the strip\'s top corner, from where it meets the far edge', () => {
    // The strip covers y from -0.5 to 0 inside the body; its corner (-1, 0) is the first of it round V from the crease.
    const corner = Math.atan2(0 - V[1], -1 - V[0]) / DEG + 360;
    expect(softAngle(build(true), 2)).toBeCloseTo(corner - 125, 6);
    expect(softAngle(build(false), 2)).toBeCloseTo(90, 9);
  });

  it('draws no crease for the soft line, only the crease itself', () => {
    const m = build(true);
    const segs = drawn(m, 2);
    expect(segs.length).toBeGreaterThan(0);
    for (const [p, q] of segs) {
      expect(Math.abs(side(CREASE[0], CREASE[1], p))).toBeLessThan(1e-6);
      expect(Math.abs(side(CREASE[0], CREASE[1], q))).toBeLessThan(1e-6);
    }
  });

  it('without local, lifts the strip with the rest of the wedge', () => {
    const m = build(false);
    expect(inspect(m)).toEqual([]);
    expect(facesIn(m, -1, 1, -1, -0.5).some((f) => moves(m, f, 2))).toBe(true);
  });

  it('with local and a face the crease runs through left out, throws and says which face is in the way', () => {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold the bottom strip up', duration: 1 }, (s) => { s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold in half', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    expect(() => F.step({ diagram: 3, label: 'Reverse fold the corner', duration: 1 }, (s) => {
      s.insideReverse(s.select((f) => f.flat && f.sheet[0] < 0), CREASE, { side: [-0.05, 0.9], spine: [[0, -1], [0, 1]], front, local: true });
    })).toThrow(/with local, the face at sheet \(0\.\d+, .*not among the faces passed/);
  });
});

// The seal's snout, small. A narrow strip folded in half on x = 0 is a neck; its top is reversed into a head
// that sticks out to the left past the neck's open edge (x = -0.3). Then the head's tip is reversed about a
// crease from (-0.5, 0.4) on the head's spine. Square to that crease, the soft line runs back over the neck
// and onto the head's own crease, which joins the head to the neck.
describe('a local inside reverse fold of a small point inside a larger one', () => {
  const NECK: P2[] = [[-0.3, -1], [0.3, -1], [0.3, 1], [-0.3, 1]];
  const HEAD: [P2, P2] = [[0, 0.4], [-1, 1.4]];
  const SNOUT_V: P2 = [-0.5, 0.4];
  const SNOUT: [P2, P2] = [SNOUT_V, [-0.6, 0.5]];
  /** The neck, the head reversed out of it, then the snout reversed in the head with `faces` picked from the flat faces. */
  const build = (faces: (inHead: Filter) => Filter) => {
    const F = new Folder({}, NECK);
    F.step({ diagram: 1, label: 'Fold in half', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    let inHead: Filter = () => false;
    F.step({ diagram: 2, label: 'Reverse fold the head', duration: 1 }, (s) => {
      inHead = within(s.insideReverse(s.select((f) => f.flat), HEAD, { side: [-0.1, 0.95], spine: [[0, -1], [0, 1]], front, local: true }));
    });
    F.step({ diagram: 3, label: 'Reverse fold the snout', duration: 1 }, (s) => {
      const pick = faces(inHead);
      s.insideReverse(s.select((f) => f.flat && pick(f)), SNOUT, { side: [-0.58, 0.42], spine: [SNOUT_V, [-0.6, 0.4]], front, local: true });
    });
    return F.compile();
  };

  it('stops the spread short of the neck and the head\'s crease, and passes the check', () => {
    const m = build((inHead) => inHead);
    expect(inspect(m)).toEqual([]);
    // The neck, below the head's crease on the sheet, does not move while the snout folds.
    const neck = facesIn(m, -0.3, 0.3, -1, 0.3);
    expect(neck.length).toBeGreaterThan(0);
    for (const f of neck) expect(moves(m, f, 2)).toBe(false);
    // The soft line runs from the snout crease's foot to the corner where the neck's open edge meets the head's.
    const corner = Math.atan2(0.7 - SNOUT_V[1], -0.3 - SNOUT_V[0]) / DEG;
    expect(softAngle(m, 2)).toBeCloseTo(135 - corner, 6);
  });

  it('with the neck passed too, throws and says the crease line is taken as infinite across the faces passed', () => {
    expect(() => build(() => () => true)).toThrow(/whole line through crease\[0\] and crease\[1\].*both sides of the spine.*the largest at sheet \(/);
  });
});
