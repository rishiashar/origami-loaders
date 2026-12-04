import { Folder } from 'origami-loaders';

/**
 * A valley fold: the paper comes up toward you and the crease sinks into a valley.
 * The square [-1, 1]², coloured side toward you. The view is not turned over (ry 0),
 * so the viewer looks down from +z and "toward you" is toward: 1.
 */
export function buildValley() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Fold the bottom edge up to the middle: the crease is y = -0.5, the bottom edge lands on y = 0.
  F.step({ diagram: 2, label: 'Valley fold the bottom edge up', duration: 0.8 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
