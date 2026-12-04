import { Folder, eases, turn, v3, type Face, type Filter, type P2, type Vec3 } from 'origami-loaders';

/**
 * Pinwheel (draft header, finished in Phase 5).
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], white side up (colourDown).
 */

/** The crease of step 4 (y = -x) and of step 5 (y = x), in model space after step 3. */
const DIAG4: [P2, P2] = [[-1, 1], [1, -1]];
const DIAG5: [P2, P2] = [[-1, -1], [1, 1]];

/** Which part of the sheet a point is (see the header). */
type Part = 'mid' | 'end' | 'door' | 'tri' | 'A' | 'B';
function part([x, y]: P2): Part {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (ay < 0.5) return ax < 0.5 ? 'mid' : 'end';
  if (ax < 0.5) return ax + ay > 1 ? 'tri' : 'door';
  return ax > ay ? 'A' : 'B';
}

const R = Math.PI / 180;

/**
 * The collapse of one end (steps 6 and 7), worked out on the left end at the top; every other
 * quarter is its mirror image. One angle φ is driven: the door's inner triangle ('tri') turns up
 * about the step 4 diagonal L, from (-0.5, 0.5) to (0, 0), by φ, and carries the half of the door's
 * end square next to it ('B') flat with it. The back strip's end ('end') turns over toward you about
 * x = -0.5 by θ, and carries the other half of that square ('A'), which opens about the door's
 * hinge y = 0.5 by α. The sheet corner (-1, 1), where A and B meet, must be the same point on both
 * chains: that gives α = φ and θ as below (θ = 45° at φ = 90°, 180° at φ = 180°). Exact: no crease opens.
 */
function θOf(φ: number): number {
  const p = φ * R;
  const a0 = Math.atan2(0.5 * Math.sin(p), -0.5);
  const a1 = Math.atan2((Math.SQRT2 / 2) * Math.sin(p), -0.5 * Math.cos(p));
  return (a0 - a1) / R;
}
/** The driven angle across both steps: u runs 0 to 1 over steps 6 and 7 together. */
const φOf = (u: number) => 180 * eases.inOut(Math.min(1, Math.max(0, u)));

/** The axis a→b turned so that a positive turn carries `sidePt` toward +z. */
function upAxis(a: P2, b: P2, sidePt: P2): [Vec3, Vec3] {
  const u = [b[0] - a[0], b[1] - a[1]], v = [sidePt[0] - a[0], sidePt[1] - a[1]];
  return u[0] * v[1] - u[1] * v[0] > 0 ? [v3(a), v3(b)] : [v3(b), v3(a)];
}

function collapse(F: Folder, σ: number) {
  // Canonical points are written for the left end at the top; M mirrors them to end σ, half τ.
  const M = (τ: number) => (p: P2): P2 => [-σ * p[0], τ * p[1]];
  const isEnd = (f: { sheet: P2 }) => part(f.sheet) === 'end' && Math.sign(f.sheet[0]) === σ;
  const inQ = (τ: number, ...names: Part[]): Filter => (f) =>
    names.includes(part(f.sheet)) && Math.sign(f.sheet[0]) === σ && Math.sign(f.sheet[1]) === τ;
  const endAxis = upAxis(M(1)([-0.5, -1]), M(1)([-0.5, 1]), M(1)([-1, 0]));
  const aAxis = (τ: number) => upAxis(M(τ)([0, 0.5]), M(τ)([-1, 0.5]), M(τ)([-1, 0]));
  const triAxis = (τ: number) => upAxis(M(τ)([-0.5, 0.5]), M(τ)([0, 0]), M(τ)([-0.5, 0]));
  const label = σ < 0 ? 'left' : 'right';

  // Step 6: the doors' inner corners come out, the end starts to rise. φ: 0 to 90.
  F.step({ diagram: σ < 0 ? 6 : 8, label: `Pull the ${label} corners out`, duration: 0.9 }, (s) => {
    for (const τ of [1, -1]) {
      // The diagonal of the door's end square, where it will fold in half: (-0.5, 0.5) to (-1, 0) in the model.
      s.split(s.select((f) => inQ(τ, 'A', 'B')(f)), M(τ)([-0.5, 0.5]), M(τ)([-1, 0]));
    }
    const end = s.rot(...endAxis, (d) => θOf(φOf(d / 2)));
    s.attach(s.select(isEnd), end);
    for (const τ of [1, -1]) {
      s.attach(s.select(inQ(τ, 'A')), s.rot(...aAxis(τ), (d) => φOf(d / 2)), end);
      s.attach(s.select(inQ(τ, 'tri', 'B')), s.rot(...triAxis(τ), (d) => φOf(d / 2)));
    }
  });
  // Step 7: push the end in and flatten. φ: 90 to 180. Axes where the paper lies now.
  F.step({ diagram: σ < 0 ? 7 : 8, label: `Push the ${label} end in and flatten`, duration: 0.9 }, (s) => {
    const θ0 = θOf(90);
    const end = s.rot(...endAxis, (d) => θOf(φOf(0.5 + d / 2)) - θ0);
    s.attach(s.select(isEnd), end);
    for (const τ of [1, -1]) {
      const [a, b] = aAxis(τ);
      const a1 = turn(endAxis[0], endAxis[1], θ0, a), b1 = turn(endAxis[0], endAxis[1], θ0, b);
      s.attach(s.select(inQ(τ, 'A')), s.rot(a1, b1, (d) => φOf(0.5 + d / 2) - 90), end);
      s.attach(s.select(inQ(τ, 'tri', 'B')), s.rot(...triAxis(τ), (d) => φOf(0.5 + d / 2) - 90));
    }
  });
}

export function buildPinwheel() {
  // Viewer on +z throughout: a valley fold is toward: 1.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 1: two creases through the middle, bottom edge up to the top, then left edge over to the right.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half upward', duration: 0.7 }, (s) => {
    moved = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold the horizontal', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge([-1, 0], [1, 0], [0, -1], -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 1, label: 'Fold in half sideways', duration: 0.7 }, (s) => {
    moved = s.fold([0, -1], [0, 1], { side: [-1, 0], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold the vertical', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge([0, -1], [0, 1], [-1, 0], -1, 180, { ease: 'inOut' }));
  });

  // Step 2: left and right edges to the vertical centre crease, then unfold both.
  let movedL: Face[] = [], movedR: Face[] = [];
  F.step({ diagram: 2, label: 'Fold the sides to the centre', duration: 0.9 }, (s) => {
    movedL = s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
    movedR = s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
  });
  F.step({ diagram: 2, label: 'Unfold the sides', duration: 0.6, ease: 'inOut' }, (s) => {
    s.attach(movedL, s.hinge([-0.5, -1], [-0.5, 1], [-1, 0], -1, 180, { ease: 'inOut', at: [0, 0.8] }));
    s.attach(movedR, s.hinge([0.5, -1], [0.5, 1], [1, 0], -1, 180, { ease: 'inOut', at: [0.2, 1] }));
  });

  // Step 3: top and bottom edges to the horizontal centre crease: the doors, colour out.
  F.step({ diagram: 3, label: 'Fold top and bottom to the centre', duration: 0.9 }, (s) => {
    s.fold([-1, 0.5], [1, 0.5], { side: [0, 1], toward: 1, at: [0, 0.7] });
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1, at: [0.3, 1] });
  });

  // Steps 4 and 5: the two diagonals of the centre square, through every layer, each folded and unfolded.
  // Step 4 brings the circled (0.5, 0.5) onto (-0.5, -0.5): the line y = -x, upper-right side moves.
  F.step({ diagram: 4, label: 'Fold diagonally, corner to corner', duration: 0.8 }, (s) => {
    moved = s.fold(DIAG4[0], DIAG4[1], { side: [1, 1], toward: 1 });
  });
  F.step({ diagram: 4, label: 'Unfold the first diagonal', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(DIAG4[0], DIAG4[1], [1, 1], -1, 180, { ease: 'inOut' }));
  });
  // Step 5 brings the circled (-0.5, 0.5) onto (0.5, -0.5): the line y = x, upper-left side moves.
  F.step({ diagram: 5, label: 'Fold the other diagonal', duration: 0.8 }, (s) => {
    moved = s.fold(DIAG5[0], DIAG5[1], { side: [-1, 1], toward: 1 });
  });
  F.step({ diagram: 5, label: 'Unfold the second diagonal', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(DIAG5[0], DIAG5[1], [-1, 1], -1, 180, { ease: 'inOut' }));
  });

  // Steps 6 and 7 (left side), then step 8 (the right side the same way).
  collapse(F, -1);

  F.step({ diagram: 9, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 9, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
