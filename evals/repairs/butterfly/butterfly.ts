import { Folder, eases, vertex, within, type StepBuilder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * Butterfly: the traditional origami butterfly, folded from a square on a waterbomb-like double
 * collapse (top and bottom), then narrowed, folded in half and pleated so the two wings spread.
 * Finished, it bobs and tips its wings toward and away from you (the whole model, on a path).
 *
 * Sequence: https://origami.me/butterfly/. The page credits it "Traditional design. Diagrams: Nick
 * Robinson." 15 steps, all here in their order; only the 3D shaping at the end of step 15 is left out.
 *
 * This is the round 2 model repaired: steps 8 and 15 are new, the rest is as its author wrote it. What
 * changed and why: evals/repairs/butterfly/REPAIR.md.
 *
 * Sheet: the square [-1, 1]², white side up at the start (compile with colourDown), seen from +z.
 * Steps 2 and 5 turn it over and back; step 14 turns it over again, so the finished model is seen from
 * -z. The top quarter (y > 0.5) and its corner triangles become the upper wings' front; the bottom
 * quarter (y < -0.5) and its corners become the lower wings; the side quarters (|x| > 0.5) fold in
 * as the body's front layers. After step 12 the sheet's left half (x < 0) is the front half; step 13
 * folds it back out on the line L, and the model is then mirror-symmetric about L, which the final view
 * stands upright.
 *
 * Departures:
 * - Step 7 is folded as one collapse from the flat sheet (sides in first, then the top down, the top
 *   corners carried out and squashed), as the diagram's picture 7 (2) draws it. The photo makes a full
 *   cupboard fold first and then folds the top down. That order folds too: after the cupboard fold the
 *   top vertex is the mirror of step 8's, and the same vertex() call folds it without collision (tried
 *   on the bench, not used here, so step 7 stays as its author wrote it).
 * - Step 13's line has "no exact reference": measured off the diagram (L below).
 * - Step 15's drawing is the mirror image of the model after the turn-over that steps 13 and 14 draw:
 *   it puts the nearer wing on the right, where steps 13 and 14 put it on the left. The model follows
 *   the paper: the nearer wing's narrow flap that reaches past L folds back over L onto its own wing,
 *   which on this screen is to the left. The fold and its result are the drawing's, mirrored.
 * - Step 15's second half, "gently spread the wings and slightly fold the butterfly in half", shapes
 *   the model in 3D and is left out (a flat model may leave out a last step that only opens it out).
 */
/**
 * The parts of one end of the sheet in the windmill-like collapse of steps 7 and 8. e = 1 for the top
 * end, -1 for the bottom; σ = 1 for the right side, -1 for the left. Sheet coordinates.
 * - T: the end strip, |x| < 0.5 and e·y > 0.5. It folds over on y = e·0.5.
 * - C: the triangle (σ0.5, e0.5), (σ, e), (σ0.5, e) beside T. It goes with T.
 * - B: the triangle (σ0.5, e0.5), (σ, 0), (σ, e). It turns out, between A and C.
 * - A: the rest of the side quarter σx > 0.5: the cupboard flap.
 */
type Part = 'T' | 'B' | 'C' | 'A' | 'base';
function part([x, y]: P2, e: number, σ: number): Part {
  const u = σ * x, v = e * y;
  if (u < 0.5) return Math.abs(x) < 0.5 && v > 0.5 ? 'T' : 'base';
  if (v > u) return 'C';
  if (v > 1 - u) return 'B';
  return 'A';
}

/** A face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`no face holds sheet point ${pt}`);
  return f;
}

/**
 * Step 8: the bottom end collapses as the top did, but now the side quarters are already folded in,
 * so a sheet point (x, y) with |x| > 0.5 lies at (σ - x, y), and the bottom corners (B, C) lie on the
 * front of the bottom strip T. At V = (σ0.5, -0.5) four creases move: T's hinge (y = -0.5), the C–T
 * crease (x = σ0.5 below V), the B–C crease (now V to (0, -1)) and the A–B crease (now V to (0, 0)).
 * The side flap A stays folded on the base, so A and the base turn as one panel, S. That is a vertex
 * of four creases, and the side flap being folded already does not change that: vertex() takes the
 * creases as lines where they lie at the start of the step.
 *
 * Round S from the A–B crease: B, then C, then T, then back to S across T's hinge. T is driven.
 * A vertex like this folds two ways from flat, and only one is free of collisions. Here the creases
 * next to T's hinge (A–B and C–T) turn further than it ('ahead', vertex()'s default): B swings up off
 * the strip early, C opens off the strip's front, and the corners come out as the strip rises. The
 * other way ('behind') keeps C behind the strip's front for the whole step: the strip goes through
 * the corner. The first version of this model took that way, by tracking the root nearest 0.
 */
function collapseBottom(s: StepBuilder) {
  const e = -1;
  // T's turn about +x: a negative turn lifts the paper at -y toward +z, the viewer.
  const rise = (d: number) => -180 * eases.inOut(d);
  const jT = s.rot([-1, -0.5], [1, -0.5], rise);
  s.attach(s.select((f) => part(f.sheet, e, 1) === 'T'), jT);
  for (const σ of [-1, 1]) {
    const V: P2 = [σ * 0.5, -0.5];
    // creases[3] = (-1, -0.5), so T's joint, rot(creases[3], V, t[3]), is jT: t[3] is rise exactly.
    const t = vertex(V, [[0, 0], [0, -1], [σ * 0.5, -1], [-1, -0.5]]).drive(3, rise);
    const jB = s.rot(V, [0, 0], t[0]);
    const sel = (p: Part) => s.select((f) => part(f.sheet, e, σ) === p);
    s.attach(sel('B'), jB);
    s.attach(sel('C'), s.rot(V, [0, -1], t[1]), jB);
    s.layer((f) => part(f.sheet, e, σ) === 'C', (f) => part(f.sheet, e, σ) === 'B');
    s.layer((f) => part(f.sheet, e, σ) === 'B', (f) => part(f.sheet, e, σ) === 'A');
  }
  s.layer((f) => part(f.sheet, e, 1) === 'T', (f) => part(f.sheet, e, 1) === 'B' || part(f.sheet, e, -1) === 'B');
}

/**
 * Step 13's crease L, measured off diagram 13 (the half model, spine at x = 0, top edge at y = 0,
 * 390 px to the unit): it meets the top edge at x = 0.136 and the roof's lower edge (y = -0.48) at
 * x = 0.038, so it reaches the spine at y = -0.67, below the body's top half.
 */
const L: [P2, P2] = [[0.136, 0], [0.038, -0.48]];

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/**
 * Step 7 in one motion, from the flat sheet: the side quarters (A) fold in to the centre line while
 * the top strip (T) folds down on y = 0.5, and each top corner (B, C) is carried out and squashed
 * flat between them. At V = (σ0.5, 0.5) five creases meet (A–base, A–B, B–C, C–T, T–base). A and T
 * are driven, A first, as the text says ("start by folding the edges in, then fold the top down");
 * B and C turn by free angles that keep C's corner (σ0.5, 1) on T's.
 */
function collapseTop(s: StepBuilder) {
  const jT = s.rot([-1, 0.5], [1, 0.5], (d) => 180 * clamp01((d - 0.3) / 0.7));
  s.attach(s.select((f) => part(f.sheet, 1, 1) === 'T'), jT);
  const T = s.select((f) => part(f.sheet, 1, 1) === 'T');
  for (const σ of [-1, 1]) {
    const V: P2 = [σ * 0.5, 0.5];
    const jA = s.rot([σ * 0.5, -1], [σ * 0.5, 1], (d) => -σ * 180 * clamp01(d / 0.7));
    // The left axes run the other way, so that one shared angle is the mirror image of the right's:
    // both corners take the same path (the solver alone took a different one on each side).
    const ax = (b: P2): [P2, P2] => (σ > 0 ? [V, b] : [b, V]);
    const jB = s.rot(...ax([σ, 0]), 'free', { free: 0 });
    const jC = s.rot(...ax([σ, 1]), 'free', { free: 1 });
    const sel = (p: Part) => s.select((f) => part(f.sheet, 1, σ) === p);
    const C = sel('C');
    s.attach(sel('A'), jA);
    s.attach(sel('B'), jB, jA);
    s.attach(C, jC, jB, jA);
    s.pin(withVertex(C, [σ * 0.5, 1]), withVertex(T, [σ * 0.5, 1]), [σ * 0.5, 1]);
    s.layer((f) => part(f.sheet, 1, σ) === 'C', (f) => part(f.sheet, 1, σ) === 'B');
    s.layer((f) => part(f.sheet, 1, σ) === 'B', (f) => part(f.sheet, 1, σ) === 'A');
    s.layer((f) => part(f.sheet, 1, σ) === 'A', (f) => part(f.sheet, 1, σ) === 'base');
  }
  // From the viewer (+z) in: T and C, then B, then A, then the base.
  s.layer((f) => part(f.sheet, 1, 1) === 'T', (f) => part(f.sheet, 1, 1) === 'B' || part(f.sheet, 1, -1) === 'B');
}

export function buildButterfly() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  /** Fold and unfold. Several creases in one step fold together (two hands), then unfold together. */
  const crease = (diagram: number, label: string, lines: { a: P2; b: P2; side: P2; at?: [number, number] }[], toward: number) => {
    const moved: Face[][] = [];
    F.step({ diagram, label, duration: 0.6 }, (s) => {
      lines.forEach((l, i) => { moved[i] = s.fold(l.a, l.b, { side: l.side, toward, at: l.at ?? [0.06, 1] }); });
    });
    F.step({ diagram, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => {
      lines.forEach((l, i) => s.attach(moved[i], s.hinge(l.a, l.b, l.side, -toward, 180, { ease: 'inOut' })));
    });
  };

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Seen from +z, white side up: a valley fold is toward: 1.
  crease(1, 'Crease in half', [{ a: [-1, 0], b: [1, 0], side: [0, 1] }], 1);
  crease(1, 'Crease in half the other way', [{ a: [0, -1], b: [0, 1], side: [-1, 0] }], 1);

  F.step({ diagram: 2, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });
  // Seen from -z, colour up: a valley fold is toward: -1.
  crease(3, 'Crease a diagonal', [{ a: [-1, -1], b: [1, 1], side: [-1, 1] }], -1);
  crease(3, 'Crease the other diagonal', [{ a: [-1, 1], b: [1, -1], side: [1, 1] }], -1);
  crease(4, 'Crease two corners to the centre', [
    { a: [0, 1], b: [1, 0], side: [1, 1], at: [0, 0.7] },
    { a: [0, -1], b: [-1, 0], side: [-1, -1], at: [0.3, 1] },
  ], -1);
  crease(4, 'Crease the other two corners', [
    { a: [0, 1], b: [-1, 0], side: [-1, 1], at: [0, 0.7] },
    { a: [0, -1], b: [1, 0], side: [1, -1], at: [0.3, 1] },
  ], -1);

  F.step({ diagram: 5, label: 'Turn over again', duration: 0.8, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
  // Seen from +z again, white up: a valley fold is toward: 1.
  crease(6, 'Crease the sides to the centre', [
    { a: [-0.5, -1], b: [-0.5, 1], side: [-1, 0], at: [0, 0.7] },
    { a: [0.5, -1], b: [0.5, 1], side: [1, 0], at: [0.3, 1] },
  ], 1);
  crease(6, 'Crease the top and bottom to the centre', [
    { a: [-1, 0.5], b: [1, 0.5], side: [0, 1], at: [0, 0.7] },
    { a: [-1, -0.5], b: [1, -0.5], side: [0, -1], at: [0.3, 1] },
  ], 1);

  // Step 7: one collapse, the sides in and the top down (collapseTop).
  F.step({ diagram: 7, label: 'Collapse: sides in, top down', duration: 1.4, ease: 'inOut', pose: { s: 1.25 } }, (s) => collapseTop(s));

  F.step({ diagram: 8, label: 'Push the bottom edge up', duration: 1.4, ease: 'inOut', pose: { s: 1.15, ty: 0.1 } }, (s) => collapseBottom(s));

  // Step 9: each lower flap (B and C of the bottom end, with the piece of the bottom strip beside them)
  // folds down about the A–B crease, which runs from the centre (0, 0) to (σ0.5, -0.5) now.
  const lowFlap = (σ: number): Filter => (f) => {
    const p = part(f.sheet, -1, σ);
    return p === 'B' || p === 'C' || (p === 'T' && σ * f.sheet[0] > 0 && σ * f.sheet[0] - f.sheet[1] > 1);
  };
  F.step({ diagram: 9, label: 'Fold the bottom flaps down', duration: 1.1 }, (s) => {
    s.fold([0, 0], [-0.5, -0.5], { where: lowFlap(-1), side: [-0.6, -0.1], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, -0.5], { where: lowFlap(1), side: [0.6, -0.1], toward: 1, at: [0.3, 1] });
  });

  // Step 10: a mountain fold on y = 0. Everything above it goes behind; every layer, they are one sheet.
  F.step({ diagram: 10, label: 'Fold the top behind', duration: 0.9, pose: { s: 1.45, ty: 0.4 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 0.3], toward: -1 });
  });

  // Step 11: narrow the body. Each crease runs from the body's top corner (σ0.5, 0) to the middle of
  // the lower flap's outer edge, which runs (σ0.5, -0.5) to (0, -1): its middle is (σ0.25, -0.75).
  // Every layer of the body on that side folds (they are joined along the outer edge); the top,
  // folded behind in step 10 (sheet y > 0), stays.
  F.step({ diagram: 11, label: 'Narrow the body', duration: 1.1 }, (s) => {
    for (const σ of [-1, 1]) {
      s.fold([σ * 0.5, 0], [σ * 0.25, -0.75], {
        where: (f) => f.sheet[1] < 0 && σ * f.sheet[0] > 0, side: [σ * 0.49, -0.45], toward: 1, at: σ < 0 ? [0, 0.7] : [0.3, 1],
      });
    }
  });

  // Step 12: fold in half, the left half over onto the right (toward the viewer). The left half of the
  // sheet (sheet x < 0) is now in front.
  F.step({ diagram: 12, label: 'Fold in half', duration: 1.0, pose: { s: 1.5, tx: -0.55, ty: 0.45 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [-0.5, -0.3], toward: 1 });
  });

  // Step 13: the front flap (the left half of the sheet) folds back to the left on L, a line from the
  // top edge near the fold to the spine low down. "No exact reference": measured off diagram 13.
  let wing: Filter = () => false;
  F.step({ diagram: 13, label: 'Fold the top flap to the left', duration: 1.1, pose: { tx: 0 } }, (s) => {
    wing = within(s.fold(L[0], L[1], { where: (f) => f.sheet[0] < 0, side: [0.6, -0.2], toward: 1 }));
  });

  // Step 14: turn over. The model is now seen from -z. The butterfly is mirror-symmetric about L, which
  // leans 11.5° off the vertical, so the view turns to stand L upright.
  F.step({ diagram: 14, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 540, rz: 11.5, s: 1.27, tx: 0.17, ty: 0.52 }, arc: { tz: 0.3 } });

  // Step 15: seen from behind, the nearest layers at the body are the back half's, and between the
  // spine (x = 0) and L they reach past L: a narrow sliver, joined at the spine to the strip of the
  // front half that step 13 left on this side of L. The sliver is joined to the back wing along L and
  // the strip to the front wing along L, so the two fold on L together in one plain fold: every layer
  // on the spine's side of L except the front wing. The sliver lands on the back wing, the strip on
  // top of it, and the strip's step-13 crease opens flat, so the front wing runs on across L into the
  // strip: the ridge at the body. Toward the viewer, who is at -z.
  F.step({ diagram: 15, label: 'Fold the top flap over', duration: 1.0 }, (s) => {
    s.fold(L[0], L[1], { where: (f) => !wing(f), side: [0.03, -0.2], toward: -1 });
  });

  // The show: the butterfly bobs and its wings dip, as a whole (the wing creases are buried under the
  // body's layers, so the whole model moves on a path).
  F.step({ diagram: 15, label: 'Flutter', duration: 1.6, ease: 'linear', path: (u) => ({ ty: 0.08 * Math.sin(2 * Math.PI * u), rx: 14 * Math.sin(2 * Math.PI * u) }) });
  F.step({ diagram: 15, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
