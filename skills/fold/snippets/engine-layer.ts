import { Folder } from 'origami-loaders';

/**
 * layer(): say which paper ends on top when the engine cannot tell.
 * The square [-1, 1]², coloured side toward you. Both sides fold in at the same
 * moment and overlap in the middle (x from -0.2 to 0.2). Nothing in the motion
 * says which lands on top, so the step says it: the left flap over the right.
 * Each side of layer() is a list of faces or a filter; this uses filters.
 * This shows the call only. Folded at the same moment, the two flaps pass through each other on
 * the way down, which paper cannot do; the check does not see it here, as each flap is one face.
 * In a model, stagger two hands with `at` (bench-two-hands.ts): the later one lands on top.
 */
export function buildLayerDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold both sides in, left on top', duration: 1.0, pose: { s: 1.4 } }, (s) => {
    s.fold([-0.2, -1], [-0.2, 1], { side: [-1, 0], toward: 1 });
    s.fold([0.2, -1], [0.2, 1], { side: [1, 0], toward: 1 });
    // Name each flap by where its paper came from. The filters pick from the faces as the step's cuts left them.
    s.layer((f) => f.sheet[0] < -0.2, (f) => f.sheet[0] > 0.2);
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
