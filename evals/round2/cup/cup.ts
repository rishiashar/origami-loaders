import { Folder, intersect, type Filter, type P2, type Pose } from 'origami-loaders';

/**
 * The traditional origami cup: a triangle whose two corners fold across each other, with the two top
 * flaps folded down over the front and behind. When it is finished it is lifted as if to drink, tilts
 * toward the lips and is set down.
 *
 * Source: origami.me, "How to Make an Easy Origami Cup", https://origami.me/cup/
 * Credit on the page: "Traditional design. Diagrams: Kelly Tan. Tutorial: Origami.me."
 *
 * Sheet coordinates: the diamond with corners (0, ±1) and (±1, 0), white side up (colourDown), seen
 * from +z the whole time, so a valley fold is toward: 1. The bottom corner (0, -1) becomes the front
 * top flap, which folds down as the white V on the cup's face. The top corner (0, 1) becomes the back
 * flap, folded behind. The left and right corners (∓1, 0) cross over each other to become the cup's
 * patterned sides, with the right one in front. The cup's bottom edge is the middle of the sheet's
 * diagonal, from (-0.172, 0) to (0.172, 0). Its rim is the line y = 2 − √2.
 *
 * Followed: steps 1, 3, 4, 5 and 6, in the diagram's order, one engine step each.
 * Left out: step 2, a pinch. It only marks a point on the right edge and the paper goes back flat, so
 * it is not a motion here (folds.md): PINCH is that point, worked out exactly. Step 7, "open the cup
 * and press the bottom", opens the paper into 3D. The engine folds flat paper only, so the model
 * stops at the flat cup, which is the diagram's own picture for step 7.
 * Measured: nothing. Every line is exact: the pinch halves a 45° corner, and steps 3 and 4 each lay a
 * point onto a point. The diagram draws the white V's point a little above the place where the two
 * corner flaps cross; on paper (and here) it lands exactly there.
 */

const LEFT: P2 = [-1, 0];
const RIGHT: P2 = [1, 0];
const TOP: P2 = [0, 1];

/** Where the line through `from` and `to`'s midpoint, square to them, runs: the crease that lays `from` on `to`. */
const creaseOnto = (from: P2, to: P2): [P2, P2] => {
  const mid: P2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return [mid, [mid[0] - (to[1] - from[1]), mid[1] + (to[0] - from[0])]];
};

/**
 * Step 2's pinch: the top layer's left edge folded onto the bottom edge halves the triangle's 45° left
 * corner. Where that line meets the right edge is the mark. Exact: (√2 − 1, 2 − √2).
 */
const BISECT: P2 = [LEFT[0] + Math.cos(Math.PI / 8), Math.sin(Math.PI / 8)];
const PINCH = intersect(RIGHT, TOP, LEFT, BISECT)!;
/** Where the left corner lies after step 3: the pinch mirrored across the centre line, at the same height. */
const LEFT_CORNER: P2 = [-PINCH[0], PINCH[1]];
/** The cup's rim: both corner flaps end with their top edge level at the pinch's height, 2 − √2. */
const RIM = PINCH[1];

/** The two top flaps above the rim: the front one is the sheet's bottom half, folded up in step 1. */
const front: Filter = (f) => f.sheet[1] < 0;
const back: Filter = (f) => f.sheet[1] > 0;

/** Lifted as if to drink: up a little, a tilt toward the lips, and set down again. */
const sip = (u: number): Partial<Pose> => {
  const up = Math.sin(u * Math.PI);
  return { ty: 0.12 * up, rz: -7 * Math.sin(u * Math.PI) ** 2 * Math.sin(u * Math.PI * 2 + 0.6) };
};

export function buildCup() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Seen from +z, white side up (colourDown): a valley fold is toward: 1.
  // The bottom corner comes up to the top. The sheet's bottom half (sheet y < 0) is the front layer from here on.
  F.step({ diagram: 1, label: 'Fold in half to a triangle', duration: 0.8, pose: { s: 1.3, ty: -0.6 } }, (s) => {
    s.fold(LEFT, RIGHT, { side: [0, -1], toward: 1 });
  });

  // Step 2 is a pinch: a mark, not a motion (folds.md). PINCH above is the point it marks.

  // Both layers of the left corner go across together, toward you, and land on the pinch. The flap's
  // top edge (the sheet's left edges) ends level at the height of the pinch.
  F.step({ diagram: 3, label: 'Fold the left corner to the pinch', duration: 0.9, pose: { s: 1.4, tx: -0.35, ty: -0.55 } }, (s) => {
    s.fold(...creaseOnto(LEFT, PINCH), { side: LEFT, toward: 1 });
  });

  // The right corner (both layers) comes across toward you onto the left corner, over the left flap.
  // The left flap's right point lies exactly on this line; a face that only touches it is not cut.
  F.step({ diagram: 4, label: 'Fold the right corner to the left corner', duration: 0.9, pose: { s: 1.8, tx: 0, ty: -0.55 } }, (s) => {
    s.fold(...creaseOnto(RIGHT, LEFT_CORNER), { side: RIGHT, toward: 1 });
  });

  // The front flap's point comes down toward you along the rim, white side out. Its point lands where
  // the two corner flaps cross, and its sides lie along their edges.
  F.step({ diagram: 5, label: 'Fold the front flap down', duration: 0.8 }, (s) => {
    s.fold([-1, RIM], [1, RIM], { where: front, side: TOP, toward: 1 });
  });

  // The back flap's point goes behind, away from you, along the same rim. The cup is two layers of
  // corner flaps in front, the white V, and the two top flaps folded down front and back.
  F.step({ diagram: 6, label: 'Fold the back flap behind', duration: 0.8, pose: { s: 2.6, ty: -0.69 } }, (s) => {
    s.fold([-1, RIM], [1, RIM], { where: back, side: TOP, toward: -1 });
  });

  // Step 7 opens the cup into 3D: the engine folds flat paper only, so the model stops flat here.
  F.step({ diagram: 6, label: 'Lift the cup', duration: 2.6, ease: 'linear', path: sip });
  F.step({ diagram: 6, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: -0.3, o: 0 } });
  return F.compile({ colourDown: true });
}
