import { Folder, eases, type P2 } from 'origami-loaders';

/**
 * rot(): a turn about the axis a→b by the right-hand rule, given in degrees.
 * The square [-1, 1]², coloured side toward you (+z).
 * The top strip turns by a fixed angle; the bottom strip by a function of the step's
 * progress, which must apply its own ease. The axis can leave the sheet (a z coordinate).
 */
const TOP: [P2, P2] = [[-1, 0.5], [1, 0.5]];     // points along +x
const BOTTOM: [P2, P2] = [[1, -0.5], [-1, -0.5]]; // points along -x

export function buildRotDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the strips in', duration: 1.2, pose: { s: 1.3 } }, (s) => {
    s.split(s.select(), ...TOP);
    s.split(s.select(), ...BOTTOM);
    // About +x, a positive turn carries +y toward +z: the top strip comes toward you.
    s.attach(s.select((f) => f.sheet[1] > 0.5), s.rot(...TOP, 180, { at: [0, 0.7] }));
    // About -x, a positive turn carries -y toward +z. The function gets plain progress 0 to 1.
    s.attach(s.select((f) => f.sheet[1] < -0.5), s.rot(...BOTTOM, (d) => 180 * eases.inOut(d), { at: [0.3, 1] }));
  });

  // The whole model tips about a vertical axis through x = 0, raised off the table by 0.2.
  F.step({ diagram: 3, label: 'Tip it', duration: 1.0 }, (s) => {
    s.attach(s.select(), s.rot([0, -1, 0.2], [0, 1, 0.2], (d) => 30 * eases.breathe(d)));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
