import { Folder, type Face } from 'origami-loaders';

/**
 * Every option of fold(). The square [-1, 1]², coloured side toward the viewer (+z).
 * The bottom half folds up; one corner of the top layer folds down (where); the two
 * top corners fold in like two hands (at); the last flap stands up at 90° (deg).
 */
export function buildFoldDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  let lifted: Face[] = [];
  F.step({ diagram: 2, label: 'Fold the bottom up', duration: 0.8, pose: { ty: -0.5, s: 1.2 } }, (s) => {
    // No `where`: every flat face is cut on y = 0 and the half holding (0, -1) turns over to +z.
    lifted = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Fold one corner of the top layer', duration: 0.7 }, (s) => {
    // The lifted half now faces away from you (up is false). Only it folds: the layer behind stays.
    s.fold([0.4, 1], [1, 0.4], { where: (f) => !f.up, side: [1, 1], toward: 1, at: [0.05, 1] });
  });

  F.step({ diagram: 4, label: 'Fold the top corners in', duration: 1.0 }, (s) => {
    s.fold([-0.6, 1], [-1, 0.6], { side: [-1, 1], toward: 1, at: [0, 0.7] });
    s.fold([0.6, 1], [1, 0.6], { side: [1, 1], toward: -1, at: [0.3, 1], ease: 'inOut' });
  });

  F.step({ diagram: 5, label: 'Stand the bottom edge up', duration: 0.8 }, (s) => {
    s.fold([-1, 0.15], [1, 0.15], { side: [0, 0], toward: 1, deg: 90 });
  });

  F.step({ diagram: 5, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  void lifted;
  return F.compile();
}
