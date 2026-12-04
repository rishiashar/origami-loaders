import { Folder, type P2, type Filter } from 'origami-loaders';

/**
 * Cicada (semi), traditional. Seven folds: a triangle, its side corners up to the top, the flap tips
 * down and out as wings, the two layers of the top corner down one after the other so a white V with a
 * coloured point shows, the top edge down as the head, and the sides behind. When finished it buzzes:
 * a quick shiver of the whole model (a path on the pose, no paper moves).
 *
 * Source: origami.me, "Traditional Origami Cicada", https://origami.me/cicada/
 * Credit on the page: "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."
 * Followed: steps 1 to 7, in order. Step 7 (both sides behind) is two engine steps, left then right,
 * as the page's own tip says to fold it. Folded as one step with two overlapping hands, the engine
 * stacked the right side's folded-back front layer level with the face in front of it, and a white
 * strip showed through on the right only; the check did not report it.
 *
 * Measured off the diagrams (the text gives no reference for any of them): WING_C (step 3), FRONT_TIP
 * (step 4), BACK_TIP and COLLAR (steps 6 and 7, see below), SIDE_A and SIDE_B (step 7). Step 1 and 2
 * are exact (diagonal, corners to the top corner).
 * One departure: step 5's dashed line sits at 0.755, but the pictures of steps 6, 7 and the finished
 * model all put the coloured point at 0.46, which needs the line at 0.73. The two cannot both hold;
 * the result pictures win, because the colour change is what the step is for. COLLAR keeps the head
 * band's measured height (0.11) below that edge, so it sits at 0.62, not the drawn 0.645.
 *
 * Sheet coordinates: a diamond, corners (0, ±1) and (±1, 0), white side up (colourDown). Step 1 folds the
 * bottom half up onto the top half: that bottom half is the front layer, whose tip becomes the white V,
 * and the top half the back layer, whose tip becomes the coloured point and whose top edge the head
 * band. The left and right corners (±1, 0) become the wing tips. The viewer stays on +z throughout.
 */

/** Step 3: the wing crease runs from the side corner (-0.5, 0.5) to the centre line at this height.
 *  Measured on step 3 (500 px): dashed line through (33, 233) and (140, 248), centre at x 250, half-diagonal 215 px. */
const WING_C = 0.43;
/** Step 4: the front layer's top corner folds down along this line. Measured on step 4: dashed y = 152 px,
 *  centre y = 225, apex y = 20. Its tip lands at 0.356, the circle drawn on the centre line. */
const FRONT_TIP = 0.678;
/** Step 5: the back layer's top corner folds down along this line, so its tip lands at 0.46: measured on
 *  steps 6 (tip at 185 px, top edge 49.5, 458 px a unit) and 7 (tip 173.5, top 102, 389 px a unit). Step 5's own
 *  dashed line measures 0.755; see the header. */
const BACK_TIP = 0.73;
/** Step 6: the head band, 0.11 deep (steps 6 and 7 both measure 0.11 from the top edge to the line). */
const COLLAR = BACK_TIP - 0.11;
/** Step 7: the left mountain fold through these two points (the right is mirrored). Measured on step 7:
 *  the dash-dot line crosses rows 158, 200 and 250 at x 164, 149.5 and 132.5; centre x 249.5, 389 px a unit. */
const SIDE_A: P2 = [-0.219, 0.5];
const SIDE_B: P2 = [-0.3, 0.264];

type Part = 'body' | 'leftFlap' | 'rightFlap';
/** Which part of the paper a sheet point is after step 2. */
function part([x, y]: P2): Part {
  const q: P2 = [x, Math.abs(y)]; // after step 1 the bottom half lies on the top half
  if (q[0] < 0 && q[1] < -q[0]) return 'leftFlap';
  if (q[0] > 0 && q[1] < q[0]) return 'rightFlap';
  return 'body';
}
/** The layer of the step-1 triangle nearer the viewer: the bottom half of the sheet. */
const isFront: Filter = (f) => f.sheet[1] < 0;

/** A shiver: six fast turns in the plane, swelling and fading, and a small lift. */
const buzz = (u: number) => ({ rz: 3 * Math.sin(2 * Math.PI * 7 * u) * Math.sin(Math.PI * u), ty: 0.05 * Math.sin(Math.PI * u) });

export function buildCicada() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 1, label: 'Fold the bottom corner up', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Fold the side corners up to the top', duration: 1.0, pose: { s: 1.8, ty: -0.9 } }, (s) => {
    s.fold([0, 0], [-0.5, 0.5], { side: [-0.9, 0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, 0.5], { side: [0.9, 0.05], toward: 1, at: [0.3, 1] });
  });

  F.step({ diagram: 3, label: 'Fold the flap tips down for wings', duration: 1.0 }, (s) => {
    s.fold([-0.5, 0.5], [0, WING_C], { where: (f) => part(f.sheet) === 'leftFlap', side: [-0.05, 0.95], toward: 1, at: [0, 0.7] });
    s.fold([0.5, 0.5], [0, WING_C], { where: (f) => part(f.sheet) === 'rightFlap', side: [0.05, 0.95], toward: 1, at: [0.3, 1] });
  });

  F.step({ diagram: 4, label: 'Fold the front layer tip down', duration: 0.8 }, (s) => {
    s.fold([-1, FRONT_TIP], [1, FRONT_TIP], { where: (f) => part(f.sheet) === 'body' && isFront(f), side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 5, label: 'Fold the back layer tip down', duration: 0.8 }, (s) => {
    s.fold([-1, BACK_TIP], [1, BACK_TIP], { where: (f) => part(f.sheet) === 'body' && !isFront(f), side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 6, label: 'Fold the top edge down', duration: 0.9 }, (s) => {
    s.fold([-1, COLLAR], [1, COLLAR], { side: [0, 1], toward: 1 });
  });

  // Mountain folds: the viewer is still on +z, so behind is toward -1. Every layer goes together.
  F.step({ diagram: 7, label: 'Fold the left side behind', duration: 0.9, pose: { s: 2.4, ty: -0.58 } }, (s) => {
    s.fold(SIDE_A, SIDE_B, { side: [-0.6, 0.4], toward: -1 });
  });
  F.step({ diagram: 7, label: 'Fold the right side behind', duration: 0.9, pose: { s: 2.9, ty: -0.7 } }, (s) => {
    s.fold([-SIDE_A[0], SIDE_A[1]], [-SIDE_B[0], SIDE_B[1]], { side: [0.6, 0.4], toward: -1 });
  });

  // Its show: the cicada buzzes, a quick shiver of the whole model that dies away.
  F.step({ diagram: 7, label: 'Buzz', duration: 1.4, ease: 'linear', path: buzz });
  F.step({ diagram: 7, label: 'Rest', duration: 0.8 });
  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
