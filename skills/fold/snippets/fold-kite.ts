import { Folder, type P2 } from 'origami-loaders';

/**
 * The kite fold: two edges folded to the centre line, from one corner. From swan.ts.
 * The square as a diamond, corners (0, ±1) and (±1, 0). The view starts turned over (ry 180): the
 * viewer sees the -z side, which is the white back, so the coloured side is down. Then
 * a fold toward you is toward: -1.
 *
 * Each crease runs from the bottom corner at 22.5° to the centre line: that halves the 45° between
 * the edge and the centre line, so the edge lands exactly on it.
 * The two folds are one diagram step done by two hands: they overlap in time (at), the second a
 * little behind the first.
 */
const B: P2 = [0, -1];
/** A point far out along the line from the bottom corner, `deg` off the centre line, on side σ. */
const along = (deg: number, σ: number, r = 3): P2 => {
  const a = (deg * Math.PI) / 180;
  return [σ * r * Math.sin(a), -1 + r * Math.cos(a)];
};

export function buildKite() {
  const F = new Folder({ rx: -20, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the edges to the centre', duration: 0.9 }, (s) => {
    s.fold(B, along(22.5, -1), { side: [-1, 0], toward: -1, at: [0, 0.7] });
    s.fold(B, along(22.5, 1), { side: [1, 0], toward: -1, at: [0.3, 1] });
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
