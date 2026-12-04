import { Folder, angleAbout, eases, turn, v3, type Face, type P2 } from 'origami-loaders';

/**
 * The traditional origami goldfish, folded as far as paper folding alone takes it: steps 1 to 11.
 * Diagram: https://origami.me/goldfish/ ("Traditional design. Diagrams: Nick Robinson.").
 *
 * NOT FINISHED AS A FISH. Step 12 of the diagram cuts the top layer with scissors along one edge,
 * two thirds of the way, and step 14 unwraps that cut layer round to the back to make the tail
 * (step 13 only precreases for 14). The engine has no cut: every crease it makes stays joined, and
 * separating two faces along a line is a TEAR. So the model stops at the end of step 11, the square
 * that the diagram cuts next, and rather than fake the tail it sways once and leaves.
 *
 * Sheet: the diamond with corners (0, ±1) and (±1, 0), white side up (colourDown). Seen from +z
 * except between steps 9 and 10 (turned over), so a valley fold is toward: 1.
 * - The top corner (0, 1) folds down onto the bottom one at step 2: the sheet's top half is the front
 *   of the body, the bottom half the back (see part()).
 * - The left and right corners (±1, 0) fold in at step 3; their tips (|x| > 0.5) fold up at step 4 and
 *   out at steps 5 and 6: these are the two fins, which end as the fish's eye fin on the square.
 * - The top corner's tip, (0, 1) to y = 0.62 on the sheet, folds up at step 7 and shows white; step 8
 *   folds the front up again, white band showing. The bottom corner (0, -1) folds up behind at step 10.
 * - Step 11 opens the pocket between front and back and flattens it as a square (see the step).
 *
 * Departures and doubts:
 * - Diagram 12 does not draw the fin where the collapse leaves it, poking over the diagonal into the
 *   white half. Photo 12 (real paper, seen mirrored) shows it there, as this model has it.
 * - The finished square is shown with the diagram's orientation, diagonal T to R upright (rz -45).
 */

const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The centre of the folded diamond after step 3: its four flap corners meet here. */
const C: P2 = [0, -0.5];
/** Steps 5 and 6: the fin crease leaves C at 22.5° from the vertical (radians). */
const FIN = Math.PI / 8;
/**
 * Step 7 has no reference point: its line is measured off diagram 7 (0.230 of the way from the centre
 * line to the bottom corner) and off diagram 8 (the white triangle's base, 0.243): y = -0.5 - 0.12.
 */
const LIP = -0.62;

type Part = 'front' | 'back' | 'flapL' | 'flapR' | 'cornerL' | 'cornerR';
/**
 * Which part of the paper a sheet point is.
 * - back: the sheet's bottom half between the step-3 creases (|y| ≥ |x|, y < 0): the back of the body.
 * - front: the top half between them: after step 2 it lies over the back, the front of the body.
 * - flapL/R: the side corners folded in at step 3 (both layers), less their tips:
 * - cornerL/R: the tips beyond |x| = 0.5, the flap halves folded up at step 4. They become the fins.
 */
function part([x, y]: P2): Part {
  if (Math.abs(y) >= Math.abs(x)) return y > 0 ? 'front' : 'back';
  if (x < -0.5) return 'cornerL';
  if (x > 0.5) return 'cornerR';
  return x < 0 ? 'flapL' : 'flapR';
}
const isFlap = (σ: number) => (p: P2) => {
  const q = part(p);
  return σ < 0 ? q === 'flapL' || q === 'cornerL' : q === 'flapR' || q === 'cornerR';
};

export function buildGoldfish() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 1: crease the vertical diagonal (left half over onto the right, then back).
  let half: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half sideways', duration: 0.7 }, (s) => {
    half = s.fold([0, -1], [0, 1], { side: [-1, 0], toward: 1, at: [0.06, 1] });
  });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
    s.attach(half, s.hinge([0, -1], [0, 1], [-1, 0], -1, 180, { ease: 'inOut' }));
  });

  // Step 2: the top corner down onto the bottom corner. The sheet's top half (sheet y > 0) is in front now.
  F.step({ diagram: 2, label: 'Fold the top corner down', duration: 0.8, pose: { ty: 0.35 } }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, 1], toward: 1 });
  });

  // Step 3: each side corner onto the bottom corner. The crease halves the 90° at the top middle:
  // it runs from (0, 0) to (∓0.5, -0.5), and the top edges land on the centre line.
  F.step({ diagram: 3, label: 'Fold the side corners to the bottom', duration: 1.0, pose: { s: 1.6, ty: 0.8 } }, (s) => {
    s.fold([0, 0], [-0.5, -0.5], { side: [-0.9, -0.05], toward: 1, at: [0, 0.7] });
    s.fold([0, 0], [0.5, -0.5], { side: [0.9, -0.05], toward: 1, at: [0.3, 1] });
  });

  // Step 4: the bottom corner of each of those flaps up to the top corner, on y = -0.5. Top flaps only.
  F.step({ diagram: 4, label: 'Fold the flap corners up', duration: 1.0, pose: { s: 1.9, ty: 0.95 } }, (s) => {
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => isFlap(-1)(f.sheet), side: [-0.05, -0.9], toward: 1, at: [0, 0.7] });
    s.fold([-1, -0.5], [1, -0.5], { where: (f) => isFlap(1)(f.sheet), side: [0.05, -0.9], toward: 1, at: [0.3, 1] });
  });

  // Steps 5 and 6: the top corner of each corner flap out sideways, so that the part of its outer
  // (diagonal) edge beyond the crease lands horizontal. The crease runs from the centre C up and out;
  // for the edge to land level it must leave C at 22.5° from the vertical (then the corner lands at 45°).
  // It meets the outer edge 0.29 of the way down from the top, as measured off diagram 5 (0.31).
  // Only the corner flap (both its layers) moves: the flap below it is joined to the body along that
  // outer edge, so it could not.
  const fin = (σ: number): [P2, P2] => [C, [C[0] + σ * Math.sin(FIN), C[1] + Math.cos(FIN)]];
  F.step({ diagram: 5, label: 'Fold the left corner out', duration: 0.9 }, (s) => {
    s.fold(...fin(-1), { where: (f) => part(f.sheet) === 'cornerL', side: [-0.03, -0.05], toward: 1 });
  });
  F.step({ diagram: 6, label: 'Fold the right corner out', duration: 0.9 }, (s) => {
    s.fold(...fin(1), { where: (f) => part(f.sheet) === 'cornerR', side: [0.03, -0.05], toward: 1 });
  });

  // Step 7: the bottom corner of the front layer (the front of the body) up on y = LIP. It shows white.
  const isFront = (f: { sheet: P2 }) => part(f.sheet) === 'front';
  F.step({ diagram: 7, label: 'Fold the front corner up', duration: 0.9 }, (s) => {
    s.fold([-1, LIP], [1, LIP], { where: isFront, side: [0, -0.95], toward: 1 });
  });

  // Step 8: the front layer and the white triangle on it, up on the centre line y = -0.5. The line runs
  // through the white triangle too: its tip above the line stays, its base goes up under the front layer.
  // The front layer shows its white back as a band; the triangle's tip still shows above the band.
  F.step({ diagram: 8, label: 'Fold the two front layers up', duration: 0.9 }, (s) => {
    s.fold([-1, C[1]], [1, C[1]], { where: isFront, side: [0, -0.55], toward: 1 });
  });

  // Step 9: turn over. Seen from -z now: a valley fold is toward: -1, and model +x is on screen left.
  F.step({ diagram: 9, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });

  // Step 10: the bottom corner (only the back layer is left below the centre line) up to the top
  // corner. Then turn back: seen from +z again, a valley fold is toward: 1.
  F.step({ diagram: 10, label: 'Fold the bottom corner up', duration: 0.8 }, (s) => {
    s.fold([-1, C[1]], [1, C[1]], { side: [0, -0.9], toward: -1 });
  });
  F.step({ diagram: 10, label: 'Turn over again', duration: 0.8, ease: 'inOut', pose: { ry: 360, s: 2.0, ty: 0.5 }, arc: { tz: 0.3 } });

  // Step 11: open the pocket at the bottom and fold the model in half, so the two bottom corners meet.
  // The model is now the triangle T (0, 0), L (-0.5, -0.5), R (0.5, -0.5), with M (0, -0.5) the middle
  // of its base. It is a tube: the front (everything but the back of the body) and the back (the back
  // of the body and the corner folded up behind it at step 10) are joined only along TL and TR, where
  // the step-3 flaps wrap round from the back to the front. The pocket between them is open along LR.
  // Four panels turn about four creases that all meet at T, each panel a 45° wedge:
  //   FL, FR: the front, left and right of TM.   BL, BR: the back, left and right of TM.
  // The front folds in half on TM as a mountain (the diagram's dash-dot line): FL goes behind FR.
  // FR stays where it is. BR swings round TR from behind FR to lie beside it, and BL rides on BR,
  // turning about TM. One angle drives it: FL turns α about TM. BR's angle β keeps the back's middle
  // edge 45° from FL's outer edge TL, which in closed form is tan(β/2) = √2 · tan(α/2). BL's angle is
  // whatever brings its outer edge onto FL's (angleAbout). No crease opens at any moment.
  // It ends as a square, T to R its diagonal: FR and BR in front, FL and BL behind them.
  const T: P2 = [0, 0], M: P2 = C, L: P2 = [-0.5, -0.5], R: P2 = [0.5, -0.5];
  const α = (d: number) => 180 * eases.inOut(d);
  const β = (a: number) => (a >= 180 - 1e-9 ? 180 : (2 * Math.atan(Math.SQRT2 * Math.tan((a * Math.PI) / 360)) * 180) / Math.PI);
  const γ = (d: number) => {
    const a = α(d);
    if (a < 1e-9) return 0;
    const flOuter = turn(T, M, a, v3(L));               // where FL has taken L
    const inBR = turn(T, R, -β(a), flOuter);            // the same point, in BR's own frame
    return angleAbout(T, M, v3(L), inBR);
  };
  F.step({ diagram: 11, label: 'Open the pocket and fold in half', duration: 1.4, pose: { rz: -45, s: 2.8, ty: 1.0 } }, (s) => {
    s.split(s.select(), [0, 1], [0, -1]);
    const isBack = (f: { sheet: P2 }) => part(f.sheet) === 'back';
    const fl = s.select((f) => !isBack(f) && f.model[0] < 0);
    const bl = s.select((f) => isBack(f) && f.model[0] < 0);
    const br = s.select((f) => isBack(f) && f.model[0] > 0);
    s.attach(fl, s.rot(T, M, α));
    const jBR = s.rot(T, R, (d) => β(α(d)));
    s.attach(br, jBR);
    s.attach(bl, s.rot(T, M, γ), jBR);
  });

  // The show: no part of the square stands free to move on its own crease (every edge is a fold with
  // layers on both sides), so the whole model sways once, like a fish turning in the water.
  F.step({ diagram: 11, label: 'Sway', duration: 1.6, ease: 'linear', path: (u) => ({ rz: 7 * Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI), tx: 0.06 * Math.sin(u * Math.PI * 2) }) });
  F.step({ diagram: 11, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 1.6, o: 0 } });
  return F.compile({ colourDown: true });
}
