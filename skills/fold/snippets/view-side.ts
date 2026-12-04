import { Folder } from 'origami-loaders';

/**
 * A model that ends on its side: turn the view with rz in the same step as the fold
 * that makes the model long, so it lies across the frame instead of standing up.
 * The square [-1, 1]², seen from in front (ry 0): toward you is toward: 1.
 */
export function buildSideDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  // Two matching folds, like two hands. The paper ends as a strip x in [-0.5, 0.5].
  F.step({ diagram: 2, label: 'Fold the sides to the centre', duration: 0.9, pose: { s: 1.1 } }, (s) => {
    s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // Folded in half it is a tall strip, x in [-0.5, 0], centre (-0.25, 0). rz 90 lays it on
  // its side, turning it a quarter turn counter-clockwise, so (x, y) shows at (-y, x):
  // the centre goes to (0, -0.25), and ty = 1.1 · 0.25 = 0.275 puts it back in the middle.
  F.step({ diagram: 3, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: 90, s: 1.1, ty: 0.275 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0], toward: -1 });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { tx: 1.4, o: 0 } });
  return F.compile();
}
