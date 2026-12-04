import { Folder, type P2, type Filter } from 'origami-loaders';

/**
 * Samurai helmet (kabuto), traditional. A triangle, its side corners down to the bottom, those flaps
 * up to the top and their corners out as horns, then the front layer folded up twice into a white brim
 * band with a white crest triangle, and the back corner tucked inside. When finished the helmet bows.
 *
 * Source: origami.me, "How to Make an Easy Origami Samurai Helmet", https://origami.me/samurai-helmet/
 * Credit on the page: "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."
 * Followed: steps 1 to 7, in order, one engine step each. Left out: step 8, which opens the helmet from
 * the bottom into 3D. The engine hinges flat paper and cannot open a pocket into a shape, so the model
 * ends flat, as the step 7 picture shows it. Nothing else departs from the diagram.
 * Measured: HORN (step 4) and BRIM (step 5), where the text says there is no exact reference. Every other
 * line is exact: corner to corner, or along the line through the left and right corners.
 *
 * Sheet coordinates: a diamond, corners (0, ±1) and (±1, 0), white side up (compiled colourDown). The
 * viewer stays on +z throughout (no turn-over), so every fold toward the viewer is toward: 1.
 * The top corner (0, 1) folds onto the bottom (step 1): the top half of the sheet is the front layer,
 * which becomes the white crest triangle (its tip, near (0, 1)) and the white brim band. The left and
 * right corners (±1, 0) go to the bottom (step 2), up to the top (step 3) and out (step 4): they end as
 * the horn tips. The bottom corner (0, -1) is the last corner, tucked inside behind the front
 * layer. The coloured crown between and under the horns is the rest of the two side corners.
 */

/**
 * Step 4: the horn lines run from the centre of the model, (0, -0.5), up and out at HORN sideways per
 * unit up. Measured on origami.me's step 4 drawing (500 px): the left dashed line is at x = 184, 202, 225
 * on rows 110, 150, 200: 23 px across per 50 px down, 0.46 (24.7 degrees from the centre line). The step
 * text says there is no exact reference point.
 */
const HORN = 0.46;

/**
 * Step 5: the front layer's bottom corner folds up along y = BRIM. Measured on origami.me's step 5
 * drawing (500 px): the corners are on row 248, the bottom corner on row 485, the dashed line on row 308:
 * 60 / 237 = 0.253 of the lower half down from the corners. The step text says there is no exact
 * reference. The tip then lands at y = -0.25, below the top corner, as the text asks.
 */
const BRIM = -0.5 - 0.253 * 0.5;

type Part = 'base' | 'leftFlap' | 'rightFlap';
/** Which part of the paper a sheet point is after step 2: a side corner folded to the bottom, or the triangle behind. */
function part([x, y]: P2): Part {
  const q: P2 = [x, -Math.abs(y)]; // after step 1 the top half lies on the bottom half
  if (q[1] > q[0] && q[0] < 0) return 'leftFlap';
  if (q[1] > -q[0] && q[0] > 0) return 'rightFlap';
  return 'base';
}
/** Where a flap's sheet point lies after step 2 (each side corner mirrored across its fold line). */
function afterTwo([x, y]: P2): P2 {
  const q: P2 = [x, -Math.abs(y)];
  const p = part([x, y]);
  return p === 'leftFlap' ? [q[1], q[0]] : p === 'rightFlap' ? [-q[1], -q[0]] : q;
}
/** The part of each side flap that step 3 folds up: below the line through the left and right corners. */
const isUpFlap = (p: P2) => part(p) !== 'base' && afterTwo(p)[1] < -0.5;

/** The half of the sheet folded down in step 1 (not the side corners): the front layer. */
const isFront: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] > 0;

/** The half of the sheet that never moved in step 1: the back layer, and its bottom corner. */
const isBack: Filter = (f) => part(f.sheet) === 'base' && f.sheet[1] < 0;

/** The show: two bows, the top tipping toward the viewer, with a small dip. Returns to rest at both ends. */
const bow = (u: number) => {
  const b = Math.sin(Math.PI * 2 * u) ** 2 * (u < 0.5 ? 1 : 0.6);
  return { rx: 14 * b, ty: -0.04 * b };
};

export function buildSamuraiHelmet() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The viewer is on +z for the whole model: toward you is toward: 1.
  F.step({ diagram: 1, label: 'Fold the top corner down', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Fold the side corners to the bottom', duration: 0.9, pose: { s: 1.8, ty: 0.9 } }, (s) => {
    s.fold([0, 0], [-0.5, -0.5], { side: [-0.9, -0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, -0.5], { side: [0.9, -0.05], toward: 1, at: [0.3, 1] });
  });

  // Each flap is two layers (both halves of the step 1 fold), joined along the centre line: both go up.
  F.step({ diagram: 3, label: 'Fold the flap corners up to the top', duration: 0.9 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => part(f.sheet) === 'leftFlap', side: [-0.1, -0.9], toward: 1, at: [0, 0.7] });
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => part(f.sheet) === 'rightFlap', side: [0.1, -0.9], toward: 1, at: [0.3, 1] });
  });

  // The horns: each up-folded flap's top corner goes out over its fold line, toward the viewer. Only the
  // up-folded flap (both its layers) moves: the line would cut the flap and the front layer behind it too.
  F.step({ diagram: 4, label: 'Fold the corners out for horns', duration: 1.0 }, (s) => {
    s.fold([0, -0.5], [-HORN, 0.5], { where: (f) => isUpFlap(f.sheet) && part(f.sheet) === 'leftFlap', side: [-0.02, -0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, -0.5], [HORN, 0.5], { where: (f) => isUpFlap(f.sheet) && part(f.sheet) === 'rightFlap', side: [0.02, -0.05], toward: 1, at: [0.3, 1] });
  });

  // Top layer only: the front layer (the half folded down in step 1). Its white side comes out.
  F.step({ diagram: 5, label: 'Fold the bottom corner up, top layer', duration: 0.9 }, (s) => {
    s.fold([-1, BRIM], [1, BRIM], { where: isFront, side: [0, -0.9], toward: 1 });
  });

  // The same layer again: the strip below the corners' line folds up over it, taking with it the lower
  // part of the white triangle that lies on the strip. The triangle's top stays up, above the band.
  F.step({ diagram: 6, label: 'Fold the bottom edge up to the corners', duration: 0.9 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { where: isFront, side: [0, -0.56], toward: 1 });
  });

  // The last corner, the back layer below the corners' line, comes up along the same line and goes in
  // behind the front layer: between the two layers of the step 1 fold. Everything but the back layer
  // lies in front of it where it ends.
  F.step({ diagram: 7, label: 'Fold the last corner up and tuck it in', duration: 1.0, pose: { s: 2.1, ty: 0.49 } }, (s) => {
    s.tuck([-1, -0.5], [1, -0.5], { where: isBack, side: [0, -0.9], toward: 1, under: (f) => !isBack(f) });
  });

  // Step 8 opens the helmet into 3D: the engine cannot (every step ends flat), so the model ends flat.
  // Its show: the helmet bows twice, the whole model, since its creases are buried under later layers.
  F.step({ diagram: 7, label: 'Bow', duration: 2.2, ease: 'linear', path: bow });
  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: -0.4, o: 0 } });
  return F.compile({ colourDown: true });
}
