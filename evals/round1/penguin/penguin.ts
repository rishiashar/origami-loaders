import { Folder, side, type Face, type P2, type Pose } from 'origami-loaders';

/**
 * The traditional penguin: a kite with a gap down the middle, its side corners and bottom corner turned
 * in, folded in half so it stands as a narrow body with a white front strip. Finished, it waddles from
 * side to side, then waddles off.
 *
 * Source: origami.me, "Origami Penguin", https://origami.me/penguin/
 * Credit on the page: "Traditional design. Diagrams: Kelly Tan. Tutorial: Origami.me."
 *
 * Followed: diagram steps 1 to 6, in order. Step 1's text says "top corner to bottom corner", but its
 * picture creases the vertical diagonal (left corner onto right), and step 6 folds on that crease, so the
 * picture is followed.
 * NOT FOLDED: step 7, the head. It is an outside reverse fold of the top point, and the engine has no
 * exact motion for an outside reverse fold (s.reverse tears its crease; insideReverse refuses a point
 * that lands outside its sides). So the model ends at step 6: a headless body, as on the step 7 picture
 * before the fold. Nothing stands in for the head.
 * Measured: GAP (step 2) and CORNER_UP / CORNER_DOWN (step 4), see below. TAIL_Y (step 5) and the
 * centre crease are exact.
 *
 * Sheet coordinates: the diamond with corners (0, ±1) and (±1, 0), coloured side toward the viewer (+z)
 * at the start. Which paper becomes what (see part()): the top corner (0, 1) is the top of the body, where
 * the head would be; the two triangles outside the step 2 lines are the edge flaps, which end inside the
 * fold as the coloured back; the strip between the step 2 lines is the white front strip seen on the
 * finished side; the left and right corners (±1, 0) are tucked inside the edge flaps; the corners of the
 * kite (GAP_L / GAP_R) fold in at step 4; the bottom corner (0, -1) is the tail fold at the base. After
 * step 6 the centre crease x = 0 is the spine, on the left of the screen, and the right half lies behind.
 */

const TOP: P2 = [0, 1];
const BOTTOM: P2 = [0, -1];
const LEFT: P2 = [-1, 0];
const RIGHT: P2 = [1, 0];
const DIAMOND: P2[] = [BOTTOM, RIGHT, TOP, LEFT];
const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * Step 2: where each top-edge fold line, from the top corner, meets the lower edge, as a fraction of
 * that edge from the side corner to the bottom corner. Measured on origami.me's step 2 diagram (500 px):
 * the left line crosses x = 186 at y = 150, 159.5 at y = 200, 133 at y = 250; the diamond spans x 25..479,
 * top at y = 25, centre (252, 252). The line meets the lower-left edge at (95, 322) px, 0.31 of the edge.
 * The step says to leave a gap at the centre (an exact kite fold would be 0.41).
 */
const GAP = 0.31;
const GAP_L = lerp(LEFT, BOTTOM, GAP);
const GAP_R = lerp(RIGHT, BOTTOM, GAP);

/**
 * Step 4: each side-corner fold line, as fractions of the kite's two edges at that corner, measured from
 * the corner (GAP_L / GAP_R). Measured on origami.me's step 4 diagram (500 px): the left dotted line
 * crosses x = 128 at y = 280, 155.5 at y = 360, 162.5 at y = 380; the kite's top is (253.5, 15), its
 * bottom y = 485.5, its left corner (90.5, 323). The line meets the upper edge at (122, 263) px, 0.19 of
 * the way to the top, and the lower edge at (171, 403) px, 0.49 of the way to the bottom.
 */
const CORNER_UP = 0.19;
const CORNER_DOWN = 0.49;
/** Step 5: the bottom fold runs level through the lower ends of the step 4 lines (exact, from the text). */
const TAIL_Y = lerp(GAP_L, BOTTOM, CORNER_DOWN)[1];
const cornerLine = (corner: P2): [P2, P2] => [lerp(corner, TOP, CORNER_UP), lerp(corner, BOTTOM, CORNER_DOWN)];

/** Which part of the paper a sheet point is (the names used in the header). Mirrored onto the right half. */
function part([x, y]: P2): 'edgeFlap' | 'sideCorner' | 'tail' | 'body' {
  const q: P2 = [Math.abs(x), y];
  if (side(TOP, GAP_R, q) > 0) return 'edgeFlap';          // outside the step 2 line
  const [a, b] = cornerLine(GAP_R);
  if (side(a, b, q) > 0) return 'sideCorner';                // outside the step 4 line
  return y < TAIL_Y ? 'tail' : 'body';
}

/** Side to side on its feet, a small lift at each step: four steps, zero at both ends. */
const waddle = (u: number): Partial<Pose> => ({
  rz: 5 * Math.sin(u * Math.PI * 4),
  ty: 0.035 * Math.abs(Math.sin(u * Math.PI * 4)),
});

export function buildPenguin() {
  // Coloured side up, as the diagram starts. The viewer is on +z.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });

  // Step 1: the picture creases the vertical diagonal (left corner onto right corner).
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half', duration: 0.8 }, (s) => {
    half = s.fold(BOTTOM, TOP, { side: [-1, 0], toward: 1, at: [0.05, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.6, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge(BOTTOM, TOP, [-1, 0], -1, 180, { ease: 'inOut' }));
  });

  // From here the viewer is on −z: toward you is toward: -1. Seen from behind, model −x is on the right.
  F.step({ diagram: 1, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 180 } });

  // Step 2: each top edge in, along a line from the top corner that stops short of the centre.
  F.step({ diagram: 2, label: 'Fold the top edges in', duration: 1.1 }, (s) => {
    s.fold(TOP, GAP_L, { side: [-1, 0], toward: -1, at: [0, 0.7] });
    s.fold(TOP, GAP_R, { side: [1, 0], toward: -1, at: [0.3, 1] });
  });

  // From here the viewer is on +z again: toward you is toward: 1, and model −x is on the left.
  F.step({ diagram: 3, label: 'Turn over', duration: 0.9, ease: 'inOut', pose: { ry: 360 } });

  // Step 4: both side corners in, every layer at the corner together (the edge flap behind is joined to it).
  F.step({ diagram: 4, label: 'Fold the side corners in', duration: 1.0 }, (s) => {
    s.fold(...cornerLine(GAP_L), { side: GAP_L, toward: 1, at: [0, 0.7] });
    s.fold(...cornerLine(GAP_R), { side: GAP_R, toward: 1, at: [0.3, 1] });
  });

  // Step 5: the bottom corner up, on the level line through the corners' lower ends.
  F.step({ diagram: 5, label: 'Fold the bottom corner up', duration: 0.8 }, (s) => {
    s.fold([-1, TAIL_Y], [1, TAIL_Y], { side: BOTTOM, toward: 1 });
  });

  // Step 6: in half on the step 1 crease, the left half over onto the right, toward you.
  F.step({ diagram: 6, label: 'Fold in half on the crease', duration: 1.0, pose: { s: 1.25, tx: -0.3, ty: -0.22 } }, (s) => {
    s.fold(BOTTOM, TOP, { side: LEFT, toward: 1 });
  });

  // Step 7, the head, is an outside reverse fold: not folded (see the header).

  F.step({ diagram: 7, label: 'Waddle', duration: 2.4, ease: 'linear', path: waddle });
  F.step({ diagram: 7, label: 'Waddle off', duration: 1.0, phase: 'outro', ease: 'in', pose: { tx: 1.3, o: 0 }, path: (u) => ({ rz: 5 * Math.sin(u * Math.PI * 3) }) });
  return F.compile();
}
