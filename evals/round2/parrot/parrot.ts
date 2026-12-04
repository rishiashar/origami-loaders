import { Folder, angleAbout, eases, inside, turn, type Face, type Filter, type P2, type StepBuilder, type Vec3 } from 'origami-loaders';

/**
 * The traditional parrot (origami.me's "easy origami parrot"): a sitting bird with a white head and
 * a hooked beak, coloured body, two feet and a pleated tail.
 *
 * Diagram: https://origami.me/parrot/, credited there as "Traditional design. Diagrams: Kelly Tan".
 * Twelve steps, folded here in the diagram's order, one model step per diagram step (step 1 is a
 * fold and an unfold; step 7, "repeat on the left", is an unfold and a squash).
 *
 * Sheet: a diamond, corners (0, ±1) and (±1, 0). White side up: compile({ colourDown: true }), and
 * the view is never turned over, so the viewer is on +z and a valley fold is toward: 1 throughout.
 * - The top corner (0, 1) becomes the white triangle folded behind in step 3; it shows as the white
 *   of the head once the model is folded in half.
 * - The side corners (±1, 0) end as the feet: the kite flaps are squashed (steps 6 and 7) into flaps
 *   that hang down, and step 8 folds them up and out.
 * - The bottom corner (0, −1) is the tail, pleated in step 9.
 * - The point (0, √2 − 1) of the centre line, the top of the model after step 3, is reversed inside
 *   as the beak in step 12. After step 10 the sheet's right half lies nearer the viewer.
 *
 * Finished, the parrot bobs its head twice (the whole model rocks on a path: the beak's crease is
 * buried between the layers, so no part can move on its own), then leaves.
 *
 * Departures from the diagram, and choices it leaves open:
 * - Step 6's squash is worked out exactly (see squash() below); nothing in it is a swing or a roll.
 * - Step 11 says "a quarter turn"; diagram 12 and the finished picture show the back sloping 22°, so
 *   the view turns 68° (the picture wins).
 * - Diagram 11 draws the white of the head reaching most of the way down the back; diagram 12 and the
 *   finished picture (and this model) have it reaching half way. Diagram 11 is not to scale.
 * - The pleat lines (step 9) and the beak (step 12) have no exact reference points: measured off
 *   the pictures, as the constants below say. The beak is longer than diagram 12's arrow suggests,
 *   to match the finished picture.
 * - The inside reverse fold spreads the body's two halves a little while the beak passes between
 *   them (without `local`): real paper opens the same way. With `local` and only the head's faces,
 *   the head tore from the body, because the big faces that run from the head into the body are not
 *   cut where the spread would bend them.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const BOTTOM: P2 = [0, -1];
/** √2 − 1: the kite flaps' corners land on the centre line at (0, K); step 3 folds on y = K. */
const K = Math.SQRT2 - 1;
/** A far point on the kite crease from the bottom corner, 22.5° off the centre line, on side σ. */
/** The top of the model after step 3, where both step 4 creases start. */
const TOP: P2 = [0, K];
/** Where the step 4 corners land on the centre line: (0, 2K − 1). The step 6 dotted line starts here. */
const CENTRE: P2 = [0, 2 * K - 1];
const kiteFar =(σ: number): P2 => [σ * 3 * Math.sin(Math.PI / 8), -1 + 3 * Math.cos(Math.PI / 8)];

/** The kite flap on side σ, as a region of the flat sheet. */
const KITE = (σ: number): P2[] => [[0, -1], [σ, 0], [σ * (2 - Math.SQRT2), K]];
type Part = 'kiteR' | 'kiteL' | 'top' | 'main';
/** Which part of the paper a sheet point is: a kite flap, the white top triangle, or the main sheet. */
function part(p: P2): Part {
  if (inside(KITE(1), p)) return 'kiteR';
  if (inside(KITE(-1), p)) return 'kiteL';
  if (p[1] > K) return 'top';
  return 'main';
}
const is = (...parts: Part[]): Filter => (f) => parts.includes(part(f.sheet));

/*
 * The squash (diagram step 6, and step 7 on the left), worked out exactly. Three parts turn about
 * three lines through V = (σK, 0), the point where the step 4 crease meets the side edge:
 * - M, the main sheet and the white triangle behind it above the step 4 crease, turns θ toward you
 *   about the step 4 crease V → TOP, as in step 4.
 * - B, the kite flap between that crease and the dotted line CENTRE → V, turns φ toward you about
 *   the dotted line: it opens from the centre and turns over.
 * - A, the kite flap above the step 4 crease, is joined to M along the kite crease and to B along
 *   the step 4 crease. It rides on M and turns about the kite crease by ψ.
 * Round V the four creases are 67.5° apart, so the four parts make a spherical rhombus. Its
 * diagonals cross square, which gives θ in closed form from φ (the far corner of A lies on the
 * mirror of CENTRE's direction across the bisector of TOP's two positions), and then ψ = φ exactly
 * (checked to 1e-15). At the end the kite crease lies flat again: M and A make one flat piece, and
 * TOP's corner of the kite flap lands at (σK, K − 1).
 */
const KC = (σ: number): P2 => [σ * (2 - Math.SQRT2), K];
const V = (σ: number): P2 => [σ * K, 0];
const v3p = (p: P2): Vec3 => [p[0], p[1], 0];
const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit3 = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
/** The two ends of a crease, ordered so that a positive right-handed turn lifts p toward +z. */
function lifting(a: P2, b: P2, p: P2): [P2, P2] {
  return turn(a, b, 10, v3p(p))[2] > 0 ? [a, b] : [b, a];
}
function squashAngles(σ: number) {
  const v = v3p(V(σ));
  const mAxis = lifting(TOP, V(σ), KC(σ));
  const bAxis = lifting(CENTRE, V(σ), TOP);
  const c1 = unit3(sub3(v3p(TOP), v)), c2 = unit3(sub3(v3p(CENTRE), v));
  /** θ for a given φ: the closed form above. */
  const θ = (φ: number) => {
    if (φ <= 1e-9) return 0;
    if (φ >= 180 - 1e-9) return 180;
    const c1p = unit3(sub3(turn(bAxis[0], bAxis[1], φ, v3p(TOP)), v));
    const m = unit3([c1[0] + c1p[0], c1[1] + c1p[1], c1[2] + c1p[2]]);
    const k2 = 2 * (c2[0] * m[0] + c2[1] * m[1] + c2[2] * m[2]);
    const k: Vec3 = [v[0] + k2 * m[0] - c2[0], v[1] + k2 * m[1] - c2[1], v[2] + k2 * m[2] - c2[2]];
    const a = angleAbout(mAxis[0], mAxis[1], v3p(KC(σ)), k);
    return a < -1 ? a + 360 : a;
  };
  /** The step drives (θ + φ) / 2 so that B does not run far ahead of M at the start. */
  const φOf = (t: number) => {
    let lo = 0, hi = 180;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ((m + θ(m)) / 2 < t) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  return { mAxis, bAxis, θ, φOf };
}

/**
 * Step 9's pleat, measured off diagram 9 (valley at y = −0.57, mountain at −0.70) and the result in
 * diagram 10 (the band from −0.42 to −0.55, the tip at −0.72): valley −0.56, mountain −0.69.
 */
const PLEAT_V = -0.56;
const PLEAT_M = -0.69;

/** Step 11's turn of the view, measured off diagram 12 (see step 11). */
const ROTATE = 68;

/**
 * Step 12's beak. The beak ends pointing 71° round from where the point lay, toward the belly
 * (measured off the finished picture): 161° in model space (90° is up). Where the crease meets the
 * spine: diagram 12's arrow suggests 0.17 below the tip, but that beak barely shows past the front
 * edge, while the finished picture's beak is about a quarter of the back's length; 0.26 matches the
 * finished picture. The page's tip says the beak's length is the folder's choice.
 */
const BEAK = 0.26;
const BEAK_DIR = 161;

/** The flap the squash makes on side σ, as a region of the sheet: the kite flap round the corner (σ, 0). */
const FLAP = (σ: number): P2[] => [[σ * K, 0], [σ * (2 - Math.SQRT2), K], [σ, 0], [σ * (2 - Math.SQRT2), -K]];
/** A far point on the step 8 line from CENTRE, 11.25° below the horizontal, on side σ. */
const wingLine = (σ: number): P2 => [σ * Math.cos(Math.PI / 16), CENTRE[1] - Math.sin(Math.PI / 16)];

/** The squash on side σ (1 right, −1 left), in one step. */
function squash(s: StepBuilder, σ: number) {
  const kite: Part = σ > 0 ? 'kiteR' : 'kiteL';
  const { mAxis, bAxis, θ, φOf } = squashAngles(σ);
  // The dotted line is a new crease in the kite flap only: cut that layer along it first.
  s.split(s.select(is(kite)), CENTRE, V(σ));
  const M = s.select((f) => {
    const [x, y] = f.sheet, p = part(f.sheet);
    if (p === 'main') return σ * x > 0 && σ * x + y > K;
    if (p === 'top') return σ * x > y - K;
    return false;
  });
  const A = s.select((f) => part(f.sheet) === kite && f.sheet[1] > 0);
  const Bpoly: P2[] = [[σ, 0], [σ * K, 0], [σ * (2 - Math.SQRT2), -K]];
  const B = s.select((f) => part(f.sheet) === kite && inside(Bpoly, f.sheet));
  const φ = (d: number) => φOf(180 * eases.inOut(d));
  const jM = s.rot(mAxis[0], mAxis[1], (d) => θ(φ(d)));
  const jB = s.rot(bAxis[0], bAxis[1], φ);
  const jA = s.rot(V(σ), KC(σ), (d) => σ * φ(d)); // mirrored on the left: the opposite turn
  s.attach(M, jM);
  s.attach(B, jB);
  s.attach(A, jA, jM);
}

/** Two quick nods: the model tips head-down about its feet and back. Zero at both ends. */
const bob = (u: number) => {
  const w = Math.sin(2 * Math.PI * u) ** 2 * Math.sin(Math.PI * u);
  return { rz: 6 * w, ty: -0.02 * w };
};

export function buildParrot() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // 1: fold in half on the vertical diagonal, and unfold.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half on the diagonal', duration: 0.7 }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [1, 0], -1, 180, { ease: 'inOut' }));
  });

  // 2: the kite. Each crease halves the 45° between a bottom edge and the centre line.
  F.step({ diagram: 2, label: 'Fold the bottom edges to the centre', duration: 0.9 }, (s) => {
    s.fold(BOTTOM, kiteFar(-1), { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(BOTTOM, kiteFar(1), { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // 3: the white top triangle goes behind, on the line through the kite's wide corners (y = K).
  F.step({ diagram: 3, label: 'Mountain fold the white triangle behind', duration: 0.9 }, (s) => {
    s.fold([-1, K], [1, K], { side: [0, 1], toward: -1 });
  });

  // 4: each top edge onto the centre line. The crease halves the 90° at the top (0, K): it runs at 45°
  // down to the side edge at (±K, 0), and the corner (±(2 − √2), K) lands on the centre at CENTRE.
  // Every layer folds: the kite flap, the main sheet and the white triangle behind.
  let topR: Face[] = [], topL: Face[] = [];
  F.step({ diagram: 4, label: 'Fold the top edges to the centre', duration: 0.9, pose: { s: 1.5, ty: 0.45 } }, (s) => {
    topL = s.fold(TOP, [-K, 0], { side: [-0.5, K], toward: 1, at: [0, 0.7] });
    topR = s.fold(TOP, [K, 0], { side: [0.5, K], toward: 1, at: [0.3, 1] });
  });

  // 5: the right flap goes back up; the crease stays.
  F.step({ diagram: 5, label: 'Unfold the top right flap', duration: 0.6, ease: 'inOut' }, (s) => {
    s.attach(topR, s.hinge(TOP, [K, 0], [0.5, K], -1, 180, { ease: 'inOut' }));
  });

  // 6: the squash: the kite flap opens from the centre and turns over on the dotted line, while the
  // layers under it fold down on the step 4 crease again. The corner meets the centre point.
  F.step({ diagram: 6, label: 'Open and squash the right flap', duration: 1.4 }, (s) => squash(s, 1));

  // 7: steps 5 and 6 again on the left.
  F.step({ diagram: 7, label: 'Unfold the top left flap', duration: 0.6, ease: 'inOut' }, (s) => {
    s.attach(topL, s.hinge(TOP, [-K, 0], [-0.5, K], -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 7, label: 'Open and squash the left flap', duration: 1.4 }, (s) => squash(s, -1));

  // 8: each flap's lower edge up onto the dotted crease. The flap's lower edge leaves CENTRE at −45°
  // and the crease at 22.5°, so the fold line halves them: −11.25°. Both layers of the flap fold.
  F.step({ diagram: 8, label: 'Fold the flaps up to the crease', duration: 0.9 }, (s) => {
    for (const σ of [-1, 1]) {
      s.fold(CENTRE, wingLine(σ), { where: (f) => inside(FLAP(σ), f.sheet), side: [σ * K, K - 1], toward: 1, at: σ < 0 ? [0, 0.7] : [0.3, 1] });
    }
  });

  // 9: the tail pleat, in one motion. The mountain fold is written first so the tip turns about it
  // and then rides the valley fold that lifts the strip: the tip ends in front, the same way up.
  F.step({ diagram: 9, label: 'Pleat the tail', duration: 1.2 }, (s) => {
    s.fold([-1, PLEAT_M], [1, PLEAT_M], { side: [0, -1], toward: -1, ease: 'inOut' });
    s.fold([-1, PLEAT_V], [1, PLEAT_V], { side: [0, -1], toward: 1, ease: 'inOut' });
  });

  // 10: in half, right onto left, on the centre line. The sheet's right half (x > 0) now lies nearer
  // the viewer (+z), the left half behind it; the spine is the centre line x = 0, on the right.
  F.step({ diagram: 10, label: 'Fold in half from right to left', duration: 1.0 }, (s) => {
    s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 });
  });

  // 11: a quarter turn counter-clockwise. The text says 1/4; diagram 12 and the finished picture
  // show the back (the spine) sloping down from the head to the tail at about 22°, so the turn is
  // 68°: the picture wins. Model +y (the head) now points up and to the left.
  F.step({ diagram: 11, label: 'Rotate a quarter turn', duration: 0.9, ease: 'inOut', pose: { rz: ROTATE, s: 1.9, tx: -0.36, ty: 0.39 } });

  // 12: the beak, an inside reverse fold of the top point (0, K) between the two halves. The spine is
  // the centre line; the half nearer +z is the sheet's right half (step 10).
  F.step({ diagram: 12, label: 'Inside reverse fold the beak', duration: 1.1 }, (s) => {
    const a = (((90 + BEAK_DIR) / 2) * Math.PI) / 180;   // the crease halves "lies now" (90°) and "ends"
    const S: P2 = [0, K - BEAK];
    s.insideReverse(s.select((f) => f.flat), [S, [S[0] + Math.cos(a), S[1] + Math.sin(a)]], {
      side: [-0.02, K - 0.03], spine: [[0, -1], [0, 1]], front: (f) => f.sheet[0] > 0,
    });
  });

  // The show: the parrot bobs its head, the whole model rocking forward and back on its feet.
  F.step({ diagram: 12, label: 'The parrot bobs', duration: 1.6, ease: 'linear', path: bob });

  F.step({ diagram: 12, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
