# The bench: check, look, inspect

The bench is one script, `scripts/fold.mjs`. It builds your model file with the engine and tells you what
the paper does. Run it from the repository root. Every command but `diagram`, `measure` and `zoom` takes
the path to a model file: a `.ts` file that imports from `'origami-loaders'` and exports a function that
returns `F.compile()`.

```sh
node scripts/fold.mjs diagram https://origami.me/cup/ --out /tmp/cup/diagram   # the diagram's steps and pictures
node scripts/fold.mjs new    evals/cup/model.ts            # a starting file
node scripts/fold.mjs check  evals/cup/model.ts            # steps, problems, notes
node scripts/fold.mjs render evals/cup/model.ts --out /tmp/cup   # pictures to look at
node scripts/fold.mjs dump   evals/cup/model.ts "Fold the" --at 0.5   # every face at one moment
node scripts/fold.mjs stack  evals/cup/model.ts 3 0.2,-0.5 # the layers under one point
node scripts/fold.mjs where  evals/cup/model.ts 3 0,0 0.5,0.5   # where sheet points lie in the model
node scripts/fold.mjs measure /tmp/cup/diagram/step-03.png row 250   # the dark lines along one row of pixels
node scripts/fold.mjs zoom   /tmp/cup/diagram/step-03.png --box 120,200,80,60   # a crop, enlarged, with a ruler
```

- `<step>` is a step's number in check's list (the first column, `3`), its whole label, or the start of its
  label, any case (`"fold the top"`). A start that fits several steps is refused and the steps it fits are
  listed: give more of the label, or the number. `--strip`, `--big` and `--step` take the same. Use the
  number when labels repeat ("Turn over").
- `--at` is how far through the step, from 0 to 1. The default is 0.999, the end of the step. `--at 50` is
  refused: write `--at 0.5`.
- The bench picks the default export, else the first export whose name starts with `build`, else the first
  exported function.
- `check` exits 1 when it finds a problem or a type error, and 0 otherwise. The notes (`TILT`, `FRAME`,
  `SIZE`, `LOOP`, `LINE`) do not change the exit code, so read them.

## The working loop

Write the model one diagram step at a time. A model written in one go fails in ten places at once, and none
of the messages is clear.

1. **Add one step.** Copy the diagram's step number into `diagram` and its words into `label`, so the
   bench's output lines up with the diagram.
2. **`check`.** Fix every problem before going on. A tear in step 4 makes every later step wrong. A step
   you cannot make pass ends the model: delete it and every step after it, and report it (`SKILL.md`,
   rule 9). Never fold on top of a failing step.
3. **`render --out <scratch dir> --beside <diagram dir> --step <N>`, N the diagram step you added, then open
   `beside-step-NN.png` with your Read tool.** Look at your model beside the diagram's picture of the same
   step: which flap is in front, which colour shows, where the points are. `check` cannot tell you any of
   that. For a small detail, `--big "<label>@0.999"`. (Without `--out`, pictures go to `out/` beside the
   model, which puts them in your repository.)
4. **If the step moves more than one part, `render --strip "<label>"`.** Look at the frames in between.
   Paper that passes through paper, or a point that swings in the plane, shows there and nowhere else.
5. **If a picture is wrong, do not guess.** `dump` the step and read where the faces lie, or `stack` the
   point that looks wrong. Then change one thing and go back to 2.

## Starting a model: `new`

`node scripts/fold.mjs new evals/cup/model.ts` writes a file with a function named from the folder
(`buildCup`), an intro step, one fold, a hold and an outro. It refuses to overwrite a file.

- `--diamond` starts from the diamond with corners (0, ±1) and (±1, 0) (`const DIAMOND: P2[]`, passed to
  `new Folder`).
- `--white-up` ends with `return F.compile({ colourDown: true });`, for a diagram that starts white side up.
- Every `diagram:` it writes is 0, and `check` refuses a 0 (the DIAGRAM problem below): set each to the
  number of the diagram's step that the step folds. The diagram's step 1 may be the bare sheet or already
  the first fold, so the intro is not always diagram 1.

```
$ node scripts/fold.mjs new /tmp/lily/lily.ts --diamond --white-up
/tmp/lily/lily.ts
Its diagram numbers are 0: set each from the diagram (check refuses a 0). Next: node scripts/fold.mjs check /tmp/lily/lily.ts
```

With the numbers set, the file passes `check`. `snippets/bench-start.ts` is such a file, on the square. Its
one fold shows the arguments every fold needs:

```ts
F.step({ diagram: 2, label: 'Fold in half', duration: 0.8 }, (s) => {
  s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
});
```

## Reading `check`

```
4 steps, 2 faces in the finished model, 3.5 s a loop, built in 4 ms

  0  #1   Start with a square                    0.70 s  the view changes  [intro]
  1  #2   Fold in half                           0.80 s  50% of the paper moves
  2  #2   Finished                               1.20 s  holds
  3  #2   Away                                   0.80 s  the view changes  [outro]

The fold check passes: no crease comes apart, no fold undoes itself, no layer is drawn over one nearer
the eye, no flap goes through the paper it lies on. It does not know what the model should look like:
render it and compare with the diagram.

  LOOP  the whole loop is 3.5 s. It should be 8 s at least and 25.0 s at most. ...
  SIZE  finished, the model is 2.00 wide and 0.88 tall on screen, centred at (0.00, 0.44), in a frame 3.2 across. ...
```

- Each row is a step: its number (the one `<step>` takes), `#` diagram number, label, duration, and what
  moves: the share of the sheet's area that turns in that step, `all`, or `under 1%`. A fold you meant for
  one small flap that reads `50% of the paper moves` ran on into other paper.
- Diagram steps the model leaves out on purpose (`F.compile({ leftOut })`) follow the list:

  ```
  Diagram steps left out on purpose:
         #2   a pinch, used only as a reference point
         #7   opens the cup into 3D
  ```
- Problems come first, one line per step and kind, at the first moment the problem shows. Notes follow.
- A pass means the paper holds together and the painter draws the layers it was given in a consistent
  order. It does **not** mean the layers are the right ones, the right side of the paper shows, or the
  model is the model in the diagram. See "What check does not see" at the end.

## The playbook

Each entry quotes the real output of a tiny model broken on purpose, and the lines that break it. Then:
what it means on the paper, how to find the cause, and the fix.

### TEAR: a crease comes apart

```
TEAR  step 1 "Fold the right side over" at 5%: crease 4 opens by 0.0047. The crease runs (0.000, 0.000)
to (1.000, 0.000) on the sheet, between the faces at sheet (0.000, 0.500) and (0.500, -0.500). One of them
moved and the other did not, or they turned about different lines.
```

Broken by folding the bottom up, then folding the right side over with `where: (f) => !f.up`, which takes
only the front layer.

- **On the paper:** two faces joined by a crease drift apart, more than 0.002. Real paper cannot do this.
  `render --strip` shows a layer peeling away and uncovering the layer behind it.
- **Read the moment.** At 2% to 10%: one part moved and the other was left behind. Part way (30% to 70%)
  and not at the end: both parts end in the right place but turn about different lines on the way, as in
  a squash or a reverse fold built from separate folds.
- **Find the cause:** the two "faces at sheet" points name the two parts of the paper. `stack` a point
  where they overlap, at the end of the step before, to see both layers:

  ```
  $ node scripts/fold.mjs stack tear.ts 0 0.5,0.5
  Step 0 "Fold the bottom up": 2 flat layers at model (0.5, 0.5), top first.
    face   1  from sheet (0.500, -0.500)    facing down  layer 1
    face   0  from sheet (0.000, 0.500)     facing up  layer 0
  ```

  Under each face `stack` also prints its corners on the sheet (left out here). "from sheet" is only the
  middle of a face: the corners say which piece of the sheet it is, and two faces with middles close together
  can belong to different parts.

  The filter `!f.up` picks face 1 and not face 0, but the two share the crease at y = 0.
- **Fix:** make the fold carry every layer joined along a crease it crosses. Widen `where`, or drop it, as
  your hand does on paper. `snippets/bench-through-layers.ts` folds both layers:

  ```ts
  s.fold([0, -1], [0, 1], { side: [1, 0], toward: 1 });   // no where: both layers
  ```

  If a fold must stop where another part runs on, cut the stack first with `s.split(faces, a, b)`, then
  fold only the part that moves. If several parts move about several lines at once, drive them with
  scripted joints so shared points stay shared (lessons.md, "Folds that move several creases at once").

### CANCEL: a fold undoes itself

```
CANCEL  step 0 "Crease in half" at 100%: face 1 rides joints 0, 1 that undo each other (face 1 is at
sheet (0.000, -0.500))
```

Broken by writing a crease as one step: a fold, then a hinge back about the same line in the same step.

- **On the paper:** the face moves and ends where it began. Here the two hinges cancel at every moment, so
  the paper never moves at all, though the step row still says "1 of 2 faces move".
- **Find the cause:** "joints 0, 1" are the step's joints in the order you made them (each `fold`, `hinge`,
  `rot`, `move` adds one). The sheet point names the face. Usually a second fold's line ran on into the
  flap a first fold already turned, and turned it back.
- **Fix:** a crease is two steps. `snippets/bench-crease.ts`:

  ```ts
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.6 }, (s) => {
    moved = s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });
  F.step({ diagram: 2, label: 'Unfold', duration: 0.4 }, (s) => {
    s.attach(moved, s.hinge([-1, 0], [1, 0], [0, -1], -1, 180));
  });
  ```

  For a second fold that catches a flap by mistake, give it a `where` that leaves the flap out.
- The check skips CANCEL in a step with a `'breathe'` or `'flap'` joint, or with solved (`'free'`) angles,
  because there the paper is meant to come back.

### IDLE: a fold moved no paper

```
IDLE  step 0 "Fold in half": its fold moved no paper. The filter matched no face, the faces were not flat,
or the line misses them.
```

Broken by `where: (f) => !f.up` on a fresh sheet: no face faces down yet. The step row says "0 of 1 faces
move".

- **On the paper:** nothing happens. Every step after it starts from the wrong shape.
- **Find the cause:** `dump` the step before (or step 0 with `--at 0`) and read each face's sheet centre,
  facing and position. Test your filter against those rows by hand. Then check that `side` is a point on
  paper that should move, in model space (where the paper lies now, not where it lay on the flat sheet).
  `fold` also skips faces that are not flat; look for a `TILT` note on an earlier step.
- **Fix:** correct the filter, the side point or the line. An empty selection is never an error in the
  engine, so this line is the only warning you get.

### ORDER: a far layer is drawn over a near one

```
ORDER  step 20 "Push the bottom edge up" at 25%: 3 overlaps painted back to front, the largest first:
    face 57 (sheet (0.403, -0.542)) is drawn over face 53 (sheet (0.639, -0.583)), which is nearer the eye.
    They overlap by 0.016 on screen. Both move in this step, on different joints (face 57 on 0, face 53 on 3).
    ...
```

That is the butterfly's step 8, from the second round of test models. It lists up to three pairs, the
largest overlap on screen first, then `and N more`. Each pair ends with how the two faces move:

- `Face X moves in this step; face Y stays still.` A flap moving through still paper: the other `toward`,
  stagger it, or `s.tuck`.
- `Both move in this step, on different joints (...)`. Two parts moving through each other: the motion is
  wrong. For a collapse beside a flap folded flat earlier, see `folds.md`, "A collapse beside a flap
  already folded flat".
- `Neither face moves in this step.` or `They move together in this step (the same joints)`, with or
  without `and share an edge`. These two faces do not move against each other. Look first at what does
  move in this step: paper going through paper there can upset the order of faces that stay still. With
  the windmill base's bottom step folded `vertex`'s other way (`fold-windmill-base.ts`), every pair named
  is two faces of the top end, which do not move in that step; the cause is the bottom step's collapse.
  `s.layer` on such a pair can make the check pass with the motion still wrong: there it does, and the
  bottom corners still come out white side out. Strip the step before you reach for `s.layer`. If nothing
  in this step moves near them, `stack` the step before: the order may have been wrong since then.

The smallest broken case: crease the sheet across the middle, then fold both sides in at the same moment, on lines
0.6 apart, with flaps 0.7 wide:

```ts
s.fold([-0.3, -1], [-0.3, 1], { side: [-1, 0], toward: 1 });
s.fold([0.3, -1], [0.3, 1], { side: [1, 0], toward: 1 });
```

- **On the paper:** the renderer draws flat pieces of paper back to front. When two pieces pass through each
  other, no order is right, and part of the far flap shows over the near one. In `render --strip` the
  top half of one flap is in front and the bottom half behind.
- **Find the cause:** `render --strip "<label>"` and look at the moment named. `dump` at that moment
  (`--at 0.75`) gives each face's position and how far open each crease is. The two sheet points name the
  flaps. Then ask what real paper does: one hand lands first, or one flap goes under the other.
- **Fix:** do not let paper pass through paper. Stagger the folds like two hands, so one flap lands before
  the other arrives. `snippets/bench-two-hands.ts`:

  ```ts
  s.fold([-0.3, -1], [-0.3, 1], { side: [-1, 0], toward: 1, at: [0, 0.6] });
  s.fold([0.3, -1], [0.3, 1], { side: [1, 0], toward: 1, at: [0.4, 1] });
  ```

  If the flaps then land in the wrong order, say which goes on top with `s.layer(above, below)`. Make every
  step end flat (180°), so no face is left standing in the way of a later fold.
- ORDER can miss a crossing. The same two folds on an uncreased sheet, where each flap is a single face,
  pass the check while the flaps still cross. A strip is the only sure test.

The other ORDER is about one packet of layers that turns as one:

```
ORDER  step 2 "Fold the side corners up to the top" at 50%: a packet's layers are painted inside out: ...
```

This line ends with the same sentence on how the faces move.

- **On the paper:** a flap of two or more layers turns over, and for part of the turn its inner layer is
  drawn over its outer one. A flap coloured on both outer faces flashes white.
- **Why it is the engine's fault, not yours:** layers that turn together keep their order along the
  packet's own normal, so seen from the other side the order reverses as the packet passes 90°. The player
  does this for every fold that ends flat. If you see this message, the packet ends in an order that is not
  the reverse of how it started (an `s.layer` that splits it, or a fold that ends standing). Run `stack` at
  the end of the step and say what you see when you report it.

### DIAGRAM and LEFT OUT: diagram numbers

```
DIAGRAM  step 0 "Start with a diamond" (#0), step 1 "Fold in half" (#0), ...: a diagram number is the number
of the diagram's step this step folds, 1 or more. Set each one from the diagram.
LEFT OUT  #3 is named in compile({ leftOut }) and also carried by a step (2). A diagram step is in the model
or left out, not both.
```

DIAGRAM fires for any step, intro and outro included, whose `diagram` is not a whole number of 1 or more:
the file `new` writes, until you set the numbers. LEFT OUT fires when a number is both left out and carried
by a step: take it out of one.

### THROUGH: a flap goes through the paper it lies on

```
THROUGH  step 3 "Flick" at 27%: face 1 passes through face 0, which it lay under when the step began
(face 1 is at sheet (-0.273, -0.527); face 0 is at sheet (-0.353, 0.172))
```

Broken by `ease: 'flap'` in place of `'breathe'` on the flick in `snippets/fold-flick.ts`.

- **On the paper:** a flap that lies flat on a layer can lift off it and come back. It cannot swing the
  other way, into that layer. Here the tail lies under the body, and `flap` swings to both sides of rest,
  so half of each beat takes the tail up through the body.
- **What is checked:** every face that starts the step flat and moves, against every face it lay on or
  under that does not move in the step. "lay on" and "lay under" are in +z terms, as in `stack`. Paper
  that is tilted when the step starts, and two parts that both move, are not checked: for those, look at
  a strip.
- **Find the cause:** `render --strip "<label>"`. The flap vanishes behind the layer, or shows through
  it, in the first frames. `stack <file> <step before> x,y` at a point on the flap says which of the two
  is on top.
- **Fix:** one of three, by what the step is.
  - A plain fold or hinge with the wrong `toward`: the flap turned into the paper under it. Use the other
    `toward`.
  - A wag or beat: `ease: 'breathe'` (one side of rest), turning away from the paper it lies on. `flap`
    is for a part with nothing against it on either side.
  - A flap that really does end behind the layer it lies on (a mountain fold of a top flap, an edge
    tucked under): turn it the open way, away from that layer, and say where it lands with
    `s.tuck(..., { under })` or `s.layer`.

### SHEET: the paper is bigger than the square

```
SHEET  the sheet reaches (-2.000, -1.000): it must fit inside [-1, 1] by [-1, 1], where the paper texture is.
```

Broken by `new Folder({ rx: -20 }, [[-2, -1], [2, -1], [2, 1], [-2, 1]])`.

- **On the paper:** the texture covers the square [-1, 1] by [-1, 1] only. Paper outside it draws wrong, and
  the model is too big for the frame (this one also reports FRAME).
- **Fix:** scale the sheet down to fit. A 1 : 2 rectangle is x in [-0.5, 0.5], y in [-1, 1].
  `snippets/bench-rectangle.ts`:

  ```ts
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }, [[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]]);
  ```

### FRAME: the paper runs out of the picture (a note)

```
FRAME  step 0 "Fold in half": the paper runs off the left by 0.40 at 100%. The frame is -1.6 to 1.6;
change the step's pose (s, tx, ty).
```

Broken by `pose: { s: 2 }` on the first fold, while the paper is still a full square.

- **On the paper:** the loader cuts the model off at the edge of its view box, -1.6 to 1.6. It names the
  worst side and moment only; other sides may run off too. Intro and outro steps are not checked.
- **Find the cause:** `render --big "<label>@<moment>"` for the moment named.
- **Fix:** change that step's `pose`: a smaller `s`, or move it with `tx` and `ty`. Grow the view only after
  the fold makes the paper smaller. `bench-rectangle.ts` scales up to 1.5 in the step that halves the paper.
- It does not fail `check`. The finished whale has three FRAME notes of 0.05 to 0.06, small enough to
  leave. Fix anything larger.

### TILT: faces left standing off the table (a note)

```
TILT  step 0 "Fold the corner down" ends with 1 face not lying flat (face 0, from sheet (0.667, 0.667)).
fold() and split() skip faces that are not flat. Right if a later step turns them with rot, hinge or
attach, or this is the finished pose; wrong if a later fold is meant to carry them.
```

Broken by `deg: 150` on a corner fold. The next fold, across the corner's crease, then reports a TEAR,
because it cut and turned the flat paper and left the standing corner behind.

- **Fix:** end every step of a flat model at 180° (the default). A step may leave faces standing only when a
  later step turns them itself, as the whale's ears do, or in the closing show, as the crane's spread wings
  and the frog's hop do. Those three models give this note and are correct.

### SIZE: how big the finished model is (a note)

Always printed: width, height and centre of the last step before the outro, in the 3.2-wide frame. The larger
of width and height should be 1.8 to 2.4 (a tall narrow model is sized by its height), and the centre near
(0, 0). When it is not, the note says what to write. The crane's:

```
To get there, set s to 2.39, tx to -0.15 and ty to -1.46 in the pose it ends in. These are the values to
write, not amounts to add, and the tx and ty are for that s: a different s needs different ones. It ends
with s: 1.70, tx: 0.00, ty: -0.90 now. The last step to set any of them is step 27 "Spread the wings";
write them in its pose, or in a later step's.
```

Write all three as given. When only the centre is off it says `set tx to A and ty to B in the pose it ends
in, and keep s at S`. The values are for the pose as it stands, turn-overs and `rz` included.

### LOOP: how long the loop is (a note)

```
LOOP  the whole loop is 25.5 s. It should be 8 s at least and 25.0 s at most. The bound used: 25 s (or 1.4 s
for each diagram step in the model when that is more; this one has 14, 19.6 s). Shorten the steps, the
crease-and-unfold pairs first, or the show.
```

The loop is 8 s to 25 s, or to 1.4 s for each distinct diagram number among the model's steps when that is
more. The boat, crane, envelope, fox and heart in `examples/` get this note; it does not fail `check`. How
to fit a long diagram: `view.md`, "Durations".

### LINE: a fold's line misses the paper it turns (a note)

```
LINE  step 1 "Fold the top down": joint 0 turns paper about a line that does not touch it. The line runs
through model (1.000, 1.200) at 0° (from +x, turning toward +y); the paper it turns is 0.200 away at its
nearest, at model (1.000, 1.000). A fold's line lies on the paper it folds: check the line's points, and
that the filter picks the paper you meant.
```

Broken by folding on y = 1.2, above the paper. The check passes such a fold: the paper turns about a line
in the air. The points are wrong (often the sheet position of a line that has since moved), or `where`
picked other paper. It looks only at turns about lines in the model's plane, and at paper that lies flat
when the step begins. Find where the paper lies with `where`.

## Errors before the check runs

**A type error.** `check` type-checks the model file first.

```
1 type error. Fix it first: a misspelt option is ignored when the model runs, so the paper does something
you did not write.
  towards.ts:5:46: Object literal may only specify known properties, but 'towards' does not exist in
  type '{ where?: ...; side: P2; toward?: ...; ... }'. Did you mean to write 'toward'?
```

This matters most when the model still runs. With `towards: -1` the fold gets the default `toward: 1`,
turns the wrong way, and passes the fold check. Fix every type error first. `render`, `dump` and `stack`
do not type-check; run `check` first.

**The model does not compile.** A syntax error, with file, line and column:
`nocompile.ts:6:56: Expected ")" but found ";"`.

**The model fails while it is being built.** Your code, or the engine called from it, threw an error. The
lines after the message are the call stack, `.ts` files only. Read down to the first line in your file:
that is where it happened.

```
The model failed while it was being built:
  Cannot read properties of undefined (reading 'poly')
    at StepBuilder.info (/…/src/fold.ts:307:26)
    at where (/…/throws.ts:13:75)
```

Here `s.select((f) => f.sheet[0] > 2)[0]` found no face, and the filter then passed `undefined` to
`s.info`. An empty selection is not an error; reading from it is. Check the length of what `select`
returns before you use it.

**Three messages say all there is to say**, and need no stack:

- "buildCup() returned nothing, not a folded model. End it with `return F.compile();`." (with your function's name)
- `The model file exports no function. Export one that returns F.compile(), ...`
- `No step's label starts with "Nope". Steps: 0 "Fold the bottom up", 1 "Fold the right side over"`. `dump`,
  `stack` and `render` list the steps so you can pick again.

## Inspecting: `dump` and `stack`

Both work in **model space**: x and y where the paper lies at that moment, before the view's pose. That is
the space every fold line, `side` point and `where` test uses. Both use the finished model's faces, so a
face can already be cut along a line that a later step folds.

`dump <step> [--at u]` lists every face, highest in the stack first:

```
face  sheet centre       facing  layer  moving  where it lies now (model x, y)
   1  (0.500, -0.500)    down        1  yes     (0.000, 1.000) (1.000, 1.000) (1.000, 0.000) (0.000, 0.000)
   0  (0.000, 0.500)     up          0  -       (1.000, 0.000) (1.000, 1.000) (-1.000, 1.000) (-1.000, 0.000) (0.000, 0.000)

Creases made by this step: 2 folded flat, 0 lying open.
```

- **sheet centre** is `f.sheet`, the name of the face for your filters. It never changes.
- **facing** is `up` when the side that started toward +z still faces +z, `tilted` when it is not flat.
- **layer** is the stack height. Higher is on top. Two faces with the same number never overlap.
- **moving** is `yes` when the face rides a joint in this step.
- Creases part way are listed with how far open they are: 0° folded flat, 180° lying open. Use this to see
  which crease a scripted joint has not closed.

`stack <step> <x,y> [--at u]` lists the flat faces under one model point, top first. Use it to see which
layers a `where` filter has to tell apart, and which layer is on top where the picture looks wrong. "No flat
paper there" means the point misses the paper; `dump` shows where the faces are.

`where <step> <x,y> [<x,y> ...] [--at u]` goes the other way: from points of the flat sheet to where they lie
now. Use it to find where a corner went, so you can write a fold line or `side` point there.

```
$ node scripts/fold.mjs where skills/fold/examples/boat.ts 1 0,0 0,-0.5 1.2,0
Step 1 "Fold in half diagonally" at 100%. Model x, y, z are the model's own space, z with the layer height;
screen x, y are the loader's frame, -1.6 to 1.6, y up.
Sheet (0.000, 0.000): on a crease, between face 2 and face 5.
  face 2: model (0.000, 0.000, 0.000), screen (0.00, 0.00), layer 0, facing down
  face 5: model (0.000, 0.000, 0.001), screen (0.00, 0.00), layer 1, facing up
Sheet (0.000, -0.500): on face 5: model (0.000, -0.500, 0.001), screen (0.00, -0.48), layer 1, facing up.
Sheet (1.200, 0.000): off the sheet. No face covers it.
```

It also says when a point is on the sheet's edge, where creases meet, on a crease that has come open
(`The faces are d apart here`), or on a line that lies flat at that step: a crease made earlier and lying
open, or a line a later step folds.

## The diagram: `diagram`

```sh
node scripts/fold.mjs diagram https://origami.me/cup/ --out /tmp/fold-work/cup/diagram
```

It downloads the page and writes, into a folder that must be outside the repository:

| File | What it is |
| --- | --- |
| `steps.md` | the credit and URL, then each step's number, words and picture names |
| `diagram.png` | every step's line drawing on one sheet, numbered, with the finished model last |
| `step-01.png` ... | each step's drawing (a step with two has `step-10.png` and `step-10b.png`) |
| `photo-01.jpg` ... | the photo or clip frame of real paper, where the page has one |
| `video-08.mp4`, `video-08.png` | a step's video, and with ffmpeg 12 frames from it, evenly spaced, each numbered and captioned with its time. A second video under one step is `video-08b.mp4`; `video-finished.mp4` is the finished model's; `video-other-1.mp4` is one under no step |
| `finished.png`, `finished-photo.*` | the finished model |
| `steps.json`, `page.html` | the same steps for `render --beside` (each with `videos: [{ "file", "frames" }]`, frames null without ffmpeg), and the page as downloaded |

It prints one line a step, so a step with `NO DIAGRAM` or a number out of order shows at once. It reads
origami.me's pages, and any page whose steps sit under "Step N" headings. On a page with neither it guesses
from "Step N" in the text, prints `GUESSED`, and every picture then needs checking against the page. It
exits 1 when a step has no drawing or a download failed. `steps.md` names each step's video
(`Video: video-08.mp4 (frames: video-08.png)`, or `(no sheet of frames)` without ffmpeg), and the console
prints `Videos: step 8: video-08.mp4.` A VideoPress player is looked up at public-api.wordpress.com; if
that host is blocked, the video is listed under the downloads that failed.

If the site answers with a bot check, it waits 15, 30 and 60 s, trying again after each and saying so:
`The site answered with a bot check ("Bot Verification"), not the page. Waiting 15 s, then trying again
(1 of 3).` After four tries it prints `Tried 4 times over 105 s.` and asks you to wait a minute and run it
again. A run can take nearly two minutes: do not give it a short timeout. If the host is blocked, have it
allowed (`CLAUDE.md`); do not read a copy elsewhere.

## Looking: `render`

`render` draws the model with the real web component in a headless browser (it needs Playwright) and prints
the paths of the PNG files. Open them with your Read tool.

| Command | Writes |
| --- | --- |
| `render m.ts` | `sheet.png`: every step at its end, captioned, 6 to a row; `final.png`: the finished model, 720 px |
| `render m.ts --step "Fold@0.5"` | without `--beside`: adds that moment to `sheet.png` (repeat the flag for more) |
| `render m.ts --strip "Fold" --frames 8` | `strip-<k>.png`: one step from 0% to its end (repeat `--strip` for more steps) |
| `render m.ts --big "Fold@0.5"` | `big-<k>-50.png`: one moment at 720 px (repeat for more) |
| `render m.ts --beside <diagram dir>` | also `beside.png`: a row for each diagram step, with the diagram's picture of the fold, its picture of the result, and the model at the end of the step that has that `diagram` number |
| `render m.ts --beside <diagram dir> --step 8` | only `beside-step-08.png`: diagram step 8 alone, 1408 px wide. Its full words; each of its pictures in its own cell; its result (the next step's first picture); then the model at the end of every model step whose `diagram` is 8, in order, captioned `Model <k>: <label>`. Repeat `--step` for more |

`--beside` takes the folder `diagram` wrote. A long model is cut into `beside-1.png`, `beside-2.png` and so
on, four steps each, and the command prints which diagram steps each holds
(`beside-1.png    diagram steps 1, 2, 3, 4`). It also lists the diagram steps no model step names (red, "not
in the model"), the ones left out on purpose (grey, with the reason), and the model steps whose `diagram`
number is not on the page.

Look at `beside-step-NN.png` after every step: the model's cell and the result should show the same paper.
Look at `beside.png`, or every `beside-N.png` of a long model, for the final proof. With `--beside`, `--step` takes only a diagram step's
number: `--step 8`, never a label.

```
$ node scripts/fold.mjs render evals/round2/cup/cup.ts --out /tmp/cup/out --beside /tmp/cup/diagram --step 3
/tmp/cup/out/beside-step-03.png    diagram step 3: model step 2
```

With `--strip`, `--big` or `--beside --step`, only those pictures are drawn: `sheet.png` and `final.png` are
left as they were, so run a plain `render` again after a change. `<k>` is the step's number in check's list,
which is not the diagram's number: each path is printed with its step's label and diagram number beside it.

Other options: `--out <dir>`, `--look paper|ink|graphite|blueprint`, `--front "#E4685A"` (the coloured
side), `--size 260` (pixels per frame), `--cols 6`. The outro's frame in `sheet.png` is usually blank: the
outro fades the model out.

## What `check` does not see

A model can pass every check and still be wrong. These were all tried:

- **The wrong layer on top.** The check trusts your `s.layer` calls and the engine's own stacking. With all
  `s.layer` lines removed, the frog still passes, but `stack` at (0.1, 0.1) after "Fold the sides to the
  centre" puts the body flaps over the front legs instead of under them. Find it by looking at the render,
  then `stack` the point.
- **The wrong side of the paper.** A `toward` with the wrong sign folds the flap behind instead of in front.
  Where the flap had no paper under it, the paper holds together and nothing is reported (where it had,
  see THROUGH). The colour in the picture tells you.
- **Two moving flaps that cross** when each is a single face (see ORDER), and **paper that goes through
  a part that is tilted or moving** (THROUGH looks only at a flat flap and the still paper it lies on).
- **The wrong model.** Only the picture beside the diagram tells you that.

The snippet test (`test/snippets.test.ts`) runs TEAR, ORDER, CANCEL and THROUGH only. Run `check` on a snippet
yourself for IDLE, SHEET, the notes and type errors.
