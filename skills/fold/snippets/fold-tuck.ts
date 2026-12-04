import { Folder, type Filter } from 'origami-loaders';

/**
 * tuck(): fold a flap over and slide its edge inside a pocket.
 * The square [-1, 1]², white side toward you (colourDown), so each fold brings colour out.
 * The bottom strip folds up: its raw edge at y = 0.2 is the mouth of a pocket, open between the
 * strip and the sheet behind it. Then the top folds down and its edge goes into that pocket, under
 * the strip. For the whole step the flap is painted beneath the strip wherever they overlap, so its
 * edge slides in under the strip's edge instead of passing over it.
 */
const POCKET = -0.4;   // the strip's crease: the strip lies from here to y = 0.2
const TOP = 0.4;       // the top's crease: its edge lands at y = -0.2, inside the pocket

/** The pocket's front: the strip folded up first. */
const isPocket: Filter = (f) => f.sheet[1] < POCKET;

export function buildTuck() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // The viewer is on +z: toward you is toward: 1.
  F.step({ diagram: 2, label: 'Fold the bottom strip up', duration: 0.8, pose: { s: 1.1 } }, (s) => {
    s.fold([-1, POCKET], [1, POCKET], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Fold the top down and tuck it in', duration: 1.0 }, (s) => {
    s.tuck([-1, TOP], [1, TOP], { side: [0, 1], toward: 1, under: isPocket });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
