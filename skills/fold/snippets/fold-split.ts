import { Folder, type P2 } from 'origami-loaders';

/**
 * Cutting before folding. s.fold() cuts the faces along its line for you. s.hinge(), s.rot() and
 * s.attach() do not cut: they move whole faces. So a step that builds its own joints first cuts
 * the paper along every crease it will turn about, with s.split(faces, a, b), which cuts and moves
 * nothing. Here: a pleat in one move, as pleat.ts makes its pleats.
 * The square [-1, 1]², coloured side toward you, seen from +z.
 *
 * The strip between the two creases turns over about the upper one (valley). The paper below it
 * turns back the other way about the lower one (mountain) and rides on the strip. A face that
 * rides a joint on another is attached with its own joint first, then its carrier's.
 */
const UPPER: [P2, P2] = [[-1, -0.2], [1, -0.2]];
const LOWER: [P2, P2] = [[-1, -0.5], [1, -0.5]];

export function buildSplit() {
  const F = new Folder({ rx: -30, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Pleat', duration: 1.0, ease: 'inOut' }, (s) => {
    s.split(s.select(), ...UPPER);
    s.split(s.select(), ...LOWER);
    const strip = s.select((f) => f.sheet[1] < -0.2 && f.sheet[1] > -0.5);
    const below = s.select((f) => f.sheet[1] < -0.5);
    const valley = s.hinge(...UPPER, [0, -1], 1, 180, { ease: 'inOut' });
    const mountain = s.hinge(...LOWER, [0, -1], -1, 180, { ease: 'inOut' });
    s.attach(strip, valley);
    s.attach(below, mountain, valley);
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
