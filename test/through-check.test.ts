import { describe, expect, it } from 'vitest';
import { Folder, type Face } from '../src/fold';
import type { P2 } from '../src/geom';
import { inspect } from '../src/check';

// A flap folded over onto the sheet, then moved again. The flap lies on the paper under it, so it can
// lift off that paper and come back; it cannot swing down into it.
const LINE: [P2, P2] = [[0.2, -1], [0.2, 1]];
const OUT: P2 = [1, 0];

function wag(toward: 1 | -1, ease: 'breathe' | 'flap') {
  const F = new Folder();
  let flap: Face[] = [];
  F.step({ diagram: 1, label: 'Fold the side over', duration: 1 }, (s) => { flap = s.fold(...LINE, { side: OUT, toward: 1 }); });
  F.step({ diagram: 1, label: 'Wag', duration: 1 }, (s) => { s.attach(flap, s.hinge(...LINE, OUT, toward, 30, { ease })); });
  return F.compile();
}

function tip(toward: 1 | -1) {
  const F = new Folder();
  F.step({ diagram: 1, label: 'Fold the side over', duration: 1 }, (s) => { s.fold(...LINE, { side: OUT, toward: 1 }); });
  // The flap now lies over x from -0.6 to 0.2. Its free edge folds back along x = -0.3.
  F.step({ diagram: 2, label: 'Fold the edge back', duration: 1 }, (s) => {
    s.fold([-0.3, -1], [-0.3, 1], { where: (f) => f.sheet[0] > 0.2, side: [-1, 0], toward });
  });
  return F.compile();
}

const kinds = (m: ReturnType<typeof wag>) => inspect(m).map((i) => [i.kind, i.step]);

describe('the fold check and paper through paper', () => {
  it('lets a flap lift off the paper it lies on and come back', () => {
    expect(inspect(wag(-1, 'breathe'))).toEqual([]);
  });
  it('catches a flap that swings into the paper it lies on', () => {
    expect(kinds(wag(1, 'breathe'))).toContainEqual(['through', 1]);
  });
  it('catches a beat that swings both ways from a flap that has paper under it', () => {
    expect(kinds(wag(-1, 'flap'))).toContainEqual(['through', 1]);
  });
  it('tells the two ways of folding a flap\'s edge apart: over the flap, or down into the paper under it', () => {
    expect(inspect(tip(1))).toEqual([]);
    expect(kinds(tip(-1))).toContainEqual(['through', 1]);
  });
});
