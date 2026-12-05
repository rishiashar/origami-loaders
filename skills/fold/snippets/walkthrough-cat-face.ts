import { Folder, type P2, type Filter } from 'origami-loaders';

/**
 * Cat face, traditional: the finished model of reference/walkthrough.md. The cat face is taught here
 * in full, so it is not an unseen model to test the skill with.
 * Folded from origami.me/cat-face (8 steps): a triangle, its side corners down to the bottom, those
 * flaps up and out as ears, the top corner down, turned over, the bottom corner up as a white muzzle
 * with a coloured nose, the last corner up and tucked away.
 * When finished the ears twitch.
 *
 * Step 8 is a tuck (s.tuck): the corner rises toward the viewer and is drawn under the muzzle
 * wherever they overlap, for the whole step, so it slides inside rather than passing over it.
 *
 * Sheet coordinates: a diamond, corners (0, ±1) and (±1, 0), white side up. The top half folds down
 * onto the bottom half in step 1, so the face is the bottom half of the sheet seen from behind.
 */

/** Step 3: the ear crease, measured off diagram 4 (ear tip at (∓0.48, 0.01), crease meets the centre at y = -0.38). */
const EAR_C = -0.383;          // where the ear crease crosses the centre line
const EAR_E: P2 = [0.418, -0.582]; // where it leaves the flap's outer edge (right ear; left is mirrored)
/** Step 4: the top corner comes down to where the ears meet. */
const BROW = EAR_C / 2;
/** Step 6: the muzzle fold, diagram 6, so the white tip lands at -0.40. */
const MUZZLE = -0.7;
/** Step 7: the nose, diagram 7. */
const NOSE = -0.47;

type Part = 'base' | 'leftFlap' | 'rightFlap';
/** Which part of the paper a sheet point is after step 2: one of the flaps folded to the bottom, or the triangle behind. */
function part([x, y]: P2): Part {
  const q: P2 = [x, -Math.abs(y)]; // after step 1 the top half lies on the bottom half
  if (q[1] > q[0] && q[0] < 0) return 'leftFlap';
  if (q[1] > -q[0] && q[0] > 0) return 'rightFlap';
  return 'base';
}
/** Where a flap's sheet point lies after step 2 (each flap mirrored across its fold line). */
function afterTwo([x, y]: P2): P2 {
  const q: P2 = [x, -Math.abs(y)];
  const p = part([x, y]);
  return p === 'leftFlap' ? [q[1], q[0]] : p === 'rightFlap' ? [-q[1], -q[0]] : q;
}
/** The ear crease's height at x, on the centre side. */
const earLine = (x: number) => EAR_C + ((EAR_E[1] - EAR_C) / EAR_E[0]) * Math.abs(x);
const isEar: Filter = (f) => part(f.sheet) !== 'base' && afterTwo(f.sheet)[1] < earLine(afterTwo(f.sheet)[0]);
/** The layer the viewer sees after turning over: the half of the sheet that never moved. */
const isBack: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] < 0;
/** The half of the sheet folded down in step 1 (not counting the flaps). */
const isFront: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] > 0;
const isMuzzle: Filter = (f) => isBack(f) && f.sheet[1] < MUZZLE;

export function buildCatFace() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 1, label: 'Fold the top corner down', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Fold the side corners to the bottom', duration: 0.9, pose: { s: 1.5, ty: 0.6 } }, (s) => {
    s.fold([0, 0], [-0.5, -0.5], { side: [-0.9, -0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, -0.5], { side: [0.9, -0.05], toward: 1, at: [0.3, 1] });
  });

  F.step({ diagram: 3, label: 'Fold the flaps up for ears', duration: 0.9 }, (s) => {
    s.fold([0, EAR_C], [-EAR_E[0], EAR_E[1]], { where: (f) => part(f.sheet) === 'leftFlap', side: [0, -1], toward: 1, at: [0, 0.7] });
    s.fold([0, EAR_C], EAR_E, { where: (f) => part(f.sheet) === 'rightFlap', side: [0, -1], toward: 1, at: [0.3, 1] });
  });

  F.step({ diagram: 4, label: 'Fold the top corner down', duration: 0.8 }, (s) => {
    s.fold([-1, BROW], [1, BROW], { where: (f) => !isEar(f), side: [0, 0], toward: 1 });
  });

  // Turned over, the viewer looks at -z: from here a fold toward the viewer is toward: -1.
  F.step({ diagram: 5, label: 'Turn the model over', duration: 0.9, ease: 'inOut', pose: { ry: 180, s: 1.9, ty: 0.66 } });

  F.step({ diagram: 6, label: 'Fold the bottom corner up', duration: 0.8 }, (s) => {
    s.fold([-1, MUZZLE], [1, MUZZLE], { where: isBack, side: [0, -1], toward: -1 });
  });

  F.step({ diagram: 7, label: 'Fold the tip down for the nose', duration: 0.7 }, (s) => {
    s.fold([-1, NOSE], [1, NOSE], { where: isMuzzle, side: [0, -0.42], toward: -1 });
  });

  // The corner comes up toward the viewer and slides in under the white muzzle, the pocket's front.
  F.step({ diagram: 8, label: 'Fold the last corner up and tuck it in', duration: 0.8 }, (s) => {
    s.tuck([-1, MUZZLE], [1, MUZZLE], { where: isFront, side: [0, -1], toward: -1, under: isMuzzle });
  });

  // Its show: the ears twitch, each about its own crease. They lie behind the face, so they tip away
  // from the viewer (+z); toward the viewer they would pass through the face.
  F.step({ diagram: 8, label: 'Ears twitch', duration: 1.6 }, (s) => {
    s.attach(s.select((f) => isEar(f) && f.sheet[0] < 0), s.hinge([0, EAR_C], [-EAR_E[0], EAR_E[1]], [-0.48, 0], 1, 35, { ease: 'breathe', at: [0.1, 0.45] }));
    s.attach(s.select((f) => isEar(f) && f.sheet[0] > 0), s.hinge([0, EAR_C], EAR_E, [0.48, 0], 1, 35, { ease: 'breathe', at: [0.5, 0.85] }));
  });
  F.step({ diagram: 8, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: -0.4, o: 0 } });

  return F.compile({ colourDown: true });
}
