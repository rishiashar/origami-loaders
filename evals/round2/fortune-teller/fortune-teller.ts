import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * The fortune teller (cootie catcher, salt cellar). WORK IN PROGRESS header: completed in Phase 5.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], white side up (colourDown), seen from +z.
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

  F.step({ diagram: 4, label: 'Finished', duration: 1.0 });
  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
