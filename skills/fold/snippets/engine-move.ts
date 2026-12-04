import { Folder } from 'origami-loaders';

/**
 * move() and swing() carry finished paper as a whole: a hop, a turn on the table.
 * Neither one folds anything. The square [-1, 1]², folded in half to a triangle.
 */
export function buildMoveDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.05 } }, (s) => {
    s.fold([-1, 1], [1, -1], { side: [1, 1], toward: 1 });
  });

  // A hop: up by 0.3 and back down within the step ('breathe' runs 0 → 1 → 0).
  F.step({ diagram: 2, label: 'Hop', duration: 0.8 }, (s) => {
    s.attach(s.select(), s.move([0, 0.3, 0], { ease: 'breathe' }));
  });

  // A quarter turn counter-clockwise about the centre, flat on the table. It stays turned.
  F.step({ diagram: 2, label: 'Turn on the table', duration: 0.8 }, (s) => {
    s.attach(s.select(), s.swing([0, 0], 90, { ease: 'inOut' }));
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
