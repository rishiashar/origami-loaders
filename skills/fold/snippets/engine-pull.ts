import { Folder, type Filter, type P2 } from 'origami-loaders';

/**
 * pull(): a point folded back along a model that is folded in half around it, pulled
 * up and flattened, as a swan's neck is. The diamond with corners (0, ±1) and (±1, 0).
 * The bottom point folds up to the top (it becomes the neck), the model folds in half
 * along x = 0 (the right half goes behind), and the neck is pulled up.
 *
 * Folded in half, the fold x = 0 is the back. The body hangs on the -x side; the neck's
 * old crease runs from the pivot (0, 0) toward -x, which is 180°. Directions are degrees
 * from +x, turning toward +y: the neck lies along 90° and is pulled round to 20°.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const inNeck: Filter = (f) => f.sheet[1] < 0;
/** The half nearer +z once the right half has gone behind. */
const front: Filter = (f) => f.sheet[0] < 0;

export function buildPullDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the bottom point up', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Fold in half', duration: 0.9, pose: { rz: 90, s: 1.3, tx: 0.6, ty: 0.15 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0.5], toward: -1 });
  });

  F.step({ diagram: 4, label: 'Pull the neck up', duration: 1.2, ease: 'inOut' }, (s) => {
    const flat = (where: Filter) => s.select((f) => f.flat && where(f));
    s.pull(flat(inNeck), flat((f) => !inNeck(f)), { pivot: [0, 0], crease: 180, turn: [90, 20], front });
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
