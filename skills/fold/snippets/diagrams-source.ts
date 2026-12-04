import { Folder, type Face, type Filter, type P2 } from 'origami-loaders';

/**
 * The first part of the traditional swan: a kite, turned over and narrowed into a second kite,
 * the narrow point folded up to the top, and its tip folded back for the head.
 *
 * Source: origami.me, "How to Fold an Easy Origami Swan", https://origami.me/swan/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 * Followed: steps 2 to 7. Left out: step 1 (a crease the later folds do not need) and step 6
 * (a rotation of the paper, done here with the view instead).
 * Measured: HEAD, off the step 7 diagram (see below). Everything else is exact: each fold has a
 * named reference ("to the center crease", "to the top corner").
 *
 * Sheet coordinates: the diamond with corners (0, ±1) and (±1, 0), seen from behind at the start
 * (ry: 180), as the swan in examples/swan.ts is. The bottom point becomes the neck.
 */

const B: P2 = [0, -1];
/** A point `r` from the bottom point, `deg` off the centre line, on side σ. */
const along = (deg: number, σ: number, r = 3): P2 => {
  const a = (deg * Math.PI) / 180;
  return [σ * r * Math.sin(a), -1 + r * Math.cos(a)];
};

/**
 * How much of the neck folds back for the head, as a fraction of the neck from its tip.
 * Measured on origami.me's step 7 diagram (500 px wide): the tip is at x = 26, the neck's base at
 * x = 469, the fold mark at x = 156. (156 − 26) / (469 − 26) = 0.29. The step text says there is
 * no exact reference point, so this is the diagram's choice, not a rule.
 */
const HEAD = 0.29;

function inside(poly: readonly P2[], p: P2): boolean {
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
/** Everything a fold moved, wherever later folds cut it. */
const within = (faces: readonly Face[]): Filter => {
  const polys = faces.map((f) => f.poly);
  return (f) => polys.some((poly) => inside(poly, f.sheet));
};

export function buildSwanStart() {
  const F = new Folder({ rx: -20, ry: 180, ty: 0.6, tz: 0.4, o: 0 }, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
  let inNeck: Filter = () => false;

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // Step 2: "Fold the bottom edges to meet the vertical center crease." Exact: each fold line
  // halves the 45° angle between an edge and the centre line.
  F.step({ diagram: 2, label: 'Fold the edges to the centre', duration: 0.9 }, (s) => {
    s.fold(B, along(22.5, -1), { side: [-1, 0], toward: -1, at: [0, 0.7] });
    s.fold(B, along(22.5, 1), { side: [1, 0], toward: -1, at: [0.3, 1] });
  });

  F.step({ diagram: 3, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });

  F.step({ diagram: 4, label: 'Fold the edges to the centre again', duration: 0.9, pose: { s: 1.1 } }, (s) => {
    s.fold(B, along(11.25, -1), { side: along(17, -1, 0.75), toward: 1, at: [0, 0.7] });
    s.fold(B, along(11.25, 1), { side: along(17, 1, 0.75), toward: 1, at: [0.3, 1] });
  });

  // Step 5: "Fold the bottom corner up to meet the top corner." Exact: the line y = 0.
  F.step({ diagram: 5, label: 'Fold the point up to the top', duration: 0.8, pose: { s: 1.25, ty: -0.3 } }, (s) => {
    inNeck = within(s.fold([-1, 0], [1, 0], { side: B, toward: 1 }));
  });

  // Step 7: the neck now runs from y = 0 to its tip at y = 1, so HEAD of it is the line y = 1 − HEAD.
  F.step({ diagram: 7, label: 'Fold the tip back for the head', duration: 0.7, pose: { s: 2.0, ty: -0.75 } }, (s) => {
    s.fold([-1, 1 - HEAD], [1, 1 - HEAD], { where: inNeck, side: [0, 1], toward: 1 });
  });

  F.step({ diagram: 7, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
