import { describe, expect, it } from 'vitest';
import { Folder, type Face, type StepBuilder } from '../src/fold';
import type { P2 } from '../src/geom';
import { apply } from '../src/math';
import { eases } from '../src/motion';
import { Player } from '../src/player';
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

// Two flaps folded in from both sides in one step, as in bench-two-hands.ts: each is 0.6 wide and the lines are
// 0.8 apart, so they overlap where they land (x from -0.2 to 0.2). They lie apart when the step begins.
function hands(left: [number, number], right: [number, number]) {
  const F = new Folder();
  F.step({ diagram: 1, label: 'Fold both sides in', duration: 1 }, (s) => {
    s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1, at: left });
    s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, at: right });
  });
  return F.compile();
}
// The moments THROUGH looks at: every fortieth of the step, the last at 0.999 (TEAR_MOMENTS in src/check.ts).
const STEP_MOMENTS = Array.from({ length: 40 }, (_, i) => ((i + 1) / 40) * 0.999);
// Where the free edge of the flap from the sheet's left edge (x = -1) has got to, across the model, at a moment.
const leftEdge = (m: ReturnType<typeof hands>, u: number) => {
  const T = new Player(m).evaluate(m.starts[0] + m.steps[0].duration * u).T;
  const f = m.faces.findIndex((F) => F.some((v) => m.verts[v][0] === -1));
  return apply(T[f], -1, 0, 0)[0];
};
const MET = /^face (\d+) and face (\d+) pass through each other, each crossing the other inside its outline\. They did not lie on each other when the step began: they meet during it\. /;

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
    // Closed 20 degrees too far, the left flap goes on down through the paper it has just come to lie on. Its own
    // crease goes past flat first, so that is what is named.
    const [hit] = through(swap(200));
    expect(hit?.step).toBe(2);
    expect(hit.detail).toMatch(/^face \d+ turns past flat into face \d+, about crease \d+, which the two share: [\d.]+° past flat here, and 20° at most in this step\. Face \d+ stays still\./);
    // Closed flat, but then the right flap opens again under it: it goes up through the left flap, which it met again
    // when that landed.
    const lift = twoFlaps((s, left, right) => {
      s.attach(right, open(s, RIGHT, 180, [0, 0.2]), close(s, RIGHT, [1, 0], 180, [0.4, 0.6]), open(s, RIGHT, 30, [0.8, 1]));
      s.attach(left, open(s, LEFT, 180, [0.2, 0.4]), close(s, LEFT, [-1, 0], 180, [0.6, 0.8]));
    });
    const [up] = through(lift);
    expect(up?.step).toBe(2);
    expect(up.detail).toMatch(/^face \d+ passes through face \d+, which it met again at \d+% of the step, after the two had moved apart/);
  });

  it('catches two flaps that start apart and pass through each other where they meet', () => {
    const m = hands([0, 1], [0, 1]);
    const hits = through(m);
    expect(hits).toHaveLength(1);
    const [hit] = hits;
    expect(hit.step).toBe(0);
    expect(hit.detail).toMatch(MET);
    expect(hit.detail).toMatch(/\. Both move, on different joints$/);
    // The flaps are mirror images, so they cross once the left one's free edge is past the middle. Reported at the
    // first moment looked at after that.
    const n = STEP_MOMENTS.indexOf(hit.at);
    expect(n).toBeGreaterThan(0);
    expect(leftEdge(m, hit.at)).toBeGreaterThan(0);
    expect(leftEdge(m, STEP_MOMENTS[n - 1])).toBeLessThan(0);
    // The two faces named are the two flaps.
    const named = [...MET.exec(hit.detail)!].slice(1).map(Number).sort((a, b) => a - b);
    const flaps = m.faces.map((_, f) => f).filter((f) => m.tracks[f][0].chain.length);
    expect(named).toEqual(flaps.sort((a, b) => a - b));
  });
  it('lets the same two flaps fold one after the other, the second landing on the first', () => {
    // The left one lands at 0.6, when the right one has turned 21 degrees: it passes over and lands on top.
    expect(inspect(hands([0, 0.6], [0.4, 1]))).toEqual([]);
  });
  it('catches a flap that swings through a flap standing still that it did not lie on', () => {
    // The left flap is stood up first. Then the right flap, 1 wide, folds over and passes through it.
    const F = new Folder();
    let stand: Face[] = [];
    F.step({ diagram: 1, label: 'Fold the left side over', duration: 1 }, (s) => { stand = s.fold([-0.6, -1], [-0.6, 1], { side: [-1, 0], toward: 1 }); });
    F.step({ diagram: 2, label: 'Stand it up', duration: 1 }, (s) => { s.attach(stand, s.hinge([-0.6, -1], [-0.6, 1], [0, 0], 1, 90)); });
    F.step({ diagram: 3, label: 'Fold the right side over', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    const m = F.compile();
    const [hit] = through(m);
    expect(hit?.step).toBe(2);
    expect(hit.detail).toMatch(MET);
    const [, a, b] = MET.exec(hit.detail)!.map(Number);
    expect(hit.detail.endsWith(`Face ${a} moves; face ${b} stays still`)).toBe(true);
    expect(m.tracks[a][2].chain.length).toBeGreaterThan(0);
    expect(m.tracks[b][2].chain).toEqual([]);
  });
  it('catches paper that a later fold in the step lifts up through a flap that came to lie on it', () => {
    // The left flap is 0.9 wide: it lands at 0.5 across the right fold's line (x = 0.4), on paper that fold then lifts.
    const across = (toward: 1 | -1) => {
      const F = new Folder();
      F.step({ diagram: 1, label: 'Fold both sides in', duration: 1 }, (s) => {
        s.fold([-0.1, -1], [-0.1, 1], { side: [-1, 0], toward: 1, at: [0, 0.5] });
        s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward, at: [0.5, 1] });
      });
      return F.compile();
    };
    const [hit] = through(across(1));
    expect(hit?.step).toBe(0);
    expect(hit.at).toBeGreaterThan(0.5);
    expect(hit.detail).toMatch(/^face \d+ passes through face \d+, which it came to lie (on|under) at 50% of the step and which also moves, on different joints$/);
    // Folded the other way, behind, that paper drops away from the flap on it. Seen from that paper, the flap goes
    // round its edge, not through it.
    expect(inspect(across(-1))).toEqual([]);
  });
  it('lets a flap fold over onto a flap lying still, and lets flat layers lie on each other', () => {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold the left side over', duration: 1 }, (s) => { s.fold([-0.6, -1], [-0.6, 1], { side: [-1, 0], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold the right side over', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    F.step({ diagram: 3, label: 'Fold in half', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 }); });
    expect(inspect(F.compile())).toEqual([]);
  });
});

// A flap folded over onto the sheet along x = 0.2 by `deg` (toward +z when positive), in one step; then, if given,
// turned on by `more` in a second step.
function flap(deg: number, more?: number) {
  const F = new Folder();
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold the side over', duration: 1 }, (s) => { moved = s.fold(...LINE, { side: OUT, toward: Math.sign(deg), deg: Math.abs(deg) }); });
  if (more !== undefined) F.step({ diagram: 2, label: 'Turn it on', duration: 1 }, (s) => { s.attach(moved, s.hinge(...LINE, OUT, Math.sign(deg), more)); });
  return F.compile();
}
const PAST = /^face (\d+) turns past flat into face (\d+), about crease (\d+), which the two share: ([\d.]+)° past flat here, and ([\d.]+)° at most in this step\.(?: It began the step ([\d.]+)° past flat\.)? Face \d+ stays still\. Two faces joined along a crease fold until they lie flat on each other, and no further$/;

describe('the fold check and a crease folded past flat', () => {
  it('lets a flap fold to flat and stops it 15 degrees past, at the first moment it is past', () => {
    expect(inspect(flap(180))).toEqual([]);
    expect(inspect(flap(-180))).toEqual([]);
    for (const deg of [195, -195]) {
      const m = flap(deg);
      const hits = through(m);
      expect(hits).toHaveLength(1);
      const [hit] = hits;
      expect(hit.step).toBe(0);
      const [, a, b, crease, , most] = PAST.exec(hit.detail)!;
      expect(Number(most)).toBe(15);
      // The flap is named first, then the paper it is joined to along the crease, which is the fold's line.
      expect(m.tracks[Number(a)][0].chain.length).toBeGreaterThan(0);
      expect(m.tracks[Number(b)][0].chain).toEqual([]);
      expect(m.edges[Number(crease)].faces.sort()).toEqual([Number(a), Number(b)].sort());
      for (const v of [m.edges[Number(crease)].a, m.edges[Number(crease)].b]) expect(m.verts[v][0]).toBeCloseTo(0.2, 9);
      // One turn over the whole step, eased as folds are: past flat by more than 0.01° at this moment, not at the one before.
      const n = STEP_MOMENTS.indexOf(hit.at);
      expect(195 * eases.fold(hit.at)).toBeGreaterThan(180.01);
      expect(195 * eases.fold(STEP_MOMENTS[n - 1])).toBeLessThan(180.01);
    }
  });
  it('follows a crease from the sheet, so a flap folded flat one way is told from one folded flat the other way', () => {
    // Folded over on top, then turned back through open and on round to lie under the sheet: 180° one way, then the other.
    expect(through(flap(180, -360))).toEqual([]);
    // Turned 20 degrees more, it goes on into the sheet from below, though at the end it lies 160° from it.
    const [hit] = through(flap(180, -380));
    expect(hit?.step).toBe(1);
    expect(PAST.exec(hit.detail)?.[5]).toBe('20');
  });
  it('looks between two moments where a crease turns more than half a turn, so it is followed the right way round', () => {
    // A flap folded up to 150°, then turned 300° with the 'drop' ease over the first 0.3 of the step. By the first
    // moment it has turned 188°: from its angle there alone, it could have gone either way round.
    const drop = (toward: 1 | -1) => {
      const F = new Folder();
      let moved: Face[] = [];
      F.step({ diagram: 1, label: 'Fold the side up', duration: 1 }, (s) => { moved = s.fold(...LINE, { side: OUT, toward: 1, deg: 150 }); });
      F.step({ diagram: 2, label: 'Drop it', duration: 1 }, (s) => { s.attach(moved, s.hinge(...LINE, [-0.4, 0], toward, 300, { ease: 'drop', at: [0, 0.3] })); });
      return F.compile();
    };
    expect(300 * eases.drop(STEP_MOMENTS[0] / 0.3)).toBeGreaterThan(180);
    // Back up through open and down under the sheet, to -150° with a bounce to -169°: no fault.
    expect(inspect(drop(1))).toEqual([]);
    // On down into the sheet: past flat before the first moment.
    const [hit] = through(drop(-1));
    expect(hit?.step).toBe(1);
    expect(hit.at).toBeLessThan(STEP_MOMENTS[0]);
    expect(hit.detail).toMatch(PAST);
  });
  it('names a crease folded past flat in the step that does it, not in the steps after', () => {
    const F = new Folder();
    let moved: Face[] = [];
    F.step({ diagram: 1, label: 'Fold the side over too far', duration: 1 }, (s) => { moved = s.fold(...LINE, { side: OUT, toward: 1, deg: 200 }); });
    F.step({ diagram: 2, label: 'Hold', duration: 1 });
    F.step({ diagram: 3, label: 'Turn it further', duration: 1 }, (s) => { s.attach(moved, s.hinge(...LINE, [-1, 0], -1, 10)); });
    const m = F.compile();
    // Step 2 turns the flap 10 degrees further past flat than step 1 left it: that is a fault of its own, and the line
    // says where the step began.
    expect(through(m).map((i) => [i.step, PAST.exec(i.detail)?.[5], PAST.exec(i.detail)?.[6]])).toEqual([[0, '20', undefined], [2, '30', '20']]);
  });
  it('leaves a crease that has come open to tearing', () => {
    // The flap lies folded flat, and turns half a degree on past flat over the second half of the step.
    const turnOn = (lift: boolean) => {
      const F = new Folder();
      let moved: Face[] = [];
      F.step({ diagram: 1, label: 'Fold the side over', duration: 1 }, (s) => { moved = s.fold(...LINE, { side: OUT, toward: 1, deg: 180 }); });
      F.step({ diagram: 2, label: 'Turn it on', duration: 1 }, (s) => {
        if (lift) s.attach(moved, s.move([0, 0, 0.01], { at: [0, 0.5] }));
        s.attach(moved, s.hinge(...LINE, [-1, 0], -1, 0.5, { at: [0.5, 1] }));
      });
      return F.compile();
    };
    expect(inspect(turnOn(false)).map((i) => [i.kind, i.step, PAST.exec(i.detail)?.[5]])).toEqual([['through', 1, '0.50']]);
    // Lifted 0.01 off the paper first, the crease is open by then: tearing names it, and the turn is not counted.
    expect(kinds(turnOn(true))).toEqual([['tear', 1]]);
  });
  it('looks more often inside a joint\'s short window, so a fold over a fiftieth of the step is not passed over', () => {
    // The left flap's tip lies on the paper right of x = 0.4, which then folds up through it between 50% and 52%.
    // No moment of the forty a step lies inside that.
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold the left side over', duration: 1 }, (s) => { s.fold([-0.1, -1], [-0.1, 1], { side: [-1, 0], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold the right side up', duration: 1 }, (s) => { s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, where: (f) => f.sheet[0] > 0.4, at: [0.5, 0.52] }); });
    expect(STEP_MOMENTS.filter((u) => u > 0.5 && u < 0.52)).toEqual([]);
    const [hit] = through(F.compile());
    expect(hit?.step).toBe(1);
    expect(hit.at).toBeGreaterThan(0.5);
    expect(hit.at).toBeLessThan(0.52);
    expect(hit.detail).toMatch(/^face \d+ passes through face \d+, which it lay under when the step began$/);
  });
});
