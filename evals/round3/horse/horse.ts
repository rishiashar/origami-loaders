import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The traditional origami horse, as far as it can be folded without scissors: steps 1 to 7 of its
 * diagram, which end on a creased square base. It is not a horse yet, and it does not become one here.
 *
 * Source: origami.me, "How to Make an Easy Origami Horse", https://origami.me/horse/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 *
 * Why it stops at step 7: step 8 cuts the front layer up the centre line with scissors, from the open
 * point to the step 6 crease, and every later step (the split flaps folded up into legs, the hooves, the
 * narrowing, the tail and the head reversed out of the cut halves) is folded on that cut. The engine has no
 * cut (SKILL.md rule 8), so the model ends at the step before it, and steps 8 to 20 are declared left out.
 *
 * Followed: steps 1 to 7, in order, each as the diagram draws it. Step 1's two creases and step 3's two
 * creases are each two fold-and-unfold pairs (the lines cross). Step 6 is a fold and its unfold. Nothing is
 * measured: every line has an exact reference (the diagonals, the book folds, edges to the centre line at
 * 22.5°, the top folded along the flaps' top edges).
 *
 * Sheet coordinates: the diamond with corners T (0, 1), R (1, 0), B (0, -1) and L (-1, 0), coloured side
 * toward +z, seen from +z at the start (coloured side up, as the diagram starts). Its diagonals are the
 * lines x = 0 and y = 0; the book folds ("in half on both sides") are the lines y = x and y = -x, which
 * meet the edges at (±0.5, ±0.5). After the turn-over in step 2 the white side faces you (you see -z).
 * In the square base the sheet's centre is the closed point at the top, all four corners meet at the open
 * point at the bottom, the bottom square (round corner B) stays where it lay, at the back, and the top
 * square (round corner T) lies at the front, coloured side out, and the two side squares (round L and R)
 * are folded in half inside, one on each side. In the horse the diagram goes on to make, the halves that
 * step 8 cuts from the front and back squares would become the four legs, and the two side squares the
 * head and the tail.
 *
 * When finished it rocks gently, a path on the pose: no flap is free to move on its own.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * The eight triangles round the centre, by where a sheet point lies. The book folds y = ±x cut the diamond
 * into four squares round its corners (T, R, B, L); the diagonals cut each square in two. In the square base
 * the B square stays where it is, the T square lies over it, and the side squares are folded in half on the
 * diagonal y = 0 between them.
 */
type Part = 'TL' | 'TR' | 'RU' | 'RD' | 'BR' | 'BL' | 'LD' | 'LU';
function part([x, y]: P2): Part {
  if (y > Math.abs(x)) return x < 0 ? 'TL' : 'TR';
  if (y < -Math.abs(x)) return x < 0 ? 'BL' : 'BR';
  if (x > 0) return y > 0 ? 'RU' : 'RD';
  return y > 0 ? 'LU' : 'LD';
}
const parts = (...names: Part[]): Filter => (f) => names.includes(part(f.sheet));

// The square base, where it lies after step 4 (the B square's own place): the closed point C at the centre
// of the sheet, the open point O at the bottom corner, the side corners VL and VR at the edge midpoints.
const h = Math.SQRT1_2;
const C: P2 = [0, 0];
const O: P2 = [0, -1];
const VR: P2 = [0.5, -0.5];
const VL: P2 = [-0.5, -0.5];
/**
 * Step 5: a lower edge of the front flap folds to the centre line, so its crease halves the 45° between
 * them at O: 22.5° off the centre line. It meets the upper edge C → VR at XR (exact, nothing measured).
 */
const XR: P2 = [1 - h, h - 1];
const XL: P2 = [h - 1, h - 1];
/**
 * Step 6: the folded flaps' top edges lie on y = h - 1, the line through XL and XR (VR mirrored across
 * O → XR lands on the centre line at (0, h - 1)). The top folds there.
 */
const WAIST = h - 1;

/** The face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`horse: no face holds sheet point ${pt}`);
  return f;
}

export function buildHorse() {
  // The starting pose: tilted back a little, lifted and invisible, so the intro can bring it in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a diamond', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  /** A fold and its unfold, as two steps: the same faces turn back on the same line. */
  const crease = (diagram: number, label: string, a: P2, b: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.6 }, (s) => { moved = s.fold(a, b, { side, toward, at: [0.06, 1] }); });
    F.step({ diagram, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(a, b, side, -toward, 180, { ease: 'inOut' })); });
  };

  // Seen from +z, coloured side up: a valley fold is toward: 1.
  // 1. Both diagonals, valley. The vertical arrow's tail is at the bottom corner, the horizontal one's at the
  // right corner: those are the corners that move. The two lines cross, so they are two crease pairs.
  crease(1, 'Fold the bottom corner up', [-1, 0], [1, 0], [0, -1], 1);
  crease(1, 'Fold the right corner over', [0, -1], [0, 1], [1, 0], 1);

  // 2. Turn over: white side up.
  F.step({ diagram: 2, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });
  // Seen from -z now: a valley fold is toward: -1, and model +x shows on the left of the screen.

  // 3. Both book folds, valley. Each arrow's tail is on a lower edge of the picture: the screen's lower right
  // is model (-x, -y), so the first fold lifts the model's lower-left half over the line y = -x, and the
  // second the lower-right half over y = x.
  crease(3, 'Fold in half edge to edge', [-1, 1], [1, -1], [-0.5, -0.5], -1);
  crease(3, 'Fold in half the other way', [-1, -1], [1, 1], [0.5, -0.5], -1);

  // 4. Collapse into a square base: the top, left and right corners come down to the bottom corner, which
  // stays. This is crane.ts's collapse turned 225° into the diamond, with the B square, not the crane's
  // top-right square, as the part that stays, so no spin or lift is needed. The book folds turn 180° toward
  // you (valleys from the white side); the left and right halves of the diagonal y = 0 turn by one solved
  // angle, so that the corner (-0.5, -0.5), where the ring of eight triangles closes, stays one point.
  F.step({ diagram: 4, label: 'Collapse into a square base', duration: 1.4, ease: 'inOut', pose: { s: 1.8, ty: 0.9 }, arc: { ty: -0.15 } }, (s) => {
    // The arc lowers the view while the top square stands up toward you, so it stays in the frame.
    const o: P2 = [0, 0];
    const jRD = s.hinge(o, [0.5, -0.5], [0.55, -0.25], -1);
    const jRU = s.rot(o, [1, 0], 'free', { free: 0 });
    const jT = s.hinge(o, [0.5, 0.5], [0.25, 0.55], -1);
    const jLU = s.hinge(o, [-0.5, 0.5], [-0.55, 0.25], -1);
    const jLD = s.rot(o, [-1, 0], 'free', { free: 0 });
    const q = (...names: Part[]) => s.select(parts(...names));
    const ld = q('LD');
    s.attach(q('RD'), jRD);
    s.attach(q('RU'), jRU, jRD);
    s.attach(q('TL', 'TR'), jT, jRU, jRD);
    s.attach(q('LU'), jLU, jT, jRU, jRD);
    s.attach(ld, jLD, jLU, jT, jRU, jRD);
    s.pin(withVertex(ld, [-0.5, -0.5]), withVertex(q('BL'), [-0.5, -0.5]), [-0.5, -0.5]);
  });
  // Seen from -z, front to back: the T square (coloured side out), then on each side the two halves of a
  // side square, then the B square. Model +x (the R square's side) shows on the left of the screen.

  // 5. The lower edges of the front flap to the centre line, top layer only. The front flap on each side is
  // the T square's half and the side square's upper triangle behind it: they are joined along the upper
  // edge, which the crease crosses at XR, so both fold. The screen's left (model +x) goes first.
  let kiteR: Face[] = [], kiteL: Face[] = [];
  F.step({ diagram: 5, label: 'Fold the lower edges to the centre', duration: 0.95 }, (s) => {
    kiteR = s.fold(O, XR, { where: parts('TR', 'RU'), side: VR, toward: -1, at: [0, 0.72] });
    kiteL = s.fold(O, XL, { where: parts('TL', 'LU'), side: VL, toward: -1, at: [0.28, 1] });
  });

  // 6. The top corner down along the flaps' top edges, then back up. Every layer meets at the closed point,
  // so this folds through all of them: the photo shows the folded top flat, with no back point standing
  // above it, and step 8 repeats only steps 5 and 7 behind, not this one.
  let top: Face[] = [];
  F.step({ diagram: 6, label: 'Fold the top corner down', duration: 0.65 }, (s) => {
    top = s.fold([-1, WAIST], [1, WAIST], { side: C, toward: -1 });
  });
  F.step({ diagram: 6, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => {
    s.attach(top, s.hinge([-1, WAIST], [1, WAIST], C, 1, 180, { ease: 'inOut' }));
  });

  // 7. Unfold the flaps from step 5: each turns back on its own crease, away from you, two hands.
  F.step({ diagram: 7, label: 'Unfold the side flaps', duration: 0.8, ease: 'inOut' }, (s) => {
    s.attach(kiteR, s.hinge(O, XR, VR, 1, 180, { at: [0, 0.7], ease: 'inOut' }));
    s.attach(kiteL, s.hinge(O, XL, VL, 1, 180, { at: [0.3, 1], ease: 'inOut' }));
  });

  // The show: the creased base rocks gently on the table. Each square of the base is joined to its neighbours
  // along two folded edges, so no flap can turn alone about one crease; the whole model moves instead, on a
  // path that is 0 at both ends.
  const rock = (u: number) => ({ rz: 3 * Math.sin(2 * Math.PI * u), ty: 0.03 * Math.sin(4 * Math.PI * u) });
  F.step({ diagram: 7, label: 'Rock', duration: 2.2, ease: 'linear', path: rock });

  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.5, o: 0 } });

  const CUT = 'step 8 cuts the front layer with scissors, which the engine cannot do (SKILL.md rule 8)';
  const AFTER = 'folded on the cut made in step 8, so it belongs to a model that has had that step';
  const leftOut: Record<number, string> = { 8: CUT };
  for (let n = 9; n <= 20; n++) leftOut[n] = AFTER;
  return F.compile({ leftOut });
}
