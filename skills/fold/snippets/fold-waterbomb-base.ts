import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';
import { angleAbout, eases, turn, v3 } from 'origami-loaders';

/**
 * The waterbomb base. From frog.ts, where the top square of a 1 : 2 sheet collapses this way;
 * here it is a whole square, so every point is the frog's scaled by 2 and moved down by 1.
 * The square [-1, 1]², coloured side down (compile({ colourDown: true })), seen from +z (ry 0),
 * so the colour ends on the outside of the base, as on the frog.
 *
 * Real paper: crease both diagonals as valleys and the horizontal middle line as a mountain,
 * then push the sides in. The two side triangles fold in toward the bottom triangle, the top
 * triangle comes down in front of them, and the paper ends as a triangle, point at the top.
 *
 * The sheet is the four triangles of the X, and the two side ones are split by the middle line:
 * - bottom stays put.
 * - lowL and lowR (the lower halves of the side triangles) turn in by θ about the diagonals O→D, O→C.
 * - top turns down about the middle line by γ = 2·atan(tan(θ/2) / √2). That is the angle at which the
 *   top triangle's corner meets the side triangles' corner while both move: worked out once,
 *   in closed form, so no crease opens at any moment.
 * - upL and upR (the upper halves of the side triangles) ride on lowL and lowR and turn about the
 *   half middle lines O→E, O→F by whatever puts their corner where the top triangle has brought it
 *   (upper() below: undo the carrier's turn, then measure the angle with angleAbout).
 * Each part's joint is a script, s.rot(a, b, (d) => degrees), with d the step's progress, 0 to 1.
 */
const O: P2 = [0, 0];                           // the centre: the top point of the finished base
const A: P2 = [-1, 1], B: P2 = [1, 1], C: P2 = [1, -1], D: P2 = [-1, -1];
const E: P2 = [-1, 0], Fp: P2 = [1, 0];

type Sector = 'top' | 'bottom' | 'upL' | 'lowL' | 'upR' | 'lowR';
/** Which part of the square a sheet point is in. */
function sector([x, y]: P2): Sector {
  if (y > Math.abs(x)) return 'top';
  if (y < -Math.abs(x)) return 'bottom';
  if (x < 0) return y > 0 ? 'upL' : 'lowL';
  return y > 0 ? 'upR' : 'lowR';
}
const inSector = (...names: Sector[]): Filter => (f) => names.includes(sector(f.sheet));

const θ = (d: number) => 180 * eases.inOut(d);
const γ = (d: number) => {
  const t = θ(d);
  return t >= 180 - 1e-9 ? 180 : (2 * Math.atan(Math.tan(((t / 2) * Math.PI) / 180) / Math.SQRT2) * 180) / Math.PI;
};
/** The upper side triangle's turn about the middle line, inside its lower triangle's turn, on side σ. */
const upper = (σ: number) => (d: number) => {
  const corner = σ < 0 ? A : B, low = σ < 0 ? D : C, mid = σ < 0 ? E : Fp;
  // Where the top triangle has brought the corner, seen from the lower side triangle (undo its turn).
  const target = turn(O, [O[0] + 1, O[1]], γ(d), v3(corner));
  const local = turn(O, low, -σ * θ(d), target);
  return angleAbout(O, mid, v3(corner), local);
};

export function buildWaterbombBase() {
  const F = new Folder({ rx: -28, ty: 0.6, tz: 0.4, o: 0 });

  const precrease = (diagram: number, label: string, p: P2, q: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.6 }, (s) => { moved = s.fold(p, q, { side, toward }); });
    F.step({ diagram, label: 'Unfold', duration: 0.38, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(p, q, side, -toward, 180, { ease: 'inOut' })); });
  };

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });
  precrease(2, 'Valley fold a diagonal', B, D, A, 1);
  precrease(2, 'Valley fold the other diagonal', A, C, B, 1);
  precrease(3, 'Mountain fold in half', E, Fp, [0, 0.9], -1);

  F.step({ diagram: 4, label: 'Collapse into a waterbomb base', duration: 1.3, ease: 'inOut', pose: { s: 1.0, ty: 0.3 } }, (s) => {
    const lowL = s.rot(O, D, (d) => -θ(d));
    const lowR = s.rot(O, C, (d) => θ(d));
    const top = s.rot(O, [O[0] + 1, O[1]], γ);
    const upL = s.rot(O, E, upper(-1));
    const upR = s.rot(O, Fp, upper(1));
    const q = (n: Sector) => s.select(inSector(n));
    s.attach(q('lowL'), lowL);
    s.attach(q('upL'), upL, lowL);
    s.attach(q('lowR'), lowR);
    s.attach(q('upR'), upR, lowR);
    s.attach(q('top'), top);
    // Four layers land in one plane at once: say which is on top.
    s.layer(q('top'), [...q('upL'), ...q('upR')]);
    s.layer([...q('upL'), ...q('upR')], [...q('lowL'), ...q('lowR')]);
    s.layer([...q('lowL'), ...q('lowR')], q('bottom'));
  });

  F.step({ diagram: 4, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile({ colourDown: true });
}
