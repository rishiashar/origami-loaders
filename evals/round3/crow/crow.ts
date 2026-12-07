import { Folder, eases, side, within, type Face, type Filter, type P2, type Pose, type StepBuilder } from 'origami-loaders';

/**
 * The traditional origami crow: a bird base with one petal folded down, two feet reverse folded out
 * to the sides, the model folded in half and the head reverse folded.
 *
 * Source: origami.me, "How to Fold an Origami Crow", https://origami.me/crow/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 *
 * Sheet coordinates: the square [-1, 1]², coloured side toward +z. The view starts turned 45° (rz 45)
 * so the square shows as the diagram's diamond: sheet corner (1, 1) at the top, (-1, -1) at the bottom.
 * The bird base is folded as in crane.ts, so its quarters are named as there: TR and BL are the two
 * petals (TR, the front, folds down over the legs in step 10 and ends as the crow's breast, behind;
 * BL is the tail of paper that stands up and becomes the head), TL and BR the legs that become the
 * feet (TL the foot on the screen's left after step 11). The sheet's centre is the closed point, at
 * the crow's shoulders; corner (-1, 1) is the left foot's tip, (1, -1) the right foot's, (-1, -1) the
 * beak. From step 11 on the viewer is on the -z side (white side out; the bird base shows colour).
 *
 * Finished, the crow stands leaning a little forward, hops twice on the spot and pecks.
 *
 * Every diagram step is folded, in order. Where this departs from the diagram:
 * - Step 7: the diagram unfolds only the edges and draws the top still folded down. The top lies over
 *   the edges, so (as the hands in its video do) the top lifts, the edges open, and the top folds down
 *   again: two engine steps. In step 8 the top then opens again just ahead of the rising flap.
 * - Step 9 ("repeat behind") turns the model over and folds steps 5 to 8 there, and does not turn back:
 *   the two sides are alike, so step 10 is folded on the side that then faces the viewer.
 * - Steps 13 and 14, the feet: inside reverse folds built from rot, not s.insideReverse. The petal
 *   folded down in step 10 lies flat behind each leg, so the leg's back half cannot spread toward it,
 *   and insideReverse spreads both halves: with local: true it throws on the petal, without it the
 *   petal's centre crease tears at 5%. Here the back half stays flat on the petal while the front
 *   half opens (up to 90° halfway) and closes, as on paper with the model on the table.
 * - Step 13's tip says to fold the foot "parallel to the vertical centerline"; its pictures (12, 13
 *   and 14) draw it square to the centre line. The pictures win.
 * - Step 16's crease has "no exact reference point": it is measured off the picture (HEAD below).
 * - The view: the diamond of step 1 is the square turned 45° (rz), and from step 15 the crow is turned
 *   15° to lean as it does in the finished picture. The hop and peck are not in the diagram.
 * The engine could do every step; no step is left out.
 */

const h = Math.SQRT1_2;                 // half the diagonal of the square base
const c: P2 = [0, h];                   // closed point (the centre of the sheet)
const B0: P2 = [0, -h];                 // open point (the four corners)
const VR: P2 = [h, 0];
const VL: P2 = [-h, 0];
const yw = 1 - h;                       // the waist, where the top triangle folds down
const XR: P2 = [Math.SQRT2 - 1, yw];
const XL: P2 = [1 - Math.SQRT2, yw];
const DEG = Math.PI / 180;
/** In the petal fold, the top folded down is fully open by this much of the step's eased progress. */
const TOP_LEADS = 0.55;

// Regions of the sheet, by face centre.
const TR = ([u, v]: P2) => u > 0 && v > 0;
const TL = ([u, v]: P2) => u < 0 && v > 0;
const BR = ([u, v]: P2) => u > 0 && v < 0;
const BL = ([u, v]: P2) => u < 0 && v < 0;
const topQ = ([u, v]: P2) => v > Math.abs(u);
const rightQ = ([u, v]: P2) => u > Math.abs(v);
const bottomQ = ([u, v]: P2) => v < -Math.abs(u);
const leftQ = ([u, v]: P2) => u < -Math.abs(v);

/** The two flaps facing the viewer: σ = +1 is the +z side, -1 the -z side (as crane.ts). */
const flapR = (σ: number) => (σ > 0 ? topQ : leftQ);
const flapL = (σ: number) => (σ > 0 ? rightQ : bottomQ);
const outer = (σ: number) => (σ > 0 ? TR : BL);
const innerR = (σ: number) => (σ > 0 ? (p: P2) => topQ(p) && p[0] < 0 : (p: P2) => leftQ(p) && p[1] > 0);
const innerL = (σ: number) => (σ > 0 ? (p: P2) => rightQ(p) && p[1] < 0 : (p: P2) => bottomQ(p) && p[0] > 0);
/** Sheet point that lands on the right / left corner of the square base, per side. */
const cornerR = (σ: number): P2 => (σ > 0 ? [0, 1] : [-1, 0]);
const cornerL = (σ: number): P2 => (σ > 0 ? [1, 0] : [0, -1]);

/**
 * The feet. Each leg runs from the waist (y = yw) down to its tip at B0, 1.0 long. Measured on the
 * diagram's step 12 (2) and step 14 (500 px wide): the crease meets the centre line 141 px above the
 * tip of 381 px of leg (12 (2)), 139 of 379 (14): 0.37 of the leg. The landing lines of 12 (2) and the
 * finished foot of 14 lie square to the centre line, so the crease is 45° off it (12 (2) draws 42°, but
 * that picture is narrowed: its kite edges lean 17.6° where the paper's lean 22.5°).
 */
const FOOT_AT = 0.37;
const FOOT_LEAN = 45;
/** The foot crease on side σ (+1: model +x, the leg TL; -1: model -x, the leg BR), from the centre line. */
const footCrease = (σ: number): [P2, P2] => {
  const V: P2 = [0, B0[1] + FOOT_AT];
  const a = (FOOT_LEAN * Math.PI) / 180;
  return [V, [σ * Math.sin(a), V[1] - Math.cos(a)]];
};
const LEG_TIP = (σ: number): P2 => [σ * 0.03, B0[1] + 0.06];

/**
 * The head. The petal left standing runs from the waist up to its tip at yw + 1, 1.0 long. Measured
 * on the diagram's step 16 (2): the crease meets the centre line 201 px below the tip of 371 px of
 * petal (0.54 of it), and leans (-57, -51) px off it toward the tip: 48° off the centre line (that
 * picture is about 8% narrow; unstretched it gives 50.6°). The page's tip: no exact reference point.
 */
const HEAD_AT = 0.54;
const HEAD_LEAN = 48;
const HEAD: [P2, P2] = (() => {
  const V: P2 = [0, yw + 1 - HEAD_AT];
  const a = (HEAD_LEAN * Math.PI) / 180;
  return [V, [Math.sin(a), V[1] + Math.cos(a)]];
})();
const HEAD_TIP: P2 = [0.02, yw + 0.95];

/** The top triangle of the square base (closed point to the waist), on all four quarters. */
const inTopTriangle = ([u, v]: P2) => Math.abs(u) + Math.abs(v) < 2 - Math.SQRT2;

/** Two small hops on the spot. */
const hop = (u: number): Partial<Pose> => ({ ty: 0.08 * Math.abs(Math.sin(2 * Math.PI * u)) });
/** Lean forward, beak down, and back: the crow faces left, so that is counter-clockwise (positive spin). */
const peck = (u: number): Partial<Pose> => ({ spin: 9 * Math.sin(Math.PI * u) ** 2 });

const sheet = (test: (p: P2) => boolean): Filter => (f) => test(f.sheet);
/** True if p lies left of the line a → b. */
const left = (a: P2, b: P2, p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0;

/** The face among `faces` that has `pt` (a sheet point) as a corner. */
function withVertex(faces: Face[], pt: P2): Face {
  const f = faces.find((g) => g.poly.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 1e-7));
  if (!f) throw new Error(`crow: no face holds sheet point ${pt}`);
  return f;
}

export function buildCrow() {
  const F = new Folder({ rx: -30, rz: 45, s: 0.78, ty: 0.7, tz: 0.5, o: 0 });

  /** A fold and its unfold, as two steps: the corner at `side` moves and comes back. */
  const precrease = (diagram: number, label: string, a: P2, b: P2, side: P2, toward: number) => {
    let moved: Face[] = [];
    F.step({ diagram, label, duration: 0.5 }, (s) => { moved = s.fold(a, b, { side, toward, at: [0.06, 1] }); });
    F.step({ diagram, label: 'Unfold', duration: 0.35, ease: 'inOut' }, (s) => { s.attach(moved, s.hinge(a, b, side, -toward, 180, { ease: 'inOut' })); });
  };

  F.step({ diagram: 1, label: 'Start with a square, colour up', duration: 0.8, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // 1. Seen from +z, coloured side up: a valley fold is toward: 1. The arrows' solid heads say the
  // bottom corner goes up and the right corner goes left.
  precrease(1, 'Fold the bottom corner up', [-1, 1], [1, -1], [-1, -1], 1);
  precrease(1, 'Fold the right corner across', [-1, -1], [1, 1], [1, -1], 1);

  F.step({ diagram: 2, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.35 } });
  // Seen from -z now, white side up: a valley fold is toward: -1, and model +x is on the left.
  // 3. The arrows move the lower-left half across the middle line y = 0, then the lower-right half
  // across x = 0.
  precrease(3, 'Fold in half', [-1, 0], [1, 0], [0, -0.5], -1);
  precrease(3, 'Fold in half the other way', [0, -1], [0, 1], [-0.5, 0], -1);

  // 4. Collapse, as crane.ts: the middle lines fold one way, the diagonal TL-BR the other, the diagonal
  // TR-BL stays flat. Eight triangles ride round the ring from TR; the pin closes it. The view turns
  // back from the diamond (rz 45 to 0) while the paper spins, so the closed point ends at the top.
  F.step({ diagram: 4, label: 'Collapse into a square base', duration: 1.3, ease: 'inOut', pose: { rz: 0, s: 1.2 } }, (s) => {
    const o: P2 = [0, 0];
    const jT = s.hinge(o, [0, 1], [-0.3, 0.8], -1);
    const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
    const jL = s.hinge(o, [-1, 0], [-0.8, -0.3], -1);
    const jB = s.hinge(o, [0, -1], [0.3, -0.8], -1);
    const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
    const spin = s.rot([0, 0, 0], [0, 0, 1], -135);
    const lift = s.move([0, h, 0]);
    const q = (t: (p: P2) => boolean) => s.select(sheet(t));
    const rightTop = q((p) => rightQ(p) && p[1] > 0);
    const rightBottom = q((p) => rightQ(p) && p[1] < 0);
    s.attach(q(TR), spin, lift);
    s.attach(q((p) => topQ(p) && p[0] < 0), jT, spin, lift);
    s.attach(q((p) => leftQ(p) && p[1] > 0), jTL, jT, spin, lift);
    s.attach(q(BL), jL, jTL, jT, spin, lift);
    s.attach(q((p) => bottomQ(p) && p[0] > 0), jB, jL, jTL, jT, spin, lift);
    s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
    s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
  });

  /**
   * Steps 5 to 8 on the flap facing the viewer, as crane.ts: σ = -1 is the -z side (the quarter BL
   * outside), σ = 1 the +z side (TR outside). A valley fold seen from that side is toward: σ.
   */
  const petalSide = (σ: number, repeat: boolean) => {
    const d = (n: number) => (repeat ? 9 : n);
    const pace = repeat ? 0.75 : 1;
    let kR: Face[] = [], kL: Face[] = [], top: Face[] = [];
    F.step({ diagram: d(5), label: repeat ? 'Repeat behind: edges to the centre' : 'Fold the edges to the centre', duration: 0.9 * pace }, (s) => {
      kR = s.fold(B0, XR, { where: sheet(flapR(σ)), side: VR, toward: σ, at: [0, 0.72] });
      kL = s.fold(B0, XL, { where: sheet(flapL(σ)), side: VL, toward: σ, at: [0.28, 1] });
    });
    F.step({ diagram: d(6), label: repeat ? 'Fold the top down' : 'Fold the top corner down', duration: 0.6 * pace }, (s) => {
      // Every layer meets at the closed point, so this folds through all of them.
      top = s.fold(XL, XR, { side: c, toward: σ });
    });
    // 7. The diagram unfolds only the edges and draws the top still folded down after it. The top
    // lies over the edges, so the hands in its video lift the top, open the edges and fold the top
    // down again: two steps here.
    F.step({ diagram: d(7), label: repeat ? 'Unfold the edges' : 'Lift the top, unfold the edges', duration: 0.75 * pace, ease: 'inOut' }, (s) => {
      s.attach(top, s.hinge(XL, XR, c, -σ, 180, { at: [0, 0.6], ease: 'inOut' }));
      s.attach(kR, s.hinge(B0, XR, VR, -σ, 180, { at: [0.3, 1], ease: 'inOut' }));
      s.attach(kL, s.hinge(B0, XL, VL, -σ, 180, { at: [0.3, 1], ease: 'inOut' }));
    });
    F.step({ diagram: d(7), label: 'Fold the top down again', duration: 0.5 * pace }, (s) => {
      top = s.fold(XL, XR, { side: c, toward: σ });
    });
    // 8. The petal fold, as crane.ts, starting as the diagram draws it: with the top folded down. The
    // top opens back up ahead of the rising flap (on the same line, always further round than it),
    // so the flap lands on it. In a step with free angles the function gets the eased progress.
    F.step({ diagram: d(8), label: repeat ? 'Petal fold behind' : 'Petal fold: lift the bottom corner', duration: 1.2 * pace, ease: 'inOut', pose: { s: 1.2, ty: -0.33 } }, (s) => {
      const inTop = within(top);
      const below = (t: (p: P2) => boolean, m: (p: P2) => boolean) => s.select((f) => !inTop(f) && t(f.sheet) && f.model[1] < yw && m(f.model));
      const between = (p: P2) => left(B0, XR, p) && !left(B0, XL, p);
      // About XL → XR (+x), positive degrees turn paper at -y toward -z: the top opens toward the
      // viewer's side it was folded to, by -σ·180, as the flap rises by the same sign.
      s.attach(s.select(inTop), s.rot(XL, XR, (e) => -σ * 180 * Math.min(1, e / TOP_LEADS)));
      const C = below(outer(σ), between);
      const SR = below(outer(σ), (p) => !left(B0, XR, p));
      const SL = below(outer(σ), (p) => left(B0, XL, p));
      const IR = below(innerR(σ), (p) => !left(B0, XR, p));
      const IL = below(innerL(σ), (p) => left(B0, XL, p));
      const jh = s.hinge(XL, XR, B0, σ);
      const jsR = s.rot(B0, XR, 'free'), jsL = s.rot(B0, XL, 'free');
      const jiR = s.rot(B0, XR, 'free'), jiL = s.rot(B0, XL, 'free');
      s.attach(C, jh);
      s.attach(SR, jsR, jh);
      s.attach(SL, jsL, jh);
      s.attach(IR, jiR);
      s.attach(IL, jiL);
      s.pin(withVertex(SR, cornerR(σ)), withVertex(IR, cornerR(σ)), cornerR(σ));
      s.pin(withVertex(SL, cornerL(σ)), withVertex(IL, cornerL(σ)), cornerL(σ));
    });
  };

  // The collapse leaves the -z side facing the viewer.
  petalSide(-1, false);
  // 9. The diagram repeats steps 5 to 8 behind. Turning over shows them; by symmetry the +z side is
  // then the front for step 10, as the -z side would be had the model been turned back.
  F.step({ diagram: 9, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
  // Seen from +z now: a valley fold is toward: 1, and model +x is on the right.
  petalSide(1, true);

  // 10. The front petal (quarter TR, outside the top triangle that stays behind it) folds down on
  // the waist, toward the viewer. Its sides are hinged to the legs along the waist itself.
  F.step({ diagram: 10, label: 'Fold the top flap down', duration: 0.8 }, (s) => {
    s.fold(XL, XR, { where: sheet((p) => TR(p) && !inTopTriangle(p)), side: [0, 1.2], toward: 1 });
  });

  F.step({ diagram: 11, label: 'Turn over', duration: 0.7, ease: 'inOut', pose: { ry: 540 }, arc: { tz: 0.3 } });
  // Seen from -z from here on: a valley fold is toward: -1, and model +x is on the left of the screen.

  // 12. The leg on the screen's left is quarter TL, at model +x: four layers, its two halves (topQ
  // nearer +z, leftQ nearer -z) joined down the centre line, open along its outer edge. "Top flap
  // only" leaves the petal folded down behind it. The fold and its unfold, toward the viewer.
  const foot = (σ: number) => footCrease(σ);
  let legMoved: Face[] = [];
  F.step({ diagram: 12, label: 'Fold the left leg out', duration: 0.55 }, (s) => {
    legMoved = s.fold(...foot(1), { where: sheet(TL), side: LEG_TIP(1), toward: -1, at: [0.06, 1] });
  });
  F.step({ diagram: 12, label: 'Unfold', duration: 0.38, ease: 'inOut' }, (s) => {
    s.attach(legMoved, s.hinge(...foot(1), LEG_TIP(1), 1, 180, { ease: 'inOut' }));
  });

  // 13. Inside reverse fold on the same crease. The leg's spine is the centre line, where its two
  // halves are joined (for TL: leftQ nearer -z, topQ nearer +z); its outer edge is open. The petal
  // folded down in step 10 lies flat behind the leg's +z half, so that half cannot spread toward +z,
  // and insideReverse spreads both halves (with local it throws on the petal; without, the petal
  // tears). So it is built from rot, as on paper with the model flat on the table: the +z half stays
  // flat and its point folds toward you about the crease; the -z half opens about a soft line square
  // to the crease, and its point folds in under it. With φ the fold of the +z point, the -z point
  // folds by φ too and its side lifts by 2·atan(sin φ) (90° halfway): that keeps the two points'
  // spines together all the way (solved for the spine directions; the check confirms no crease opens).
  const front = sheet((p) => topQ(p) || rightQ(p));
  const reverseFoot = (σ: number) => (s: StepBuilder) => {
    const [V, C] = foot(σ);
    const G: P2 = [V[0] + σ * Math.SQRT1_2, V[1] + Math.SQRT1_2];   // the soft line, away from the tip
    const tip = Math.sign(side(V, C, LEG_TIP(σ)));
    const lip = Math.sign(side(V, G, C));
    const quarter = σ > 0 ? TL : BR;
    const nearQ = σ > 0 ? leftQ : bottomQ;                          // the leg's half nearer -z
    const at = (f: Face) => s.info(f);
    const leg = s.split(s.select((f) => f.flat && quarter(f.sheet)), V, C);
    const near = s.split(leg.filter((f) => nearQ(at(f).sheet)), V, G, true);
    const tipward = (f: Face) => Math.sign(side(V, C, at(f).model)) === tip;
    const nearPoint = near.filter(tipward);
    const nearSide = near.filter((f) => !tipward(f) && Math.sign(side(V, G, at(f).model)) === lip);
    const farPoint = leg.filter((f) => !nearQ(at(f).sheet) && tipward(f));
    const φ = (d: number) => 180 * eases.inOut(d);
    // Signs from engine.md's rot table, seen from +z. σ = 1: the point lies right of V → C, so
    // positive degrees send it toward -z; the side lies right of V → G, so positive lifts it toward -z.
    // σ = -1 mirrors both.
    const jFar = s.rot(V, C, (d) => σ * φ(d));
    const jLift = s.rot(V, G, (d) => (σ * 2 * Math.atan(Math.sin(φ(d) * DEG))) / DEG);
    const jNear = s.rot(V, C, (d) => -σ * φ(d));
    s.attach(farPoint, jFar);
    s.attach(nearSide, jLift);
    s.attach(nearPoint, jNear, jLift);
    // The point ends between the leg's two sides, the +z point behind the -z one.
    const moved = [...nearPoint, ...farPoint];
    const rest = s.select().filter((f) => !moved.includes(f));
    s.layer(rest.filter((f) => front(at(f))), moved);
    s.layer(farPoint, nearPoint);
    s.layer(moved, rest.filter((f) => !front(at(f))));
  };
  F.step({ diagram: 13, label: 'Reverse fold the left foot', duration: 1.0 }, reverseFoot(1));

  // 14. Steps 12 and 13 again on the leg on the screen's right: quarter BR, at model -x, its -z half
  // bottomQ. A repeat, a little quicker.
  F.step({ diagram: 14, label: 'Fold the right leg out', duration: 0.5 }, (s) => {
    legMoved = s.fold(...foot(-1), { where: sheet(BR), side: LEG_TIP(-1), toward: -1, at: [0.06, 1] });
  });
  F.step({ diagram: 14, label: 'Unfold', duration: 0.35, ease: 'inOut' }, (s) => {
    s.attach(legMoved, s.hinge(...foot(-1), LEG_TIP(-1), 1, 180, { ease: 'inOut' }));
  });
  F.step({ diagram: 14, label: 'Reverse fold the right foot', duration: 0.85 }, reverseFoot(-1));

  // 15. In half on the centre line: the screen's right half (model -x) comes over to the left, toward
  // the viewer. Its layers end nearer -z, so the half that stays is the head's half nearer +z.
  let half: Face[] = [];
  // The view closes in as the paper halves, and turns so the crow leans as it stands in the finished
  // picture: seen from -z, a negative rz turns the picture counter-clockwise.
  F.step({ diagram: 15, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: -15, s: 1.6, tx: 0.35, ty: 0.02 } }, (s) => {
    half = s.fold([0, -1.5], [0, 1.5], { side: [-0.5, 0], toward: -1 });
  });

  // 16. The head: the top of the petal still standing (quarter BL), tip at yw + 1, folds to the left
  // (model +x) toward the viewer, through every layer, and back.
  let headMoved: Face[] = [];
  F.step({ diagram: 16, label: 'Fold the top corner to the left', duration: 0.55 }, (s) => {
    headMoved = s.fold(...HEAD, { side: HEAD_TIP, toward: -1, at: [0.06, 1] });
  });
  F.step({ diagram: 16, label: 'Unfold', duration: 0.38, ease: 'inOut' }, (s) => {
    s.attach(headMoved, s.hinge(...HEAD, HEAD_TIP, 1, 180, { ease: 'inOut' }));
  });

  // 17. Inside reverse fold on that crease. The head's spine is the centre line: the petal's middle
  // layer, folded in half in step 15. Its outer edge is open. Local: the body stays still.
  F.step({ diagram: 17, label: 'Reverse fold the head', duration: 1.0, ease: 'inOut' }, (s) => {
    s.insideReverse(s.select((f) => f.flat && BL(f.sheet)), HEAD, {
      side: HEAD_TIP, spine: [[0, 0], [0, 1]], front: (f) => !within(half)(f), local: true,
    });
  });

  // The show: the head's crease is buried between the body's layers, so the whole crow moves (path).
  F.step({ diagram: 17, label: 'Hop', duration: 1.2, ease: 'linear', path: hop });
  F.step({ diagram: 17, label: 'Peck', duration: 1.0, ease: 'linear', path: peck });

  F.step({ diagram: 17, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}

