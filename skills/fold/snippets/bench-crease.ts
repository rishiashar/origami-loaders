import { Folder, type Face } from 'origami-loaders';

/**
 * The fix for a CANCEL: a crease (fold, then unfold) is two steps, not two hinges in one step.
 * The square [-1, 1]², coloured side toward you.
 *
 * The first step folds and keeps the faces it moved. The second turns those same faces back
 * about the same line, the other way (toward: -1).
 */
export function buildBenchCrease() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  let moved: Face[] = [];
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.6 }, (s) => {
    moved = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Unfold', duration: 0.4 }, (s) => {
    s.attach(moved, s.hinge([-1, 0], [1, 0], [0, -1], -1, 180));
  });
  F.step({ diagram: 3, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
