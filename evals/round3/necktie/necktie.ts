import { Folder, eases, type Pose, intersect, side, turn, v3, sub, dot, cross, unit, type Face, type P2, type Vec3 } from 'origami-loaders';

/**
 * A necktie, a traditional design: a kite whose top corner is folded down and back up to make the knot,
 * with each side folded over across the knot and its corner squashed flat. Finished, it is turned over
 * to the plain side and sways on its knot.
 *
 * Source: origami.me, "How to Fold an Origami Tie", https://origami.me/necktie/
 * Credit on the page: "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."
 *
 * Followed: steps 1, 3, 4, 5, 6, 8, 9 and 10, and the turn-over of the finished picture.
 * Left out: step 2, a pinch that only marks the centre of the sheet (y = 0, the line of step 5).
 * Merged: step 7 (the squash) into step 6, and step 8 ("repeat 6 and 7") is one step too. On paper step 6
 *   bunches the band's corner and step 7 squashes it; paper that does not bend cannot bunch, so the
 *   corner opens and lies down as the side comes over. Folded as two steps, with the corner left
 *   standing between them, the engine stacked the side under the paper it lands on.
 * Changed: step 10's tip goes behind the top flap on paper (a mountain fold). It cannot turn down
 *   through the flap it lies on, so it turns up and slides in under the top flap (tuck); it ends in
 *   the same place, between the top flap and the squash flap under it.
 * Added: the left side's corner C lands 0.02 past the right side's fold line, so the right fold in
 *   step 8 carries that tip of the left side over with it, as a fold through every layer does.
 *
 * Measured: B, where step 6's fold line meets the lower-left edge (y = -0.711, off step-06.png), and
 *   TOP_FOLD, step 9's line (y = 0.024, off step-09.png). Exact: the kite (22.5°), BROW (step 4 puts
 *   the corner where the kite's flaps end), step 5 on the pinch (y = 0), the rest of step 6's line (the
 *   band's corner C onto the dotted line x = XT), H and L (Kawasaki at H), the motion round H (one
 *   degree of freedom, worked out in closed form: cornerTurn), and step 10's line (the edge of the
 *   squash flap, as drawn on step-10.png).
 *
 * Sheet coordinates: the diamond with corners (0, ±1) and (±1, 0), white side up at the start
 * (colourDown). The view is not turned over at the start: the viewer is on +z and a valley fold is
 * toward: 1. The bottom corner (0, -1) is the tie's point. The side corners (±1, 0) fold in to the
 * centre line in step 3. The top corner (0, 1) folds down in step 4, rides back up in step 5, folds
 * down over the knot in step 9, and its tip is the flap tucked in step 10.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Step 1: the vertical diagonal, folded and unfolded. */
const MID: [P2, P2] = [[0, -1], [0, 1]];

/** Step 3: the kite. Each crease leaves the top corner 22.5° off the centre line (it halves the 45° between edge and centre). */
const TOP: P2 = [0, 1];
const K = Math.tan((22.5 * Math.PI) / 180);
/** A far point on the kite crease on side σ (x = σ·K·(1 − y)). */
const kiteEnd = (σ: number): P2 => [σ * K * 3, 1 - 3];
/** Where the kite flaps' corners land on the centre line, and where the flaps meet the lower edges: y = 1 − √2. */
const KITE_Y = 1 - Math.SQRT2;
/** Step 4: the top corner comes down onto (0, KITE_Y), so the crease is halfway: y = 1 − √2/2. */
const BROW = (1 + KITE_Y) / 2;

/** Where a sheet point lies after the kite fold (step 3): a flap point is mirrored across its crease. */
function afterKite([x, y]: P2): P2 {
  const σ = x < -K * (1 - y) ? -1 : x > K * (1 - y) ? 1 : 0;
  if (!σ) return [x, y];
  const a = (22.5 * Math.PI) / 180;
  const u: P2 = [σ * Math.sin(a), -Math.cos(a)];   // down the crease from the top corner
  const vx = x - TOP[0], vy = y - TOP[1];
  const d = vx * u[0] + vy * u[1];
  return [TOP[0] + 2 * d * u[0] - vx, TOP[1] + 2 * d * u[1] - vy];
}

type Part = 'tri' | 'band' | 'body';
/**
 * Which part of the paper a sheet point is, by where it lay after the kite fold: 'tri' above the
 * step 4 crease (the top corner, folded down), 'band' between that crease and the centre pinch (folded
 * down in step 5), 'body' below the centre.
 */
function part(p: P2): Part {
  const q = afterKite(p);
  return q[1] > BROW ? 'tri' : q[1] > 0 ? 'band' : 'body';
}


/** Where a sheet point lies after step 5, in the model (seen from +z): the corner folded down in step 4
 * rides the band, and the band turns down about y = 0. */
function after5(p: P2): P2 {
  const q = afterKite(p);
  const k = part(p);
  return k === 'tri' ? [q[0], q[1] - 2 * BROW] : k === 'band' ? [q[0], -q[1]] : q;
}

/** Steps 6 and 7, the left side (all positions as the paper lies after step 5, seen from +z).
 * C: the band's top-left corner. X: its lower-left corner, on the crease that joins the band to the
 * corner behind it. XT: half the width of that corner at y = 0, the dotted line of step 6. */
const C: P2 = [-K, 0];
const X: P2 = [-BROW, -BROW];
const XT = K * (1 - 2 * BROW);
/** Measured off step-06.png: where the fold line meets the lower-left edge (y = -0.711). */
const B: P2 = [-1 + 0.711, -0.711];
/** The fold line runs through B and puts C on the dotted line x = XT: it is the perpendicular bisector of
 * C and the point on x = XT as far from B as C is. A: where it crosses y = 0. */
const C_LANDS: P2 = [XT, B[1] + Math.sqrt((C[0] - B[0]) ** 2 + (C[1] - B[1]) ** 2 - (XT - B[0]) ** 2)];
const A: P2 = (() => {
  const m: P2 = [(C[0] + C_LANDS[0]) / 2, (C[1] + C_LANDS[1]) / 2];
  const d: P2 = [-(C_LANDS[1] - C[1]), C_LANDS[0] - C[0]];
  return intersect(m, [m[0] + d[0], m[1] + d[1]], [-1, 0], [1, 0])!;
})();
/** H: where the fold line crosses the crease between band and corner. Four creases meet there: the fold
 * line H→A, the squash's crease on the band H→C, the band/corner crease H→X (folded flat at the start,
 * open at the end), and the squash's crease on the corner H→L. */
const H: P2 = intersect(B, A, [-1, -BROW], [1, -BROW])!;
const deg = (p: P2) => (Math.atan2(p[1] - H[1], p[0] - H[0]) * 180) / Math.PI;
/** L lies on the corner's left edge, at the angle that lets the paper round H lie flat at the end
 * (Kawasaki: the band is turned over against the corner, so its angles count the other way). */
const L: P2 = (() => {
  const a = ((deg(A) + 180 - deg(C)) * Math.PI) / 180;
  return intersect(H, [H[0] + Math.cos(a), H[1] + Math.sin(a)], X, [0, 1 - 2 * BROW])!;
})();

/** The turn of the corner about H→L once the left side has turned `ρA` about H→A. The band's piece H-C-X
 * keeps its angle at H between the crease to X (riding the corner) and the crease to C (riding the left side). */
const lH = unit(sub(v3(L), v3(H))), x0 = unit(sub(v3(X), v3(H))), c0 = unit(sub(v3(C), v3(H)));
const CORNER = dot(x0, c0);
function cornerTurn(ρA: number): number {
  if (ρA >= 180 - 1e-9) return 180;
  if (ρA <= 1e-9) return 0;
  const c: Vec3 = unit(sub(turn(H, A, ρA, v3(C)), v3(H)));
  const lx = dot(lH, x0), lc = dot(lH, c);
  const P = dot(x0, c) - lx * lc, Q = dot(cross(lH, x0), c), R = CORNER - lx * lc;
  const r = Math.hypot(P, Q);
  return ((Math.atan2(Q, P) - Math.acos(Math.max(-1, Math.min(1, R / r)))) * 180) / Math.PI;
}
type Piece = 'left' | 'bandCorner' | 'corner' | 'still';
/** Which piece of the left-side motion a sheet point is in. */
function piece(p: P2): Piece {
  const q = after5(p), k = part(p);
  if (k === 'tri') return side(H, L, q) > 0 ? 'corner' : 'still';
  if (side(B, A, q) <= 0) return 'still';
  return k === 'band' && side(H, C, q) > 0 ? 'bandCorner' : 'left';
}

/** Mirror across the line a→b. */
function reflect(p: P2, a: P2, b: P2): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
  const vx = p[0] - a[0], vy = p[1] - a[1], t = vx * ux + vy * uy;
  return [a[0] + 2 * t * ux - vx, a[1] + 2 * t * uy - vy];
}
/** Where a sheet point lies after step 6 (all of its turns are half turns, so each is a mirror in the
 * plane): the left side across A-B, the corner across H-L, the band's corner across H-X and then H-L. */
function after6(p: P2): P2 {
  const q = after5(p), pc = piece(p);
  if (pc === 'left') return reflect(q, B, A);
  if (pc === 'corner') return reflect(q, H, L);
  if (pc === 'bandCorner') return reflect(reflect(q, H, [1, -BROW]), H, L);
  return q;
}
/** Step 8, the right side: the mirror image of step 6's lines. */
const mirror = (p: P2): P2 => [-p[0], p[1]];
const [AR, BR, HR, CR, XR, LR] = [A, B, H, C, X, L].map(mirror);
type PieceR = Piece | 'tip';
/** Which piece of the right side's motion a sheet point is in. 'tip': the left side's corner C, which
 * step 6 put just past the right side's fold line (by 0.02), is folded with the right side. */
function pieceR(p: P2): PieceR {
  if (piece(p) !== 'still') return side(BR, AR, after6(p)) < 0 ? 'tip' : 'still';
  const q = after5(p), k = part(p);
  if (k === 'tri') return side(HR, LR, q) < 0 ? 'corner' : 'still';
  if (side(BR, AR, q) >= 0) return 'still';
  return k === 'band' && side(HR, CR, q) < 0 ? 'bandCorner' : 'left';
}

/** The show: the tie swings a little on its knot, two swings dying away (rz turns it about model (0, 0), the
 * top of the knot). 0 at both ends. */
const sway = (u: number): Partial<Pose> => ({ rz: 4 * Math.sin(u * Math.PI * 4) * (1 - 0.5 * u) });

/** Step 9: the top corner comes down on a line just above the knot's top edge (y = 0). Measured off
 * step-09.png: the dotted line is 28 px above that edge, the corner 485 px above it (0.414): y = 0.024. */
const TOP_FOLD = 0.024;

/** Step 10: the corner folded down in step 9 (the top flap), and the line its tip folds behind on: the
 * lower edge of the right squash's flap, from where the band's right corner landed to H on the right. */
const isTopFlap = (p: P2) => part(p) === 'tri' && piece(p) === 'still' && pieceR(p) === 'still' && after5(p)[1] > TOP_FOLD;
const TUCK: [P2, P2] = [mirror(C_LANDS), HR];

export function buildNecktie() {
  // Starts as a square (the diamond turned 45°): step 1 turns it 45° clockwise to a diamond.
  const F = new Folder({ rx: -20, rz: 45, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square, white side up', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  F.step({ diagram: 1, label: 'Turn it to a diamond', duration: 0.7, ease: 'inOut', pose: { rz: 0 } });

  // Step 1: fold in half and unfold. The arrow has a head at each end; the left corner goes over.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half', duration: 0.7 }, (s) => {
    half = s.fold(...MID, { side: [-1, 0], toward: 1, at: [0.05, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.5 }, (s) => {
    s.attach(half, s.hinge(...MID, [-1, 0], -1, 180, { ease: 'inOut' }));   // the fold's own side, the other way
  });

  // Step 2 is a pinch at the centre: left out (compile, below). Step 3: both edges to the centre line.
  F.step({ diagram: 3, label: 'Fold both sides to the centre', duration: 0.9 }, (s) => {
    s.fold(TOP, kiteEnd(-1), { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(TOP, kiteEnd(1), { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // Step 4: every layer above BROW comes down toward you; the white back of the top corner shows colour.
  F.step({ diagram: 4, label: 'Fold the top corner down', duration: 0.8 }, (s) => {
    s.fold([-1, BROW], [1, BROW], { side: [0, 1], toward: 1 });
  });

  // Step 5: turn over. Seen from -z now: a valley fold is toward: -1, and model +x is on the screen's left.
  F.step({ diagram: 5, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180, s: 1.15 }, arc: { tz: 0.3 } });

  // Step 5: the band between the centre pinch and the top edge folds down toward you on y = 0. "Do not
  // fold the back flap": the corner folded down in step 4 lies behind, across y = 0. It is not creased:
  // it rides the band, still folded flat against it, and swings up from behind (video-05, frames 7 and
  // 8: it ends pointing up, in front of the band). So the band is cut on y = 0 and the corner is not.
  F.step({ diagram: 5, label: 'Fold the band down, the back flap swings up', duration: 1.0 }, (s) => {
    s.split(s.select((f) => f.flat && part(f.sheet) !== 'tri'), [-1, 0], [1, 0]);
    const moving = s.select((f) => part(f.sheet) !== 'body');
    s.attach(moving, s.hinge([-1, 0], [1, 0], [0, 0.1], -1, 180));
  });

  // Step 6: turn back over. Seen from +z again: valley folds are toward: 1, model +x on the right.
  F.step({ diagram: 6, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });

  // Steps 6 and 7 are one motion of the paper round H, with one degree of freedom: the left side turns
  // about H→A, the corner behind it about H→L, and the band's corner H-C-X opens off the corner about H→X
  // (by minus the left side's turn: the creases across from each other at H turn by the same amount).
  // On paper step 6 bunches the corner and step 7 squashes it flat. Paper that does not bend cannot
  // bunch: the corner opens and lies down as the left side comes over, so step 7 is in this step
  // (leftOut, below). Split over two steps, with the corner left standing between them, the engine
  // stacked the left side under the paper it lands on (tried: the end of step 7 showed white).
  const ρ6 = (d: number) => 180 * eases.fold(d);
  F.step({ diagram: 6, label: 'Fold the left side over, squash the corner', duration: 1.4, pose: { s: 1.45, ty: 0.4 } }, (s) => {
    s.split(s.select((f) => part(f.sheet) !== 'tri'), B, A);
    s.split(s.select((f) => part(f.sheet) === 'band'), H, C);
    s.split(s.select((f) => part(f.sheet) === 'tri'), H, L);
    const jA = s.rot(H, A, ρ6);
    const jL = s.rot(H, L, (d) => cornerTurn(ρ6(d)));
    const jX = s.rot(H, X, (d) => -ρ6(d));
    s.attach(s.select((f) => piece(f.sheet) === 'left'), jA);
    s.attach(s.select((f) => piece(f.sheet) === 'corner'), jL);
    s.attach(s.select((f) => piece(f.sheet) === 'bandCorner'), jX, jL);
  });
  // Step 8: the same on the right, the mirror image (each turn the other way about the mirrored crease).
  // The right side lands on top of the left. Every layer is folded, so the tip of the left side that
  // lies past the right fold line goes over with it.
  F.step({ diagram: 8, label: 'Fold the right side over, squash the corner', duration: 1.4 }, (s) => {
    s.split(s.select((f) => part(f.sheet) !== 'tri'), BR, AR);
    s.split(s.select((f) => piece(f.sheet) === 'still' && part(f.sheet) === 'band'), HR, CR);
    s.split(s.select((f) => piece(f.sheet) === 'still' && part(f.sheet) === 'tri'), HR, LR);
    const jA = s.rot(HR, AR, (d) => -ρ6(d));
    const jL = s.rot(HR, LR, (d) => -cornerTurn(ρ6(d)));
    const jX = s.rot(HR, XR, (d) => ρ6(d));
    s.attach(s.select((f) => pieceR(f.sheet) === 'left' || pieceR(f.sheet) === 'tip'), jA);
    s.attach(s.select((f) => pieceR(f.sheet) === 'corner'), jL);
    s.attach(s.select((f) => pieceR(f.sheet) === 'bandCorner'), jX, jL);
  });
  // Step 9: the top corner, every layer above the line, comes down toward you over the knot.
  F.step({ diagram: 9, label: 'Fold the top corner down', duration: 0.9, pose: { s: 2.0, ty: 1.0 } }, (s) => {
    s.fold([-1, TOP_FOLD], [1, TOP_FOLD], { side: [0, 1], toward: 1 });
  });
  // Step 10: "Tuck the top flap under the second flap." The tip of the top flap, below the mountain line,
  // goes behind it: it ends between the top flap and the squash flap under it. Paper cannot turn the tip
  // down through the flap it lies on, so it turns up and slides in under the top flap (tuck).
  F.step({ diagram: 10, label: 'Tuck the tip under', duration: 1.0 }, (s) => {
    s.tuck(...TUCK, { where: (f) => isTopFlap(f.sheet), side: [0, -0.35], toward: 1, under: (f) => isTopFlap(f.sheet) });
  });
  // The finished picture is the other side: turn over (seen from -z again).
  F.step({ diagram: 10, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 540 }, arc: { tz: 0.3 } });
  F.step({ diagram: 10, label: 'Sway', duration: 2.4, ease: 'linear', path: sway });
  F.step({ diagram: 10, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.5, o: 0 } });
  return F.compile({ colourDown: true, leftOut: {
    2: 'a pinch that only marks the centre of the sheet, the reference line for step 5',
    7: 'the squash, folded in the same motion as step 6: paper that does not bend cannot bunch the corner first',
  } });
}
