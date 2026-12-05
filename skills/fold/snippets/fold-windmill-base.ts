import { Folder, eases, vertex, type P2 } from 'origami-loaders';

/**
 * A collapse whose neighbours are already folded flat: the windmill base, folded the way most diagrams
 * teach it. The square, white side up (colourDown), seen from +z: a fold toward you is toward: 1.
 *
 * Real paper: fold the left and right edges to the centre line (a cupboard fold). Fold the top edge down
 * to the centre line: the top corners of the two flaps cannot stay where they are, so each is pulled out
 * sideways and pressed flat into a triangle. Then the same at the bottom.
 *
 * Each pressed corner is one vertex, V, where the cupboard crease meets the line the edge folds on. Four
 * creases meet there. The flap the cupboard fold laid down does not lift: it stays folded, and moves with
 * the paper under it as one panel. In the order the paper joins the panels round V (e = 1 at the top,
 * -1 at the bottom; σ = 1 on the right, -1 on the left):
 * - 'base' stays, with the flap 'A' lying on it. Across the flap's diagonal crease, V to (0, 0) where the
 *   flap lies, it is joined to
 * - 'B', the triangle of the flap that swings out to the side. Across the flap's other diagonal, V to
 *   (0, e), it is joined to
 * - 'C', the corner of the flap. Across the cupboard crease beyond V it is joined to
 * - 'T', the end strip, which folds over on y = e·0.5: the one turn the step drives. Across that line it
 *   is joined to the base again.
 * vertex() gives every other turn from T's, so no crease opens on the way.
 *
 * No two of the four creases lie on one line, so the vertex folds two ways. Left out, drive()'s third
 * argument is 'ahead': the creases next to T's line turn further than it, B swings out early and C opens
 * off the strip, and nothing passes through anything. With 'behind' the check passes the top step, but its
 * strip shows the strip standing in front of the corners, the corners end white side out, and the bottom
 * step fails with ORDER. Try the default first, and strip the step either way.
 */
/** The cupboard creases are x = ±Q; the ends fold over on y = ±Q. */
const Q = 0.5;

type Part = 'T' | 'C' | 'B' | 'A' | 'base';
/** Which part of the collapse at end e, side σ, a sheet point is. */
function part([x, y]: P2, e: number, σ: number): Part {
  const u = σ * x, v = e * y;
  if (u < Q) return Math.abs(x) < Q && v > Q ? 'T' : 'base';
  if (v > u) return 'C';
  if (v > 1 - u) return 'B';
  return 'A';
}

export function buildWindmillBase() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Fold the sides to the centre', duration: 0.9, pose: { s: 1.3 } }, (s) => {
    s.fold([-Q, -1], [-Q, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold([Q, -1], [Q, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  /** One end: the strip folds over toward you and both of its corners are pulled out and pressed flat. */
  const end = (diagram: number, e: number, label: string, scale: number) =>
    F.step({ diagram, label, duration: 1.3, ease: 'inOut', pose: { s: scale } }, (s) => {
      // rot does not cut. Cut the strip's line across the base and each flap's two diagonals, in the paper
      // the other end's collapse has not moved: its base and its flaps' 'A'.
      s.split(s.select((f) => Math.abs(f.sheet[0]) < Q && part(f.sheet, -e, 1) === 'base'), [-1, e * Q], [1, e * Q]);
      for (const σ of [-1, 1]) {
        const V: P2 = [σ * Q, e * Q];
        const flap = s.select((f) => σ * f.sheet[0] > Q && part(f.sheet, -e, σ) === 'A');
        s.split(s.split(flap, V, [0, 0]), V, [0, e]);
      }
      // About +x, a positive turn lifts the paper at +y toward you, a negative one the paper at -y.
      const rise = (d: number) => e * 180 * eases.inOut(d);
      s.attach(s.select((f) => part(f.sheet, e, 1) === 'T'), s.rot([-1, e * Q], [1, e * Q], rise));
      for (const σ of [-1, 1]) {
        const V: P2 = [σ * Q, e * Q];
        // Round V from what stays: (0, 0) into B, (0, e) into C, the cupboard crease into T, T's line back.
        // creases[3] lies on T's line, so rot(creases[3], V, t[3]) is T's turn, and t[3] is rise itself.
        const t = vertex(V, [[0, 0], [0, e], [σ * Q, e], [-1, e * Q]]).drive(3, rise);
        const jB = s.rot(V, [0, 0], t[0]);
        s.attach(s.select((f) => part(f.sheet, e, σ) === 'B'), jB);
        s.attach(s.select((f) => part(f.sheet, e, σ) === 'C'), s.rot(V, [0, e], t[1]), jB);   // rides on B
      }
    });
  end(3, 1, 'Fold the top down, the corners pull out', 1.05);   // the corners come out sideways: close out
  end(4, -1, 'Fold the bottom up, the corners pull out', 1.05);

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
