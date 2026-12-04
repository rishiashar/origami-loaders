import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * hinge(): a turn about a line, named the way fold() names it (a point on the side
 * that moves, toward +z or -z). It cuts nothing, so it carries faces that are already
 * cut. Here: a crease (fold, then unfold the same faces), and a flap that wags
 * out and back about its own crease. The square [-1, 1]², coloured side toward you.
 */
const DIAG: [P2, P2] = [[-1, 1], [1, -1]];
const FLAP: [P2, P2] = [[-1, -0.4], [0.4, 1]];   // where the top-left corner folds over

export function buildHingeDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // A crease is two steps: fold and keep what moved, then turn the same faces back.
  let moved: Face[] = [];
  F.step({ diagram: 2, label: 'Fold in half diagonally', duration: 0.7 }, (s) => {
    moved = s.fold(...DIAG, { side: [1, 1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(...DIAG, [1, 1], -1, 180, { ease: 'inOut' }));
  });

  let flap: Face[] = [];
  F.step({ diagram: 3, label: 'Fold the corner over', duration: 0.7 }, (s) => {
    flap = s.fold(...FLAP, { side: [-1, 1], toward: 1 });
  });
  // A wag: 30° back up and down again within the step.
  F.step({ diagram: 3, label: 'Wag', duration: 1.0 }, (s) => {
    s.attach(flap, s.hinge(...FLAP, [-1, 1], -1, 30, { ease: 'breathe' }));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
