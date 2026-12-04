import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The traditional origami pigeon (a dove): a flat bird with a white breast, two wings standing up from its
 * back and a small white beak. Finished, it tilts like the photo and lifts its wings once, then leaves.
 *
 * Source: origami.me, "How to Fold an Origami Pigeon", https://origami.me/pigeon/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 * Followed: steps 1 to 11, all of them, in order. Step 6 (rotate) and step 8 (turn over) are view changes.
 * Step 10 (crease and unfold) and step 1 (crease and unfold) are two engine steps each.
 * Exact: BASE and FLAP (the diagram's brackets divide the lengths in thirds). Measured: WING (steps 7, 9)
 * and the beak crease (step 10); both steps say there is no exact reference. See the constants.
 *
 * Sheet: the diamond, corners T (0, 1), B (0, -1), L (-1, 0), R (1, 0), white side toward you
 * (compile with colourDown). B, the bottom corner, becomes the head and beak; T, the top corner, the tail.
 * The band between them (sheet |y| < 1/3, out to L and R) becomes the body and the two wings: L's end is the
 * wing on the viewer's side at the end, R's end the far wing. The vertical diagonal (sheet x = 0) is the
 * bird's back, the spine of step 5. The white diamond of step 4 becomes the breast.
 *
 * Departures: none in the order of folds. The inside reverse fold spreads the head's layers about a soft
 * line, which leaves a faint line on the head from the top of the beak crease to the bottom edge that real
 * paper does not have. The show (lifting the wings) is not in the diagram.
 */

const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Step 3: the bottom corner folds up on a line 1/3 down from the top edge. Exact: the bracket on the diagram is in thirds. */
const BASE = -1 / 3;
/** Step 4: the top layer's corner folds down on a line 1/3 up the strip. Exact: the bracket divides the strip in thirds. */
const FLAP = BASE + (0 - BASE) / 3;
/**
 * Steps 7 and 9: the wing line, this far below the fold of step 5. No exact reference ("make the white
 * area look square"). Measured, as a fraction of the model's length from that fold (1 unit): step 7 diagram
 * 92 px of 355 (0.26), or of the strip's width 1/3 = 109 px (0.28); step 9 diagram 58 px of 233 (0.25);
 * the white square on step 8: 0.245. Mean 0.27.
 */
const WING = 0.27;
const front: Filter = (f) => f.sheet[0] > 0;
const back: Filter = (f) => f.sheet[0] < 0;

/** Which part of the flat sheet a point is. */
type Part = 'head' | 'tail' | 'body';
function part([, y]: P2): Part {
  if (y < BASE) return 'head';
  if (y > -BASE) return 'tail';
  return 'body';
}
const isHead: Filter = (f) => part(f.sheet) === 'head';

/** Is p inside the convex polygon poly (either winding)? */
function inside(poly: readonly P2[], p: P2): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(c) < 1e-12) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}
const within = (polys: P2[][]): Filter => (f) => polys.some((poly) => inside(poly, f.sheet));

/** Where the head's tip lies after step 9: the sheet's bottom corner, on the spine (model x = 0). */
const TIP: P2 = [0, -7 / 9];
/**
 * Step 10: the beak crease. No exact reference ("adjust it until it looks right"). Measured on the step 10
 * close-up, against the head's own depth there (spine at y = 152.5 px to the wing line at 424.5 px, 272 px
 * = WING): the crease meets the spine 279 px from the tip (1.03 WING) and the head's lower edge 66 px along
 * and 65.5 px down from the tip (0.24 WING each).
 */
const BEAK_SPINE: P2 = [0, TIP[1] + 1.03 * WING];
const BEAK_EDGE: P2 = [-0.24 * WING, TIP[1] + 0.24 * WING];
const BEAK: [P2, P2] = [BEAK_EDGE, BEAK_SPINE];

export function buildPigeon() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Seen from +z, white side toward you (colourDown): a valley fold is toward: 1.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half on the diagonal', duration: 0.7 }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [0.5, 0], toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [0.5, 0], -1, 180, { ease: 'inOut' }));
  });

  F.step({ diagram: 2, label: 'Fold the top corner down to the bottom', duration: 0.9 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 0.5], toward: 1 });
  });

  // Both layers: the line runs through the whole triangle.
  F.step({ diagram: 3, label: 'Fold the bottom corner up', duration: 0.9, pose: { s: 1.2, ty: 0.1 } }, (s) => {
    s.fold([-1, BASE], [1, BASE], { side: [0, -0.8], toward: 1 });
  });

  // The top layer of the flap is the sheet's bottom corner (the head). The layer behind it (the tail) stays.
  F.step({ diagram: 4, label: 'Fold the top layer down', duration: 0.9 }, (s) => {
    s.fold([-1, FLAP], [1, FLAP], { where: isHead, side: [0, 0.2], toward: 1 });
  });

  // Every layer: the right half (sheet x > 0) comes over toward you and is the front half from here on.
  F.step({ diagram: 5, label: 'Fold in half, right to left', duration: 1.0, pose: { tx: 0.4 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0], toward: 1 });
  });

  // A change of view: model +x points up the screen, model +y to the left. The fold is the top edge.
  F.step({ diagram: 6, label: 'Rotate', duration: 0.8, ease: 'inOut', pose: { rz: 90, s: 1.5, tx: -0.33, ty: 0.75 } });

  // The front half only (the right half of the sheet), below the wing line, comes up toward you.
  let frontWing: P2[][] = [];
  let backWing: P2[][] = [];
  const inWing: Filter = (f) => within(frontWing)(f) || within(backWing)(f);
  F.step({ diagram: 7, label: 'Fold the front flap up', duration: 1.0 }, (s) => {
    frontWing = s.fold([-WING, -1], [-WING, 1], { where: front, side: [-0.8, -0.15], toward: 1 }).map((f) => f.poly);
  });

  // From here the view is from -z: a valley fold is toward: -1, and the screen shows model +y to the right,
  // model +x up. The head is on the left, the tail on the right.
  F.step({ diagram: 8, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 180, tx: 0.33, ty: 0.44 }, arc: { tz: 0.3 } });

  // The back half, below the same wing line, up toward you (now -z) to meet the front wing's tip.
  F.step({ diagram: 9, label: 'Fold the bottom corner up', duration: 1.0, pose: { s: 2.0, tx: 0.44, ty: -0.19 } }, (s) => {
    backWing = s.fold([-WING, -1], [-WING, 1], { where: back, side: [-0.8, -0.15], toward: -1 }).map((f) => f.poly);
  });

  // Both layers of the head, toward you, then back. Only the head's own paper: the line runs on through
  // the wing flaps folded up in steps 7 and 9, which are not part of the head.
  const isBeak: Filter = (f) => isHead(f) && !inWing(f);
  let beak: P2[][] = [];
  F.step({ diagram: 10, label: 'Fold the head down', duration: 0.8 }, (s) => {
    beak = s.fold(...BEAK, { where: isBeak, side: TIP, toward: -1, at: [0.06, 1] }).map((f) => f.poly);
  });
  F.step({ diagram: 10, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(s.select(within(beak)), s.hinge(...BEAK, TIP, 1, 180, { ease: 'inOut' }));
  });

  // The tip turns inside out between the head's two layers, on the crease just made. The spine is the fold
  // of step 5 (model x = 0); the half nearer +z is the front half (the right half of the sheet).
  F.step({ diagram: 11, label: 'Inside reverse fold the beak', duration: 1.1, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && isBeak(f)), BEAK, { side: TIP, spine: [TIP, [0, 0]], front });
  });

  // The show: tilted as in the finished photo, the bird lifts its wings once and lowers them. Each wing opens about its own
  // crease (the wing line), the opposite way from the fold that made it, and closes again.
  const WING_LINE: [P2, P2] = [[-WING, -1], [-WING, 1]];
  F.step({ diagram: 11, label: 'Settle', duration: 0.8, ease: 'inOut', pose: { rz: 110 } });
  F.step({ diagram: 11, label: 'Flap the wings', duration: 1.0, ease: 'linear' }, (s) => {
    s.attach(s.select(within(frontWing)), s.hinge(...WING_LINE, [-0.8, -0.15], -1, 30, { ease: 'breathe' }));
    s.attach(s.select(within(backWing)), s.hinge(...WING_LINE, [-0.8, -0.15], 1, 30, { ease: 'breathe' }));
  });
  F.step({ diagram: 11, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
