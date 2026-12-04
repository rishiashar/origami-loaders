import { Folder, type Filter } from 'origami-loaders';

/**
 * Folding one flap of a stack. A fold cuts every face its `where` lets through, along the whole
 * line, and turns all of them on the `side` side. With no `where` that is every flat layer.
 * To fold one flap, name it with `where`: a test on the face, usually on f.sheet, where the face
 * came from on the flat sheet (that never changes, however the paper moves).
 *
 * The square [-1, 1]², coloured side toward you, seen from +z. It folds in half, bottom up, so
 * the front flap is the bottom half of the sheet and the back flap the top half. Then the same
 * corner line folds the front flap toward you and the back flap away: one line, two flaps, two ways.
 */
const front: Filter = (f) => f.sheet[1] < 0;
const back: Filter = (f) => f.sheet[1] > 0;

export function buildWhere() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { s: 1.2, ty: -0.5 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // The top-left corner: both layers' corners lie there, and both are loose (raw edges), so each
  // can fold on its own.
  F.step({ diagram: 3, label: 'Fold the corner down, front and back', duration: 1.0 }, (s) => {
    s.fold([-1, 0.4], [-0.4, 1], { where: front, side: [-1, 1], toward: 1, at: [0, 0.7] });
    s.fold([-1, 0.4], [-0.4, 1], { where: back, side: [-1, 1], toward: -1, at: [0.3, 1] });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
