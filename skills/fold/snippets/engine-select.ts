import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * FaceInfo, Filter and select(). The square [-1, 1]², coloured side toward you.
 * A face is known by where it came from on the sheet (f.sheet), which never changes.
 * Face objects do change: every cut replaces a face with two new ones. So a fold's
 * result is remembered as sheet polygons, and later steps test faces against them.
 */

/** Is p inside the convex polygon? (Either winding.) */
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
/** Everything these faces were, wherever later folds cut it. */
const within = (faces: readonly Face[]): Filter => {
  const polys = faces.map((f) => f.poly);
  return (f) => polys.some((poly) => inside(poly, f.sheet));
};

export function buildSelectDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  let inFlap: Filter = () => false;
  F.step({ diagram: 2, label: 'Fold the right edge in', duration: 0.7 }, (s) => {
    inFlap = within(s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1 }));
  });

  // This crease cuts the flap in two. The faces the last fold returned no longer exist.
  let half: Face[] = [];
  F.step({ diagram: 3, label: 'Fold in half', duration: 0.7 }, (s) => { half = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 3, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => { s.attach(half, s.hinge([-1, 0], [1, 0], [0, -1], -1)); });

  // Both pieces of the flap fold back out along its middle. f.up is false: the flap faces away from you.
  F.step({ diagram: 4, label: 'Fold the flap edge out', duration: 0.7 }, (s) => {
    s.fold([0.25, -1], [0.25, 1], { where: (f) => inFlap(f) && !f.up, side: [0, 0], toward: 1 });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
