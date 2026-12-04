---
name: fold
description: "Write an origami model for origami-loaders that folds the way the paper does, step for step from a real diagram, and prove it with the bench. Use when asked to fold a model, add an origami model, write a model for origami-loaders, make a new loader shape, port a traditional model (crane, frog, swan, boat, fox, whale, waterbomb, fortune teller, jumping frog), or fix a model that tears, shows the wrong side or looks wrong. Triggers on: fold a model, add an origami model, new model, write a model for origami-loaders, registerModel, Folder, StepBuilder, valley fold, mountain fold, crease, inside reverse fold, outside reverse fold, squash fold, petal fold, rabbit ear, pull, waterbomb base, preliminary base, bird base, fish base, kite base, sink, scripts/fold.mjs, TEAR, ORDER, CANCEL, IDLE, FRAME."
---

# Fold a model

You will be handed a traditional origami model and asked to make it fold, live, in this engine. The engine does not know origami. It turns faces about lines exactly as you tell it, and it will happily build a model that is torn, inside out, or simply a different model. Almost every mistake is made silently and shows up later, somewhere else. This skill is organised around those mistakes: what each one looks like the moment you make it, so you catch it on the step that caused it and not five steps on.

The procedure is short. The failure map is the body. Read `reference/lessons.md` in full before the first line of code: every lesson in it cost a wrong model.

## Hard rules

1. **Follow a real diagram, step for step.** Every model folded from memory so far was wrong, and the owner saw it at once. Your memory of a crane is a picture of the result, not the order of folds, and the order decides which layers wrap which.
2. **One step at a time: add, check, render, look, compare.** A problem the check reports at step 9 was often caused at step 5 (a fold that cut paper it should not have shows up as a TEAR three steps later). If you only added one step since the last clean check, the cause is in that step. If you added five, it could be anywhere.
3. **The check passing is not the model being right.** The check proves the paper is not torn and the nearer layer is painted on top. A boat whose hull folded behind instead of in front passes the check. Only the picture beside the diagram tells you it is the right model.
4. **Never fake a fold with a swing or a roll.** A point turned in the plane about a pivot, or rolled over, tears its crease (the check reports TEAR within the first 10% of the step) and does not look like paper on screen. Reverse folds, pulls, squashes and petal folds each have an exact motion; see `reference/folds.md`.
5. **A fold carries every layer joined there.** A flap that is one sheet with the layer behind it, joined along an edge the fold crosses, must fold with it or the crease between them opens. Paper does not let one layer go without the other.
6. **Name faces by where they came from on the sheet.** `f.sheet` never changes; face objects go stale at the next cut. Select with a function from a sheet point to a part name, so a selection made at step 3 still means the same paper at step 12.
7. **Say what the engine cannot do instead of faking it.** Outside reverse folds from a straight point, sinks, curved paper, boxes and inflated models have no exact motion yet. Tell the person which step it is and stop there, or choose another model. A faked step teaches a wrong fold to everyone who watches the loader.
8. **Traditional models only, or the person's own design.** A living designer's model is theirs to publish. If you cannot confirm the model is traditional, ask before writing any code.

## The procedure

Each phase ends with a gate. Do not start the next phase until it is true.

**1. Find the diagram.** Search for the model by name; origami.me has step text, a picture per step and often a photo or GIF of the hard step. If the site is blocked by the session's network, get the host allowed (the owner approves it) and read the site itself, never a copy elsewhere. Confirm the model is traditional (the page says so, or names no living designer).
*Gate:* you have the diagram open, every step's picture, and the model is traditional.

**2. Read every step and name each fold.** Write a numbered list in a scratch file: the diagram's step number, its verb, and the fold technique by name (plain valley, plain mountain, crease, turn over, inside reverse, pull, squash, petal, rabbit ear, collapse to a base). Read the verb, not the picture's shape: see "Wrong fold named" below.
*Gate:* every step has a named technique, and every technique is one the engine can do. If one is not, stop and say so now.

**3. Lay out the sheet and name its parts.** Put the sheet in [-1, 1] by [-1, 1] (diamond starts use the corners (0, ±1), (±1, 0)). Mark which corner or edge becomes which part of the model. Measure every proportion off the diagram as a fraction of an edge and write it as a named constant with a comment. Write the function from a sheet point to a part name. Start the file with `node scripts/fold.mjs new <path>.ts`.
*Gate:* the header comment names the sheet's parts, every proportion is a named, measured constant, and `check` passes on the empty model.

**4. Fold, one step per loop.** For each diagram step:
add the step, `check`, `render`, open `sheet.png` and look at this step's picture beside the diagram's picture of the same step. For a step that moves more than one part, also `render --strip "<label>"` and look at every frame. Only then add the next step.
*Gate, per step:* check passes, the picture matches the diagram's picture (same outline, same side showing, same flap in front), and the strip shows no crease opening part way.

**5. The finish.** After the last fold: one step where the model does its own small show (a hinge about its own crease, a rock along a path), then the outro. Set each step's `pose` so the paper stays in the frame and the finished model is 1.8 to 2.4 across. Write the header comment: what the model is, where the sequence comes from (the diagram's URL), what it does when finished, and the sheet's coordinates. Open `reference/view.md` for timing and the frame.
*Gate:* `check` reports no FRAME, SIZE is 1.8 to 2.4, each folding step is 0.6 to 1.4 s and the loop is 8 to 25 s.

**6. The final proof.** All three, and say in your report that you did them:
- `check` passes with no problems and no FRAME notes.
- Every step's picture in `sheet.png` looked at beside the diagram's picture of that step. Name any step that differs and why.
- `render --strip` of every compound fold (anything that moves more than one part), every frame looked at.

## The failure map

Each entry: how it shows in the check, in the picture, against the diagram; then the cause and the fix. When something is wrong, find the entry by what you see.

### Before the code

**Folded from memory.** *Check:* passes. *Picture:* a plausible model. *Diagram:* you have no diagram to compare with, which is the symptom. *Fix:* go back to phase 1. Do not keep any step you cannot point to in the diagram.

**Wrong fold named.** *Check:* often passes on the step itself; a pull built as a reverse fold, or a plain mountain fold built as a reverse fold, tears or shows ORDER later. *Picture:* the point lands in the right place but the layers around it are wrong, or a crease shows where the diagram has none. *Cause:* reading the picture's shape instead of the verb. "Mountain fold" on a model folded in half is both layers going behind together: a plain fold. "Pull up and flatten" is a pull. Only "inside reverse fold" tucks a point between its own layers. *Fix:* reread the verb, rename the technique in your list, rebuild the step from `reference/folds.md`.

**Steps out of order.** *Check:* later folds tear or report ORDER because the layers wrap the wrong way. *Picture:* a flap sits outside another that the diagram tucks it inside. *Fix:* fold in the diagram's order even when another order looks simpler.

**Proportions guessed.** *Check:* passes. *Picture:* the right model with the wrong body, a neck too long, a hull too thin. *Fix:* measure where the fold line meets an edge in the diagram, write the fraction as a named constant.

### On one fold

**Fold line runs on into paper it should not touch.** `fold` cuts every selected face along the whole infinite line. *Check:* often clean on this step; TEAR or ORDER appears steps later, on the step that first moves the paper this fold wrongly cut or turned. *Picture:* in `--strip` of this step, a second flap moves that the diagram leaves still, or a new crease line appears across an unrelated part. *Fix:* add `where` with your part-name function. If the parts this line must move and the parts it must leave lie in one stack, `s.split` first.

**Fold leaves behind a layer joined to it.** *Check:* TEAR on this step, naming the crease and the two sheet points either side; one of them is the part you left out. *Picture:* a sliver of paper hangs at the old position. *Fix:* add the named part to `where`.

**Wrong direction.** *Check:* passes on simple models; on folded ones it may show ORDER a step or two later. *Picture:* the flap folded behind instead of in front (or the reverse); the colour or white shows where the diagram shows the other. This is the most common error the check cannot see: the boat with its hull folded behind passes every check. *Cause:* `toward` is in model z, and "toward you" swaps after a turn over. *Fix:* flip `toward`, and write in a comment which side faces the viewer at this step.

**Wrong side of the paper from the start.** *Picture:* the finished model is white where the diagram is coloured. *Fix:* the diagram starts "white side up": `compile({ colourDown: true })`.

**Fold moved nothing.** *Check:* IDLE. *Cause:* the `where` matched no face, the faces are tilted from an earlier step that did not end flat, or the line misses the paper (points given in sheet space instead of where the paper lies now). *Fix:* `dump` the step before and read where the faces actually lie; give the line in model space.

**Fold undoes another.** *Check:* CANCEL, naming a face riding joints that cancel. *Cause:* the same faces turned twice about one line, usually a crease written as fold then fold again instead of fold then `hinge` back. *Fix:* a crease is two steps, `s.attach(moved, s.hinge(a, b, side, -toward, 180))`.

### On a compound fold

**Parts turning on their own clocks.** *Check:* TEAR part way through the step (20% to 80%), not at the end. *Picture:* in `--strip`, a gap opens between two parts and closes again by the last frame. The end picture can be perfect. *Cause:* each part runs 0 to 180 independently, so the shared crease between them comes apart mid-motion. *Fix:* drive one angle and solve the others so shared points stay shared (the method in `reference/lessons.md`), or use the engine's exact motion for the technique (`reference/folds.md`).

**A swing or a roll standing in for a fold.** *Check:* TEAR within the first 10% of the step, then TEARs on every later step. *Picture:* the point slides round in the plane like a clock hand, or flips over whole, instead of folding along a crease. *Fix:* there is no tuning that saves it. Identify the true technique and use its motion.

**Reverse fold with a made-up spine.** *Check:* TEAR during the step. *Picture:* the point lands outside its own sides. *Cause:* the spine must be the folded edge joining the point's two sides; read it from `dump` (a crease between a face on the near half and one on the far half). If the point truly lands outside, it is an outside reverse fold: rule 7.

**Wrong layer on top.** *Check:* ORDER, naming the face drawn over a nearer one. *Picture:* a flap in front that the diagram puts behind, or a packet showing its back layer. *Cause:* several things land in one plane at once, or a packet turned over and reversed its stack. *Fix:* `stack` at a point inside the overlap, read top first, then `s.layer(above, below)`.

**Step ends tilted.** *Check:* IDLE or TEAR on a later step, because `fold` only touches flat faces. *Picture:* a part stands up slightly where the diagram is flat. *Fix:* every step of a flat model ends at 0 or 180; `dump` lists creases "part way" with their angle.

### On the whole model

**Paper leaves the frame.** *Check:* FRAME, with the side, distance and moment. *Fix:* change that step's `pose` (`s`, `tx`, `ty`). Do not close in on one part while another still hangs out; wait for it.

**Too small or too big.** *Check:* SIZE outside 1.8 to 2.4. *Fix:* scale up in `pose` as the paper gets smaller.

**Folds on a slow clock.** *Picture:* the loader drifts rather than folds. *Fix:* 0.6 to 1.4 s per step; two matching folds in one step overlap with `at: [0, 0.7]` and `at: [0.3, 1]`.

**A show that tears.** *Check:* TEAR on the show step. *Cause:* a wing or tail moved with a swing. *Fix:* a hinge about the part's own crease, a few degrees out and back (`ease: 'breathe'` or `'flap'`).

**Stale faces.** *Symptom:* a selection made in an earlier step moves too little or nothing later. *Cause:* you kept the `Face[]` from an old fold; cuts since then replaced those faces. *Fix:* keep sheet polygons (`within()` in `examples/swan.ts`) or a part-name function, and test `f.sheet`.

## When stuck

Never change numbers until the picture comes out right. Find out where the paper is first. `reference/bench.md` has the playbook for every problem the bench reports.

| What you see | Reach for |
| --- | --- |
| Any problem line in `check` | Look at the step it names and the step you last added. If they differ, the cause is in the one you added. |
| TEAR | The two sheet points it names: which part moved and which did not. `render --strip "<label>"` to see when it opens. |
| ORDER, or the wrong flap in front | `stack <model> <step> <x,y>` inside the overlap. |
| IDLE, or a fold that goes the wrong place | `dump <model> <step-before>` to read where the faces lie now, in model space. |
| A compound fold that looks wrong part way | `render --strip "<label>" --frames 12`, then `dump <model> <step> --at 0.5`. |
| A detail too small to see | `render --big "<label>@0.999"`. |
| The picture looks right but you are not sure it is the diagram | Put the diagram's step picture and the render side by side and compare outline, side showing, which flap is in front. |

## The reference files

Open each when the moment comes, not before.

- `reference/lessons.md`: before you start. All of it.
- `reference/diagrams.md`: in phase 1 and 2, finding a diagram and reading its symbols and verbs.
- `reference/folds.md`: in phase 2 to check a technique exists, and in phase 4 the first time you build each technique. Its code is in `snippets/`.
- `reference/engine.md`: when you need a method's exact arguments (`fold`, `split`, `hinge`, `rot`, `attach`, `pin`, `layer`, `pull`, `insideReverse`) or what model space means at this step.
- `reference/view.md`: in phase 5, for time, `pose`, the show and the frame.
- `reference/bench.md`: when the check reports a problem or the picture is wrong.
- `examples/*.ts`: ten finished models. Read the one nearest yours before phase 3 (frog for a waterbomb base and squash, crane for a bird base and petal fold, whale for a rabbit ear, swan for pulls).

## Where the model goes

Ask which, if the request does not say.

- **In the person's own project:** one file that imports from `'origami-loaders'`, exports a `build<Name>()` returning `F.compile()`, and calls `registerModel('<name>', build<Name>)` where their app starts. Run the bench on that file from a checkout of origami-loaders: `node scripts/fold.mjs check <their file>`.
- **In this repository:** `src/models/<name>.ts`, imported and added to the registry in `src/models/index.ts`. Then `npm run skill` (it copies the model into `skills/fold/examples/`) and `npm test`. Both must pass.

Your report ends with the diagram's URL, the final `check` output, and the list from phase 6: each step compared, each compound fold stripped, and any step the engine could not do.
