import { Folder, type Face, type Filter, type P2, type Pose } from 'origami-loaders';

/**
 * The traditional origami duck: a double kite folded in half, with three inside reverse folds for the
 * neck, the tail and the head. Finished, it bobs and rocks on the water, then swims off to the left.
 *
 * Source: origami.me, "Origami Duck", https://origami.me/duck/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 * Followed: steps 1 to 12, in order, each "fold and unfold" as a fold and an unfold step.
 * Left out: step 13, "gently open the wing so the model can stand". It takes the model out of the
 * flat into 3D, which the engine cannot fold (every step must end flat); the duck stays flat.
 * Departs: the step 7 text says the point it reverse folds becomes the tail. The pictures (steps 10
 * and 11, after the quarter turn) make it the neck, and the step 9 point the tail; the model follows
 * the pictures.
 * Measured (the creases of steps 6, 8 and 11 have no stated reference): NECK_V/NECK_DEG, TAIL_V/TAIL_DEG,
 * HEAD_FRAC/HEAD_DEG, each with its pixel evidence below. Everything else is exact (edges to the
 * centre line).
 *
 * Sheet: the diamond with corners (0, ±1) and (±1, 0), white side toward the viewer (+z) at the start,
 * compiled with colourDown. The bottom corner becomes the neck and head, the top corner the tail, the
 * left and right corners (folded inside by the kite folds) the inside of the body. After the turn-over
 * (step 4) the viewer is on -z. The model is folded in half on the vertical diagonal, which is the
 * spine: after the quarter turn (step 10) it is the duck's flat bottom, with the neck up on the left.
 */

const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const B: P2 = [0, -1];
const T: P2 = [0, 1];
const rad = (deg: number) => (deg * Math.PI) / 180;
const from = (p: P2, deg: number, r = 3): P2 => [p[0] + r * Math.cos(rad(deg)), p[1] + r * Math.sin(rad(deg))];
type Line = [P2, P2];

/** Step 2: each bottom edge to the centre line. The crease leaves the bottom corner 22.5° off the centre line. */
const KITE_L: Line = [B, from(B, 90 + 22.5)];
const KITE_R: Line = [B, from(B, 90 - 22.5)];
/** Step 3: each top edge to the centre line, the same from the top corner. */
const TOP_L: Line = [T, from(T, 270 - 22.5)];
const TOP_R: Line = [T, from(T, 270 + 22.5)];
/** Once folded in half the model is the half-kite x in [0, W], spine on x = 0. W = tan 22.5°. */
const W = Math.SQRT2 - 1;

/**
 * Step 6/7, the neck crease (the diagram's step 7 text calls this point the tail; the pictures make it
 * the neck). Measured on the step 6 diagram (231 px a unit): six dashes fit a line that meets the spine
 * at y = -0.115 and leaves it 38° below the open side (model direction -38°). The result drawn in step 10
 * gives -38.1°. The point lies along -y (270°) and ends at 2·(-38) - 270 = 14° (pointing out, a little up).
 */
const NECK_V: P2 = [0, -0.115];
const NECK_DEG = -38;
const NECK: Line = [NECK_V, from(NECK_V, NECK_DEG)];
/**
 * Step 8/9, the tail crease. Measured: the step 8 dashes give 33° at y = 0.50, the step 9 mountain line
 * about 35°, the step 10 result (the folded edge it leaves) 37.8° at y = 0.46, and step 8's dotted landing
 * place 37.8° too. The lines disagree by a few degrees; 37° at y = 0.48 sits among them. The point lies
 * along +y (90°) and ends at 2·37 - 90 = -16°.
 */
const TAIL_V: P2 = [0, 0.48];
const TAIL_DEG = 37;
const TAIL: Line = [TAIL_V, from(TAIL_V, TAIL_DEG)];
/**
 * Step 11/12, the head crease. Measured on the step 11 diagram (495 px a unit): it crosses the neck's
 * spine a quarter of the neck from its tip, at 139° (model space, after the neck's reverse fold).
 */
const HEAD_FRAC = 0.25;
const HEAD_DEG = 139;

function mirror(p: P2, [a, b]: Line): P2 {
  const d = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]);
  return [2 * (a[0] + d[0] * t) - p[0], 2 * (a[1] + d[1] * t) - p[1]];
}
/** Which side of the line a→b p is on: >0 left of the direction a→b. */
const sideOf = (p: P2, [a, b]: Line) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** The neck's tip and spine after the neck's reverse fold: the bottom corner and the centre line, mirrored. */
const NECK_TIP = mirror(B, NECK);
const HEAD_V: P2 = [NECK_TIP[0] + (NECK_V[0] - NECK_TIP[0]) * HEAD_FRAC, NECK_TIP[1] + (NECK_V[1] - NECK_TIP[1]) * HEAD_FRAC];
const HEAD: Line = [HEAD_V, from(HEAD_V, HEAD_DEG)];
const NECK_SPINE: Line = [NECK_V, NECK_TIP];

/** Where a sheet point lies once the model is folded in half (step 5), before any reverse fold. */
function halfKite(p: P2): P2 {
  let q = p;
  if (sideOf(q, KITE_L) > 0) q = mirror(q, KITE_L);       // the side the corner (-1, 0) is on
  if (sideOf(q, KITE_R) < 0) q = mirror(q, KITE_R);
  if (sideOf(q, TOP_L) < 0) q = mirror(q, TOP_L);
  if (sideOf(q, TOP_R) > 0) q = mirror(q, TOP_R);
  return [Math.abs(q[0]), q[1]];
}

type Part = 'head' | 'neck' | 'tail' | 'body';
/** Which part of the duck a point of the flat sheet becomes. */
function part(p: P2): Part {
  const q = halfKite(p);
  if (sideOf(q, NECK) < 0) return sideOf(mirror(q, NECK), HEAD) < 0 ? 'head' : 'neck';
  if (sideOf(q, TAIL) > 0) return 'tail';
  return 'body';
}
const is = (...parts: Part[]): Filter => (f) => parts.includes(part(f.sheet));

const bob = (u: number): Partial<Pose> => ({
  ty: 0.04 * Math.sin(u * Math.PI * 4),
  rz: 3 * Math.sin(u * Math.PI * 4 + 0.9),
});

export function buildDuck() {
  // White side up, seen from +z: a fold toward you is toward: 1.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 1: the two diagonals, each folded and unfolded.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold left corner to right', duration: 0.7 }, (s) => {
    moved = s.fold(B, T, { side: [-1, 0], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold it', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(B, T, [-1, 0], -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 1, label: 'Fold top corner to bottom', duration: 0.7 }, (s) => {
    moved = s.fold([-1, 0], [1, 0], { side: T, toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold that too', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge([-1, 0], [1, 0], T, -1, 180, { ease: 'inOut' }));
  });

  F.step({ diagram: 2, label: 'Fold the bottom edges to the centre', duration: 0.9 }, (s) => {
    s.fold(...KITE_L, { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(...KITE_R, { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // Each line runs through the white top and the corner of the flap below it: all of them fold.
  F.step({ diagram: 3, label: 'Fold the top edges to the centre', duration: 0.9 }, (s) => {
    s.fold(...TOP_L, { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(...TOP_R, { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // Seen from -z from here on: a fold toward you is toward: -1, and model +x is on the left of the screen.
  F.step({ diagram: 4, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 180, s: 1.15 }, arc: { tz: 0.3 } });

  // The screen's right half is model x < 0. It comes toward you onto the other half: the fold (the spine)
  // is model x = 0, on the right of the screen, and the sheet's x < 0 half is nearer you (-z).
  F.step({ diagram: 5, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { s: 1.35, tx: 0.3 } }, (s) => {
    s.fold(B, T, { side: [-1, 0], toward: -1 });
  });
  const front: Filter = (f) => f.sheet[0] > 0; // the half nearer +z: away from you

  // Step 6: the bottom point up to the left (model +x), through every layer, and back.
  F.step({ diagram: 6, label: 'Fold the bottom point up', duration: 0.8 }, (s) => {
    moved = s.fold(...NECK, { side: B, toward: -1 });
  });
  F.step({ diagram: 6, label: 'Unfold the bottom point', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...NECK, B, 1, 180, { ease: 'inOut' }));
  });

  // Step 7: the same point pushed in between the two halves along that crease. Its spine (the fold,
  // x = 0) breaks at NECK_V and the point ends at 14°, out to the left of the screen: the neck.
  F.step({ diagram: 7, label: 'Reverse fold the neck', duration: 1.2, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat), NECK, { side: B, spine: [B, T], front });
  });

  // Step 8: the top point down to the left (model +x), and back.
  F.step({ diagram: 8, label: 'Fold the top point down', duration: 0.8 }, (s) => {
    // The top faces reach below the line, so cut first: then each piece is judged by its own centre.
    s.split(s.select((f) => f.flat), ...TAIL);
    moved = s.fold(...TAIL, { where: is('tail'), side: T, toward: -1 });
  });
  F.step({ diagram: 8, label: 'Unfold the top point', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...TAIL, T, 1, 180, { ease: 'inOut' }));
  });

  // Step 9: the top point pushed in between the halves along that crease. It ends at -16°: the tail.
  // local: without it the engine spreads every face of the model that lies beside the crease, and its
  // soft line runs on into the neck, whose two halves then lift apart and tear along the neck's spine.
  // With it only the faces passed spread: the body's and the tail's.
  F.step({ diagram: 9, label: 'Reverse fold the tail', duration: 1.1, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && is('tail', 'body')(f)), TAIL, { side: T, spine: [B, T], front, local: true });
  });

  // Step 10: a quarter turn clockwise on screen. The view is turned over (ry 180), so a positive rz,
  // counter-clockwise in model space, shows clockwise. Model +x (the neck) now points up the screen,
  // model +y to the right, and the spine is the duck's flat bottom.
  F.step({ diagram: 10, label: 'Rotate', duration: 0.8, ease: 'inOut', pose: { rz: 90, s: 2.1, tx: -0.3, ty: -0.6 } });

  // Step 11: the neck's tip down to the left (on screen), and back. Only the neck: the line runs on into
  // the body. Split the neck first so each piece is judged by its own centre.
  F.step({ diagram: 11, label: 'Fold the tip of the neck down', duration: 0.7 }, (s) => {
    s.split(s.select((f) => f.flat && is('neck', 'head')(f)), ...HEAD);
    moved = s.fold(...HEAD, { where: is('head'), side: NECK_TIP, toward: -1 });
  });
  F.step({ diagram: 11, label: 'Unfold the tip', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...HEAD, NECK_TIP, 1, 180, { ease: 'inOut' }));
  });

  // Step 12: the tip pushed in between the neck's own two layers: the head, pointing forward (on screen
  // left). The neck stands free above the body, so only its own layers spread (local).
  F.step({ diagram: 12, label: 'Reverse fold the head', duration: 0.9, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && is('neck', 'head')(f)), HEAD, { side: NECK_TIP, spine: NECK_SPINE, front, local: true });
  });

  // Step 13 opens the wing so the duck stands up: that leaves the flat, so it is left out (see header).
  // The show: the duck bobs and rocks on the water, then swims off.
  F.step({ diagram: 13, label: 'Bob on the water', duration: 2.4, ease: 'linear', path: bob });
  F.step({ diagram: 13, label: 'Swim away', duration: 1.0, phase: 'outro', ease: 'in', pose: { tx: -2.6, o: 0 } });
  return F.compile({ colourDown: true });
}
