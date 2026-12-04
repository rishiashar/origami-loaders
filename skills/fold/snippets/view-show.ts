import { Folder, type Pose } from 'origami-loaders';

/**
 * The model's own show, after the last fold and before the outro, and where a lesson stops.
 * The square [-1, 1]², seen from in front: toward you is toward: 1.
 *
 * Lesson: Start, Fold in half, Fold the corner down. "Bob" has a path, so teaching stops
 * there, and "Wag the corner" after it is not taught even though it moves a joint.
 */

/** Offsets for one step, from plain progress u. Zero at u = 0 and u = 1, so nothing jumps. */
const bob = (u: number): Partial<Pose> => ({
  ty: 0.04 * Math.sin(u * Math.PI * 2),
  rz: 2 * Math.sin(u * Math.PI * 2),
});

export function buildShowDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  // The triangle (-1, 1), (-1, -1), (1, -1) is left. Its box is still [-1, 1]², centred, so no offset.
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.1 } }, (s) => {
    s.fold([-1, 1], [1, -1], { side: [1, 1], toward: 1 });
  });

  // The square corner at (-1, -1) folds in. Keep its faces for the wag: nothing cuts them later.
  let corner = F.faces;
  F.step({ diagram: 3, label: 'Fold the corner down', duration: 0.7 }, (s) => {
    corner = s.fold([-1, -0.4], [-0.4, -1], { side: [-1, -1], toward: 1 });
  });

  // The show. A path step: offsets on top of the pose, for this step only.
  F.step({ diagram: 3, label: 'Bob', duration: 1.6, ease: 'linear', path: bob });

  // A wag about the corner's own crease, out and back ('breathe' ends where it began).
  // The side point is where the corner lies now, folded in: (-0.6, -0.6), not (-0.9, -0.9).
  F.step({ diagram: 3, label: 'Wag the corner', duration: 0.9 }, (s) => {
    s.attach(corner, s.hinge([-1, -0.4], [-0.4, -1], [-0.6, -0.6], 1, 35, { ease: 'breathe' }));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 }, arc: { rz: 4 } });
  return F.compile();
}
