import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * Opening wings. From plane.ts ("Open the wings") and crane.ts ("Spread the wings").
 * The square [-1, 1]², white side up (colourDown), seen from +z (ry 0).
 *
 * Real paper: fold the model in half, fold each wing down on its own side (the front wing toward
 * you, the back wing away), then open the wings out until they stand level.
 *
 * Opening is not a new fold. It is the wing folds partly undone: keep the faces each wing fold
 * returned, and in the opening step attach them to a hinge on the same line, same side point,
 * the opposite `toward`, by less than 180 degrees (here 90: the wings stand square to the body).
 * The wings end tilted, which is right for a finished pose: no fold comes after it.
 */
const KEEL = 0.4;                                     // how deep the body is below the wing creases
const WING: [P2, P2] = [[-KEEL, -1], [-KEEL, 1]];     // the wing crease, parallel to the fold
const OUT: P2 = [-1, 0];                              // a point on the wings
const BEAT = 28;                                      // degrees each wing swings either side of rest

export function buildWings() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The right half goes behind the left. The fold, x = 0, is the keel, on the right.
  // The sheet's left half (sheet x < 0) is the layer nearer you.
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { tx: 0.5 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0], toward: -1 });
  });

  // One line, two flaps, two directions: each wing names its own layer with `where`.
  let front: Face[] = [], back: Face[] = [];
  F.step({ diagram: 3, label: 'Fold the wings down', duration: 1.0, pose: { tx: 0.2 } }, (s) => {
    front = s.fold(...WING, { where: (f) => f.sheet[0] < 0, side: OUT, toward: 1, at: [0, 0.65] });
    back = s.fold(...WING, { where: (f) => f.sheet[0] > 0, side: OUT, toward: -1, at: [0.35, 1] });
  });

  // Each wing turns back the way it came (the opposite toward), 90 of its 180 degrees. Both open at
  // once, and the view turns (ry 90) to look down on the wings from above the keel, as on plane.ts.
  F.step({ diagram: 4, label: 'Open the wings', duration: 1.3, ease: 'inOut', pose: { ry: 90, rx: -30, tx: 0, s: 1.1 } }, (s) => {
    s.attach(front, s.hinge(...WING, OUT, -1, 90, { ease: 'inOut' }));
    s.attach(back, s.hinge(...WING, OUT, 1, 90, { ease: 'inOut' }));
  });

  // The wings stand free now, 90 degrees from the body on either side, so they have room to beat
  // both ways: ease 'flap' swings past rest in both directions and ends where it began. crane.ts beats
  // its wings with the same ease, through rot, and holds each upstroke past the spread to under 2°.
  F.step({ diagram: 4, label: 'Beat the wings', duration: 1.2, ease: 'linear' }, (s) => {
    s.attach(front, s.hinge(...WING, OUT, 1, BEAT, { ease: 'flap' }));
    s.attach(back, s.hinge(...WING, OUT, -1, BEAT, { ease: 'flap' }));
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
