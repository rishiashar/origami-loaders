import { Folder, type Filter, type P2 } from 'origami-loaders';

/**
 * The inside reverse fold. From crane.ts (the neck, the tail and the head).
 * The square as a diamond, corners (0, ±1) and (±1, 0), seen from -z (ry 180): white side toward
 * you, and a fold toward you is toward: -1.
 *
 * Real paper: fold a kite, fold it in half on its centre line, then push the narrow point up between
 * its own two layers. The point turns inside out: its spine (the folded edge) breaks in two, and the
 * part beyond the crease ends between the two sides of the body, pointing up and out. Neither half is
 * folded on its own; both turn together, as mirror images.
 *
 * s.insideReverse(faces, crease, { side, spine, front }):
 * - faces: every layer the crease runs through (here every flat face below the crease).
 * - crease: two points on the new crease, in model space. It meets the spine at V.
 * - side: a point on the part that moves (the tip).
 * - spine: two points on the folded edge that joins the point's two sides. Here the centre line.
 * - front: which faces are on the half nearer +z. The left half folds toward you (-z), so the half
 *   nearer +z is the right half of the sheet.
 * The point lands mirrored across the crease. If that would put it outside its own sides, the call
 * throws: that is an outside reverse fold, and the engine has no exact motion for it.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const B: P2 = [0, -1];
/** A point far out along the kite crease from the bottom corner, 22.5° off the centre line, on side σ. */
const along = (σ: number, r = 3): P2 => [σ * r * Math.sin(Math.PI / 8), -1 + r * Math.cos(Math.PI / 8)];
const V: P2 = [0, -0.3];                                   // where the crease meets the spine
// The crease leaves the spine 60° below +x (300°). The point lies along -y (270°) and is mirrored
// across the crease, so it ends at 2·300 - 270 = 330°: mostly along +x, up the screen, a neck.
const A = (-60 * Math.PI) / 180;
const CREASE: [P2, P2] = [V, [V[0] + Math.cos(A), V[1] + Math.sin(A)]];
const SPINE: [P2, P2] = [[0, -1], [0, 1]];
const front: Filter = (f) => f.sheet[0] > 0;

export function buildInsideReverse() {
  const F = new Folder({ rx: -20, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the edges to the centre', duration: 0.9 }, (s) => {
    s.fold(B, along(-1), { side: [-1, 0], toward: -1, at: [0, 0.7] });
    s.fold(B, along(1), { side: [1, 0], toward: -1, at: [0.3, 1] });
  });

  // The left half comes toward you, over the right. rz 90 lays the model on its side: seen from -z,
  // model +x now points up the screen, so the fold (the back) is at the bottom and the point on the left.
  F.step({ diagram: 3, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: 90, s: 1.3, ty: -0.2 } }, (s) => {
    s.fold(...SPINE, { side: [-0.5, 0], toward: -1 });
  });

  F.step({ diagram: 4, label: 'Inside reverse fold the point', duration: 1.2, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat), CREASE, { side: B, spine: SPINE, front });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
