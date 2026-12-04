import { Folder, type Face, type Filter, type P2, type StepBuilder } from 'origami-loaders';

/**
 * The pull: a point that lies folded back along the model is pulled up and flattened, and the
 * crease at its base swings round. From swan.ts (the neck).
 * The square as a diamond, corners (0, ±1) and (±1, 0). It starts seen from -z (ry 180): white side
 * toward you, and a fold toward you is toward: -1. After the turn over it is seen from +z.
 *
 * Real paper, as origami.me folds the swan: fold the edges to the centre (a kite), turn over, fold the
 * edges to the centre again, fold the narrow point up to the top, fold in half away from you. Now the
 * neck lies inside, along the back. Hold the body and pull the neck up until it stands, then press flat.
 *
 * s.pull() is exact: on each side of the model the wedge of body paper between the old crease and the
 * new one turns over about the new crease, and the point unfolds about the old crease by whatever keeps
 * its spine in the plane between the two sides. The new crease forms at half the angle the point turns.
 * What it needs:
 * - point: the point's layers (here: everything the "fold the point up" step moved).
 * - base: the layers it is folded back over. The wedge is cut from them.
 * - pivot: where the old crease meets the spine (the fold of the model in half), in model space.
 * - crease: the old crease's direction from the pivot, across the paper, in degrees from +x toward +y.
 * - turn: which way the point lies now and which way it should end, in the same degrees.
 * - front: which faces are on the half of the model nearer +z.
 * A pull only works on a point already folded back over a model that is folded in half around it.
 */
const B: P2 = [0, -1];
const along = (deg: number, σ: number, r = 3): P2 => {
  const a = (deg * Math.PI) / 180;
  return [σ * r * Math.sin(a), -1 + r * Math.cos(a)];
};
/** Which way the neck ends up: degrees from +x (the swan's back, up on screen) toward +y (the tail). */
const NECK_DIR = 15;

function inside(poly: readonly P2[], p: P2): boolean {
  let sgn = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(c) < 1e-9) continue;
    if (sgn && Math.sign(c) !== sgn) return false;
    sgn = Math.sign(c);
  }
  return true;
}
/** Everything a fold moved, wherever later folds cut it: faces go stale, their sheet polygons do not. */
const within = (faces: readonly Face[]): Filter => {
  const polys = faces.map((f) => f.poly);
  return (f) => polys.some((poly) => inside(poly, f.sheet));
};

export function buildPull() {
  const F = new Folder({ rx: -20, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the edges to the centre', duration: 0.9 }, (s) => {
    s.fold(B, along(22.5, -1), { side: [-1, 0], toward: -1, at: [0, 0.7] });
    s.fold(B, along(22.5, 1), { side: [1, 0], toward: -1, at: [0.3, 1] });
  });
  // Turned over, the view is from +z: from here on a fold toward you is toward: 1.
  F.step({ diagram: 3, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
  // Each flap is two layers now (the kite flap lies behind it), so the two folds take the whole step:
  // see fold-carry.ts.
  F.step({ diagram: 4, label: 'Fold the edges to the centre again', duration: 0.9, pose: { s: 1.1 } }, (s) => {
    s.fold(B, along(11.25, -1), { side: along(17, -1, 0.75), toward: 1 });
    s.fold(B, along(11.25, 1), { side: along(17, 1, 0.75), toward: 1 });
  });

  let inNeck: Filter = () => false;
  F.step({ diagram: 5, label: 'Fold the point up to the top', duration: 0.8, pose: { s: 1.25, ty: -0.3 } }, (s) => {
    inNeck = within(s.fold([-1, 0], [1, 0], { side: B, toward: 1 }));
  });
  // In half away from you, and on its side: the fold (x = 0) is the swan's back, up on screen.
  F.step({ diagram: 6, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: 90, rx: -10, s: 1.5, tx: 0.62, ty: 0.2 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0.5], toward: -1 });
  });

  const front: Filter = (f) => f.sheet[0] < 0;
  const flat = (s: StepBuilder, where: Filter) => s.select((f) => f.flat && where(f));
  // The neck lies along the back pointing to the tail (+y, 90°). The old crease runs from the pivot
  // across the body toward -x (180°). Pulled up, the neck ends at NECK_DIR.
  F.step({ diagram: 7, label: 'Pull the neck up', duration: 1.2, ease: 'inOut', pose: { s: 1.6, tx: 0.55, ty: -0.18 } }, (s) => {
    s.pull(flat(s, inNeck), flat(s, (f) => !inNeck(f)), { pivot: [0, 0], crease: 180, turn: [90, NECK_DIR], front });
  });

  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { tx: 2.4, o: 0 } });
  return F.compile();
}
