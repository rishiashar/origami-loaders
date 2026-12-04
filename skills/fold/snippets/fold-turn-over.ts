import { Folder } from 'origami-loaders';

/**
 * Turn the paper over. It is a change of view (pose ry), not a fold: no face moves and the
 * model's x, y, z stay as they were. What changes is which way is "toward you".
 * The square [-1, 1]², coloured side toward you at the start.
 */
export function buildTurnOver() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Seen from +z: toward you is toward: 1.
  F.step({ diagram: 2, label: 'Fold the bottom edge up', duration: 0.8 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 });
  });

  // A half turn about the vertical axis. arc lifts it toward you on the way, so it clears the table.
  F.step({ diagram: 3, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Seen from -z now: toward you is toward: -1. Model +x is on the left of the screen.
  F.step({ diagram: 4, label: 'Fold the top edge down', duration: 0.8 }, (s) => {
    s.fold([-1, 0.5], [1, 0.5], { side: [0, 1], toward: -1 });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
