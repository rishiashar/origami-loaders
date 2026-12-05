import { Folder, intersect, type Filter, type P2 } from 'origami-loaders';

/**
 * A fold given by what lands where: "fold the corner to the dot on the far edge". The traditional cup.
 * This file is the cup itself, its first folds nearly complete, so the cup is not an unseen model to test
 * the skill with. Its diagram numbers are its own: they do not follow origami.me's cup.
 * The square as a diamond, corners (0, ±1) and (±1, 0), white side up (colourDown), seen from +z:
 * a fold toward you is toward: 1.
 *
 * Real paper: fold the bottom corner up to the top (a triangle). Fold the left corner across to the
 * right edge so that the flap's top edge lies level, then the right corner across the same way. Fold
 * the front top flap down over them, and the back top flap down behind.
 *
 * The diagram gives no angle for the side folds. It gives a landing point, and that fixes the crease:
 * every point of a crease is as far from where a point was as from where it lands. So the crease
 * runs through the middle of the two points, square to the line between them. creaseOnto() does it.
 */
const creaseOnto = (from: P2, to: P2): [P2, P2] => {
  const mid: P2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return [mid, [mid[0] - (to[1] - from[1]), mid[1] + (to[0] - from[0])]];
};

const LEFT: P2 = [-1, 0], RIGHT: P2 = [1, 0], TOP: P2 = [0, 1];
/** A point along the line that halves the 45° corner at `c`: 22.5° up from the bottom edge. */
const halfway = (c: P2): P2 => [c[0] - Math.sign(c[0]) * Math.cos(Math.PI / 8), Math.sin(Math.PI / 8)];
// Where each corner lands: on the far edge, where the line that halves the corner's own angle meets it.
const LEFT_LANDS = intersect(RIGHT, TOP, LEFT, halfway(LEFT))!;
const RIGHT_LANDS = intersect(LEFT, TOP, RIGHT, halfway(RIGHT))!;
const RIM = LEFT_LANDS[1];                            // both flaps end with their top edge at this height

export function buildToPoint() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The bottom corner moves toward you and lands on the top. What a fold moves toward you ends nearer
  // you than what stays: the sheet's bottom half (sheet y < 0) is the front layer from here on.
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.3, ty: -0.5 } }, (s) => {
    s.fold(LEFT, RIGHT, { side: [0, -1], toward: 1 });
  });

  // Each corner is two layers and the line crosses nothing else, so no `where`. The diagram draws the
  // two corners as two steps, and the second lands on the first.
  F.step({ diagram: 3, label: 'Fold the left corner across', duration: 0.8, pose: { s: 1.5, tx: -0.4, ty: -0.55 } }, (s) => {
    s.fold(...creaseOnto(LEFT, LEFT_LANDS), { side: LEFT, toward: 1 });
  });
  // The left flap's point now lies exactly on this line. A face that only touches the line is not cut
  // and stays with the side its middle is on.
  F.step({ diagram: 4, label: 'Fold the right corner across', duration: 0.8, pose: { s: 2.4, tx: 0, ty: -0.65 } }, (s) => {
    s.fold(...creaseOnto(RIGHT, RIGHT_LANDS), { side: RIGHT, toward: 1 });
  });

  // One line, two flaps, two directions: the front flap toward you, the back flap away. Each is one layer.
  const front: Filter = (f) => f.sheet[1] < 0;
  const back: Filter = (f) => f.sheet[1] > 0;
  F.step({ diagram: 5, label: 'Fold the top flaps down', duration: 0.9 }, (s) => {
    s.fold([-1, RIM], [1, RIM], { where: front, side: TOP, toward: 1, at: [0, 0.7] });
    s.fold([-1, RIM], [1, RIM], { where: back, side: TOP, toward: -1, at: [0.3, 1] });
  });

  F.step({ diagram: 5, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0, o: 0 } });
  return F.compile({ colourDown: true });
}
