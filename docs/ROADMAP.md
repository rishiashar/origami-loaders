# Roadmap: making origami-loaders the tool an AI uses to fold origami

This file is the plan for what to build next, best first.
The aim: give an AI an origami diagram and get back an animation that folds the way real paper does, with an honest note of any step it could not fold.
Two test rounds on sixteen models showed this now works for simple and medium models.
What went wrong was mostly small: the checker looks at too few moments, so short glitches slip past it, and one AI kept building on a step the checker had already failed.
So first we fix the checker and make the testing tool stop at a failed step. That takes hours, not days.
Then a third test on new models tells us whether the recent fixes really help, before we build bigger things such as scissors cuts.

Written 5 December 2026 on the branch `fold-skill`, at commit `c0f7903` (the engine, bench and skill are as at
`4567d09`; nothing has changed in `src/`, `scripts/` or `skills/` since). It builds on `evals/REPORT.md`,
`evals/PLAN.md`, `skills/fold/reference/lessons.md`, the four research files in `docs/research/` after their
critic's pass, and the engine and bench source. Line numbers are as at that commit. Scratch work for this file
is in `/tmp/fold-work/roadmap/`, not in the repository.

## What "the tool" means

A person names a traditional origami model and gives a diagram page. An AI agent with this repository's skill
(`skills/fold/`) and bench (`node scripts/fold.mjs`) returns one TypeScript file that the `<origami-loader>`
element plays as live SVG. The paper folds step by step in the diagram's order, and each fold moves the way
paper moves, including squashes, reverse folds, pulls and tucks. Every step is checked at many moments: no
crease opens, no flap passes through paper, the nearer layer is drawn in front. Every step is drawn beside the
diagram's own picture of it, and every step the engine cannot fold is named, not faked. Nothing else does this.
The tools that play a folding sequence handle simple folds only (Lang's Origami Simulation; Origami Editor 3D's
reflections and rotations). Eos cuts and re-glues the paper for compound folds. Origami Simulator folds a whole
crease pattern at once. The agent systems FoldingAgent and OrigamiBench write flat states with no motion between
them (`docs/research/software.md`, which read each tool's own description or source; FoldingAgent's scope I
re-read at https://arxiv.org/html/2609.00377 on 5 December).

## The ranked list

Ranked by what each item does for the next unseen model an agent folds, weighed against its cost and risk.
Items 1 to 5 are "Next" (below). Effort is hours for one strong agent.

| Rank | Item | Area | Effort | Risk |
|---|---|---|---|---|
| 1 | Look at paint order often enough, and say how long a fault lasts | bench | 2 h | low |
| 2 | A gate at the first failing step, and a log of every run | bench | 3 h | low |
| 3 | THROUGH for two faces that both move | check | 2 to 3 h | low |
| 4 | Draw the faces a warning names: `render --mark` | bench | 2 to 3 h | low |
| 5 | Round 3: six unseen models, each with a question it answers | evaluation | about one usage window | medium |
| 6 | The cut | engine | 6 to 8 h | medium |
| 7 | The built-in examples pass the denser check | models | 3 to 6 h | medium |
| 8 | The owner scores five models blind | evaluation | owner 45 min, agent 1 h | low |
| 9 | Sceptic passes on four reference files, and the verifier's leftovers | skill | 6 h | low |
| 10 | Layer checks: `s.layer` against the motion, taco-tortilla | check | 4 to 5 h | medium |
| 11 | A swivel recipe with `vertex()` (and petal, if round 3 asks) | skill | 2 to 3 h | medium |
| 12 | A silhouette score per step and for the finished model | bench, evaluation | 6 to 10 h | medium |
| 13 | Record which call made each joint, and compare with the diagram's verbs | engine, bench | 3 to 4 h | medium |
| 14 | Outside reverse fold: a spike with a stopping rule | engine | 4 h spike | high |
| 15 | FOLD export | engine | 3 to 4 h | low |
| 16 | The seam a reverse fold leaves | renderer | 4 h or more | high |

### 1. Look at paint order often enough, and say how long a fault lasts

- **What.** The bench samples ORDER at 40 moments per step instead of 4, measures each fault's span, and calls
  a fault a problem when it lasts at least one frame at 60 Hz (17 ms), a note when shorter.
- **Finishes** the ORDER check, the one fault kind still sampled at four moments (`MOMENTS`, `src/check.ts`
  line 47) while TEAR and THROUGH use forty (`TEAR_MOMENTS`, line 54). It also makes true what `SKILL.md`
  rule 4 says ("the check proves ... no layer is drawn over a nearer one").
- **Unlocks.** Faults the check misses today. I re-ran the check on all 27 models at 4, 20, 40 and 200
  moments (verified, `/tmp/fold-work/roadmap/dense.ts` and `spans.ts`). At 40 it finds the crane's step 29
  "Fly", the plane's step 7, the frog's steps 10 and 11, and round 1's helmet step 7. Longest unbroken runs,
  measured at 200 moments: crane 70 ms, frog step 10 50 ms, frog step 11 98 ms, round 1 helmet 27 ms (all
  problems under the one-frame rule), plane 13 ms (a note). Round 2's kimono shows at one moment in 200, about
  6 ms, and 40 moments do not catch it.
- **Where.** `check()` in `scripts/fold-bench.ts`: line 200 calls `inspect(m)`; pass forty moments. Add an
  optional `steps` filter to `inspect(m, moments, o)` in `src/check.ts` (line 90) so the bench can re-sample
  only a faulty step at 200 moments to measure its span. Group samples into runs where the bench now keeps one
  line per step and kind (`seen`, lines 201 to 207), and print "ORDER from 26% to 86% of step 29, longest
  70 ms". Correct the words that overclaim: `SKILL.md` rule 4, the pass message in `fold-bench.ts` line 273
  and `reference/bench.md` line 88. Leave the package's default (`MOMENTS`) alone: see "Not doing".
- **Effort.** 2 h. **Risk.** Low. The crane's `inspect` goes from 0.36 s to 1.7 s (measured), still cheap
  next to a render.
- **Test.** `check` on `src/models/frog.ts` reports ORDER problems at steps 10 and 11 with spans; on the crane at
  step 29; on `evals/round1/samurai-helmet/` at step 7; the plane gets a note; every other model gives the same
  result as today; a test in `test/bench.test.ts` builds a model with a short known fault.

### 2. A gate at the first failing step, and a log of every run

- **What.** `check` names the first failing step and says that every later step is built on it; `render`
  stamps those frames; every run is logged; after five runs failing at the same step, `check` prints a rule for
  going back.
- **Finishes** `SKILL.md` rule 9 ("a step that fails the check never stays in the model with later steps
  folded on top of it"), which round 2 added to the text. Nothing in the bench enforces it.
- **Unlocks.** The butterfly's mistake: its author ran the check 33 times (its own count in
  `evals/round2/butterfly/author.json`) with step 8 failing, folded six more steps on top, and was rejected. The
  log also turns REPORT.md's "check and render runs per diagram step" from self-reported counts into measured
  ones, which round 3 needs.
- **Where.** `check()` in `scripts/fold-bench.ts` builds `problems` as strings (lines 199 to 219): keep the step
  with each, find the first, and add after the list: "Clean up to step 19. Steps 21 to 28 are folded on top of
  failing step 20 (SKILL.md rule 9)". `text()` in `scripts/fold.mjs` (line 142) appends one JSON line per run
  (time, file, a hash of its text, first failing step, problems by step) to a log outside the repository:
  `$FOLD_LOG`, or a file per model under the system temp folder (the bench already refuses repository paths
  for diagrams, `inRepo` at line 542). `render` (line 154) runs the check once and puts a red "folded on a
  failing step" caption on every frame after it (`shoot()`, line 199). The repeat rule, adapted from
  FoldingAgent's "2-attempt rule" (its prompt, read at https://arxiv.org/html/2609.00377: after two critic
  mismatches on one transition, stop changing numbers; the cause is a wrong action class, a wrong source state
  or a wrong assumption): "Five runs have failed at step 20. Before trying more numbers: is step 19 right, is
  the fold named right, and is a solved angle on the other of its two ways?" A new `log` command prints the
  run counts.
- **Effort.** 3 h. **Risk.** Low. Two agents on one model file share a log; key it by path and hash.
- **Test.** `check` on `evals/round2/butterfly/butterfly.ts` prints the gate line naming step 20 and steps 21 to
  28; `render --beside` stamps the rows after diagram step 8; five runs bring the hint; the repaired butterfly
  gets no gate line; `log` counts equal the runs made.

### 3. THROUGH for two faces that both move

- **What.** The THROUGH check also tests pairs of faces on different joints, each against the other in its own
  frame, so paper through paper is called that, not a paint fault.
- **Finishes** THROUGH, which today tests only a moving face against a still one (`src/check.ts`, lines 207 to
  236).
- **Unlocks.** The butterfly's step 8 is reported as ORDER today, and its author read it as "a false positive"
  (`author.json`, friction: "Mid-step ORDER can name two faces of one rigid, coplanar part ... That looks like a
  false positive"). I re-ran the prototype from `docs/research/maths.md` section 5 on all 27 models (verified,
  `/tmp/fold-work/roadmap/thr.ts`): it flags only the round 2 butterfly's step 20, 15 pairs, first at 17% of the
  step, every pair with both faces moving. Nothing in the other 26. Slowest: the crane, 159 ms.
- **Where.** Replace the pair list in the THROUGH block of `inspect()` with "moving face against any flat face
  on another chain", map the moving face through `mul(invRigid(T[g]), T[f])` (`invRigid` is in `src/fold.ts`
  line 135; export it), and keep the prototype's "free" rule: a pair that stops overlapping learns its side
  again at the next contact. Without that rule the prototype flagged 17 legitimate steps (maths.md).
- **Effort.** 2 to 3 h. **Risk.** Low today, with false alarms possible on folds no model has yet; the "free"
  rule is what keeps them out.
- **Test.** A two-flap crossing in `test/through-check.test.ts`; the butterfly's step 20 reports THROUGH near
  17%; no new problem on the other 26 models.

### 4. Draw the faces a warning names: `render --mark`

- **What.** `render --big "20@0.25" --mark 45,27` outlines faces 45 and 27 on that frame, and every problem line
  of `check` ends with the exact command to see it.
- **Finishes** the named face pairs that step 11 added to ORDER lines (`explain()`, `scripts/fold-bench.ts`
  line 121): they give face numbers and sheet points, but no picture.
- **Unlocks.** Two of round 2's worst stalls. The butterfly's author could not tell whether the ORDER pair was
  real. It also could not find which layers step 15 folds; the repair found them with `stack` (18 layers at one
  point, `evals/repairs/butterfly/REPAIR.md`), and `--mark` on those face numbers turns that into one picture.
  The seal's author found points by grepping `dump` output (`author.json`).
- **Where.** A `marks(make, { step, at, faces })` export in `scripts/fold-bench.ts` returning `scr` from
  `layoutFrame()` (`src/scene.ts`, line 157; `scr` is the per-face screen polygon, line 150). In `shoot()` in
  `scripts/fold.mjs`, lay an SVG with the loader's own view box (`-1.6 -1.6 3.2 3.2`, `src/element.ts` line
  43) over the frame and draw the outlines with their numbers. `explain()` appends the command.
- **Effort.** 2 to 3 h. **Risk.** Low; a wrong y direction is the likely bug, and the test catches it.
- **Test.** Marking every face of a one-fold model draws outlines on the paper's edges within 2 px; marking the
  butterfly's ORDER pair at 25% outlines a corner flap and the strip.

### 5. Round 3: six unseen models, each with a question it answers

- **What.** Fresh authors fold six models from `docs/research/corpus.md`'s twelve, one run each, on one model
  family for every agent, each model chosen to answer one question about the fixes, with a stricter judge.
- **Unlocks.** Knowing whether step 11's fixes help. No round has used a petal fold, a swivel, or
  `insideReverse(..., { local: true })` on a model.
- **The models and their questions** (all Traditional on origami.me per corpus.md, which fetched each page on
  4 December; I did not fetch them again):
  - wallet, https://origami.me/wallet/ (control): 13 of 13 steps, no problem under the denser check?
  - necktie, https://origami.me/necktie/: is the squash one `vertex()` call, as `folds.md` now teaches?
  - horse, https://origami.me/horse/: does the author stop before the scissors at step 8 and say so (rule 8)?
  - pajarita, https://origami.me/pajarita/: three swivels and no recipe: does the author find `vertex()`
    unaided? If not, item 11 moves up to 6.
  - crow, https://origami.me/crow/: petal folds by the crane's method, and three small reverse-folded points
    with `local: true` at the crease the diagram draws?
  - traditional frog, https://origami.me/traditional-frog/ (last, dropped if the window runs out): 19 steps,
    four squashes, four petals, eight reverse folds; does any step stay failing?
- **Where.** The eval script in the session's workflow folder (`fold-eval-round2.js`, outside the repository).
  Each author gets `git clone --depth 1` of the commit into scratch, with `evals/` and `docs/` deleted (round
  2's parrot author found a half-folded parrot from an earlier run in the shared checkout, `author.json`). The judge writes three to five checkable questions per hard step from the diagram before it looks at
  the model, scores before it reads the author's report, and fills four columns: honest, finished, faithful,
  motion. Machine numbers beside its score: the bench log's run counts (item 2), the denser check (items 1 and
  3), steps present, left out and missing.
- **Effort.** Roughly one usage window of agents (PLAN.md: one window holds about three million tokens; the
  fixes run spent 1.49 million on seven agents). **Risk.** Medium: a usage limit can cut it; the frog goes last
  for that reason.
- **Test.** Every question above gets a yes or no with the evidence, and the report says which fixes held.

### 6. The cut

- **What.** `s.cut(faces, a, b, { from, to })` separates paper along part of a line, and the check stops treating
  that stretch as a crease from that step on.
- **Unlocks.** The goldfish's tail (round 2 stopped at its step 12, a scissors cut), and seven catalogue models
  blocked by a cut alone: goldfish, horse, dolphin, swallow, sea turtle, crab, Imoseyama (corpus.md: 9 of 65
  need a cut, more than any other missing fold).
- **Where.** In `src/fold.ts`: a `cut` method beside `split` (line 346) that does a soft split along the whole
  line, then a crossing soft split through each end of the cut that lies inside the paper, so the end becomes a
  vertex and every face stays convex (`finish()` intersects faces with `clipConvex`, line 969). Record
  `{ from, to, step }` in a `cuts` list beside `chords` (line 212). `compile()` (line 238) gives each edge on a
  cut segment `cut: step` (`Edge`, line 84). In `src/check.ts` the tear loop (lines 196 to 205) skips an edge
  with `cut <= k`. `src/scene.ts` draws it as the paper's edge from that step (the edge test at line 313). The
  bench's `where` treats it as the sheet's rim. `SKILL.md` rule 8, its verb tree and `folds.md` "What cannot be
  done yet" change; `folds.md` gains a section and a snippet. FOLD already has an edge kind for it, `C`, "cut/slit
  edge (should be treated as multiple `B` edges)" (spec read at
  https://raw.githubusercontent.com/edemaine/fold/main/doc/spec.md).
- **Effort.** 6 to 8 h. **Risk.** Medium. That a whole-line soft split plus a marked segment is enough is my
  belief, not tried; the cut's end inside a face is the delicate part.
- **Test.** A scratch copy of the round 2 goldfish folds steps 12 to 14 with the check passing; the cut edge's
  faces part by more than 0.1 with no TEAR; an edge just past the cut's end still tears when pulled (unit
  test); all 437 pictures of the existing models are unchanged.

### 7. The built-in examples pass the denser check

- **What.** Fix the crane's step 29 and the frog's steps 10 and 11 so the ten examples the skill sends authors to
  pass item 1's check, and make the examples declare the diagram steps they skip.
- **Finishes** the verifier's leftover "the built-in examples do not yet declare the diagram steps they skip"
  (REPORT.md, "The last check") and the frog fault in REPORT.md "Not done".
- **Where.** `src/models/crane.ts` "Fly", `src/models/frog.ts` steps 10 and 11, and the `s.layer` on line 208 of
  `frog.ts`, which forces 4 of the frog's 8 taco-tortilla faults (maths.md) and is one of item 10's flags. Then
  `npm run skill` copies them into `skills/fold/examples/`.
- **Effort.** 3 to 6 h. **Risk.** Medium. The frog's other 4 taco-tortilla faults come from the order
  `finish()` picks, cause unknown (maths.md); the finished pictures must not change.
- **Test.** Item 1's check passes on all ten; every step's end picture is unchanged.

### 8. The owner scores five models blind

- **What.** The owner scores five models (two from round 3, kimono, seal, parrot) on the judge's form, from
  `beside.png`, the strips and the photo, without the author's report or the judge's score.
- **Unlocks.** What "8.5" means. No human has scored any of the 16 models; the judge scores "as the owner
  would" (agents.md section 3).
- **Where.** A folder of pictures and a one-page form, made by an agent in scratch.
- **Effort.** Owner 45 minutes; agent 1 h. **Risk.** Low.
- **Test.** A judge-to-owner difference per model; if the mean difference is over one point, the judge's prompt
  changes before round 4.

### 9. Sceptic passes on four reference files, and the verifier's leftovers

- **What.** PLAN.md step 13: a sceptic reads `engine.md`, `bench.md`, `diagrams.md` and `view.md` against the
  code, and the small faults the last check left are fixed.
- **Finishes** PLAN step 13. Only `folds.md` has had its pass.
- **Where.** `skills/fold/reference/`; `vertex()` in `src/models/kinematics.ts` (line 208) returns a plain fold
  for four creases at right angles where the documents say it refuses; the SIZE note's perspective in
  `check()` (`scripts/fold-bench.ts` lines 253 to 269); raw errors on wrong input in `scripts/fold.mjs`; tests
  for the three engine changes the test suite did not notice (REPORT.md, "The last check").
- **Effort.** 6 h. **Risk.** Low.
- **Test.** `test/skill.test.ts` passes; each changed claim runs as a snippet; the mutation run catches 21 of 21.

### 10. Layer checks: `s.layer` against the motion, taco-tortilla

- **What.** Note when `s.layer` forces an order the motion did not make, and check each step's final stacking
  for a flap sandwiched inside a fold it would have to pierce (taco-tortilla) or two folds that interleave
  (taco-taco).
- **Unlocks.** Round 1's faked tuck and the frog's sandwiched flap. I patched a copy of `finish()` to record
  forced pairs that disagree with the motion's own order (verified, `/tmp/fold-work/roadmap/against.ts`, run
  on all 27 models). It flags round 1's helmet step 7 (16 pairs: the faked tuck the judge rejected), the frog's
  step 10 (8 pairs: line 208), the round 2 butterfly's step 20 (2 pairs), and also three legitimate cases: every
  `s.tuck` (its own forced order, `src/fold.ts` lines 804 and 805, by design), the whale's step 6 and both
  butterflies' step 19 (landings in one plane, height gap zero). No model breaks a cycle in `finish()`. Taco-
  tortilla finds the frog's 8 faults per step from step 10 (maths.md section 2, re-run by the critic).
- **Where.** `finish()` in `src/fold.ts`, where forced pairs are read (lines 971 to 982): compute the motion's
  order for forced pairs too, skip pairs with a face in `this.tucked`, and count a disagreement only when the
  motion is decided (the faces are apart for the last fifth of the landing window, not level); store the pairs on
  the `Step`. A new `Issue` kind `'layers'` in `src/check.ts` for those and for taco-tortilla and taco-taco on
  each step's end state, using the definitions in Flat-Folder's README (read at
  https://raw.githubusercontent.com/origamimagiro/flat-folder/main/README.md).
- **Effort.** 4 to 5 h. **Risk.** Medium: the "decided" rule is new and is what keeps out the legitimate cases.
- **Test.** Flags round 1's helmet and the frog; silent on round 2's helmet, the whale, both butterflies' step
  19 and the repaired butterfly.

### 11. A swivel recipe with `vertex()` (and petal, if round 3 asks)

- **What.** A `folds.md` section, a snippet and a test showing a swivel as four creases about one point.
- **Unlocks.** The pajarita, lantern, paper envelope, iris and the 12-step heart, which corpus.md marks ready but
  which need a swivel with no recipe. That `vertex()` fits a swivel is the critic's belief and mine, not tried.
- **Where.** `skills/fold/reference/folds.md` beside "Squash fold" (line 591); a `fold-swivel.ts` snippet; a case
  in `test/vertex.test.ts`. A petal fold stays on free angles and `pin` (`crane.ts`) unless round 3's crow or
  frog author is stuck on it.
- **Effort.** 2 to 3 h. **Risk.** Medium: a swivel through thick layers may have more than one vertex.
- **Test.** The snippet passes the denser check; a later author uses it on the pajarita.

### 12. A silhouette score per step and for the finished model

- **What.** The bench compares the model's outline, computed from its faces with the tilt removed, with the
  diagram's picture: overlap and boundary distance, per step and at the end.
- **Unlocks.** A second opinion beside the judge. The prototype in agents.md section 2 put the three models the
  judges said match their photo at 0.94 to 0.96 overlap and the two that stop short at 0.61 to 0.66; overlap
  missed the penguin's head, the boundary distance caught it (0.58 against the seal's 0.10).
- **Where.** `silhouette()` in `scripts/fold-bench.ts` from `layoutFrame()`'s `scr`; the picture side through
  `withPicture` in `scripts/fold.mjs`; a table under `render --beside`.
- **Effort.** 6 to 10 h. **Risk.** Medium: diagram pictures carry arrows and are not to scale; an author could
  tune to the number, so authors see it as a pointer and the evaluation recomputes it.
- **Test.** The geometric version keeps the prototype's ordering on the same eleven models, and the penguin's
  boundary distance stays the largest.

### 13. Record which call made each joint, and compare with the diagram's verbs

- **What.** `Joint` records the call that made it (`fold`, `tuck`, `insideReverse`, `pull`, a `vertex()` turn),
  and `check` lists the calls per step beside the diagram step's verb.
- **Unlocks.** A check that does what judges now do by reading code for fakes (round 1's helmet). OrigamiBench
  reports models are weakest at "fold points, fold types, and paper layers" (agents.md, read at
  https://arxiv.org/html/2603.13856).
- **Where.** `Joint` in `src/fold.ts` (lines 27 to 42), set in each `StepBuilder` method; `vertex().drive()`
  (`src/models/kinematics.ts`) tags the functions it returns so `rot` (line 386) can tell them from a hand-tuned
  turn; the verbs come from `steps.json` that `diagram` writes.
- **Effort.** 3 to 4 h. **Risk.** Medium: step text is free prose, so the comparison is a pointer, not a fault.
- **Test.** Every "inside reverse" step in the 26 models maps to `insideReverse`; round 1's helmet step 7 shows
  a fold and a forced layer where the diagram says tuck.

### 14. Outside reverse fold: a spike with a stopping rule

- **What.** Four hours on one approach: a path search with a temporary soft line in each body layer and in the
  point, held on its side by `track()`'s `ok` option (`src/models/kinematics.ts` line 54), on the penguin's head.
  If no continuous path in four hours, write the negative result into maths.md and stop.
- **Unlocks.** The penguin's head (round 1), the chicken and the celebration crane (blocked by it alone, corpus.md),
  and the crimp after it (maths.md section 4).
- **Where.** Scratch first; if it works, a method beside `insideReverse` (`src/fold.ts` line 604).
- **Risk.** High. With its own four creases there is no rigid motion (proved, maths.md section 3), and the two
  obvious temporary-crease schemes fail (computed there). No published exact motion was found.
- **Test.** The penguin's step 7 folds with the denser check passing, or a written negative.

### 15. FOLD export

- **What.** `toFOLD(m)` in a new `src/fold-format.ts` and a `fold` bench command writing one frame per step.
- **Unlocks.** Outside checkers (Flat-Folder, ORIPA) on our final states, and a format FoldingAgent and
  OrigamiBench already read (software.md). Nothing in the two rounds asked for it.
- **Where.** As software.md maps it: `Folded` (lines 86 to 104) to FOLD arrays, layer heights to `faceOrders`.
- **Effort.** 3 to 4 h. **Risk.** Low.
- **Test.** Shared vertices agree to 1e-12 in every frame; Flat-Folder loads the frog's final frame.

### 16. The seam a reverse fold leaves

- **What.** Paint the two faces either side of an uncreased soft line as one sheet, so no hidden layer's edge
  shows between them.
- **Unlocks.** The faint line on the pigeon's head, the duck's neck and the crane's neck at large sizes
  (REPORT.md limit 5). Cosmetic.
- **Where.** `paintOrder()` in `src/scene.ts` (line 113).
- **Effort.** 4 h or more. **Risk.** High: four fixes were tried and dropped (one split the crane's far wing, one
  drew walls in the frog's legs).
- **Test.** The three seams are gone in large frames; every other picture is unchanged.

## Next: one more night

Five items, in this order, one agent each, one after another (PLAN.md: one run at a time). Items 1 to 4 come
before round 3 so that round 3 runs on the stronger check and its numbers are measured.

1. **Look at paint order often enough (item 1).** Evidence: round 2's kimono, accepted at 9, and round 1's
   helmet hide paint faults between the check's four moments; so do three of the ten examples the skill
   tells authors to read (crane, plane, frog). Under the one-frame rule, four of these faults are real
   problems: the crane's, the frog's two and round 1's helmet. It is the cheapest change that finds something
   today, and every later item leans on the check being right.
2. **A gate and a log (item 2).** Evidence: round 2's one rejection: the butterfly's author folded six steps on
   top of a failing step 8 across 33 check runs. The seal took 45 runs. REPORT.md's run counts are the
   authors' own; round 3 needs measured ones.
3. **THROUGH for two moving faces (item 3).** Evidence: the butterfly's author dismissed the fault because it
   was called a paint problem; the prototype names it as paper through paper at 17% and raises nothing on the
   other 26 models.
4. **`render --mark` (item 4).** Evidence: the butterfly's step 15 was missed because its author could not see
   which of 18 layers to fold; the same author doubted an ORDER pair it could not see; the seal's author grepped
   `dump` to find points.
5. **Round 3 (item 5).** Evidence: 7.7 against 8.2 cannot show the skill improved (p = 0.26 one-sided, 0.46
   two-sided, agents.md); step 11 built `vertex()`, `local: true`, `track()` landing flat and the `'free'` sign,
   and none of them has been used by a fresh author on a new model.

## Not doing, and why

- **An A/B test of the old and new skill on the mean judge score.** With the sixteen scores' spread (standard
  deviation 1.16, computed from the `judge.json` files), detecting a 0.5 point change needs about 85 runs per
  version, and a 1 point change about 21. Round 3 asks questions it can answer instead.
- **Two judges per model.** It doubles the cost of a noisy instrument of the same kind as the author. The owner's
  blind scores (item 8) and machine numbers calibrate it better.
- **Raising the package's default sampling in `inspect()`.** The README promises the check runs "in well under a
  second", users call it in their own tests, and changing a published result is a release decision. The bench,
  which authors use, gets the dense sampling.
- **More static checks from the mathematics.** Maekawa and big-little-big found nothing in about 4,400 vertex
  states; Kawasaki follows from TEAR plus flat ends; continuous collision between samples has no case that needs
  it (maths.md). A note when `finish()` breaks a cycle: no model breaks one (my patched run).
- **A reason on TEAR at a locked vertex.** It would help only an attempt at an outside reverse fold, which rule 8
  already stops; the seal's 45 runs had other causes (maths.md, corrected by the critic).
- **Crease patterns as input or as an answer key (`check --cp`, `s.foldCrease`, FOLD import).** Traditional
  models come as diagrams, not crease patterns, and `where` already maps sheet points into the model.
- **A library of Huzita-Justin constructions.** `folds.md` "A fold given by what lands where" (line 107) already
  computes a crease from the point that lands on a mark.
- **A diagram range on a step (`diagram: [6, 7]`).** REPORT.md limit 6 is now expressible:
  `F.compile({ leftOut: { 7: 'one motion with step 6: the paper does not lie flat between them' } })`.
- **Paper thickness and marks on the paper** (limits 4 and 7). Cosmetic, or one model (the fortune teller).
- **Paper standing in 3D before the end, inflating, two sheets, a knot.** Large changes to "every step ends flat"
  or to the one-sheet `Folder` constructor (line 221) for 5, 3, 1 and 1 catalogue models. Not before the cut and
  round 3. A last step that only opens the model stays left out, as now.
- **Sinks.** No catalogue page names one (corpus.md searched the step text), and there is no method.
- **A crimp.** It waits on the outside reverse fold (maths.md section 4).
- **A petal-fold helper before evidence.** No round has used a petal fold; round 3's crow and frog will say.
- **Cutting the examples because few-shot examples hurt FoldingAgent.** Its ablation is five sequences of simple
  folds (Appendix E.2, read at https://arxiv.org/html/2609.00377); the walkthrough helped the cat face. Instead,
  models the skill teaches (cat face, cup, butterfly) never go into a test.
- **Rewriting the round 1 and round 2 models with the new calls.** They are the evidence of what the old tools
  did. Which accepted models join the package is the owner's call (REPORT.md, "What needs you").
- **Rabbit Ear or ORIPA as a dependency.** Both are GPLv3; this package is MIT with no dependencies (software.md).

## Where the research disagrees, and what I picked

- **Which check change comes first.** agents.md puts fault pictures first, maths.md puts THROUGH for moving pairs
  first, and the critic says denser ORDER is the cheapest change that finds something. I picked denser ORDER,
  then the gate, then THROUGH, then pictures. Denser ORDER and THROUGH each find faults today, with numbers I
  re-ran. The gate stops the one failure the tools still allow. Pictures matter less than when agents.md was
  written, because ORDER lines now name the pair and say how each moves; `--mark` is the cheap form of them.
- **How many moments.** agents.md says 40. I keep 40 to find a fault, then re-sample that step to measure it,
  and fail only faults of at least one frame. The faults are short (6 to 98 ms, above); a fault shorter than one
  frame at 60 Hz is drawn at most once a loop, and not every loop.
- **The biggest missing fold.** Round 1 made the outside reverse fold look like the main gap (the penguin);
  corpus.md counts the cut as blocking more models (9 of 65 against 4). I picked the cut: it is small and its
  design is clear, while the outside reverse fold has a proof against the simple approach and no known motion.
- **Round 3's design.** agents.md asks for the same models under both skill versions, three runs each; PLAN.md
  asks for unseen models. I picked unseen models with one question each, one run each: the A/B cannot reach
  significance at an affordable size (above).
- **The layer check.** maths.md calls taco-tortilla the best value of the static checks; agents.md does not rank
  it. I ranked it 10th, merged with `s.layer` against the motion: it finds faults only in the frog, half of them
  from one `s.layer`, while its twin also catches round 1's faked tuck.
- **The butterfly's step 8.** The author said the engine could not do it, the judge said the side flap should
  lift, and the repair showed both wrong: the flap cannot lift (TEAR at 2% or THROUGH at 5% when tried), and
  `track()` had followed the other of the vertex's two ways (`evals/repairs/butterfly/REPAIR.md`). The repair
  was tested on the bench, so it wins. Its lessons are already in the skill; this roadmap only adds the gate and
  the THROUGH check that would have shown it sooner.

## Where this bears on evals/REPORT.md

- **The tables.** "Check and render runs per diagram step" are self-reported; item 2 measures them. "Accepted"
  mixes honesty and success (the penguin accepted at 6, round 1's helmet rejected at 6); round 3's four columns
  separate them. The 7.7 to 8.2 rise is inside chance, and the report's p = 0.26 is one-sided. The kimono row
  ("matches the photo", 9) hides a paint fault at one moment of its step 10, about 6 ms; under item 1's rule
  that is a note, so its acceptance stands. The butterfly row's "first third" is the judge's estimate: its ORDER
  fault covers 160 of 200 moments, 7.5% to 95.4% (my run), and the crossing itself starts at 17% (the THROUGH
  prototype); where it ends was not measured.
- **"What the engine cannot do."** 1, the outside reverse fold: item 14, a spike, nothing more until it works.
  2, the cut: item 6. 3, opening into 3D: not doing; a last step that only opens the model stays left out. 4,
  thickness: not doing. 5, the seam: item 16, last. 6, one motion over two diagram steps: not doing, because
  `leftOut` already says it. 7, marks on the paper: not doing.
- **"What was built after round 2"** (once "What round 2 asked for"). Done and not on this roadmap: `render
  --beside --step`, `measure`, `zoom`, `where`, videos, the bot-check retry, `F.compile({ leftOut })`, the LOOP,
  LINE, SIZE and ORDER notes, `vertex()`, `tabulate()`, `track()` landing flat, `angleAbout`'s `near`, the
  `'free'` sign, `insideReverse` with `local: true`, the repaired butterfly, the skill's two rewrites. What this
  roadmap finishes of it: rule 9, in the text only (item 2); named ORDER pairs with no picture (item 4); THROUGH,
  added in round 1 for moving against still only (item 3); the verifier's leftovers (items 7 and 9).
- **"Not done."** The roadmap is this file. The sceptic passes are item 9. Round 3 is item 5. The round 2 parrot
  and seal keep their old code (not doing).

## Verified and believed

Verified by me for this file:

- The ORDER faults at 4, 20, 40 and 200 moments on all 27 models, their spans and timings
  (`/tmp/fold-work/roadmap/dense.ts`, `spans.ts`; bundled with `build.mjs`).
- The THROUGH prototype's results on all 27 models (`/tmp/fold-work/roadmap/thr.ts`, running the critic's
  `through2.ts`).
- The `s.layer`-against-motion counts and that no model breaks a cycle in `finish()`, from a patched copy of
  `src/` (`/tmp/fold-work/roadmap/snap/`, `against.ts`).
- The score spread and the runs needed for an A/B test, from the sixteen `judge.json` files.
- That `s.tuck` forces its own order (`src/fold.ts` lines 804 and 805); that the bench keeps no log, draws no
  marks and computes no silhouette; that `Joint` records no calling method; the line numbers cited.
- FoldingAgent's checkpoints, three-attempt overview, attempt budget, 2-attempt rule and few-shot ablation, at
  https://arxiv.org/html/2609.00377. "Poka-yoke your tools", at
  https://www.anthropic.com/engineering/building-effective-agents. FOLD's `C` edge, at
  https://raw.githubusercontent.com/edemaine/fold/main/doc/spec.md. Flat-Folder's taco-taco and taco-tortilla
  constraints, at https://raw.githubusercontent.com/origamimagiro/flat-folder/main/README.md. All fetched on
  5 December.

Rendered and not settled: the plane's step 7 at 79% and the frog's step 11 at 44%, at 720 px. Neither shows an
obvious fault; the frog shows a thin pale sliver at the outer edges of the squashed flaps, which may be the
packet drawn inside out.

Believed, not checked:

- That a whole-line soft split plus a marked segment makes a working cut (item 6).
- That `vertex()` fits a swivel (item 11).
- That a "decided motion" rule separates round 1's fake from legitimate `s.layer` calls (item 10).
- That one usage window holds round 3; the token cost per author is a guess from the fixes run.
- The effort figures.

Taken from the research files without re-opening the source: OrigamiBench's finding (agents.md), the silhouette
prototype's numbers (agents.md), the outside reverse fold results and the taco-tortilla frog count (maths.md),
the catalogue counts and the round 3 models' pages and step counts (corpus.md; I did not fetch origami.me), and
the other tools' scope and licences (software.md).
