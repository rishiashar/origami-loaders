import { Folder, type Face, type P2 } from 'origami-loaders';

/**
 * Free angles and pin(): a square base collapsing in one step, as in crane.ts.
 * The square [-1, 1]². Four creases meet at the centre: the two midlines and the
 * diagonal from (-1, 1) to (1, -1). Going round the centre the paper is one chain
 * of eight triangles. The midline hinges are driven; the two diagonal hinges are
 * 'free', one shared angle, and the solver finds it so that the two triangles that
 * meet at the sheet corner (1, 0) stay joined there.
 */
const h = Math.SQRT1_2;
const topQ = ([u, v]: P2) => v > Math.abs(u);
const rightQ = ([u, v]: P2) => u > Math.abs(v);
const bottomQ = ([u, v]: P2) => v < -Math.abs(u);
const leftQ = ([u, v]: P2) => u < -Math.abs(v);

/** The face (of a few) that has this sheet point as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`no face holds sheet point ${pt}`);
  return f;
}

export function buildPinDemo() {
  const F = new Folder({ rx: -30, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Collapse into a square base', duration: 1.4, ease: 'inOut', pose: { s: 1.2 } }, (s) => {
    const o: P2 = [0, 0];
    for (const p of [[0, 1], [1, 0], [-1, 1], [1, 1]] as P2[]) s.split(s.select(), o, p);
    const jT = s.hinge(o, [0, 1], [-0.3, 0.8], -1);
    const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
    const jL = s.hinge(o, [-1, 0], [-0.8, -0.3], -1);
    const jB = s.hinge(o, [0, -1], [0.3, -0.8], -1);
    const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
    const spin = s.rot([0, 0, 0], [0, 0, 1], -135);
    const lift = s.move([0, h, 0]);
    const q = (t: (p: P2) => boolean) => s.select((f) => t(f.sheet));
    const rightTop = q((p) => rightQ(p) && p[1] > 0);
    const rightBottom = q((p) => rightQ(p) && p[1] < 0);
    // Going round the centre from the top-right, each triangle rides the one before it.
    s.attach(q(([u, v]) => u > 0 && v > 0), spin, lift);
    s.attach(q((p) => topQ(p) && p[0] < 0), jT, spin, lift);
    s.attach(q((p) => leftQ(p) && p[1] > 0), jTL, jT, spin, lift);
    s.attach(q(([u, v]) => u < 0 && v < 0), jL, jTL, jT, spin, lift);
    s.attach(q((p) => bottomQ(p) && p[0] > 0), jB, jL, jTL, jT, spin, lift);
    s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
    // The chain ends where it began: the last triangle must meet the first at sheet point (1, 0).
    s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
  });

  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
