# Engine reference

Everything a model file can call, in the order you meet it. Each entry gives the signature, what it
does, the snippet that shows it working, and the mistake it invites. Each snippet is a complete model in
`snippets/` that passes `node scripts/fold.mjs check`: run it, render it, change it. A model file
imports from `'origami-loaders'` and exports a function that returns `F.compile()`.

Signatures are copied from `src/fold.ts`, which names the face type `Sim`. The exported name for it is
`Face` (`Readonly<Sim>`), and that is what this page writes.

## The sheet and the Folder

```ts
constructor(pose: Partial<Pose> = {}, sheet: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]])
```

- `sheet` is the paper: a convex polygon inside [-1, 1] by [-1, 1]. That square is what the paper
  texture covers, and the bench reports SHEET if a corner goes outside it. A diamond start is
  `[[0, -1], [1, 0], [0, 1], [-1, 0]]`. A 1 : 2 strip is x in [-0.5, 0.5].
- `pose` is where the whole model sits at the start. Unset keys take `defaultPose`:
  `{ rx: 0, ry: 0, rz: 0, spin: 0, tx: 0, ty: 0, tz: 0, s: 1, o: 1 }`. Angles are degrees, offsets
  are sheet units, `o` is opacity. The view applies `rz`, then `ry`, then `rx`, then scale `s`, then
  `spin`, then the offsets. +x is right, +y is up, +z is toward the viewer. Snippet: `engine-folder.ts`.

```ts
const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, DIAMOND);
```

The mistake: a concave sheet. Cutting assumes every face is convex. (Clockwise order is fine: the
engine reorders it.)

## Steps: `F.step(meta, build)` and `StepMeta`

```ts
step(meta: StepMeta, build?: (s: StepBuilder) => void): this
```

`build` receives a `StepBuilder` (called `s` below). Everything it sets up plays at once over the
step. Lines, points and axes inside it are in model space, where the paper lies at the start of this
step. Leave `build` out for a step that only moves the view. Snippet: `engine-folder.ts`.

| Field | Type | What it does |
| --- | --- | --- |
| `diagram` | `number` | The number of the matching step on the paper diagram. Lessons show it. |
| `label` | `string` | Shown in lessons; the bench finds steps by the start of it. |
| `duration` | `number` | Seconds. A fold takes 0.6 to 1.4. |
| `pose` | `Partial<Pose>` | Targets reached by the end of the step. They are absolute and carry on into later steps: a second turn-over is `ry: 360`, not another `ry: 180`. |
| `arc` | `Partial<Pose>` | Offsets that rise and fall as sin(π·progress). Gone by the end of the step. |
| `path` | `(u) => Partial<Pose>` | Offsets as any function of plain progress 0 to 1, added for this step only. |
| `ease` | `EaseName` | Eases the pose (default `'inOut'`) and, in a step with free angles, every joint (default `'fold'`). |
| `phase` | `'intro' \| 'outro'` | The first step (the sheet arrives) and the last (the model leaves). `progress` 0 to 1 skips them, and the bench does not check them for FRAME. |

```ts
F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });
F.step({ diagram: 2, label: 'Bob', duration: 1.2, ease: 'linear', path: bob });
```

The mistakes: the step's `ease` does not ease a plain fold. Each joint has its own `ease` (default
`'fold'`); set it on the fold. The model's own show after the last fold (a bob, a beat) should use
`path`: a lesson stops teaching at the first step with a `path`, or with no joints and no `pose`.

## Faces, `FaceInfo`, `Filter` and `select`

A face is one flat convex piece of paper. Every fold cuts faces along its line, so the faces multiply
as you fold. `Face` exposes `poly` (its outline on the flat sheet) and `T` (its placement).

```ts
interface FaceInfo { sheet: P2; model: P2; flat: boolean; up: boolean }
type Filter = (f: FaceInfo) => boolean;
select(where?: Filter): Face[]
info(f: Face): FaceInfo
```

- `sheet`: the face's centre on the flat sheet. It never changes, so it is how you name paper.
- `model`: the face's centre where it lies now (x and y only).
- `flat`: the face lies in the model plane. `fold` and `split` touch only flat faces.
- `up`: the side that started toward +z still faces +z.
- `select(where)` returns every face that passes the filter, or every face with no filter.
  `s.info(f)` gives the `FaceInfo` of one face, for filtering an array you already hold.
  Snippet: `engine-select.ts`.

```ts
inFlap = within(s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1 }));
// two steps later, after a crease has cut the flap in two:
s.fold([0.25, -1], [0.25, 1], { where: (f) => inFlap(f) && !f.up, side: [0, 0], toward: 1 });
```

The mistake: keeping `Face` objects across a cut. A face that a later fold or split cuts is replaced
by two new faces, and the old object stops existing. Attaching it moves nothing (the bench says IDLE)
or moves only part of a flap (TEAR). Keep `within(faces)` instead, exported from `'origami-loaders'`:
a filter that remembers the faces' sheet polygons (`f.poly`) and matches every face whose `f.sheet`
lies in one of them, however later folds cut the paper.

## `fold`

```ts
fold(a: P2, b: P2, o: { where?: Filter; side: P2; toward?: number; deg?: number; at?: [number, number]; ease?: EaseName }): Face[]
```

Cuts every selected flat face along the whole line through `a` and `b`, then turns the faces on
`side`'s side about that line. Returns the faces that turn, as they are after the cut.

- `where`: which faces take part. Default: every flat face of the model.
- `side`: any point on the part that moves, in model space. It must not lie on the line.
- `toward`: `1` turns the moving part toward +z, `-1` toward −z. Default `1`. Which of those is a
  valley fold depends on which side of the model faces the viewer.
- `deg`: how far it turns. Default `180`. Anything else leaves the faces tilted, and later folds skip them.
- `at`: the part of the step this fold moves in, as fractions. Default `[0, 1]`.
- `ease`: default `'fold'`. Snippet: `engine-fold.ts`.

```ts
lifted = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
s.fold([0.4, 1], [1, 0.4], { where: (f) => !f.up, side: [1, 1], toward: 1, at: [0.05, 1] });
s.fold([-0.6, 1], [-1, 0.6], { side: [-1, 1], toward: 1, at: [0, 0.7] });
s.fold([0.6, 1], [1, 0.6], { side: [1, 1], toward: -1, at: [0.3, 1], ease: 'inOut' });
```

The mistakes: the line has no ends. Without `where` it cuts and turns every layer on that side, even
flaps far from the one you meant. With too narrow a `where` it leaves behind a layer that is joined to
the moving paper, and that crease tears. Two folds in one step are both given where the paper lies at the start of the step.

## `tuck`

```ts
tuck(a: P2, b: P2, o: { where?: Filter; side: P2; toward?: number; under: Filter; at?: [number, number]; ease?: EaseName }): Face[]
```

Folds a flap up and slides it inside a pocket. It cuts and turns exactly as `fold` does, with the same
`where`, `side`, `toward`, `at` and `ease`, and returns the same faces. `under` names the pocket's
front faces: the layer the flap goes in beneath. For the whole step the flap is painted beneath those
faces wherever they overlap on screen, and it ends behind them in the stack. The picture is painted
in true 3D, so a plain `fold` would draw the flap over the front of the pocket until the step ends.
Snippet: `fold-tuck.ts` (the cat face in `walkthrough-cat-face.ts` tucks its last corner this way).

```ts
const isPocket: Filter = (f) => f.sheet[1] < POCKET;   // the strip folded up first
s.tuck([-1, TOP], [1, TOP], { side: [0, 1], toward: 1, under: isPocket });
```

- `under` picks from every face once the step's cuts are done, like a filter given to `layer`. The
  flap's own faces are left out of it.
- "Behind" depends on `toward`: the flap ends further from the side it turned toward, which is the
  viewer's side. You do not add `s.layer` for it.
- The fold check allows this one pair, the flap painted under its pocket's front, in this step only.

The mistake: `under` naming paper the flap does not go beneath, such as the layer behind the pocket.
The flap is then hidden under paper it lies in front of, and the check cannot tell. Name only the
paper in front of the flap where it ends. Where that paper does not cover the flap, the flap shows,
as real paper does.

"In front of the flap" may be more than the pocket's own front layer. A corner tucked between the two
halves of a model folded in half has in front of it the front half and every flap folded over that
half: name them all (the samurai helmet's last corner used everything but the back layer). Then
`stack` a point where the flap ends, at the end of the step: the flap must sit just under the last
layer you named and over everything else.

## `split`

```ts
split(faces: Face[], a: P2, b: P2, soft = false): Face[]
```

Cuts the given flat faces along the whole line through `a` and `b`, in model space, and moves
nothing. Returns what the given faces became: both pieces of each cut face, and the uncut ones as they
were. A cut leaves a crease mark on the paper; a `soft` cut leaves none, for paper that flexes.
`fold` splits for you. `hinge`, `rot`, `swing` and `move` do not, so a step that builds its own joints
splits first. Snippet: `engine-split.ts`.

```ts
s.split(s.select(), ...LEFT);
s.attach(s.select((f) => f.sheet[0] < -0.5), s.hinge(...LEFT, [-1, 0], 1, 180, { at: [0, 0.7] }));
const top = s.split(s.select(), ...FLEX, true).filter((f) => s.info(f).model[1] > 0.4);
```

The mistake: a split runs on past where the crease should stop, and leaves a mark where the real paper
has none. Split each part of the paper separately (`engine-geometry.ts` cuts each half of a kite
crease on its own, after a soft cut along the diagonal).

## Joints: `hinge`, `rot`, `swing`, `move`

A joint is a motion. Each returns its index; give it to `attach` with the faces it carries.

```ts
hinge(a: P2, b: P2, sidePt: P2, toward = 1, deg = 180, o: { at?: [number, number]; ease?: EaseName } = {}): number
```

A turn about the line a→b that carries `sidePt`'s side `deg` degrees toward +z (`toward: 1`) or −z.
It is how `fold` turns paper. Use it to unfold a crease and for flaps that move on their own crease.
Snippet: `engine-hinge.ts`.

```ts
s.attach(moved, s.hinge(...DIAG, [1, 1], -1, 180, { ease: 'inOut' }));      // unfold: same faces, -toward
s.attach(flap, s.hinge(...FLAP, [-1, 1], -1, 30, { ease: 'breathe' }));     // a wag, out and back
```

`sidePt` is a point on the paper the hinge turns, where that paper lies **now**, at the start of the
step. After a fold, a flap lies on the side it landed on, so the side point to open it again is on that
side, not where the flap was before it folded (`view-show.ts`). The wrong side turns the flap the other
way, into the paper it lies on: the check reports THROUGH when that paper is flat when the step starts,
whether it stays still or moves. When that paper is tilted, it reports THROUGH only where the flap is
joined to it along the hinge's line, so that their crease folds past flat (`bench.md`, THROUGH).

The mistake: `sidePt` on the line gives a turn of 0 and nothing moves, without an error.

```ts
rot(a: P2 | Vec3, b: P2 | Vec3, deg: number | 'free' | ((d: number) => number), o: { at?: [number, number]; ease?: EaseName; free?: number; sign?: 1 | -1 } = {}): number
```

A turn about the axis a→b by the right-hand rule: with your thumb along a→b, positive degrees turn the
way your fingers curl. For an axis in the model's plane: **positive degrees lift the paper to the left of
a→b, seen from +z, toward +z.** Checked with `turn`:

| Axis a→b | Positive degrees lift toward +z | Negative degrees lift toward +z |
| --- | --- | --- |
| +x | the paper at +y | the paper at −y |
| −x | the paper at −y | the paper at +y |
| +y | the paper at −x | the paper at +x |
| −y | the paper at +x | the paper at −x |

+z is toward the viewer only while the view is not turned over (`ry` 0, 360). Reversing a→b reverses
the sign. `hinge` works the sign out for you from a side point; `rot` does not.

The axis may leave the paper (give a z). `deg` is degrees, `'free'` (the solver finds it, see `pin`), or
a function of the step's progress, giving degrees, for motions worked out exactly. `free` and `sign` are
for `'free'` angles only (see `pin`). Snippet: `engine-rot.ts`.

**What a function passed to `rot` receives.** In a step with no free angle: plain progress, 0 to 1 across
the joint's own `at` window, and `o.ease` is ignored. Apply an ease inside the function:
`(d) => 180 * eases.inOut(d)`. In a step that has any `'free'` angle: the step's eased progress (its
`ease`, default `'fold'`), so do not ease it again. This is the one place it differs; every other angle
in this file is a number.

```ts
s.attach(s.select((f) => f.sheet[1] > 0.5), s.rot(...TOP, 180, { at: [0, 0.7] }));
s.attach(s.select((f) => f.sheet[1] < -0.5), s.rot(...BOTTOM, (d) => 180 * eases.inOut(d), { at: [0.3, 1] }));
```

The mistakes: a function left without an ease in a step with no free angle moves at a constant rate.
An eased function in a step with free angles is eased twice. A sign guessed instead of read off the
table sends the paper behind.

```ts
swing(pivot: P2, deg: number, o: { at?: [number, number]; ease?: EaseName } = {}): number
move(v: Vec3, o: { at?: [number, number]; ease?: EaseName } = {}): number
```

`swing` turns paper in its own plane about a point, counter-clockwise for positive degrees, seen from
+z. `move` slides paper by `v`. Both carry paper that is already folded: a hop, a turn on the table.
Snippet: `engine-move.ts`.

```ts
s.attach(s.select(), s.move([0, 0.3, 0], { ease: 'breathe' }));
s.attach(s.select(), s.swing([0, 0], 90, { ease: 'inOut' }));
```

The mistake: using `swing` to fold. Paper cannot turn in its own plane while it is joined to paper that
stays: the crease between them tears. A reverse fold, a point swung round, a wag, are all turns about
creases (`insideReverse`, `pull`, `hinge`). For the whole model's position, the step's `pose` is often
simpler than a joint.

## `attach` and the order of a chain

```ts
attach(faces: Face[], ...joints: number[]): void
```

Makes faces ride joints. List the face's own joint first, then the joint that carries it, then the
one that carries that, outward. Each call appends to the joints a face already rides in this step, and
`fold` attaches too, so a face that two folds in one step move rides the first fold, then the second.

Snippet: `engine-attach.ts`. The corner folds on the half while the half folds over:

```ts
const half = s.hinge(...MID, [0, 1], 1, 180);
const corner = s.hinge(...CORNER, [1, 1], -1, 180, { at: [0, 0.6] });
s.attach(s.select((f) => f.sheet[1] > 0 && !isCorner(f.sheet)), half);
s.attach(s.select((f) => isCorner(f.sheet)), corner, half);
```

The mistakes: the carrier listed first turns the corner about a line where the half used to be, and
the crease between them tears. Both joints' lines are given where the paper lies at the start of the
step, not where the carrier takes it. Joints that undo each other within a step are almost always a
line that ran into the wrong flap; the bench reports CANCEL unless a joint eases `'breathe'` or `'flap'`.

## Free angles, `pin` and the solver

```ts
pin(a: Face, b: Face, pt: P2): void
```

A compound fold (a square base, a petal fold) is a ring of parts where some angles follow from the
others. Give those joints `'free'`. `pin` names a sheet point that faces `a` and `b` share; the solver
finds the free angles that keep the point joined. It solves at 41 moments across the step, each from
the last answer, starting at 0. Joints with the same `o.free` index share one angle. Without `free`,
each `'free'` joint gets the next index, in the order the joints are made. Snippet: `engine-pin.ts`
(a square base, as in `crane.ts`):

```ts
const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
```

**The end of the step.** A flat landing is where the solver is least sure, and it can stop a few degrees
short of it. So at the end of the step every solved angle within 0.1 rad (5.7°) of a multiple of 90° is
put on it, if the pins hold there at least as well. Then any angle still within 0.001 rad of a multiple
of 90° is put on it too.

**Which way a free angle leaves flat paper: `sign`.** From flat paper a solved angle can often leave 0
more than one way, and the solver takes whichever it meets first. `sign: 1` or `sign: -1` says which: the
sign of the right-handed turn about a → b, read off the table under `rot`. While the angle is still at 0,
the solver looks for a way to leave 0 on that side. After that it keeps the angle on that side wherever
the pins allow. Joints that share a free index share its sign. Give a sign to the free angle that leads
the motion, the one whose way you can read off the diagram. From `test/solver.test.ts`, the squash of
`fold-squash-flap.ts` solved instead of worked out:

```ts
const jL = s.rot(FOLD, V, left);                                   // the left flap: scripted
const jP = s.rot(V, CENTRE, 'free', { sign: -1 });                 // the page lifts toward +z: negative about V → CENTRE
const jR = s.rot(EDGE, V, 'free');
```

What it refuses, word for word:

- `rot: sign is 1 or -1, the way the solved angle leaves 0 (got 2)`
- `rot: free angle 0 is given sign 1 on one joint and -1 on another. Joints that share a free index turn by the same angle: give them one sign, or turn one joint's axis round.`
- `rot: sign is for a solved angle ('free'). A turn you give goes the way its own sign says.`
- When the step is built: `step "Squash": free angle 0 is given sign 1, but it never leaves 0 that way. No motion the pins allow turns it that way: give the other sign, or check the pins and the turns you give.`

**Mirrored sides.** Two sides that mirror each other, each with its own free angles, can leave flat
different ways: in the collapse in `test/solver.test.ts` the two sides differ by more than 30°. Give them
one answer in either of two ways:

- One free index for both, with one side's axes turned round: `s.rot(b, V, 'free', { free: 0 })` on the
  left, `s.rot(V, b, 'free', { free: 0 })` on the right, and at most one sign for that index.
- Their own free indices, mirror-image axes (V → b on both sides), and on the left the opposite of each
  sign on the right: the mirror image of a turn θ is −θ. In the test, side σ (−1 left, 1 right) gives
  `{ sign: -σ }` to B and `{ sign: σ }` to C. One sign on one angle of each side is enough to pick the way.

**Two creases on one line.** Where two of the creases at a point lie on one line (every squash), a
solver driven by a turn about one of those two takes the plain fold on that line: the other two creases
stay at 0 and the flap never opens, wherever the pin is (`test/vertex.test.ts`). Give the free angle
that should lead a `sign`, as in the squash above, or drive a crease off that line, or use `vertex()`,
which needs no solver.

The mistakes: `pt` is a point on the flat sheet, not in the model. A free angle with no pin stays at 0.
Once a step has a free angle, every joint in it follows the step's `ease` and ignores its own `at` and
`ease`. The solver finds an answer, not the answer paper takes: render the step with `--strip` and look.
Where the relation has a closed form, a scripted `rot` is exact and cheaper: `vertex()` for four creases
at a point (see `lessons.md`).

## `layer`

```ts
layer(above: Face[] | Filter, below: Face[] | Filter): void
```

After each step the engine stacks overlapping faces by where the paper was just before it landed: 90%
of the way through the window of the joint that lands it last. So two hands in one step, at `[0, 0.7]` and
`[0.3, 1]`, stack the same as the same two folds in two steps: the later hand lands over the first. That
is right for plain folds. A face that ends the step exactly where it began (a flick out and back)
keeps the order it had against every other such face and every face that did not move. Where paper
lands in one plane together without passing through, or a packet turns inside out, the motion may not
decide; `layer` says which is on top wherever they overlap at the end. Two flaps folded in at once from
both sides that overlap when they land do not count: they pass through each other, and the check reports
THROUGH. A pair you force always holds, even where the motion orders the faces round it the other way.
Each argument is a list of faces, or a filter that picks from every face once the step's cuts are done.
Snippet: `engine-layer.ts`.

```ts
s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, at: [0, 0.6] });
s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1, at: [0.4, 1] });
s.layer((f) => f.sheet[0] < -0.4, (f) => f.sheet[0] > 0.4);   // the left flap over the right
```

The two hands in the snippet are staggered, so the left flap lands later and on top by itself: the call
writes that order down and changes nothing. Where `layer` decides is the two halves of a rabbit ear
lying down: they stand back to back and lie down together. Without its `layer` line, `engine-geometry.ts`
ends with the lower half of the ear on top; with it, the upper half, as on paper. whale.ts makes the same
call for its ear.
In `fold-waterbomb-base.ts` and `fold-squash.ts` the motion gives the same order with or without their
`layer` calls.

A filter says "everything except the tucked corner" in one line, and it still names the right paper
if a later fold in the same step cuts it. A list works too: `s.layer(left, right)` with the faces two
folds returned.

The mistakes: a forced order against the motion. It holds, and the check does not see it: with the
snippet's two windows swapped the right flap lands later, `layer` still puts the left one on top, and
the check passes. Use `layer` where the motion cannot tell, and `stack` the step to see the order you
got. Given lists, call `layer` after the last cut in the
step: faces cut after the call are new faces, and the order given for the old ones is lost. Filters do
not have that problem. A flap that tucks inside is `tuck`, not `fold` and `layer`.

## `pull`

```ts
pull(point: Face[], base: Face[], o: { pivot: P2; crease: number; turn: [number, number]; front: Filter; at?: [number, number]; ease?: EaseName }): Face[]
```

A point lying folded back along a model that is folded in half around it is pulled up and flattened
(a swan's neck). The crease at its base swings round, and a wedge of `base` folds over with it. Exact:
no crease opens. `pivot` is where the old crease meets the spine. `crease` is the old crease's
direction from the pivot, and `turn` is where the point lies now and where it ends, all in degrees from
+x toward +y. `front` picks the faces of the half nearer +z. Returns the faces it moved.
Snippet: `engine-pull.ts` (`swan.ts` does it twice).

```ts
s.pull(flat(inNeck), flat((f) => !inNeck(f)), { pivot: [0, 0], crease: 180, turn: [90, 20], front });
```

The mistake: a point that is not folded back, or a model not folded in half around it. That is a
different fold. Pass flat faces only.

## `insideReverse`

```ts
insideReverse(faces: Face[], crease: [P2, P2], o: { side: P2; spine: [P2, P2]; front: Filter; local?: boolean; at?: [number, number]; ease?: EaseName }): Face[]
```

An inside reverse fold, exact: the point turns inside out and ends between its own two sides. The
layers beside the crease spread open about a soft line and close again, so no crease opens. `faces` is
every layer the crease runs through. `side` is a point toward the tip. `spine` is two points on the
folded edge that joins the point's two sides. `front` picks the faces of the half nearer +z. `local`
keeps the spread in the point's own paper (below). Returns the faces of the point. Snippet:
`engine-insidereverse.ts` (`crane.ts` uses it for the neck, tail and head).

What it does, from `src/fold.ts`:

- **The crease is the whole line** through `crease[0]` and `crease[1]`, cut across every flat face in
  `faces`, like `fold`'s line. Every piece of `faces` on the tip's side of that line is the point and
  turns. So for a small point inside a bigger flap (a snout inside a neck), passing the flap's faces
  cuts and turns flap paper on the far side of the flap too, and the call may then throw "outside reverse
  fold" for a fold that is not one. That message says the crease was taken as the whole line, and when
  the pieces lie on both sides of the spine it names the largest piece on the wrong side, by its sheet
  and model position. Pass only the faces of the point itself: a `within()` of the paper the earlier
  folds made into that point, or a `where` on its sheet region.
- **Without `local`**, the soft line runs from where the crease meets the spine, square to the crease,
  on the side away from the tip, and every flat face of the whole model on that side lifts about it. In
  a strip the two halves of the body part along that line and close again by the end of the step. That
  is the spread working, not a fault, as long as the check passes and the end is right. The parrot's
  feet part this way while its beak folds.
- **With `local: true`**, only the point's own paper lifts: the faces passed that reach into the wedge
  between the soft line and the crease, and are joined to the point through paper inside it. Every other
  face stays still. The soft line starts square to the crease and turns toward it until no other face
  overlaps that paper (above or below it) or is joined to it inside the wedge. The faces that cross it are
  cut there, softly, and their parts beyond it stay still. So a flap lying against the head stops the
  spread at the flap, and so does the crease where the point's paper turns into other paper.
- **Which to use.** `local: true` whenever the rest of the model should stay still while the point
  folds: a neck, a head, a beak, a snout. The parrot's beak then folds with its feet and body still, and
  the seal's snout folds on the crease its diagram draws. Leave `local` out when the call throws with it
  and the point rises from inside the body, whose layers must open to let it out.

```ts
s.insideReverse(s.select((f) => f.flat), CREASE, { side: [0, 1], spine: SPINE, front });
```

With `local`, it throws when the soft line would have to come within 1° of ν, the angle between the spine
and the crease, to clear another face. The message names that face by its sheet and model position:

```
insideReverse: with local, the face at sheet (x, y), lying at (x, y), lies against | is joined to the paper
that has to spread, from A° off the crease, and the spread must reach past N° (the angle between the spine
and the crease) to let the point in, with 1° to spare.
```

It goes on `That face is not among the faces passed. Pass it if it is part of the point's own paper.` or
`That face is not joined to the point inside the spread, so it cannot lift with it.`, then `Or leave out
local, so that every layer in the way spreads.`

How far the paper lifts: with the soft line square to the crease and the point folded by a, the lift is
atan(sin a / tan κ), where κ = 90° − ν: nothing at the start, ν halfway, nothing at the end. A soft line
turned to γ from the crease lifts at most asin(sin ν / sin γ), more as the wedge narrows.

The mistakes: a spine that is not the true folded edge (find it with `dump`). It throws if the spine
runs parallel to the crease, and if the point would land outside its own sides: that is an outside
reverse fold, which the engine cannot do. A crease square to the spine throws too: the point would land
on its own spine.

## `reverse`: do not use it

```ts
reverse(faces: Face[], crease: [P2, P2], o: { side: P2; axis: [P2, P2]; front: Filter; kind: 'inside' | 'outside'; roll?: 'first' | 'last'; book?: boolean; at?: [number, number]; ease?: EaseName }): Face[]
```

The older, quick reverse fold. It gets the point to the right place by rolling and swinging it, and
its crease comes apart on the way, every time. The check reports TEAR on any step that uses it, with or
without `book`. No model uses it and there is no snippet. Use `insideReverse`. For an outside reverse
fold there is no exact motion yet: say so in the model's comment rather than fake it.

## `compile` and `colourDown`

```ts
compile(opts: { colourDown?: boolean; leftOut?: LeftOut } = {}): Folded
type LeftOut = Record<number, string>;
```

Ends the model and returns what the player needs. `colourDown: true` draws the side that starts toward
the viewer as the back (white) side, for diagrams that begin "white side up"; folds then bring the
colour out. Snippet: `engine-folder.ts`, `return F.compile({ colourDown: true });`.

`leftOut` names the diagram steps the model leaves out on purpose, by diagram number, each with the
reason: a pinch used only as a reference point, a step that writes on the paper, a last step that opens
the model into 3D, or a step the engine cannot do and every step after it.

```ts
return F.compile({ colourDown: true, leftOut: { 2: 'a pinch, used only as a reference point', 7: 'opens the cup into 3D' } });
```

`check` lists them under "Diagram steps left out on purpose", and `render --beside` shows each as a grey
"left out" cell where a missing step is a red "not in the model". A number that is both left out and
carried by a step is a LEFT OUT problem. The header comment still says which steps were left out and why.

The mistake: flipping every `toward` to fix a model that shows the wrong colour throughout. If the
diagram starts white side up, set `colourDown` instead.

## Geometry helpers

All exported from `'origami-loaders'`. Points are `P2 = [x, y]` and `Vec3 = [x, y, z]`; a `P2` given
where a `Vec3` is allowed has z = 0.

| Helper | Signature | For |
| --- | --- | --- |
| `side` | `(o: P2, a: P2, p: P2) => number` | Which side of the line o→a `p` is on: > 0 left, < 0 right (twice the triangle's signed area). Region tests. |
| `intersect` | `(a: P2, b: P2, c: P2, d: P2) => P2 \| undefined` | Where two lines cross; `undefined` if parallel. Where a fold line meets an edge. |
| `inside` | `(poly: readonly P2[], p: P2) => boolean` | Is `p` in the convex polygon or on its edge, whichever way it winds. A sheet region written as its corners. |
| `within` | `(faces: readonly Face[]) => Filter` | A filter for the paper those faces are made of, to keep for later steps (see `select` above). |
| `apply` | `(m: Mat, x: number, y: number, z: number) => Vec3` | Where a point goes under a transform. |
| `rotation` | `(p: Vec3, u: Vec3, angle: number) => Mat` | The transform of a turn about the axis through `p` along unit `u`. The angle is in **radians**. |
| `v3` | `(p: P2 \| Vec3) => Vec3` | A point with z, 0 if it had none. |
| `sub`, `dot`, `cross`, `unit` | `(p: Vec3, q: Vec3)` / `(p: Vec3)` | Vector arithmetic. `unit` of a zero vector gives NaN. |
| `turn` | `(from: P2 \| Vec3, to: P2 \| Vec3, deg: number, p: Vec3) => Vec3` | Where `p` goes when paper turns `deg` degrees (right-handed) about the crease from→to. |
| `angleAbout` | `(o: P2 \| Vec3, e: P2 \| Vec3, from: Vec3, to: Vec3, near?: number) => number` | Degrees to turn `from` about the crease o→e so it lands on (the direction of) `to`. Without `near`, between −180 and 180, so a turn that ends on half a turn can come back as either. With `near`, the turn within half a turn of `near`: pass the angle of the moment before, or the middle of the range the turn runs through (90 for a flap that turns from 0 to 180, which then ends at 180, never −180). |
| `track` | `(f: (t: number, x: number) => number, x0: number, o?: { samples?; window?; step?; ok? }) => (t: number) => number` | Follows a root of f(t, x) = 0 as t runs 0 to 1, from x0, for one-degree-of-freedom folds. Below the table. |
| `vertex` | `(V: P2, creases: [P2, P2, P2, P2]) => Vertex` | Four creases that meet at V and turn together: a squash, a pocket opened and flattened the other way, a flap swung down as an edge folds in, a collapse beside a flap folded earlier. `.turns(i, deg)` gives all four turns once crease i has turned `deg`; `.drive(i, (d) => deg)` gives four functions for `s.rot`. Exact, in closed form. Below the table. |
| `tabulate` | `(f: (u: number) => number, o?: { samples? }) => (u: number) => number` | Works an angle out at `samples` (181) moments, once, and reads it back with straight lines between them, moving each sample by whole turns so it is within half a turn of the one before. `s.rot` does not need that: it works its function out for every face at every frame, and a turn 360° on is the same turn. Use it when the angle is slow to work out, or when you do sums with it (half of it, a difference), where a 360° jump would show. Ease it yourself: `(d) => g(eases.inOut(d))`. Not needed with `vertex()`, which is exact at every moment. |

Snippets: `engine-geometry.ts` (a rabbit ear: `intersect`, `side`, `turn`, `v3`, `unit`, `track`),
`engine-angleabout.ts` (`angleAbout`, `apply`, `rotation`, `sub`, `dot`, `cross`), and
`fold-squash-flap.ts` and `fold-fish-base-folded.ts` (`vertex`).

```ts
const towardYou = (a: P2, b: P2, p: P2) => (turn(a, b, 10, v3(p))[2] > 0 ? 1 : -1);
const φ = track((u, x) => corner(u, x)[1], 0, { ok: (u, x) => corner(u, x)[2] >= -1e-9 });
const deg = angleAbout(A, B, corner, [foot[0], foot[1], reach]);
```

**How `track` finds its root.** At each of `samples` (181) values of t it scans `window` (30) either side
of the last root, `step` (0.25) apart, for a change of sign, and bisects it. Where there is none it looks
for a double root, where |f| dips to zero without f changing sign, as it does where a flap lands flat. Of
the roots found it keeps the one nearest the last that `ok` accepts. At t = 1, a root within 0.06° of a
multiple of 90° is put exactly on it when f is zero there too, so a tracked angle that lands flat ends
exactly flat: do not snap the last frame by hand. A root that truly ends at another angle is left there.
Where it finds no root it throws, when the model is built:

```
track: no root of f within 30 of 45 at t = 0.5056. The motion has no solution there: check f, or start it from another root.
```

With `ok` given, `that ok accepts` follows the t.

The mistakes: `rotation` takes radians while every other angle here is degrees. `track` follows the
nearest root; when two roots cross it can jump to the wrong branch, so give it `ok`, and check the
step at many moments with `render --strip`. From flat paper two roots often leave 0 together, and the
nearest is not always the one paper takes: the butterfly's first step 8 tracked the way where a strip
goes through a corner. For four creases at a point, use `vertex()` and choose the way.

### `vertex`: four creases about one point

`creases` is a point on each crease: any point on its line, on either side of V, in the model as it lies
flat at the start of the step. Use the same point in `s.rot`. Give them in the order the paper joins the
panels: from the panel S that stays, across `creases[0]` into A, across `creases[1]` into B, across
`creases[2]` into C, across `creases[3]` back into S. A panel may be several layers that stay shut, and
that includes a flap folded flat onto it in an earlier step. `t[k]` is the right-handed turn about
V → `creases[k]` of the panel after that crease, seen from the panel before it. With `t` from `turns` or
`drive`:

```ts
const t = vertex(V, [C0, C1, C2, C3]).drive(0, (d) => -180 * eases.inOut(d));
const jA = s.rot(V, C0, t[0]);  s.attach(A, jA);         // A hangs on S
const jB = s.rot(V, C1, t[1]);  s.attach(B, jB, jA);     // B rides on A
const jC = s.rot(C3, V, t[3]);  s.attach(C, jC);         // C hangs on S across the last crease, walked backwards
```

B and C meet on `creases[2]` and need no joint. B may ride on C instead of A:
`s.attach(B, s.rot(C2, V, t[2]), jC)`. `rot` does not cut: `s.split` along every crease the earlier folds
have not cut.
The functions `drive` gives are called like any function passed to `rot` (above): with plain progress in a
step with no free angle, so put the ease inside, `(d) => -180 * eases.inOut(d)`.

Creases across from each other always turn by the same amount. The driven turn comes back exactly as
given, and when it is ±180 every crease that turns is exactly ±180, so the step ends flat.

**The two ways.** From the start a vertex can fold two ways. In each, one pair of creases across from
each other turns further than the other pair at every moment. The third argument says which: `'ahead'`,
the two creases next to the driven one turn further than it; `'behind'`, less far. Left out, it is
`'ahead'` unless the driven crease cannot turn that way.

- **Two of the creases lie on one line** (a flap's crease over the crease under it: every squash and
  pocket round 2 met). Then one of the two ways is a plain fold on that line: the panels either side
  of it turn as one and the other two creases stay shut. Left out, the third argument never gives it,
  whichever crease you drive, and every crease gives the same squash. So leave it out: there is one way.
  Asked for, the other way is that plain fold (driving a crease on the line) or a throw (driving one off it).
- **No two creases lie on one line** (the folded fish base's edge-in, the windmill base's corners, the
  butterfly's step 8). Both ways are real. Driven all the way they put every panel in the same place, but
  they differ on the way there: in what passes what, and in which layer ends on top. The default depends
  on which crease you drive. Leave the argument out, run the check and strip the step, and if either
  shows paper through paper, pass the other one. In `fold-fish-base-folded.ts` the default is right and
  `'behind'` gives THROUGH at 2% of the step, on both edge-in steps: the ear's lower half turns past flat
  about its crease from V into the paper beside it (`face 10 turns past flat into face 9, about crease
  19, ...`). In `fold-windmill-base.ts` the
  default is right too; `'behind'` gives THROUGH at 2% of each end's step, where the corner of the flap
  turns past flat into the end strip it is joined to (`face 4 turns past flat into face 5, about crease
  9, ...`).

If the check reports THROUGH or ORDER mid-step, try the other sign of the driven turn first. The other
way is the next thing to try only where no two creases lie on one line.

It throws, naming the vertex: when a crease's point is V itself; when two creases next to each other lie
on one line; when, opened out, a corner would be wider than 180°, or corners across from each other do
not add up to 180° (the message lists the four corners); when the four lie on two crossing lines, a
reverse fold's own creases (the message says to use `insideReverse`); when `'ahead'` is asked of a crease
that would stay shut that way; for a crease index other than 0 to 3; and for `others` other than
`'ahead'` or `'behind'`.

How it is worked out, and the proof, are in `src/models/kinematics.ts` and `test/vertex.test.ts`.

## Eases

`eases` maps each `EaseName` to a function from 0..1. Joints and steps take the name.

| Name | Shape | Use |
| --- | --- | --- |
| `fold` | crisp lift, fast swing, soft landing | the default for folds |
| `inOut` | slow at both ends; 0.52 of the way at half time, not 0.5 | turning the paper over, collapses, unfolding |
| `out` | quick start, long settle | intros |
| `in` | slow start, quick exit | outros |
| `linear` | constant | steps driven by `path` |
| `drop` | lands with a small bounce | a sheet set down |
| `breathe` | 0 → 1 → 0, to one side only | a wag or hop that returns; a flap that lies on paper |
| `flap` | two beats to both sides of rest (down to -0.78), fading, ends at 0 | wings with nothing lying against them |

The mistakes: `breathe` and `flap` end where they began, so a joint with either one leaves no change
after the step. Use them only for motion that returns. `flap` goes negative, so a wing that lies flat
on the body is carried through the body on every down beat (the check reports THROUGH): use
`breathe`, turning away from the paper it lies on. Faces that end a step where they began keep the
layer order they had. No ease is exactly half way at half time (`inOut` 0.52, `fold` 0.60), so one
motion split over two steps cannot assume the paper is half way where the first step ends: compute
the angle with `eases.inOut(0.5)`, or keep the motion in one step.

## `registerModel`

```ts
registerModel(name: string, build: ModelBuilder): void
```

Gives a model a name, so `<origami-loader model="napkin">` plays it. `ModelBuilder` is `() => Folded`.
The builder runs once, the first time a loader asks for the name. Registering a name again replaces it.
Snippet: `engine-register.ts`, `registerModel('napkin', buildNapkin);`.

The mistake: registering after the loader is on the page. It looks the name up when it connects and
when its `model` attribute changes; an unknown name logs a warning and draws nothing. Register first,
or set the attribute again afterwards.
