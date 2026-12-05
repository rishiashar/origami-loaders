import { afterEach, describe, expect, it, vi } from 'vitest';
import { Folder, type Folded } from '../src/fold';
import { centroid } from '../src/geom';
import { inspect, misdrawn } from '../src/check';
import { Player } from '../src/player';
import { layoutFrame } from '../src/scene';
import { check } from '../scripts/fold-bench';

// The painter stacks these flat layers the right way round, so the test makes it paint one face over another:
// in step `wrong.step`, layoutFrame moves the panel of face `wrong.over[1]` to just before the panel of face
// `wrong.over[0]` in the paint order. Every other pair keeps its order.
const wrong = vi.hoisted(() => ({ over: undefined as [number, number] | undefined, step: -1 }));
vi.mock('../src/scene', async (actual) => {
  const mod = await actual<typeof import('../src/scene')>();
  return {
    ...mod,
    layoutFrame: (...args: Parameters<typeof mod.layoutFrame>) => {
      const lay = mod.layoutFrame(...args);
      if (wrong.over && args[1].step === wrong.step) {
        const [a, b] = wrong.over.map((f) => lay.panels.findIndex((p) => p.faces.includes(f)));
        const i = lay.order.indexOf(a), j = lay.order.indexOf(b);
        if (i < j) { lay.order.splice(j, 1); lay.order.splice(i, 0, b); }
      }
      return lay;
    },
  };
});
afterEach(() => { wrong.over = undefined; });

/**
 * The right side folded over onto the sheet, a strip lying on x from 0 to 0.5, then the left side folded over the
 * top of both, held in the last step. The left side lands on x from c to 2c + 1, face down on top. Seen from
 * straight above.
 */
function strip(c: number) {
  const F = new Folder();
  F.step({ diagram: 1, label: 'Fold the right side over', duration: 1 }, (s) => { s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1 }); });
  F.step({ diagram: 2, label: 'Fold the left side over', duration: 1 }, (s) => { s.fold([c, -1], [c, 1], { side: [-1, 0], toward: 1 }); });
  F.step({ diagram: 3, label: 'Hold', duration: 1 });
  return F.compile();
}
/** The strip, and the face of the sheet it lies on: the face whose middle on the sheet is at x between c and 0.5. */
function faces(m: Folded) {
  const x = (f: number) => centroid(m.faces[f].map((v) => m.verts[v]))[0];
  const all = m.faces.map((_, f) => f);
  return { strip: all.find((f) => x(f) > 0.5)!, under: all.find((f) => x(f) > -0.2 && x(f) < 0.5)! };
}
const HOLD = 2;
/** The layout of the held step, with the face under the strip painted over it. */
function held(m: Folded) {
  const { strip, under } = faces(m);
  wrong.over = [under, strip];
  wrong.step = HOLD;
  return layoutFrame(m, new Player(m).evaluate(m.starts[HOLD] + 0.5));
}

describe('the order check and an overlap that other paper covers', () => {
  // c = -0.2: the left side lands on x from -0.2 to 0.6, over all of the strip and more.
  // c = -0.6: it lands on x from -0.6 to -0.2, beside the strip; nothing covers it.
  // c = -0.4: it lands on x from -0.4 to 0.2, over the strip's left two fifths.

  it('paints the face under the strip over it, in the held step only, with or without the cover', () => {
    for (const c of [-0.2, -0.6]) {
      const m = strip(c), { strip: s, under } = faces(m);
      const lay = held(m);
      const rank = (f: number) => lay.order.indexOf(lay.panels.findIndex((p) => p.faces.includes(f)));
      expect(rank(under)).toBeGreaterThan(rank(s));
    }
  });

  it('finds no fault where a flap painted after both covers their whole overlap', () => {
    const m = strip(-0.2);
    expect(misdrawn(m, HOLD, held(m))).toEqual({ back: [], inside: [] });
    expect(inspect(m, undefined, { steps: [HOLD] })).toEqual([]);
    const r = check(() => m);
    expect(r.ok, r.text).toBe(true);
    expect(r.text).not.toContain('ORDER');
  });

  it('finds the fault when the cover lands beside the strip instead', () => {
    const m = strip(-0.6), { strip: s, under } = faces(m);
    const { back } = misdrawn(m, HOLD, held(m));
    expect(back.map((p) => [p.far, p.near])).toEqual([[under, s]]);
    expect(back[0].shown).toBeCloseTo(back[0].area, 9);
    expect(inspect(m, undefined, { steps: [HOLD] }).map((i) => i.detail)).toEqual(Array(4).fill(`1 overlap(s) painted back to front, e.g. face ${under} drawn over nearer face ${s}`));
    const r = check(() => m);
    expect(r.ok).toBe(false);
    expect(r.text).toContain(`ORDER  step 2 "Hold" from 0% to 100% of the step`);
    expect(r.text).toContain(`1 overlap painted back to front where it shows, the largest first:\n      face ${under} (sheet`);
    expect(r.text).not.toContain('of that shows');
  });

  it('counts only the part a cover leaves showing, and says how much that is', () => {
    const m = strip(-0.4), { strip: s, under } = faces(m);
    const [pair] = misdrawn(m, HOLD, held(m)).back;
    expect([pair.far, pair.near]).toEqual([under, s]);
    // The strip is 0.5 wide; the cover reaches 0.2 into it, so three fifths of the overlap show.
    expect(pair.shown / pair.area).toBeCloseTo(0.6, 2);
    const r = check(() => m);
    expect(r.ok).toBe(false);
    expect(r.text).toContain(`They overlap by ${pair.area.toFixed(3)} on screen, and ${pair.shown.toFixed(3)} of that shows: paper drawn after both covers the rest.`);
  });

  it('counts a packet painted inside out only where it shows, too', () => {
    // The same paper, then a hop that lifts every layer as one packet, so the strip and the face under it are a
    // packet turning as one, with the strip nearer the eye. The face under it is painted over it during the hop.
    const hop = (c: number) => {
      const F = new Folder();
      F.step({ diagram: 1, label: 'Fold the right side over', duration: 1 }, (s) => { s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1 }); });
      F.step({ diagram: 2, label: 'Fold the left side over', duration: 1 }, (s) => { s.fold([c, -1], [c, 1], { side: [-1, 0], toward: 1 }); });
      F.step({ diagram: 3, label: 'Hop', duration: 1 }, (s) => { s.attach(s.select(), s.move([0, 0.3, 0], { ease: 'breathe' })); });
      return F.compile();
    };
    const inside = (c: number) => { const m = hop(c); return { m, ...faces(m), inside: misdrawn(m, HOLD, held(m)).inside }; };
    const open = inside(-0.6);
    expect(open.inside.map((p) => [p.far, p.near])).toEqual([[open.under, open.strip]]);
    expect(inside(-0.2).inside).toEqual([]);
  });
});
