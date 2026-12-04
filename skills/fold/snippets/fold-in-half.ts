import { Folder } from 'origami-loaders';

/**
 * Fold in half, two ways. Corner to corner gives a triangle; edge to edge gives a rectangle
 * (a "book fold"). Here, a square started as a diamond: the corners are (0, ±1) and (±1, 0),
 * coloured side toward you, seen from +z (ry 0).
 *
 * The line runs through the middle of the paper, so with no `where` it takes every layer.
 */
export function buildInHalf() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Corner to corner: the bottom corner up onto the top corner, on the horizontal diagonal.
  F.step({ diagram: 2, label: 'Fold in half to a triangle', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // In half again, the right half over the left: the line is the triangle's centre line.
  F.step({ diagram: 3, label: 'Fold in half again', duration: 0.8, pose: { s: 1.5, tx: 0.75, ty: -0.6 } }, (s) => {
    s.fold([0, 0], [0, 1], { side: [0.5, 0.2], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
