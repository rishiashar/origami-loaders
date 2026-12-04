import { Folder, eases, turn, sub, dot, angleAbout, track, type StepBuilder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * Butterfly: the traditional origami butterfly, folded from a square on a waterbomb-like double
 * collapse (top and bottom), then narrowed, folded in half and pleated so the two wings spread.
 * Finished, it bobs and tips its wings toward and away from you (the whole model, on a path).
 *
 * Sequence: https://origami.me/butterfly/ — the page credits it "Traditional design. Diagrams: Nick
 * Robinson." 15 steps; every step but 15 is here, in its order.
 *
 * Sheet: the square [-1, 1]², white side up at the start (compile with colourDown), seen from +z.
 * Steps 2 and 5 turn it over and back; step 14 turns it over again, so the finished model is seen from
 * -z. The top quarter (y > 0.5) and its corner triangles become the upper wings' front; the bottom
 * quarter (y < -0.5) and its corners become the lower wings; the side quarters (|x| > 0.5) fold in
 * as the body's front layers. After step 12 the sheet's left half (x < 0) is the front half; step 13
 * folds it back out on the line L, and the model is then mirror-symmetric about L, which the final view
 * stands upright.
 *
 * Departures and what the engine could not do:
 * - Step 7 is folded as one collapse from the flat sheet (sides in first, then the top down, the top
 *   corners carried out and squashed). The photo makes a full cupboard fold first and then folds the top
 *   down; done that way rigidly the corners cannot get out from under the top (see step 8), so the model
 *   folds the corners out while the sides come in, as the diagram's picture 7 (2) draws it.
 * - Step 8 is NOT exact. With the side flaps already folded in, the bottom corners lie on the front of
 *   the bottom strip, and no rigid motion lets the strip come up without passing through them: of the
 *   two ways the vertex can move, one takes the strip through the corner flap, the other the corner into
 *   the body. Real paper bends ("the bottom corners will shift outward"). The model follows the first
 *   way, so for about the first third of the step the bottom strip is drawn through the corner flaps,
 *   and the check reports ORDER there. The end of the step is exact.
 * - Step 13's line has "no exact reference": measured off the diagram (L below).
 * - Step 15 ("fold the top flap to the right", then spread the wings and fold the butterfly slightly in
 *   half) is left out. Seen from behind after step 14, the layer nearest you at the body is the back
 *   half, whose edge is the spine; I could not find a single flat fold of it that the drawing describes
 *   (one that moves a narrow flap to the right over the spine) without tearing the spine or the L crease,
 *   so the step is not faked. The spreading and lifting into 3D is also left out. The finished outline
 *   already matches the diagram's finished picture.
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
 * front of the bottom strip T. At V = (σ0.5, -0.5) four creases move: T's hinge (y = -0.5), the A–B
 * crease (now V to (0, 0)), the B–C crease (now V to (0, -1)) and the C–T crease: one degree of
 * freedom, driven by T's angle τ.
 *
 * B's angle ψ is the root that keeps C's corner Q = sheet (σ, -1) half a unit from T's corner
 * P = sheet (σ0.5, -1) with B lifted toward the viewer (track, ok: z ≥ 0); C's angle φ turns P onto
 * T's P about the B–C crease. Worked out on the right side; the left side's axes run the other way,
 * so the same angles mirror it.
 *
 * NOT EXACT, and the engine cannot do better: rigidly this collapse cannot start. The corners lie on
 * the front of T, and of the two ways the linkage can move from there, one takes T through C and the
 * other takes B into A (checked: Q stays behind T's plane for the whole step on this branch; dipping T
 * back first has no solution at all). Real paper bends here ("the bottom corners will shift outward").
 * The model takes the branch where T passes through the corner C in the first part of the step.
 */
const V8: P2 = [0.5, -0.5];
const tau8 = (u: number) => -180 * u;
const P8 = (u: number) => turn([-1, -0.5], [1, -0.5], tau8(u), [0.5, -1, 0]);
const Q8 = (ψ: number) => turn(V8, [0, 0], ψ, [0, -1, 0]);
const psi8 = track((u, ψ) => { const d = sub(Q8(ψ), P8(u)); return dot(d, d) - 0.25; }, 0, { ok: (_u, ψ) => Q8(ψ)[2] >= -1e-9 });
// track samples the root, so its last value is a little short of 180: close the gap by the end, so
// the step ends exactly flat. φ runs 0 to 180; angleAbout reports the last 180 as -180.
const f8 = (u: number, ψ: number) => { const d = sub(Q8(ψ), P8(u)); return dot(d, d) - 0.25; };
const psi8F = (u: number) => {
  // Refine the sampled root: minimise f² near it (the root turns double at the very end), up to 180.
  let lo = Math.max(0, psi8(u) - 4), hi = Math.min(180, psi8(u) + 4);
  for (let k = 0; k < 80; k++) {
    const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
    if (f8(u, a) ** 2 < f8(u, b) ** 2) hi = b; else lo = a;
  }
  return u >= 1 ? 180 : (lo + hi) / 2;
};
const phi8 = (u: number) => {
  const φ = angleAbout(V8, [0, -1], [0.5, -1, 0], turn(V8, [0, 0], -psi8F(u), P8(u)));
  return φ < -90 ? φ + 360 : φ;
};

function collapseBottom(s: StepBuilder) {
  const e = -1;
  const ez = (d: number) => eases.inOut(d);
  const T = s.select((f) => part(f.sheet, e, 1) === 'T');
  s.attach(T, s.rot([-1, -0.5], [1, -0.5], (d) => tau8(ez(d))));
  for (const σ of [-1, 1]) {
    const V: P2 = [σ * 0.5, -0.5];
    const ax = (b: P2): [P2, P2] => (σ > 0 ? [V, b] : [b, V]);
    const jB = s.rot(...ax([0, 0]), (d) => psi8F(ez(d)));
    const jC = s.rot(...ax([0, -1]), (d) => phi8(ez(d)));
    const sel = (p: Part) => s.select((f) => part(f.sheet, e, σ) === p);
    s.attach(sel('B'), jB);
    s.attach(sel('C'), jC, jB);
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

  // Step 7, first half: a cupboard fold, both side quarters to the centre line, the whole height.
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
  F.step({ diagram: 13, label: 'Fold the top flap to the left', duration: 1.1, pose: { tx: 0 } }, (s) => {
    s.fold(L[0], L[1], { where: (f) => f.sheet[0] < 0, side: [0.6, -0.2], toward: 1 });
  });

  // Step 14: turn over. The model is now seen from -z. The butterfly is mirror-symmetric about L, which
  // leans 11.5° off the vertical, so the view turns to stand L upright.
  F.step({ diagram: 14, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 540, rz: 11.5, s: 1.27, tx: 0.17, ty: 0.52 }, arc: { tz: 0.3 } });

  // The show: the butterfly bobs and its wings dip, as a whole (the wing creases are buried under the
  // body's layers, so the whole model moves on a path).
  F.step({ diagram: 14, label: 'Flutter', duration: 1.6, ease: 'linear', path: (u) => ({ ty: 0.08 * Math.sin(2 * Math.PI * u), rx: 14 * Math.sin(2 * Math.PI * u) }) });
  F.step({ diagram: 14, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
