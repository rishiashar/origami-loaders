import { Folder, within, type Face, type Filter, type P2, type StepBuilder } from 'origami-loaders';

/**
 * The traditional origami wallet: a square creased into thirds, its corners and long edges folded in,
 * then its two ends folded up to meet in the middle, the second tucked under the first one's side
 * strips, and the whole folded in half like a book. Finished, the front cover opens a little on its
 * spine and shuts again.
 *
 * Source: origami.me, "How to Make an Origami Wallet: Step-by-Step Instructions",
 * https://origami.me/wallet/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 * The model is traditional, by that credit. No step has a cut.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], white side up at the start (colourDown), seen from
 * +z until the turn-over at step 8 and from -z after it. The edges y = ±1 become the two strips folded
 * in at step 7 (with the corners folded inside them); they run down the wallet's open edges, and
 * the left one shows on the front cover as the coloured half. The edge x = 1 becomes the end folded
 * up at step 10, x = -1 the end tucked under it at step 12; both end up inside the wallet. The step-2
 * crease y = 0 is the wallet's spine. The sheet's y < 0 half is the front cover: its white middle
 * shows by the spine, its strip by the open edge, and the step-1 crease x = 0 runs across both.
 *
 * Every diagram step is folded, in the diagram's order. How each departs from the diagram:
 * - Step 1: the arrow has a half head at each end, so it does not say which half moves. The left half
 *   folds over here, the way step 13 goes.
 * - Steps 3, 9 and 11 rotate the paper: here the view turns (rz), the paper does not move.
 * - Step 6 folds four corners at once; here two hands fold the pair at the top of the screen, then the
 *   pair at the bottom, as two steps.
 * - STEP10 and STEP12 are measured off the drawings (the text gives no reference for either); THIRD is
 *   exact. The drawings of steps 12 and 13 do not agree with each other on the overlap of the two ends
 *   (about 0.07 in the first, 0.09 in the second); the photo of step 12 shows about 0.06, as here.
 * - The finished drawing shows the wallet standing a little open; here it lies shut and opens in the show.
 */

/** Steps 4 and 6: the crease one third of the way up the folded rectangle lies at y = ±2/3 on the sheet. Exact. */
const THIRD = 2 / 3;

/**
 * Step 10: how far up from the bottom edge the fold line is, in sheet units (the edge is 2 long).
 * The text says only "slightly past the horizontal center crease". Measured on origami.me's step 10
 * diagram with `fold.mjs measure step-10.png col 90`: the edge's ends at y = 12 and 486.5, the dashed
 * line at 358. (486.5 − 358) / 474.5 · 2 = 0.542; the bracket's top (228.5) puts the edge 1.087 up,
 * a fold at 0.544. The photo of step 10 gives 0.56.
 */
const STEP10 = 0.54;
/** Where that line lies in the model: the bottom edge there is model x = 1. */
const LINE10 = 1 - STEP10;

/**
 * Step 12: how far up from the (new) bottom edge the fold line is, in sheet units. The text gives no
 * reference: only that the edge goes in under the side flaps. Measured on origami.me's step 12 diagram
 * with `fold.mjs measure step-12.png col 200` and `row 400`: the width 77 to 425.5 px is 4/3, so
 * 261.4 px a unit; the bottom edge is at y = 441.5, the dashed line at 313: 128.5 / 261.4 = 0.49.
 * The edge then lands 0.06 past the step-10 flap's edge (the photo of step 12 shows about 0.06 too).
 */
const STEP12 = 0.49;
/** Where that line lies in the model: the bottom edge there is model x = -1. */
const LINE12 = -1 + STEP12;

/** The show: how far the front cover opens on its spine, in degrees. */
const OPEN = 40;

/** The four strips along the top and bottom edges (|y| > 2/3), the corners folded into them included. */
const isStrip = (p: P2) => Math.abs(p[1]) > THIRD;

export function buildWallet() {
  // The starting pose: tilted back a little, lifted and invisible, so the intro can bring it in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square, white side up', duration: 0.8, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The viewer is on +z, the white side: a valley fold is toward: 1.
  // Step 1's arrow has a half head at each end, so it does not say which half moves; the left half
  // folds over to the right here, as in step 13.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half and unfold', duration: 0.6, pose: { ty: 0.06 } }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [-0.5, 0], toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [-0.5, 0], -1, 180, { ease: 'inOut' }));
  });

  // The sheet's bottom half (y < 0) comes up in front: its coloured back faces you.
  let lower: Filter = () => false;
  F.step({ diagram: 2, label: 'Fold the bottom edge up to the top', duration: 0.9, pose: { ty: -0.44 } }, (s) => {
    lower = within(s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }));
  });

  // rz 180: model +y (the raw edges) is at the bottom of the screen now, the folded edge at the top.
  F.step({ diagram: 3, label: 'Rotate the paper', duration: 0.8, ease: 'inOut', pose: { rz: 180, ty: 0.44 } });

  // A third of the way up from the raw edges (model y = 1) is y = 2/3, through both layers.
  let third: Face[] = [];
  F.step({ diagram: 4, label: 'Fold the bottom up a third', duration: 0.7 }, (s) => {
    third = s.fold([-1, THIRD], [1, THIRD], { side: [0, 0.9], toward: 1, at: [0.05, 1] });
  });
  F.step({ diagram: 4, label: 'Unfold it', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(third, s.hinge([-1, THIRD], [1, THIRD], [0, 0.9], -1, 180, { ease: 'inOut' }));
  });

  // Undo step 2: the front layer swings up over the folded edge (the top of the screen) and lies
  // flat again, white side up. The sheet now has creases at x = 0, y = 0 and y = ±2/3.
  F.step({ diagram: 5, label: 'Unfold completely', duration: 0.9, ease: 'inOut', pose: { ty: 0 } }, (s) => {
    s.attach(s.select(lower), s.hinge([-1, 0], [1, 0], [0, -1], -1, 180, { ease: 'inOut' }));
  });

  // Each corner (σx, σy) goes onto the crease y = σy·2/3: a 45° fold from (σx, σy·2/3) to (σx·2/3, σy),
  // which puts the corner at (σx·2/3, σy·2/3). Two hands, the pair at the top of the screen (model
  // y < 0 since the rotation) first, then the pair at the bottom.
  const corner = (s: StepBuilder, σy: number) => {
    for (const [i, σx] of [-1, 1].entries()) {
      s.fold([σx, σy * THIRD], [σx * THIRD, σy], { side: [σx * 0.95, σy * 0.95], toward: 1, at: i ? [0.3, 1] : [0, 0.7] });
    }
  };
  F.step({ diagram: 6, label: 'Fold the top corners in', duration: 0.8 }, (s) => corner(s, -1));
  F.step({ diagram: 6, label: 'Fold the bottom corners in', duration: 0.8 }, (s) => corner(s, 1));

  // The strips beyond y = ±2/3 fold in on the step-4 creases, carrying the corners: the corners end
  // between each strip and the sheet, and each strip's coloured back shows as a trapezoid. The top of
  // the screen (model y < 0) first, as in the video.
  F.step({ diagram: 7, label: 'Fold the top and bottom edges in', duration: 1.1 }, (s) => {
    s.fold([-1, -THIRD], [1, -THIRD], { side: [0, -0.9], toward: 1, at: [0, 0.65] });
    s.fold([-1, THIRD], [1, THIRD], { side: [0, 0.9], toward: 1, at: [0.35, 1] });
  });

  // Turned over: the viewer is on the -z side now and sees the coloured back; a valley fold is
  // toward: -1. With rz 180 and ry 180, model (x, y) is drawn at screen (x, -y).
  F.step({ diagram: 8, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Seen from behind, a larger rz turns the picture clockwise. With rz 270, model (x, y) is drawn at
  // screen (-y, -x): model +x is at the bottom of the screen, model +y on the left.
  F.step({ diagram: 9, label: 'Rotate a quarter turn clockwise', duration: 0.8, ease: 'inOut', pose: { rz: 270 } });

  // The bottom edge (model x = 1) comes up toward you through every layer, on the line STEP10 from
  // it. The flap shows its other side: the white sheet with a coloured strip down each side.
  F.step({ diagram: 10, label: 'Fold the bottom edge up past the middle', duration: 0.9, pose: { s: 1.2, ty: -0.32 } }, (s) => {
    s.fold([LINE10, -1], [LINE10, 1], { side: [0.9, 0], toward: -1 });
  });

  // On round, clockwise: rz 450. Model (x, y) is drawn at screen (y, x) now: the step-10 flap at the
  // top, model x = -1 at the bottom, model +y on the right.
  F.step({ diagram: 11, label: 'Rotate the paper round', duration: 0.8, ease: 'inOut', pose: { rz: 450, ty: 0.32 } });

  // The bottom edge (model x = -1) comes up through every layer and its edge goes in under the
  // step-10 flap's side strips: between each strip (with the corner folded inside it) and the
  // step-10 flap's own white layer, which the edge lies on in the middle.
  F.step({ diagram: 12, label: 'Fold the bottom up and tuck it in', duration: 1.2, pose: { s: 1.45, ty: 0.04 } }, (s) => {
    s.tuck([LINE12, -1], [LINE12, 1], { side: [-0.9, 0], toward: -1, under: (f) => f.sheet[0] > LINE10 && isStrip(f.sheet) });
  });

  // The left half (model y < 0) folds over onto the right on the step-2 crease, every layer: the
  // tucked flaps end inside. You see the back of the left half: white by the spine, the coloured
  // strip by the open edge.
  let cover: Filter = () => false;
  F.step({ diagram: 13, label: 'Fold in half from left to right', duration: 1.0, ease: 'inOut', pose: { s: 2.0, tx: -0.67, ty: 0.11 } }, (s) => {
    cover = within(s.fold([-1, 0], [1, 0], { side: [0, -0.5], toward: -1 }));
  });

  // The show: the wallet's front cover opens a little on its spine and shuts again. It lies on the
  // viewer's side with nothing in front of it, so it turns toward you (toward: -1, the fold's own
  // direction, with a side point where it lies now). A hold first, so a lesson stops before the show.
  F.step({ diagram: 13, label: 'A finished wallet', duration: 0.6 });
  F.step({ diagram: 13, label: 'The wallet opens and shuts', duration: 1.6 }, (s) => {
    s.attach(s.select(cover), s.hinge([-1, 0], [1, 0], [0, 0.3], -1, OPEN, { ease: 'breathe' }));
  });

  F.step({ diagram: 13, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.7, o: 0 } });
  return F.compile({ colourDown: true });
}
