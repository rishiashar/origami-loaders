import { Folder, registerModel } from 'origami-loaders';

/**
 * registerModel(): give a model a name so <origami-loader model="napkin"> plays it.
 * The builder runs once, the first time a loader asks for that name.
 */
export function buildNapkin() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8, pose: { ty: 0.6, s: 1.2 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.2, o: 0 } });
  return F.compile();
}

registerModel('napkin', buildNapkin);
