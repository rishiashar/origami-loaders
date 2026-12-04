import { Folder, type P2 } from 'origami-loaders';

/**
 * A pleat: a valley fold and a mountain fold side by side, so a strip of paper turns over and
 * the paper beyond it steps down and carries on the same way up. From pleat.ts, flattened.
 * The square [-1, 1]², coloured side toward you, seen from +z.
 *
 * Done the way a diagram draws it, in two plain folds: valley the bottom up, then fold the flap
 * back down on a line a little lower. The second fold names the flap with `where`, so it does
 * not also fold the layer under it.
 */
const VALLEY = -0.2;
const MOUNTAIN = -0.5;

export function buildPleat() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Valley fold the bottom up', duration: 0.8 }, (s) => {
    s.fold([-1, VALLEY], [1, VALLEY], { side: [0, -1], toward: 1 });
  });

  // The flap is the paper below the first crease on the sheet. It lies over y from VALLEY up to
  // 2·VALLEY + 1 now; folding it back down on y = 2·VALLEY − MOUNTAIN puts the second crease at MOUNTAIN on the sheet.
  const back = 2 * VALLEY - MOUNTAIN;
  F.step({ diagram: 3, label: 'Fold it back down', duration: 0.8 }, (s) => {
    s.fold([-1, back], [1, back], { where: (f) => f.sheet[1] < VALLEY, side: [0, 0.5], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
