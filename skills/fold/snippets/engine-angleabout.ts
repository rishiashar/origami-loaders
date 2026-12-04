import { Folder, angleAbout, apply, cross, dot, rotation, sub, unit, v3, type Face, type P2, type Vec3 } from 'origami-loaders';

/**
 * angleAbout(), with the vector helpers: how far to turn a flap so a point lands
 * where you want it. The square [-1, 1]², coloured side toward you, folded in half
 * on the diagonal; then the flap opens until its corner stands straight up.
 */
const A: P2 = [-1, 1], B: P2 = [1, -1];

export function buildAngleAboutDemo() {
  const F = new Folder({ rx: -35, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  let flap: Face[] = [];
  F.step({ diagram: 2, label: 'Fold in half diagonally', duration: 0.8 }, (s) => {
    flap = s.fold(A, B, { side: [1, 1], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Stand the flap up', duration: 1.0, ease: 'inOut' }, (s) => {
    const corner: Vec3 = [-1, -1, 0];                          // where the sheet corner (1, 1) lies now
    const u = unit(sub(v3(B), v3(A)));                         // along the crease
    const k = dot(sub(corner, v3(A)), u);
    const foot: Vec3 = [A[0] + u[0] * k, A[1] + u[1] * k, 0];  // the crease point nearest the corner
    const r = sub(corner, foot);                               // from the crease out to the corner
    const reach = Math.hypot(...r);
    const deg = angleAbout(A, B, corner, [foot[0], foot[1], reach]);
    // A right-handed turn about A → B lifts the corner when cross(u, r) points up (+z).
    if ((deg > 0) !== (cross(u, r)[2] > 0)) throw new Error('the turn goes the wrong way');
    // Where the corner ends: straight above the crease.
    const end = apply(rotation(v3(A), u, (deg * Math.PI) / 180), ...corner);
    if (Math.abs(end[2] - reach) > 1e-9) throw new Error('the corner does not stand straight up');
    s.attach(flap, s.rot(A, B, deg, { ease: 'inOut' }));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
