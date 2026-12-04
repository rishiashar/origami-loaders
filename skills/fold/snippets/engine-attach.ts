import { Folder, type P2 } from 'origami-loaders';

/**
 * attach() and the order of a chain. The square [-1, 1]², coloured side toward you.
 * In one step the top half folds down over the bottom half, and while it turns,
 * its top-right corner folds behind it. The corner rides two joints: its own fold
 * first (innermost), then the half's fold that carries it.
 */
const MID: [P2, P2] = [[-1, 0], [1, 0]];
const CORNER: [P2, P2] = [[0.3, 1], [1, 0.3]];

export function buildAttachDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold down, a corner behind', duration: 1.2, pose: { s: 1.2, ty: 0.6 } }, (s) => {
    // Both lines are given where the paper lies at the start of the step.
    s.split(s.select(), ...MID);
    s.split(s.select((f) => f.sheet[1] > 0), ...CORNER);
    const half = s.hinge(...MID, [0, 1], 1, 180);
    const corner = s.hinge(...CORNER, [1, 1], -1, 180, { at: [0, 0.6] });
    const isCorner = (p: P2) => p[0] + p[1] > 1.3;
    s.attach(s.select((f) => f.sheet[1] > 0 && !isCorner(f.sheet)), half);
    s.attach(s.select((f) => isCorner(f.sheet)), corner, half);
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.2, o: 0 } });
  return F.compile();
}
