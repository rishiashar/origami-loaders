import { Folder, type P2 } from 'origami-loaders';

/**
 * BenchStart: say what it is, where the folding sequence comes from, and what it does when finished.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1]. Say here which corner or edge becomes what.
 */
export function buildBenchStart() {
  // The starting pose: tilted back a little, lifted and invisible, so the intro can bring it in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // A fold: two points on the line, a point on the side that moves, and toward you (1) or away (-1).
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
