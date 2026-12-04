import { describe, expect, it } from 'vitest';
import { Folder, LAYER, type Filter, type Folded, type StepBuilder } from '../src/fold';
import { ccw, centroid, side, type P2 } from '../src/geom';
import { apply } from '../src/math';
import { buildModel, listModels } from '../src/models/index';
import { describeIssues, inspect } from '../src/check';

// Every model, all the way through every step: the right layer shows, no fold
// undoes itself, and no crease ever comes apart.
describe('paper looks right', () => {
  for (const name of listModels()) {
    it(name, () => {
      const issues = inspect(buildModel(name)!);
      expect(describeIssues(name, issues)).toBe('');
    });
  }
});

// A sheet folded in half, then its lower corner reverse folded in between the two halves.
describe('an inside reverse fold', () => {
  const crease: [P2, P2] = [[0, -0.2], [-1, -0.6]];
  const front: Filter = (f) => f.sheet[0] > 0;
  const flap = (reverse: (s: StepBuilder) => void) => {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold in half', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 }); });
    F.step({ diagram: 2, label: 'Reverse fold', duration: 1 }, reverse);
    return inspect(F.compile()).filter((i) => i.kind === 'tear').map((i) => i.label);
  };

  it('opens its crease on the way when the paper cannot flex', () => {
    const tears = flap((s) => { s.reverse(s.select(), crease, { side: [-0.5, -0.9], axis: [[-0.35, -0.3], [-0.35, -1]], front, kind: 'inside' }); });
    expect(tears).toEqual(['Reverse fold']);
  });

  it('never comes apart when it can', () => {
    const tears = flap((s) => { s.insideReverse(s.select(), crease, { side: [-0.5, -0.9], spine: [[0, -1], [0, 1]], front }); });
    expect(tears).toEqual([]);
  });

  it('refuses a fold that would land the point outside its own sides', () => {
    const outside: [P2, P2] = [[0, -0.2], [-1, 0.2]];
    expect(() => flap((s) => { s.insideReverse(s.select(), outside, { side: [-0.5, -0.9], spine: [[0, -1], [0, 1]], front }); })).toThrow(/outside/);
  });
});

// A strip folded in half, then both sides folded in like two hands, the right one later. Each side is a
// packet of two layers, so it shows paper on both outer faces all the way round. The flaps are 0.5 wide and
// the lines 0.6 apart, so they overlap where they land and neither crosses the other's line.
const strip: P2[] = [[-0.8, -1], [0.8, -1], [0.8, 1], [-0.8, 1]];
function twoHands(o: { oneStep: boolean; toward?: number; layer?: boolean }) {
  const toward = o.toward ?? 1;
  const F = new Folder({}, strip);
  F.step({ diagram: 1, label: 'Fold in half', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  const left = (s: StepBuilder, at?: [number, number]) => s.fold([-0.3, -1], [-0.3, 1], { side: [-1, 0.5], toward, at });
  const right = (s: StepBuilder, at?: [number, number]) => s.fold([0.3, -1], [0.3, 1], { side: [1, 0.5], toward, at });
  if (o.oneStep) {
    F.step({ diagram: 2, label: 'Fold both sides in', duration: 1 }, (s) => {
      const l = left(s, [0, 0.7]), r = right(s, [0.3, 1]);
      // The paper that stays, forced over the right flap: against the motion, so it closes a cycle.
      if (o.layer) s.layer(s.select().filter((f) => !l.includes(f) && !r.includes(f)), r);
    });
  } else {
    F.step({ diagram: 2, label: 'Fold the left side in', duration: 1 }, (s) => { left(s); });
    F.step({ diagram: 2, label: 'Fold the right side in', duration: 1 }, (s) => { right(s); });
  }
  F.step({ diagram: 3, label: 'Rest', duration: 1 });
  return F.compile();
}
/** The faces over a model point once folding is done, highest first, each named by its centre on the sheet. */
function stackAt(m: Folded, p: P2): string[] {
  const k = m.steps.length - 1;
  const over: { z: number; name: string }[] = [];
  m.faces.forEach((face, f) => {
    const { T, z0 } = m.tracks[f][k];
    const poly = ccw(face.map((v) => { const q = apply(T, m.verts[v][0], m.verts[v][1], 0); return [q[0], q[1]] as P2; }));
    if (!poly.every((a, i) => side(a, poly[(i + 1) % poly.length], p) > 0)) return;
    const c = centroid(face.map((v) => m.verts[v]));
    over.push({ z: z0, name: `${c[0].toFixed(2)},${c[1].toFixed(2)}` });
  });
  return over.sort((a, b) => b.z - a.z).map((o) => o.name);
}

describe('a packet of layers turning over', () => {
  it('keeps its layers in order all the way round, however its hand is timed', () => {
    expect(describeIssues('two hands', inspect(twoHands({ oneStep: true })))).toBe('');
  });

  it('is reported when it is painted inside out', () => {
    // Leave each moving face at its old height order: the packet lands with its inside out.
    const m = twoHands({ oneStep: true });
    m.tracks.forEach((tr) => { if (tr[1].chain.length) tr[1] = { ...tr[1], z1: tr[1].z0 + 10 * LAYER }; });
    const order = inspect(m).filter((i) => i.kind === 'order').map((i) => i.detail);
    expect(order.some((d) => /inside out/.test(d))).toBe(true);
  });
});

describe('two hands in one step', () => {
  for (const toward of [1, -1]) {
    it(`stack as the same two folds in two steps (toward ${toward})`, () => {
      const one = stackAt(twoHands({ oneStep: true, toward }), [0.1, 0.5]);
      expect(one).toHaveLength(6);
      expect(one).toEqual(stackAt(twoHands({ oneStep: false, toward }), [0.1, 0.5]));
    });
  }

  it('keep a forced pair, even where the motion says otherwise all round it', () => {
    const stack = stackAt(twoHands({ oneStep: true, layer: true }), [0.1, 0.5]);
    const lowestStay = Math.max(...stack.map((n, i) => (n.startsWith('0.00') ? i : -1)));
    const highestRight = stack.findIndex((n) => n.startsWith('0.55'));
    expect(lowestStay).toBeLessThan(highestRight);
  });
});
