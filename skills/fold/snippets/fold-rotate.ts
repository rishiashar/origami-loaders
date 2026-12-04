import { Folder } from 'origami-loaders';

/**
 * Rotate the view. A diagram that turns the model on the page ("rotate", a circular arrow) is
 * a pose change, rz, in degrees, counter-clockwise on screen. Fold lines stay in model space:
 * after rz 90 the model's y axis points left on screen, but a fold on y = 0 is still written y = 0.
 * The square [-1, 1]², coloured side toward you.
 */
export function buildRotate() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // Turn the model a quarter turn. The folded edge, y = 0, was the bottom; now it stands on the right.
  // Scale up as it gets smaller.
  F.step({ diagram: 3, label: 'Rotate', duration: 0.7, ease: 'inOut', pose: { rz: 90, s: 1.3, tx: 0.3 } });

  // Still model space: model +x points up the screen now and +y to the left, so the corner at
  // model (1, 1) is the one at the top left of the screen.
  F.step({ diagram: 4, label: 'Fold the corner down', duration: 0.8 }, (s) => {
    s.fold([0.5, 1], [1, 0.5], { side: [1, 1], toward: 1 });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
