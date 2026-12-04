import { Folder } from 'origami-loaders';

/**
 * The cupboard fold: two opposite edges folded to the centre line, like two doors closing.
 * The square [-1, 1]², coloured side down (compile({ colourDown: true })), seen from +z.
 * Each crease sits halfway between its edge and the centre line: x = ±0.5.
 */
export function buildCupboard() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the sides to the centre', duration: 0.9 }, (s) => {
    s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
