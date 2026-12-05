import { describe, expect, it } from 'vitest';
import { inspect } from '../src/check';
import { Folder, type Folded } from '../src/fold';
import { normalize, type Vec3 } from '../src/math';
import { buildModel, listModels } from '../src/models/index';
import { Player } from '../src/player';
import { defaultCamera, paintOrder, type Panel } from '../src/scene';
import { check } from '../scripts/fold-bench';

/** A square folded in half, then lifted by its crease to 100° and laid back down, in the middle of the last step. */
function lifted() {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold in half', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Lift it and lay it back', duration: 1 }, (s) => {
    s.attach(s.select(), s.rot([-1, 0], [1, 0], (d) => Math.max(0, 100 * (1 - Math.abs((2 * (d - 0.4)) / 0.4)))));
  });
  return F.compile();
}

describe('a packet that stands past upright and lands the same side up', () => {
  it('keeps its layers in order while it stands past upright (38% to 42% of the step)', () => {
    const moments = Array.from({ length: 9 }, (_, i) => 0.38 + i * 0.005);
    expect(inspect(lifted(), moments, { steps: [1] })).toEqual([]);
  });

  it('lies at the height it always had at both ends of the step', () => {
    const m = lifted(), p = new Player(m);
    for (const t of [m.starts[1], m.duration]) {
      const frame = p.evaluate(t);
      for (let f = 0; f < m.faces.length; f++) expect(frame.lift.slice(3 * f, 3 * f + 3)).toEqual(new Float64Array([0, 0, frame.z[f]]));
    }
  });

  it('is how the frog\'s squash draws: step 11 has no paint fault at 200 moments', () => {
    const moments = Array.from({ length: 200 }, (_, i) => (i + 1 === 200 ? 0.999 : (i + 1) / 200));
    expect(inspect(buildModel('frog')!, moments, { steps: [11] })).toEqual([]);
  });
});

/** A panel 2 by 2 whose left edge is at x0, at heights z0 + slope·x, seen from far above. */
function panel(i: number, x0: number, z0: number, slope: number, depth: number, tags: Partial<Panel> = {}): Panel {
  const corners: [number, number][] = [[x0, -1], [x0 + 2, -1], [x0 + 2, 1], [x0, 1]];
  const pts: Vec3[] = corners.map(([x, y]) => [x, y, z0 + slope * x]);
  const scr = corners.map(([x, y]) => [x, -y] as [number, number]).reverse();
  return { faces: [i], pts, scr, polys: [scr], normal: normalize([-slope, 0, 1]), center: [0, 0, z0], depth, box: [x0, -1, x0 + 2, 1], ...tags };
}
const cam = { ...defaultCamera, distance: 1000 };
const facesIn = (panels: Panel[]) => paintOrder(panels, cam).map((p) => panels[p].faces[0]);

describe('the painter in a cycle', () => {
  it('breaks it where the panels overlap least, even at a tuck or a plane', () => {
    // A and C tilt opposite ways and cross; where they overlap (3 units), C is a little nearer, a guess.
    // B and C cross the same way; where they overlap (1.1 units), B is nearer. B tucks in under A, which
    // is sure, but they overlap by only 0.1. No order keeps all three, and the least is drawn wrong if A
    // goes first. B is the farthest, and nothing sure puts anything behind it, but taking it first would
    // draw 1.1 units wrong.
    const A = panel(0, -1, 0, 0.1, 1000, { pockets: [0] });
    const B = panel(1, 0.95, -0.12, 0.1, 1001, { tucks: [0] });
    const C = panel(2, -0.5, 0.1, -0.1, 999.5);
    for (const panels of [[A, B, C], [C, A, B], [B, C, A]]) expect(facesIn(panels)).toEqual([0, 2, 1]);
  });

  // The three panels lie on top of each other, so every edge covers the same overlap. A and C tilt opposite
  // ways and cross, so which is nearer is a guess from where they overlap: C, a little, so A first. B lies
  // above both, so C before B is sure from its plane; and B tucks in under A, so B before A. B is the
  // farthest, but taking it first would break a sure edge, C before B.
  const A = panel(0, -1, 0, 0.1, 1000, { pockets: [0] });
  const B = panel(1, -1, 0.5, 0, 1001, { tucks: [0] });
  const C = panel(2, -1, 0.01, -0.1, 999.5);

  it('among overlaps of the same size, breaks it at the guess, never at a plane or a tuck', () => {
    expect(facesIn([A, B, C])).toEqual([2, 1, 0]);
  });

  it('gives the same order whatever order the panels come in', () => {
    for (const panels of [[A, B, C], [C, A, B], [B, C, A]]) expect(facesIn(panels)).toEqual([2, 1, 0]);
  });
});

describe('the built-in models', () => {
  for (const name of listModels()) {
    it(`${name} passes the bench's check, at 40 moments a step`, () => {
      const r = check(() => buildModel(name) as Folded);
      expect(r.ok, r.text).toBe(true);
    });
  }
});
