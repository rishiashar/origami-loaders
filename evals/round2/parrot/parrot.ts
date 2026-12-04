import { Folder, eases, type Face, type Filter, type P2, type StepBuilder } from 'origami-loaders';

/**
 * Parrot (header filled in at the finish).
 *
 * Diagram: https://origami.me/parrot/ (traditional design; diagrams Kelly Tan).
 * Sheet: a diamond, corners (0, ±1) and (±1, 0). White side up: compile({ colourDown: true }), the
 * view is not turned over, so the viewer is on +z and a valley fold is toward: 1.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const B: P2 = [0, -1];
/** √2 − 1: where the kite flaps' corners land on the centre line, and the height of the step 3 fold. */
const K = Math.SQRT2 - 1;
/** The top of the model after step 3, the right end of the step 4 crease, and where the corner lands. */
const TOP: P2 = [0, K];
const A: P2 = [K, 0];
const C: P2 = [0, K - (2 - Math.SQRT2)];
/** A point far out along the kite crease from the bottom corner, 22.5° off the centre line, on side σ. */
const along = (σ: number, r = 3): P2 => [σ * r * Math.sin(Math.PI / 8), -1 + r * Math.cos(Math.PI / 8)];

/** The sheet point that is the corner (2 − √2, K) of the step 4 flap, on every layer of it. */
const CORNER: P2 = [2 - Math.SQRT2, K];

/** Mirror p across the line through a with unit direction d. */
const mirror = (p: P2, a: P2, d: P2): P2 => {
  const vx = p[0] - a[0], vy = p[1] - a[1];
  const t = vx * d[0] + vy * d[1];
  return [a[0] + 2 * t * d[0] - vx, a[1] + 2 * t * d[1] - vy];
};
type Layer = 'kiteR' | 'kiteL' | 'main' | 'back';
/** Which layer a sheet point is in after step 3, and where it lies then (flat, model x and y). */
function at3(p: P2): { layer: Layer; q: P2 } {
  const σ = p[0] >= 0 ? 1 : -1;
  const d: P2 = [σ * Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)];
  // Outside the kite crease on its side: the kite flap, mirrored onto the middle.
  const cr = d[0] * (p[1] + 1) - d[1] * p[0];
  if (σ * cr < 0) return { layer: σ > 0 ? 'kiteR' : 'kiteL', q: mirror(p, B, d) };
  if (p[1] > K) return { layer: 'back', q: [p[0], 2 * K - p[1]] };
  return { layer: 'main', q: p };
}
/** In the step 4 flap on side σ: above the crease from the top of the centre line to (σK, 0). */
const inFlap = (σ: number, q: P2) => σ * q[0] > 0 && σ * q[0] + q[1] > K + 1e-9;
/** Above the step 6 line from C to (σK, 0): the part of the kite flap the squash turns over. */
const aboveCA = (σ: number, q: P2) => q[1] > C[1] + K * σ * q[0] + 1e-9;

/*
 * The squash (step 6), worked out exactly. Three parts on the right turn about lines through A:
 * - M, the main sheet and the white triangle behind it in the step 4 flap, turns θ about TOP → A
 *   (the step 4 crease) toward you, 0 to 180°.
 * - K1, the kite flap between that crease and the dotted line C → A, turns φ about C → A.
 * - KT, the kite flap in the step 4 flap, rides on K1 and turns about TOP → A.
 * KT is joined to M along A → corner and to K1 along A → TOP. With all three sectors 67.5° at A, the
 * corner stays joined when cos φ and sin φ satisfy one linear equation a·cos φ + b·sin φ = c, whose
 * roots are 0 (KT simply folds with M: step 4 again) and φ = 2·atan2(b, a), the squash. KT then turns
 * exactly −θ against K1 (checked numerically: the corner stays joined to 1e-15).
 * The step drives t = (θ + φ) / 2, so that K1 does not rush ahead at the start.
 * The left side is the mirror image: the same angles about the reversed axes.
 */
const sub3 = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
const dot3 = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross3 = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a: number[]) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
/** Right-handed turn of p by deg about the axis o → e. */
function turn3(o: number[], e: number[], deg: number, p: number[]) {
  const u = unit3(sub3(e, o)), v = sub3(p, o), t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const w = cross3(u, v), k = dot3(u, v) * (1 - c);
  return o.map((x, i) => x + v[i] * c + w[i] * s + u[i] * k);
}
function phiOf(θ: number): number {
  if (θ >= 180 - 1e-9) return 180;
  if (θ <= 1e-9) return 0;
  const top = [0, K, 0], a = [K, 0, 0], c = [C[0], C[1], 0], cor = [CORNER[0], CORNER[1], 0];
  const e1 = unit3(sub3(turn3(top, a, θ, cor), a));
  const u = unit3(sub3(a, c)), v = sub3(top, a);
  const W = sub3(v, u.map((x) => x * dot3(u, v)));
  const r = (2 * Math.atan2(dot3(e1, cross3(u, W)), dot3(e1, W)) * 180) / Math.PI;
  return ((r % 360) + 360) % 360;
}
/** θ for the driven t = (θ + φ) / 2, by bisection (θ + φ rises with θ). */
function thetaOf(t: number): number {
  let lo = 0, hi = 180;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if ((m + phiOf(m)) / 2 < t) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/** The squash on side σ (1 right, −1 left), in one step. */
function squash(s: StepBuilder, σ: number) {
  const kite: Layer = σ > 0 ? 'kiteR' : 'kiteL';
  const a: P2 = [σ * K, 0];
  const is = (test: (layer: Layer, q: P2) => boolean): Filter => (f) => { const { layer, q } = at3(f.sheet); return test(layer, q); };
  // The dotted line is a new crease in the kite flap only: cut that layer along it first.
  s.split(s.select((f) => f.flat && is((l, q) => l === kite && !inFlap(σ, q))(f)), C, a);
  const M = s.select(is((l, q) => (l === 'main' || l === 'back') && inFlap(σ, q)));
  const KT = s.select(is((l, q) => l === kite && inFlap(σ, q)));
  const K1 = s.select(is((l, q) => l === kite && !inFlap(σ, q) && aboveCA(σ, q)));
  const θ = (d: number) => thetaOf(180 * eases.inOut(d));
  // Right-handed angles: on the right the axes run TOP → A and C → A; the left is their mirror
  // image, so the same angles turn about the reversed axes.
  const jM = σ > 0 ? s.rot(TOP, a, θ) : s.rot(a, TOP, θ);
  const jK1 = σ > 0 ? s.rot(C, a, (d) => phiOf(θ(d))) : s.rot(a, C, (d) => phiOf(θ(d)));
  const jKT = σ > 0 ? s.rot(TOP, a, (d) => -θ(d)) : s.rot(a, TOP, (d) => -θ(d));
  s.attach(M, jM);
  s.attach(K1, jK1);
  s.attach(KT, jKT, jK1);
}

export function buildParrot() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // 1: fold in half on the vertical diagonal and unfold.
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half on the diagonal', duration: 0.7 }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [1, 0], -1, 180, { ease: 'inOut' }));
  });

  // 2: the kite. Each crease halves the 45° between the bottom edge and the centre line.
  F.step({ diagram: 2, label: 'Fold the bottom edges to the centre', duration: 0.9 }, (s) => {
    s.fold(B, along(-1), { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(B, along(1), { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // 3: the white top triangle goes behind, on the line through the kite's wide corners (y = K).
  F.step({ diagram: 3, label: 'Mountain fold the white triangle behind', duration: 0.9 }, (s) => {
    s.fold([-1, K], [1, K], { side: [0, 1], toward: -1 });
  });

  // 4: each top edge onto the centre line. The crease runs from the top of the centre line (0, K) at
  // 45° down to the side edge at (±K, 0); the corner (±(2 − √2), K) lands on the centre at C.
  let topR: Face[] = [];
  F.step({ diagram: 4, label: 'Fold the top edges to the centre', duration: 0.9 }, (s) => {
    s.fold(TOP, [-K, 0], { side: [-0.5, K], toward: 1, at: [0, 0.7] });
    topR = s.fold(TOP, A, { side: [0.5, K], toward: 1, at: [0.3, 1] });
  });

  // 5: the right flap goes back up, the crease stays.
  F.step({ diagram: 5, label: 'Unfold the top right flap', duration: 0.6, ease: 'inOut' }, (s) => {
    s.attach(topR, s.hinge(TOP, A, [0.5, K], -1, 180, { ease: 'inOut' }));
  });

  // 6: the squash. The kite flap opens from the centre and turns over on the dotted line C → A, while
  // the layers under it fold down on the step 4 crease as before: the corner meets the centre point C.
  F.step({ diagram: 6, label: 'Squash the right flap', duration: 1.4 }, (s) => squash(s, 1));

  F.step({ diagram: 12, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 12, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
