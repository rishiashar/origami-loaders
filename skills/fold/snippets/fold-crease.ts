import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * Fold and unfold: a crease. Two steps. The first folds and keeps the faces it moved;
 * the second turns those same faces back the other way on a hinge on the same line.
 * The crease stays as a line on the paper, and the faces stay cut along it, which later
 * folds (a collapse) need. From crane.ts. The square [-1, 1]², coloured side toward you.
 */
const A: P2 = [-1, 1], B: P2 = [1, -1];   // the diagonal from top left to bottom right
const SIDE: P2 = [1, 1];                    // the top-right corner is the part that moves

export function buildCrease() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  let moved: Face[] = [];
  F.step({ diagram: 2, label: 'Fold in half diagonally', duration: 0.7 }, (s) => {
    moved = s.fold(A, B, { side: SIDE, toward: 1, at: [0.06, 1] });
  });
  // Same line, same side point, the opposite direction, the same 180 degrees.
  F.step({ diagram: 2, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge(A, B, SIDE, -1, 180, { ease: 'inOut' }));
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
