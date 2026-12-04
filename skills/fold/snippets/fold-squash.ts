import { Folder, type Filter, type P2, type Vec3 } from 'origami-loaders';
import { angleAbout, dot, eases, sub, turn, unit, v3 } from 'origami-loaders';

/**
 * The squash fold. From frog.ts, where it makes the back legs. The frog's body is the bottom half
 * of its 1 : 2 sheet; this file folds that half alone, in the frog's own coordinates.
 * The sheet is that half, a square: x in [-0.5, 0.5], y in [-1, 0], coloured side down (colourDown),
 * seen from +z. It is small, so the pose scales it up.
 * H = (0, 0) is the middle of the top edge.
 *
 * Real paper: fold the bottom up to the middle and the sides to the centre (a cupboard over two
 * layers). Then fold the bottom half of the model up on y = -0.25 and press: the side flaps cannot
 * fold up with it flat, so each opens and flattens out sideways, a triangle squashed flat on either side.
 *
 * Each side flap, unfolded, is a square cut by two creases from P (halfway down its hinge) into three
 * triangles: upper, middle, lower. In the squash:
 * - 'rise', the bottom of the middle panel, turns up 180° about y = -0.25.
 * - each 'middle' triangle turns over about its upper crease P→H. Its two creases meet at 45°, and the
 *   rising hinge has to stay 45° from its edge: β(u) in squash() solves cos 45° = (e·w) cos x + (e·up) sin x
 *   for the turn x, in closed form, taking the root that leads.
 * - each 'lower' triangle rides on 'rise' and turns about its own hinge by whatever brings its far
 *   corner onto the middle triangle's (sampled and unwrapped once, then read back by interpolation).
 * - 'upper' and 'back' stay put.
 * The faces are split along every one of those creases first: rot() does not cut.
 */
const H: P2 = [0, 0];

type Piece = 'back' | 'rise' | 'upper' | 'middle' | 'lower';
/** Where a sheet point lay once the bottom folded up: the bottom quarter mirrors onto the one above. */
const lifted = ([x, y]: P2): P2 => [x, y > -0.5 ? y : -1 - y];
function piece(p: P2): Piece {
  const [x, y] = lifted(p), ax = Math.abs(x);
  if (ax < 0.25) return y > -0.25 ? 'back' : 'rise';
  if (y > ax - 0.5) return 'upper';
  if (y < -ax) return 'lower';
  return 'middle';
}
const sideOf = (p: P2) => (p[0] < 0 ? -1 : 1);
/** Faces in the named pieces, on side σ (0 for both sides). */
const inPiece = (σ: number, ...names: Piece[]): Filter => (f) =>
  names.includes(piece(f.sheet)) && (σ === 0 || sideOf(f.sheet) === σ);

/** The sign that turns `p` toward you (+z) about the crease a → b. */
const towardYou = (a: P2, b: P2, p: P2) => (turn(a, b, 10, v3(p))[2] > 0 ? 1 : -1);

function squash(σ: number) {
  const P: P2 = [σ * 0.25, -0.25], tip: P2 = [0, -0.5], hinge: P2 = [σ * 0.25, -0.5];
  const r0: P2 = [-1, -0.25], r1: P2 = [1, -0.25];
  const sR = towardYou(r0, r1, tip), sM = towardYou(P, H, tip);
  const rise = (u: number) => turn(r0, r1, sR * 180 * u, v3(hinge));
  const mid = (x: number) => turn(P, H, sM * x, v3(tip));
  const dir = (q: Vec3) => unit(sub(q, v3(P)));
  const w = dir(v3(tip)), up = dir(mid(90));
  const β = (u: number) => {
    const e = dir(rise(u)), ew = dot(e, w), eu = dot(e, up);
    let φ = Math.atan2(eu, ew);
    if (φ < -Math.PI / 2) φ += 2 * Math.PI;   // runs 0 → 180°, and lands there exactly
    return ((φ + Math.acos(Math.min(1, Math.SQRT1_2 / Math.hypot(ew, eu)))) * 180) / Math.PI;
  };
  const n = 181, gs = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const u = i / (n - 1);
    const target = turn(r0, r1, -sR * 180 * u, mid(β(u)));
    let g = angleAbout(P, hinge, v3(tip), target);
    while (g - gs[i - 1] > 180) g -= 360;
    while (g - gs[i - 1] < -180) g += 360;
    gs[i] = g;
  }
  const g = (u: number) => {
    const x = Math.min(1, Math.max(0, u)) * (n - 1), i = Math.min(n - 2, Math.floor(x));
    return gs[i] + (gs[i + 1] - gs[i]) * (x - i);
  };
  const e = eases.inOut;
  return { rise: (d: number) => sR * 180 * e(d), mid: (d: number) => sM * β(e(d)), low: (d: number) => g(e(d)), P, hinge };
}

export function buildSquash() {
  const F = new Folder({ rx: -28, s: 1.6, ty: 0.6, tz: 0.4, o: 0 }, [[-0.5, -1], [0.5, -1], [0.5, 0], [-0.5, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0.8, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the bottom up', duration: 0.8, pose: { s: 2.2, ty: 0.55 } }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 });
  });
  // Each side flap is two layers here, so the two folds take the whole step: see fold-carry.ts.
  F.step({ diagram: 3, label: 'Fold the sides to the centre', duration: 0.9 }, (s) => {
    s.fold([-0.25, -1], [-0.25, 1], { side: [-0.5, -0.25], toward: 1 });
    s.fold([0.25, -1], [0.25, 1], { side: [0.5, -0.25], toward: 1 });
  });

  F.step({ diagram: 4, label: 'Squash the flaps out', duration: 1.5, ease: 'inOut' }, (s) => {
    s.split(s.select(inPiece(0, 'back', 'rise')), [-1, -0.25], [1, -0.25]);
    for (const σ of [-1, 1]) {
      const flap = inPiece(σ, 'upper', 'middle', 'lower');
      s.split(s.select(flap), [σ * 0.25, -0.25], H);
      s.split(s.select(flap), [σ * 0.25, -0.25], [0, -0.5]);
    }
    const q = (σ: number, ...n: Piece[]) => s.select(inPiece(σ, ...n));
    const [L, R] = [squash(-1), squash(1)];
    const rise = s.rot([-1, -0.25], [1, -0.25], L.rise);
    s.attach(q(0, 'rise'), rise);
    for (const [σ, k] of [[-1, L], [1, R]] as const) {
      s.attach(q(σ, 'middle'), s.rot(k.P, H, k.mid));
      s.attach(q(σ, 'lower'), s.rot(k.P, k.hinge, k.low), rise);
    }
    // The bottom comes up in front with the lower triangles out at its sides; the middle triangles
    // lie folded in under it, over the upper ones. Several layers land at once: say the order.
    s.layer([...q(0, 'rise'), ...q(0, 'lower')], q(0, 'middle'));
    s.layer(q(0, 'middle'), [...q(0, 'upper'), ...q(0, 'back')]);
    s.layer(q(0, 'rise'), [...q(0, 'upper'), ...q(0, 'back')]);
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.9, o: 0 } });
  return F.compile({ colourDown: true });
}
