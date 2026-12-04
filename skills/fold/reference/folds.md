# The vocabulary of folds

Each fold a diagram can ask for, and how to write it for this engine. Every entry says what the diagram
draws or says, what the paper does, the lines of code that matter, the snippet that holds the whole model,
the finished example that uses it, and the mistake people make with it.

Every snippet is a complete model in `snippets/` that passes `node scripts/fold.mjs check`. Copy the
snippet, not the lines shown here: the lines leave out the intro and outro steps and the constants.
Render a snippet before you copy it (`render <file> --out /tmp/<dir>`), so you know what it does.

The calls themselves are in `engine.md`. The diagram symbols are in `diagrams.md`. What each bench
problem means is in `bench.md`. This page assumes you have read `lessons.md`.

## Two things to settle before any fold

**Which side faces you.** `toward: 1` turns paper toward +z, `toward: -1` toward −z. A valley fold
comes toward the viewer. So when the view is not turned over (`ry` 0, or 360), a valley fold is
`toward: 1`. When the view is turned over (`ry` 180, or 540), a valley fold is `toward: -1`. Write a
comment in each model saying which side faces you, because every `toward` depends on it.

**Which side shows colour.** A diagram that starts "white side up" wants `compile({ colourDown: true })`.
Then the side facing you at the start is drawn white and folds bring the colour out. Do not fix a wrong
colour by flipping every `toward`: that turns every valley into a mountain.

| Technique | Snippet | Finished example |
| --- | --- | --- |
| Valley fold | `fold-valley.ts` | every model |
| Mountain fold | `fold-mountain.ts` | heart.ts, boat.ts |
| Fold and unfold (crease) | `fold-crease.ts` | crane.ts, plane.ts, frog.ts |
| Turn over | `fold-turn-over.ts` | crane.ts, swan.ts, whale.ts |
| Rotate the view | `fold-rotate.ts` | plane.ts, whale.ts, swan.ts |
| Fold in half | `fold-in-half.ts` | boat.ts, plane.ts, whale.ts |
| Kite fold | `fold-kite.ts` | swan.ts, whale.ts |
| Cupboard fold | `fold-cupboard.ts` | frog.ts (over two layers) |
| Blintz | `fold-blintz.ts` | envelope.ts |
| Pleat | `fold-pleat.ts`, `fold-split.ts` | pleat.ts, frog.ts (the spring) |
| Tuck inside | `fold-tuck.ts` | `walkthrough-cat-face.ts` (the last corner) |
| One flap of a stack | `fold-where.ts` | plane.ts, crane.ts |
| Two matching folds, staggered | `fold-cupboard.ts`, `bench-two-hands.ts` | nearly every model |
| Carry the layers joined behind | `fold-carry.ts` | fox.ts, frog.ts |
| Cut before folding | `fold-split.ts` | frog.ts, pleat.ts, whale.ts |
| Preliminary (square) base | `fold-preliminary-base.ts` | crane.ts |
| Waterbomb base | `fold-waterbomb-base.ts` | frog.ts |
| Fish base, rabbit ear | `fold-fish-base.ts` | whale.ts |
| Bird base, petal fold | `fold-petal.ts` | crane.ts |
| Squash fold | `fold-squash.ts` | frog.ts |
| Pull | `fold-pull.ts` | swan.ts |
| Inside reverse fold | `fold-inside-reverse.ts` | crane.ts |
| Mountain fold of a model folded in half | `fold-mountain-in-half.ts` | whale.ts, boat.ts |
| A part that flaps or flicks | `fold-flick.ts` | whale.ts, fox.ts, crane.ts |
| Opening wings | `fold-wings.ts` | plane.ts, crane.ts |

## Plain folds

A plain fold turns one part of the paper 180° about one straight line. `s.fold` does it: it cuts every
selected flat face along the whole line through `a` and `b`, and turns the faces on `side`'s side.

### Valley fold

**Diagram:** a dashed line, and a curved arrow with a solid head showing where the paper goes. Text: "fold".
**Paper:** the part on the arrow's side comes up toward you and lands flat on the rest. The crease sinks.

```ts
s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: 1 });   // seen from +z: toward you is +1
```

Snippet: `fold-valley.ts`. `side` is any point on the part that moves, not on the line.

**Mistake:** reading the diagram's picture as model space after the view has turned over. After
`ry: 180`, model +x is on the left of the screen. Mirror what you see before you write a point.

### Mountain fold

**Diagram:** a line of dashes and dots, and an arrow with a hollow or half head going behind. Text:
"mountain fold", "fold behind".
**Paper:** the part goes away from you, behind. The crease stands up as a ridge.

```ts
s.fold([-1, -0.5], [1, -0.5], { side: [0, -1], toward: -1 });  // same line, the other direction
```

Snippet: `fold-mountain.ts`. Finished: heart.ts ("Fold the corners behind").

**Mistake:** turning the paper over, valley folding, and turning back. That is two extra steps the
diagram does not show. A mountain fold is one `fold` with the other `toward`.

### Fold and unfold (a crease)

**Diagram:** an arrow with a head at each end, or "fold and unfold", "crease", "pinch". The next picture
shows the paper flat with a thin line on it.
**Paper:** folds, then goes back. The crease stays, and later folds use it.

```ts
let moved: Face[] = [];
F.step({ diagram: 2, label: 'Fold in half diagonally', duration: 0.7 }, (s) => {
  moved = s.fold(A, B, { side: SIDE, toward: 1, at: [0.06, 1] });
});
F.step({ diagram: 2, label: 'Unfold', duration: 0.42, ease: 'inOut' }, (s) => {
  s.attach(moved, s.hinge(A, B, SIDE, -1, 180, { ease: 'inOut' }));
});
```

Snippet: `fold-crease.ts`. Unfold with a hinge on the same line, the same side point and the opposite
`toward`. The faces stay cut along the line, which is what a later collapse needs (see the bases below).

**Mistakes:** unfolding with a second `s.fold`. After the first fold every layer lies on the far side of
the line: a fold with the same `side` finds nothing to move (IDLE), and one with the other `side` turns
both layers over together. And keeping `moved` across a
step that cuts it: the face objects go stale (`lessons.md`). A pinch is not a motion: compute the point it
marks and leave the step out.

### Turn the paper over

**Diagram:** an arrow that loops round on itself. Text: "turn over".
**Paper:** the whole model flips left to right. Nothing folds.

```ts
F.step({ diagram: 3, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });
// Seen from -z now: toward you is toward: -1. Model +x is on the left of the screen.
F.step({ diagram: 4, label: 'Fold the top edge down', duration: 0.8 }, (s) => {
  s.fold([-1, 0.5], [1, 0.5], { side: [0, 1], toward: -1 });
});
```

Snippet: `fold-turn-over.ts`. `arc: { tz: 0.3 }` lifts the paper on the way so it clears the table.

**Mistakes:** `pose` values are targets, not increments. A second turn over is `ry: 360`, a third
`ry: 540`. Writing `ry: 180` again does nothing. And forgetting that `toward` swaps after the turn.

### Rotate the view

**Diagram:** two curved arrows in a circle, maybe "90°" or "1/4". Text: "rotate".
**Paper:** the model turns on the table. Nothing folds.

```ts
F.step({ diagram: 3, label: 'Rotate', duration: 0.7, ease: 'inOut', pose: { rz: 90, s: 1.3, tx: 0.3 } });
// Still model space: model +x points up the screen now, and +y to the left.
F.step({ diagram: 4, label: 'Fold the corner down', duration: 0.8 }, (s) => {
  s.fold([0.5, 1], [1, 0.5], { side: [1, 1], toward: 1 });
});
```

Snippet: `fold-rotate.ts`. Positive `rz` turns counter-clockwise on screen.

**Mistake:** rewriting fold lines in screen terms after the turn. Lines, `side` points and axes are always
model space. Work out which model point sits where on screen, and write the model point.

### Fold in half

**Diagram:** a valley line through the middle; "fold in half", "fold corner to corner" (a triangle),
"book fold" (edge to edge, a rectangle).
**Paper:** one half lands on the other.

```ts
s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });       // a diamond: bottom corner onto the top
```

Snippet: `fold-in-half.ts` (corner to corner, then in half again). Finished: boat.ts, plane.ts, whale.ts.
The line runs through the middle of the paper, so no `where` is needed: every layer folds.

**Mistake:** not noting which half is now in front. That half is the "front" layer every later `where`,
`front` filter and reverse fold depends on. Write it in a comment: "the sheet's left half is nearer you".

### Kite fold (two edges to the centre line)

**Diagram:** two valley lines from one corner, each edge folded to the centre crease.
**Paper:** both edges meet on the centre line. The square becomes a kite.

```ts
// Each crease leaves the bottom corner 22.5° off the centre line: it halves the 45° between edge and centre.
s.fold(B, along(22.5, -1), { side: [-1, 0], toward: -1, at: [0, 0.7] });
s.fold(B, along(22.5, 1), { side: [1, 0], toward: -1, at: [0.3, 1] });
```

Snippet: `fold-kite.ts` (`along()` gives a far point on the line at that angle). The view is turned over
(`ry: 180`), so toward you is `-1`. Finished: swan.ts, whale.ts; plane.ts folds the same way on a rectangle.

**Mistake:** drawing the crease from the corner to the middle of the far edge. That line is 26.6° off the
centre, not 22.5°, and the edge misses the centre line. Compute the angle from what must land where.

### Cupboard fold

**Diagram:** two opposite edges fold to the centre line, like two doors closing.
**Paper:** each edge meets the centre. Each crease is halfway between its edge and the centre line.

```ts
s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
```

Snippet: `fold-cupboard.ts` (white side up, so `colourDown`). Finished: frog.ts and `fold-squash.ts` fold
a cupboard over two layers.

**Mistake:** on a stack, the line also cuts every layer behind. That is right when the diagram folds the
whole thickness. When it folds only the top layer, add a `where` (below).

### Blintz (four corners to the centre)

**Diagram:** four valley lines making a square, four arrows to the middle.
**Paper:** each corner lands on the centre. Each crease joins the midpoints of the two edges beside it.

```ts
s.fold(line[0], line[1], { side: corner, toward: 1, at: i ? [0.3, 1] : [0, 0.7] });  // two opposite corners per step
```

Snippet: `fold-blintz.ts`. Finished: envelope.ts, one corner per step.

**Mistake:** a line that misses a midpoint. The corner then misses the centre and the flaps overlap or
gap. Check: the corner's mirror image across your line must be the centre point.

### Pleat

**Diagram:** a valley line and a mountain line side by side, often a zigzag arrow. Text: "pleat",
"fold up, then fold back down".
**Paper:** a strip turns over, and the paper beyond it steps back the same way up as before.

The diagram's way, two plain folds (snippet `fold-pleat.ts`):

```ts
s.fold([-1, VALLEY], [1, VALLEY], { side: [0, -1], toward: 1 });
// next step: the flap lies over y from VALLEY up to 2·VALLEY + 1 now
const back = 2 * VALLEY - MOUNTAIN;
s.fold([-1, back], [1, back], { where: (f) => f.sheet[1] < VALLEY, side: [0, 0.5], toward: 1 });
```

The second line is given where the flap lies now (`back`), not where the crease is on the sheet
(`MOUNTAIN`). The `where` keeps the fold to the flap; without it the line also folds the layer under it.
In one motion, the way pleat.ts does it, see "Cut before folding" below.

**Mistake:** writing the mountain crease at its sheet position. After the first fold that part of the
paper lies mirrored across the first crease.

### Tuck

**Diagram:** a fold arrow whose head goes in under a layer, often drawn dashed where it is hidden.
Text: "tuck inside", "tuck the flap into the pocket", "fold up and tuck in".
**Paper:** the flap comes up toward you like any fold, then slides in under the front layer of a
pocket. From the moment it passes the crease, that front layer hides it wherever it covers it.

```ts
const isPocket: Filter = (f) => f.sheet[1] < POCKET;   // the strip folded up first: the pocket's front
s.tuck([-1, TOP], [1, TOP], { side: [0, 1], toward: 1, under: isPocket });
```

Snippet: `fold-tuck.ts` (a strip folded up makes the pocket, the top folds down into it). Finished:
`walkthrough-cat-face.ts` (the last corner goes under the white muzzle). `tuck` takes every option
`fold` takes, plus `under`: the faces the flap goes in beneath. It sets the final order too, so there
is no `s.layer` to add.

Find the pocket before you write the step. `stack` at a point where the flap will land: the pocket's
front is the layer between the flap and you. A pocket's mouth is a raw edge or an open fold; the flap
goes in there.

**Mistakes:** a plain `fold` and `s.layer`. The picture is painted in true 3D, so for the second half of
the step the flap is drawn over the pocket's front, then jumps behind it as the step ends. And `under`
naming the paper behind the pocket as well: the flap is then hidden under paper it lies in front of.

## Folding part of a stack

### Folding one flap (the `where` filter)

**Diagram:** "fold the top flap", "front layer only", "repeat behind", or an arrow that touches one layer.
**Paper:** one layer moves; the layers behind stay.

Name the flap by where its paper came from on the flat sheet. `f.sheet` never changes, however the paper
moves, so a filter on it names the same paper in every step.

```ts
const front: Filter = (f) => f.sheet[1] < 0;   // after folding the bottom up, the bottom half is in front
const back: Filter = (f) => f.sheet[1] > 0;
s.fold([-1, 0.4], [-0.4, 1], { where: front, side: [-1, 1], toward: 1, at: [0, 0.7] });
s.fold([-1, 0.4], [-0.4, 1], { where: back, side: [-1, 1], toward: -1, at: [0.3, 1] });
```

Snippet: `fold-where.ts` (one corner line, the front flap toward you, the back flap away: "repeat
behind"). Finished: plane.ts ("Fold the wings down"), crane.ts (the kite folds on one flap of the base).

For a model with many parts, write one function from a sheet point to a name and filter on it:
`sector()` in frog.ts, `region()` in whale.ts. To remember "everything this fold moved" past later cuts,
keep the faces' sheet polygons: `within()` in `fold-pull.ts` and swan.ts.

**Mistakes:** filtering on `f.model`. It is where the face lies now, and it changes with every fold. And
no `where` at all: the line runs on through every layer on that side.

### Two matching folds in one step, staggered

**Diagram:** two arrows mirrored left and right, in one step. Often "fold both sides in".
**Paper:** two hands fold them, one a moment behind the other.

```ts
s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
```

Snippets: `fold-cupboard.ts`, `fold-kite.ts`, `bench-two-hands.ts`. Both lines are given where the paper
lies at the start of the step.

**Mistake:** both on `[0, 1]`. If the flaps overlap when they land, they pass through each other on the
way down and the check reports ORDER (`bench-two-hands.ts` shows the fix: the first lands before the
second passes over it). If they do not overlap, `[0, 1]` for both works but looks like a machine.

### A fold that must carry the layers joined behind it

**Diagram:** a fold on a flap that is two layers thick, joined along an edge the new line crosses. The
diagram draws one fold; real paper folds both layers, because they are one sheet.
**Paper:** both layers turn together.

```ts
const leftQ = (p: P2) => p[0] < -Math.abs(p[1]);   // the whole left quarter of the sheet: both layers
s.fold(...earLine(-1), { where: (f) => leftQ(f.sheet), side: BOTTOM, toward: -1, at: [0, 0.7] });
s.fold(...earLine(1), { where: (f) => rightQ(f.sheet), side: BOTTOM, toward: -1, at: [0.3, 1] });
```

Snippet: `fold-carry.ts` (the fox's ears). The two ear lines cross in the middle, so each needs a `where`
to stay on its side, and that `where` must take both layers of the ear.

**Mistake:** a `where` that takes only the front layer (`leftQ(f.sheet) && f.sheet[1] < 0`). The check
reports TEAR on the crease between the two layers, and names the two sheet points it joins. Add the
missing part to `where`.

### Cut before folding (`split`)

`s.fold` cuts the faces it selects. `s.hinge`, `s.rot` and `s.attach` cut nothing: they move whole faces.
So a step that builds its own joints first cuts the paper along every crease it will turn about, with
`s.split(faces, a, b)`, which cuts and moves nothing.

```ts
s.split(s.select(), ...UPPER);
s.split(s.select(), ...LOWER);
const strip = s.select((f) => f.sheet[1] < -0.2 && f.sheet[1] > -0.5);
const below = s.select((f) => f.sheet[1] < -0.5);
const valley = s.hinge(...UPPER, [0, -1], 1, 180, { ease: 'inOut' });
const mountain = s.hinge(...LOWER, [0, -1], -1, 180, { ease: 'inOut' });
s.attach(strip, valley);
s.attach(below, mountain, valley);   // own joint first, then the one that carries it
```

Snippet: `fold-split.ts` (a pleat in one motion). Finished: pleat.ts; the collapse steps of whale.ts and
frog.ts split first for the same reason.

The second use: a `where` tests each face by its centre, so a face that runs across the fold line and
whose centre is outside your `where` is not cut, and its part on the moving side stays behind. frog.ts
("Fold the back legs up") splits the whole model along the line first, `s.split(s.select(), [-1, 0], [1, 0])`,
so each piece is judged alone, then folds with `where: isBody`.

**Mistakes:** forgetting the split, so the hinge carries whole faces that reach past the crease (TEAR).
And a split that runs on past where the real crease stops: it leaves a mark the paper does not have.

## Bases

A base is a collapse: several parts turn about several creases at once. If each part runs 0 to 180° on
its own, the creases between them open (TEAR part way through). Each base below drives one angle and
derives the others so that no crease opens at any moment. The method is in `lessons.md` ("Folds that move
several creases at once"). Precrease every line first with fold and unfold: the precreases cut the faces
the collapse moves.

### Preliminary (square) base

**Diagram:** crease both diagonals as valleys and both middle lines as mountains (or turn over and valley
them), then "collapse": the four corners come down together to the bottom.
**Paper:** a small square, closed point at the top, two flaps each side.

The sheet is eight triangles round the centre. One quarter stays put. Each next triangle round the ring
rides on the one before. The two diagonals that fold turn by a `'free'` angle, and `pin` keeps the corner
(1, 0) one point on the two triangles that meet there. The engine solves the free angle at each moment.

```ts
const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
```

Snippet: `fold-preliminary-base.ts`. Finished: crane.ts, which turns the paper over to valley the middle
lines; the snippet mountain folds them instead (`toward: -1`), which makes the same creases.

**Mistakes:** a free angle with no `pin` stays at 0. And in a step with a free angle every joint follows
the step's `ease` and ignores its own `at` and `ease` (`engine.md`).

### Waterbomb base

**Diagram:** crease both diagonals as valleys and the middle line as a mountain, then push the sides in.
**Paper:** a triangle, point at the top, two flaps each side.

The two side triangles turn in by θ. The top triangle comes down by γ = 2·atan(tan(θ/2) / √2), the angle at
which its corner stays on the side triangles' corner. The upper halves of the side triangles ride on the
lower halves and turn by whatever puts their corner where the top triangle brought it (`angleAbout`).

```ts
const γ = (d: number) => { const t = θ(d); return t >= 180 - 1e-9 ? 180 : (2 * Math.atan(Math.tan(((t / 2) * Math.PI) / 180) / Math.SQRT2) * 180) / Math.PI; };
s.attach(q('upL'), upL, lowL);
s.attach(q('top'), top);
s.layer(q('top'), [...q('upL'), ...q('upR')]);   // four layers land at once: say the order
```

Snippet: `fold-waterbomb-base.ts`. Finished: frog.ts (on the top square of a 1 : 2 sheet).

**Mistake:** leaving out the `s.layer` calls. Four layers land in one plane at the same moment and nothing
in the motion says which is on top.

### Fish base and rabbit ear

**Diagram:** crease a kite from one corner and from the opposite corner, then "fold all four edges in": at
each side corner a point stands up and is folded to one side. Text: "rabbit ear".
**Paper:** the paper between two kite creases has nowhere to go, so it pinches up into a standing point.

Each kite flap turns in by θ about its kite crease. Each half of the ear rides on its kite flap and turns
about the ear's base crease by φ. φ has no closed form: `track()` follows the root that keeps the ear's
spine on the centre line, on the viewer's side.

```ts
const spine = (u: number, φ: number) => turn(V(σ), kite, s * 180 * u, turn(V(σ), q, φ, v3(corner(σ))));
const φ = track((u, x) => spine(u, x)[1], 0, { ok: (u, x) => spine(u, x)[2] <= 1e-9 });
s.attach(mine(up ? 'upEar' : 'lowEar'), ear, main);
```

Snippet: `fold-fish-base.ts`. The collapse ends with the ears standing (the check notes TILT, which is right
here). The next step lays them down a quarter turn and says with `s.layer` which half ends on top.
Finished: whale.ts.

**Mistake:** building the ear as two plain folds. The ear's halves are joined along its spine and must meet
back to back at every moment, which two independent folds cannot do.

### Bird base and petal fold

**Diagram:** on a preliminary base, fold the lower edges of the front flap to the centre and the top
triangle down, unfold all three, then "lift the bottom point up": the sides come in on the kite creases.
**Paper:** the front flap becomes a long diamond. Repeat behind for the full bird base.

Five parts move about three creases. The middle of the front layer turns up 180° on a plain hinge. The side
parts ride on it and turn about the kite creases by free angles. The layer underneath turns about the same
creases by its own free angles. Two pins hold the base's outer corners together.

```ts
const jh = s.hinge(XL, XR, B0, 1);
const jsR = s.rot(B0, XR, 'free'), jsL = s.rot(B0, XL, 'free');
const jiR = s.rot(B0, XR, 'free'), jiL = s.rot(B0, XL, 'free');
s.attach(SR, jsR, jh);
s.attach(IR, jiR);
s.pin(withVertex(SR, [0, 1]), withVertex(IR, [0, 1]), [0, 1]);
```

Snippet: `fold-petal.ts` (it starts with the preliminary base unchanged). Finished: crane.ts, front and back.

**Mistake:** the solver finds an answer, not always the one paper takes. Render the step with
`--strip "Petal"` and look: the sides should come in smoothly and meet on the centre line.

## Compound folds

### Squash fold

**Diagram:** "squash", "open and squash", a push arrow into a flap.
**Paper:** a flap is lifted, its layers open, and it is pressed flat so its spine lands on the line below.

In the snippet (the frog's back legs), the bottom of the model folds up while each side flap opens out
sideways. Each flap is three triangles about two creases from P. The middle triangle turns about P→H by β,
solved in closed form so the rising hinge stays 45° from its edge. The lower triangle rides on the rising
bottom and turns by whatever brings its far corner onto the middle triangle's.

```ts
s.split(s.select(flap), [σ * 0.25, -0.25], H);           // rot does not cut: split every crease first
s.attach(q(σ, 'middle'), s.rot(k.P, H, k.mid));
s.attach(q(σ, 'lower'), s.rot(k.P, k.hinge, k.low), rise);
```

Snippet: `fold-squash.ts`. Finished: frog.ts `squash()`. There is no general squash call: each squash is
worked out for its own geometry, with the same method.

**Mistake:** turning the flap in its own plane (`swing`) to get it to the end position. Paper cannot do
that while joined to paper that stays: the crease tears. Render `--strip`: mid-step the flap must open.

### Pull

**Diagram:** a hollow arrow that starts on the paper and points away; "pull the neck up and flatten".
The point was folded back over the body earlier, and the model was folded in half round it.
**Paper:** the point swings up and the crease at its base moves round. A wedge of body paper folds over.

```ts
s.pull(flat(s, inNeck), flat(s, (f) => !inNeck(f)), { pivot: [0, 0], crease: 180, turn: [90, NECK_DIR], front });
```

Snippet: `fold-pull.ts`. `pivot` is where the old crease meets the spine; `crease` is the old crease's
direction; `turn` is where the point lies now and where it ends, all in degrees from +x toward +y.
Finished: swan.ts (neck and head).

**Mistake:** building it as a reverse fold. A reverse fold turns a point inside out; a pull does not.
Check the diagram's arrow: push for a reverse fold, pull for a pull (`diagrams.md`).

### Inside reverse fold

**Diagram:** "inside reverse fold", "reverse fold", a push arrow at the spine, a mountain line on the near
layer and a valley line (x-ray) on the far one.
**Paper:** on a model folded in half, the point turns inside out between its own two layers. Its spine
breaks in two and the point ends pointing the other way.

```ts
const V: P2 = [0, -0.3];                                   // where the crease meets the spine
const A = (-60 * Math.PI) / 180;                           // the point ends at 2·(-60°) - (-90°) = -30°
const CREASE: [P2, P2] = [V, [V[0] + Math.cos(A), V[1] + Math.sin(A)]];
s.insideReverse(s.select((f) => f.flat), CREASE, { side: B, spine: SPINE, front });
```

Snippet: `fold-inside-reverse.ts` (a kite folded in half, the narrow point reversed up into a neck).
Finished: crane.ts (neck, tail, and the head with `local: true`).

The crease halves the angle between where the point lies and where it should end. `spine` is the folded
edge that joins the point's two sides; on a kite folded in half it is the centre line. `front` names the
half nearer +z. Work it out from the fold in half: in the snippet the left half came toward the viewer
(−z), so the half nearer +z is the right half of the sheet.

**Mistakes:** a spine that is not the true folded edge (find it with `dump`). Faking it with a swing or a
roll, or with `reverse()`: all tear. And trusting the check about `front`: flipping it in the snippet
changed nothing the check or `stack` showed, so work it out, do not test it.

## Folds on a model folded in half

### Mountain fold of a model folded in half

**Diagram:** a mountain line across a model that is folded in half, an arrow going behind. Often for a
tail or a tip that stands up past the back.
**Paper:** both layers go behind together, as one. It is a plain fold, not a reverse fold.

```ts
const a = (((270 + TIP_DIR) / 2) * Math.PI) / 180;   // the crease halves "lies now" (270°) and "ends" (TIP_DIR)
const CREASE: [P2, P2] = [[0, TIP_AT], [Math.cos(a), TIP_AT + Math.sin(a)]];
s.fold(...CREASE, { side: [0, -1], toward: -1 });     // no where: both layers, they are one sheet
```

Snippet: `fold-mountain-in-half.ts`. Finished: whale.ts ("Fold the tail up"), boat.ts.

**Mistakes:** an inside reverse fold where the diagram says "mountain fold": the reverse fold puts the
point between the layers, and this puts it behind both. And a `where` that takes one layer: the folded
edge between them tears. Check that the line crosses only the point: it runs through the whole model,
and a crease that reaches the far edge folds half the body too.

### A finished part that flaps or flicks

**Diagram:** none. This is the model's own show after the last fold (a tail flick, ears twitching, wings
beating).
**Paper:** the part opens a little about its own crease and closes again.

```ts
tip = s.fold(...CREASE, { side: [0, -1], toward: -1 });                       // keep what the fold moved
// later step, no fold or split in between:
s.attach(tip, s.hinge(...CREASE, [0, -1], 1, FLICK, { ease: 'breathe' }));    // out and back once
s.attach(tip, s.hinge(...CREASE, [0, -1], 1, FLICK, { ease: 'flap' }));       // two beats each way
```

Snippet: `fold-flick.ts`. Finished: whale.ts (tail), fox.ts (ears), crane.ts (wings in the outro).
`toward` is the opposite of the fold's, so the part opens. 20° to 30° reads as life.

**Mistakes:** a swing in the plane: it tears. An ease that does not come back (`fold`, `inOut`): the part
stays open and the next loop starts wrong. And face objects kept across a later cut: keep the sheet
polygons instead.

### Opening wings

**Diagram:** "open the wings", "spread the wings", the last picture seen from a new angle.
**Paper:** each wing fold is partly undone, until the wings stand out from the body.

```ts
front = s.fold(...WING, { where: (f) => f.sheet[0] < 0, side: OUT, toward: 1, at: [0, 0.65] });
back = s.fold(...WING, { where: (f) => f.sheet[0] > 0, side: OUT, toward: -1, at: [0.35, 1] });
// next step:
s.attach(front, s.hinge(...WING, OUT, -1, 90, { ease: 'inOut' }));
s.attach(back, s.hinge(...WING, OUT, 1, 90, { ease: 'inOut' }));
```

Snippet: `fold-wings.ts`. The step's pose turns the view (`ry: 90`) to look down on the wings. Finished:
plane.ts (82°), crane.ts (95°).

**Mistakes:** the same `toward` as the wing fold: each wing swings on through the body and comes out the
other side, white side up. The check passes this; only the picture shows it, so render it. And a
plain `fold` after the wings open: they are tilted, and `fold` skips faces that are not flat. Open the
wings in the last folding step.

## What cannot be done yet

Say so in the model's header comment, and pick a traditional model that avoids it, rather than fake it.

- **Outside reverse fold from a straight point.** The point would wrap round the outside of its layers.
  `insideReverse` throws when the point would land outside its own sides. `reverse(..., { kind: 'outside' })`
  exists, but its crease opens on the way, every time.
- **Crimps.** There is no crimp call. A crimp is two reverse folds side by side, and one of them is
  usually an outside reverse fold, so it cannot be built from `insideReverse` either.
- **Sinks** (open or closed). A point pushed down into the model, inside out. No call, no method yet.
- **Inflating, curving, shaping.** The engine hinges flat faces. Every step must end flat, except a final
  pose that opens hinges (the wings above). A `soft` split stands in for one flex, not for a curve.
- **A general squash, rabbit ear or petal fold.** There is no call for any of them. The snippets show one
  worked case each; a new geometry needs its own angles, by the same method.
