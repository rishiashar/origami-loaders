import { Folder, eases, side, vertex, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The fish base made by a folding sequence, not by a collapse from four precreased kites.
 * The diamond with corners (0, ±1) and (±1, 0), white side up (colourDown), seen from +z at the start.
 *
 * Real paper: crease both diagonals. Fold the bottom edges to the centre line (a kite). Turn over. Fold
 * the bottom corner up to the top on the horizontal diagonal. Turn over. Fold one top edge in to the
 * centre line: the flap folded in under it cannot stay, so it swings down and out, an ear pointing at
 * the bottom. Then the other side. Last, the bottom half, folded up behind, comes back down.
 *
 * Each "edge in" step is one vertex: four creases meet at V, the point where the kite creases cross
 * the horizontal diagonal. In the order the paper joins the panels round V:
 * - 'body' stays. Across the crease V → T it is joined to
 * - 'kite', the top edge's flap, which turns in toward you: the one turn the step drives. Across V → P
 *   (the kite crease from the bottom corner, running on above the diagonal) it carries
 * - 'earUp', the half of the ear above the diagonal on the sheet. Across the horizontal diagonal it meets
 * - 'earLow', the half below it, which lies at V → O after the kite fold and hangs on the paper behind
 *   across V → O.
 * vertex() gives every other turn from the kite flap's. No angle is tracked or solved.
 */
const t = Math.SQRT2 - 1;                       // tan 22.5°: where the kite creases cross the horizontal diagonal
const T: P2 = [0, 1], B: P2 = [0, -1], O: P2 = [0, 0];
const corner = (σ: number): P2 => [σ, 0];
/** The vertex on side σ. */
const V = (σ: number): P2 => [σ * t, 0];
/** The kite crease from B runs through V on to the upper edge here. */
const P = (σ: number): P2 => [σ * (2 - Math.SQRT2), t];
/** The crease from T through V runs on to the lower edge here. */
const Q = (σ: number): P2 => [σ * (2 - Math.SQRT2), -t];
/** On the sheet, the line the horizontal fold makes across the folded-in kite flap runs from V to here. */
const M = (σ: number): P2 => [σ * Math.SQRT1_2, Math.SQRT1_2 - 1];
/** In the model, after the kite fold, the horizontal diagonal across that flap runs from V to here. */
const L: P2 = [0, t];

/** Is p on the same side of a → b as the side corner σ? */
const outer = (a: P2, b: P2, p: P2, σ: number) => Math.sign(side(a, b, p)) === Math.sign(side(a, b, corner(σ)));
type Part = 'kite' | 'earUp' | 'earLow' | 'other';
function part(p: P2): Part {
  const σ = p[0] < 0 ? -1 : 1;
  const inKiteFlap = outer(B, P(σ), p, σ);       // folded in by the kite fold
  const beyond = outer(T, Q(σ), p, σ);           // past the line T → V → Q
  if (inKiteFlap && beyond) {
    if (p[1] > 0) return 'earUp';
    return outer(V(σ), M(σ), p, σ) ? 'earLow' : 'other';
  }
  if (!inKiteFlap && beyond && p[1] > 0) return 'kite';
  return 'other';
}
const on = (σ: number, name: Part): Filter => (f) => σ * f.sheet[0] > 0 && part(f.sheet) === name;

export function buildFishBaseFolded() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Both diagonals are creased: the horizontal one is the line between the ear's two halves.
  let moved: Face[] = [];
  F.step({ diagram: 1, label: 'Fold in half sideways', duration: 0.6 }, (s) => { moved = s.fold(T, B, { side: corner(-1), toward: 1 }); });
  F.step({ diagram: 1, label: 'Unfold', duration: 0.4, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(T, B, corner(-1), -1, 180, { ease: 'inOut' })); });
  F.step({ diagram: 1, label: 'Fold in half upward', duration: 0.6 }, (s) => { moved = s.fold(corner(-1), corner(1), { side: B, toward: 1 }); });
  F.step({ diagram: 1, label: 'Unfold again', duration: 0.4, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(corner(-1), corner(1), B, -1, 180, { ease: 'inOut' })); });

  F.step({ diagram: 2, label: 'Fold the bottom edges to the centre', duration: 0.9 }, (s) => {
    for (const σ of [-1, 1]) s.fold(B, P(σ), { side: corner(σ), toward: 1, at: σ < 0 ? [0, 0.7] : [0.3, 1] });
  });
  F.step({ diagram: 3, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });
  // Seen from -z: toward you is -1.
  F.step({ diagram: 4, label: 'Fold the bottom corner up', duration: 0.8, pose: { s: 1.5, ty: -0.6 } }, (s) => {
    s.fold(corner(-1), corner(1), { side: B, toward: -1 });
  });
  F.step({ diagram: 5, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });

  // Seen from +z again. The kite flap is to the left of V → T on the left side, so a positive turn about
  // V → T brings it toward you; on the right side it is to the right, so the turn is negative: -σ·180.
  // No two of the four creases lie on one line, so the vertex folds two real ways. Left out, the third
  // argument is 'ahead': V → P and V → O turn further than V → T. With 'behind' the check says THROUGH at
  // 2% of the step: the ear's lower half turns past flat about its crease from V.
  const edgeIn = (diagram: number, σ: number, label: string) =>
    F.step({ diagram, label, duration: 1.2 }, (s) => {
      s.split(s.select((f) => f.flat && f.sheet[1] > 0 && σ * f.sheet[0] > 0 && part(f.sheet) !== 'earUp'), T, V(σ));   // rot does not cut
      const turns = vertex(V(σ), [T, P(σ), L, O]).drive(0, (d) => -σ * 180 * eases.inOut(d));
      const kite = s.rot(V(σ), T, turns[0]);
      s.attach(s.select(on(σ, 'kite')), kite);
      s.attach(s.select(on(σ, 'earUp')), s.rot(V(σ), P(σ), turns[1]), kite);   // rides on the kite flap
      s.attach(s.select(on(σ, 'earLow')), s.rot(O, V(σ), turns[3]));           // hangs on what stays: the crease walked backwards
    });
  edgeIn(6, -1, 'Fold the left edge in, the flap swings down');
  edgeIn(7, 1, 'Fold the right edge in, the flap swings down');

  // The bottom half comes back down behind. The ears' lower halves stay on the front.
  F.step({ diagram: 8, label: 'Bring the back corner down', duration: 1.0, pose: { s: 1.2, ty: 0 } }, (s) => {
    s.fold(corner(-1), corner(1), { where: (f) => f.sheet[1] < 0 && part(f.sheet) !== 'earLow', side: [0, 0.5], toward: -1 });
  });

  F.step({ diagram: 8, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
