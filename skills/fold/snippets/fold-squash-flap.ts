import { Folder, eases, vertex, type P2 } from 'origami-loaders';

/**
 * The squash fold, with vertex(). The diamond with corners (0, ±1) and (±1, 0), white side up
 * (colourDown), seen from +z. Folded in half twice it is a triangle with two flaps lying on the
 * left. The top flap is squashed into a square. (The same behind makes a preliminary base.)
 *
 * Real paper: lift the top flap until it stands, open its two layers and press it flat, so that
 * its folded edge comes down on the centre line.
 *
 * Four panels meet at V, the top of the model, joined in a ring by four creases:
 * - 'stays': the paper under the flap, and with it the half of the flap's lower layer next to
 *   the centre line.
 * - 'page': the half of the flap's top layer next to the centre line. It turns over to the right
 *   about the centre line, like a page: the one turn this step drives.
 * - 'right': the rest of the top layer. It rides on the page and folds back over it on a new crease, FOLD.
 * - 'left': the rest of the lower layer. It folds over to the left on FOLD, one layer down.
 * 'right' and 'left' meet on the flap's folded edge, EDGE. It opens flat and ends on the centre line.
 * vertex() gives every other turn from the page's, so no crease opens on the way.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const V: P2 = [0, 0];
/** A point on each crease of the squash, where the paper lies after the two folds in half. */
const CENTRE: P2 = [0, -1];      // the centre line: the flap is joined to the paper under it here
const FOLD: P2 = [-0.5, -0.5];   // the new crease, halfway between the centre line and the folded edge
const EDGE: P2 = [-1, 0];        // the flap's folded edge

/** The flap is the right half of the sheet: the bottom quarter is its top layer, the top quarter its lower layer. */
type Part = 'stays' | 'page' | 'right' | 'left';
function part([x, y]: P2): Part {
  if (x < 0) return 'stays';
  if (y < 0) return y < -x ? 'page' : 'right';
  return y > x ? 'stays' : 'left';
}

export function buildSquashFlap() {
  const F = new Folder({ rx: -25, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the top corner down', duration: 0.8, pose: { ty: 0.4 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });
  F.step({ diagram: 3, label: 'Fold the right corner over', duration: 0.8, pose: { s: 1.5, ty: 0.75 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [1, -0.2], toward: 1 });
  });

  F.step({ diagram: 4, label: 'Squash the top flap', duration: 1.4, ease: 'inOut' }, (s) => {
    s.split(s.select((f) => f.sheet[0] > 0), V, FOLD);   // rot does not cut: make the new crease first
    const q = (p: Part) => s.select((f) => part(f.sheet) === p);
    // The creases in the order the paper joins the panels: stays, CENTRE, page, FOLD, right, EDGE, left, FOLD, stays.
    // The page lies to the right of V → CENTRE, where the second fold put it, so a negative turn about it
    // lifts it toward +z, toward you, and over to the right (engine.md, rot). FOLD is in the list twice:
    // two creases on one line, so the other way this vertex folds is a plain fold on FOLD, and vertex()
    // never takes it. No third argument.
    const t = vertex(V, [CENTRE, FOLD, EDGE, FOLD]).drive(0, (d) => -180 * eases.inOut(d));
    const page = s.rot(V, CENTRE, t[0]);
    s.attach(q('page'), page);
    s.attach(q('right'), s.rot(V, FOLD, t[1]), page);   // rides on the page
    s.attach(q('left'), s.rot(FOLD, V, t[3]));           // joined to what stays across the last crease: axis the other way
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.2, o: 0 } });
  return F.compile({ colourDown: true });
}
