import { Folder, side, within, type Face, type Filter, type P2 } from 'origami-loaders';
import { angleAbout, eases, track, turn, v3, type Pose, type Vec3 } from 'origami-loaders';

/**
 * The traditional origami seal, folded step for step from origami.me (https://origami.me/seal/),
 * which credits it as "Traditional design. Diagrams: Nick Robinson." Crease both diagonals, kite the
 * bottom edges in, turn over, fold the bottom corner up, turn over, bring each top edge in while its
 * folded flap swings down as an ear, bring the back corner down (a fish base), fold in half, then
 * inside reverse fold the neck, fold the two flippers forward, inside reverse fold the tail, the head
 * and the snout. Finished, the seal sits on its belly and nods.
 *
 * Sheet: the diamond with corners (0, ±1) and (±1, 0), white side toward you (colourDown), seen
 * from +z at the start. T = (0, 1) becomes the neck and head, B = (0, −1) the tail, the side
 * corners (±1, 0) the two flippers (the fish base's ears). The vertical diagonal is the belly, the
 * fold the model is folded in half on. From step 9 on the model is seen from −z, turned 90° so the
 * belly is along the bottom, the head on the left.
 *
 * Departures from the diagram:
 * - Step 6 and 7 each move three parts at once; the ear's two angles are worked out exactly from
 *   the kite flap's (earMotion). The track ends within a degree of flat, so the last frame snaps it.
 * - Step 9's picture is the plain back of the fish base with the ears out of sight, and steps 11 on
 *   show the flippers outside: the diagram turns the model over between 8 and 9 without saying so.
 *   The model turns it over as its own step.
 * - The tail crease is steeper than drawn (see TAIL_ANGLE), and the snout crease sits nearer the tip
 *   than drawn (see SNOUT_AT): the engine's reverse fold of the snout tears the head's crease
 *   otherwise. A sliver of the snout's tip shows just above the head's top edge at the end.
 * - Step 21, standing the flippers out square to the body so the seal stands, opens the model into
 *   3D and is left out.
 */

const t = Math.SQRT2 - 1;                 // tan 22.5°: where every kite crease meets the horizontal diagonal
const T: P2 = [0, 1], B: P2 = [0, -1];
const corner = (σ: number): P2 => [σ, 0];
/** The centre of the ear on side σ: the kite creases from T and from B meet here. */
const V = (σ: number): P2 => [σ * t, 0];
/** Step 2's crease from B runs on to the upper edge here. */
const P = (σ: number): P2 => [σ * (2 - Math.SQRT2), t];
/** Step 6's crease from T runs on to the lower edge here. */
const Q = (σ: number): P2 => [σ * (2 - Math.SQRT2), -t];
/** Step 4's fold line crosses the folded-in flap along V → M (on the sheet), M on the lower edge. */
const M = (σ: number): P2 => [σ * Math.SQRT1_2, Math.SQRT1_2 - 1];
const O: P2 = [0, 0];

// After step 9 the model is folded in half along x = 0 (the spine, the seal's belly). Model y runs
// along it: T (+y) is the neck end, B (−y) the tail end. Each flipper (an ear) is the triangle
// V, (0, 3 − 2√2), (0, −t): its tip points to the tail.
const SPINE: [P2, P2] = [[0, -1], [0, 1]];
/**
 * Step 11: the neck crease. Measured off diagrams 11 and 12: it leaves the spine at the middle of the
 * belly (below V) and leans 53° off the spine toward the neck. It runs through the flippers' upper
 * corners, which go into the neck with it, as on paper.
 */
const NECK_FOOT: P2 = [0, 0];
const NECK_ANGLE = (53 * Math.PI) / 180;
const NECK: [P2, P2] = [NECK_FOOT, [-Math.sin(NECK_ANGLE), NECK_FOOT[1] + Math.cos(NECK_ANGLE)]];

/** Is p on the same side of the line a → b as the corner on side σ? */
const outer = (a: P2, b: P2, p: P2, σ: number) => Math.sign(side(a, b, p)) === Math.sign(side(a, b, corner(σ)));

type Part = 'kite' | 'earUp' | 'earLowFront' | 'earLowBack' | 'flap' | 'body';
/** Which part of the paper a sheet point is, on its own side (σ = sign of x). */
function part(p: P2): Part {
  const σ = p[0] < 0 ? -1 : 1;
  const inBottomFlap = outer(B, P(σ), p, σ);           // step 2's flap: the triangle B, corner, P
  const beyondTopCrease = outer(T, Q(σ), p, σ);        // past the line T → V → Q
  if (inBottomFlap && beyondTopCrease) {
    if (p[1] > 0) return 'earUp';
    return outer(V(σ), M(σ), p, σ) ? 'earLowFront' : 'earLowBack';
  }
  if (inBottomFlap) return 'flap';
  if (p[1] > 0 && beyondTopCrease) return 'kite';
  return 'body';
}
const on = (σ: number, ...names: Part[]): Filter => (f) => σ * f.sheet[0] > 0 && names.includes(part(f.sheet));

/** The face among `faces` that has the sheet point `pt` as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`no face holds sheet point ${pt}`);
  return f;
}

/**
 * Steps 6 and 7, worked out exactly. Model space at step 5: the ear's upper half V, P, L lies on the
 * front with its corner L at (0, t); its lower front part V, O, L lies on it, joined along V → L.
 * The kite flap turns θ about T → V toward you; the lower part turns φ about V → O (down, over the
 * front); the upper half turns ψ about V → P and rides the kite flap. φ keeps |P L| the length it is
 * on the sheet, ψ brings L onto the lower part's L.
 */
function earMotion(σ: number) {
  const v = V(σ), p = P(σ), L0: Vec3 = [0, t, 0];
  const sk = turn(T, v, 10, v3(corner(σ)))[2] > 0 ? 1 : -1;      // the sign that turns the kite flap toward you
  const sl = σ < 0 ? 1 : -1;                                      // V → O runs +x on the left, −x on the right
  const PL = Math.hypot(p[0] - corner(σ)[0], p[1]);
  const θ = (d: number) => 180 * eases.inOut(d);
  const Lat = (φ: number) => turn(v, O, sl * φ, L0);
  const Pat = (u: number) => turn(T, v, sk * 180 * u, v3(p));
  const gap = (u: number, φ: number) => {
    const a = Lat(φ), b = Pat(u);
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - PL;
  };
  const φ = track(gap, 0, { ok: (_u, x) => x >= -1e-6 && x <= 180 + 1e-6 });
  const ψ = (u: number) => {
    const back = turn(T, v, -sk * 180 * u, Lat(φ(u)));
    return angleAbout(v, p, L0, back);
  };
  // Each ends exactly on a multiple of 90° (the tracked root lands within a degree of it), so the step ends flat.
  const snap = (f: (d: number) => number) => (d: number) => (d >= 1 ? Math.round(f(1) / 90) * 90 : f(d));
  return {
    kite: snap((d) => sk * θ(d)),
    low: snap((d) => sl * φ(θ(d) / 180)),
    up: snap((d) => ψ(θ(d) / 180)),
  };
}

/**
 * Steps 13 and 14: each flipper folds forward along a line from the ear's top corner V to the spine,
 * measured off diagram 13: it meets the spine 0.063 toward the tail from below V (25 px where the
 * ear's height, t, is 164 px).
 */
const FLIP: [P2, P2] = [[-t, 0], [0, -0.063]];
const isEar = (f: { sheet: P2 }) => part(f.sheet) === 'earUp' || part(f.sheet) === 'earLowFront';

/**
 * Steps 15 and 16: the tail crease. Measured off diagrams 15 and 16: it leaves the spine 0.41 of the
 * tail's length in from the tip B (model y = −0.59). The drawn line leans 20° off the spine, but the
 * fold's own arrow (the tip lands at 55° off the spine) and the finished picture show a steeper tail;
 * the picture wins: 28°, so the tip turns 56°.
 */
const TAIL_FOOT: P2 = [0, -0.59];
const TAIL_ANGLE = (28 * Math.PI) / 180;
const TAIL: [P2, P2] = [TAIL_FOOT, [-Math.sin(TAIL_ANGLE), TAIL_FOOT[1] - Math.cos(TAIL_ANGLE)]];

/** The neck after step 12: its folded edge (spine) runs from O to its tip, the reflection of T. */
const reflect = ([x, y]: P2, [a, b]: [P2, P2]): P2 => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const px = x - a[0], py = y - a[1], d = px * ux + py * uy;
  return [a[0] + 2 * d * ux - px, a[1] + 2 * d * uy - py];
};
const NECK_TIP = reflect(T, NECK);
/** Where the neck's open edge (the kite edge T → V, reflected) starts at the neck crease. */
const NECK_EDGE: P2 = (() => {
  const v = V(-1), [a, b] = NECK, dx = b[0] - a[0], dy = b[1] - a[1];
  // T + u (v − T) = a + w (b − a)
  const ex = v[0] - T[0], ey = v[1] - T[1];
  const det = ex * -dy - ey * -dx;
  const u = ((a[0] - T[0]) * -dy - (a[1] - T[1]) * -dx) / det;
  return [T[0] + u * ex, T[1] + u * ey];
})();
const along = (p: P2, q: P2, d: number): P2 => {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [p[0] + (d * (q[0] - p[0])) / L, p[1] + (d * (q[1] - p[1])) / L];
};
/**
 * Steps 17 and 18: the head crease, measured off diagram 17 (578 px to a unit there, from V to the
 * neck's tip): it meets the neck's folded edge 0.51 from the tip and its open edge 0.355 from the tip.
 */
const HEAD: [P2, P2] = [along(NECK_TIP, O, 0.51), along(NECK_TIP, NECK_EDGE, 0.355)];

/** The head after step 18: its folded edge runs from HEAD[0] to its tip, its open edge from HEAD[1]. */
const HEAD_TIP = reflect(NECK_TIP, HEAD);
/**
 * Steps 19 and 20: the snout. Diagram 19 draws the crease 11.6° off square to the head's open
 * (bottom) edge, crossing that edge 0.45 of the way in from the tip; "align the bottom edges" says
 * square. The tilt is the drawn one. The crossing is moved in to 0.3: any further from the tip, the
 * head's layers spread about a line that runs back to the head's own crease and that crease tears
 * (on paper the neck would flex with it; the engine's spread cannot reach past the head).
 */
const SNOUT_AT = 0.3;
const SNOUT_TILT_DEG = 11.6;
const SNOUT_TILT = (SNOUT_TILT_DEG * Math.PI) / 180;
const SNOUT: [P2, P2] = (() => {
  const L = Math.hypot(HEAD[1][0] - HEAD_TIP[0], HEAD[1][1] - HEAD_TIP[1]);
  const c = along(HEAD_TIP, HEAD[1], SNOUT_AT * L);
  const ux = (HEAD[1][0] - HEAD_TIP[0]) / L, uy = (HEAD[1][1] - HEAD_TIP[1]) / L;
  const k = SNOUT_TILT, dx = -uy * Math.cos(k) + ux * Math.sin(k), dy = ux * Math.cos(k) + uy * Math.sin(k);
  return [c, [c[0] + dx, c[1] + dy]];
})();

/** The seal's show: a slow rock back on its tail, the head lifting, and down again. */
const nod = (u: number): Partial<Pose> => ({
  rz: -5 * Math.sin(u * Math.PI * 2),
  ty: 0.03 * Math.sin(u * Math.PI * 2),
});

export function buildSeal() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 1: fold and unfold both diagonals. Facing you: the white side, folds toward you go to +z.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half sideways', duration: 0.7 }, (s) => {
    moved = s.fold(T, B, { side: corner(-1), toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(T, B, corner(-1), -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 1, label: 'Fold in half upward', duration: 0.7 }, (s) => {
    moved = s.fold(corner(-1), corner(1), { side: B, toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold again', duration: 0.42, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(corner(-1), corner(1), B, -1, 180, { ease: 'inOut' }));
  });

  // Step 2: the bottom edges to the centre line (a kite).
  F.step({ diagram: 2, label: 'Fold the bottom edges to the centre', duration: 0.9 }, (s) => {
    for (const σ of [-1, 1]) s.fold(B, P(σ), { side: corner(σ), toward: 1, at: σ < 0 ? [0, 0.7] : [0.3, 1] });
  });

  // Step 3: turn over. Seen from −z now: toward you is −1.
  F.step({ diagram: 3, label: 'Turn over', duration: 0.6, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Step 4: the bottom corner up to the top corner, along the horizontal diagonal.
  F.step({ diagram: 4, label: 'Fold the bottom corner up', duration: 0.8, pose: { s: 1.5, ty: -0.6 } }, (s) => {
    s.fold(corner(-1), corner(1), { side: B, toward: -1 });
  });

  // Step 5: turn over again. Seen from +z: toward you is +1.
  F.step({ diagram: 5, label: 'Turn over again', duration: 0.6, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });

  // Steps 6 and 7: each top edge comes in to the centre along the crease T → V, and the folded-in
  // flap below it (the ear) swings down, folding in half along the horizontal diagonal. The part of
  // the ear that step 4 folded up over the front opens back down about that same line. One driven
  // angle (the kite flap); the ear's two angles are solved so the ear's corner stays one point.
  const fishSide = (diagram: number, σ: number, label: string) =>
    F.step({ diagram, label, duration: 1.2 }, (s) => {
      s.split(s.select((f) => f.flat && f.sheet[1] > 0 && on(σ, 'kite', 'body')(f)), T, V(σ));
      const a = earMotion(σ);
      const kite = s.rot(T, V(σ), (d) => a.kite(d));
      const up = s.rot(V(σ), P(σ), (d) => a.up(d));
      const low = s.rot(V(σ), O, (d) => a.low(d));
      s.attach(s.select(on(σ, 'kite')), kite);
      s.attach(s.select(on(σ, 'earUp')), up, kite);
      s.attach(s.select(on(σ, 'earLowFront')), low);
    });
  fishSide(6, -1, 'Fold the left edge in, the flap swings down');
  fishSide(7, 1, 'Fold the right edge in, the flap swings down');

  // Step 8: the bottom half, folded up behind since step 4, comes back down along the same line.
  // The ears stay where they lie on the front; the ear's back part rides down with the bottom half.
  F.step({ diagram: 8, label: 'Bring the back corner down', duration: 1.0, pose: { s: 1.2, ty: 0 } }, (s) => {
    s.fold(corner(-1), corner(1), { where: (f) => f.sheet[1] < 0 && part(f.sheet) !== 'earLowFront', side: [0, 0.5], toward: -1 });
  });

  // Step 9's picture is the plain back of the fish base, with the ears out of sight: the diagram turns
  // it over without saying so. Seen from −z now: toward you is −1, and model +x is on the screen's left.
  F.step({ diagram: 9, label: 'Turn the fish base over', duration: 0.6, ease: 'inOut', pose: { ry: 540 }, arc: { tz: 0.3 } });
  F.step({ diagram: 9, label: 'Fold in half', duration: 0.9 }, (s) => {
    s.fold(T, B, { side: [0.2, 0], toward: -1 });
  });

  F.step({ diagram: 10, label: 'Rotate', duration: 0.9, ease: 'inOut', pose: { rz: -90, s: 1.15 } });

  // Seen from −z: toward you is −1. The near half (nearer −z, the viewer) is the sheet's +x half;
  // insideReverse wants the half nearer +z: the sheet's −x half.
  const front: Filter = (f) => f.sheet[0] < 0;
  let inNeck: Filter = () => false;
  let inFlipper: Filter = () => false;
  let inHead: Filter = () => false;
  F.step({ diagram: 11, label: 'Fold the neck up', duration: 0.8 }, (s) => {
    moved = s.fold(NECK[0], NECK[1], { side: T, toward: -1 });
  });
  F.step({ diagram: 11, label: 'Unfold the neck', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(NECK[0], NECK[1], T, 1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 12, label: 'Inside reverse fold the neck', duration: 1.2, ease: 'inOut', pose: { s: 1.6, tx: -0.35, ty: -0.4 } }, (s) => {
    inNeck = within(s.insideReverse(s.select((f) => f.flat), NECK, { side: T, spine: SPINE, front }));
  });

  // Step 13: the front flipper (the sheet's +x ear, nearest you at −z) folds forward, toward you.
  F.step({ diagram: 13, label: 'Fold the front flipper', duration: 0.8 }, (s) => {
    inFlipper = within(s.fold(FLIP[0], FLIP[1], { where: (f) => isEar(f) && !inNeck(f) && f.sheet[0] > 0, side: [-0.1, -0.3], toward: -1 }));
  });
  // Step 14: the same behind: the −x ear, at +z, folds away from you.
  F.step({ diagram: 14, label: 'Fold the back flipper', duration: 0.8 }, (s) => {
    const back = within(s.fold(FLIP[0], FLIP[1], { where: (f) => isEar(f) && !inNeck(f) && f.sheet[0] < 0, side: [-0.1, -0.3], toward: 1 }));
    const fr = inFlipper;
    inFlipper = (f) => fr(f) || back(f);
  });

  // Steps 15 and 16: crease the tail, then inside reverse fold it up.
  F.step({ diagram: 15, label: 'Fold the tail up', duration: 0.8 }, (s) => {
    moved = s.fold(TAIL[0], TAIL[1], { where: (f) => !inFlipper(f), side: B, toward: -1 });
  });
  F.step({ diagram: 15, label: 'Unfold the tail', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(TAIL[0], TAIL[1], B, 1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 16, label: 'Inside reverse fold the tail', duration: 1.1, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && !inFlipper(f) && !inNeck(f) && f.model[0] > -0.5 && f.model[1] < -0.1), TAIL, { side: B, spine: SPINE, front, local: true });
  });

  // Steps 17 and 18: crease the head across the neck, then inside reverse fold it down to the left.
  F.step({ diagram: 17, label: 'Fold the head over', duration: 0.8 }, (s) => {
    moved = s.fold(HEAD[0], HEAD[1], { where: inNeck, side: NECK_TIP, toward: -1 });
  });
  F.step({ diagram: 17, label: 'Unfold the head', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(HEAD[0], HEAD[1], NECK_TIP, 1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 18, label: 'Inside reverse fold the head', duration: 1.1, ease: 'inOut', pose: { s: 1.96, tx: -0.51, ty: -0.58 } }, (s) => {
    inHead = within(s.insideReverse(s.select((f) => f.flat && inNeck(f)), HEAD, { side: NECK_TIP, spine: [O, NECK_TIP], front, local: true }));
  });

  // Steps 19 and 20: crease the tip of the head, then inside reverse fold it back into the head.
  F.step({ diagram: 19, label: 'Fold the snout over', duration: 0.7 }, (s) => {
    moved = s.fold(SNOUT[0], SNOUT[1], { where: inHead, side: HEAD_TIP, toward: -1 });
  });
  F.step({ diagram: 19, label: 'Unfold the snout', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(SNOUT[0], SNOUT[1], HEAD_TIP, 1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 20, label: 'Inside reverse fold the snout', duration: 1.0, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && inHead(f)), SNOUT, { side: HEAD_TIP, spine: [HEAD[0], HEAD_TIP], front, local: true });
  });

  // Step 21 stands the flippers out square to the body so the seal stands up: that opens the model
  // into 3D and is left out. The finished seal nods, its head rising and settling.
  F.step({ diagram: 21, label: 'Nod', duration: 1.7, ease: 'linear', path: nod });

  F.step({ diagram: 21, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
