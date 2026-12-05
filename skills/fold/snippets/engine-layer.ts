import { Folder } from 'origami-loaders';

/**
 * layer(): say which paper ends on top where two pieces overlap.
 * The square [-1, 1]², coloured side toward you. Both sides fold in, each flap 0.6 wide on lines 0.8 apart,
 * so the flaps overlap in the middle (x from -0.2 to 0.2) when they land.
 * Folded at the same moment, the flaps would pass through each other on the way down, which paper cannot
 * do, and the check reports THROUGH. So they fold like two hands: the right one lands (at 0.6) before the
 * left one passes over it, and lands clear of the left one's crease. The left one lands later, on top.
 * The engine stacks two hands as it would two steps, so the motion already puts the left flap on top, and
 * layer() changes nothing here: it writes down that order, and shows the call. It decides where the motion
 * cannot: paper that lands in one plane together without passing through, such as the two halves of a
 * rabbit ear lying down (engine-geometry.ts: without its layer() the lower half ends on top).
 * Never use it to put the hand that lands first on top. A forced order holds against the motion, and the
 * check does not see it: with the two windows swapped, this call still passes.
 * Each side of layer() is a list of faces or a filter; this uses filters.
 */
export function buildLayerDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold both sides in, left on top', duration: 1.0, pose: { s: 1.4 } }, (s) => {
    s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, at: [0, 0.6] });
    s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1, at: [0.4, 1] });
    // Name each flap by where its paper came from. The filters pick from the faces as the step's cuts left them.
    s.layer((f) => f.sheet[0] < -0.4, (f) => f.sheet[0] > 0.4);
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
