---
name: fold
description: "Write an origami model for origami-loaders that folds the way the paper does: step for step from a real diagram, checked and looked at on the bench. Use when asked to fold a model, add an origami model, write a model for origami-loaders, turn a diagram into a model, make a new <origami-loader> shape, or fix a model that tears, shows the wrong layer, folds the wrong way or runs out of the frame. Triggers on: fold a model, add an origami model, new model, write a model for origami-loaders, registerModel, Folder, StepBuilder, origami diagram, valley fold, mountain fold, crease, kite fold, pleat, inside reverse fold, outside reverse fold, squash fold, petal fold, rabbit ear, pull, sink, waterbomb base, preliminary base, square base, bird base, fish base, scripts/fold.mjs, fold check, TEAR, ORDER, CANCEL, THROUGH, IDLE, TILT, FRAME, LINE, LOOP."
---

# Fold a model

You are handed a traditional origami model and asked to make origami-loaders fold it. The output is one TypeScript file whose steps match a paper diagram step for step, so that someone who knows the model sees their own hands in it.

The engine does not know origami. It turns faces about lines exactly as told, and it will build a model that passes the check and is still the wrong model. Every model that was folded from memory, or written in one go, came out wrong and was rebuilt. This file is the order of work that stopped that. Walk the phases in order. Do not start a phase until the one before it meets its gate.

Before Phase 1, read `reference/lessons.md` in full, then `reference/walkthrough.md`: one model folded start to finish with the real bench output, wrong turns included.

All bench commands run from the root of an origami-loaders checkout (clone it if the model lives in another project):

```sh
node scripts/fold.mjs diagram <url> --out <scratch>/diagram     # the diagram's words, pictures, photos and videos
node scripts/fold.mjs new    <path/name.ts> [--diamond] [--white-up]   # a starting file
node scripts/fold.mjs check  <model.ts>                        # the steps, the fold check, what it found
node scripts/fold.mjs render <model.ts> --out <dir> --beside <scratch>/diagram --step <N>   # diagram step N beside your model, large
node scripts/fold.mjs render <model.ts> --out <dir> --beside <scratch>/diagram  # every step beside the diagram
node scripts/fold.mjs render <model.ts> --out <scratch dir>    # sheet.png: every step. final.png: the finished model
node scripts/fold.mjs render <model.ts> --out <dir> --strip "<label>"       # one step as a row of frames
node scripts/fold.mjs render <model.ts> --out <dir> --big "<label>@0.999"   # one moment, large
node scripts/fold.mjs render <model.ts> --out <dir> --big "20@0.34" --mark 45,27   # that moment, faces 45 and 27 outlined and numbered
node scripts/fold.mjs dump   <model.ts> <step> [--at 0.5]      # every face: where it came from, where it lies
node scripts/fold.mjs stack  <model.ts> <step> <x,y>           # the layers under one point, top first
node scripts/fold.mjs where  <model.ts> <step> <x,y> ...       # where points of the sheet lie in the model
node scripts/fold.mjs log    <model.ts>                        # the model's check and render runs: how many failed, and where
node scripts/fold.mjs measure <picture> row|col <n>            # the dark lines along one row of pixels
node scripts/fold.mjs zoom   <picture> --box x,y,w,h           # a crop, enlarged, with a pixel ruler
```

`<step>` is a step's number in check's list (the first column) or the start of its label. Use the number
when labels repeat ("Turn over").

A problem that names faces ends with a line `To see it: node scripts/fold.mjs render ...`: the moment the
check found, with those faces outlined. It has no `--out`: add `--out <scratch dir>`, as for every render, then
run it and open the picture.

Always pass `--out` a folder outside the repository. Open the pictures with your Read tool. Scratch files, downloaded diagrams and renders never go in the repository.

## Hard rules

1. **Follow a real diagram, step for step, in its order.** Your memory of a crane is a picture of the result, not the order of the folds. The order decides which layers wrap which, and that decides how every later fold can move.
2. **Traditional models only, or the designer's own request.** A living designer's model is theirs to publish. If you cannot confirm the model is traditional, say so before writing code.
3. **One step at a time: add, check, render, look, compare.** A mistake often shows up steps later, somewhere else. If you added one step since the last clean look, the cause is in that step. If you added five, it could be anywhere.
4. **The check passing is not the model being right.** At no moment may a crease come apart or paper pass through paper, and no layer may be drawn over a nearer one, where that shows, for a frame (17 ms) or longer. That is your job, not the check's. The check looks for these at 40 moments in every step, and it misses some: a flap turned into tilted paper it lay on, a fault between two moments, and the other cases `reference/bench.md` lists under THROUGH ("Not checked") and in "What `check` does not see". A pass is not proof. Strip every step that moves more than one part and look. The check also does not know what the model looks like: a flap folded behind instead of in front, with no paper there to stop it, passes every check. Only the picture beside the diagram's picture tells you.
5. **Never fake a fold with a swing or a roll.** A point turned in the plane about a pivot, or rolled over whole, moves paper where paper cannot go, and its crease tears part way. Every fold has a real motion: use it (`reference/folds.md`), or rule 8.
6. **A fold carries every layer joined there.** `s.fold` cuts along the whole infinite line. A flap that is one sheet with the layer behind it, joined along an edge the fold crosses, folds with it or the crease between them opens.
7. **Name faces by where they came from on the sheet.** `f.sheet` never changes. Face objects go stale at the next cut and model positions change with every fold. A selector written on sheet regions still means the same paper ten steps later.
8. **Say what the engine cannot do. Do not fake it.** There is no exact motion yet for a cut (scissors), an outside reverse fold from a straight point, a sink, a crimp, curved paper, or a model that ends inflated or as a box. A fake teaches everyone watching a fold that does not exist. Fold as far as the diagram goes honestly, stop at the last step before the first one the engine cannot do, and report it. Do not fold later steps around it, even ones the engine could do: they belong to a model that has had that step. A flat model whose last step only opens it out into 3D may leave that step out. Declare every step left out on purpose with `F.compile({ leftOut: { 7: 'why' } })` and say so in the header, as frog.ts, swan.ts and whale.ts do.
9. **A step that fails the check never stays in the model with later steps folded on top of it.** The check is not a hurdle to clear at the end. If you cannot make a step pass, the model ends at the step before it, and your report says which step and why. A model with a failing step in the middle is rejected however good the rest is. `check` names the first failing step and the steps built on it, and `render` stamps every frame after it "Built on failing step K" in red.

## Phase 1: Find the diagram

1. Find a step-by-step diagram of the named model. origami.me is the first place to look: text and a picture for every step, often a photo of hands on the hard step. If the session's network blocks a site, get the host allowed and read the site itself, never a copy elsewhere.
2. Confirm the model is traditional from the page's own credit. "Designer unknown" is not "traditional".
3. Fetch it: `node scripts/fold.mjs diagram <url> --out <scratch>/diagram`. It writes every step's words (`steps.md`) and drawing, the photos, each step's video with a sheet of its frames, and `diagram.png` with all the steps on one sheet. It waits out a bot check by itself, so give it two minutes. Open `diagram.png`. A line that says `GUESSED` or `NO DIAGRAM` means a step needs checking by hand.
4. Look for a scissors symbol or the word "cut" in every step now. A model with a cut is not pure folding: the model will stop before that step (rule 8). Prefer another model if the cut comes early.

How to judge a source, read the symbols, and read a page the command cannot: `reference/diagrams.md`.

**Gate:** the diagram's URL, a picture of every step on disk, one sentence saying why the model is traditional, and the first step with a cut, if any.

## Phase 2: Read every step and name each fold

Write a step table in your scratch notes before any code: the diagram's step number, its own words, the fold you name for it, the engine call.

Name each fold by its verb, not by the shape in the picture:

```
What does the step say?
├── "Fold"                                    → plain fold: s.fold
├── "Fold and unfold", "crease"               → two steps: fold, then hinge the same faces back
├── "Fold behind", "mountain fold"            → plain fold with the other `toward`
├── "Mountain fold" on a model folded in half → still a plain fold: both layers go behind together
├── "Top layer only", "the top flap"          → plain fold with a `where` that names that layer
├── "Turn over"                               → a change of view: pose ry 180 more than it was. Coordinates stay; "toward you" swaps
├── "Rotate"                                  → a change of view (rz)
├── "Inside reverse fold"                     → s.insideReverse: the point tucks between its own layers
├── "Pull ... up and flatten"                 → s.pull, not a reverse fold
├── "Squash", "open and flatten"              → squash with vertex() (folds.md, fold-squash-flap.ts)
├── "The corners pull out" past a folded flap → vertex(): that flap moves with the paper under it (folds.md, fold-windmill-base.ts)
├── "Petal fold"                              → free angles and s.pin (folds.md, crane.ts)
├── "Rabbit ear"                              → folds.md, whale.ts
├── "Collapse" into a base                    → scripted joints from one driven angle (folds.md)
├── "Tuck inside"                             → s.tuck: folds like s.fold, slides under the pocket's front
├── Cut, scissors                             → the engine cannot: rule 8. Stop before it
├── Outside reverse, sink, crimp, inflate     → the engine cannot: rule 8
├── Write or draw on the paper                → no fold: leave it out, F.compile({ leftOut })
├── Last step opens the model in the hand     → leave it out, F.compile({ leftOut })
└── Not sure                                  → look at the next step's picture, and the photo. Do not guess from the line art
```

A diagram's picture shows the fold to make. Its result is on the next picture. Three models were wrong because a pull, or a plain mountain fold, was built as a reverse fold. Where a step's words and the next picture disagree (the text says clockwise, the pictures turn the other way), the picture wins, and the header comment says so. When the pictures do not show which layer goes in front, work it out from the colours: which side of each layer must face you for the next pictures to be coloured, or white, where they are. Where a step has a video, open its `video-NN.png` (12 frames) before you decide which layers move.

Measure every proportion off the pictures with `measure` and `zoom`: where a fold line meets an edge, as a fraction of that edge. Each picture has its own scale; take it from something you know in model units in that picture (`reference/diagrams.md`). Each becomes a named constant with a comment saying what was measured. "No exact reference point" in the text means measure the picture, not invent a number. Where the diagram fixes a fold exactly (a bracket marking thirds, a corner brought onto a line), work the line out and use the exact number: the drawings are not always to scale.

**Gate:** every diagram step has a row, no row says "something like", every compound fold has its section in `reference/folds.md` open, and every row the engine cannot do has the decision beside it.

## Phase 3: Lay out the sheet and name its parts

1. `node scripts/fold.mjs new <path>` and `check` it once, so you know the bench runs.
2. Choose the sheet from the first picture. Square: [-1, 1] by [-1, 1]. Diamond: corners (0, ±1) and (±1, 0), passed as the polygon to `new Folder(pose, polygon)`; `new --diamond` writes it. A rectangle fits inside the square.
3. If the diagram starts white side up, compile with `{ colourDown: true }`, so the folds bring the colour out as on paper; `new --white-up` writes it. `new` leaves every `diagram:` at 0, and check refuses a 0 until you set each from the diagram.
4. If any fold will need a `where`, write one function from a sheet point to a part name ("which part of the paper is this?"). Every later `where` uses it. See `sector()` and `piece()` in frog.ts, `region()` in whale.ts, `part()` in the walkthrough. It names a face by its middle, so it tells two parts apart only once the paper is cut along the line between them. A `where` names the paper on both sides of this step's own line, and `side` picks the piece that moves; never name the moving piece by a region whose edge a later line will cut (`reference/folds.md`, "Folding one flap").
5. In the header comment, say which corner or edge of the sheet becomes which part of the model, and which side faces the viewer.

Every call and option: `reference/engine.md`.

**Gate:** the file checks with only its intro step, the Phase 2 constants are at the top, and you can point at any part of the finished model and say which region of the flat sheet it is.

## Phase 4: Fold, one step at a time

For each row of the table, in the diagram's order. Never add two diagram steps between looks. A turn-over only changes the view: you may add it together with the fold after it.

1. **Write the one step.** `diagram:` is the diagram's step number, `label:` its words cut short, `duration:` 0.6 to 1.4 s. Fold lines, `side` points and axes are in model space: where the paper lies now, after the previous step. If you are not sure where it lies, `dump` the previous step first.
2. **Check.** Fix every problem before going on. One left behind repeats in every later step and hides the next one.
3. **Render and look:** `render <file> --out <scratch>/out --beside <scratch>/diagram --step <N>`, N the diagram step you just added, then open `beside-step-NN.png`: the step's words, each of its pictures, its result, and your model at the end of every step that carries N. For a detail too small to see there, `render --big "<label>@0.999"`. Reading the check's output is not looking.
4. **Compare** your model's frame with the result beside it: the outline, which side of the paper shows, which flap is in front, where the points sit.
5. **If the step moves more than one part, look mid-step:** `render --strip "<label>"`, every frame. A compound fold can end right and pass through paper on the way.
6. Only now the next row.

While writing steps:

- A fold meant for one flap gets a `where`. With none, `s.fold` takes every flat face on that side of the line.
- `toward: 1` moves paper to +z, `-1` to −z. The viewer starts on the +z side (unless the first pose has `ry: 180`). After each turn-over "toward you" is the other sign. Write in a comment which side faces the viewer.
- Where a line must fold some layers of a stack and stop at others, `s.split` the stack first.
- To remember what a fold moved, keep `within(moved)`, exported by the package: a filter for the paper those faces are made of, still right after later folds cut them (swan.ts).
- Find where a sheet point lies now with `where <step> <x,y>`, not by reading a whole `dump`.
- Every step of a flat model ends flat. A face left tilted is skipped by later folds: the check notes TILT, then IDLE or TEAR.
- Two matching folds in one step overlap like two hands: `at: [0, 0.7]` and `at: [0.3, 1]`. The later hand lands on top. At the same moment, flaps that overlap pass through each other (THROUGH).
- Where paper lands in one plane together and the motion cannot tell which is on top (the halves of a rabbit ear lying down), set the order: `s.layer(above, below)`. Above means +z, which is behind once the model is turned over. Never set it against the motion: a forced order holds, and the check does not see it. A flap that tucks inside is `s.tuck`, not `s.fold` and `s.layer`: with `s.layer` alone it is drawn over the pocket until the step ends.
- A fold that moves several creases at once gets one driven angle, with the others solved from it so that shared points stay shared. Never let each part run 0 to 180 on its own. The method and every solved case: `reference/folds.md`.
- As the paper gets smaller, scale the view up in that step's `pose`.

**Gate, each step:** the check has no problem, you looked at its frame (and its strip, if compound) beside the diagram's picture, and they match.

## Mistakes the check cannot see

Find the entry by what you see in the picture.

| What you see | The mistake | The fix |
| --- | --- | --- |
| A flap in front that the diagram puts behind, or colour where the diagram is white | Wrong `toward`. It swaps after a turn-over | Flip `toward` on that fold |
| The whole finished model white where the diagram is coloured | The diagram starts white side up | `compile({ colourDown: true })` |
| A second flap moves that the diagram leaves still, or a crease line crosses an unrelated part | The fold line ran on into other paper | Add `where`. `s.split` first if they share a stack |
| The right model with the wrong proportions | A proportion was guessed | Measure the picture, name the constant |
| A point lands in the right place but the layers round it are wrong | The fold was misnamed in Phase 2 (a pull built as a reverse fold, a mountain fold built as a reverse fold) | Reread the verb. Rebuild the step from `folds.md` |
| A flap sits outside another that the diagram tucks it inside | The steps are out of the diagram's order, or the tuck was built as a plain fold | Fold in the diagram's order. Use `s.tuck` |
| In a strip, a gap opens between two parts and closes by the end | Parts turning on their own clocks | One driven angle (Phase 4) |
| A part slides round like a clock hand, or flips over whole | A swing or a roll standing in for a fold | Rule 5. No tuning saves it |
| The model drifts instead of folding | Steps too slow | 0.6 to 1.4 s a fold |

## When stuck

Find out where the paper is before changing a number. Never guess twice: if a second try at `toward`, `side` or `where` does not fix it, `dump` the step. The full playbook for everything the bench reports: `reference/bench.md`.

**A step that will not pass.** Rule 9: it never stays in the model with later steps on top. After its problems, `check` prints `First failing step: K "<label>"` and the steps built on it. Fix step K before you touch any later step: a fault there can cause the problems after it. Try what this table says, then the reference file. After five check or render runs in a row fail at the same step, the bench adds a line that asks three questions: is step K-1 right, is step K the fold the diagram names, and is a solved angle on the wrong one of its two ways? Answer each one, by looking, before you change another number. `log <model.ts>` counts your runs. If the step still fails, delete it and everything after it, end the model at the step before, and report the step and what you tried.

| What you see | Reach for |
| --- | --- |
| A type error, or the model fails while it is built | The file and line the bench prints. Fix it before anything else |
| TEAR at some % of a step | It names the crease and the two faces it joins, with their sheet points: one moved and the other did not. Add the missing part to `where`, or drive both from one angle. `render --strip` to see when it opens. A tear on a part far from a reverse fold: its spread ran on into that part, so pass only the layers that open and `local: true` |
| ORDER, or the wrong flap in front | ORDER says where in the step the fault runs and how long. It counts only the part of an overlap that shows: where paper drawn after both covers it, or where what is left is a strip under half a pixel wide, nothing is reported. It fails the check from one frame (17 ms) up; shorter, it is a note. Run its `To see it` line, then read how the pair moves. One moving through still paper, or two on different joints, is paper through paper: change the motion. If the step also has a THROUGH line, fix that one first: it names the two layers that pass through each other. Two that do not move against each other (neither moves, or the same joints): the cause is something else moving in this step, so strip it first; `s.layer` there can pass the check with the motion still wrong (`bench.md`). The wrong flap in front at the end of a step: `stack <step> <x,y>` inside the overlap (+z first, so after a turn-over the viewer sees its bottom), then `s.layer`; if it changes nothing, swap its arguments. A collapse beside a flap folded flat earlier: `folds.md`, "A collapse beside a flap already folded flat" |
| LINE | A fold's line runs off the paper it folds: the points are wrong, or `where` picked other paper. `where` the line's ends |
| THROUGH | Paper went through paper: a layer it lay on or under when the step began, which may be moving too ("which also moves"); paper it came to lie on during the step ("which it came to lie on at N%"); a part it met during the step ("pass through each other ... they meet during it"); or the face it is joined to along a crease, folded past flat ("turns past flat into face N, about crease M": less `deg`, or the other `toward`). A fold: the other `toward`. A wag: `ease: 'breathe'`, away from that layer, not `flap`. A flap that must end behind that layer: turn it the open way and land it with `s.tuck` or `s.layer`. Two parts that both move: stagger them with `at` so one is out of the way first and lands clear of the paper the other lifts, or make them two steps, or take the other way of a solved angle |
| IDLE: the fold moved no paper | `dump` the step before. The `where` matched nothing, the line misses the paper where it lies now, or the faces are tilted |
| CANCEL | The same faces turned twice about one line. A crease is fold, then `s.attach(moved, s.hinge(a, b, side, -toward, 180))` |
| TILT | An earlier step did not end flat. `dump` lists the creases part way open, with their angle |
| The picture is wrong and you do not know why | `dump <step> --at 0.999`: read where each face lies and which way it faces, by its sheet centre |
| Right at the end, wrong in the middle | `render --strip "<label>" --frames 12`, then `dump --at` the bad fraction |
| An inside reverse fold will not land between its sides | `dump` to find the true spine: the crease between a face on the near half and one on the far half. If the point truly lands outside its sides, it is an outside reverse fold: rule 8 |
| A detail too small to see | `render --big "<label>@0.999"` |
| FRAME, or SIZE outside 1.8 to 2.4 | That step's `pose` (`s`, `tx`, `ty`). The SIZE note's values are to write, for the pose as it stands. `reference/view.md` |
| LOOP | The loop's length. Phase 5, item 2 |
| Stuck twice on one step | Reread the diagram step, its photo and the next picture. Most stuck steps are a misnamed fold |

## Phase 5: The finish

1. **The model's own small show.** One or two steps between the last fold and the outro, in which the finished model does what it is: the boat rocks, the frog hops, the cat's ears twitch. A part that moves is a `hinge` about its own crease, a few degrees out and back, away from the layers it lies on: `ease: 'breathe'` goes out and back on one side, `'flap'` swings to both sides of rest and suits only a part with nothing lying against it. A part whose crease is buried under layers folded later cannot move without passing through them: give the whole model a `path` on the pose instead (a rock, a nod, a bob). Strip it and look: a show can pass through paper too.
2. **Time.** The first step is `phase: 'intro'` (the sheet arrives), the last `phase: 'outro'` (the model leaves). The show and the outro carry the diagram number of the last step folded, not of a step left out. The loop is 8 s to 25 s, or to 1.4 s for each diagram step the model folds when that is more; check adds a LOOP note outside it. Nothing folds on a slow clock. How to fit a long diagram: `reference/view.md`, "Durations".
3. **The frame.** No FRAME note. SIZE: the larger of width and height 1.8 to 2.4, centred near (0, 0). When it is not, the note ends with the `s`, `tx` and `ty` to write. Do not close in on one part while another still hangs out. A model that ends on its side turns the view with `rz`. The backward tilt of the starting pose (`rx`) stays to the end: every model in the package is shown that way, so do not flatten it to match a diagram drawn face on.
4. **The header comment.** What the model is. The diagram's URL and that the model is traditional. What it does when finished. The sheet's coordinates and which corner becomes what. Every step that departs from the diagram or that the engine could not do, and why.

**Gate:** the check has no problem and no FRAME note, SIZE is in range, and the header comment answers every item in 4.

## Phase 6: The final proof

Do all three. Do not call the model finished until each holds.

1. `check` exits 0 with no problems.
2. `render --beside <scratch>/diagram`, then every row of `beside.png` (of every `beside-N.png`, for a long model), and `final.png` beside the photo of the finished model. Write down every difference. A difference you cannot fix is reported, not hidden.
3. `render --strip` of every step that moves more than one part, every frame looked at.

Then report, in your reply (not in a file, unless you were asked for one): the diagram's URL, the step table, the last `check` output, each step compared and whether it matched, each strip looked at, every step the engine could not do, and the paths of the pictures.

**Gate:** all three hold, and the report names every departure from the diagram or says there is none.

## Phase 7: Put the model where it goes

**In someone's own project.** The file imports from `'origami-loaders'` and exports its build function, which is how the bench finds it. Register it where the app starts, before the loader is on the page:

```ts
import { registerModel } from 'origami-loaders';
import { buildLily } from './lily';
registerModel('lily', buildLily);
// <origami-loader model="lily"></origami-loader>
```

**In this repository.** Only when the owner asks for the model in the package.

1. Move the file to `src/models/<name>.ts` and change its imports to the engine's own modules (`'../fold'`, `'../motion'`, `'../geom'`, `'./kinematics'`), as the other models there do.
2. Import it in `src/models/index.ts` and add it to the registry.
3. `npm run skill` copies it into `examples/`. Never edit `examples/` by hand.
4. `npm test` passes.

## Reference files

Open each at the moment named.

| File | Open it when |
| --- | --- |
| `reference/lessons.md` | Before Phase 1, all of it. What folding the first ten models taught |
| `reference/walkthrough.md` | Before Phase 1. One model start to finish, with real bench output |
| `reference/diagrams.md` | Phases 1 and 2: finding a diagram, the traditional rule, fetching the steps, symbols, measuring a proportion |
| `reference/folds.md` | Phase 2 to name a fold, Phase 4 the first time you write each fold that is not plain. Its code is in `snippets/` |
| `reference/engine.md` | When you need a call's exact arguments or behaviour |
| `reference/view.md` | Phase 5, and whenever FRAME or SIZE is noted |
| `reference/bench.md` | Whenever the check reports a problem or the picture is wrong |
| `examples/*.ts` | The ten finished models. Read the one nearest yours before Phase 3: boat and fox are the shortest; frog has a waterbomb base and squash; crane a bird base, petal folds and reverse folds; whale a rabbit ear; swan pulls; plane a crease and unfold. Frog, swan and whale declare the diagram steps they leave out, each with its reason |
