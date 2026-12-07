import { Folder, eases, vertex, type Face, type FaceInfo, type P2 } from 'origami-loaders';

/**
 * The traditional frog, folded as origami.me teaches it, as far as its frog base:
 * "How to Fold a Traditional Origami Frog", https://origami.me/traditional-frog/
 * Credit on the page: "Traditional design. Diagrams: Kelly Tan. Tutorial: Origami.me."
 * The design is traditional.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], coloured side toward +z. The model starts seen
 * from -z (pose ry 180), so the white side faces you, as the diagram's step 1 says. The sheet's
 * centre becomes the top point of the base (C); its four corners all end at the bottom point (B0), one
 * in each of the four long flaps that the diagram's steps 15 to 18 make into the legs. The midpoints
 * of the edges are the side corners of the square base, squashed to the centre line in steps 6 to 8.
 *
 * What it does: it folds diagram steps 1 to 14, the frog base with its lower edges narrowed on all
 * four flaps, then hops once (a path on the pose: the creases that could move lie under later layers)
 * and leaves.
 *
 * Where it departs from the diagram:
 * - Step 5: the collapse turns the base half a turn in the plane while the view turns back, so the
 *   corner at the bottom of the screen stays put (the diagram does not move it either).
 * - Step 10 (and its repeats in 11 and 12): the petal fold lifts the coloured layer below the hinge,
 *   with the white panels' outer triangles swinging in under it, as the photos and the video show; it
 *   is not the crane's petal fold, where the white flap's tip lifts to the top.
 * - Steps 12 and 14: "flip the top two right flaps" turns both half-flaps over together, as one page.
 * - Steps 15 to 19 are left out (see leftOut in compile below). Step 15's inside reverse folds of the
 *   front legs could not be built so that the whole model passes the check: with insideReverse's
 *   local spread, the back leg lies flat against the front leg's far side and stops it; without it,
 *   the legs behind, which reach across the crease, tear; opening them with the same soft-line lift
 *   makes step 15 itself pass, but its new cuts leave a paint fault (0.001 of the screen, 110 ms) in
 *   the unfold of the second kite (model step 29) that ten tries did not remove. Steps 16 to 18 are
 *   reverse folds on those legs, and step 19 folds the head of the finished frog.
 * - The loop has 14 diagram steps' worth of folding in 25 s, so every step runs faster than the
 *   usual durations (reference/view.md, "Durations").
 */

const h = Math.SQRT1_2;                 // half the diagonal of the square base
const C: P2 = [0, h];                   // the base's closed point: the sheet's centre
const B0: P2 = [0, -h];                 // the base's open point: the four corners

// Regions of the sheet, by a face's centre on the flat sheet.
const TR = ([u, v]: P2) => u > 0 && v > 0;
const BL = ([u, v]: P2) => u < 0 && v < 0;
const topQ = ([u, v]: P2) => v > Math.abs(u);
const rightQ = ([u, v]: P2) => u > Math.abs(v);
const bottomQ = ([u, v]: P2) => v < -Math.abs(u);
const leftQ = ([u, v]: P2) => u < -Math.abs(v);

/**
 * The four flaps of the square base are the four quarters of the sheet about its middle lines, each
 * named by the direction of its middle line from the centre, in degrees: topQ 90, leftQ 180,
 * bottomQ 270, rightQ 0. A flap's two layers lie either side of that line; the line is the flap's
 * folded edge (its spine), at the side corner (±h, 0) of the base.
 */
type Quarter = 0 | 90 | 180 | 270;
/** A sheet point's angle from the centre against a quarter's middle line, in degrees, -180 to 180. */
const offAxis = ([x, y]: P2, q: Quarter) => {
  let d = (Math.atan2(y, x) * 180) / Math.PI - q;
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return d;
};
const inQuarter = (p: P2, q: Quarter) => Math.abs(offAxis(p, q)) < 45;
/**
 * The panels of a squash of quarter q, in the order the paper joins them round the closed point:
 * 'page' (the top layer's half next to the centre line), 'outer' (the top layer's half next to the
 * spine), 'back' (the lower layer's half next to the spine), 'stays' (the lower layer's half next to
 * the centre line). The top layer is the half at angles below the middle line, in every squash here.
 */
type SquashPanel = 'page' | 'outer' | 'back' | 'stays';
function squashPanel(p: P2, q: Quarter): SquashPanel {
  const d = offAxis(p, q);
  if (d < -22.5) return 'page';
  if (d < 0) return 'outer';
  if (d < 22.5) return 'back';
  return 'stays';
}

/** The face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`frog: no face holds sheet point ${pt}`);
  return f;
}

export function buildTraditionalFrog() {
  // Seen from -z (ry 180): the white side faces you. Toward you is toward: -1, and model +x is on the
  // left of the screen.
  const F = new Folder({ rx: -24, ry: 180, ty: 0.6, tz: 0.4, o: 0 });

  /** A fold and its unfold, as two steps. */
  const precrease = (diagram: number, label: string, a: P2, b: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.4 }, (s) => { moved = s.fold(a, b, { side, toward, at: [0.06, 1] }); });
    F.step({ diagram, label: 'Unfold', duration: 0.25, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(a, b, side, -toward, 180, { ease: 'inOut' })); });
  };

  F.step({ diagram: 1, label: 'Start with a square, white side up', duration: 0.5, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // 1. Fold in half and unfold: the vertical middle line, a valley on the white side.
  precrease(1, 'Fold in half', [0, -1], [0, 1], [-0.5, 0], -1);
  // 2. The other middle line, a valley on the white side too, then turn over.
  precrease(2, 'Fold in half the other way', [-1, 0], [1, 0], [0, -0.5], -1);
  F.step({ diagram: 2, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
  // Seen from +z now: the coloured side faces you. Toward you is toward: 1.

  // 3. Fold and unfold both diagonals, valleys on the coloured side. They cross, so one at a time.
  precrease(3, 'Fold a diagonal', [-1, 1], [1, -1], [-1, -1], 1);
  precrease(3, 'Fold the other diagonal', [-1, -1], [1, 1], [1, -1], 1);

  // 4. Rotate a quarter of a right angle (counter-clockwise, as the diagram's arrows go) and turn
  // over: the sheet stands as a diamond, white side up, the corner (-1, -1) at the bottom.
  F.step({ diagram: 4, label: 'Rotate and turn over', duration: 0.6, ease: 'inOut', pose: { ry: 540, rz: 45 }, arc: { tz: 0.3 } });
  // Seen from -z again: toward you is toward: -1.

  // 5. Collapse into a square base. The collapse of fold-preliminary-base.ts (crane.ts), turned half a
  // turn in the plane so that the bottom-left quarter, which stands at the bottom, is the one that stays.
  // Its spin turns the finished base upright in model space while the view turns back by as much
  // (rz 45 to 0, on the same ease), so on screen the bottom corner stays where it is. The base ends
  // with its closed point (the sheet's centre) at C and its open point (the four corners) at B0.
  F.step({ diagram: 5, label: 'Collapse into a square base', duration: 1.0, ease: 'inOut', pose: { rz: 0, s: 1.05 } }, (s) => {
    const o: P2 = [0, 0];
    const jT = s.hinge(o, [0, -1], [0.3, -0.8], -1);
    const jTL = s.rot(o, [1, -1], 'free', { free: 0 });
    const jL = s.hinge(o, [1, 0], [0.8, 0.3], -1);
    const jB = s.hinge(o, [0, 1], [-0.3, 0.8], -1);
    const jBR = s.rot(o, [-1, 1], 'free', { free: 0 });
    const spin = s.rot([0, 0, 0], [0, 0, 1], 45);
    const lift = s.move([0, h, 0]);
    const q = (t: (p: P2) => boolean) => s.select((f) => t(f.sheet));
    const leftBottom = q((p) => leftQ(p) && p[1] < 0);
    const leftTop = q((p) => leftQ(p) && p[1] > 0);
    s.attach(q(BL), spin, lift);
    s.attach(q((p) => bottomQ(p) && p[0] > 0), jT, spin, lift);
    s.attach(q((p) => rightQ(p) && p[1] < 0), jTL, jT, spin, lift);
    s.attach(q(TR), jL, jTL, jT, spin, lift);
    s.attach(q((p) => topQ(p) && p[0] < 0), jB, jL, jTL, jT, spin, lift);
    s.attach(leftTop, jBR, jB, jL, jTL, jT, spin, lift);
    s.pin(withVertex(leftTop, [-1, 0]), withVertex(leftBottom, [-1, 0]), [-1, 0]);
  });

  /**
   * Squash the flap of quarter q, which lies on model side σ (-1: x < 0, 1: x > 0), with the viewer
   * on the side its top layer faces. Four creases meet at the closed point C: the centre line, the
   * new crease in the top layer (halfway between the centre line and the spine), the spine, and the
   * new crease again in the lower layer. vertex() gives every turn from the page's.
   */
  const squash = (q: Quarter, σ: number, diagram: number, label: string, extra: object = {}) => {
    const EDGE: P2 = [σ * h, 0];
    const FOLD: P2 = [σ * Math.sin(Math.PI / 8), h - Math.cos(Math.PI / 8)];
    F.step({ diagram, label, duration: 0.85, ease: 'inOut', ...extra }, (s) => {
      s.split(s.select((f) => inQuarter(f.sheet, q)), C, FOLD);   // rot does not cut: make the new crease
      const panel = (name: SquashPanel) => s.select((f) => inQuarter(f.sheet, q) && squashPanel(f.sheet, q) === name);
      // The page lies on side σ of the centre line C → B0 (which points down). Seen from the side the
      // viewer is on, a positive turn about C → B0 lifts it toward the viewer and over (engine.md, rot).
      const t = vertex(C, [B0, FOLD, EDGE, FOLD]).drive(0, (d) => 180 * eases.inOut(d));
      const page = s.rot(C, B0, t[0]);
      s.attach(panel('page'), page);
      s.attach(panel('outer'), s.rot(C, FOLD, t[1]), page);   // rides on the page
      s.attach(panel('back'), s.rot(FOLD, C, t[3]));    // hangs on what stays, across the last crease
    });
  };

  // 6. Squash the top right flap (screen right is model x < 0 here): the sheet's top quarter.
  squash(90, -1, 6, 'Squash the right flap', { pose: { s: 1.45 } });

  // 7. Turn over and squash the top right flap there too: seen from +z, screen right is model x > 0,
  // where the flap on top is the sheet's bottom quarter.
  F.step({ diagram: 7, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 720 }, arc: { tz: 0.3 } });
  // Seen from +z: toward you is toward: 1, and model +x is on the right of the screen.
  squash(270, 1, 7, 'Squash the right flap behind');

  /**
   * Turn the right half of the squashed flap of quarter q over to the left, like a page, about the
   * centre line: its two layers (the half of the quarter at angles above its middle line) go
   * together, toward the viewer. That shows the flap under it, still to be squashed.
   */
  const turnPage = (q: Quarter, σ: number, toward: number, diagram: number, label: string) =>
    F.step({ diagram, label, duration: 0.45 }, (s) => {
      s.fold(C, B0, { where: (f) => inQuarter(f.sheet, q) && offAxis(f.sheet, q) > 0, side: [σ * 0.3, 0], toward });
    });

  /**
   * The squashed flap of quarter q, after the squash: a diamond C, S(±), B0 with S = (±SX, M_Y).
   * Its front holds four panels. On side σ (the side the flap lay on before it was squashed) the
   * coloured 'back' (the triangle C, M, S) lies over the white 'stays' (C, S, B0); on the other side
   * the coloured 'outer' lies over the white 'page'. 'back' and 'outer' are one piece of paper,
   * folded on the spine C → M. The white panels meet on the centre line below M, not joined.
   */
  const SX = Math.SQRT2 - 1, M_Y = h - 1, KX = 1 - h;
  const M: P2 = [0, M_Y];
  const kiteX = (sgn: number): P2 => [sgn * KX, 0];       // where a kite crease meets the top edge
  const coloured = (q: Quarter) => (f: FaceInfo) => inQuarter(f.sheet, q) && ['back', 'outer'].includes(squashPanel(f.sheet, q));
  const white = (q: Quarter) => (f: FaceInfo) => inQuarter(f.sheet, q) && ['page', 'stays'].includes(squashPanel(f.sheet, q));
  /** The panels of quarter q on side sgn of the centre line: 'back' and 'stays' on side σ. */
  const onSide = (q: Quarter, σ: number, sgn: number) => (f: FaceInfo) =>
    inQuarter(f.sheet, q) && (sgn === σ) === (offAxis(f.sheet, q) > 0);
  /** The sheet point that lands on the diamond's side corner on side sgn. */
  const cornerSheet = (q: Quarter, σ: number, sgn: number): P2 => {
    const a = ((q + (sgn === σ ? 22.5 : -22.5)) * Math.PI) / 180;
    const r = 1 / Math.cos(Math.PI / 8);
    return [Math.cos(a) * r, Math.sin(a) * r].map((v) => Math.round(v * 1e9) / 1e9) as P2;
  };

  /**
   * 9. Fold the two lower edges of the front diamond to the centre line and unfold: the kite creases
   * B0 → (±KX, 0). Each folds the white panel beyond its crease and the corner of the coloured layer
   * that lies on it (that corner is joined to the white panel along C → S, so it must go too).
   */
  const kite = (q: Quarter, σ: number, toward: number, diagram: number) => {
    const moved: Face[][] = [];
    F.step({ diagram, label: 'Fold the bottom edges to the centre line', duration: 0.55 }, (s) => {
      [1, -1].forEach((sgn, i) => {
        moved[i] = s.fold(B0, kiteX(sgn), { where: onSide(q, σ, sgn), side: [sgn * 0.35, -0.25], toward, at: i ? [0.28, 1] : [0, 0.72] });
      });
    });
    F.step({ diagram, label: 'Unfold', duration: 0.3, ease: 'inOut' }, (s) => {
      [1, -1].forEach((sgn, i) => {
        s.attach(moved[i], s.hinge(B0, kiteX(sgn), [sgn * 0.35, -0.25], -toward, 180, { at: i ? [0.2, 1] : [0, 0.8], ease: 'inOut' }));
      });
    });
  };

  /**
   * 10. Petal fold the front diamond. Unlike the crane's, the part that lifts is the coloured layer
   * below the hinge y = 0, the triangle (±KX, 0), M (two halves joined on the spine), and it lands
   * with M at (0, -M_Y). Five parts move, as in fold-petal.ts:
   * - T1, the coloured layer between the hinge and the lines (±KX, 0) → M, turns 180° up toward the viewer.
   * - T2 on each side, the rest of the coloured layer below the hinge, rides on T1 and turns about
   *   (±KX, 0) → M by a free angle: a mountain fold, so it ends in front of T1.
   * - W on each side, the white panel beyond its kite crease, turns about that crease by a free angle,
   *   its lower edge coming to the centre line.
   * - s.pin keeps the side corner S one point on T2 and W, which are joined along C → S.
   * The white panels inside the kite creases stay where they are.
   */
  const petal = (q: Quarter, σ: number, toward: number, diagram: number, label: string, extra: object = {}) =>
    F.step({ diagram, label, duration: 0.9, ease: 'inOut', ...extra }, (s) => {
      s.split(s.select(coloured(q)), [-1, 0], [1, 0]);
      for (const sgn of [1, -1]) {
        const low = s.select((f) => coloured(q)(f) && f.model[1] < 0 && sgn * f.model[0] > 0);
        s.split(low, kiteX(sgn), M);
      }
      const below = (f: FaceInfo) => coloured(q)(f) && f.model[1] < 0;
      const t1 = s.select((f) => below(f) && f.model[1] > Math.abs(f.model[0]) - KX);
      const jh = s.hinge([-1, 0], [1, 0], [0, -0.15], toward);
      s.attach(t1, jh);
      for (const sgn of [1, -1]) {
        const t2 = s.select((f) => below(f) && sgn * f.model[0] > 0 && f.model[1] < Math.abs(f.model[0]) - KX);
        const w = s.select((f) => white(q)(f) && sgn * f.model[0] > 0 && Math.abs(f.model[0]) > (KX / h) * (f.model[1] + h));
        s.attach(t2, s.rot(kiteX(sgn), M, 'free'), jh);
        s.attach(w, s.rot(B0, kiteX(sgn), 'free'));
        const corner = cornerSheet(q, σ, sgn);
        s.pin(withVertex(t2, corner), withVertex(w, corner), corner);
      }
    });

  // 8. Seen from +z, screen right is model x > 0. Turn the squashed flap's right half over, then
  // squash the flap under it, the sheet's right quarter.
  turnPage(270, 1, 1, 8, 'Fold the right flap to the left');
  squash(0, 1, 8, 'Squash the next flap');
  F.step({ diagram: 8, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 900 }, arc: { tz: 0.3 } });
  // Seen from -z: toward you is toward: -1, and screen right is model x < 0.
  turnPage(90, -1, -1, 8, 'Fold the right flap to the left again');
  squash(180, -1, 8, 'Squash the last flap');

  // 9 and 10 on the front diamond, the sheet's left quarter.
  kite(180, -1, -1, 9);
  petal(180, -1, -1, 10, 'Petal fold the flap');

  // 11. Turn over and do the same on the back: seen from +z the front diamond is the right quarter,
  // squashed in step 8 with its flap on x > 0.
  F.step({ diagram: 11, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 1080 }, arc: { tz: 0.3 } });
  kite(0, 1, 1, 11);
  petal(0, 1, 1, 11, 'Petal fold the flap behind');

  /**
   * Turn the top two flaps on the right over to the left together, about the centre line: the
   * front diamond's right half (half `a` of quarter qa) and the half-diamond under it (half `b` of
   * quarter qb). Half +1 is a quarter's half at angles above its middle line, -1 below. That brings
   * the diamond of quarter qb to the front, still to be petal folded.
   */
  const turnTwo = (qa: Quarter, a: number, qb: Quarter, b: number, sgn: number, toward: number, diagram: number, extra: object = {}) =>
    F.step({ diagram, label: 'Fold the top two right flaps to the left', duration: 0.5, ...extra }, (s) => {
      const half = (q: Quarter, k: number) => (f: FaceInfo) => inQuarter(f.sheet, q) && k * offAxis(f.sheet, q) > 0;
      s.fold(C, B0, { where: (f) => half(qa, a)(f) || half(qb, b)(f), side: [sgn * 0.2, 0], toward });
    });

  // 12. Seen from +z: the right quarter's right half and the top quarter's half under it go over to
  // the left. The top quarter's diamond is in front, its 'back' and 'stays' on x > 0. Petal fold it.
  turnTwo(0, 1, 90, -1, 1, 1, 12);
  kite(90, 1, 1, 12);
  petal(90, 1, 1, 12, 'Petal fold the next flap');
  // Turn over and do the same: the left quarter's right half (x < 0) and the bottom quarter's half
  // under it go over, and the bottom quarter's diamond is in front, 'back' and 'stays' on x < 0.
  F.step({ diagram: 12, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 1260 }, arc: { tz: 0.3 } });
  turnTwo(180, 1, 270, -1, -1, -1, 12);
  kite(270, -1, -1, 12);
  petal(270, -1, -1, 12, 'Petal fold the last flap');

  /**
   * 13. Fold the lower edges of the front diamond (C, (±KX, 0), B0) to the centre line, and leave
   * them. Each crease runs from B0 at half the edge's angle, 11.25° off the centre line, to the
   * top edge. It folds every panel of the front quarter's half on that side, all of which reach the
   * top edge there.
   */
  const narrow = (q: Quarter, σ: number, toward: number, diagram: number, label: string) =>
    F.step({ diagram, label, duration: 0.55 }, (s) => {
      [1, -1].forEach((sgn, i) => {
        s.fold(B0, [sgn * Math.tan(Math.PI / 16), 1 - h], { where: onSide(q, σ, sgn), side: [sgn * 0.25, 0], toward, at: i ? [0.25, 1] : [0, 0.75] });
      });
    });
  // Seen from -z the front diamond is the bottom quarter's; then turn over to the top quarter's.
  narrow(270, -1, -1, 13, 'Fold the bottom edges of the top layer to the centre line');
  F.step({ diagram: 13, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 1440 }, arc: { tz: 0.3 } });
  narrow(90, 1, 1, 13, 'Fold the bottom edges to the centre line behind');

  // 14. Seen from +z: the top quarter's right half and the left quarter's half under it go over; the
  // left quarter's diamond (petal folded in step 10) is in front, 'back' and 'stays' on x > 0 now.
  turnTwo(90, 1, 180, -1, 1, 1, 14);
  narrow(180, 1, 1, 14, 'Fold the bottom edges to the centre line');
  F.step({ diagram: 14, label: 'Turn over', duration: 0.47, ease: 'inOut', pose: { ry: 1620 }, arc: { tz: 0.3 } });
  // Seen from -z: the bottom quarter's right half and the right quarter's half under it go over.
  turnTwo(270, 1, 0, -1, -1, -1, 14);
  narrow(0, -1, -1, 14, 'Fold the bottom edges to the centre line again');

  // The show: the finished base hops once, on a path (its creases are buried under later layers).
  const hop = (u: number) => ({ ty: 0.16 * Math.sin(Math.PI * u) ** 2, s: -0.04 * Math.sin(2 * Math.PI * u) });
  F.step({ diagram: 14, label: 'Hop', duration: 0.9, ease: 'linear', pose: { ty: 0.09 }, path: hop });
  F.step({ diagram: 14, label: 'Away', duration: 0.5, phase: 'outro', ease: 'in', pose: { ty: 0.7, o: 0 } });
  return F.compile({
    leftOut: {
      15: 'inside reverse folds of the front legs: no version passed the check for the whole model (see the header)',
      16: 'inside reverse folds of the back legs, on the legs of step 15',
      17: 'inside reverse folds of all four legs, after steps 15 and 16',
      18: 'inside reverse folds of the feet, after step 17',
      19: 'mountain fold of the head of the finished frog, after steps 15 to 18',
    },
  });
}
