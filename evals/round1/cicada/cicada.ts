import { Folder, type P2, type Filter } from 'origami-loaders';

/**
 * Cicada: work in progress (header filled in at the finish).
 */

/** Step 3: the wing crease runs from the side corner to the centre line at this height. Measured. */
const WING_C = 0.43;
/** Step 4: the front layer's top corner folds down along this line. Measured. */
const FRONT_TIP = 0.678;
/** Step 5: the back layer's top corner folds down along this line. Measured. */
const BACK_TIP = 0.73;
/** Step 6: the collar line. Measured. */
const COLLAR = BACK_TIP - 0.11;
/** Step 7: the left mountain fold, through these two points (the right one is mirrored). Measured. */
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
