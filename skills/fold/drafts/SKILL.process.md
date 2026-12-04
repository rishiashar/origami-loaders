---
name: fold
description: "Write an origami model for origami-loaders that folds the way real paper does, step by step from a real diagram, checked and looked at on the bench. Use when asked to fold a model, add an origami model, write a model for origami-loaders, turn a diagram into a model, or make a crane, frog, swan, boat, fox, lily, jumping frog, waterbomb or any traditional model fold on screen; or when a model's fold looks wrong, tears, shows the wrong layer or runs out of the frame. Triggers on: fold a model, add an origami model, new model, write a model, origami-loaders model, registerModel, Folder, StepBuilder, valley fold, mountain fold, inside reverse fold, outside reverse fold, squash fold, petal fold, rabbit ear, pull, crimp, waterbomb base, square base, preliminary base, bird base, fish base, frog base, origami diagram, fold check, TEAR, ORDER, CANCEL, IDLE, FRAME."
---

# Fold a model

You are handed a traditional origami model and asked to make origami-loaders fold it. The output is one TypeScript file whose steps match the paper diagram step for step, so that a person who knows the model sees their own hands in it.

The engine makes it easy to write something that passes the check and is still the wrong model. Every model in `examples/` that was folded from memory or written in one go came out wrong and was rebuilt, some of them three times. This skill is the order of work that stopped that. Walk the phases in order. Do not start a phase until the one before it meets its completion criterion.

Read `reference/lessons.md` once, all of it, before Phase 1. It is short and every line in it cost a wrong model.

## Hard rules

Each rule names the phase where it bites. The reason is there so you can apply it to a case this file does not cover.

1. **Follow a real diagram** (Phases 1, 2, 4). Every model folded from the picture in someone's head was wrong, and the owner saw it at once. The diagram fixes the order of the folds, and the order decides which layers wrap which and so how every later fold can move.
2. **Traditional models only** (Phase 1). A living designer's model is theirs to publish. The one exception is the designer's own request.
3. **One step at a time** (Phase 4). A model written in one go and checked at the end fails in ten places at once and none of them is clear. One step added, checked and looked at means the next problem is in the step you just wrote.
4. **The check passing is not the model being right** (Phases 4, 6). The check proves the paper does not tear and the faces paint in order. It cannot see that a fold went away from you instead of toward you: flip one `toward` on the fox's first fold and the check still passes, while the whole fox renders white. Only the picture beside the diagram's picture tells you the model is right.
5. **Never fake a fold with a swing or a roll** (Phase 4). `s.swing` turns a point in the plane about a pivot, and the quick reverse fold rolls a flap over; real paper does neither, and both tear the crease part way through. A reverse fold is `insideReverse`, a pull is a pull, a flick of a finished part is a `hinge` about its own crease.
6. **A fold carries every layer joined there** (Phase 4). `s.fold` cuts along the whole infinite line. If a flap is one sheet with a layer behind it, joined along an edge the fold crosses, both must turn or the crease between them opens. Name the flap with `where`, and when the check reports a TEAR, add the part it names.
7. **Name faces by where they came from on the sheet** (Phases 3, 4). `f.sheet` never changes; face objects go stale at the next cut and model positions change with every fold. A selector written against sheet regions still means the same paper ten steps later.
8. **Say what the engine cannot do instead of faking it** (Phases 2, 6). Outside reverse folds from a straight point, sinks, curved paper and models that end as a box or inflated have no exact motion yet. A fake teaches the viewer a fold that does not exist. Stop and report the step, or build the nearest honest fold and say in the header comment which step it replaces and why.

## Phase 1: Find the diagram and confirm the model

1. Search for a step-by-step diagram of the named model. origami.me is the first place to look: step text, a diagram per step, often a photo or GIF of hands doing the hard step. If a site you need is blocked by the session's network, get the host allowed first (see the repository's CLAUDE.md); do not read a copy of the page somewhere else.
2. Confirm the model is traditional: the diagram page, or a second source, calls it traditional, or names no designer. If a living designer is named, stop and tell the person, unless they are that designer.
3. Prefer the diagram with the most steps drawn and a picture for every step. You compare against those pictures in every iteration of Phase 4.
4. Decide where the model will live (Phase 7 has the two places) so that you know its import path before writing a line.

How to search, which sources to trust and how to read diagram symbols: `reference/diagrams.md`.

**Completion criterion:** you have the diagram's URL, it shows every step, and you can say in one sentence why the model is traditional.

## Phase 2: Read every step and name each fold

Write a step table in your scratch notes before any code: diagram number, the diagram's own words, the fold you name for it, the engine call it becomes.

Name each fold by its verb, not by how the picture looks:

```
What does the step say?
├── "Fold"                                   → plain fold: s.fold
├── "Fold and unfold"                        → crease: fold, keep the moved faces, then s.attach(moved, s.hinge(... -toward, 180)) in the next step
├── "Mountain fold" on a model folded in half → still a plain fold: both layers go behind together
├── "Turn over"                              → a pose change, pose: { ry: +180 }; coordinates stay as they were
├── "Inside reverse fold"                    → s.insideReverse (the point tucks between its own layers)
├── "Pull ... up and flatten"                → a pull (swan.ts), not a reverse fold
├── "Squash"                                 → squash (frog.ts)
├── "Petal fold"                             → free angles and s.pin (crane.ts)
├── "Rabbit ear"                             → whale.ts
├── A base collapses (waterbomb, square)     → scripted joints, s.rot + s.attach (frog.ts, crane.ts)
├── Outside reverse fold, sink, curl, inflate → the engine cannot: rule 8
└── Not sure                                 → find the step's photo or GIF; do not guess from the line art
```

Three models were wrong because a pull or a plain mountain fold was built as a reverse fold. Each technique with working code: `reference/folds.md`.

Measure proportions off the diagram: where a fold line meets an edge, as a fraction of that edge. Each becomes a named constant with a comment saying what was measured.

**Completion criterion:** every diagram step has a row, every row names one fold from the tree above, and every row marked "cannot" has a decision written next to it (stop, or the honest stand-in and why).

## Phase 3: Lay out the sheet and name its parts

1. Start the file: `node scripts/fold.mjs new <path/name.ts>`, run from the origami-loaders checkout (in this repository, or a clone of it beside your project). Check it once so you know the bench runs.
2. Choose the sheet. Square: [-1, 1] by [-1, 1]. Diamond start: corners (0, ±1) and (±1, 0), passed as the polygon to `new Folder(pose, polygon)`. Rectangle: inside the square (1 : 2 is x in [-0.5, 0.5]).
3. If the diagram starts "white side up", compile with `colourDown: true`, so the folds bring the colour out as they do on paper.
4. In the header comment, say which corner or edge of the sheet becomes which part of the model, and which side faces the viewer.
5. Write one function from a sheet point to a part name (`sector()` and `piece()` in frog.ts, `region()` in whale.ts). Every later `where` uses it.
6. Put the Phase 2 constants at the top of the file.

How `Folder`, model space and sheet space work: `reference/engine.md`.

**Completion criterion:** the file checks with only its intro step, and you can point at any part of the finished model and say which region of the flat sheet it is.

## Phase 4: Fold, one step at a time

Repeat this loop for each row of the step table, in the diagram's order. Never add two diagram steps between checks.

1. **Write the one step.** `diagram:` is the diagram's step number, `label:` the diagram's words, `duration:` 0.6 to 1.4 s. Fold lines, `side` points and axes are in model space: where the paper lies now, after the previous step. When unsure where something lies now, `dump` the previous step before writing the line.
2. **Check:** `node scripts/fold.mjs check <model.ts>`. Fix every problem before going on. A problem left in one step reappears in every step after it, as the broken fox's one TEAR did in four later steps.
3. **Render:** `node scripts/fold.mjs render <model.ts>`, then open `sheet.png` and look at the new frame. Reading the check output instead of the picture does not count.
4. **Compare** the frame with the diagram's picture of the same step: outline, which side of the paper shows, which flap is in front, where the points sit. Wrong colour everywhere means a `toward` is flipped (rule 4).
5. **If it moves more than one part, look mid-step:** `render --strip "<label>"`. A compound fold can end right and pass through paper that tears or flies apart.
6. Only now go to the next row.

Rules that apply while writing steps:

- Give every fold that should touch one flap a `where`. With no `where`, `s.fold` takes every flat face on that side of the line (rule 6).
- To remember what a fold moved, keep the moved faces' sheet polygons and test centres against them later (`within()` in swan.ts). An array of faces is good only until the next cut.
- Every step of a flat model ends flat: angles land on 0 or 180. A face left tilted is skipped by later folds and shows up as IDLE or TEAR.
- Two matching folds in one step overlap in time like two hands: `at: [0, 0.7]` and `at: [0.3, 1]`.
- Where folds run on into some layers and stop at others, `s.split` the stack first, then fold.
- When several things land in one plane at once, or a packet turns inside out, set the result with `s.layer(above, below)`.
- A fold that moves several creases at once (a base collapsing, a squash, a pull, a reverse fold) gets one driven angle and the others solved from it, so no shared point separates. The method and the solved cases are in `reference/folds.md`; never let each part run 0 to 180 on its own clock.
- As the paper gets smaller, scale the view up in that step's `pose`.

**Completion criterion for each step:** the check reports no problems for it, you looked at its frame (and its strip, if compound) beside the diagram's picture, and they match.

## When stuck

Do not guess and re-run. Each kind of problem has a bench command that shows the cause. The full playbook, per problem the check reports: `reference/bench.md`.

| What you see | Reach for |
| --- | --- |
| TEAR at some % of a step | The check names the crease and the two sheet points it joins. One moved and the other did not: add the missing part to `where`, or drive both from one angle. `render --strip` that step to see where it opens. |
| ORDER, or the wrong flap in front | `stack <model.ts> <step> <x,y>` on the point, read the layers top first, then add `s.layer`. |
| CANCEL | Two joints a face rides undo each other. `dump` the step and find the face that was attached twice. |
| IDLE: a fold moved no paper | `dump` the step before: the line misses the paper in model space, the `where` matched nothing, or the faces are tilted. |
| FRAME | The model leaves the view box (−1.6 to 1.6) mid-step. Change that step's `pose`; never close in on one part while another hangs out. |
| SIZE note | The finished model is outside 1.8 to 2.4 across. Scale the last folding steps' `pose`. |
| Check passes, picture is wrong | `dump <model.ts> <step> --at 0.999` and read where each face lies and which way it faces. A wrong side everywhere is a flipped `toward`. |
| Picture right at the end, wrong in the middle | `render --strip "<label>" --frames 12`, then `dump --at` the bad fraction. |
| An inside reverse fold will not land between its sides | `dump` to find the true spine (the crease between a near-half face and a far-half face). If the point lands outside its sides it is an outside reverse fold: rule 8. |
| Still stuck after two attempts on one step | Re-read the diagram step and its photo. Most stuck steps are a misnamed fold from Phase 2. |

## Phase 5: The finish

1. **The model's own small show.** One or two steps between the last fold and the outro, in which the finished model does what it is: the boat rocks, the heart beats, the frog hops, the fox tilts its head. A part that moves is a `hinge` about its own crease, a few degrees out and back (`ease: 'breathe'` or `'flap'`); a whole-model motion is a `path` on the pose. Never a swing in the plane (rule 5).
2. **Time.** First step `phase: 'intro'` (the sheet arrives), last step `phase: 'outro'` (the model leaves). Each fold 0.6 to 1.4 s, the whole loop 8 to 25 s. Nothing folds on a slow clock.
3. **The frame.** The finished model is 1.8 to 2.4 across and inside −1.6 to 1.6 at every moment of every step but the intro and outro. A model that ends on its side turns the view with `rz: 90`.
4. **The header comment.** What the model is; the diagram's source and that the model is traditional; what it does when finished; sheet coordinates and which corner or edge becomes which part; which side faces the viewer; any step that departs from the diagram and why (rule 8).

How time, `pose`, `path`, `arc` and the frame work: `reference/view.md`.

**Completion criterion:** check reports no problems and no SIZE note, the loop is 8 to 25 s, and the header comment answers every item in step 4.

## Phase 6: The final proof

Run all three. Do not report the model finished until each holds.

1. `node scripts/fold.mjs check <model.ts>` exits 0 with no problems.
2. `render`, then open `sheet.png` and `final.png`. Put each frame beside the diagram's picture of the same step, every step, and write down any difference. A difference you cannot fix is reported, not hidden.
3. `render --strip "<label>"` for every step that moves more than one part, and look at every frame of every strip.

Then report: the diagram's URL, the step table, the commands you ran, and every place the model departs from the diagram.

**Completion criterion:** all three hold and the report names every departure, or says there are none.

## Phase 7: Put the model where it goes

**In someone's own project.** The model file imports from `'origami-loaders'` and exports its build function (`export function buildLily() { ... return F.compile(); }`), which is how the bench finds it. Where the app starts, register it and use it:

```ts
import { registerModel } from 'origami-loaders';
import { buildLily } from './lily';
registerModel('lily', buildLily);
// <origami-loader model="lily"></origami-loader>
```

**In this repository.**

1. Move the file to `src/models/<name>.ts` and change its imports to the engine's own modules (`'../fold'`, `'../motion'`, `'../geom'`, `'./kinematics'`), as the other models there do.
2. Import it in `src/models/index.ts` and add `['<name>', build<Name>]` to the registry.
3. `npm run skill`, which copies it into `skills/fold/examples/`. Never edit `examples/` by hand; the tests fail when it is out of date.
4. `npm test`.

**Completion criterion:** the model folds in its `<origami-loader>`, and in this repository `npm test` passes.

## Reference files

Open each at the moment named, not before.

| File | Open it when |
| --- | --- |
| `reference/lessons.md` | Once, all of it, before Phase 1. |
| `reference/diagrams.md` | Phase 1 and 2: finding a diagram, judging a source, reading its symbols. |
| `reference/engine.md` | Phase 3, and whenever you need the exact signature or behaviour of `Folder` or a `StepBuilder` method. |
| `reference/folds.md` | Phase 2 to name a fold, Phase 4 to write any fold that is not a plain one. |
| `reference/view.md` | Phase 5, and whenever FRAME or SIZE is reported. |
| `reference/bench.md` | Whenever the check reports a problem or the picture is wrong. |
| `examples/*.ts` | When folds.md points at one. boat.ts and fox.ts are the shortest whole models; frog.ts and crane.ts hold the compound folds. |
| `snippets/` | When a reference file cites one. |
