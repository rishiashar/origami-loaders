import { Folder, type P2, type Pose } from 'origami-loaders';

/**
 * Folder's constructor and every field of StepMeta, on the smallest model there is:
 * a diamond folded in half. The sheet is the diamond with corners (0, ±1) and (±1, 0),
 * white side up (colourDown), so the fold brings the colour out.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** A bob on the water: offsets added to the pose for one whole step. */
const bob = (u: number): Partial<Pose> => ({ ty: 0.03 * Math.sin(u * Math.PI * 2) });

export function buildFolderDemo() {
  // The starting pose: tilted back, lifted and invisible, so the intro brings the sheet in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.2, ty: 0.6 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Bob', duration: 1.2, ease: 'linear', path: bob });
  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.9, o: 0 } });
  return F.compile({ colourDown: true });
}
