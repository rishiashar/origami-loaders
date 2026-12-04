import { Folder } from 'origami-loaders';

/**
 * The fix for SHEET and FRAME: a 1 : 2 rectangle drawn inside the square, and a view that
 * grows only as the paper gets smaller.
 *
 * Sheet coordinates: x in [-0.5, 0.5], y in [-1, 1]. Every corner stays inside [-1, 1]²,
 * where the paper texture is. The view box is -1.6 to 1.6, so the pose scale (s) goes up only
 * after the fold has halved the paper.
 */
export function buildBenchRectangle() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]]);
  F.step({ diagram: 1, label: 'Start with a 1 : 2 rectangle', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.5, ty: -0.6 } }, (s) => {
    s.fold([-0.5, 0], [0.5, 0], { side: [0, -1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
