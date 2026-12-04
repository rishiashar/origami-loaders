import { Folder, side, type P2, type Filter } from 'origami-loaders';

/**
 * Samurai helmet (kabuto), traditional. Folded from origami.me, "Origami Samurai Helmet",
 * https://origami.me/samurai-helmet/ . Credit on the page: "Traditional design. Diagrams: Jimena
 * Candia. Tutorial: Origami.me."
 *
 * The sequence, 7 of the page's 8 steps: a triangle; its side corners down to the bottom; the bottom
 * points of those two flaps up to the top; their tips out as horns; the front layer's bottom corner up
 * (white); that layer's bottom band up along the horizontal edge; the last corner up and tucked inside.
 * Step 8 opens the helmet from below into 3D. The engine has no 3D opening (every step ends flat), so
 * the model ends on the flat helmet of diagram 8's picture and leaves that step out.
 * When finished the helmet nods (a small rock of the whole model). The horns do not flick: each
 * horn's crease starts at the model's centre, under the white corner and the band, so a horn turned
 * about it would pass through those layers.
 *
 * Departures the engine forces: step 7's tuck is drawn as a valley fold toward the viewer, then
 * s.layer puts the corner between the back layer and everything else. Layers change places only at the
 * end of a step, so for the second half of step 7 the corner is drawn over the front of the model
 * before it ends inside. Step 8 (opening into 3D) is left out, as above.
 *
 * Sheet coordinates: a diamond, corners (0, ±1) and (±1, 0), white side up (compile colourDown).
 * The viewer looks at +z throughout; there is no turn-over. The top corner (0, 1) folds down onto the
 * bottom one and becomes the front layer's white corner of step 5 (the white peak under the crown);
 * the bottom corner (0, -1) is the back layer's corner, tucked inside in step 7. The side corners
 * (∓1, 0) go to the bottom in step 2, up to the top in step 3, and out in step 4: they are the horn
 * tips. The sheet's centre is the helmet's top corner, model (0, 0). The white band is the strip of the
 * front layer between model y = BRIM and -0.5, turned up.
 *
 * Measured (no exact reference on the page): HORN (step 4) and BRIM (step 5). Everything else is
 * exact: each fold goes to a named corner or edge.
 */

/**
 * Step 4: the horn crease starts at the model's centre (0, -0.5) and leans out from vertical by this
 * angle. Measured on the step 4 diagram (500 px): the left dashed line passes (179, 100) and (216, 180),
 * i.e. 37 px across per 80 px up, atan(37 / 80) = 24.8°.
 */
const HORN = 25;
/**
 * Step 5: height of the brim fold, model y. Measured on the step 5 diagram: the dashed line is at
 * y = 308 px, the side corners at 249.5, the top corner at 12 (0.5 above the centre = 237.5 px):
 * -0.5 - (308 - 249.5) / 237.5 * 0.5 = -0.623. The step 6 picture agrees: the white tip lands at -0.26.
 */
const BRIM = -0.625;

const CENTRE: P2 = [0, -0.5];
const hornDir: P2 = [Math.sin((HORN * Math.PI) / 180), Math.cos((HORN * Math.PI) / 180)];
/** The left and right horn creases in model space after step 3, from the centre outward and up. */
const HORN_L: [P2, P2] = [CENTRE, [CENTRE[0] - hornDir[0], CENTRE[1] + hornDir[1]]];
const HORN_R: [P2, P2] = [CENTRE, [CENTRE[0] + hornDir[0], CENTRE[1] + hornDir[1]]];

type Part = 'base' | 'leftFlap' | 'rightFlap';
/** After step 1 the top half lies on the bottom half: a sheet point's place after step 1. */
const afterOne = ([x, y]: P2): P2 => [x, -Math.abs(y)];
/** Which part of the paper a sheet point is: a side flap of step 2, or the middle (base). */
function part(p: P2): Part {
  const q = afterOne(p);
  if (q[1] > q[0] && q[0] < 0) return 'leftFlap';
  if (q[1] > -q[0] && q[0] > 0) return 'rightFlap';
  return 'base';
}
/** Where a sheet point lies after step 2: each flap mirrored across its fold line. */
function afterTwo(p: P2): P2 {
  const q = afterOne(p);
  const k = part(p);
  return k === 'leftFlap' ? [q[1], q[0]] : k === 'rightFlap' ? [-q[1], -q[0]] : q;
}
const isFlap: Filter = (f) => part(f.sheet) !== 'base';
/** The flap points folded up to the top in step 3. */
const isLifted = (p: P2) => part(p) !== 'base' && afterTwo(p)[1] < -0.5;
/** Where a lifted point lies after step 3. */
const afterThree = (p: P2): P2 => (isLifted(p) ? [afterTwo(p)[0], -1 - afterTwo(p)[1]] : afterTwo(p));
/** The horn: the tip of a lifted flap beyond its horn crease (step 4). */
function isHorn(p: P2): boolean {
  if (!isLifted(p)) return false;
  const m = afterThree(p);
  return m[0] < 0 ? side(HORN_L[0], HORN_L[1], m) < 0 : side(HORN_R[0], HORN_R[1], m) > 0;
}
/** The middle of the sheet, front layer (the top half, folded down in step 1) and back layer. */
const isFront: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] > 0;
const isBack: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] < 0;

export function buildSamuraiHelmet() {
  const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // White side up, the viewer on +z: a valley fold is toward: 1.
  F.step({ diagram: 1, label: 'Fold the top corner down', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Fold the side corners to the bottom', duration: 1.0, pose: { s: 1.6, ty: 0.8 } }, (s) => {
    s.fold([0, 0], [-0.5, -0.5], { side: [-0.9, -0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, -0.5], { side: [0.9, -0.05], toward: 1, at: [0.3, 1] });
  });

  // The flap points (both layers of each flap) go up to the top corner, along y = -0.5.
  F.step({ diagram: 3, label: 'Fold the flap points up to the top', duration: 1.0 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => isFlap(f) && f.sheet[0] < 0, side: [-0.1, -0.9], toward: 1, at: [0, 0.7] });
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => isFlap(f) && f.sheet[0] > 0, side: [0.1, -0.9], toward: 1, at: [0.3, 1] });
  });

  // Each lifted triangle's top corner swings out over its crease from the centre: the horns.
  F.step({ diagram: 4, label: 'Fold the tips out for horns', duration: 1.0 }, (s) => {
    s.fold(HORN_L[0], HORN_L[1], { where: (f) => isLifted(f.sheet) && f.sheet[0] < 0, side: [-0.03, -0.08], toward: 1, at: [0, 0.7] });
    s.fold(HORN_R[0], HORN_R[1], { where: (f) => isLifted(f.sheet) && f.sheet[0] > 0, side: [0.03, -0.08], toward: 1, at: [0.3, 1] });
  });

  // The front layer's bottom corner (sheet (0, 1)) comes up, white side out.
  F.step({ diagram: 5, label: 'Fold the front corner up', duration: 0.9, pose: { s: 1.9, ty: 0.75 } }, (s) => {
    s.fold([-1, BRIM], [1, BRIM], { where: isFront, side: [0, -0.9], toward: 1 });
  });

  // The same layer's bottom band (with the part of the white corner lying on it) up along the
  // horizontal edge between the side corners, y = -0.5.
  F.step({ diagram: 6, label: 'Fold the band up', duration: 0.8 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { where: isFront, side: [0, -0.56], toward: 1 });
  });

  // The back layer's corner (sheet (0, -1)) up along the same line, tucked into the pocket between
  // the back layer and everything in front of it. The engine folds it toward the viewer and then sets
  // the order, so in the second half of the step it is drawn over the front before it ends inside.
  F.step({ diagram: 7, label: 'Fold the last corner up and tuck it in', duration: 0.9, pose: { s: 2.0, ty: 0.5 } }, (s) => {
    const tucked = s.fold([-1, -0.5], [1, -0.5], { where: isBack, side: [0, -0.8], toward: 1 });
    const tuckedPoly = tucked.map((f) => s.info(f).sheet);
    const isTucked = (p: P2) => tuckedPoly.some((q) => q[0] === p[0] && q[1] === p[1]);
    s.layer(s.select((f) => !isTucked(f.sheet) && !isBack(f)), tucked);
  });

  // Its show: the helmet nods, a small rock on the table, as if set down. The horns cannot flick: their
  // creases start at the centre, under the white corner and the band, so a horn turned about its crease
  // would pass through those layers either way.
  F.step({ diagram: 8, label: 'Nod', duration: 1.4, ease: 'linear', path: (u) => ({ rz: 5 * Math.sin(2 * Math.PI * u) * (1 - u), ty: 0.04 * Math.sin(Math.PI * u) }) });
  F.step({ diagram: 8, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: -0.4, o: 0 } });
  return F.compile({ colourDown: true });
}
