import { Folder, type P2 } from 'origami-loaders';

/**
 * A mountain fold on a model that is folded in half: both layers go behind together.
 * From whale.ts (the tail). On a model folded in half, "mountain fold" means the whole thickness
 * folds away from you as one. It is a plain fold through every layer, not a reverse fold.
 *
 * The square as a diamond, corners (0, ±1) and (±1, 0), seen from +z (ry 0), white side up (colourDown).
 * Fold it in half (left half over the right) and turn it on its side with rz -90: the fold, x = 0, is the
 * top edge on screen and model +x points down. Then mountain fold the bottom point (0, -1) behind, so it
 * stands up past the top edge, as the whale's tail does.
 */
const TIP_AT = -0.45;                 // where the crease crosses the folded edge (x = 0)
const TIP_DIR = 150;                  // which way the point ends, degrees from +x toward +y: past the back (x < 0)
/** The crease halves the angle between where the point lies now (270°, straight down) and where it ends. */
const a = (((270 + TIP_DIR) / 2) * Math.PI) / 180;
const CREASE: [P2, P2] = [[0, TIP_AT], [Math.cos(a), TIP_AT + Math.sin(a)]];

export function buildMountainInHalf() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The left half comes over onto the right half. The fold, x = 0, is now the model's back, on top.
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: -90, s: 1.3, ty: 0.3 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [-0.5, 0], toward: 1 });
  });

  // No `where`: the line meets both layers of the point, and both must turn, because they are one
  // sheet joined along the folded edge. toward: -1 is away from the viewer: behind.
  F.step({ diagram: 3, label: 'Mountain fold the point behind', duration: 0.9, ease: 'inOut' }, (s) => {
    s.fold(...CREASE, { side: [0, -1], toward: -1 });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
