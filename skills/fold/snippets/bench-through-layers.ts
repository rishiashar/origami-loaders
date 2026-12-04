import { Folder } from 'origami-loaders';

/**
 * The fix for a TEAR: a fold that runs through every layer joined where it crosses.
 * The square [-1, 1]², coloured side toward you.
 *
 * After "Fold the bottom up" the top half has two layers, joined along the crease at y = 0.
 * Folding only the front layer over (where: (f) => !f.up) tears that crease. With no `where`
 * the fold takes both layers, as your hand does on real paper.
 */
export function buildBenchThroughLayers() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  F.step({ diagram: 2, label: 'Fold the bottom up', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });
  // Both layers, so the crease at y = 0 folds with them.
  F.step({ diagram: 3, label: 'Fold the right side over', duration: 0.8, pose: { s: 1.3, tx: 0.65, ty: -0.3 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 });
  });
  F.step({ diagram: 3, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
