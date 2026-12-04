import { Folder } from 'origami-loaders';

/**
 * A mountain fold: the paper goes away from you, behind, and the crease stands up as a ridge.
 * The square [-1, 1]², coloured side toward you, seen from +z (ry 0), so "away" is toward: -1.
 */
export function buildMountain() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The same line as a valley fold; only the direction differs.
  F.step({ diagram: 2, label: 'Mountain fold the bottom edge behind', duration: 0.8 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: -1 });
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
