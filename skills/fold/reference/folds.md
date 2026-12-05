# The vocabulary of folds

Each fold a diagram can ask for, and how to write it for this engine. Every entry says what the diagram
draws or says, what the paper does, the lines of code that matter, the snippet that holds the whole model,
the finished example that uses it, and the mistake people make with it.

Every snippet is a complete model in `snippets/` that passes `node scripts/fold.mjs check`. Copy the
snippet, not the lines shown here: the lines leave out the sheet, the intro and outro steps and the
constants. Render a snippet before you copy it (`render <file> --out /tmp/<dir>`), so you know what it
does. The finished examples are in `examples/`.

The calls themselves are in `engine.md`. The diagram symbols are in `diagrams.md`. What each bench
problem means is in `bench.md`. Poses, turning the view and the model's show are in `view.md`. This page
assumes you have read `lessons.md`.

## Before any fold

**Which side faces you.** `toward: 1` turns paper toward +z, `toward: -1` toward −z. A valley fold
comes toward the viewer. So when the view is not turned over (`ry` 0, or 360), a valley fold is
`toward: 1`. When the view is turned over (`ry` 180, or 540), a valley fold is `toward: -1`. Write a
comment in each model saying which side faces you, because every `toward` depends on it.

**Which side shows colour.** The sheet's +z side is the coloured one. `compile({ colourDown: true })`
makes it the white one. A diagram that starts "white side up" is written one of two ways:

| Start | Seen from | A valley fold is | Snippet |
| --- | --- | --- | --- |
| `compile({ colourDown: true })`, start pose `ry` 0 | +z | `toward: 1` | `fold-cupboard.ts`, `fold-to-point.ts` |
| plain `compile()`, start pose `ry: 180` | −z | `toward: -1` | `fold-kite.ts`, `fold-carry.ts` |

Pick one. Both together put the colour up again. Do not fix a wrong colour by flipping every `toward`:
that turns every valley into a mountain.

**What the check does not see.** At 40 moments a step, and more inside a short `at` window, it finds
creases that come apart, layers painted in the wrong order for a frame or longer where no other paper
covers them and the part showing is half a pixel wide or more, paper that goes through paper (a flat flap
through paper it lay on when the step began, still or moving; two parts that meet during the step and
cross, flat or tilted; a crease folded past flat); and folds that cancel. It does not see a flap turned
into a tilted part it lay on, about a line on that part that is not their crease, the other cases
`bench.md` lists under THROUGH, "Not checked", or a fault between its moments, and it does not know the
diagram.
Several mistakes below pass it. Each of those says what to look at instead: a `render --strip` of the
step, or `stack` at a named point.

| Technique | Snippet | Finished example |
| --- | --- | --- |
| Valley fold | `fold-valley.ts` | every model |
| Mountain fold | `fold-mountain.ts` | heart.ts, boat.ts |
| A fold given by what lands where | `fold-to-point.ts` | every kite and blintz is a case of it |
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
| Two matching folds in one step | `fold-cupboard.ts`, `fold-carry.ts`, `fold-to-point.ts` | nearly every model |
| Carry the layers joined behind | `fold-carry.ts` | fox.ts, frog.ts |
| Cut before folding | `fold-split.ts` | frog.ts, pleat.ts, whale.ts |
| Preliminary (square) base | `fold-preliminary-base.ts` | crane.ts |
| Waterbomb base | `fold-waterbomb-base.ts` | frog.ts |
| Fish base, rabbit ear | `fold-fish-base.ts` | whale.ts |
| Fish base by a folding sequence | `fold-fish-base-folded.ts` | |
| Bird base, petal fold | `fold-petal.ts` | crane.ts |
| Squash fold, a pocket flattened the other way | `fold-squash-flap.ts` (`fold-squash.ts` is the frog's) | frog.ts |
| A collapse beside a flap already folded flat (windmill base) | `fold-windmill-base.ts` | |
| Pull | `fold-pull.ts` | swan.ts |
| Inside reverse fold | `fold-inside-reverse.ts` | crane.ts |
| Mountain fold of a model folded in half | `fold-mountain-in-half.ts` | whale.ts, boat.ts |
| A part that flicks | `fold-flick.ts` | whale.ts, fox.ts |
| Opening wings, and beating them | `fold-wings.ts` | plane.ts, crane.ts |

## Plain folds

A plain fold turns one part of the paper 180° about one straight line. `s.fold` does it: it cuts every
selected flat face along the whole line through `a` and `b`, and turns the faces on `side`'s side. A face
that only touches the line is not cut, and stays with the side its middle is on. Lines and points are in
model space: where the paper lies now, after the step before.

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

### A fold given by what lands where

**Diagram:** an arrow that ends on a mark: "fold the corner to the dot", "fold the edge to the crease".
No angle is given.
**Paper:** the named point lands on the mark. That fixes the crease, so compute it; do not read its
ends off the picture.

```ts
const creaseOnto = (from: P2, to: P2): [P2, P2] => {
  const mid: P2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return [mid, [mid[0] - (to[1] - from[1]), mid[1] + (to[0] - from[0])]];
};
const LEFT_LANDS = intersect(RIGHT, TOP, LEFT, halfway(LEFT))!;   // the mark: where two lines cross
s.fold(...creaseOnto(LEFT, LEFT_LANDS), { side: LEFT, toward: 1 });
```

Snippet: `fold-to-point.ts`. It is the traditional cup, folded nearly to the end, so the cup is not an
unseen model to test the skill with, and its diagram numbers are not origami.me's. Two rules give the crease of nearly every plain fold:

- **A point onto a point:** the crease runs through the middle of the two points, square to the line
  between them. `creaseOnto` is not an engine call; copy it from the snippet.
- **An edge onto a line it meets:** the crease starts where they meet and halves the angle between
  them (the kite fold below).

`intersect(a, b, c, d)` is an engine export: the point where the line through `a` and `b` crosses the
line through `c` and `d`. Use it for a mark the diagram draws as a crossing.

**Mistake:** a crease drawn by eye. A few degrees off, the corner lands beside the mark, and every
later fold that uses that corner is off too. Where the diagram gives no landing at all, measure the
crease's ends off the picture and name the constants (`lessons.md`).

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

**Mistakes:** unfolding with a second `s.fold`. After the first fold both layers lie on one side of the
line. A fold with the same `side` finds nothing there to move (IDLE). A fold with the other `side` turns
both layers over together, and the check passes it: only the picture shows the paper did not open. And
keeping `moved` across a step that cuts it: the face objects go stale (`lessons.md`). A pinch is not a
motion: compute the point it marks and leave the step out with `F.compile({ leftOut: { 2: 'a pinch' } })`.
And folding the wrong corner: the crease is the same either way, so the check and the end picture pass,
but the motion is not the diagram's. The arrow still names the corner that moves; its head is where that
corner goes before it comes back. Put `side` on the arrow's tail (`diagrams.md`).

**Many creases.** A diagram that creases six lines before the first real fold spends a third of the loop
on them at the usual pace. A crease pair may be as short as 0.5 s for the fold and 0.35 s for the unfold.
Two creases that do not cross may fold in one step as two hands (`at: [0, 0.7]`, `at: [0.3, 1]`) and
unfold in one step. Two that cross may not: the second line would cut paper the first is still moving.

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

Snippet: `fold-rotate.ts`. Positive `rz` turns the picture counter-clockwise while the view is not
turned over. Once it is turned over (`ry: 180`), positive `rz` turns the picture clockwise, because
the turn is seen from behind (`view.md`). Render the step and look before you trust the sign.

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

The half that moved toward you is now the front layer. The half that moved away from you is the back
one. Here the sheet's bottom half (sheet y < 0) came toward you, so it is in front.

**Mistake:** not noting which half is now in front. Every later `where`, `front` filter and reverse fold
depends on it. Write it in a comment: "the sheet's bottom half is nearer you".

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

**Mistake:** ending the crease at a point picked off the picture, such as the middle of the far edge.
That line is 18.4° off the centre line, not 22.5°, and the edge lands 8° past the centre. The crease
halves the angle between the edge and the line it lands on.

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
whole thickness. When it folds only the top layer, add a `where`.

### Blintz (four corners to the centre)

**Diagram:** four valley lines making a square, four arrows to the middle.
**Paper:** each corner lands on the centre. Each crease joins the midpoints of the two edges beside it.

```ts
s.fold(line[0], line[1], { side: corner, toward: 1, at: i ? [0.3, 1] : [0, 0.7] });  // two opposite corners per step
```

Snippet: `fold-blintz.ts`. Finished: envelope.ts, one corner per step.

**Four corners in one diagram step.** Two hands fold two corners at a time. Write two engine steps with
the same `diagram` number, opposite corners together, as the snippet does. All four in one engine step
also works when they do not overlap (every fold acts on the paper as it lies at the start of the step),
with four staggered windows such as `[0, 0.55]`, `[0.15, 0.7]`, `[0.3, 0.85]`, `[0.45, 1]`; use it only
when the loop is too long for two steps.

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
(`MOUNTAIN`): after the first fold that paper lies mirrored across the first crease. The `where` keeps
the fold to the flap. In one motion, the way pleat.ts does it, see "Cut before folding" below.

**Mistakes:** the mountain crease at its sheet position: the line misses the flap and the check reports
TEAR. And no `where`: the sheet under the flap folds down with it. The check passes that; the picture
shows a plain rectangle with no pleat in it.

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
keep `within(moved)`, an engine export: `fold-pull.ts`, swan.ts. To see which layers lie at a point and
where each came from, run `stack <file> <step> x,y`.

**Name the paper on both sides of the line, and let `side` choose.** A `where` says which layers take
part in this fold: the flap and the paper it is hinged to, on both sides of this step's own line. `side`
then picks the piece that moves. Do not try to name only the moving piece with a region of the sheet
whose edge is this step's line: the line has not cut the paper yet when the filter runs, so a face that
reaches across it is judged by its middle, and the filter takes the whole face or misses it. The samurai
helmet's horn fold is the case: name the front flap (`f.sheet[1] < 0`), not "the horn", which this very
fold makes.

**Top layer or the whole stack: the photo's colours decide.** The words often do not say. Work out what
each choice shows. In the cat face (`walkthrough-cat-face.ts`, step 6) the bottom corner folds up after a
turn-over. Folded through every layer, the colour would show on the muzzle; folded on the top layer
only, the white back of that layer comes up as a white muzzle. The diagram draws a white muzzle and the
photo shows one, so the `where` names the top layer only. Write that reasoning in a comment above the fold.

**Find the flap with `stack` first** when the model is many layers thick. Run it just inside the line, on
the side that moves: the list says which layers are there and where each came from. A flap can be two
pieces hinged on the same line, from different parts of the sheet, and those fold together. In the
butterfly's step 15 a sliver of the back half reaches past the line, over the front half's strip, and is
joined to it at the spine. The two fold together; folding the sliver alone tears the spine. Name both in
the `where`.

**Mistakes:** filtering on `f.model`. It is where the face lies now, and it changes with every fold. And
no `where` at all: the line runs on through every layer on that side.

### Two matching folds in one step

**Diagram:** two arrows mirrored left and right, in one step. Often "fold both sides in".
**Paper:** two hands fold them, one a moment behind the other.

```ts
s.fold([-0.5, -1], [-0.5, 1], { side: [-1, 0], toward: 1, at: [0, 0.7] });
s.fold([0.5, -1], [0.5, 1], { side: [1, 0], toward: 1, at: [0.3, 1] });
```

Snippets: `fold-cupboard.ts`, `fold-kite.ts`, `bench-two-hands.ts`. Both lines are given where the paper
lies at the start of the step. It is the same for a flap of one layer and a flap of several
(`fold-carry.ts`). The hand with the later window lands on top, as if the two folds were two steps.
When the diagram draws the two as two steps, write two steps (`fold-to-point.ts`).

**Mistake:** two flaps that overlap when they land, both on the whole step: they pass through each
other on the way down. The check reports THROUGH, and ORDER as well on a creased sheet (`bench.md`, ORDER).
Stagger them so the first is down before the second passes over it (`bench-two-hands.ts`). Check too
that the first lands clear of the second's crease: a flap that lands across it lies on paper the second
fold lifts, and the check reports that paper going up through it (`bench.md`, THROUGH, "Paper that landed
during the step"). Such flaps are two steps: the second fold then takes the first flap's tip with it.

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

The second use: a `where` tests each face by its middle. A face that runs across the fold line with its
middle outside your `where` is not cut, and its part on the moving side stays behind. frog.ts
("Fold the back legs up") splits the whole model along the line first, `s.split(s.select(), [-1, 0], [1, 0])`,
so each piece is judged alone, then folds with `where: isBody`. There is no snippet for this use.

**Mistakes:** no split: the selections find no face with its middle in the strip, nothing moves, and
the check reports IDLE. A split on one crease only: a face still reaches across the other crease, its
hinge turns the whole face, and the check reports TEAR. And a split that runs on past where the real
crease stops: it leaves a mark the paper does not have. Split only the faces that have the crease.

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

The sheet is eight triangles round the centre. Each rides on the one before it round the ring, starting
from the top-right quarter, which does not fold. Three of the four half middle lines turn 180° on plain
hinges. The two half diagonals that fold turn by a `'free'` angle, and `{ free: 0 }` on both makes them
share one angle. The fourth half middle line closes the ring: `pin` says the sheet point (1, 0) at its
end stays one point on the two triangles that meet there, and the engine solves the free angle at each
moment so that it does.

```ts
const jTL = s.rot(o, [-1, 1], 'free', { free: 0 });
const jBR = s.rot(o, [1, -1], 'free', { free: 0 });
s.attach(rightBottom, jBR, jB, jL, jTL, jT, spin, lift);
s.pin(withVertex(rightBottom, [1, 0]), withVertex(rightTop, [1, 0]), [1, 0]);
```

Snippet: `fold-preliminary-base.ts`. `spin` and `lift` are carried by every triangle: they stand the
finished base upright and fold nothing. Finished: crane.ts, which turns the paper over to valley the
middle lines; the snippet mountain folds them instead (`toward: -1`), which makes the same creases.

**Mistakes:** a free angle with no `pin` stays at 0. And in a step with a free angle every joint follows
the step's `ease` and ignores its own `at` and `ease` (`engine.md`).

### Waterbomb base

**Diagram:** crease both diagonals as valleys and the middle line as a mountain, then push the sides in.
**Paper:** a triangle, point at the top, two flaps each side.

The bottom triangle stays. The lower half of each side triangle turns in by θ about its diagonal. The top
triangle comes down by γ = 2·atan(tan(θ/2) / √2), the angle at which its corner stays on the side
triangles' corner. The upper half of each side triangle rides on the lower half and turns by whatever
puts its corner where the top triangle brought it (`angleAbout`).

```ts
const γ = (d: number) => { const t = θ(d); return t >= 180 - 1e-9 ? 180 : (2 * Math.atan(Math.tan(((t / 2) * Math.PI) / 180) / Math.SQRT2) * 180) / Math.PI; };
s.attach(q('upL'), upL, lowL);
s.attach(q('top'), top);
s.layer(q('top'), [...q('upL'), ...q('upR')]);   // four layers land at once: say the order
```

Snippet: `fold-waterbomb-base.ts`. Finished: frog.ts (on the top square of a 1 : 2 sheet).

**Mistake:** trusting the order the engine picks when several layers land in one plane at once. Nothing
in the motion says which is on top. In this snippet the engine happens to pick the right order without
the `s.layer` calls, and the check passes either way, so the check proves nothing here. After such a
step, run `stack` at a point the layers share, compare with the diagram, and write the order down
with `s.layer`.

### Fish base and rabbit ear

**Diagram:** crease a kite from one corner and from the opposite corner, then "fold all four edges in": at
each side corner a point stands up and is folded to one side. Text: "rabbit ear".
**Paper:** the paper between two kite creases has nowhere to go, so it pinches up into a standing point.

Each kite flap turns in by θ about its kite crease. Each half of the ear rides on its kite flap and turns
about the ear's base crease by φ. φ has no closed form: `track()` follows the root that keeps the side
corner, the tip of the ear's spine, in the plane y = 0 between the ear's two halves.

```ts
const spine = (u: number, φ: number) => turn(V(σ), kite, sign * 180 * u, turn(V(σ), q, φ, v3(corner(σ))));
const φ = track((u, x) => spine(u, x)[1], 0, { ok: (u, x) => spine(u, x)[2] <= 1e-9 });
s.attach(mine(up ? 'upEar' : 'lowEar'), ear, main);
```

Snippet: `fold-fish-base.ts`. `ok` keeps the root that stands the ear up on the viewer's side. This model
is seen from −z, so that is z ≤ 0; seen from +z, test z ≥ 0 (`engine-geometry.ts`). The collapse ends
with the ears standing: the check notes TILT, which is right here. The next step lays them down a quarter
turn and says with `s.layer` which half ends on top. Finished: whale.ts.

**Mistake:** building the ear as two plain folds. The ear's halves are joined along its spine and must meet
back to back at every moment, which two independent folds cannot do.

### Fish base by a folding sequence

**Diagram:** a kite from the bottom corner, turn over, fold the bottom corner up to the top (in half on the
horizontal diagonal), turn over, then "fold the top edge to the centre line; the flap underneath swings
down", one side, then the other. Then the back corner comes down. The seal is folded this way.
**Paper:** as each top edge folds in, the kite flap folded under it cannot stay: it swings down and out
into an ear pointing at the bottom.

Each "edge in" is one vertex at V, where the kite creases cross the horizontal diagonal. Four creases meet
there, in the order the paper joins the panels: V → T (the top edge's flap turns in about it: the driven
turn), V → P (the bottom kite crease, running on past the diagonal: the upper half of the ear rides on
the edge flap across it), the horizontal diagonal across the ear (the two halves of the ear meet there),
and V → O (the lower half of the ear hangs on the paper behind across it).

```ts
s.split(s.select((f) => f.flat && f.sheet[1] > 0 && σ * f.sheet[0] > 0 && part(f.sheet) !== 'earUp'), T, V(σ));
const turns = vertex(V(σ), [T, P(σ), L, O]).drive(0, (d) => -σ * 180 * eases.inOut(d));
const kite = s.rot(V(σ), T, turns[0]);
s.attach(s.select(on(σ, 'kite')), kite);
s.attach(s.select(on(σ, 'earUp')), s.rot(V(σ), P(σ), turns[1]), kite);
s.attach(s.select(on(σ, 'earLow')), s.rot(O, V(σ), turns[3]));
```

Snippet: `fold-fish-base-folded.ts`. Every point is where the paper lies at the start of the step: L is
where the horizontal diagonal across the folded-in kite flap lies after the kite fold. Crease both
diagonals first: the horizontal one is the line between the ear's halves, and without it they are one
face. The diagram's last step, the back corner down, is a plain fold that leaves the ears' lower halves
where they are.

**Mistake:** building it as the whale's collapse from four precreased kites. The end is the same base;
the motion and the layers are not. Fold what the diagram folds.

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

Snippet: `fold-petal.ts` (it starts with the preliminary base unchanged). Each `'free'` here has no
index, so each is its own angle. Finished: crane.ts, front and back.

**Mistake:** the solver finds an answer, not always the one paper takes. Render the step with
`--strip "Petal"` and look: the sides should come in smoothly and meet on the centre line. A free angle
that leaves flat paper the wrong way, or not at all, takes `sign` (`engine.md`, `pin`).

## Compound folds

### Squash fold, and a pocket opened and flattened

**Diagram:** "squash", "open and squash", a push arrow into a flap; or "open the pocket and flatten it",
where a tube of paper is pressed flat the other way.
**Paper:** a flap is lifted, its layers open, and it is pressed flat so its spine lands on the line below.

Every squash this skill has met is four creases meeting at one point, V, and four panels turning
together. `vertex()` gives every turn from one. `fold-squash-flap.ts` is the whole recipe on the
smallest case; copy it. You do not need to read frog.ts for a squash.

From the diagram's picture to the call:

1. **Find V**: where the squash's creases meet, usually the closed end of the flap, where its folded edge
   meets the line it is hinged on.
2. **Find the four creases there, in the model as it lies at the start of the step.** For a flap squashed
   flat onto the line below: the line the flap is hinged on, the new crease the squash makes in the top
   layer, the flap's folded edge (its spine), and the new crease again in the lower layer. The new crease
   halves the angle between the spine and the line the spine lands on. Two of the four may lie on one line.
3. **Name the panels in the order the paper joins them**: S, the paper that stays (with the half of the
   lower layer next to the hinge line); A, the half of the top layer next to the hinge line, which turns
   over like a page; B, the rest of the top layer, riding on A; C, the rest of the lower layer. Write one
   `part()` function from a sheet point to these names.
4. **Cut what is not cut yet.** `rot` does not cut. `s.split` the flap along the new crease.
5. **Drive one turn and attach:**

```ts
const t = vertex(V, [CENTRE, FOLD, EDGE, FOLD]).drive(0, (d) => -180 * eases.inOut(d));
const page = s.rot(V, CENTRE, t[0]);
s.attach(q('page'), page);
s.attach(q('right'), s.rot(V, FOLD, t[1]), page);   // rides on the page
s.attach(q('left'), s.rot(FOLD, V, t[3]));           // hangs on what stays: the crease walked backwards
```

The sign of the driven turn comes from the table in `engine.md` (`rot`): the page lies to the right of
V → CENTRE, where the second fold put it, so a negative turn lifts it toward +z, toward you seen from
+z, and over. Drive the panel the diagram's arrow moves, to ±180.

6. **Run the check and `render --strip`**: the flap must open mid-step and land flat.

**Three squashes from round 2, as calls.** Each author worked one of these out by hand for most of a
session. `vertex()` gives each one's angles from the creases alone, to 1e-6° (`test/vertex.test.ts`):

- The kimono's step 8, on each side σ: `vertex([σ * 0.5, MID], [[0, MID], [σ * S, 0], [σ * S, MID], [σ * S, 1 - 2 * S]])`.
  The body rises on the shoulder line and the corner triangles open out. Creases 0 and 2 both run in
  along the shoulder line. Both sides share the one joint that lifts the body, about the whole shoulder
  line from left to right, so drive crease 0 with that joint's angle on the left side, where V → (0, MID)
  runs the same way, and with its negative on the right.
- The parrot's step 6: `vertex(V, [CENTRE, TOP, KC, TOP])`. TOP is in the list twice: the flap's crease
  lies over the crease under it.
- The goldfish's step 11, a pocket opened and flattened the other way (a triangular tube pressed flat into
  a square): `vertex(T, [M, L, M, R])`. Its B rides on C, not on A (`engine.md`, `vertex`).

**Which way.** If two of the four creases lie on one line at the start, as in every squash and pocket
above, there is one way to fold: leave the third argument of `drive` (or `turns`) out, whichever crease you drive. If no
two do (the fish base by a folding sequence above, the windmill base below), both ways are real: leave it out, run the check
and strip the step, and if either shows paper through paper, pass the other one (`engine.md`, `vertex`).

`fold-squash.ts` is the frog's squash, worked out by hand before `vertex` existed. Read it only for a
squash whose panels ride on a part that is itself folding, as the frog's rise.

**Mistakes:** turning the flap in its own plane (`swing`) to get it to the end position: the crease tears.
Render `--strip`: mid-step the flap must open. And solving a squash with `'free'` angles and `pin` with
the turn you script on one of the two creases that lie on one line: the solver then follows the plain fold
on that line, the other two creases stay at 0, and the flap never opens, wherever the pin is
(`test/vertex.test.ts`). The parrot's author met this. That plain fold is "the last fold again" only where
the line is an old crease; in `fold-squash-flap.ts` it would be a plain fold on the new crease. A `sign` on
the free angle that should lead (`{ sign: -1 }` on the page in the snippet's frame) makes the solver find
the squash (`engine.md`, `pin`), but `vertex()` is simpler. If the strip shows the flap opening the wrong
way, try the other sign of the driven turn. Asking `vertex` for the other way does not help a squash: it
gives the plain fold, or throws.

### A collapse beside a flap already folded flat

**Diagram:** a part is folded flat first (the sides in to the centre, a cupboard fold), then the paper
next to it collapses: "fold the top down, the corners pull out", "push the bottom edge up, the corners come
out". The windmill base, and the butterfly's steps 7 and 8.
**Paper:** at each corner that comes out, the flap folded earlier opens on its two diagonals and its corner
is pressed flat into a triangle. On paper the flap may lift a little while the corner passes.

This is a vertex like a squash, with one more thing to see: the flap folded earlier, where it does not
open, stays folded and moves with the paper under it. Count the two as one panel.

1. **Find V** at each corner that comes out: where the flap's folded edge meets the line the end folds on.
2. **Find the four creases that move there,** where they lie at the start of the step. In the windmill
   base: the flap's two diagonals (V to the middle, V to the end), the flap's folded edge beyond V, and
   the line the end folds on. No two of these lie on one line.
3. **Name the panels round V** from the one that stays (the paper under the flap, with the part of the
   flap that does not open) and **cut** what is not cut yet, only in paper this step moves.
4. **Drive the crease the diagram's arrow moves** (the end's line, to ±180) and attach the rest from the
   turns `vertex()` gives.
5. **Choose the way.** With no two creases on one line, the vertex folds two ways. Leave `vertex`'s third
   argument out first, run the check, and strip the step: the corners must come out from behind the end
   as it rises, and land coloured side as the diagram shows. If not, pass the other way.

Snippet: `fold-windmill-base.ts`.

**Mistakes:**
- Lifting the folded flap to make room. The butterfly's flap could not lift: lifting one half of it tore
  a precrease (TEAR at 2%), and lifting all of it drove its other half through paper folded over it
  (THROUGH at 5%). The vertex needs no lift. Hands lift the flap because paper bends.
- Following an angle from flat with `track()`, or a `'free'` angle with no `sign`. At the flat start both
  ways leave 0 together, and the root followed can be the one through paper. The butterfly's author did
  this: the strip went through the corner for the whole step. The author then wrote that the other way
  takes one panel into another. It does not, and it was the right one. Use `vertex()` and try both ways.
- Folding the collapse first with its neighbour still open, to dodge the problem, when the diagram folds
  the neighbour first. That changes which layers wrap which.

### Pull

**Diagram:** a hollow arrow that starts on the paper and points away; "pull the neck up and flatten".
The point was folded back over the body earlier, and the model was folded in half round it.
**Paper:** the point swings up and the crease at its base moves round. A wedge of body paper folds over.

```ts
s.pull(flat(s, inNeck), flat(s, (f) => !inNeck(f)), { pivot: [0, 0], crease: 180, turn: [90, NECK_DIR], front });
```

Snippet: `fold-pull.ts`. `pivot` is where the old crease meets the spine; `crease` is the old crease's
direction; `turn` is where the point lies now and where it ends, all in degrees from +x toward +y.
`front` names the half of the model nearer +z, as for the inside reverse fold below.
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

- **The crease** halves the angle between where the point lies and where it should end: the point
  lands mirrored across it. Stand where the crease meets the spine. Running into the paper from
  there, the crease must lean toward the tip: under 90° from the spine's tip end. If it runs square to
  the spine or leans away from the tip, the point would land outside its own layers. That is an
  outside reverse fold, and the call throws.
- **`spine`** is the folded edge that joins the point's two sides. On a kite folded in half it is the
  centre line. Find it with `dump`: a crease between a face of the near half and one of the far half.
- **`front`** names the half nearer +z. Work it out from the fold in half: in the snippet the left half
  came toward the viewer, who is on the −z side, so the half nearer +z is the right half of the sheet.
  Then prove it. Run `stack` at a point beside the crease, on the part that stays, for the step before
  and for this step. The same half must be on top both times.
- **`faces`** is every layer the crease runs through, and only those. The crease is the whole line
  across every face passed: pass a flap that holds the point and the line cuts the flap's paper beyond
  the point too. For a small point inside a bigger flap, pass the point's own faces.
- **`local`.** Without it, every flat layer of the model on the far side of the crease spreads about a
  soft line square to the crease. In a strip the two halves of the body part along that line and close
  again by the end: that is the spread, not a fault. The parrot's feet part this way mid-step. With
  `local: true` only the point's own paper spreads, and the soft line turns toward the crease until it
  clears every other face: the rest of the model stays still. Use it for a neck, a head, a beak, a snout:
  the parrot's beak then folds with its feet still. If it throws, the message names the face in the way;
  pass that face if it is part of the point, or leave `local` out for a point that rises from inside the
  body, whose layers must open to let it out (`engine.md`).

**Mistakes:** the wrong `front`. The check passes it and the picture looks the same, but the two halves
of the body have traded places in the stack. Only `stack` shows it. A spine that is not the true folded
edge. Faking the fold with a swing or a roll, or with `reverse()`: all tear.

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

### A finished part that flicks

**Diagram:** none. This is the model's own show after the last fold (a tail flick, ears twitching).
Where the show goes among the steps, and moving the whole model instead of a part, is in `view.md`.
**Paper:** the part opens a little about its own crease and closes again.

```ts
tip = s.fold(...CREASE, { side: [0, -1], toward: -1 });                       // keep what the fold moved
// a later step, with no fold or split in between:
s.attach(tip, s.hinge(...CREASE, [0, -1], 1, FLICK, { ease: 'breathe' }));    // out and back once
```

Snippet: `fold-flick.ts`. Finished: whale.ts (tail), fox.ts (ears). 20° to 30° reads as life.

The part lies flat against the model, so it can open one way only: back the way it was folded. Write
that direction one of two ways. They are the same hinge:

- the fold's own side point and the opposite `toward` (the snippet), or
- a point where the part lies now and the fold's own `toward` (`view-show.ts`).

**Mistakes:** the check reports the first three as THROUGH when the part lies flat on paper when the step
starts, still or moving. When either is tilted then, it reports them only where the part turns past flat
into the paper it is joined to along its crease (the crease test). Into other paper it can say nothing: a
part that turns about a line on the paper it lies on never reaches both sides of that paper, which is what
the crossing test looks for. Render the show step with `--strip` and look.
Both changes at once, a point where the part lies now and the opposite `toward`: they cancel, and the
part swings into the model. `ease: 'flap'` on a part that lies flat: `flap` swings to both sides of rest,
so half the swing takes the part through the model. A part with other layers lying on the side it opens
toward: it passes through them. Flick only a part with nothing against it on that side; when later folds
have buried its crease, move the whole model with a `path` instead. An ease that does not come back
(`fold`, `inOut`): the part stays open. And if a fold or split does come between, the kept faces are
stale: keep `within(moved)` instead.

### Opening wings, and beating them

**Diagram:** "open the wings", "spread the wings", the last picture seen from a new angle.
**Paper:** each wing fold is partly undone, until the wings stand out from the body.

```ts
front = s.fold(...WING, { where: (f) => f.sheet[0] < 0, side: OUT, toward: 1, at: [0, 0.65] });
back = s.fold(...WING, { where: (f) => f.sheet[0] > 0, side: OUT, toward: -1, at: [0.35, 1] });
// next step: each wing turns back the way it came, 90 of its 180 degrees
s.attach(front, s.hinge(...WING, OUT, -1, 90, { ease: 'inOut' }));
s.attach(back, s.hinge(...WING, OUT, 1, 90, { ease: 'inOut' }));
// a show step: the wings stand free now, so they can beat to both sides of rest
s.attach(front, s.hinge(...WING, OUT, 1, BEAT, { ease: 'flap' }));
s.attach(back, s.hinge(...WING, OUT, -1, BEAT, { ease: 'flap' }));
```

Snippet: `fold-wings.ts`. The opening step's pose turns the view (`ry: 90`) to look down on the wings.
The check notes TILT on that step. That is right here: no fold comes after it, only hinges.
Finished: plane.ts (82°), crane.ts (95°). The crane beats its wings in the outro with the `flap` ease
through `rot`, and holds each upstroke past the spread to under 2°: a wing that stands that many layers up
and turns further up is drawn with its root in the wrong order against the body (its comment says so).

**Mistakes:** opening with the same `toward` as the wing fold: each wing swings on through the body and
comes out the other side, white side up. The check reports THROUGH: in `fold-wings.ts` a wing's
crease folds past flat at 2% of the opening step (`face 0 turns past flat into face 1, about crease 1`).
And a plain `fold` after the wings open: they are tilted, and `fold` skips faces that are not flat. Open
the wings after the last fold.

## What cannot be done yet

Say so in the model's header comment, and pick a traditional model that avoids it, rather than fake it.
When one of these sits in the middle of the diagram, the model ends at the step before it: do not fold
the later steps around it (`SKILL.md`, rule 8).

- **Cuts.** A scissors symbol or "cut" means the model is not pure folding. There is no call that
  separates paper; a crease pulled apart reports TEAR.
- **Outside reverse fold from a straight point.** The point would wrap round the outside of its layers.
  `insideReverse` throws when the point would land outside its own sides. `reverse(..., { kind: 'outside' })`
  exists, but its crease opens on the way, every time.
- **Crimps.** There is no crimp call and no exact motion for one.
- **Sinks** (open or closed). A point pushed down into the model, inside out. No call, no method yet.
- **Inflating, curving, shaping.** The engine hinges flat faces. Every step must end flat, except a final
  pose that opens hinges (the wings above). A `soft` split stands in for one flex, not for a curve.
- **A general rabbit ear or petal fold.** There is no call for either. The snippets show one worked case
  each; a new geometry needs its own angles, by the same method. A squash is four creases about a point:
  `vertex()`.
