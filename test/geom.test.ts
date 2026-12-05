import { describe, expect, it } from 'vitest';
import { grow, shrink, signedArea, type P2 } from '../src/geom';

/** How far a point lies from a convex polygon (counter-clockwise): 0 inside it. */
function distance(poly: P2[], [x, y]: P2): number {
  let out = false, best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1];
    if (dx * (y - a[1]) - dy * (x - a[0]) < 0) out = true;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return out ? best : 0;
}

describe('growing and shrinking a convex polygon', () => {
  const square: P2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

  it('shrinks by moving each side in, and leaves nothing where it is nowhere more than twice as wide', () => {
    expect(signedArea(shrink(square, 0.1))).toBeCloseTo(0.64, 12);
    // A 3-4-5 triangle has a circle of radius 1 inside it; shrunk by 0.5 it is the same triangle at half the size.
    expect(signedArea(shrink([[0, 0], [4, 0], [0, 3]], 0.5))).toBeCloseTo(1.5, 12);
    expect(shrink(square, 0.51)).toEqual([]);
    expect(shrink([[0, 0], [1, 0], [1, 0.004], [0, 0.004]], 0.0021)).toEqual([]);
  });

  /** Whether `g` holds every point within 0.7 r of `poly` and no point further than r, tried round each corner. */
  function within(poly: P2[], g: P2[], r: number) {
    for (const p of g) expect(distance(poly, p)).toBeLessThanOrEqual(r + 1e-12);
    for (const v of poly) {
      for (let i = 0; i < 360; i++) {
        const q: P2 = [v[0] + 0.7 * r * Math.cos((i * Math.PI) / 180), v[1] + 0.7 * r * Math.sin((i * Math.PI) / 180)];
        expect(distance(g, q)).toBe(0);
      }
    }
  }

  it('grows by moving each side out and cutting each corner straight across', () => {
    const g = grow(square, 0.1);
    expect(g).toHaveLength(8);
    // The square, a strip 0.1 wide along each side, and a triangle 0.1 by 0.1 at each corner.
    expect(signedArea(g)).toBeCloseTo(1 + 4 * 0.1 + 4 * 0.005, 12);
    for (const p of g) expect(distance(square, p)).toBeCloseTo(0.1, 12);
    within(square, g, 0.1);
  });

  it('reaches r past a sharp tip and no further', () => {
    // A tip of about 2.3°: sides moved out and run on until they meet would reach 50 r past it.
    const wedge: P2[] = [[0, 0], [1, -0.02], [1, 0.02]];
    const g = grow(wedge, 0.01);
    within(wedge, g, 0.01);
    expect(Math.min(...g.map((p) => p[0]))).toBeCloseTo(-0.01, 12);
  });

  it('grows a polygon with no area, either way round, into a band 2r wide', () => {
    for (const line of [[[0, 0], [0.5, 0], [1, 0]], [[1, 0], [0.5, 0], [0, 0]]] as P2[][]) {
      const g = grow(line, 0.1);
      // 1 long and 0.2 wide, with a point r past each end: a triangle of 0.2 by 0.1.
      expect(signedArea(g)).toBeCloseTo(0.2 + 2 * 0.01, 12);
      within(line, g, 0.1);
    }
  });
});
