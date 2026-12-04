import { Folder, type Face, type P2, type Pose } from 'origami-loaders';

/**
 * The fortune teller (cootie catcher, salt cellar): a square blintzed twice, creased, and folded in
 * half. A traditional model.
 *
 * Source: origami.me, "How to Make a Fortune Teller: Step-by-Step Instructions",
 * https://origami.me/fortune-teller/
 * Credit on the page: "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."
 *
 * Followed: steps 1 to 10, in the diagram's order. Every fold line is exact (corners to the centre,
 * folds in half); nothing is measured.
 * - Step 3 and step 6 each fold all four corners in one engine step, as two hands (opposite corners
 *   paired, overlapping `at`).
 * - Step 5 (write the fortunes) folds nothing: left out. Steps 7 and 8 (write numbers, draw
 *   pictures) are kept only as their turn-overs. Nothing is drawn on the paper.
 * - Step 9 ("fold in half diagonally and vertically, then unfold") is three creases, each a fold and
 *   an unfold: six engine steps, in the order the arrows are drawn (thick diagonal, thin diagonal,
 *   side to side). All three are valleys seen from the numbers side, as the drawing and photo 9 show
 *   (the pictures stay outside).
 * - Step 11 (lift the flaps, slide the fingers in, so the model opens into its four-pointed 3D
 *   shape) is NOT folded: the engine cannot open a model into 3D (no inflate, and the four pockets
 *   opening is a collapse along the step 9 creases the engine has no motion for). The model ends
 *   flat, folded in half, as in the drawing of step 11 before the fingers go in. Its show is a small
 *   rocking of the whole model on the pose, not a fake opening.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], white side up (`colourDown`), seen from +z.
 * The four sheet corners (±1, ±1) are blintzed to the centre in step 3 and become the four square
 * flaps of the pictures side. The corners of the diamond that leaves, (0, ±1) and (±1, 0) in model
 * space (the midpoints of the sheet's edges), go to the centre in step 6 and become the eight
 * number triangles. After step 10 the model is the rectangle x in [-0.5, 0.5], y in [0, 0.5]:
 * the pictures (step 3 flaps) face out on both sides, the numbers are inside.
 *
 * Which side faces the viewer: +z from the start, -z after step 4, +z after step 7, -z after step 8
 * to the end. A valley fold is toward: 1 when +z faces the viewer, toward: -1 when -z does.
 */

/** A crease: the line, and a point on the part that moves. */
type Crease = { line: [P2, P2]; side: P2 };

/** Step 1: the diagonal from top left to bottom right; the top-right corner comes down onto the bottom-left. */
const DIAG1: Crease = { line: [[-1, 1], [1, -1]], side: [1, 1] };
/** Step 2: the other diagonal; the top-left corner comes onto the bottom-right. */
const DIAG2: Crease = { line: [[-1, -1], [1, 1]], side: [-1, 1] };

/**
 * Step 3: the blintz. Each corner lands on the centre (0, 0), so its crease joins the midpoints
 * of the two edges beside it. Exact. Listed in the order of two hands: opposite corners together.
 */
const BLINTZ: Crease[] = [
  { line: [[0, 1], [1, 0]], side: [1, 1] },
  { line: [[0, -1], [-1, 0]], side: [-1, -1] },
  { line: [[1, 0], [0, -1]], side: [1, -1] },
  { line: [[-1, 0], [0, 1]], side: [-1, 1] },
];

/**
 * Step 6: the blintz again, on the smaller square (the diamond with corners (0, ±1), (±1, 0)).
 * Each corner lands on the centre, so each crease joins the midpoints of the diamond's edges
 * beside it: y = ±0.5 and x = ±0.5. Exact. Each line folds every layer at its corner.
 */
const BLINTZ2: Crease[] = [
  { line: [[-1, 0.5], [1, 0.5]], side: [0, 1] },
  { line: [[-1, -0.5], [1, -0.5]], side: [0, -1] },
  { line: [[0.5, -1], [0.5, 1]], side: [1, 0] },
  { line: [[-0.5, -1], [-0.5, 1]], side: [-1, 0] },
];

/**
 * Step 9: three creases through the whole model, valleys seen from the numbers side (-z).
 * Seen from -z, model +x is on the screen's left, so the diagram's screen directions are mirrored.
 * The diagram's thick arrow (bottom-right corner up to top-left) folds about model y = -x, moving
 * model (-0.5, -0.5); the thin one (top-right corner down to bottom-left) about y = x, moving
 * (-0.5, 0.5); the top arrow (right half onto the left) about x = 0, moving the model -x half.
 */
const CREASES9: { label: string; crease: Crease }[] = [
  { label: 'Crease one diagonal', crease: { line: [[-0.5, 0.5], [0.5, -0.5]], side: [-0.5, -0.5] } },
  { label: 'Crease the other diagonal', crease: { line: [[-0.5, -0.5], [0.5, 0.5]], side: [-0.5, 0.5] } },
  { label: 'Crease side to side', crease: { line: [[0, -0.5], [0, 0.5]], side: [-0.3, 0] } },
];

/** The show: the folded model rocks side to side twice, as if held up to play. 0 at both ends. */
const rock = (u: number): Partial<Pose> => ({
  rz: 4 * Math.sin(u * Math.PI * 4),
  ty: 0.03 * Math.sin(u * Math.PI * 2),
});

export function buildFortuneTeller() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Seen from +z, white side up: a valley fold is toward: 1.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half diagonally', duration: 0.7 }, (s) => {
    moved = s.fold(...DIAG1.line, { side: DIAG1.side, toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold the diagonal', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...DIAG1.line, DIAG1.side, -1, 180, { ease: 'inOut' }));
  });

  F.step({ diagram: 2, label: 'Fold in half the other way', duration: 0.7 }, (s) => {
    moved = s.fold(...DIAG2.line, { side: DIAG2.side, toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 2, label: 'Unfold the other diagonal', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...DIAG2.line, DIAG2.side, -1, 180, { ease: 'inOut' }));
  });

  // Four corners in one step, as the diagram draws it: two hands, a pair of opposite corners each half.
  const HANDS: [number, number][] = [[0, 0.45], [0.1, 0.55], [0.45, 0.9], [0.55, 1]];
  F.step({ diagram: 3, label: 'Fold the four corners to the centre', duration: 1.4, pose: { s: 1.15 } }, (s) => {
    BLINTZ.forEach((c, i) => s.fold(...c.line, { side: c.side, toward: 1, at: HANDS[i] }));
  });

  // Turn over. Seen from -z now: a valley fold is toward: -1, and model +x is on the left of the screen.
  F.step({ diagram: 4, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Diagram step 5 (write the fortunes on the back) folds nothing: left out.

  F.step({ diagram: 6, label: 'Fold the corners to the centre again', duration: 1.4, pose: { s: 1.8 } }, (s) => {
    BLINTZ2.forEach((c, i) => s.fold(...c.line, { side: c.side, toward: -1, at: HANDS[i] }));
  });

  // Diagram steps 7 and 8 write on the paper (numbers, then pictures) and each turns the model over.
  // Seen from +z after step 7 (the four squares), from -z again after step 8 (the eight triangles).
  F.step({ diagram: 7, label: 'Turn over to the squares', duration: 0.8, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
  F.step({ diagram: 8, label: 'Turn back to the triangles', duration: 0.8, ease: 'inOut', pose: { ry: 540 }, arc: { tz: 0.3 } });

  for (const { label, crease } of CREASES9) {
    F.step({ diagram: 9, label, duration: 0.7 }, (s) => {
      moved = s.fold(...crease.line, { side: crease.side, toward: -1, at: [0.06, 1] });
    });
    F.step({ diagram: 9, label: label.replace('Crease', 'Unfold'), duration: 0.45, ease: 'inOut' }, (s) => {
      s.attach(moved, s.hinge(...crease.line, crease.side, 1, 180, { ease: 'inOut' }));
    });
  }

  // Step 10: the bottom half comes up onto the top, toward the viewer (-z): the numbers go inside,
  // the pictures face out. The whole stack folds, so no `where`.
  F.step({ diagram: 10, label: 'Fold in half, bottom to top', duration: 0.9, pose: { s: 2.2, ty: -0.48 } }, (s) => {
    s.fold([-0.5, 0], [0.5, 0], { side: [0, -0.3], toward: -1 });
  });

  // Step 11 (open it out over the fingers) is 3D: the engine cannot. The model's own show instead.
  F.step({ diagram: 11, label: 'Ready to play', duration: 1.6, ease: 'linear', path: rock });
  F.step({ diagram: 11, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
