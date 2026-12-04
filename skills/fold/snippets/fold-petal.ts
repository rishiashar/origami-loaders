import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The petal fold, which turns a preliminary base into a bird base. From crane.ts.
 * The first part is fold-preliminary-base.ts unchanged; read that file for the collapse.
 * The square [-1, 1]², coloured side toward you, seen from +z (ry 0).
 *
 * Then, on the flap facing you (the diagram's steps 5 to 7):
 * - Kite: fold the two lower edges of the front flap to the centre line, then fold the top
 *   triangle down over them. These three folds are only there to make creases: unfold all three.
 * - Petal fold: lift the bottom point of the front flap up on the top crease. Its two sides come
 *   in along the kite creases and meet in the middle, so the flap ends as a long diamond.
 *
 * The petal fold moves five parts about three creases at once:
 * - C, the middle of the front layer, turns up 180° about the top crease (jh, a plain hinge).
 * - SR and SL, the side parts of the front layer, ride on C and turn about their kite creases by
 *   free angles (jsR, jsL).
 * - IR and IL, the layer under it beside the kite creases, turn about the same kite creases by their
 *   own free angles (jiR, jiL). They do not ride on C.
 * - s.pin keeps each outer corner of the base one point on its two layers. The engine solves the four
 *   free angles at every moment so the pins hold. That is the whole motion: no angle is written by hand.
 */
const h = Math.SQRT1_2;                // half the diagonal of the base
const c: P2 = [0, h];                   // closed point (the centre of the sheet)
const B0: P2 = [0, -h];                 // open point (the four corners)
const VR: P2 = [h, 0], VL: P2 = [-h, 0];
const yw = 1 - h;                       // where the top triangle folds down
const XR: P2 = [Math.SQRT2 - 1, yw], XL: P2 = [1 - Math.SQRT2, yw];
const TR = ([u, v]: P2) => u > 0 && v > 0;
const BL = ([u, v]: P2) => u < 0 && v < 0;
const topQ = ([u, v]: P2) => v > Math.abs(u);
const rightQ = ([u, v]: P2) => u > Math.abs(v);
const bottomQ = ([u, v]: P2) => v < -Math.abs(u);
const leftQ = ([u, v]: P2) => u < -Math.abs(v);
const sheet = (test: (p: P2) => boolean): Filter => (f) => test(f.sheet);

/** The face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`no face holds sheet point ${pt}`);
  return f;
}
/** True if p lies left of the line a → b. */
const left = (a: P2, b: P2, p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0;

export function buildPetal() {
  const F = new Folder({ rx: -30, ry: 12, ty: 0.7, tz: 0.5, o: 0 });

  const precrease = (diagram: number, label: string, a: P2, b: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.7 }, (s) => { moved = s.fold(a, b, { side, toward, at: [0.06, 1] }); });
    F.step({ diagram, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(a, b, side, -toward, 180, { ease: 'inOut' })); });
  };

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  precrease(2, 'Valley fold a diagonal', [-1, 1], [1, -1], [1, 1], 1);
  precrease(2, 'Valley fold the other diagonal', [-1, -1], [1, 1], [1, -1], 1);
  precrease(3, 'Mountain fold in half', [0, -1], [0, 1], [-0.5, 0], -1);
  precrease(3, 'Mountain fold in half the other way', [-1, 0], [1, 0], [0, 0.5], -1);

  F.step({ diagram: 4, label: 'Collapse into a preliminary base', duration: 1.4, ease: 'inOut', pose: { s: 1.22 } }, (s) => {
    const o: P2 = [0, 0];
    const jT = s.hinge(o, [0, 1], [-0.3, 0.8], -1);
    const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
    const jL = s.hinge(o, [-1, 0], [-0.8, -0.3], -1);
    const jB = s.hinge(o, [0, -1], [0.3, -0.8], -1);
    const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
    const spin = s.rot([0, 0, 0], [0, 0, 1], -135);
    const lift = s.move([0, h, 0]);
    const q = (t: (p: P2) => boolean) => s.select(sheet(t));
    const rightTop = q((p) => rightQ(p) && p[1] > 0);
    const rightBottom = q((p) => rightQ(p) && p[1] < 0);
    s.attach(q(TR), spin, lift);
    s.attach(q((p) => topQ(p) && p[0] < 0), jT, spin, lift);
    s.attach(q((p) => leftQ(p) && p[1] > 0), jTL, jT, spin, lift);
    s.attach(q(BL), jL, jTL, jT, spin, lift);
    s.attach(q((p) => bottomQ(p) && p[0] > 0), jB, jL, jTL, jT, spin, lift);
    s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
    s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
  });

  // The front flap: sheet top quarter (topQ) on the right of the base, right quarter (rightQ) on the
  // left; the outer layer is TR. Folding toward you is toward: 1 (seen from +z).
  let kR: Face[] = [], kL: Face[] = [], top: Face[] = [];
  // Each half of the flap is two layers thick, so neither fold gets an `at` (see fold-carry.ts).
  F.step({ diagram: 5, label: 'Fold the edges to the centre', duration: 0.95 }, (s) => {
    kR = s.fold(B0, XR, { where: sheet(topQ), side: VR, toward: 1 });
    kL = s.fold(B0, XL, { where: sheet(rightQ), side: VL, toward: 1 });
  });
  F.step({ diagram: 6, label: 'Fold the top triangle down', duration: 0.65 }, (s) => {
    // Every layer meets at the closed point, so this folds through all of them.
    top = s.fold(XL, XR, { side: c, toward: 1 });
  });
  // The top lies over the edges, so it unfolds first. Thick parts again: a step each, no `at`.
  F.step({ diagram: 6, label: 'Unfold the top', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(top, s.hinge(XL, XR, c, -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 6, label: 'Unfold the edges', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(kR, s.hinge(B0, XR, VR, -1, 180, { ease: 'inOut' }));
    s.attach(kL, s.hinge(B0, XL, VL, -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 7, label: 'Petal fold: lift the bottom point', duration: 1.3, ease: 'inOut', pose: { s: 1.2, ty: -0.33 } }, (s) => {
    const below = (t: (p: P2) => boolean, m: (p: P2) => boolean) => s.select((f) => t(f.sheet) && f.model[1] < yw && m(f.model));
    const between = (p: P2) => left(B0, XR, p) && !left(B0, XL, p);
    const C = below(TR, between);
    const SR = below(TR, (p) => !left(B0, XR, p));
    const SL = below(TR, (p) => left(B0, XL, p));
    const IR = below((p) => topQ(p) && p[0] < 0, (p) => !left(B0, XR, p));
    const IL = below((p) => rightQ(p) && p[1] < 0, (p) => left(B0, XL, p));
    const jh = s.hinge(XL, XR, B0, 1);
    const jsR = s.rot(B0, XR, 'free'), jsL = s.rot(B0, XL, 'free');
    const jiR = s.rot(B0, XR, 'free'), jiL = s.rot(B0, XL, 'free');
    s.attach(C, jh);
    s.attach(SR, jsR, jh);
    s.attach(SL, jsL, jh);
    s.attach(IR, jiR);
    s.attach(IL, jiL);
    // The sheet points that land on the base's right and left corners.
    s.pin(withVertex(SR, [0, 1]), withVertex(IR, [0, 1]), [0, 1]);
    s.pin(withVertex(SL, [1, 0]), withVertex(IL, [1, 0]), [1, 0]);
  });

  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
