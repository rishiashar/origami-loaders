import { Folder, type Face } from 'origami-loaders';

/**
 * The fix for an ORDER: two flaps that overlap must not pass through each other.
 * The square [-1, 1]², coloured side toward you, creased across the middle first.
 *
 * Each flap is 0.6 wide and the lines are 0.8 apart, so the flaps overlap when they land.
 * Folded at the same moment they cross on the way down, and no paint order can draw that.
 * Folded like two hands, the left one lands (at 0.6) before the right one passes over it: the right
 * one has turned 21° by then. Each flap is narrower than the gap between the lines, so the left one
 * lands clear of the right one's crease, not on paper the right fold lifts.
 */
export function buildBenchTwoHands() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  let moved: Face[] = [];
  F.step({ diagram: 2, label: 'Fold the top down', duration: 0.6 }, (s) => {
    moved = s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Unfold', duration: 0.4 }, (s) => {
    s.attach(moved, s.hinge([-1, 0], [1, 0], [0, 1], -1, 180));
  });
  F.step({ diagram: 3, label: 'Fold both sides in', duration: 0.9 }, (s) => {
    s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1, at: [0, 0.6] });
    s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, at: [0.4, 1] });
  });
  F.step({ diagram: 3, label: 'Finished', duration: 1.2, pose: { s: 1.4 } });
  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
