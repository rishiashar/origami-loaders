import { Folder, eases, vertex, type Face, type P2 } from 'origami-loaders';

/**
 * Pajarita, the little paper bird of Spain: a traditional design. The sequence is origami.me's, step for
 * step: https://origami.me/pajarita/ (diagrams by Nick Robinson, tutorial by Origami.me). Finished, the
 * bird bobs on the table and nods its head.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1], white side up at the start (colourDown). The sheet
 * is blintzed (steps 2-3), creased into a 4 by 4 grid on the back (step 5) and opened again (step 6).
 * The sheet's corner square [0.5, 1]², by the corner (1, 1), becomes the head: folded behind at step 9,
 * it comes out at step 13 in two layers, coloured on both faces. The triangles by the corners (-1, -1),
 * (-1, 1) and (1, -1) are the three points that swing out at steps 8, 11 and 10. Folded in half at step
 * 13, they lie together inside the bottom of the body, their tips at the tail.
 *
 * Steps 8, 10 and 11 are each the corner of a windmill base: four creases about one point, beside a flap
 * folded flat earlier, given by vertex() (snippet fold-windmill-base.ts). Step 13 is four creases about
 * the corner of the head, (0.5, 0.5): the body's diagonal, the head square's diagonal on the same line,
 * and the two edges where the head square is joined to the corner triangles wrapped round to the other
 * side. Those two open out as the body closes.
 *
 * Where the model departs from the diagram:
 * - The finished bird in the picture stands: its body is opened into 3D. That shaping is not a numbered
 *   step and no step's words ask for it, so the model ends flat, as step 13 leaves it. The view turns 45°
 *   during step 13 (rz) so the head stands up as in the picture.
 * - Step 5 creases the side corners as two hands, then the top and bottom as two hands.
 * - The drawing for step 7 shows creases on x = 0 and y = 0 and none on the diagonals. The paper has the
 *   diagonals (step 1) and never x = 0 or y = 0. Nothing later folds on either.
 */
/** The creases of step 5 are x = ±Q and y = ±Q: each corner of the blintzed square folds to the centre. */
const Q = 0.5;

/**
 * Step 8's parts, by where a point was on the flat sheet. The step-7 flap is the sheet left of x = -0.5.
 * T: the bottom strip that folds up. B: the triangle of the flap between the diagonal y = x and the
 * corner crease y = -1 - x, which swings out. C: the flap's bottom corner, below the diagonal.
 */
function part8([x, y]: P2): 'T' | 'B' | 'C' | 'rest' {
  if (x > -Q) return y < -Q ? 'T' : 'rest';
  if (y < x) return 'C';
  if (y < -1 - x) return 'B';
  return 'rest';
}

/**
 * Step 10's parts on the sheet. T: the strip right of x = 0.5 between y = -0.5 and 0.5; the part of the
 * step-9 corner below y = 0.5 is in it, since that part lies behind the strip. B: the triangle of the
 * bottom strip between the corner crease x - y = 1 and the diagonal y = -x, which swings down. C: the
 * strip's corner, above that diagonal.
 */
function part10([x, y]: P2): 'T' | 'B' | 'C' | 'rest' {
  if (y > -Q) return x > Q && y < Q ? 'T' : 'rest';
  if (y > -x) return 'C';
  if (x - y > 1) return 'B';
  return 'rest';
}

/**
 * Step 11's parts on the sheet, step 8's mirrored in y = 0. T: the top strip between x = -0.5 and 0.5,
 * with the part of the step-9 corner left of x = 0.5 (it lies behind the strip). B: the step-7 flap's
 * triangle between the corner crease y = 1 + x and the diagonal y = -x. C: the flap's top corner.
 */
function part11([x, y]: P2): 'T' | 'B' | 'C' | 'rest' {
  if (x > -Q) return x < Q && y > Q ? 'T' : 'rest';
  if (y > -x) return 'C';
  if (y > 1 + x) return 'B';
  return 'rest';
}

export function buildPajarita() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 1. Seen from +z, white side up: toward you is toward: 1. The arrows' solid heads are at the top
  // corners, the hollow ones at the bottom: each bottom corner goes up to the opposite top corner and back.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Crease a diagonal', duration: 0.6 }, (s) => {
    moved = s.fold([-1, 1], [1, -1], { side: [-1, -1], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge([-1, 1], [1, -1], [-1, -1], -1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 1, label: 'Crease the other diagonal', duration: 0.6 }, (s) => {
    moved = s.fold([-1, -1], [1, 1], { side: [1, -1], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => {
    s.attach(moved, s.hinge([-1, -1], [1, 1], [1, -1], -1, 180, { ease: 'inOut' }));
  });

  // Step 2: the bottom-left corner to the centre. The crease joins the midpoints of the two edges beside it.
  F.step({ diagram: 2, label: 'Fold a corner to the centre', duration: 0.7 }, (s) => {
    s.fold([-1, 0], [0, -1], { side: [-1, -1], toward: 1 });
  });

  // Step 3: the other three corners to the centre, three hands a moment apart. None lands on another.
  F.step({ diagram: 3, label: 'Fold the other corners in', duration: 1.2, pose: { s: 1.15 } }, (s) => {
    s.fold([1, 0], [0, 1], { side: [1, 1], toward: 1, at: [0, 0.6] });
    s.fold([-1, 0], [0, 1], { side: [-1, 1], toward: 1, at: [0.2, 0.8] });
    s.fold([1, 0], [0, -1], { side: [1, -1], toward: 1, at: [0.4, 1] });
  });

  // Step 4: turn over. From here the viewer is on -z: toward you is toward: -1, and model +x is on
  // the left of the screen.
  F.step({ diagram: 4, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Step 5: each corner of the diamond to the centre and back, through all the layers. The creases are
  // x = ±0.5 and y = ±0.5. Left and right first, two hands, then top and bottom.
  let m1: Face[] = [], m2: Face[] = [];
  F.step({ diagram: 5, label: 'Crease the side corners to the centre', duration: 0.9 }, (s) => {
    m1 = s.fold([Q, -1], [Q, 1], { side: [1, 0], toward: -1, at: [0, 0.7] });
    m2 = s.fold([-Q, -1], [-Q, 1], { side: [-1, 0], toward: -1, at: [0.3, 1] });
  });
  F.step({ diagram: 5, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(m1, s.hinge([Q, -1], [Q, 1], [1, 0], 1, 180, { ease: 'inOut', at: [0, 0.8] }));
    s.attach(m2, s.hinge([-Q, -1], [-Q, 1], [-1, 0], 1, 180, { ease: 'inOut', at: [0.2, 1] }));
  });
  F.step({ diagram: 5, label: 'Crease the top and bottom corners to the centre', duration: 0.9 }, (s) => {
    m1 = s.fold([-1, Q], [1, Q], { side: [0, 1], toward: -1, at: [0, 0.7] });
    m2 = s.fold([-1, -Q], [1, -Q], { side: [0, -1], toward: -1, at: [0.3, 1] });
  });
  F.step({ diagram: 5, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(m1, s.hinge([-1, Q], [1, Q], [0, 1], 1, 180, { ease: 'inOut', at: [0, 0.8] }));
    s.attach(m2, s.hinge([-1, -Q], [1, -Q], [0, -1], 1, 180, { ease: 'inOut', at: [0.2, 1] }));
  });

  // Step 6: unfold the four corners folded in at steps 2 and 3. They lie behind, on +z, and open away
  // from the viewer, each about its own crease. The full square is back, coloured side toward you.
  F.step({ diagram: 6, label: 'Unfold the corners behind', duration: 1.2, ease: 'inOut', pose: { s: 1 } }, (s) => {
    const corners: [P2, P2, P2][] = [[[1, 0], [0, 1], [1, 1]], [[0, 1], [-1, 0], [-1, 1]], [[-1, 0], [0, -1], [-1, -1]], [[0, -1], [1, 0], [1, -1]]];
    corners.forEach(([a, b, c], i) => {
      const flap = s.select((f) => Math.abs(f.sheet[0]) + Math.abs(f.sheet[1]) > 1 && f.sheet[0] * c[0] > 0 && f.sheet[1] * c[1] > 0);
      s.attach(flap, s.hinge(a, b, c, -1, 180, { ease: 'inOut', at: [i * 0.15, 0.55 + i * 0.15] }));
    });
  });

  // Step 7: the right edge on screen, model x = -1, to the centre line, on the crease x = -0.5.
  F.step({ diagram: 7, label: 'Fold the right edge to the centre', duration: 0.8, pose: { s: 1.05 } }, (s) => {
    s.fold([-Q, -1], [-Q, 1], { side: [-1, 0], toward: -1 });
  });

  // Step 8: the bottom edge up to the centre on y = -0.5, while the bottom corner of the step-7 flap is
  // pulled out to the right on screen: the windmill base's corner (snippet fold-windmill-base.ts), seen
  // from -z and with one flap. Four creases meet at V = (-0.5, -0.5), each already creased. Round V from
  // the paper that stays: the flap's crease V to (0, 0) into B8, its crease V to (0, -1) into C8, the
  // step-7 crease into T8, T8's line back. The turn is positive about +x: the strip at -y comes toward -z.
  F.step({ diagram: 8, label: 'Fold the bottom up, the corner swings out', duration: 1.3, ease: 'inOut', pose: { ty: -0.2 } }, (s) => {
    const V: P2 = [-Q, -Q];
    const rise = (d: number) => 180 * eases.inOut(d);
    s.attach(s.select((f) => part8(f.sheet) === 'T'), s.rot([-1, -Q], [1, -Q], rise));
    const t = vertex(V, [[0, 0], [0, -1], [-Q, -1], [-1, -Q]]).drive(3, rise);
    const jB = s.rot(V, [0, 0], t[0]);
    s.attach(s.select((f) => part8(f.sheet) === 'B'), jB);
    s.attach(s.select((f) => part8(f.sheet) === 'C'), s.rot(V, [0, -1], t[1]), jB);
  });

  // Step 9: the top-left corner on screen, model (1, 1), goes behind on the crease from (1, 0) to (0, 1)
  // that step 2 made. Behind, away from a viewer on -z, is toward: 1. Only the one layer lies there.
  F.step({ diagram: 9, label: 'Mountain fold the corner behind', duration: 0.8 }, (s) => {
    s.fold([1, 0], [0, 1], { side: [1, 1], toward: 1 });
  });

  // Step 10: the left edge on screen, model x = 1, to the centre on x = 0.5, while the corner of the
  // bottom strip (folded up at step 8) swings down. Step 8's collapse turned a quarter: V = (0.5, -0.5),
  // the strip is the flap folded earlier and T10 is the paper right of x = 0.5 in the model, with the
  // part of the step-9 corner that lies behind it. Round V from the paper that stays: the strip's crease
  // V to (0, 0) into B10, its crease V to (1, 0) into C10, the step-8 crease into T10, T10's line back.
  // About +y a positive turn sends the paper at +x toward -z, toward the viewer.
  F.step({ diagram: 10, label: 'Fold the left edge in, the corner swings down', duration: 1.3, ease: 'inOut', pose: { tx: -0.25, ty: 0.07 } }, (s) => {
    const V: P2 = [Q, -Q];
    const rise = (d: number) => 180 * eases.inOut(d);
    s.attach(s.select((f) => part10(f.sheet) === 'T'), s.rot([Q, -1], [Q, 1], rise));
    const t = vertex(V, [[0, 0], [1, 0], [1, -Q], [Q, -1]]).drive(3, rise);
    const jB = s.rot(V, [0, 0], t[0]);
    s.attach(s.select((f) => part10(f.sheet) === 'B'), jB);
    s.attach(s.select((f) => part10(f.sheet) === 'C'), s.rot(V, [1, 0], t[1]), jB);
  });

  // Step 11: step 8 mirrored top to bottom. The top strip, with the part of the step-9 corner behind it,
  // comes down on y = 0.5 while the top corner of the step-7 flap is pushed in and swivels out to the
  // right on screen. V = (-0.5, 0.5). About +x a negative turn sends the paper at +y toward -z.
  F.step({ diagram: 11, label: 'Fold the top down, the corner swivels out', duration: 1.3, ease: 'inOut', pose: { s: 1.3, tx: -0.3, ty: 0.36 } }, (s) => {
    const V: P2 = [-Q, Q];
    const rise = (d: number) => -180 * eases.inOut(d);
    s.attach(s.select((f) => part11(f.sheet) === 'T'), s.rot([-1, Q], [1, Q], rise));
    const t = vertex(V, [[0, 0], [0, 1], [-Q, 1], [-1, Q]]).drive(3, rise);
    const jB = s.rot(V, [0, 0], t[0]);
    s.attach(s.select((f) => part11(f.sheet) === 'B'), jB);
    s.attach(s.select((f) => part11(f.sheet) === 'C'), s.rot(V, [0, 1], t[1]), jB);
  });

  // Step 12: turn over. The viewer is on +z again: toward you is toward: 1, model +x on the right.
  F.step({ diagram: 12, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 360, tx: 0.3 }, arc: { tz: 0.3 } });

  // Step 13: the coloured square on top is the sheet's corner square [0.5, 1]², folded behind at step 9.
  // It lies on [0, 0.5]² and is joined round the model's edges to the two corner triangles that steps 10
  // and 11 brought to the other side: across x = 0.5 to one in the lower-right half of the body, across
  // y = 0.5 to one in the upper-left half. The body folds in half on its diagonal y = x, the upper-left
  // half coming toward you onto the other, and the square folds the other way on its own diagonal and
  // swings out past x = 0.5, both its halves together: the head. Four creases meet at V = (0.5, 0.5).
  // Round V from the half that stays: the body's diagonal into the half that folds, y = 0.5 into the
  // square's upper half, the square's diagonal (on the same line as the body's) into its lower half,
  // x = 0.5 back. The driven turn is the body's: about V to (0, 0) the half at y > x comes to +z by a
  // negative turn.
  F.step({ diagram: 13, label: 'Fold in half, the head comes out', duration: 1.4, ease: 'inOut', pose: { rz: 45, s: 1.5, tx: -0.53, ty: 0.07 } }, (s) => {
    const V: P2 = [Q, Q];
    const head = ([x, y]: P2) => x > Q && y > Q;
    const t = vertex(V, [[0, 0], [0, Q], [0, 0], [Q, 0]]).drive(0, (d) => -180 * eases.inOut(d));
    const jY = s.rot(V, [0, 0], t[0]);
    s.attach(s.select((f) => !head(f.sheet) && f.model[1] > f.model[0]), jY);
    s.attach(s.select((f) => head(f.sheet) && f.sheet[1] > f.sheet[0]), s.rot(V, [0, Q], t[1]), jY);
    s.attach(s.select((f) => head(f.sheet) && f.sheet[1] < f.sheet[0]), s.rot([Q, 0], V, t[3]));
  });

  // The show. The bird bobs twice on the table (the whole model, a path), then nods its head: both of the
  // head's layers turn together about x = 0.5, where each is joined to the body, a little toward you and
  // back. The head lies on no paper, so it clears everything.
  const bob = (u: number) => ({ ty: 0.05 * Math.sin(2 * Math.PI * u) ** 2, rz: 3 * Math.sin(2 * Math.PI * u) });
  F.step({ diagram: 13, label: 'Bob', duration: 1.6, ease: 'linear', path: bob });
  F.step({ diagram: 13, label: 'Nod the head', duration: 1.0 }, (s) => {
    s.attach(s.select((f) => f.sheet[0] > Q && f.sheet[1] > Q), s.hinge([Q, -1], [Q, 1], [0.7, 0.15], 1, 25, { ease: 'breathe' }));
  });

  F.step({ diagram: 13, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
