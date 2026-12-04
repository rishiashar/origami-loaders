import { Folder } from 'origami-loaders';

/**
 * Turning the paper over twice. pose is absolute: the first turn is ry 180, the second ry 360.
 * Each turn swaps which `toward` means "toward you". The model's x, y, z never change.
 * The square [-1, 1]², front (+z) toward you at the start.
 */
export function buildTurnDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  // ry 0: you see +z. Toward you is toward: 1.
  F.step({ diagram: 2, label: 'Fold the bottom edge up', duration: 0.8 }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 });
  });

  // A half turn about the screen's up-down axis. arc lifts it toward you so it clears the table.
  F.step({ diagram: 3, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // ry 180: you see -z. Toward you is toward: -1, and model +x shows on the left.
  F.step({ diagram: 4, label: 'Fold the top edge down', duration: 0.8 }, (s) => {
    s.fold([-1, 0.5], [1, 0.5], { side: [0, 1], toward: -1 });
  });

  // ry 360, not another 180: 180 again would be no change at all.
  F.step({ diagram: 5, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });

  // ry 360: you see +z again. Toward you is toward: 1. The side point is model +x,
  // the right of the screen again.
  F.step({ diagram: 6, label: 'Fold the right side over', duration: 0.8, pose: { s: 1.8, tx: 0.9 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 });
  });

  F.step({ diagram: 6, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
