import { Folder, type P2 } from 'origami-loaders';

/**
 * split() cuts faces without moving them. fold() cuts for you; hinge() and rot() do not,
 * so a step that builds its own joints splits first. A soft cut leaves no crease mark:
 * it stands for paper that flexes. The square [-1, 1]², coloured side toward you.
 */
const LEFT: [P2, P2] = [[-0.5, 1], [-0.5, -1]];
const RIGHT: [P2, P2] = [[0.5, -1], [0.5, 1]];
const FLEX: [P2, P2] = [[-1, 0.4], [1, 0.4]];

export function buildSplitDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the sides in', duration: 1.0, pose: { s: 1.3 } }, (s) => {
    s.split(s.select(), ...LEFT);
    s.split(s.select(), ...RIGHT);
    // Faces are known by where they came from on the sheet: f.sheet never changes.
    s.attach(s.select((f) => f.sheet[0] < -0.5), s.hinge(...LEFT, [-1, 0], 1, 180, { at: [0, 0.7] }));
    s.attach(s.select((f) => f.sheet[0] > 0.5), s.hinge(...RIGHT, [1, 0], 1, 180, { at: [0.3, 1] }));
  });

  // The top of every layer bends back a little and springs flat again. No crease mark is left.
  F.step({ diagram: 3, label: 'Flex the top', duration: 1.0 }, (s) => {
    const top = s.split(s.select(), ...FLEX, true).filter((f) => s.info(f).model[1] > 0.4);
    s.attach(top, s.hinge(...FLEX, [0, 1], -1, 25, { ease: 'breathe' }));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
