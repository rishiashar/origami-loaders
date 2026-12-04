import { Folder, type Face, type Filter } from 'origami-loaders';
import { eases, side, track, turn, v3, type P2 } from 'origami-loaders';

/**
 * The fish base, and the rabbit ear inside it. From whale.ts.
 * The square as a diamond, corners (0, ±1) and (±1, 0), seen from -z (ry 180): the white back
 * faces you, and a fold toward you is toward: -1.
 *
 * Real paper: crease a kite from the bottom corner and one from the top corner (fold, unfold).
 * Then fold all four edges in on those creases at once. At each side corner the paper between two
 * kite creases has nowhere to go: it pinches up into a standing point, a rabbit ear. Last, the
 * ears lie down, pointing at the bottom corner.
 *
 * A rabbit ear is four parts on each side, about four creases:
 * - Each kite flap (upMain, lowMain) turns in about its kite crease V→top or V→bottom by θ.
 * - Each half of the ear (upEar, lowEar) rides on its kite flap and turns about the ear's base
 *   crease V→QU or V→QL by φ. φ is not in closed form: track() follows the root that keeps the
 *   ear's spine (the horizontal diagonal, from V out to the side corner) at y = 0, in the plane
 *   between the two halves, with z on the viewer's side. So the two halves meet back to back.
 * The faces must exist first: rot() does not cut, so the collapse splits along the base creases.
 */
const t = Math.SQRT2 - 1;                    // tan 22.5°: where the kite creases cross the horizontal diagonal
const T: P2 = [0, 1], Bt: P2 = [0, -1], O: P2 = [0, 0];
/** The ear's centre on side σ: both kite creases on that side cross the diagonal here. */
const V = (σ: number): P2 => [σ * t, 0];
const corner = (σ: number): P2 => [σ, 0];
/** Where each ear's base crease meets the edge, above and below the diagonal. */
const QU = (σ: number): P2 => [σ * Math.SQRT1_2, 1 - Math.SQRT1_2];
const QL = (σ: number): P2 => [σ * Math.SQRT1_2, Math.SQRT1_2 - 1];

type Region = 'centre' | 'upMain' | 'upEar' | 'lowEar' | 'lowMain';
/** Which part of the fish base a sheet point belongs to. */
function region([x, y]: P2): Region {
  if (Math.abs(x) / t + Math.abs(y) < 1) return 'centre';
  const σ = x < 0 ? -1 : 1;
  const up = y > 0;
  const v = V(σ), q = up ? QU(σ) : QL(σ);
  const ear = Math.sign(side(v, q, [x, y])) === Math.sign(side(v, q, corner(σ)));
  return ear ? (up ? 'upEar' : 'lowEar') : (up ? 'upMain' : 'lowMain');
}
const inRegion = (...names: Region[]): Filter => (f) => names.includes(region(f.sheet));
const isEar = inRegion('upEar', 'lowEar');

/** The sign that turns `p` toward you (-z) about the crease a → b. */
const towardYou = (a: P2, b: P2, p: P2) => (turn(a, b, 10, v3(p))[2] < 0 ? 1 : -1);

const θ = (d: number) => 180 * eases.inOut(d);
function earAngle(σ: number, up: boolean) {
  const kite = up ? T : Bt, q = up ? QU(σ) : QL(σ);
  const sign = towardYou(V(σ), kite, corner(σ));
  // Where the side corner goes when the ear turns φ and its kite flap turns u·180°.
  const spine = (u: number, φ: number) => turn(V(σ), kite, sign * 180 * u, turn(V(σ), q, φ, v3(corner(σ))));
  const φ = track((u, x) => spine(u, x)[1], 0, { ok: (u, x) => spine(u, x)[2] <= 1e-9 });
  return { kite: (d: number) => sign * θ(d), ear: (d: number) => φ(θ(d) / 180) };
}

export function buildFishBase() {
  const F = new Folder({ rx: -20, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  /** Crease a kite: fold both edges to the centre line, then unfold. */
  const kites = (diagram: number, label: string, tip: P2) => {
    let moved: Face[][] = [];
    F.step({ diagram, label, duration: 0.8 }, (s) => {
      moved = [-1, 1].map((σ) => s.fold(tip, V(σ), { side: corner(σ), toward: -1, at: σ < 0 ? [0, 0.7] : [0.3, 1] }));
    });
    F.step({ diagram, label: 'Unfold', duration: 0.45, ease: 'inOut' }, (s) => {
      [-1, 1].forEach((σ, i) => s.attach(moved[i], s.hinge(tip, V(σ), corner(σ), 1, 180, { ease: 'inOut' })));
    });
  };
  kites(2, 'Fold the bottom edges to the centre', Bt);
  kites(3, 'Fold the top edges to the centre', T);

  F.step({ diagram: 4, label: 'Collapse into a fish base', duration: 1.4, ease: 'inOut', pose: { s: 1.1 } }, (s) => {
    for (const σ of [-1, 1]) {
      const outside = (f: Face) => region(s.info(f).sheet) !== 'centre' && σ * s.info(f).sheet[0] > 0;
      s.split(s.select().filter(outside), [-1, 0], [1, 0]);
      s.split(s.select(inRegion('upMain', 'upEar')).filter(outside), V(σ), QU(σ));
      s.split(s.select(inRegion('lowMain', 'lowEar')).filter(outside), V(σ), QL(σ));
      for (const up of [true, false]) {
        const kite = up ? T : Bt, q = up ? QU(σ) : QL(σ);
        const a = earAngle(σ, up);
        const main = s.rot(V(σ), kite, a.kite);
        const ear = s.rot(V(σ), q, a.ear);
        const mine = (n: Region) => s.select(inRegion(n)).filter((f) => σ * s.info(f).sheet[0] > 0);
        s.attach(mine(up ? 'upMain' : 'lowMain'), main);
        s.attach(mine(up ? 'upEar' : 'lowEar'), ear, main);
      }
    }
  });

  // The ears stand straight up out of the paper. Each lies down about the line from V to the
  // centre, a quarter turn, toward the bottom corner.
  F.step({ diagram: 4, label: 'Flatten the ears down', duration: 0.8, ease: 'inOut' }, (s) => {
    for (const σ of [-1, 1]) {
      const tip = turn(V(σ), O, 90, [0, 0, -t]);
      const deg = tip[1] < 0 ? 90 : -90;
      s.attach(s.select(isEar).filter((f) => σ * s.info(f).sheet[0] > 0), s.rot(v3(V(σ)), v3(O), deg, { ease: 'inOut' }));
    }
    // Standing, the ear's halves are back to back in one plane. Lying down, the upper half ends on
    // top (nearer you, -z) and the lower half under it: the engine cannot tell that from the motion.
    s.layer(s.select(inRegion('lowEar')), s.select(inRegion('upEar')));
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
