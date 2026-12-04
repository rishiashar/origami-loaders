import { Folder, type P2 } from 'origami-loaders';

/**
 * The blintz: all four corners folded to the centre. From envelope.ts.
 * The square [-1, 1]², coloured side down, seen from +z, so the corners bring the colour out.
 * Each crease joins the midpoints of the two edges beside its corner; the corner lands on (0, 0).
 * Opposite corners go together, two hands at a time.
 */
const corners: { line: [P2, P2]; corner: P2 }[] = [
  { line: [[1, 0], [0, 1]], corner: [1, 1] },
  { line: [[-1, 0], [0, -1]], corner: [-1, -1] },
  { line: [[0, -1], [1, 0]], corner: [1, -1] },
  { line: [[0, 1], [-1, 0]], corner: [-1, 1] },
];

export function buildBlintz() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  for (const pair of [0, 2]) {
    F.step({ diagram: 2 + pair / 2, label: 'Fold two corners to the centre', duration: 0.9, pose: { s: pair ? 1.15 : 1 } }, (s) => {
      corners.slice(pair, pair + 2).forEach(({ line, corner }, i) => {
        s.fold(line[0], line[1], { side: corner, toward: 1, at: i ? [0.3, 1] : [0, 0.7] });
      });
    });
  }

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
