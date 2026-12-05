# The mathematics behind the fold check: what is known, what is cheap, what to add

Written 2026-12-04 for the fold skill work (evals/PLAN.md, step 5). The question: which results from the
mathematics of folding could make `src/check.ts` stronger, and which of them are cheap enough to add now? And,
for the walls the round 1 and round 2 authors hit (evals/REPORT.md, "What the engine cannot do"), what does the
mathematics say exactly about what rigid paper can and cannot do?

"Verified" below means one of two things, and each claim says which: I read it in the primary source (the
paper or README, at the URL given), or I computed it myself, with the scratch scripts in
`/tmp/fold-work/research-maths/scripts/` (not in the repository). "Believed" means my own reasoning, not
checked. The sources I could not open are listed at the end. I did not use origami.me for this file.

All code paths below are as of commit a7e4961. I copied `src/` to `/tmp/fold-work/research-maths/snap/` and
ran my prototypes against that copy, on the ten built-in models and the sixteen models in `evals/round1` and
`evals/round2`.

**Critic's pass, 5 December, at commit `4567d09`.** I re-ran the vertex, taco-tortilla and THROUGH-for-moving-pairs
prototypes on the 27 models at `4567d09` (the 26 above plus `evals/repairs/butterfly/`). The results are the
same as this file reports, and the repaired butterfly raises nothing. Corrected in place:
- The frog's `s.layer` on line 208 forces only 4 of the 8 taco-tortilla faults. Without it, 4 remain and the
  check still passes.
- The seal's 45 check runs did not come from the locked-vertex theorem.
- The soft-line lift sin(max lift) = sin ν / sin γ is now proved, not fitted (section 4).
- Hardness with a fixed mountain-valley assignment is now verified from "Box pleating is hard".
- The butterfly's collapse is settled by the repair.
- REPORT.md's item numbers and the line numbers in `src/fold.ts` have moved.

Built since this file was written, and not recommended again: the degree-4 closed form, as `vertex()` in
`src/models/kinematics.ts`; `track()` landing flat; the `'free'` sign; `insideReverse` with `local: true`,
which turns the soft line toward the crease by itself. Still not built: none of the four checks in the
ranking. `src/check.ts` at `4567d09` has the same four kinds, and THROUGH still tests a moving face only
against a still one.

## The short answer

1. **Generalise THROUGH to pairs where both faces move.** Today it only tests a moving face against a still
   one. I prototyped the generalisation (each pair tested in the frame of one of the two faces). On the 25
   accepted models it raises nothing. On the butterfly it names the fault in step 20 ("Push the bottom edge
   up") as paper through paper from 17% of the step, 15 face pairs, all with both faces moving. Today's check
   sees that step only as ORDER, from 25%. Cost: under 200 ms for the crane, under 50 ms for every other model.
2. **Check each flat state's layer order for taco-tortilla and taco-taco violations.** Finding a valid layer
   order is NP-hard in general, but we never search: `finish()` in `src/fold.ts` already picks one. *Checking*
   a given order is polynomial and, here, takes milliseconds. My taco-tortilla prototype found one real
   contradiction, in the built-in frog: from step 10 ("Fold the sides to the centre") to the end, a side flap
   lies between the two layers of a fold whose crease runs through the middle of that flap. The `s.layer`
   call on line 208 of `src/models/frog.ts` forces half of it: with that line commented out, 4 of the 8
   faulty creases remain at every step from 10 on, and the check still passes (critic's run at `4567d09`).
   Where the other 4 come from is not known. No current check sees any of them.
3. **Give TEAR a reason when the paper cannot move rigidly.** A degree-4 vertex whose two collinear creases are
   held shut cannot move at all with its four creases. That is a theorem (below), and it is why the penguin
   has no head. An earlier draft also blamed it for the seal's 45 check runs. That was wrong. The seal's
   author lists what cost it (`evals/round2/seal/author.json`, `engineLimits` and `friction`):
   - the square soft line's wedge reached the head's own crease;
   - the spread without `local` moved faces it was not given;
   - the solver took the wrong branch from flat;
   - `track()` stopped 1° short of flat;
   - there was no recipe for the fish-base move, which it worked out by hand.

   None of these is a locked vertex. All are fixed since round 2: `local: true`, the `'free'` sign, `track()`
   landing flat, and the fish base taught with `vertex()`. When a tear starts at a locked vertex, the check can say so instead of leaving
   the author to try a dozen crease positions.
4. **Maekawa and big-little-big at every interior vertex of every flat state.** Nearly free (49 ms for the
   crane, under 11 ms for the others). My prototype found nothing in about 4,400 vertex states across the 26 models.
   Worth adding only as a guard on `s.layer`, which can force an order the motion did not choose.
5. **Kawasaki needs no check of its own.** It follows from TEAR plus "every face ends flat".

Not checks, but the mathematics pointed at two engine changes that answer what round 2 asked for. Both are
now built (REPORT.md, "What was built after round 2", items 2 and 4):

- **A closed form for degree-4 vertices.** The four fold angles of a flat-foldable degree-4 vertex are linked
  by fixed ratios of their half-angle tangents (Theorem 6 below). That gives the "helper for the fold angles
  about one point" in exact form, lands exactly flat, and has two named modes, so the solver need not pick a
  direction by chance. Built as `vertex(V, creases)` in `src/models/kinematics.ts` (line 208). Its comment
  derives the same two ratios and cites Theorem 6. The two modes are its `'ahead'` and `'behind'`. The
  repaired butterfly's step 8 is one call.
- **`insideReverse` with a chosen soft line.** The soft line need not be square to the crease. Any angle γ
  from the crease with ν < γ < 180° − ν works (ν is the angle between spine and crease), at the price of a
  larger lift: sin(max lift) = sin ν / sin γ. A narrower wedge keeps the flex away from paper that must stay
  still. That bears directly on the seal's snout and the parrot's beak. Built as `local: true`, in a
  different form from the `soft` option proposed in section 4. The author does not pick γ. `spreadLimit` in
  `src/fold.ts` starts at 90° and turns the soft line toward the crease until no still face is in the way.
  It throws within 1° of ν. The lift is solved for any γ (the `lift` function in `insideReverse`). The
  method's own comment states the asin formula.

On the outside reverse fold the news is worse: with its own four creases it has no rigid motion (proved), and
the two obvious ways to add temporary creases both fail (computed). I found no published exact motion.

## What the check does now

`inspect(m: Folded)` in `src/check.ts` plays every step with `Player` and looks for:

- **cancel** (line 127): a face rides joints that undo each other.
- **order** (line 149): at four moments per step, two faces overlap on screen and the further one is painted
  over the nearer one, judged by depth along the eye ray (`depthAt`). Also a packet turning as one painted
  inside out (`packetOrder`).
- **tear** (line 195): at 40 moments per step, for every edge with two faces, both endpoints of the edge are
  mapped by both faces' transforms `frame.T[f]`; a gap over `MAX_GAP = 2e-3` is a tear.
- **through** (line 207): a face that moves, starting flat on (or under) a face that stays still, must not come
  out more than `THROUGH_DEPTH = 0.02` beyond that still face's plane over the patch where they lay together.

The data these work on: `Folded.verts` (sheet points), `faces` (vertex ids, convex, counter-clockwise),
`edges` (two endpoints and one or two faces; `compile()` conforms the mesh, so there are no T-junctions),
`tracks[face][step]` (`T` at the start of the step, the joint `chain`, layer heights `z0` and `z1`), and per
moment a `Frame` with `T` per face (rigid, without layer height), `z` and `lift` (the layer offset the renderer
adds, from `Player.lift` in `src/player.ts`).

## 1. Single-vertex flat-foldability: Kawasaki, Maekawa, big-little-big

**What the theorems say (verified, Hull's survey, https://arxiv.org/abs/1307.1065, sections 2 and 4).**

- Kawasaki (Kawasaki, Justin): a vertex of degree 2n with consecutive sector angles α1 ... α2n folds flat if
  and only if α1 − α2 + α3 − ... − α2n = 0. Hull notes the proof never uses that the angles sum to 360°, so it
  holds at the apex of a cone too. The multi-vertex form (Theorem 3.1): along any closed curve that avoids
  vertices, the product of the reflections in the creases it crosses is the identity. It is necessary, not
  sufficient.
- Maekawa (Maekawa, Justin): at a flat vertex, mountains minus valleys is ±2. So the degree is even.
- Big-little-big (Hull, Theorem 4.2 and the discussion of his Figure 4(c)): if a sector angle is strictly
  smaller than both its neighbours, its two creases have opposite parity. Theorem 4.2 generalises this to a
  run of equal angles: k + 1 equal angles flanked by larger ones force M − V = 0 on their k + 2 creases when k
  is even and ±1 when k is odd. (The arXiv text of Theorem 4.2 has lost its hypothesis that the run is
  flanked by larger angles; Theorem 5.2 in the same survey states it.)
- A single vertex can be tested completely in linear time by the "crimp" reduction: repeatedly find the
  smallest angles, check their creases, fold them away, continue. Hull cites this as known (the survey's
  Theorem 5.2 and the paragraph above it, and the introduction of https://arxiv.org/abs/1812.01160 cites a
  linear-time single-vertex algorithm). I did not open the original papers for it.

**What they would catch here that tear, order, cancel and through do not.**

- *Kawasaki: nothing.* At the end of a step every face is placed by a rigid transform, and TEAR checks at
  u = 0.999 that every crease is shut. If all faces round a vertex end flat and no crease round it is open,
  going round the vertex composes reflections back to the identity, which is Kawasaki (Hull's Theorem 3.1 with
  a small loop). So TEAR plus flatness implies Kawasaki. (Believed, by that argument; my prototype found no
  Kawasaki failure in about 4,400 vertex states, which agrees.)
- *Maekawa and big-little-big: a layer order that no paper can have at one vertex.* In our engine the
  mountain or valley of a folded crease is not stored; it follows from the layer order, so these two theorems
  test the order `finish()` produced, locally. A motion that is truly rigid and never passes paper through
  paper cannot produce a violation. One that does, or an `s.layer` that forces an impossible order, can.

**Algorithm against our data.** For each step k, take the state at its end: `T = tracks[f][k+1].T` and level
`z = tracks[f][k+1].z0` (for the last step, `Player.evaluate(m.duration)`). For each edge with two faces f, g
that both lie flat: if `sign(T[f][10]) == sign(T[g][10])` the crease is unfolded in this state; otherwise it is
folded, and it is a valley seen from the sheet's top side when `sign(T[f][10]) * sign(z[g] − z[f]) > 0`, a
mountain otherwise. For each vertex all of whose edges have two faces (an interior vertex of the sheet) and all
of whose faces are flat: sort the folded creases by angle on the sheet, take the sector angles between them, and
test Maekawa and big-little-big. My prototype is
`/tmp/fold-work/research-maths/scripts/vertex.ts`, about 60 lines.

**Cost.** Linear in edges per step. Measured on the prototype: 49 ms for the crane (144 faces, 30 steps),
11 ms or less for everything else.

**False alarms.** Vertices on the sheet's edge must be skipped (the theorems do not apply). A crease cut by
`split` or a soft line that ends unfolded is not a crease in that state and drops out by the sign test. A step
that ends in 3D (a final pose that opens hinges) must be skipped for the faces not flat. With those rules the
prototype raised nothing on 26 models.

**Verdict.** Cheap, harmless, and on today's models silent. Add it as a guard on `s.layer`, not because it
will find much.

## 2. Global flat-foldability and layer order

**What is known (verified unless marked).**

- Whether a crease pattern folds flat is NP-hard (Bern and Hayes 1996). I read this in Hull's survey (section
  3, https://arxiv.org/abs/1307.1065) and in the introduction of Akitaya et al., "Rigid Foldability is
  NP-Hard" (https://arxiv.org/abs/1812.01160), which also cites "Box pleating is hard" for box-pleated
  patterns. I could not open Bern and Hayes itself. That the hardness survives a given mountain-valley
  assignment is now verified (critic's pass). Akitaya, Cheung, Demaine, Horiyama, Hull, Ku, Tachi and
  Uehara, "Box Pleating is Hard" (https://erikdemaine.org/papers/BoxPleatingHard_JCDCGG2015full/, PDF read):
  - its introduction says Bern and Hayes claimed hardness both with and without assigned directions;
  - it reports an error in Bern and Hayes' crossover gadget for the unassigned case;
  - it proves flat foldability NP-hard for box-pleated patterns in both the assigned and the unassigned case.

  So for our engine, with directions fixed by the motion, finding a layer order is still hard in general.
  Checking one is not.
- Flat-Folder (Jason Ku, README at https://raw.githubusercontent.com/origamimagiro/flat-folder/main/README.md,
  section "Algorithm") states the local conditions on a layer order, on Boolean variables "face f is over face
  g" for every pair of faces that overlap in the folded state:
  - **taco-taco**: two folded creases overlap along a segment and all four of their faces lie on the same side
    of it. Of the 64 assignments of the six variables, 16 are valid. In words: the two folds must nest or be
    apart, never interleave.
  - **taco-tortilla**: a folded crease runs through the interior of a third face. Of 8 assignments of the
    three variables, 4 are valid. In words: the third face may not lie between the crease's two faces.
  - **tortilla-tortilla**: two unfolded creases overlap with their faces on opposite sides: the pairs either
    side must be ordered the same way.
  - **transitivity**: three faces that overlap one cell must be in a consistent order (6 of 8 assignments).
  The README gives O(n²) taco-taco and taco-tortilla constraints, O(n³) transitivity constraints, and a search
  that can be exponential. The search is the hard part. The constraints are cheap.
- Justin's "non-crossing condition", described in Hull's survey (section 3), is the same idea: cut along the
  creases, map each face to the folded state, order the faces, and check that nothing crosses when you glue
  them back.

**Why the hardness does not touch us.** The NP-hard problem is *finding* an order. `finish()` in
`src/fold.ts` (line 730 at a7e4961; line 919 at `4567d09`) already has one: it compares every overlapping pair just before the later of the two
lands (`NEAR_END = 0.9` of its joint's window), takes forced pairs from `s.layer`, sorts topologically, and turns
the result into a level per face. *Checking* that order against the constraints above is polynomial. The
current ORDER check does not do this: it compares painting with depth, and depth comes from the same levels,
so an order that is consistent with itself but impossible for paper passes.

**What it catches.** A flat state whose stacking no paper can have: a flap sandwiched inside a fold it would
have to pierce. Two places make one: an `s.layer` that forces the wrong thing, and a cycle that `finish()`
breaks without saying so (lines 807 and 808 at a7e4961, 997 and 998 at `4567d09`, pick a face with incoming
edges when no face is free, first avoiding forced edges, then not).

**Found by the prototype.** The built-in frog, from step 10 to the end: crease 0 (sheet faces 0 and 1, levels
2 and 7) runs through face 2 (level 4), which overlaps both of them on the folded side of the crease. In model
space after step 10, face 2 is the triangle (0, 0), (0.25, 0), (0.25, 0.25); crease 0 runs from (0, 0) to
(0.305, 0.195), 0.02 to 0.04 inside it. Four such creases on each side, eight in all, persist through every
later step. Face 2 is one of the side flaps that step folds; face 1 is part of the legs that line 208 of
`src/models/frog.ts` forces above the side flaps with `s.layer(legs..., [...left, ...right])`. In the sliver
where they overlap, the side flap sits inside the legs' fold. I did not render it to see whether it shows; the
overlaps are small (about 0.011 sheet units² each).

Critic's pass, at `4567d09`: the same 8 faults per step, 72 in all over steps 10 to 18. With line 208
commented out in a scratch copy of `src/`, 4 per step remain (36 in all), and `inspect` still passes. So
line 208 forces half. The other half comes from the order `finish()` picks by itself; I did not find why.
The fix is not simply to delete the `s.layer`. Line 208 is in step 10, which also has an ORDER fault
hidden between the check's moments (agents.md, section 3). At 200 moments that fault covers 12 moments
(17% to 60%) as built and 5 (17% to 19%) without line 208. So line 208 makes it worse but does not cause
it. Step 11's hidden fault (39% to 49%) is the same either way.

**Algorithm.** Per step end state, as in section 1, with the polygons of every flat face placed by `T`.
- taco-tortilla: for each folded edge e (faces f, g), every flat face h with `min(z_f, z_g) < z_h < max(z_f,
  z_g)` whose placed polygon contains part of e's placed segment strictly inside it is a violation. My
  prototype tests three points of the segment against h with a margin of 1e-4.
- taco-taco: for each pair of folded edges whose placed segments overlap along a stretch of positive length,
  with all four faces on the same side, the two level intervals [z_f, z_g] must be nested or disjoint.
- transitivity: with one number per face it cannot fail, but the levels came from a sort that may have broken
  a cycle. The cheap equivalent is to record, in `finish()`, when it had to break one, and report it as a note
  on the step. That is two lines in `src/fold.ts`.
- Report it as a new `Issue` kind in `src/check.ts` (`'layers'`), with the two faces and the crease.

**Cost.** Edges × faces per step, with bounding boxes to prune. The prototype's taco-tortilla pass is inside
the timings of section 1.

**False alarms.** A face that only touches the crease along its own edge (the margin handles it). Faces whose
levels are equal (skip). Soft lines and `split` chords are not folded and drop out. Faces that do not end flat
are skipped.

**Verdict.** The best value of the static checks: cheap, and it found something real that nothing else
does.

## 3. Rigid foldability of single vertices

**What is known (verified, Akitaya, Demaine, Horiyama, Hull, Ku and Tachi, "Rigid Foldability is NP-Hard",
https://arxiv.org/abs/1812.01160, Theorem 6 and Lemma 7).** A flat-foldable degree-4 vertex has sector angles
(α, β, π − α, π − β) in order. Write t_i = tan(ρ_i / 2) for the fold angle ρ_i of crease i. Every rigid state
lies on one of two curves, "modes":

- mode (a): (t0, t1, t2, t3) = (t, −p_a t, t, p_a t), with p_a = (1 − tan(α/2) tan(β/2)) / (1 + tan(α/2) tan(β/2))
- mode (b): (t0, t1, t2, t3) = (−p_b t, t, p_b t, t), with p_b = (tan(β/2) − tan(α/2)) / (tan(β/2) + tan(α/2))

The paper says the two curves "share exactly one configuration point t = 0 (the flat state)", where the vertex
branches into two one-degree-of-freedom motions. It calls the ratios speed coefficients (also "fold-angle
multipliers"). For a single vertex folded from flat with a given mountain-valley assignment, Abel et al.,
"Rigid Origami Vertices: Conditions and Forcing Sets" (https://arxiv.org/abs/1507.01644, Theorem 1) give the
exact condition: it folds rigidly if and only if it contains a "bird's foot" (three creases of one parity,
each pair less than 180° apart, or a straight cross of four, plus one crease of the other parity). They also
cite a proof that the configuration space of a single rigid vertex is connected (Streinu and Whiteley 2004,
which I did not open).

**The reverse-fold vertex (computed, verified numerically).** Where a reverse fold's crease meets the point's
spine on the flat sheet there is one degree-4 vertex: the spine on the body's side (c0), the crease on one
layer (c1), the spine on the point's side (c2), the crease on the other layer (c3). The spine is straight, so
the sector angles are (α, π − α, π − α, α), which is the theorem's form with β = π − α. Then tan(β/2) = cot(α/2)
and:

- p_a = 0. Mode (a) is (t, 0, t, 0): only the spine folds. That is the point folded in half, the state the
  reverse fold starts from.
- p_b = cos α. Mode (b) is (−t cos α, t, t cos α, t): the creases fold and the two halves of the spine turn
  opposite ways. Its end, at t → ±∞, is the reverse-folded state.

I checked both against the paper's closure equation, the product of the eight rotations, for α = 30°, 50°, 70°
and 110°, at t from 0.1 to 50: the product is the identity to 5e-16
(`/tmp/fold-work/research-maths/scripts/`, inline check). So:

> With only its own four creases, a reverse fold cannot get from "point folded in half" to "point reversed"
> rigidly except through the flat, unfolded sheet, where the two modes meet. The point would have to open
> flat, with the body's spine at that vertex opening flat too.

That is exactly what the comment on `insideReverse` in `src/fold.ts` (line 557 onward at a7e4961, 569 at
`4567d09`) says from experience:
"Flat, stiff paper cannot get there with everything else shut". It holds for inside and outside reverse folds
alike; they are the two signs of mode (b). One subtlety (believed, from the rotation algebra): fold angles of
+180° and −180° give the same rotation, so a reverse fold, an outside reverse fold and a plain fold of both
layers of the point all end with *the same face transforms*. They differ only in layer order. So a motion that
gets the end transforms right proves nothing about the order; the path decides it, which is why `finish()`
judges order at 90% of the motion and not at the end.

**Bearing on the report.**

- "The solver for free flaps picks its direction by chance from a flat start" (REPORT, "compound folds"): at a
  flat start the two modes meet, the constraint Jacobian is singular there, and the Gauss–Newton in `solve()`
  (`src/fold.ts`) has no reason to prefer either. That is the theorem's branch point, not a bug in the solver.
  (Done since: `s.rot(..., 'free', { sign })` picks the direction, and `vertex()` names the two ways. The
  butterfly shows the same branch point catching `track()`: from flat it followed the way through the corner
  flaps, `evals/repairs/butterfly/REPAIR.md`.)
- "Two drove a fold by tracking an angle and found it stops about a degree short of flat": in the t
  parameterisation all four tangents go to infinity together, so all four angles reach ±180° at the same
  moment. A closed form lands exactly flat by construction. (Done since: `track()` now ends exactly flat.)
- The lessons table's waterbomb relation (`skills/fold/reference/lessons.md`), γ = 2·atan(tan(θ/2)/√2), has
  the same form: half-angle tangents in a fixed ratio. (An observation; I did not derive the √2.)

**Plug-in point (an engine helper, not a check).** Built. This file proposed a `vertex4` call in
`src/fold.ts` beside `rot`. It exists as `vertex(V, creases)` in `src/models/kinematics.ts`, line 208, with
`turns` and `drive`, returning four angle functions for `s.rot`. REPORT.md says it reproduces the kimono's,
parrot's and goldfish's hand-derived closed forms to a millionth of a degree. The butterfly's bottom collapse
is one `vertex()` call in the repair. One limit to keep in mind: it needs the four creases' panels flat at
the start of the step. The verifier also found that it returns a plain fold for four creases crossing at
right angles, where its documents say it refuses (REPORT.md, "The last check").

**A check from it: say why a tear cannot be fixed.** When TEAR fires, take the crease that opened, find the
vertex at its end, and count. A degree-n vertex has n − 3 degrees of freedom in general (believed: the
standard count for a spherical linkage; Abel et al. mention modelling a vertex as a linkage but give no
formula). Subtract one for each crease that ends the step at the angle it started at. If what is left is zero
or less, and the vertex is the degree-4 reverse-fold vertex above, the note can say: "no rigid motion with
these creases: the point must open flat, or use `insideReverse`, or let the layers at this vertex move". That
would have told the penguin's author and the seal's author in one run what each found in many. Cost: trivial,
only when a tear is found. False alarm: a vertex with collinear creases where the count is wrong because a
crease is degenerate; phrase it as a hint, not an error.

## 4. The walls: reverse folds, crimps and collapses with temporary creases

All numbers here are mine, from `/tmp/fold-work/research-maths/scripts/reverse.py`, `outside2.py` to
`outside5.py`. Set-up: the vertex at the origin, the point's spine along +x toward the tip, the flap's paper
at y < 0. ν is the angle between the spine (toward the tip) and the crease (into the paper), the same ν = 90°
− κ as in `insideReverse`. The near layer is solved; the far layer is its mirror in z, so the near layer must
keep z ≥ 0 or it meets its mirror. A motion passes if a continuous solution exists, every sampled point of
every moving piece keeps z ≥ 0, and it ends in the right state.

### Inside reverse fold, and keeping it local (verified numerically)

`insideReverse` puts a soft line in each body layer, square to the crease, and lifts the wedge between crease
and soft line by atan(sin a / tan κ). I reproduced it: with the soft line square to the crease the largest
lift is exactly ν, nothing goes below z = 0 (to 1e-16), and the point lands between its sides.

The soft line can lie at any angle γ from the crease inside the body. Sweeping ν from 30° to 75° and γ from
20° to 120°, every run fits

> sin(largest lift) = sin ν / sin γ

to the printed precision, and the motion exists with the lift under 90° exactly when ν < γ < 180° − ν. The
square soft line (γ = 90°) is the one with the smallest lift. This was a fit to my numbers. The critic's
pass proves it, in the set-up above:

- Let the wedge turn by θ about the soft line s. The crease c makes angle γ with s, so c = cos γ·s + sin γ·w,
  with w the in-plane unit vector square to s. After the turn, c' = cos γ·s + sin γ·(cos θ·w + sin θ·ẑ).
  Its height is c'_z = sin γ sin θ.
- The point is rigid, so its spine e keeps the angle ν to c'. The spine must also stay in the plane z = 0,
  between the two layers. A cone of half-angle ν about c' meets that plane only if c' leans at most ν out
  of it: sin γ sin θ ≤ sin ν.
- At θ = 0 the cone meets the plane in two lines: the spine at the start, and its mirror in the crease, the
  spine at the end. To pass from one to the other continuously, the two lines must merge. That happens only
  where the cone just touches the plane: sin γ sin θ = sin ν.
- So every motion lifts the wedge to at least asin(sin ν / sin γ). The motion that rises to that lift and
  falls back exists. It keeps z ≥ 0: the point is the sector between e (z = 0) and c' (z ≥ 0), and the
  wedge turns upward. A real solution needs sin ν ≤ sin γ, that is, ν ≤ γ ≤ 180° − ν, with the lift under
  90° strictly inside.
- The smallest lift is at sin γ = 1, γ = 90°, where it is exactly ν, as measured.

The comment on `insideReverse` in `src/fold.ts` (lines 581 to 585 at `4567d09`) states the same formula.

What it means for the report's walls:

- **The seal's snout** (REPORT item 4: "a small point inside a larger flap tears the crease behind it unless
  the fold line is moved"). A crease in rigid paper must run to the paper's edge or to another crease: a hinge
  that stops inside a face cannot turn. So the wedge is the whole sector of each body layer between the crease
  and the soft line, out to where those layers end. With γ = 90° the seal's wedge reached back to the head's
  own reverse-fold crease and opened it (`evals/round2/seal/author.json`). A soft line closer to the crease
  (γ just over ν) makes the sector narrow enough to stop short of that crease, at the cost of lifting it more,
  up to nearly 90°. Plug-in: an option `soft?: number` (γ in degrees) on `insideReverse`, replacing the fixed
  `g` (square to the crease) on the lines after `// The soft line` (line 595 onward), and a general `lift`
  from the same spherical solve (the current closed form assumes γ = 90°). (Done since, as `local: true`:
  the engine picks γ itself, and `lift` is general. REPORT.md says a scratch copy of the seal folds its snout
  where the diagram draws it. That item has left REPORT's list of limits. `evals/round2/seal/` keeps its old
  code as evidence.)
- **The parrot's beak** (REPORT item 4: "the fold spreads every layer it is given, so the parrot's body opens
  while its beak folds"). Rigid paper cannot avoid lifting every layer that lies over the wedge on the near
  side: if the innermost layer lifts and the one over it does not, one passes through the other. What can be
  chosen is the wedge's size. A narrow wedge (small γ) keeps the opening near the crease, where a real folder's
  fingers open it, instead of across the body. (Believed: I did not fold the parrot with a narrow wedge.
  Since then, REPORT.md says a scratch copy of the parrot folds its beak with the body shut using `local:
  true`. `local` also keeps still the faces that are not the point's own paper; it throws if one overlaps
  the paper that lifts. I did not run that copy.)

### Outside reverse fold (the penguin's head): no exact motion found

What I can say exactly:

1. **With its own four creases: impossible.** Section 3: the only rigid route goes through the flat sheet.
2. **Geometry decides inside or outside.** The point reflected across the crease lands on its own body's
   paper when ν < 90° (so it must go inside, between the layers) and beyond the body's spine when ν > 90° (so
   it must go outside). That is the `sinκ < 1e-6` test in `insideReverse` (line 594 at a7e4961, 623 at
   `4567d09`). Its message, now built by `outsideReverse()` at line 757, says the point "would land outside
   its own sides". For ν < 90° I checked that an outside path is impossible on its own terms: the
   point's spine would end in the plane between the body's two layers, over the body.
3. **The mirror of `insideReverse` fails.** Soft line in each body layer, point turned over the outside, spine
   held in the mirror plane: for ν = 100°, 120°, 135°, 150° and soft lines at 30%, 60% and 90% of the body's
   sector, the solved wedge lift runs to 180° and the wedge goes below z = 0 (to −0.16 to −0.95 sheet units at
   radius 1). The two body wedges pass through each other. For ν < 90° the wedge goes inward from the first
   moment.
4. **One soft line through the vertex in each point layer fails.** Collar between crease and soft line turning
   about the crease, tip turning about the soft line. For every ν and soft-line angle that has a solution at
   all, the continuous branch ends with the tip folded back 180° onto the collar, not with the tip flat. The
   branch structure explains it: at the start and the end the spine condition allows only tip angles 0 or
   180°, and the branch from (start, 0) goes to (end, 180°). Soft lines more than about halfway from the crease
   to the spine have no solution in the middle of the motion.
5. **Both together, in a coarse search, failed.** A soft line in the body and one in the point, with the body
   lift as a sine bump of five amplitudes and twelve angle pairs for each of three ν: no run ended flat with
   everything on its side. That search was small; it does not prove there is none.

I found no paper giving an exact rigid motion with temporary creases for an outside reverse fold, and I did
not find one that proves none exists. A non-rigid motion does exist. Demaine, Devadoss, Mitchell and
O'Rourke, "Continuous Foldability of Polygonal Paper" (https://erikdemaine.org/papers/PaperReachability_CCCG2004/,
abstract read in the critic's pass), prove that any well-behaved folded state can be reached by a
continuous folding process from the unfolded paper. So "impossible" above means impossible for rigid faces
with these creases, not impossible for paper. The gap is the engine's model, not the fold. Two things are verified about rigid folding with extra creases: Akitaya
et al. define "rigid foldability with optional creases" (https://arxiv.org/abs/1812.01160, section 1) but study
folding from the flat sheet; and per Abel et al., a vertex with a bird's foot folds rigidly from flat. Neither
covers starting from a folded state with the rest shut.

What this means for the engine (believed): an exact outside reverse fold needs either a path search with more
than one temporary crease per layer (the engine's Gauss–Newton with `pin` plus an inequality that keeps each
layer on its side, which `track()` already has as its `ok` option), or an honest non-rigid motion that the
check is told about. For the second, Origami Simulator is the known example of a solver that is not
rigid. Ghassaei, Demaine and Gershenfeld, "Fast, Interactive Origami Simulation using GPU Computation"
(https://erikdemaine.org/papers/OrigamiSimulator_Origami7/, abstract read) call their method "compliant",
built for speed and interaction, and compare it with Freeform Origami and MERLIN. I did not read the paper
itself, so how it models paper giving way, and how it handles a reverse fold, are not checked. Since the end transforms equal those of a plain fold of the point (section 3), a model
that only needs the finished look could fold the point over and set the layers with `s.layer`, but the motion
would be wrong and the check should say so.

### Crimp

A crimp has two reverse-fold vertices on the spine. Each is the vertex of section 3, so each is locked with
its own creases while the paper beside it is shut. An inside crimp is an inside reverse fold at the first
vertex and, relative to the middle part, an outside reverse fold at the second (believed, from the
geometry). So an exact crimp waits on the outside reverse fold. I found no source and computed nothing.

### Collapse about one point

For a collapse folded from the flat sheet, Abel et al.'s Theorem 1 decides whether the mountain-valley
assignment can fold rigidly at all (it needs a bird's foot), and for degree 4 the two modes of Theorem 6 give
the motion exactly. For a collapse that starts from a folded state, like the butterfly's step 8, the theorems I
read do not apply directly. The butterfly's author said the vertex has one degree of freedom and both branches
pass paper through paper with the side flaps held still; the judge thought the flaps should lift. Counting
degrees of freedom (section 3) with the side flaps free versus held would settle which, given the vertex's
creases. I did not do it. Section 5's check names the fault exactly, which is the first thing the next author
needs.

Settled since by the repair (`evals/repairs/butterfly/REPAIR.md`), and neither account was right. A panel
folded flat earlier turns as one with the panel it lies on, so the vertex is again an ordinary degree-4
vertex, and Theorem 6 applies (`vertex()` takes the creases where they lie at the start of the step). Its
two ways: 'behind' is the author's, and goes through the corner flaps; 'ahead' is free of collisions, with
the side flap held still. The flap cannot lift: lifting half of it tears the y = 0 precrease, and lifting all
of it drives its upper half through the roof. The author's `track()` from flat followed the wrong way, the
branch point of section 3.

## 5. Paper through paper during a motion

**What exists.** THROUGH (`src/check.ts`, line 207) takes each face that moves and starts flat, and each face
that does not move and is flat, whose placed polygons overlap at the step's start with different levels. Over
40 moments it computes the part of the moving face more than 0.02 beyond the still face's plane, on the wrong
side, clipped to the patch where they lay together. The 0.02 is about 13 layers (`LAYER = 0.0015`).

**What it misses.**
- Two faces that both move, on different joints. The butterfly's step 20 is this case: today it shows only as
  ORDER (three overlaps painted back to front at 25%, 50% and 75%), which reads as a painting problem.
- A face that sweeps into paper it was not lying on at the start (a wing that beats down through a body it
  did not rest on).
- (Critic's pass.) ORDER's own gaps. ORDER is sampled at only four moments. At 200 moments, five models that
  pass have ORDER faults between them: the crane, the plane, the frog (two steps), round 1's helmet and round
  2's kimono (agents.md, section 3, with spans). Forty moments catch four of the five, at about six times
  the cost. This is the cheapest change to the check that finds something today.
- (Critic's pass.) Crossings smaller than the thresholds. The butterfly repair's own test, at 400 moments,
  found one crossing on each side at 42% of step 7, less than 0.001 inside the faces' edges, where a pin
  comes apart by up to 0.014 (`REPAIR.md`, "Left as it was"). The prototype below, with its 0.02 depth and
  1e-3 area, does not see it, and the check passes it.

**Prototype (verified on 26 models; re-run on 27 at `4567d09` by the critic, same results, and nothing on
the repaired butterfly).** `/tmp/fold-work/research-maths/scripts/through2.ts`. For every pair of
flat faces on different joint chains that overlap at the start with different levels, work in the frame of one
of them: map the other through `inv(T_g(t)) · T_f(t)`, so g is the plane z = 0 of its own sheet. The side f must
stay on is sign(z0_f − z0_g) · sign(T_g[10]) at the start. At each of the 40 moments: if f's projection no
longer overlaps g's polygon (area under 1e-3), the pair is free and its side is learnt again at the next
contact; otherwise flag it if more than 1e-3 of f lies over g more than 0.02 on the wrong side. The "free"
rule matters: my first version, without it, flagged 18 steps. One was the butterfly's. The other 17 were
inside reverse folds, unfolds, wings folded down, the swan's pull and the goldfish's pocket, where two faces
legitimately part and meet again on the other side of each other (a point turned inside out opens flat
between its two states).

Results with the rule: nothing on the ten built-in models and the fifteen accepted eval models; on the
butterfly, step 20, 15 face pairs, first at 17% of the step, every pair with both faces moving. Runtime: 193 ms
for the crane, 49 ms for the frog, under 50 ms for the rest.

**Making it robust against the layer offsets in `src/player.ts`.**
- Test on `frame.T`, never on `T` plus `frame.lift`. The lift is a painting device: `Player.lift` interpolates a
  face's height from z0 to z1 over the restack window, and turns the stack with paper that stands up. Two faces
  that trade levels in a flat stack cross each other in lifted space by design. In `T`, stacked layers are
  exactly coplanar, and only the order (z0) says which side each is on, which is what the test uses.
- Ignore contact. Coplanar faces are the normal state of origami, the rare case for general collision tests.
  Möller's triangle test (https://fileadmin.cs.lth.se/cs/Personal/Tomas_Akenine-Moller/pubs/tritri.pdf,
  section on robustness) treats any vertex within ε of the other plane as on it; the same idea here is the
  0.02 depth plus a minimum area, so a touch never counts.
- Ignore neighbours. Faces that share a crease or a vertex always touch there. Testing only the patch over the
  other face's polygon, with an area floor, removes them; insetting each polygon by a small margin before
  clipping would be the next step if one shows up.
- Between samples. Forty samples per step, with rotations of at most 180°, is 4.5° per sample. A face can only
  pass through another while its projection overlaps it, and the test flags the first sample at which it is
  past by 0.02 over 1e-3 of area, so a crossing missed between two samples is found at the next, unless the
  face also stops overlapping in between. If that ever matters, the exact method is continuous collision
  detection: Bridson, Fedkiw and Anderson (https://www.cs.ubc.ca/~rbridson/docs/cloth2002.pdf, section 6) find
  the times when a moving point and triangle, or two edges, are coplanar as roots of a cubic, assuming straight
  motion over the time step. Our motion is rotation, not straight lines, so the cubic is only an approximation
  over a short step. I would not build it before a case needs it.

**Plug-in.** Replace the body of the THROUGH block in `inspect()` with the relative-frame version: the pair
list grows from "moving × still" to "moving × anything on another chain" (`frame.group` already gives the
chains), and `beyond()` is applied to f's vertices mapped by `mul(invRigid(T[g]), T[f])` (`invRigid` is in
`src/fold.ts`; it would need exporting) and clipped to g's sheet polygon.

## 6. Isometry

Paper does not stretch. In this engine that holds by construction inside a face: every joint is a rotation or a
translation (`jointMatrix` in `src/fold.ts`), and a face's transform is a product of them, so it is rigid.
Across faces, TEAR maps both endpoints of every shared edge through both faces and requires them to agree to
2e-3 at 40 moments per step; for straight edges under rigid maps, agreeing endpoints means the whole edge
agrees. Soft lines and `split` chords are edges too. So the tear check already is the isometry check. Nothing
to add. (Verified by reading the code.)

## Ranking

| | Check | Catches what tear, order, cancel and through do not | Cost | False alarms seen | Add? |
|---|---|---|---|---|---|
| 1 | THROUGH for moving pairs (section 5) | Paper through paper when both faces move; names the butterfly's fault | ≤ 0.2 s per model | none in 25 accepted models, with the "free" rule | Yes |
| 2 | Layer order: taco-tortilla, taco-taco, and a note when `finish()` breaks a cycle (section 2) | A stacking no paper can have; found the frog's | milliseconds | none seen; frog's is real | Yes |
| 3 | A reason on TEAR at a locked vertex (section 3) | Nothing new; tells the author when no crease position will work | only when TEAR fires | a hint, so a wrong count misleads at worst | Yes, as a note |
| 4 | Maekawa and big-little-big (section 1) | A locally impossible order; a guard on `s.layer` | ≤ 50 ms | none | Cheap insurance |
| 5 | Kawasaki | Nothing (implied by TEAR plus flat) | | | No |
| 6 | Continuous collision between samples | Crossings that 40 samples miss | high | not measured | Not yet |
| (critic) | ORDER at 40 moments instead of 4 (section 5) | Paint-order faults between today's moments: four of the five models that pass with one | about 6× the ORDER pass (crane 0.31 s to 1.96 s) | not measured whether each shows on screen | Yes, at least in the bench |

Critic's note on the ranking: none of rows 1 to 4 is built at `4567d09`.

## Where this bears on evals/REPORT.md

- "What the engine cannot do", item 1 (outside reverse fold): proved impossible with the fold's own creases
  (section 3); the two natural temporary-crease schemes fail (section 4); no published exact motion found.
  The report's guess that it "needs paper that bends during the fold, as `insideReverse` already allows for
  its own case" is right in spirit, but `insideReverse`'s particular bend does not carry over.
- The old item 4 (a reverse fold that stays local; a small point inside a larger flap): the soft line's angle
  is free within ν < γ < 180° − ν, with lift asin(sin ν / sin γ), now proved. That is the knob for both the
  seal's snout and the parrot's beak (section 4). Built as `local: true`; the report now lists it as fixed.
- "Compound folds with no closed form", and round 2's request for "a helper for the fold angles about one
  point", "tracked folds that end flat" and "a direction hint for free flaps": Theorem 6 gives all three for
  degree-4 vertices (section 3). All three built: REPORT.md, "What was built after round 2", items 2 and 3.
- The butterfly: the generalised THROUGH reports step 20 directly (section 5). The butterfly itself is
  repaired (item 5 of the same list); the old one stays in `evals/round2/` as evidence and fails the check.
- Items 4 (paper thickness) and 5 (the seam), numbered as at `4567d09` (they were 5 and 6): not addressed
  here. Thick-panel rigid origami exists in the literature (Tachi, "Rigid-foldable thick origami", cited by
  Abel et al.), but I did not open it.
- "Not done" says a new check found a real layering fault in the frog. That is the taco-tortilla fault of
  section 2, half of it forced by line 208 of `src/models/frog.ts`.

## Sources

Opened and read:
- T. Hull, "The Combinatorics of Flat Folds: a Survey", https://arxiv.org/abs/1307.1065 (PDF
  https://arxiv.org/pdf/1307.1065).
- Z. Abel, J. Cantarella, E. Demaine, D. Eppstein, T. Hull, J. Ku, R. Lang, T. Tachi, "Rigid Origami Vertices:
  Conditions and Forcing Sets", https://arxiv.org/abs/1507.01644.
- H. Akitaya, E. Demaine, T. Horiyama, T. Hull, J. Ku, T. Tachi, "Rigid Foldability is NP-Hard",
  https://arxiv.org/abs/1812.01160 (Theorem 6, Lemma 7, Definition 8).
- J. Ku, Flat-Folder README, https://raw.githubusercontent.com/origamimagiro/flat-folder/main/README.md.
- T. Möller, "A Fast Triangle-Triangle Intersection Test",
  https://fileadmin.cs.lth.se/cs/Personal/Tomas_Akenine-Moller/pubs/tritri.pdf.
- R. Bridson, R. Fedkiw, J. Anderson, "Robust Treatment of Collisions, Contact and Friction for Cloth
  Animation", https://www.cs.ubc.ca/~rbridson/docs/cloth2002.pdf.

Opened in the critic's pass, 5 December (found from the index at https://erikdemaine.org/papers/):
- H. Akitaya, K. Cheung, E. Demaine, T. Horiyama, T. Hull, J. Ku, T. Tachi, R. Uehara, "Box Pleating is
  Hard", https://erikdemaine.org/papers/BoxPleatingHard_JCDCGG2015full/ (abstract and introduction of the
  PDF read).
- E. Demaine, S. Devadoss, J. Mitchell, J. O'Rourke, "Continuous Foldability of Polygonal Paper" (CCCG
  2004), https://erikdemaine.org/papers/PaperReachability_CCCG2004/ (abstract read; the URL tried earlier
  was wrong).
- A. Ghassaei, E. Demaine, N. Gershenfeld, "Fast, Interactive Origami Simulation using GPU Computation",
  https://erikdemaine.org/papers/OrigamiSimulator_Origami7/ (abstract read).

Could not open (cited only through the papers above):
- M. Bern and B. Hayes, "The complexity of flat origami" (SODA 1996). No open copy found.
- I. Streinu and W. Whiteley, "Single-vertex origami and spherical expansive motions" (JCDCG 2004).
- T. Tachi, "Rigid-foldable thick origami".
- The original linear-time single-vertex algorithm (Bern and Hayes; Hull).
