import { describe, expect, it } from 'vitest';
import { Folder, type Face, type StepBuilder } from '../src/fold';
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

// Two flaps folded in from opposite sides, the right one over the left where they overlap (x from -0.2 to
// 0.2). Both lie face down. Then a step moves both, each about its own crease.
const LEFT: [P2, P2] = [[-0.4, -1], [-0.4, 1]];
const RIGHT: [P2, P2] = [[0.4, -1], [0.4, 1]];

function twoFlaps(move: (s: StepBuilder, left: Face[], right: Face[]) => void) {
  const F = new Folder();
  let left: Face[] = [], right: Face[] = [];
  F.step({ diagram: 1, label: 'Fold the left side over', duration: 1 }, (s) => { left = s.fold(...LEFT, { side: [-1, 0], toward: 1 }); });
  F.step({ diagram: 2, label: 'Fold the right side over', duration: 1 }, (s) => { right = s.fold(...RIGHT, { side: [1, 0], toward: 1 }); });
  F.step({ diagram: 3, label: 'Move both flaps', duration: 1 }, (s) => move(s, left, right));
  return F.compile();
}
// Opened from where each flap lies now, at (0, 0), with the fold's own toward; closed again from where it lies
// once open.
const open = (s: StepBuilder, line: [P2, P2], deg: number, at: [number, number]) => s.hinge(...line, [0, 0], 1, deg, { at });
const close = (s: StepBuilder, line: [P2, P2], out: P2, deg: number, at: [number, number]) => s.hinge(...line, out, 1, deg, { at });

const kinds = (m: ReturnType<typeof wag>) => inspect(m).map((i) => [i.kind, i.step]);
const through = (m: ReturnType<typeof wag>) => inspect(m).filter((i) => i.kind === 'through');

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

  it('catches two flaps that both move and swing through each other', () => {
    // Opened together, the lower flap's free edge rises past the upper one's where they overlap.
    const m = twoFlaps((s, left, right) => {
      s.attach(left, open(s, LEFT, 90, [0, 1]));
      s.attach(right, open(s, RIGHT, 90, [0, 1]));
    });
    const [hit] = through(m);
    expect(hit?.step).toBe(2);
    expect(hit.detail).toMatch(/^face \d+ passes through face \d+, which it lay under when the step began and which also moves, on different joints$/);
    // Neither face stays still, which the check once required of the paper lain on.
    const [f, g] = [...hit.detail.matchAll(/face (\d+)/g)].map((x) => m.tracks[Number(x[1])][2].chain);
    expect(f.length && g.length).toBeTruthy();
    expect(f.join()).not.toBe(g.join());
  });
  it('lets the upper flap open out of the way before the lower one opens', () => {
    const m = twoFlaps((s, left, right) => {
      s.attach(right, open(s, RIGHT, 180, [0, 0.5]));
      s.attach(left, open(s, LEFT, 180, [0.5, 1]));
    });
    expect(inspect(m)).toEqual([]);
  });
  it('learns the side again when two flaps move apart and meet the other way round', () => {
    // Both open out flat, apart; the right one closes first, and the left one lands over it: the order has swapped.
    const swap = (deg: number) => twoFlaps((s, left, right) => {
      s.attach(right, open(s, RIGHT, 180, [0, 0.25]), close(s, RIGHT, [1, 0], 180, [0.5, 0.75]));
      s.attach(left, open(s, LEFT, 180, [0.25, 0.5]), close(s, LEFT, [-1, 0], deg, [0.75, 1]));
    });
    expect(through(swap(180))).toEqual([]);
    // Closed 20 degrees too far, the left flap goes on down through the paper it has just come to lie on.
    const [hit] = through(swap(200));
    expect(hit?.step).toBe(2);
    expect(hit.detail).toMatch(/^face \d+ passes through face \d+, which it met again at \d+% of the step, after the two had moved apart/);
  });
});
