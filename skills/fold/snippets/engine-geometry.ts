import { Folder, eases, intersect, side, track, turn, unit, v3, type Filter, type P2 } from 'origami-loaders';

/**
 * The geometry helpers, at work on one rabbit ear (the right half of whale.ts's fish base).
 * The diamond with corners (0, ±1) and (±1, 0), coloured side toward you (+z).
 * The right corner rises as an ear while the two edges beside it swing in to the
 * centre line, then the ear lies down toward the bottom.
 */
const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const T: P2 = [0, 1], B: P2 = [0, -1], O: P2 = [0, 0], CORNER: P2 = [1, 0];

// intersect: where the top kite crease (it halves the angle at T between the centre line
// and the edge) meets the horizontal diagonal. It is tan 22.5° ≈ 0.414.
const bis = unit([0 + Math.SQRT1_2, -1 - Math.SQRT1_2, 0]);
const V = intersect(T, [T[0] + bis[0], T[1] + bis[1]], [-1, 0], [1, 0])!;
/** Where the ear's two base creases meet the edges. */
const QU: P2 = [Math.SQRT1_2, 1 - Math.SQRT1_2];
const QL: P2 = [Math.SQRT1_2, Math.SQRT1_2 - 1];

// side: which part of the paper a sheet point is in, from which side of a crease it lies.
type Part = 'rest' | 'upMain' | 'upEar' | 'lowEar' | 'lowMain';
function part(p: P2): Part {
  if (p[0] < 0 || (p[1] > 0 ? side(T, V, p) : side(V, B, p)) < 0) return 'rest';
  const up = p[1] > 0, q = up ? QU : QL;
  const ear = Math.sign(side(V, q, p)) === Math.sign(side(V, q, CORNER));
  return ear ? (up ? 'upEar' : 'lowEar') : (up ? 'upMain' : 'lowMain');
}
const inPart = (n: Part): Filter => (f) => part(f.sheet) === n;

// turn: the sign that carries a point toward you (+z) about the crease a → b.
const towardYou = (a: P2, b: P2, p: P2) => (turn(a, b, 10, v3(p))[2] > 0 ? 1 : -1);

// track: the edge turns in by θ; the ear's half turns by φ, found at every moment so that
// the corner stays on the plane y = 0 between the two halves (the ear's spine stays shut).
function ear(kite: P2, q: P2) {
  const s = towardYou(V, kite, CORNER);
  const corner = (u: number, φ: number) => turn(V, kite, s * 180 * u, turn(V, q, φ, v3(CORNER)));
  const φ = track((u, x) => corner(u, x)[1], 0, { ok: (u, x) => corner(u, x)[2] >= -1e-9 });
  return { main: (d: number) => s * 180 * eases.inOut(d), ear: (d: number) => φ(eases.inOut(d)) };
}

export function buildGeometryDemo() {
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  F.step({ diagram: 2, label: 'Rabbit ear the right corner', duration: 1.4, pose: { s: 1.2 } }, (s) => {
    // A split cuts along the whole line. Cut each crease only where the paper has it:
    // the diagonal first, soft (it leaves no mark), then each half on its own.
    s.split(s.select(), [-1, 0], [1, 0], true);
    s.split(s.select((f) => f.sheet[1] > 0), T, V);
    s.split(s.select((f) => f.sheet[1] < 0), V, B);
    s.split(s.select((f) => part(f.sheet) === 'upMain'), V, QU);
    s.split(s.select((f) => part(f.sheet) === 'lowMain'), V, QL);
    for (const up of [true, false]) {
      const kite = up ? T : B, a = ear(kite, up ? QU : QL);
      const main = s.rot(V, kite, a.main);
      s.attach(s.select(inPart(up ? 'upMain' : 'lowMain')), main);
      s.attach(s.select(inPart(up ? 'upEar' : 'lowEar')), s.rot(V, up ? QU : QL, a.ear), main);
    }
  });

  F.step({ diagram: 3, label: 'Lay the ear down', duration: 0.8, ease: 'inOut' }, (s) => {
    // Standing, the ear points to +z. A quarter turn about V → O lays it toward -y.
    const tip = turn(V, O, 90, [V[0], 0, 0.3]);
    const deg = tip[1] < 0 ? 90 : -90;
    s.attach(s.select((f) => inPart('upEar')(f) || inPart('lowEar')(f)), s.rot(v3(V), v3(O), deg, { ease: 'inOut' }));
    s.layer(s.select(inPart('upEar')), s.select(inPart('lowEar')));
  });

  F.step({ diagram: 3, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
