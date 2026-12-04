import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * A finished part that flicks: a hinge about the part's own crease, out and back.
 * From whale.ts (the tail flick) and fox.ts (the ears twitch).
 * The same model as fold-mountain-in-half.ts: a diamond folded in half, the point mountain folded behind.
 *
 * Keep the faces the fold returned. In a later step, attach them to a hinge on the same line, with
 * ease 'breathe': out and back once, on one side of rest. A few tens of degrees reads as life; 180 is a fold.
 *
 * The part lies flat against the model, so it can only open away from it. That rules out ease 'flap'
 * here: 'flap' swings both ways past rest, and on this tail its other half goes through the body and
 * leaves the tail in front of it (the check passes that; `stack` shows it). 'flap' is for a part that
 * stands free, like the opened wings in fold-wings.ts.
 */
const TIP_AT = -0.4;                  // where the crease crosses the folded edge (x = 0)
const TIP_DIR = 120;                  // which way the point ends, degrees from +x toward +y: past the back (x < 0)
const a = (((270 + TIP_DIR) / 2) * Math.PI) / 180;
const CREASE: [P2, P2] = [[0, TIP_AT], [Math.cos(a), TIP_AT + Math.sin(a)]];
const FLICK = 28;                      // degrees the point opens before it closes again

export function buildFlick() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: -90, s: 1.3, ty: 0.3 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [-0.5, 0], toward: 1 });
  });

  let tip: Face[] = [];
  F.step({ diagram: 3, label: 'Mountain fold the point behind', duration: 0.9, ease: 'inOut' }, (s) => {
    tip = s.fold(...CREASE, { side: [0, -1], toward: -1 });
  });

  // The fold went toward: -1, so opening it a little is toward: +1 about the same line, same side point.
  // The tip lies behind the body and nothing lies behind the tip, so it opens into empty space.
  // No fold or split ran since `tip` was kept, so the faces are still current.
  F.step({ diagram: 3, label: 'Flick', duration: 1.0, ease: 'linear' }, (s) => {
    s.attach(tip, s.hinge(...CREASE, [0, -1], 1, FLICK, { ease: 'breathe' }));
  });
  F.step({ diagram: 3, label: 'Flick again', duration: 1.0, ease: 'linear' }, (s) => {
    s.attach(tip, s.hinge(...CREASE, [0, -1], 1, FLICK, { ease: 'breathe' }));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
