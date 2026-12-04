import { Folder, type P2 } from 'origami-loaders';

/**
 * A fold that must carry the layers joined behind it. From fox.ts.
 * The square as a diamond, corners (0, ±1) and (±1, 0), seen from -z (ry 180): the white back faces you,
 * the coloured side is down, and a fold toward you is toward: -1.
 *
 * The top corner folds down (two layers, joined along the top edge), then the side corners fold
 * down to the bottom through both layers. Last, each of those corners folds back up as an ear.
 * The two ear lines cross in the middle, so each needs a `where` to keep it to its own side.
 * That `where` must name every layer of the ear: the front layer and the back layer are one
 * sheet, joined along the top edge, which the ear's line crosses. Fold one without the other
 * and the paper tears along that edge.
 */
const O: P2 = [0, 0];
const BOTTOM: P2 = [0, -1];
/** A quarter of the diamond, by where a point lies on the flat sheet: both layers of one side. */
const leftQ = (p: P2) => p[0] < -Math.abs(p[1]);
const rightQ = (p: P2) => p[0] > Math.abs(p[1]);
/** Each ear folds on a line from its flap's outer corner to a point on the centre line. */
const earLine = (σ: number): [P2, P2] => [[σ * 0.5, -0.5], [0, -0.3]];

export function buildCarry() {
  const F = new Folder({ rx: -14, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the top corner down', duration: 0.7 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: -1 });
  });

  // No `where`: these lines meet only their own corner, and they take both layers there.
  // No `at` either: each flap is two layers thick. Its layers trade places over the whole step, so a fold
  // on part of the step turns the flap over with its layers still in the old order and shows its white
  // inside. The two flaps land side by side, not on each other, so they can move together.
  F.step({ diagram: 3, label: 'Fold the corners to the bottom', duration: 0.9, pose: { s: 1.4, ty: 0.25 } }, (s) => {
    s.fold(O, [-0.5, -0.5], { side: [-1, 0], toward: -1 });
    s.fold(O, [0.5, -0.5], { side: [1, 0], toward: -1 });
  });

  // leftQ is the whole left quarter of the sheet: above y = 0 (the back layer) and below (the front).
  // Writing `leftQ(f.sheet) && f.sheet[1] < 0` (the front layer only) tears the top edge.
  F.step({ diagram: 4, label: 'Fold the ears up', duration: 1.0, pose: { s: 1.55, ty: 0.2 } }, (s) => {
    s.fold(...earLine(-1), { where: (f) => leftQ(f.sheet), side: BOTTOM, toward: -1 });
    s.fold(...earLine(1), { where: (f) => rightQ(f.sheet), side: BOTTOM, toward: -1 });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
