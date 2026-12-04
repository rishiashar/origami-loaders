import { describe, expect, it } from 'vitest';
import { inspect } from '../src/check';
import { Folder, type Filter, type Folded } from '../src/fold';
import { Player } from '../src/player';
import { layoutFrame } from '../src/scene';

/** Which faces paint first at a moment of a step: the face index → its place in the paint order. */
function paintRank(m: Folded, k: number, u: number) {
  const L = layoutFrame(m, new Player(m).evaluate(m.starts[k] + m.steps[k].duration * u));
  const rank = new Map<number, number>();
  L.order.forEach((p, i) => L.panels[p].faces.forEach((f) => rank.set(f, i)));
  return rank;
}

const sheetY = (m: Folded, f: number) => m.faces[f].reduce((s, v) => s + m.verts[v][1], 0) / m.faces[f].length;

/** A strip folds up into a pocket, then the top folds down and its edge goes in under the strip. */
function pocket(tuck: boolean) {
  const isPocket: Filter = (f) => f.sheet[1] < -0.4;
  const F = new Folder();
  F.step({ diagram: 1, label: 'Fold the strip up', duration: 1 }, (s) => { s.fold([-1, -0.4], [1, -0.4], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Tuck the top in', duration: 1 }, (s) => {
    if (tuck) s.tuck([-1, 0.4], [1, 0.4], { side: [0, 1], toward: 1, under: isPocket });
    else s.fold([-1, 0.4], [1, 0.4], { side: [0, 1], toward: 1 });
  });
  return F.compile();
}

describe('tuck', () => {
  const m = pocket(true);
  const flap = m.faces.findIndex((_, f) => sheetY(m, f) > 0.4);
  const strip = m.faces.findIndex((_, f) => sheetY(m, f) < -0.4);

  it('tags the tucked flap and the pocket front for its step only', () => {
    expect(m.tracks[flap][1].tuck).toBe(0);
    expect(m.tracks[strip][1].under).toEqual([0]);
    expect(m.tracks[flap][0].tuck).toBeUndefined();
    expect(m.tracks[strip][0].under).toBeUndefined();
  });

  it('paints the flap beneath the pocket front for the whole step, and ends behind it', () => {
    // From the moment the flap passes upright it overlaps the strip on screen.
    for (const u of [0.6, 0.7, 0.8, 0.9, 0.999]) {
      const rank = paintRank(m, 1, u);
      expect(rank.get(flap)!).toBeLessThan(rank.get(strip)!);
    }
    expect(m.tracks[flap][1].z1).toBeLessThan(m.tracks[strip][1].z1);
  });

  it('passes the check', () => {
    expect(inspect(m)).toEqual([]);
  });

  it('a plain fold lands the flap over the strip instead', () => {
    const p = pocket(false);
    const f = p.faces.findIndex((_, i) => sheetY(p, i) > 0.4);
    const s = p.faces.findIndex((_, i) => sheetY(p, i) < -0.4);
    expect(p.tracks[f][1].z1).toBeGreaterThan(p.tracks[s][1].z1);
  });
});

describe('a flick', () => {
  it('leaves the layer order as it was before the step', () => {
    const isFlap: Filter = (f) => f.sheet[0] > 0.5;
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold the right edge in', duration: 1 }, (s) => { s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1 }); });
    F.step({ diagram: 2, label: 'Fold the left half over it', duration: 1 }, (s) => { s.fold([0, -1], [0, 1], { side: [-1, 0], toward: 1 }); });
    // The flap, under the left half, opens a little toward it and closes again.
    F.step({ diagram: 3, label: 'Flick', duration: 1 }, (s) => { s.attach(s.select(isFlap), s.hinge([0.5, -1], [0.5, 1], [0.25, 0], 1, 30, { ease: 'breathe' })); });
    const m = F.compile();
    const n = m.faces.length;
    for (let f = 0; f < n; f++) {
      for (let g = 0; g < n; g++) {
        const before = Math.sign(m.tracks[f][1].z1 - m.tracks[g][1].z1);
        expect(Math.sign(m.tracks[f][2].z1 - m.tracks[g][2].z1)).toBe(before);
      }
    }
  });
});

describe('layer', () => {
  /** Both sides fold in at once and overlap; the left one is said to be on top. */
  function sides(byFilter: boolean) {
    const F = new Folder();
    F.step({ diagram: 1, label: 'Fold both sides in', duration: 1 }, (s) => {
      const left = s.fold([-0.2, -1], [-0.2, 1], { side: [-1, 0], toward: 1 });
      const right = s.fold([0.2, -1], [0.2, 1], { side: [1, 0], toward: 1 });
      if (byFilter) s.layer((f) => f.sheet[0] < -0.2, (f) => f.sheet[0] > 0.2);
      else s.layer(left, right);
    });
    return F.compile();
  }

  it('takes filters as well as lists of faces, with the same result', () => {
    const a = sides(false), b = sides(true);
    expect(b.tracks.map((tr) => tr[0].z1)).toEqual(a.tracks.map((tr) => tr[0].z1));
    const left = b.faces.findIndex((face) => face.some((v) => b.verts[v][0] === -1));
    const right = b.faces.findIndex((face) => face.some((v) => b.verts[v][0] === 1));
    expect(b.tracks[left][0].z1).toBeGreaterThan(b.tracks[right][0].z1);
  });
});
