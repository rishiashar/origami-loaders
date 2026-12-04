import { Folder, type Filter, type P2 } from 'origami-loaders';

/**
 * insideReverse(): the diamond with corners (0, ±1) and (±1, 0), folded in half along
 * x = 0 (left half over the right, toward you). The fold is the spine. The top point
 * is then inside reverse folded up and out to the right, as a neck is: it turns inside
 * out and ends between its own two layers. No crease opens at any moment.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const V: P2 = [0, 0.2];                                     // where the crease meets the spine
const A = (60 * Math.PI) / 180;                              // the crease rises 60° from the spine's normal
const CREASE: [P2, P2] = [V, [V[0] + Math.cos(A), V[1] + Math.sin(A)]];
const SPINE: [P2, P2] = [[0, -1], [0, 1]];
/** The near half: the left half of the sheet, folded over on top of the right. */
const front: Filter = (f) => f.sheet[0] < 0;

export function buildInsideReverseDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.3, tx: -0.5 } }, (s) => {
    s.fold(...SPINE, { side: [-1, 0], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Inside reverse fold the point', duration: 1.2, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat), CREASE, { side: [0, 1], spine: SPINE, front });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
