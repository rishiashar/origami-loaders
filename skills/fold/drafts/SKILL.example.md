---
name: fold
description: "Write a traditional origami model for origami-loaders that folds the way real paper does, from a real step-by-step diagram, one step at a time on the bench (check, render, dump, stack). Use when asked to fold a model, add an origami model, write a model for origami-loaders, make a new <origami-loader model>, port a diagram to Folder/StepBuilder, or fix a model that tears, shows the wrong layer or looks wrong. Triggers on: fold a model, add an origami model, new origami model, write a model for origami-loaders, registerModel, Folder, StepBuilder, origami diagram, valley fold, mountain fold, crease, turn over, pleat, squash fold, petal fold, rabbit ear, inside reverse fold, outside reverse fold, pull, waterbomb base, preliminary base, bird base, fish base, kite base, blintz, tuck, TEAR, ORDER, CANCEL, FRAME."
---

# Fold

You turn a real origami diagram into a model file that the engine folds step for step. The paper has to do what the paper in the diagram does: same folds, same order, same layers showing. A model that looks right at the end but got there another way is wrong.

Part 1 folds one model start to finish, so you see every decision and every bench command with its real output. Part 2 is the procedure and the rules. Read both before your first model. Read `reference/lessons.md` once, all of it, before you write any code: each lesson in it cost a wrong model.

All bench commands run from the origami-loaders checkout: `node scripts/fold.mjs check|render|dump|stack|new <model.ts>`.

## Part 1: a cat face, start to finish

### 1. Find the diagram and confirm it is traditional

origami.me/cat-face: 8 steps, a diagram picture per step, and the page says "a traditional design". Download every step picture to a scratch folder (never into the repo) and put them side by side in one image, so you can compare a render with the right picture in one look. `reference/diagrams.md` says where to look and how to pull the steps out.

Gate: a real diagram, every step's picture on disk, and a source that says traditional (or names a designer who has given permission).

### 2. Read every step and name the fold

Write this table before any code. The verb decides the call, not what the picture looks like.

| Step | The diagram says | Fold | Call |
| --- | --- | --- | --- |
| 1 | top corner down to bottom corner | valley, whole sheet | `fold` |
| 2 | left and right corners down to the bottom | two valleys, two hands | `fold` ×2, overlapping `at` |
| 3 | the two bottom flaps up and out, tips past the top | two valleys on flaps only | `fold` with `where` |
| 4 | top corner down to where the ears meet | valley, not the ears | `fold` with `where` |
| 5 | turn the model over | change of view | `pose: { ry: 180 }` |
| 6 | bottom corner of the top layer up | valley, one layer | `fold` with `where` |
| 7 | tip of the white triangle down (nose) | valley, one flap | `fold` with `where` |
| 8 | last corner up and tuck it inside | valley, then layer order | `fold` + `s.layer` |

Gate: every step has a named fold, and every fold that is not plain has its technique in `reference/folds.md`. A step you cannot name is a step you have not read yet: look at the picture of the step after it.

### 3. Lay out the sheet and name its parts

White side up, diamond: `new Folder(pose, [[0, -1], [1, 0], [0, 1], [-1, 0]])` and `compile({ colourDown: true })`. Fold lines come off the pictures as fractions, written as named constants that say what was measured:

```ts
/** Step 3: the ear crease, measured off diagram 4 (ear tip at (∓0.48, 0.01), crease meets the centre at y = -0.38). */
const EAR_C = -0.383;
const EAR_E: P2 = [0.418, -0.582];
```

Then one function from a sheet point to the name of the part it belongs to. Every `where` in the model is written with it, because `f.sheet` never changes while face objects go stale at the next cut:

```ts
function part([x, y]: P2): 'base' | 'leftFlap' | 'rightFlap' {
  const q: P2 = [x, -Math.abs(y)]; // after step 1 the top half lies on the bottom half
  if (q[1] > q[0] && q[0] < 0) return 'leftFlap';
  if (q[1] > -q[0] && q[0] > 0) return 'rightFlap';
  return 'base';
}
```

Gate: you can say, for any sheet point, which named part it is in at every step.

### 4. One step, check, render, look, compare

`node scripts/fold.mjs new /tmp/work/cat.ts` writes a starting file. Steps 1 and 2 went in one at a time; each passed and each render matched its picture.

Step 3 went in first without `where`, and the check caught it:

```
2 problems:
  ORDER  step 3 "Fold the flaps up for ears" at 50%: 2 overlap(s) painted back to front, ...
  TEAR  step 3 "Fold the flaps up for ears" at 35%: crease 15 opens by 0.0044. The crease runs
        (0.000, 0.383) to (0.418, 0.582) on the sheet, between the faces at sheet (0.000, 0.655)
        and (0.272, 0.419). One of them moved and the other did not, or they turned about different lines.
```

`fold` cuts every flat face along the whole line, so both ear folds also grabbed the triangle behind the flaps, and both grabbed the bottom tip. The render showed a crumpled shape. The fix names the flap:

```ts
s.fold([0, EAR_C], [-EAR_E[0], EAR_E[1]], { where: (f) => part(f.sheet) === 'leftFlap', side: [0, -1], toward: 1, at: [0, 0.7] });
```

Step 4's line also crosses the ears, which now stick up past it, so it got `where: (f) => !isEar(f)` before it was ever run.

Step 8 is where the check passing meant nothing. It passed, and the large render (`render --big "Fold the last@0.999"`) showed a plain coloured triangle where the white muzzle should be. `stack` on that point:

```
Step 8 "Fold the last corner up and tuck it in": 4 flat layers at model (0, -0.6), top first.
  face   4  from sheet (0.000, 0.464)     facing down  layer 4
  face  13  from sheet (0.000, -0.464)    facing up  layer 3
  face  14  from sheet (0.000, -0.791)    facing down  layer 2
  face   3  from sheet (0.000, 0.800)     facing up  layer 0
```

"Top first" is +z. After the turn-over the viewer is on the −z side, so the tucked corner (face 3, layer 0) was nearest the eye, in front of the muzzle (face 14). A tuck goes behind. `s.layer(tucked, s.select(isMuzzle))` put it between muzzle and body, and the render then matched the finished photo. The first try, `s.layer(muzzle, tucked)`, changed nothing: the stack showed the same order, which is how you know to swap it.

Gate for every step: the check passes, and the end-of-step render matches the diagram's picture of the next step (a diagram shows the fold to make; the result is on the next picture).

### 5. The finish

The show: the ears twitch, each a `hinge` about its own crease with `ease: 'breathe'`, staggered with `at`. The first version tipped them toward the viewer. The check passed, and the strip showed the ears ending in front of the face: they lie behind it, so toward the viewer they went through paper. Away from the viewer (`toward: 1` after the turn) is right.

The frame: `check` ends with a SIZE line. At `s: 1.5` it read `1.58 wide ... centred at (0.00, 0.09)`. The turn-over step got `pose: { ry: 180, s: 1.9, ty: 0.66 }` and it read `2.03 wide ... centred at (0.00, 0.00)`.

The header comment says what the model is, where its folding sequence comes from, which corner becomes what, and what the engine cannot do here: the tuck. Layers trade places across the whole step, so for the second half of step 8 the corner is drawn over the muzzle before it ends behind it. That is written down, not hidden by changing the fold to a mountain fold the diagram does not have.

### 6. The final proof

```sh
node scripts/fold.mjs check  cat.ts                                   # passes, SIZE 1.8 to 2.4 wide
node scripts/fold.mjs render cat.ts --out /tmp/work/out               # sheet.png beside the diagram, step by step
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the side"   # every step that moves two parts
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the flaps"
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the last"
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Ears"
```

The flaps strip showed their white backs mid-turn, as on real paper. Two of the three wrong turns above were caught by looking, not by the check.

## Part 2: the procedure

Walk these phases in order for every model. Do not start a phase until the one before it meets its gate.

1. **Diagram.** Find a real step-by-step diagram (`reference/diagrams.md`). Save every step's picture outside the repo. Gate: the source says the model is traditional, or the designer has given permission.
2. **Read.** Write the step table: step number, the diagram's words, the fold's name, the call. Gate: no row says "something like". Every compound fold (squash, petal, rabbit ear, reverse, pull, a base collapsing) has its technique open in `reference/folds.md`.
3. **Sheet.** Choose the sheet polygon and `colourDown` from the first picture. Measure every proportion off the pictures and write it as a named constant with what was measured. Write the sheet-point-to-part function. Gate: every face any later step selects can be named by that function.
4. **Steps.** Add one step. `check`. `render`. Open the picture and compare it with the diagram's picture of the result. Only then add the next step. Gate per step: check passes and the picture matches.
5. **Finish.** The model's own small show (a hinge out and back about a real crease; never a swing in the plane). The frame (`reference/view.md`): SIZE 1.8 to 2.4 across, no FRAME problem, no part hanging out while the view closes in. The header comment, with every engine limit this model hit.
6. **Proof.** `check` passes. Every step's end render looked at beside its diagram picture. A `--strip` of every step that moves more than one part, looked at frame by frame. Then put the model where it goes (below).

## Hard rules

- **Follow a real diagram, step for step, in its order.** Every model folded from memory was wrong, and the order decides which layers wrap which, which decides what later folds can move.
- **One step at a time.** A model written in one go and checked at the end fails in ten places at once, and the problems hide each other.
- **The check passing is not the model being right.** It knows the paper is not torn and the nearer layer is drawn on top. It does not know what a cat looks like. Twice in Part 1 it passed on a wrong model.
- **Never fake a fold with a swing or a roll.** A point turned in the plane, or rolled over, tears its crease and moves paper where paper cannot go. Use the technique in `reference/folds.md`, or say the engine cannot do it.
- **A fold carries every layer joined there.** If a flap is one sheet with the layer behind it across the fold line, both fold, or the crease between them tears. When TEAR names two sheet points, add the missing part to `where`.
- **Name faces by where they came from on the sheet.** Select with `f.sheet` through your part function. `f.model` changes every step and face arrays go stale at the next cut.
- **Say what the engine cannot do instead of faking it.** Write it in the header comment and in your report: outside reverse folds from a straight point, sinks, curved paper, tucks drawn mid-step, models that end as a box. A substitute fold that the diagram does not have is a different model.
- **Traditional models only,** or a designer's model with their permission. A living designer's model is theirs to publish.

## When stuck

`reference/bench.md` has the full playbook for every problem `check` reports. The first move for each:

| What you see | Reach for |
| --- | --- |
| The model does not compile, or fails while built | the file and line the bench prints; fix before anything else |
| TEAR at some % | the two sheet points it names: one moved and one did not. `where` is missing a joined layer, or the line ran on into paper it should not cut (use `split` first) |
| CANCEL or IDLE | `dump <step>`: a face was tilted at the end of an earlier step, or the `side` point is on the wrong side |
| ORDER, or the wrong layer shows in a render | `stack <step> x,y` on that point, then `s.layer(above, below)`. "Top first" is +z; after a turn-over the viewer sees the bottom of the list. If `layer` changes nothing, swap the arguments |
| The wrong side of the paper shows | flip `toward`; after a turn-over toward the viewer is −1 |
| The picture is wrong and you do not know why | `dump <step>` and read where each face lies, by sheet centre |
| A compound fold tears mid-step | `render --strip "Label"` to see when, then `reference/folds.md` for the solved motion |
| FRAME, or SIZE outside 1.8 to 2.4 | `pose` on the step (`s`, `tx`, `ty`), `reference/view.md` |

Never guess twice. If a second guess at `toward`, `side` or `where` does not fix it, `dump` the step.

## Reference files, and when to open each

- `reference/lessons.md`: before your first model, all of it.
- `reference/diagrams.md`: phase 1 and 2. Finding a diagram, the traditional rule, symbols, measuring a proportion, the header comment.
- `reference/folds.md`: phase 2 and 4, for each named fold. Code for every technique, with snippets in `snippets/`.
- `reference/engine.md`: when you need a call's exact arguments (`Folder`, `fold`, `split`, `hinge`, `rot`, `attach`, `pin`, `layer`, `pull`, `insideReverse`).
- `reference/view.md`: phase 5. Step durations, intro and outro, `pose`, the frame.
- `reference/bench.md`: whenever `check` reports a problem.
- `examples/*.ts`: the ten finished models. Read the one that shares a technique with your model before writing that step (frog: waterbomb base, squash; whale: rabbit ear; swan: pull; crane: petal fold, reverse folds; plane: crease and unfold).

## Where the model goes

**In someone's own project:** one file that imports from `'origami-loaders'`, exports the builder, and calls `registerModel('<name>', buildName)`. Then `<origami-loader model="<name>">` plays it. Develop it on the bench first: the bench reads that same file.

**In this repository:** `src/models/<name>.ts` (imports from `'../fold'`, `'../motion'` as the other models do), add it to the registry in `src/models/index.ts` and to its export line, then run `npm run skill` (copies it into `examples/`) and `npm test`. Both must pass before you report the model done.

Report: the diagram's URL, the step table, every engine limit the model hit, and the paths to the final sheet and strips you looked at.
