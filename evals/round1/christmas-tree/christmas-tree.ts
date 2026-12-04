import { Folder, type Face, type P2, type Pose } from 'origami-loaders';

/**
 * The traditional origami Christmas tree: a flat coloured tree on a white trunk. When finished it sways
 * gently on its trunk, twice, as in a breeze.
 *
 * Source: origami.me, "Origami Christmas Tree", https://origami.me/christmas-tree/
 * Credit on the page: "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."
 * Followed: all 8 steps, in order. Step 1 (fold and unfold) is two engine steps. Steps 2 and 8 are
 * changes of view. Departures: step 2's text says "rotate 45° clockwise", but its picture (and step 3's)
 * has the crease vertical, which from step 1's diagonal is a turn counter-clockwise; the picture is followed.
 * The diagrams draw a thin coloured strip down the middle (steps 6, 8) where the flaps fall just short of
 * the centre line; folded exactly, the flaps meet on it and the strip is not there.
 * Exact, not measured: every line has a reference. K (steps 3, 5), H (step 6, from the diagram's two
 * reference dots) and TRUNK (step 7, "meets the bottom edge"); each was also measured on its diagram as a check.
 *
 * Sheet coordinates: the square as a diamond, corners (0, ±1) and (±1, 0), white side toward the viewer
 * (compiled colourDown). The step 1 crease is x = 0. The top corner (0, 1) is the tree's tip; the
 * left and right corners fold in behind the tree in step 3; the bottom corner (0, -1) folds up in step 4,
 * down again in step 6 and up in step 7, and that flap becomes the trunk. After the turn-over (step 8)
 * the viewer looks at the -z side: the coloured back of the sheet's top half is the tree.
 */

/** tan 22.5°: a fold from the top corner that lays a 45° edge on the centre line meets y = 0 at x = ±K. */
const K = Math.SQRT2 - 1;

const TOP: P2 = [0, 1];

/**
 * Step 6's line, y = H. The diagram gives it by reference points: the corner of the coloured triangle on
 * the outer edge, at (-K(1 - K), K), comes down onto that triangle's inner edge, which runs from (-K, 0)
 * to the tip of the step 5 flap on the centre line, (0, TIP). TIP = 1 - √2(1 - K). That gives
 * H = K(1 + TIP) / 2 = 0.243. Measured on diagram 6 as a check: 0.235 of the height; on diagram 7, 0.239.
 */
const TIP = 1 - Math.SQRT2 * (1 - K);
const H = (K * (1 + TIP)) / 2;

/** Step 7's line: halfway between the folded-down corner (y = 2H - 1) and the tree's bottom edge (y = 0). Measured on diagram 7 as a check: -0.259. */
const TRUNK = (2 * H - 1) / 2;

/** The finished view: scale, and the middle of the tree's height (top y = 1, foot y = TRUNK) in model y. */
const SCALE = 1.7;
const MID = (1 + TRUNK) / 2;
/** -SCALE * MID, raised by 0.11: the rx -20 tilt kept from the start shortens the model on screen, and the check centred it at y = -0.11 without this. */
const TY = -SCALE * MID + 0.11;

/** Two slow sways, a few degrees each way, about the foot of the trunk. Zero at both ends. */
const sway = (u: number): Partial<Pose> => {
  const θ = 3 * Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI);
  // The foot, model (0, TRUNK), turns with rz about the origin, and ry 180 mirrors x on screen.
  return { rz: θ, tx: -SCALE * TRUNK * Math.sin((θ * Math.PI) / 180) * -1 };
};

/** Where a sheet point lies after the kite fold of step 3: points outside either line are mirrored across it. */
function afterKite([x, y]: P2): P2 {
  const σ = x < 0 ? -1 : 1;
  // The line from TOP through (σK, 0). Its unit normal pointing outward.
  const d = Math.hypot(1, K);
  const n: P2 = [σ / d, K / d];
  const t = x * n[0] + (y - 1) * n[1];
  return t > 0 ? [x - 2 * t * n[0], y - 2 * t * n[1]] : [x, y];
}

/** The flap folded up in step 4: everything that lay below y = 0 after the kite fold. */
const isFront = (p: P2) => afterKite(p)[1] < 0;

export function buildChristmasTree() {
  // The view starts turned 45° clockwise, so the diamond looks like a square and x = 0 runs from its
  // bottom left to its top right corner, as diagram 1 draws the crease.
  const F = new Folder({ rx: -20, rz: -45, s: 0.75, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);

  F.step({ diagram: 1, label: 'Start with a square, white side up', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Viewer on +z: toward you is toward: 1. The top left corner on screen is model (-1, 0).
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half diagonally', duration: 0.8 }, (s) => {
    half = s.fold([0, -1], TOP, { side: [-1, 0], toward: 1 });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.5, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], TOP, [-1, 0], -1, 180, { ease: 'inOut' }));
  });

  // Diagram 2: a change of view. The crease ends up vertical, with a corner at the top.
  F.step({ diagram: 2, label: 'Rotate 45 degrees', duration: 0.7, ease: 'inOut', pose: { rz: 0, s: 1 } });

  // Each line runs from the top corner 22.5° off the centre line and meets y = 0 at x = ±K.
  F.step({ diagram: 3, label: 'Fold the top edges to the centre', duration: 1.0 }, (s) => {
    s.fold(TOP, [-K, 0], { side: [-1, 0], toward: 1, at: [0, 0.7] });
    s.fold(TOP, [K, 0], { side: [1, 0], toward: 1, at: [0.3, 1] });
  });

  // Bottom corner to top corner: every layer, along y = 0. The white underside of the bottom comes up green.
  F.step({ diagram: 4, label: 'Fold the bottom corner up to the top', duration: 1.0, pose: { s: 1.2, ty: -0.25 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  // The same two lines as step 3. Only the flap folded up in step 4 has paper outside them (the
  // shoulders of the pentagon), so the folds take just that, both of its layers.
  F.step({ diagram: 5, label: 'Fold the top edges to the centre again', duration: 1.0, pose: { s: 1.3, ty: -0.35 } }, (s) => {
    s.fold(TOP, [-K, 0], { side: [-0.5, 0.3], toward: 1, at: [0, 0.7] });
    s.fold(TOP, [K, 0], { side: [0.5, 0.3], toward: 1, at: [0.3, 1] });
  });

  // Only the front flap (step 4's) folds: the kite behind it stays. The flap's top corner lands below
  // the bottom edge, and its white back shows.
  F.step({ diagram: 6, label: 'Fold the top corner of the flap down', duration: 1.0 }, (s) => {
    s.fold([-1, H], [1, H], { where: (f) => isFront(f.sheet), side: [0, 1], toward: 1 });
  });

  // The tip of that flap, now at y = 2H - 1, comes up to the bottom edge of the tree, y = 0. The line
  // lies halfway. Only the flap reaches below the tree, so the fold needs no `where`.
  F.step({ diagram: 7, label: 'Fold the trunk tip up', duration: 0.9 }, (s) => {
    s.fold([-1, TRUNK], [1, TRUNK], { side: [0, -1], toward: 1 });
  });

  // A change of view. From here the viewer is on the -z side, and sees the coloured back of the kite and
  // the white trunk. Scaled up so the finished tree, 0.83 wide and 1.26 tall, fills the frame.
  F.step({ diagram: 8, label: 'Turn the model over', duration: 0.9, ease: 'inOut', pose: { ry: 180, s: SCALE, ty: TY }, arc: { tz: 0.3 } });

  // The show: the tree sways on its trunk, as in a breeze. The pose turns about the model's origin, so a
  // small tx keeps the foot of the trunk where it stands.
  F.step({ diagram: 8, label: 'Sway in the breeze', duration: 2.2, ease: 'linear', path: sway });
  F.step({ diagram: 8, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
