/** 2D polygon helpers. Every face is a convex polygon. */
export type P2 = [number, number];

/** Twice the signed area of triangle o-a-b; > 0 when b is left of o→a. */
export const side = (o: P2, a: P2, p: P2) => (a[0] - o[0]) * (p[1] - o[1]) - (a[1] - o[1]) * (p[0] - o[0]);

/** Where the line a→b meets the line c→d, or undefined if they are parallel. */
export function intersect(a: P2, b: P2, c: P2, d: P2): P2 | undefined {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return undefined;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  return [a[0] + r[0] * t, a[1] + r[1] * t];
}

export function signedArea(poly: P2[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function centroid(poly: P2[]): P2 {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const c = p[0] * q[1] - q[0] * p[1];
    a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-14) {
    for (const p of poly) { x += p[0]; y += p[1]; }
    return [x / poly.length, y / poly.length];
  }
  return [x / (3 * a), y / (3 * a)];
}

/** Is `p` inside the convex polygon, or on its edge? The polygon may wind either way. */
export function inside(poly: readonly P2[], p: P2): boolean {
  let sgn = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(c) < 1e-9) continue;
    if (sgn && Math.sign(c) !== sgn) return false;
    sgn = Math.sign(c);
  }
  return true;
}

export const ccw = (poly: P2[]) => (signedArea(poly) < 0 ? poly.slice().reverse() : poly);

/**
 * Cut a convex polygon with the line a→b. Returns the pieces left and right of
 * the line (null when a side is empty) and the chord where the line crosses it.
 */
export function splitConvex(poly: P2[], a: P2, b: P2, eps = 1e-9) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const s = poly.map((p) => side(a, b, p) / len);
  if (!s.some((v) => v < -eps)) return { left: poly, right: null, chord: null };
  if (!s.some((v) => v > eps)) return { left: null, right: poly, chord: null };
  const left: P2[] = [], right: P2[] = [], chord: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const p = poly[i], q = poly[j], sp = s[i], sq = s[j];
    if (sp >= -eps) left.push(p);
    if (sp <= eps) right.push(p);
    if (Math.abs(sp) <= eps) chord.push(p);
    if ((sp > eps && sq < -eps) || (sp < -eps && sq > eps)) {
      const t = sp / (sp - sq);
      const x: P2 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      left.push(x); right.push(x); chord.push(x);
    }
  }
  return { left, right, chord: chord.length >= 2 ? ([chord[0], chord[1]] as [P2, P2]) : null };
}

/** Intersection of two counter-clockwise convex polygons. */
export function clipConvex(subject: P2[], clipper: P2[]): P2[] {
  let out = subject;
  for (let i = 0; i < clipper.length && out.length; i++) {
    const a = clipper[i], b = clipper[(i + 1) % clipper.length];
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const sp = side(a, b, p), sq = side(a, b, q);
      if (sp >= 0) out.push(p);
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return out;
}

/**
 * The part of a convex polygon outside another one, as convex pieces that do not overlap. The subject is cut
 * along each side of the clipper in turn: what lies outside that side is a piece, and the rest goes on to the
 * next side. What is left after the last side is inside the clipper. Both counter-clockwise.
 */
export function minusConvex(subject: P2[], clipper: P2[]): P2[][] {
  const out: P2[][] = [];
  let rest: P2[] | null = subject;
  for (let i = 0; i < clipper.length && rest; i++) {
    const a = clipper[i], b = clipper[(i + 1) % clipper.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-12) continue;
    const { left, right } = splitConvex(rest, a, b);
    if (right && right.length >= 3) out.push(right);
    rest = left && left.length >= 3 ? left : null;
  }
  return out;
}

/**
 * A convex polygon grown by r: each side moved straight out by r, and the ends of each two neighbouring sides joined
 * straight across the corner, through one more point r out from the corner, halfway round, where it turns more than
 * a right angle. It holds every point within 0.7 r of the polygon, and no point further than r from it. Extending
 * the moved sides to meet instead would reach r / sin(a / 2) past a corner of angle a: 29 r past a corner of 4°. A
 * polygon with no area, such as a face seen edge on, grows into a band 2r wide. Counter-clockwise in and out.
 */
export function grow(poly: P2[], r: number): P2[] {
  // Each side that has a length: its ends, and the unit normal out of it, which is to its right.
  const sides: { a: P2; b: P2; nx: number; ny: number }[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len >= 1e-12) sides.push({ a, b, nx: dy / len, ny: -dx / len });
  }
  const out: P2[] = [];
  sides.forEach((s, i) => {
    const t = sides[(i + 1) % sides.length];
    out.push([s.a[0] + r * s.nx, s.a[1] + r * s.ny], [s.b[0] + r * s.nx, s.b[1] + r * s.ny]);
    if (s.nx * t.nx + s.ny * t.ny >= 0) return;
    // The corner turns more than a right angle. Halfway round from one normal to the next; for a corner that turns
    // right round, as at the end of a polygon with no area, that is straight on along the side.
    let mx = s.nx + t.nx, my = s.ny + t.ny, l = Math.hypot(mx, my);
    if (l < 1e-9) { mx = -s.ny; my = s.nx; l = 1; }
    out.push([s.b[0] + (r * mx) / l, s.b[1] + (r * my) / l]);
  });
  // The hull drops the points that coincide where two sides run on in one line, and puts the sides of a polygon
  // with no area, whose way round is only rounding, in order.
  return hull(out);
}

/**
 * A convex polygon shrunk by r: each side moved straight in by r. That is exactly the points r or more inside it.
 * Empty when it is nowhere more than 2r wide. Counter-clockwise in and out.
 */
export function shrink(poly: P2[], r: number): P2[] {
  let out = poly;
  for (let i = 0; i < poly.length && out.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1e-12) continue;
    // In from a counter-clockwise side is to its left. Keep what lies r or more that way.
    const nx = -dy / len, ny = dx / len, c = nx * a[0] + ny * a[1] + r;
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      const sp = nx * p[0] + ny * p[1] - c, sq = nx * q[0] + ny * q[1] - c;
      if (sp >= 0) out.push(p);
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return out.length >= 3 ? out : [];
}

/** Convex hull (monotone chain), counter-clockwise. */
export function hull(points: P2[]): P2[] {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const lower: P2[] = [], upper: P2[] = [];
  for (const q of p) {
    while (lower.length >= 2 && side(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && side(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
