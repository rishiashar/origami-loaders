import { Folder } from 'origami-loaders';

/**
 * The frame: scale the view up as the paper gets smaller, and keep it centred.
 * The square [-1, 1]², folded in half twice to a quarter square.
 *
 * The view applies scale before the offsets, so a part centred at model (cx, cy)
 * shows near screen (s·cx + tx, s·cy + ty). To centre it: tx = -s·cx, ty = -s·cy.
 */
export function buildFrameDemo() {
  // Tilted back and lifted, invisible: the intro brings the sheet in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  // The paper ends as y in [0, 1]: centre (0, 0.5). At s 1.4, ty = -1.4 · 0.5 = -0.7.
  F.step({ diagram: 2, label: 'Fold the bottom edge up', duration: 0.8, pose: { s: 1.4, ty: -0.7 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // The paper ends as x in [-1, 0], y in [0, 1]: centre (-0.5, 0.5). At s 1.9, tx = 0.95, ty = -0.95.
  // s 2 ran off the top at 50%: halfway, the flap stands up toward you and looks bigger.
  F.step({ diagram: 3, label: 'Fold the right side over', duration: 0.8, pose: { s: 1.9, tx: 0.95, ty: -0.95 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [1, 0.5], toward: 1 });
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: -0.4, o: 0 } });
  return F.compile();
}
