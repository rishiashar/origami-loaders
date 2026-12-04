import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The preliminary base (square base). From crane.ts.
 * The square [-1, 1]², coloured side toward you, seen from +z (ry 0).
 *
 * Real paper: crease both diagonals as valleys, both middle lines as mountains, then push the
 * centre and let the four corners come down together to the bottom. crane.ts turns the paper over
 * to make the middle lines valleys from the back; folding them away from you here (toward: -1)
 * makes the same creases without the turn.
 *
 * The collapse is one motion with one degree of freedom, so it is written as joints, not folds:
 * - The sheet is eight triangles about the centre. The top-right quarter (TR) stays put.
 * - Each next triangle round the centre rides on the one before it: its own joint first, then
 *   its carrier's. jT, jL, jB are the middle lines, each turned by 180°.
 * - The two diagonals that do fold (top-left, bottom-right) turn by a "free" angle that the engine
 *   solves at every moment, so that the corner (1, 0) on the two triangles that meet there stays
 *   one point (s.pin). That is what closes the ring of eight without a tear.
 * - spin and lift then set the finished base upright, closed point at the top. They change no crease.
 * rot() and hinge() do not cut paper: the precreases made the faces this step moves.
 */
const h = Math.SQRT1_2;
const TR = ([u, v]: P2) => u > 0 && v > 0;
const BL = ([u, v]: P2) => u < 0 && v < 0;
const topQ = ([u, v]: P2) => v > Math.abs(u);
const rightQ = ([u, v]: P2) => u > Math.abs(v);
const bottomQ = ([u, v]: P2) => v < -Math.abs(u);
const leftQ = ([u, v]: P2) => u < -Math.abs(v);
const sheet = (test: (p: P2) => boolean): Filter => (f) => test(f.sheet);

/** The face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`no face holds sheet point ${pt}`);
  return f;
}

export function buildPreliminaryBase() {
  const F = new Folder({ rx: -30, ry: 12, ty: 0.7, tz: 0.5, o: 0 });

  const precrease = (diagram: number, label: string, a: P2, b: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.7 }, (s) => { moved = s.fold(a, b, { side, toward, at: [0.06, 1] }); });
    F.step({ diagram, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(a, b, side, -toward, 180, { ease: 'inOut' })); });
  };

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  precrease(2, 'Valley fold a diagonal', [-1, 1], [1, -1], [1, 1], 1);
  precrease(2, 'Valley fold the other diagonal', [-1, -1], [1, 1], [1, -1], 1);
  precrease(3, 'Mountain fold in half', [0, -1], [0, 1], [-0.5, 0], -1);
  precrease(3, 'Mountain fold in half the other way', [-1, 0], [1, 0], [0, 0.5], -1);

  F.step({ diagram: 4, label: 'Collapse into a preliminary base', duration: 1.4, ease: 'inOut', pose: { s: 1.22 } }, (s) => {
    const o: P2 = [0, 0];
    const jT = s.hinge(o, [0, 1], [-0.3, 0.8], -1);
    const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
    const jL = s.hinge(o, [-1, 0], [-0.8, -0.3], -1);
    const jB = s.hinge(o, [0, -1], [0.3, -0.8], -1);
    const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
    const spin = s.rot([0, 0, 0], [0, 0, 1], -135);
    const lift = s.move([0, h, 0]);
    const q = (t: (p: P2) => boolean) => s.select(sheet(t));
    const rightTop = q((p) => rightQ(p) && p[1] > 0);
    const rightBottom = q((p) => rightQ(p) && p[1] < 0);
    s.attach(q(TR), spin, lift);
    s.attach(q((p) => topQ(p) && p[0] < 0), jT, spin, lift);
    s.attach(q((p) => leftQ(p) && p[1] > 0), jTL, jT, spin, lift);
    s.attach(q(BL), jL, jTL, jT, spin, lift);
    s.attach(q((p) => bottomQ(p) && p[0] > 0), jB, jL, jTL, jT, spin, lift);
    s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
    s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
