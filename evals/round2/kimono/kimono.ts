import { Folder, angleAbout, eases, turn, type Face, type Filter, type P2, type Vec3 } from 'origami-loaders';

/**
 * Kimono: the traditional origami kimono, a T-shaped robe with a white collar running down both
 * lapels and wide sleeves. Folded step for step from origami.me's diagram, https://origami.me/kimono/
 * ("Traditional design. Diagrams: Jimena Candia"), and the page's video of step 8. When finished it
 * turns to show its back (the side the diagram calls finished) and sways a little, as if on a line.
 *
 * Sheet: the square [-1, 1] by [-1, 1], white side up (colourDown), seen from +z.
 * - Step 2 folds the bottom half (sheet y < 0) up in front; the top half stays as the back layer.
 * - The top strip of each half (|sheet y| > 1 − S) is folded down and becomes a white collar strip.
 *   After step 7 these strips run vertically down the middle: the front strip (sheet y < −(1 − S))
 *   is the lapel seen on the finished side, the back strip the two white bands below the hem in step 8.
 * - The bottom corners (sheet (±1, 0)) fold up in step 4 into triangles. In step 8 what is left of
 *   them in front opens out and fills the shoulders' upper corners: the sleeves' square tops.
 * - The middle of the sheet's bottom fold (sheet y = 0, |x| < S) is the hem of the body; in step 8
 *   the body below the shoulder line folds up and that edge becomes the sleeves' top edge.
 * The finished model is seen from −z (turned over three times): the back of the robe in the diagram.
 *
 * Steps that depart from the diagram, and why:
 * - Step 8 ("open up the top layers and squash") is one exact motion worked out in squash(): the
 *   lower body turns up about the shoulder line while each remaining corner triangle (two pieces,
 *   above and below that line) opens out about its own crease, the angles solved in closed form so the
 *   edge they share stays joined. Real paper also opens the front layer from the back a little while
 *   this happens; here the layers stay together, so the motion is the flat-foldable one.
 * - The diagram draws a hair of gap between the two lapels, with colour showing between them, and the
 *   strips' ends slightly apart. Paper thickness: here the two lapels meet on the centre line.
 * - The sway after the last fold is the model's own show, not a diagram step.
 */

/** The strip folded at the top (steps 3, 5, 6), as a part of the sheet's half height of 1.
 *  Measured: step 3 drawing 27/195 = 0.138, step 6 24/175 = 0.137, the white tip in step 8 40/295 = 0.136. */
const S = 0.14;
/** The strip's crease, in the model once it is folded in half (top edge at y = 1). */
const TOP = 1 - S;

/** Step 4's creases, in the model after step 2: from the side edge at the strip crease down to the bottom at x = ∓S. */
const CORNER_L: [P2, P2] = [[-1, TOP], [-S, 0]];
const CORNER_R: [P2, P2] = [[1, TOP], [S, 0]];

/** Where the side edges of the V cross the shoulder line: the step 7 creases end here, and step 8 folds on y = MID. */
const MID = TOP - 0.5;
/** Step 7's creases: from the top centre at 45° down to the sides of the V, at (∓0.5, MID). */
const EDGE_L: [P2, P2] = [[0, TOP], [-0.5, MID]];
const EDGE_R: [P2, P2] = [[0, TOP], [0.5, MID]];

/** The front layer: the bottom half of the sheet, folded up in step 2. */
const isFront: Filter = (f) => f.sheet[1] < 0;

/** Where a sheet point lies once steps 2 to 6 are done (before step 7), and whether it is in a corner triangle. */
function beforeStep7([X, Y]: P2): { p: P2; tri: boolean } {
  let x = X, y = Math.abs(Y);
  let tri = false;
  if (x + y < -S) { [x, y] = [-y - S, -x - S]; tri = true; }       // step 4, left corner
  else if (y < x - S) { [x, y] = [y + S, x - S]; tri = true; }     // step 4, right corner
  if (y > TOP) y = 2 * TOP - y;                                      // steps 5 and 6, the strips
  return { p: [x, y], tri };
}

/**
 * The parts step 8 moves, by sheet point.
 * - flap: what step 7 folded behind (lapels included). It stays.
 * - rise: the body below the shoulder line y = MID, both layers. It folds up in front.
 * - lower / upper: what is left of each step-4 corner triangle in front, below / above y = MID.
 *   Both open out sideways to fill the shoulder's corners.
 * - rest: the body above the shoulder line. It stays.
 */
type Part = 'flap' | 'rise' | 'lower' | 'upper' | 'rest';
function part(q: P2): Part {
  const { p: [x, y], tri } = beforeStep7(q);
  if (y > TOP - Math.abs(x) + 1e-9) return 'flap';
  if (tri) return y > MID ? 'upper' : 'lower';
  return y < MID ? 'rise' : 'rest';
}

/** The body turns about y = MID, from below toward you: a right-handed turn about +x by −180°. */
const RISE = -1;

/**
 * The squash on side σ, worked out exactly. V = (σ/2, MID) is where four creases meet: the shoulder
 * line (body to rise), the step-4 crease V→B (rise to lower), the edge E along y = MID from V (lower to
 * upper) and the step-7 crease V→C (upper to the flap, which stays). E starts along the shoulder line.
 * Once the rise has turned θ, E has to lie on the 45° cone about V→C (upper's crease) and on the 45°
 * cone about the turned V→B (lower's crease). Those cones meet along the shoulder line (the trivial
 * answer: nothing opens) and along its mirror image in the plane of the two axes, which is the one
 * the paper takes: with s = sin(θ/2), c = cos(θ/2) it is (−σ(1 − s²), 2s², 2sc) / (1 + s²), ending at
 * (0, 1, 0), straight up the side: both triangles opened out flat into the shoulder's corner.
 */
function squash(σ: -1 | 1) {
  const V: P2 = [σ * 0.5, MID], C: P2 = [σ * S, 1 - 2 * S], B: P2 = [σ * S, 0];
  const P0: Vec3 = [σ * S, MID, 0];                   // E's inner end, where both triangles hold it
  const len = 0.5 - S;
  const r0: P2 = [-1, MID], r1: P2 = [1, MID];
  const n = 181, up = new Float64Array(n), low = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const θ = (Math.PI * i) / (n - 1), sn = Math.sin(θ / 2), cs = Math.cos(θ / 2), k = 1 + sn * sn;
    const e: Vec3 = [(-σ * (1 - sn * sn)) / k, (2 * sn * sn) / k, (2 * sn * cs) / k];
    const Q: Vec3 = [V[0] + len * e[0], V[1] + len * e[1], len * e[2]];
    let a = angleAbout(V, C, P0, Q);
    let b = angleAbout(V, B, P0, turn(r0, r1, -RISE * (180 * i) / (n - 1), Q));
    while (a - up[i - 1] > 180) a -= 360;
    while (a - up[i - 1] < -180) a += 360;
    while (b - low[i - 1] > 180) b -= 360;
    while (b - low[i - 1] < -180) b += 360;
    up[i] = a; low[i] = b;
  }
  const read = (t: Float64Array) => (d: number) => {
    const x = Math.min(1, Math.max(0, eases.inOut(d))) * (n - 1), i = Math.min(n - 2, Math.floor(x));
    return t[i] + (t[i + 1] - t[i]) * (x - i);
  };
  return { V, C, B, upper: read(up), lower: read(low) };
}

export function buildKimono() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // White side up (colourDown), seen from +z: toward you is toward: 1.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half vertically', duration: 0.8 }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [1, 0], -1, 180, { ease: 'inOut' }));
  });

  // Photo 2: the bottom half comes up in front. From here the front layer is sheet y < 0 and lies at
  // model (x, -y); the back layer is sheet y > 0, unmoved.
  F.step({ diagram: 2, label: 'Fold in half, bottom up', duration: 0.8, pose: { ty: -0.5 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // Photo 3: only the front layer's strip folds (it shows its white side, pink in the photo).
  let strip: Face[] = [];
  F.step({ diagram: 3, label: 'Fold a small strip down', duration: 0.7 }, (s) => {
    strip = s.fold([-1, TOP], [1, TOP], { where: isFront, side: [0, 1], toward: 1 });
  });
  F.step({ diagram: 3, label: 'Unfold the strip', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(strip, s.hinge([-1, TOP], [1, TOP], [0, 1], -1, 180, { ease: 'inOut' }));
  });

  // Each bottom corner up, both layers, so the side edge lies along the strip's crease: the line from
  // (∓1, TOP) at 45° meets the bottom at x = ∓S. The bottom keeps a flat stretch 2S wide (step 5 picture).
  F.step({ diagram: 4, label: 'Fold the bottom corners up', duration: 1.1 }, (s) => {
    s.fold(...CORNER_L, { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(...CORNER_R, { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // The front layer's strip folds down again on its crease, over the tops of the corner triangles.
  F.step({ diagram: 5, label: 'Fold the strip down', duration: 0.7 }, (s) => {
    s.fold([-1, TOP], [1, TOP], { where: isFront, side: [0, 1], toward: 1 });
  });
  F.step({ diagram: 5, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Seen from -z now: toward you is toward: -1, and model +x is on the left of the screen.
  // The back layer's strip folds down on the same line, level with the other strip.
  F.step({ diagram: 6, label: 'Fold the other strip down', duration: 0.7 }, (s) => {
    s.fold([-1, TOP], [1, TOP], { where: (f) => !isFront(f), side: [0, 1], toward: -1 });
  });

  // The top edges down to the centre line: every layer folds (photo 7 shows the patterned side and a
  // pink strip on the folded flap, which only the whole stack gives). The strips become the lapels.
  F.step({ diagram: 7, label: 'Fold the top edges to the centre', duration: 1.2 }, (s) => {
    s.fold(...EDGE_L, { side: [-0.9, TOP - 0.02], toward: -1, at: [0, 0.7] });
    s.fold(...EDGE_R, { side: [0.9, TOP - 0.02], toward: -1, at: [0.3, 1] });
  });
  F.step({ diagram: 7, label: 'Turn over again', duration: 0.8, ease: 'inOut', pose: { ry: 360, s: 1.5, ty: -0.45 }, arc: { tz: 0.3 } });

  // Seen from +z again: toward you is toward: 1.
  F.step({ diagram: 8, label: 'Open the top layers and squash', duration: 1.4, ease: 'inOut' }, (s) => {
    s.split(s.select((f) => part(f.sheet) !== 'flap'), [-1, MID], [1, MID]);
    const rise = s.rot([-1, MID], [1, MID], (d) => RISE * 180 * eases.inOut(d));
    s.attach(s.select((f) => part(f.sheet) === 'rise'), rise);
    for (const σ of [-1, 1] as const) {
      const k = squash(σ);
      const on = (p: Part): Filter => (f) => part(f.sheet) === p && Math.sign(f.sheet[0]) === σ;
      s.attach(s.select(on('upper')), s.rot(k.V, k.C, k.upper));
      s.attach(s.select(on('lower')), s.rot(k.V, k.B, k.lower), rise);
    }
  });

  // Step 8 (2): turn over. The back shows the lapels and the sleeves: the finished kimono.
  F.step({ diagram: 8, label: 'Turn over to finish', duration: 0.9, ease: 'inOut', pose: { ry: 540, s: 2.1, ty: -0.67 }, arc: { tz: 0.3 } });

  // The show: the kimono sways a little, as if hung on a line, and settles.
  F.step({ diagram: 8, label: 'Sway', duration: 1.6, ease: 'linear', path: (u) => ({ rz: 5 * Math.sin(2 * Math.PI * u) * (1 - u), ty: -0.03 * Math.sin(Math.PI * u) }) });
  F.step({ diagram: 8, label: 'Finished', duration: 0.8 });
  F.step({ diagram: 8, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
