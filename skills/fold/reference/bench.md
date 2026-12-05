# The bench: check, look, inspect

The bench is one script, `scripts/fold.mjs`. It builds your model file with the engine and tells you what
the paper does. Run it from the repository root. Run from another folder, the commands it prints still run
as printed there: they name the bench by its path from that folder (in full when the folder is outside the
checkout and does not hold it) and the model as you typed it. Every command but `diagram`, `measure` and `zoom` takes
the path to a model file: a `.ts` file that imports from `'origami-loaders'` and exports a function that
returns `F.compile()`.

```sh
node scripts/fold.mjs diagram https://origami.me/cup/ --out /tmp/cup/diagram   # the diagram's steps and pictures
node scripts/fold.mjs new    evals/cup/model.ts            # a starting file
node scripts/fold.mjs check  evals/cup/model.ts            # steps, problems, notes
node scripts/fold.mjs render evals/cup/model.ts --out /tmp/cup   # pictures to look at
node scripts/fold.mjs render evals/cup/model.ts --out /tmp/cup --big "3@0.5" --mark 4,7   # one moment, faces 4 and 7 outlined
node scripts/fold.mjs dump   evals/cup/model.ts "Fold the" --at 0.5   # every face at one moment
node scripts/fold.mjs stack  evals/cup/model.ts 3 0.2,-0.5 # the layers under one point
node scripts/fold.mjs where  evals/cup/model.ts 3 0,0 0.5,0.5   # where sheet points lie in the model
node scripts/fold.mjs log    evals/cup/model.ts            # the model's check and render runs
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
  `SIZE`, `LOOP`, `LINE`, and an `ORDER` shorter than one frame) do not change the exit code, so read them.
- Every `check` and `render` adds one line to a log outside the repository ("The log", below).

## The working loop

Write the model one diagram step at a time. A model written in one go fails in ten places at once, and none
of the messages is clear.

1. **Add one step.** Copy the diagram's step number into `diagram` and its words into `label`, so the
   bench's output lines up with the diagram.
2. **`check`.** Fix every problem before going on, the first failing step first: check names it. A tear
   in step 4 makes every later step wrong. A step you cannot make pass ends the model: delete it and every
   step after it, and report it (`SKILL.md`, rule 9). Never fold on top of a failing step.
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
$ node scripts/fold.mjs check skills/fold/snippets/bench-start.ts
4 steps, 2 faces in the finished model, 3.5 s a loop, built in 3 ms

  0  #1   Start with a square                    0.70 s  the view changes  [intro]
  1  #2   Fold in half                           0.80 s  50% of the paper moves
  2  #2   Finished                               1.20 s  holds
  3  #2   Away                                   0.80 s  the view changes  [outro]

The fold check passes. At 40 moments in every step, no crease comes apart, no flap goes through the paper
it lies on, and, where no other paper covers them, no layer is drawn over one nearer the eye for a frame
or longer. No fold undoes itself. A fault shorter than a fortieth of its step can fall between the
moments. It does not know what the model should look like: render it and compare with the diagram.

  LOOP  the whole loop is 3.5 s. It should be 8 s at least and 25.0 s at most. ...
  SIZE  finished, the model is 2.00 wide and 0.88 tall on screen, centred at (0.00, 0.44), in a frame 3.2 across. ...

Log: /tmp/fold-log/bench-start-92c1458e.jsonl, run 1 of this model. Its runs: node scripts/fold.mjs log skills/fold/snippets/bench-start.ts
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
- Problems come next, one entry per step and kind. TEAR, THROUGH and CANCEL give the first moment the
  check sees the problem. ORDER says where in the step the fault runs and how long it lasts (ORDER,
  below). An entry that names faces ends with a line
  `To see it: node scripts/fold.mjs render <model> --big "K@U" --mark a,b`: step K at that moment, with
  those faces outlined and numbered (for CANCEL, `--strip "K"`: a row of frames through the step, since
  the face ends where it began). Copy the line, add `--out <scratch dir>` (without it the picture goes in
  `out/` beside the model), run it, open the picture. The model path is the one you typed, in single
  quotes when the shell would split it. Run from another folder, the line starts with the bench's path
  from that folder instead of `scripts/fold.mjs`.
- After the problems, the gate line names the first failing step ("The gate", below). Then the notes. The
  last line says where the run was logged.
- A pass means the check found no problem at the moments it looks at: 40 in every step, each fortieth of
  it, the last at 0.999 (CANCEL compares the step's end with its start). Tearing and THROUGH also look
  12 more times inside a joint's `at` window when it holds fewer than 12 of the 40, as a window shorter
  than about 0.3 of the step does. A fault shorter than the gap between two moments can fall between
  them. "No flap
  goes through the paper it lies on" stands for all three THROUGH tests: two parts that meet during the
  step must not cross either, and two faces joined along a crease must not fold past flat (THROUGH,
  below). A pass does **not** mean the layers are the right ones, the right side of the paper shows, or
  the model is the model in the diagram, and it does not prove that no paper went through paper: THROUGH
  lists what it does not test. See "What check does not see" at the end.

## The gate: the first failing step

After the problems, `check` names the first step that fails and the steps folded on top of it:

```
First failing step: 1 "Fold the right side over". Clean up to step 0. Step 2 is built on it. Fix step 1, or end the model at step 0, before you fold more (SKILL.md rule 9).
```

A failing step is one with a TEAR, THROUGH, ORDER, CANCEL or IDLE problem. An ORDER note (shorter than a
frame) does not count. SHEET, DIAGRAM and LEFT OUT fail the check but belong to no step, so a fresh file
from `new` gets no gate line. With several later steps the line says `Steps 3 to 9 are built on it`; for
step 0 it has no "Clean up to" sentence and says `Fix step 0 before you fold more`; for the last step,
`No step comes after it yet: fix it before you add one`. The outro counts as a step built on it.

What to do: fix step K before anything after it. Its fault can cause the problems the later steps show.
If you cannot fix it, delete step K and every step after it, so the model ends at step K-1, and report
step K and what you tried. `render` stamps every frame after step K (see "Looking: render").

**The go-back line.** When five `check` or `render` runs of one model file in a row have failed first at
the same step (the same number and label), both commands print one more line under the gate line, on
every run from then on:

```
5 runs in a row have failed at step 1. Before you try more numbers: is step 0 right? Is step 1 the fold the diagram names? Is a solved angle (vertex(), track(), a 'free' sign) on the wrong one of its two ways?
```

For step 0 the first question is left out. A run that passes, or that fails first at another step, starts
the count again; a run whose model did not build is passed over. Answer the three questions before you
change another number:

1. `render --beside <diagram> --step <N>`, N the diagram number of step K-1, and compare your model with
   the diagram's result. A wrong layer there can make step K impossible.
2. Reread step K's words and the next picture, and name the verb again (`SKILL.md`, Phase 2). A pull built
   as a reverse fold fails however its numbers are tuned.
3. Where step K solves an angle, try the other way: `'behind'` for `'ahead'` as the third argument of
   `vertex(...).drive`, or the other `sign` on a `'free'` angle (`engine.md`, `vertex`, "The two ways").

## The log: `log`

Every `check` and `render` run appends one line of JSON to a log outside the repository: the file
`$FOLD_LOG` names when it is set, otherwise `<system temp folder>/fold-log/<model name>-<8 hex digits>.jsonl`,
one file per model path (on Linux, `/tmp/fold-log/...`). A `FOLD_LOG` inside the repository, or behind a
link into it, is refused, and so is one that cannot be written: the run stops before the check, with exit 1.
`check` and `render` end with the log's path. Only `check` and `render` are logged, not `dump`, `stack` or
`where`. A line:

```
{"time":"2026-12-05T08:23:56.540Z","file":"/tmp/fold-work/next-skill/cases/tear2.ts","hash":"cc1dbe2f09462d7c","command":"check","ok":false,"first":{"step":1,"label":"Fold the right side over","diagram":2},"problems":[{"step":1,"label":"Fold the right side over","kinds":["TEAR"]},{"step":2,"label":"Finished","kinds":["TEAR"]}],"typeErrors":0}
```

`time` is when the run began, `hash` the first 16 hex digits of the SHA-256 of the model file's text (not
of files it imports), `ok` whether the check passed (for `check`, with no type error either), `first` the
first failing step or null, `problems` each failing step's kinds (step null for SHEET, DIAGRAM and LEFT
OUT). `typeErrors` is on `check` lines only, and `error` holds the first line of the message when the
model did not build. A line is written when its run ends.

`log <model.ts>` sums them up, here after five failing checks, a render, a fix and a passing check:

```
$ node scripts/fold.mjs log tear2.ts
/tmp/fold-work/next-skill/cases/tear2.ts: 7 runs in /tmp/fold-work/next-skill/log-hint.jsonl
  check   6 runs, 5 failed
  render  1 run, 1 failed
  From the first run to the last: 22 s (2026-12-05 08:23:56 to 08:24:18 UTC).
  2 versions of the file's text.

Every run, oldest first:
     1  2026-12-05 08:23:56  check   cc1dbe2f  fails at step 1 "Fold the right side over"
     ...
     6  2026-12-05 08:24:04  render  cc1dbe2f  fails at step 1 "Fold the right side over"
     7  2026-12-05 08:24:18  check   ffc13542  passes

Runs that failed, by their first failing step:
  step 1 "Fold the right side over" (diagram 2): 6 runs
```

Read it with the same `FOLD_LOG` the runs had. With no runs it says `No runs of <file> in <log>.`

## The playbook

Each entry quotes the real output of a tiny model broken on purpose, and the lines that break it. Then:
what it means on the paper, how to find the cause, and the fix. Each was run as a file in a scratch
folder, from that folder, so the model's path in the `To see it` lines is short. From there the bench
prints its own path in full; here it is written `scripts/fold.mjs`, as it reads from the root.

### TEAR: a crease comes apart

```
TEAR  step 1 "Fold the right side over" at 5%: crease 4 opens by 0.0047. The crease runs (0.000, 0.000)
to (1.000, 0.000) on the sheet, between face 0 at sheet (0.000, 0.500) and face 1 at sheet (0.500, -0.500).
One of them moved and the other did not, or they turned about different lines.
    To see it: node scripts/fold.mjs render tear.ts --big "1@0.04995" --mark 0,1
```

Broken by folding the bottom up, then folding the right side over with `where: (f) => !f.up`, which takes
only the front layer. The same crease is open again in step 2, "Finished", so check lists a second TEAR
there, and the gate line names step 1.

- **On the paper:** two faces joined by a crease drift apart, more than 0.002. Real paper cannot do this.
  `render --strip` shows a layer peeling away and uncovering the layer behind it.
- **Read the moment.** At 2% to 10%: one part moved and the other was left behind. Part way (30% to 70%)
  and not at the end: both parts end in the right place but turn about different lines on the way, as in
  a squash or a reverse fold built from separate folds.
- **Find the cause:** the two faces it names are the two parts of the paper. Run the `To see it` line to
  see them outlined at that moment. `stack` a point where they overlap, at the end of the step before, to
  see both layers:

  ```
  $ node scripts/fold.mjs stack tear.ts 0 0.5,0.5
  Step 0 "Fold the bottom up": 2 flat layers at model (0.5, 0.5), top first.
    face   1  from sheet (0.500, -0.500)    facing down  layer 1
    face   0  from sheet (0.000, 0.500)     facing up  layer 0
  ...
  To see these faces outlined, with their numbers: node scripts/fold.mjs render tear.ts --big "0@0.999" --mark 1,0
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
sheet (0.000, -0.500)).
    To see it: node scripts/fold.mjs render cancel.ts --strip "0" --mark 1
```

Broken by writing a crease as one step: a fold, then a hinge back about the same line in the same step.

- **On the paper:** the face moves and ends where it began. Here the two hinges cancel at every moment, so
  the paper never moves at all, though the step row still says "50% of the paper moves".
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

Broken by `where: (f) => !f.up` on a fresh sheet: no face faces down yet. The step row says "under 1% of
the paper moves". IDLE names no face, so it has no `To see it` line.

- **On the paper:** nothing happens. Every step after it starts from the wrong shape.
- **Find the cause:** `dump` the step before (or step 0 with `--at 0`) and read each face's sheet centre,
  facing and position. Test your filter against those rows by hand. Then check that `side` is a point on
  paper that should move, in model space (where the paper lies now, not where it lay on the flat sheet).
  `fold` also skips faces that are not flat; look for a `TILT` note on an earlier step.
- **Fix:** correct the filter, the side point or the line. An empty selection is never an error in the
  engine, so this line is the only warning you get.

### ORDER: a far layer is drawn over a near one

```
$ node scripts/fold.mjs check evals/round2/butterfly/butterfly.ts
...
ORDER  step 20 "Push the bottom edge up" from 7% to 95% of the step, in 5 runs; the longest is 661 ms
unbroken, from 7% to 54%. At 31%: 3 overlaps painted back to front where they show, the largest first:
    face 57 (sheet (0.403, -0.542)) is drawn over face 53 (sheet (0.639, -0.583)), which is nearer the eye.
    They overlap by 0.014 on screen. Both move in this step, on different joints (face 57 on 0, face 53 on 3).
    ...
    To see it: node scripts/fold.mjs render evals/round2/butterfly/butterfly.ts --big "20@0.31" --mark 57,53,43,25,45,27
THROUGH  step 20 "Push the bottom edge up" at 7%: face 34 turns past flat into face 37, about crease 68,
which the two share: 0.75° past flat here, and 180° at most in this step. Both move, on different joints.
Two faces joined along a crease fold until they lie flat on each other, and no further. The crease runs
(-0.500, -1.000) to (-0.500, -0.966) on the sheet, between face 34 at sheet (-0.555, -0.989) and face 37 at
sheet (-0.236, -0.960).
    To see it: node scripts/fold.mjs render evals/round2/butterfly/butterfly.ts --big "20@0.074925" --mark 34,37
```

That is the butterfly's diagram step 8, from the second round of test models.

**Where in the step, and how long.** Paint order is looked at 40 times in every step. When a step has a
fault, check looks at that step again, at least every 1/200 of it and at least every 5 ms, and groups the
faulty moments next to each other into runs. Each end of a run is placed by halving the gap to the clean
moment beside it 5 times. The line then says:

- `from A% to B% of the step`: from the start of the first run to the end of the last. When both round to
  the same percent, `at A% of the step`.
- `N ms unbroken` when there is one run. With more: `in R runs; the longest is N ms unbroken, from D% to
  E%`. The time is at speed 1, from the step's `duration`. "Unbroken" is at the 5 ms spacing: a shorter
  gap in the fault can be missed.
- `At C%:` a moment in the middle of the longest run, with as many decimals as keep it inside the run and
  the fault there (`At 60.5%`). The pairs after it are worked out at that moment, and the `To see it` line
  draws it: `--big "K@0.605"`.

**A frame or longer.** A fault whose longest run lasts at least one frame at 60 Hz (17 ms) is a problem.
A shorter one is listed first among the notes, and the check passes:

```
ORDER  step 1 "Lift it and lay it back" from 60% to 61% of the step, 10 ms unbroken. That is shorter than
one frame at 60 Hz (17 ms), so at that rate a loop draws it in one frame at most, and some loops miss it.
At 60.5%: a packet's layers are painted inside out: ...
```

That note is from a test model in `test/bench.test.ts`, built to have a 10 ms fault. Of the models in
this repository, only round 1's samurai helmet has one (below). With several runs it says `draws each
run`; just under 17 ms the time has one decimal (`16.6 ms`). Look at a note once with its `To see it`
line; it does not stop the model. A fault shorter than a fortieth of its step can fall between the 40
moments and is not found at all.

**Only what shows counts.** A pair painted the wrong way round is a fault at a moment only where some of
its overlap shows: at least 0.0002 of it on screen (the size below which ORDER ignores an overlap) must be
left once every face painted after both is cut away. Where paper drawn after both covers the whole
overlap, the picture is the same whichever way round the two are painted, so that pair prints nothing:
there is nothing to fix. If a later change uncovers it, the check reports it then. A moment whose pairs
are all covered is not faulty, and the runs and the frame rule are worked out from what is left. This
holds for both kinds of ORDER: back to front, and a packet painted inside out.

What is left is judged by width too. Only the part of it half a pixel wide or more counts, and that part
must have the 0.0002. The pixels are those of the bench's 720 px pictures (`render --big`, `final.png`):
one pixel is 3.2/720 view-box units. A strip under half a pixel wide never counts, however long, whether
paper drawn after both lies along both its sides, along one, or along none. Such a strip covers less than
half of each pixel it crosses along a row or column of pixels, and less than 0.6 of one at any slant.
Beside the corner of a face drawn after both, the line falls between 0.35 and 0.5 pixel. A strip half a
pixel wide or more counts in full, but for a little at its corners. 0.0002 is about 10 pixels, so where a
fault grows from nothing, at the ends of a run, a few pixels can be drawn wrong before it counts.

When part of a pair's overlap is covered, its line says how much shows: the whole area left once paper
drawn after both is cut away, thin strips included, not only the part half a pixel wide. Round 1's
samurai helmet, run from the root:

```
ORDER  step 7 "Fold the last corner up and tuck it in" from 81% to 83% of the step, 14 ms unbroken. That is
shorter than one frame at 60 Hz (17 ms), so at that rate a loop draws it in one frame at most, and some
loops miss it. At 82%: 4 overlaps painted back to front where they show, the largest first:
    face 8 (sheet (0.614, 0.220)) is drawn over face 9 (sheet (0.780, 0.053)), which is nearer the eye.
    They overlap by 0.116 on screen, and 0.085 of that shows: paper drawn after both covers the rest.
    Neither face moves in this step.
    ...
    and 1 more
    To see it: node scripts/fold.mjs render evals/round1/samurai-helmet/samurai-helmet.ts --big "7@0.82" --mark 8,9,2,1,10
```

The clause after the overlap appears only when the two numbers differ as printed. An area of 0.001 or
more prints with three decimals; a smaller one with two figures (`They overlap by 0.00089 on screen`).

**How each pair moves.** The line lists up to three pairs, the one with most showing first, then
`and N more`. Each pair ends with how the two faces move:

- `Face X moves in this step; face Y stays still.` A flap moving through still paper: the other `toward`,
  stagger it, or `s.tuck`.
- `Both move in this step, on different joints (...)`. Two parts moving through each other: the motion is
  wrong. For a collapse beside a flap folded flat earlier, see `folds.md`, "A collapse beside a flap
  already folded flat".
- `Neither face moves in this step.` or `They move together in this step (the same joints)`, with or
  without `and share an edge`. These two faces do not move against each other. Look first at what does
  move in this step: paper going through paper there can upset the order of faces that stay still.
  `s.layer` on such a pair can make the check pass with the motion still wrong, since a forced order holds
  against the motion (`engine-layer.ts`). Strip the step before you reach for `s.layer`. If nothing in
  this step moves near them, `stack` the step before: the order may have been wrong since then.

**ORDER and THROUGH on one step.** The butterfly's step 20 has both. ORDER names three pairs, each two
faces on different joints. THROUGH names face 34 and face 37, joined along crease 68: by 7% face 34 has
turned on past flat into face 37, and later in the step that crease turns all the way round. That is
paper through paper, and the THROUGH line is the one to fix: change the motion, not the layer order. The butterfly's author read the ORDER line
as a false positive and folded six more steps on top of it. It was not one: the motion followed the wrong
one of the vertex's two ways (`folds.md`, "A collapse beside a flap already folded flat").

The smallest broken case: crease the sheet across the middle, then fold both sides in at the same moment, on lines
0.8 apart, with flaps 0.6 wide:

```ts
s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1 });
s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1 });
```

```
ORDER  step 3 "Fold both sides in" from 55% to 87% of the step, 290 ms unbroken. At 71%: 1 overlap painted
back to front where it shows, the largest first:
    face 2 (sheet (0.700, 0.500)) is drawn over face 3 (sheet (-0.700, -0.500)), which is nearer the eye.
    They overlap by 0.003 on screen. Both move in this step, on different joints (face 2 on 1, face 3 on 0).
    To see it: node scripts/fold.mjs render two-hands.ts --big "3@0.71" --mark 2,3
THROUGH  step 3 "Fold both sides in" at 55%: face 0 and face 2 pass through each other, each crossing the
other inside its outline. They did not lie on each other when the step began: they meet during it. Both
move, on different joints (face 0 is at sheet (-0.700, 0.500); face 2 is at sheet (0.700, 0.500)).
    To see it: node scripts/fold.mjs render two-hands.ts --big "3@0.54945" --mark 0,2
```

The THROUGH line names the cause: the two flaps cross. Without the crease each flap is one face, no paint
order goes wrong, and THROUGH alone reports it (THROUGH, "Two parts that meet during the step").

- **On the paper:** the renderer draws flat pieces of paper back to front. When two pieces pass through each
  other, no order is right, and part of the far flap shows over the near one. In `render --strip` the
  top half of one flap is in front and the bottom half behind.
- **Find the cause:** run the `To see it` line, then `render --strip "<label>"` and look at the frames the
  run covers. `dump` at the moment named (`--at 0.71`) gives each face's position and how far open each
  crease is. The two sheet points name the flaps. Then ask what real paper does: one hand lands first, or
  one flap goes under the other.
- **Fix:** do not let paper pass through paper. Stagger the folds like two hands, so one flap lands before
  the other arrives. `snippets/bench-two-hands.ts`:

  ```ts
  s.fold([-0.4, -1], [-0.4, 1], { side: [-1, 0], toward: 1, at: [0, 0.6] });
  s.fold([0.4, -1], [0.4, 1], { side: [1, 0], toward: 1, at: [0.4, 1] });
  ```

  When the left flap lands, at 0.6, the right one has turned 21°. Each flap is narrower than the gap
  between the lines, so the left one lands clear of the right one's crease. Had it landed across that
  crease, it would lie on paper the right fold lifts, and that paper would go up through it: THROUGH
  reports that too ("which it came to lie on", below). The hand that lands later ends on top. For the
  other on top, swap the windows; do not force it with `s.layer`, which holds against the motion and
  still passes the check (`engine-layer.ts`). Make every step end flat (180°), so no face is left
  standing in the way of a later fold.

The other ORDER is about one packet of layers that turns as one:

```
ORDER  step 1 "Fold the right half over" from 48% to 100% of the step, 521 ms unbroken. At 74%: a packet's
layers are painted inside out: 1 overlap(s) in a packet turning as one, e.g. face 2 drawn over face 1, which
lies nearer the eye in the packet (face 2 is at sheet (0.500, -0.500); face 1 is at sheet (0.500, 0.500)).
They move together in this step (the same joints), and share an edge.
    To see it: node scripts/fold.mjs render packet.ts --big "1@0.74" --mark 2,1
```

Broken by folding the bottom up, then folding the right half of both layers over with
`s.layer((f) => f.sheet[0] > 0 && f.sheet[1] < 0, (f) => f.sheet[0] > 0 && f.sheet[1] > 0)` in the same
step. That keeps, at the end, the order the packet had at the start. A packet that turns over ends in the
reverse order.

- **On the paper:** a flap of two or more layers turns over, and for part of the turn its inner layer is
  drawn over its outer one. A flap coloured on both outer faces flashes white.
- **Whose fault:** layers that turn together keep their order along the packet's own normal, so seen from
  the other side the order reverses as the packet passes 90°. The player does this for every fold that ends
  flat, and for a flap that stands past edge-on on the way and lands the same side up, such as a squashed
  flap that swings out. If you see this message, the packet ends in an order that is not the reverse of
  how it started: an `s.layer` that splits it or keeps its old order, as here, or a fold that ends
  standing. Run `stack` at the end of the step. Remove or swap the `s.layer`; if there is none, say what
  you see when you report it.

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

### THROUGH: paper goes through paper

```
THROUGH  step 3 "Flick" at 27%: face 1 turns past flat into face 0, about crease 3, which the two share: 7.1°
past flat here, and 22° at most in this step. Face 0 stays still. Two faces joined along a crease fold until
they lie flat on each other, and no further. The crease runs (-0.820, -0.180) to (0.000, -0.400) on the
sheet, between face 1 at sheet (-0.273, -0.527) and face 0 at sheet (-0.353, 0.172).
    To see it: node scripts/fold.mjs render flick-flap.ts --big "3@0.274725" --mark 1,0
```

Broken by `ease: 'flap'` in place of `'breathe'` on the flick in `snippets/fold-flick.ts`.

- **On the paper:** a flap that lies flat on a layer can lift off it and come back. It cannot swing the
  other way, into that layer. Here the tail lies under the body, and `flap` swings to both sides of rest,
  so half of each beat takes the tail up through the body. The tail and the body are joined along the
  tail's crease, so the crease test (below) names it: the crease folds on past flat.
- **What is checked:** three tests, at each of the 40 moments, and at 12 more inside the `at` window of any
  joint whose window holds fewer than 12 of the 40 (a window shorter than about 0.3 of the step). A step
  with solved (`'free'`) angles gets no extra moments. Each step gets one THROUGH line at most: from
  whichever test finds paper through paper first.
  - *The side test.* Every face that moves and starts the step flat, against every flat face on other
    joints that it lay on or under when the step began, whether that face stays still or moves too. "lay
    on" and "lay under" are in +z terms, as in `stack`. Each pair is tested in the frame of the face lain
    on, and two faces that both move are tested both ways. Only paper over the other face counts: more than
    0.02 past its plane, over at least 0.001 of it. A pair that stops overlapping learns its side again when
    the two next overlap, so the two layers of a point can open out flat and meet the other way round, as in
    a reverse fold. So does a face that goes round the other's edge between two moments, as paper lying
    across a crease does when the paper past the crease folds away under it. The line reads
    `face A passes through face B, which it lay on when the step began` (or `lay under`).
  - *The crossing test.* Every other pair of faces on different joints that share no edge, one of them
    moving at least, must not cross: each may not reach more than one layer (0.0015) past the other's plane
    on both sides of it, inside the other's outline. This sees two flaps that meet during the step, flat or
    tilted. Two faces that come to lie in one plane during the step, as a flap does when it lands on paper
    beside it, join the side test from then on: each moving one must stay on the side it came from. That
    sees a later fold in the same step lift paper up through a flap that landed on it. A pair on the side
    test's list gets the crossing test only while the two are apart.
  - *The crease test.* Two faces joined along a crease fold until they lie flat on each other, and no
    further. Each crease's fold angle is followed from the flat sheet (0°) through every moment looked at,
    so a crease folded flat one way is told from one folded flat the other way, tilted or flat. In a step a
    crease may fold up to 180° either way, or as far as it was folded when the step began if that is
    further. More than 0.01° beyond that is reported, at the first moment it happens, if the crease is shut
    then. A crease that has come open (by more than 0.002, as TEAR measures) is TEAR's. Where a crease
    turns more than 90° between two moments, the check also looks halfway between, up to 8 times. The line
    names the moving face first, then `Face B stays still` or `Both move, on different joints`. When an
    earlier step left the crease past flat, ` It began the step N° past flat.` follows `at most in this
    step.`, and the numbers after `past flat` count from flat, not from there: fix that earlier step first.

  Not checked:
  - A flap turned into a tilted layer it lay on, about a line on that layer, unless that line is the
    crease that joins the two: the crease test sees that, tilted or not.
  - A flap that lands on paper beside it and goes on past flat about a crease lying on that paper, where
    the flap and that paper are not the crease's two faces, unless one of the moments falls where the two
    lie exactly in one plane. Where they are the crease's two faces, the crease test sees it.
  - Faces that share an edge get neither the crossing test nor the side test for paper that lands. Only
    the crease test looks at them, so they are checked for folding past flat about that edge and nothing
    else.
  - Anything that happens between two moments: a crossing that starts and ends there, or a crease that
    goes past flat and back. In a short `at` window the moments are closer (above), but in a joint that
    runs over the whole step they are a fortieth of it apart.

  For those, look at a strip.
- **When the other layer moves too,** the line says so. Two flaps folded in from both sides, the right one
  over the left where they overlap, then both opened 90° at once:

  ```
  THROUGH  step 2 "Open both flaps" at 22%: face 0 passes through face 2, which it lay under when the step
  began and which also moves, on different joints (face 0 is at sheet (-0.700, 0.000); face 2 is at sheet
  (0.700, 0.000)).
      To see it: node scripts/fold.mjs render two-flaps.ts --big "2@0.224775" --mark 0,2
  ```

  The lower flap's free edge rises through the upper flap. With the upper flap opened first
  (`at: [0, 0.5]`) and the lower one after it (`at: [0.5, 1]`), the check passes.
- **After the two had moved apart,** the side is the one learnt when they met again. Two flaps that both
  open out flat, the right one closing first (`at: [0.4, 0.6]`) and the left closing flat over it
  (`at: [0.6, 0.8]`); then the right one opens 30° again (`at: [0.8, 1]`), up through the left flap that
  now lies on it:

  ```
  THROUGH  step 2 "Swap the flaps" at 86%: face 0 passes through face 2, which it met again at 71% of the
  step, after the two had moved apart, and which also moves, on different joints (face 0 is at sheet
  (-0.700, 0.000); face 2 is at sheet (0.700, 0.000)).
      To see it: node scripts/fold.mjs render met-again-lift.ts --big "2@0.861231" --mark 0,2
  ```

  (That model also gets a CANCEL: the left flap opens and closes again in one step.) When the face met
  again stays still, the sentence ends at `moved apart`. Had the left flap closed 20° too far instead,
  the crease test would name it first: `face 0 turns past flat into face 1, about crease 1, ...`, at 92%.
- **Two parts that meet during the step.** The crossing test words it differently. Both sides of an
  uncreased square folded in at the same moment, on lines 0.8 apart, with flaps 0.6 wide:

  ```
  THROUGH  step 1 "Fold both sides in" at 55%: face 0 and face 2 pass through each other, each crossing the
  other inside its outline. They did not lie on each other when the step began: they meet during it. Both
  move, on different joints (face 0 is at sheet (-0.700, 0.000); face 2 is at sheet (0.700, 0.000)).
      To see it: node scripts/fold.mjs render at-once.ts --big "1@0.54945" --mark 0,2
  ```

  The moving face is named first. With one face still, the last sentence is `Face A moves; face B stays
  still`. Two faces that lay one on the other when the step began, or came to, and moved apart before
  they cross, get `They lay one on the other when the step began, moved apart, and meet again here` or
  `They came to lie one on the other at N% of the step, moved apart, and meet again here`. The fix is the
  two hands of ORDER above (`bench-two-hands.ts`).
- **Paper that landed during the step.** The same folds as two hands, on lines 0.6 apart with flaps 0.7
  wide, the left at `at: [0, 0.5]` and the right at `at: [0.5, 1]`. Each flap is wider than the gap, so
  the left one lands across the right one's crease, and the right fold then lifts paper up through it:

  ```
  THROUGH  step 1 "Fold both sides in" at 65%: face 0 passes through face 2, which it came to lie on at 50%
  of the step and which also moves, on different joints (face 0 is at sheet (-0.650, 0.000); face 2 is at
  sheet (0.650, 0.000)).
      To see it: node scripts/fold.mjs render lands-on.ts --big "1@0.64935" --mark 0,2
  ```

  On paper the second fold takes the first flap's tip with it. Write the two as two steps: the second
  `s.fold` then cuts every flat layer on its side of the line, that tip included, and the check passes.
  Where the diagram's flaps land clear of each other's creases, two hands in one step are right. A landing
  at the step's last moment (0.999) is not followed, since no moment comes after it.
- **A crease folded past flat.** The crease test's line. The right half of a sheet turned 200° about the
  middle, 20° past lying flat on the left half it is joined to:

  ```ts
  s.split(s.select(), [0, -1], [0, 1]);
  s.attach(s.select((f) => f.sheet[0] > 0), s.hinge([0, -1], [0, 1], [0.5, 0], 1, 200));
  ```

  ```
  THROUGH  step 0 "Turn the right half too far" at 67%: face 1 turns past flat into face 0, about crease 1,
  which the two share: 2.6° past flat here, and 20° at most in this step. Face 0 stays still. Two faces
  joined along a crease fold until they lie flat on each other, and no further. The crease runs
  (0.000, -1.000) to (0.000, 1.000) on the sheet, between face 1 at sheet (0.500, 0.000) and face 0 at sheet
  (-0.500, 0.000).
      To see it: node scripts/fold.mjs render overfold.ts --big "0@0.674325" --mark 1,0
  ```

  `N° past flat here` is how far at the moment named; `at most` is the most in the step. Read the step:
  a fold or hinge that turns too far needs less `deg`; one that turns the wrong way, into the paper it is
  joined to, needs the other `toward`; a wag needs `ease: 'breathe'`, away from that paper. With
  `It began the step N° past flat.`, an earlier step left that crease past flat: fix that step first. In
  a collapse driven from one angle, try the other of the vertex's two ways (`engine.md`, `vertex`, "The
  two ways"): in `fold-windmill-base.ts` and `fold-fish-base-folded.ts` the wrong way gives this line at
  2% of the step.
- **Find the cause:** run the `To see it` line, then `render --strip "<label>"`. The flap vanishes behind
  the layer, or shows through it, in the first frames. `stack <file> <step before> x,y` at a point on the
  flap says which of the two is on top.
- **Fix:** one of four, by what the step is.
  - A plain fold or hinge with the wrong `toward`, or one that turns too far: the flap turned into the
    paper under it, or into the paper it is joined to. Use the other `toward`, or less `deg`.
  - A wag or beat: `ease: 'breathe'` (one side of rest), turning away from the paper it lies on. `flap`
    is for a part with nothing against it on either side.
  - A flap that really does end behind the layer it lies on (a mountain fold of a top flap, an edge
    tucked under): turn it the open way, away from that layer, and say where it lands with
    `s.tuck(..., { under })` or `s.layer`.
  - Two parts that both move: stagger them with `at`, so one is out of the way before the other comes,
    and lands clear of the paper the other lifts; where it cannot, make them two steps. In a collapse
    driven from one angle, try the other of a solved angle's two ways (`engine.md`, `vertex`, "The two
    ways"), as the butterfly's repair did.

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
| `render m.ts --big "20@0.34" --mark 45,27` | with any of the above: faces 45 and 27 outlined, each with its number, on every frame drawn. Repeat for more |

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

**Frames built on a failing step.** `render` runs the fold check once before it draws, so it takes as long
as `check` more (on the crane, the largest example, about 3 s of a 6 s render here). When a step fails,
every frame of every later step carries a red band along its foot, `Built on failing step K`: on
`sheet.png`, `final.png`, strips, big frames and every row of `beside*.png`. Frames of step K and before
are not marked. The output then ends with the gate line, and the go-back line when it is due:

```
$ node scripts/fold.mjs render tear.ts --out /tmp/fold-work/next-skill/tear-out
/tmp/fold-work/next-skill/tear-out/sheet.png
/tmp/fold-work/next-skill/tear-out/final.png

First failing step: 1 "Fold the right side over". Clean up to step 0. Step 2 is built on it. Fix step 1, or end the model at step 0, before you fold more (SKILL.md rule 9).
Every frame of step 2 is stamped "Built on failing step 1" in red. The problems: node scripts/fold.mjs check tear.ts
Log: /tmp/fold-log/tear-8b08c1b6.jsonl, run 1 of this model. Its runs: node scripts/fold.mjs log tear.ts
```

`render` still exits 0 when the check fails: read its last lines.

**Faces outlined: `--mark`.** `--mark 45,27` draws faces 45 and 27 on every frame `render` draws, each
outline in its own colour with the face's number inside it, or beside it on a short line when the face is
too small. The numbers are the ones `check`, `dump`, `stack` and `where` print. The colours go in the
order the faces are given: blue, green, violet, black, teal, magenta, brown, navy, then again from blue.
Repeat `--mark` for more faces; a face given twice is drawn once. `render` then says which is which:
`Outlined, with their numbers, on every frame drawn: face 0 in blue, face 1 in green.`

The outlines are drawn on top of all the paper, so a face hidden under others is outlined just as a face
that shows. The picture says where a face is, not how much of it you can see. A pair that ORDER names has
some of its overlap showing, but that part can be a strip half a pixel wide at the edge of paper drawn
over both. `stack`
says which is on top.

Every problem that names faces ends with the command to draw them, and so do `stack` and `where`:
`To see these faces outlined, with their numbers: node scripts/fold.mjs render tear.ts --big "0@0.999" --mark 1,0`.
With more than 8 faces they add a second line that suggests marking only the first 6.

A wrong `--mark` stops `render` with exit 1:

```
--mark takes face numbers, as check, dump, stack and where print them, separated by commas: for example --mark 45,27, not "4x".
There is no face 7: the model has 3 faces, 0 to 2. --mark takes the face numbers check, dump, stack and where print.
```

## What `check` does not see

A model can pass every check and still be wrong. These were all tried:

- **The wrong layer on top.** The check trusts your `s.layer` calls and the engine's own stacking. With all
  `s.layer` lines removed, the frog still passes, but `stack` at (0.1, 0.1) after "Fold the sides to the
  centre" puts the body flaps over the front legs instead of under them. Find it by looking at the render,
  then `stack` the point.
- **The wrong side of the paper.** A `toward` with the wrong sign folds the flap behind instead of in front.
  Where the flap had no paper under it, the paper holds together and nothing is reported (where it had,
  see THROUGH). The colour in the picture tells you.
- **Paper through paper that THROUGH does not test.** A flap turned into a tilted layer it lay on, about
  a line on that layer that is not their crease, and the other cases THROUGH lists under "Not checked".
  Two flaps folded in from both sides at once, paper lifted through a flap that landed on it, and a
  crease folded past flat are reported (THROUGH); these are not.
- **A fault between the moments.** Paint order is looked at 40 times a step. Tearing and THROUGH are too,
  and 12 more times inside a joint's `at` window that holds fewer than 12 of the 40. A fault shorter than
  the gap between two moments, a fortieth of the step where no window is short, can fall between them.
- **A sliver of wrong paint.** ORDER counts only overlap that shows and is half a pixel wide or more, and
  0.0002 of it (about 10 pixels). A thinner strip drawn in the wrong order, or a smaller patch, passes.
- **The wrong model.** Only the picture beside the diagram tells you that.

The snippet test (`test/snippets.test.ts`) runs TEAR, ORDER, CANCEL and THROUGH only, and looks at paint
order at the package's four moments a step (`inspect()`'s default), not the bench's 40: a snippet can pass
the test and fail `check`. Run `check` on a snippet yourself, for that and for IDLE, SHEET, the notes and
type errors.
