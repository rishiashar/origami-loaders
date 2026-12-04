import { Folder, within, intersect, type Filter, type P2, type Pose } from 'origami-loaders';

/**
 * The traditional origami fish: a triangle with a pleated lower fin, a tail folded from one wing and a
 * head folded from the other. Sequence and pictures: https://origami.me/fish/ (credited there as
 * "Traditional design"; diagrams by Kelly Tan). Eight diagram steps, all folded here, in order.
 * When finished it flicks its tail, bobs, and swims off to the left.
 *
 * Sheet coordinates: the diamond with corners (0, ±1) and (±1, 0), white side up (colourDown).
 * The top corner (0, 1) folds down onto the bottom corner; the top layer's tip becomes the dorsal fin
 * that sticks up above the back. The bottom corner (0, -1) is folded up and back down (a pleat) and
 * becomes the lower fin. The left corner (-1, 0) and the wing around it become the tail; the right
 * corner (1, 0) and its wing become the head. The model is turned over at step 7, so the finished fish
 * shows the sheet's outside (colour) everywhere, head on the left as in the diagram.
 *
 * Measured, not exact ("no exact reference point" in the diagram): the step-2 line, the pleat of
 * step 4, and the tail lines of steps 5 and 6; each constant says what it was measured from. Step 3 and
 * step 8 are exact (an edge onto a line; a corner onto a corner).
 *
 * Departures from the diagram: none in the folds. The diagram's step 8 picture is not to scale (its
 * finished head looks larger); the model follows the step's own rule, corner onto corner. The show
 * after step 8 (tail flick, bob, swim away) is not in the diagram.
 */

/** Step 2: the top layer's corner folds up on this line. Measured off diagrams 2 and 3: 0.39 to 0.405 of the triangle's height below its top edge. */
const FLAP_Y = -0.4;
/** Where the step-2 line meets the triangle's left edge: the pivot of the step-3 fold. */
const A: P2 = [-1 - FLAP_Y, FLAP_Y];
/** Step 3 brings the lower-left edge (45° down) onto the step-2 line: the crease bisects them, 22.5° below horizontal. */
const T3 = Math.tan(Math.PI / 8);
const A2: P2 = [A[0] + 1, A[1] - T3];
/** Where the step-3 crease meets the triangle's lower-right edge (x - y = 1). */
const C: P2 = intersect(A, A2, [0, -1], [1, 0])!;
/** Step 4: the flap folds back down on a line parallel to the step-3 crease. It meets the step-2 line this far from A, measured off diagrams 4 and 5 (0.19 to 0.20). */
const PLEAT = 0.2;
const F4: P2 = [A[0] + PLEAT, FLAP_Y];
const F4b: P2 = [F4[0] + 1, F4[1] - T3];
/**
 * Step 5, the tail: "no exact reference point". The line runs from the top edge down to the step-3
 * crease. Measured off diagram 5 (dashed line) and diagram 6 (the folded flap's corners), both at
 * x = -0.553 to -0.558 on the top edge and x = -0.39 to -0.40 where it meets the step-3 crease.
 */
const T5a: P2 = [-0.555, 0];
const T5b: P2 = [-0.393, A[1] - T3 * (-0.393 - A[0])];
/**
 * Step 6, the tail fin: "no exact reference point". The line runs from the top of the step-5 crease
 * across the tail to its right edge, met at (-0.269, -0.177) in diagram 6. The tip lands at
 * (-0.63, -0.43), as diagram 7 shows it (-0.64, -0.43).
 */
const T6b: P2 = [-0.269, -0.177];

/** How far the tail flicks, in degrees. */
const WAG = 50;
/** A bob up and down with a slight nose-down roll, out and back. */
const swim = (u: number): Partial<Pose> => ({
  ty: 0.06 * Math.sin(u * Math.PI * 2),
  rz: 4 * Math.sin(u * Math.PI * 2),
});

function buildFishModel() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Viewer on +z. Top corner down onto the bottom corner.
  F.step({ diagram: 1, label: 'Fold in half diagonally', duration: 0.9, pose: { ty: 0.4 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  // The top layer is the sheet's top half (sheet y > 0), lying mirrored at model (x, -y).
  F.step({ diagram: 2, label: 'Fold the corner up', duration: 0.9 }, (s) => {
    s.fold([-1, FLAP_Y], [1, FLAP_Y], { where: (f) => f.sheet[1] > 0, side: [0, -1], toward: 1 });
  });

  // The back layer (sheet y < 0) lies where it started. Its lower-left edge comes up onto the step-2 line.
  let flap3: Filter = () => false;
  F.step({ diagram: 3, label: 'Fold the left edge to the fold', duration: 0.9, pose: { s: 1.2, ty: 0.5 } }, (s) => {
    flap3 = within(s.fold(A, A2, { where: (f) => f.sheet[1] < 0, side: [0, -0.97], toward: 1 }));
  });

  // The flap lies on the front, coloured side toward you. Its tip end folds back down over its own base: a pleat.
  let pleat: Filter = () => false;
  F.step({ diagram: 4, label: 'Fold the flap back down', duration: 0.9 }, (s) => {
    pleat = within(s.fold(F4, F4b, { where: flap3, side: [C[0] - 0.03, FLAP_Y - 0.03], toward: 1 }));
  });

  // Every layer left of the line folds over to the right, toward you: the wing's two layers, the
  // corner of the step-2 flap and the corner of the step-3 strip that lie there.
  let tail: Filter = () => false;
  F.step({ diagram: 5, label: 'Fold the flap to the right', duration: 1.0, pose: { s: 1.35, tx: -0.25, ty: 0.55 } }, (s) => {
    tail = within(s.fold(T5a, T5b, { side: [-0.9, -0.05], toward: 1 }));
  });

  // The tail's upper end (with its tip, the wing's corner) folds back to the left, toward you.
  F.step({ diagram: 6, label: 'Fold the flap to the left', duration: 0.9 }, (s) => {
    s.fold(T5a, T6b, { where: tail, side: [-0.25, 0.2], toward: 1 });
  });

  F.step({ diagram: 7, label: 'Turn the model over', duration: 1.1, pose: { ry: 180, s: 1.45, tx: 0.25, ty: 0.55 } });

  // Viewer now on -z: toward you is toward: -1. Seen from here model +x is on the left: the right
  // wing (sheet corner (1, 0)) is the head. Its corner comes down onto the lowest corner of the
  // body outline, C, where the step-3 crease meets the edge. Both lie on the edge x - y = 1, so the
  // line is their perpendicular bisector, x + y = C[0], at 45°.
  F.step({ diagram: 8, label: 'Fold down the head', duration: 1.0, pose: { s: 1.62, tx: 0, ty: 0.53 } }, (s) => {
    s.fold([C[0], 0], [C[0] + 1, -1], { side: [0.9, -0.03], toward: -1 });
  });

  // The show. The tail lies on the body's +z side (behind, from here), so it flicks away from you
  // about its own step-5 crease, carrying the fin; then the fish swims a little bob.
  F.step({ diagram: 8, label: 'Flick the tail', duration: 1.0, ease: 'linear' }, (s) => {
    s.attach(s.select(tail), s.hinge(T5a, T5b, [-0.3, -0.2], 1, WAG, { ease: 'breathe' }));
  });
  F.step({ diagram: 8, label: 'Swim', duration: 1.6, ease: 'linear', path: swim });
  F.step({ diagram: 8, label: 'Swim away', duration: 0.9, phase: 'outro', ease: 'in', pose: { tx: -1.6, o: 0 }, arc: { ty: 0.08 } });
  return F.compile({ colourDown: true });
}

export function buildFish() {
  return buildFishModel();
}
