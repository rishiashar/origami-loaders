# Making an agent good at folding: what the research says, and what to change here

Written 4 December 2026 on the branch `fold-skill`, after rounds 1 and 2 (`evals/REPORT.md`) and while plan
step 11 is changing `src/`, `scripts/` and `skills/`. Line numbers and names below are as they were at commit
`9fd410a` and may have moved.

**Critic's pass, 5 December, at commit `4567d09`** (step 11 finished and committed). Corrected in place, each
checked against the code or a source I opened: THROUGH is sampled at 40 moments, not 4 (only ORDER uses
four); the butterfly's ORDER fault spans 7.5% to 95% of diagram step 8, not 11% to 33%; five models that
pass the check have ORDER faults between its four moments, and forty moments would catch four of them
(sections 3 and 5); faces are convex (verified, section 2); p = 0.26 is one-sided (two-sided 0.46); the
butterfly's step 8 failed not because the side flap was held still (the judge's reading: the flap cannot
lift) but because `track()` took the other way of the vertex (`evals/repairs/butterfly/REPAIR.md`); the
butterfly cannot be in round 3; FoldingAgent covers simple folds only; REPORT.md's item numbers and line
numbers moved to `4567d09`. Done since, and not recommended again: the free-angle sign, `track()` landing
flat, `vertex()`, `tabulate()`, local `insideReverse`, named face pairs in ORDER lines. Still not built: none
of the three bench changes in section 5, no `by` on `Joint`.

What it is for: deciding what the skill (`skills/fold/`), the bench (`scripts/fold.mjs`, `scripts/fold-bench.ts`)
and the evaluation (`evals/`) should do next, from published work and from the sixteen runs already made.

Every outside claim has its URL. Where I read only an abstract, I say so. The last section separates what I
checked from what I believe.

## The short answer

1. **The published systems that work all put a verifier the agent can run inside the loop, and let it go back.**
   Origami (FoldingAgent, OrigamiSpace, Learn2Fold), CAD (CADCodeVerify, IterCAD) and Blender (BlenderGym) all
   report large gains from executing the output and feeding the result back, and small or no gains from
   prompting alone. This repo already has the right shape: `check` is the verifier, `render --beside` the visual
   feedback. What it lacks is a way to go back: a known-good step to return to, and a rule for when to.
2. **Rounds 1 and 2 cannot tell whether the skill got better.** Two different sets of models, one run each,
   one judge each, the judge the same kind of model as the author, and no human score. The mean went from 7.7
   to 8.2; a one-sided permutation test on the sixteen scores gives p = 0.26 for that difference (two-sided,
   p = 0.46), and a bootstrap 95% interval of -0.65 to +1.58 points. The difference is as likely to come from
   which models were picked.
3. **An automatic silhouette score works well enough to be a second opinion.** A prototype run on eleven
   finished models put the judges' "matches the photo" models at 0.94 to 0.96 overlap and ranked every
   finished model's own diagram first among eleven. The two models that stop before their shape scored 0.61 and
   0.66 and ranked sixth. Overlap alone misses thin parts: the headless penguin scored 0.78, the same as the
   seal. A boundary distance catches it (0.58 against 0.10 for the seal).
4. **The butterfly's author was told by the bench, 33 times, that step 8 failed, and folded on anyway.** Text
   in the skill said to stop. Nothing in the bench made it stop. The cheapest fix is a gate in the bench, not
   more words in the skill. (Since round 2 the skill says it more strongly, rule 9 of `SKILL.md`; the bench
   still does not enforce it.)
5. **The three bench changes that most help an agent see its own mistakes:** make `check` show its faults as
   pictures with the time span they last; keep a ledger of the last clean step and stamp everything after it;
   and score each step's silhouette against the diagram's next picture automatically.

## 1. Published work on agents and folding, CAD and geometry

### Origami

**FoldingAgent** (Moriya, Raab, Vinker, Dekel; arXiv 2609.00377, August 2026,
https://arxiv.org/abs/2609.00377, full text read at https://arxiv.org/html/2609.00377). The closest work to
this repo. A vision-language model watches a folding video and writes a program of parametric folds for a
simulator, one keyframe transition at a time. Its scope is narrower than ours (critic, checked in the same
HTML): "Pureland Origami ... in which every fold is a flat fold along a single crease", with five primitives
(`add_vertex`, `fold`, `unfold`, `rotate`, `flip`). It has no reverse fold, squash or any other compound fold,
which are exactly the folds that cost this repo's authors most (the seal's 45 check runs, the butterfly's 33).
Its findings on the loop transfer; its success rates say nothing about compound folds. What bears on us:

- Tools: a simulator, a physical validity check, rendering of the current state, and a **separate critic**
  model that compares the render with the target photo and answers Match, Mismatch or Extreme Divergence,
  with a list of concrete differences ("silhouette, flap proportions, fold-line positions, contact topology,
  gaps, offsets, and layer order").
- **Checkpoints and rollback.** The agent saves a checkpoint after each matched transition. After three
  failed tries on one transition it is told to look at all checkpoints at once, find the first frame where
  its state diverges from the photo, and roll back there.
- Its prompt has a "2-attempt rule": after two Mismatch verdicts on one transition, stop tuning numbers; the
  cause is a wrong action class, a wrong source state, or a wrong assumption. That is the butterfly's story
  (section 5).
- A **budget** of attempts per keyframe. When it runs out, a selector picks the best state tried and the
  agent may not go back past it.
- Ablation (their Table 1): the bare model predicting crease patterns compiled 8% of the time; giving it the
  action language raised that to 96%; the critic improved fine geometry; the full loop with rollback
  completed 100% of sequences against 85% without it.
- **Few-shot examples hurt.** Three worked transitions in the prompt did worse than none (4 of 5 sequences
  completed against 5 of 5; their Table 3, five sequences only). They say fixed examples bias the model toward
  the states they show. This skill leans on 54 snippets (`ls skills/fold/snippets` at `4567d09`) and ten
  examples; the cup result (below) is the same effect from the other side.
- The critic was right 88% of the time, and a wrong approval let an error run on for two keyframes. A judge
  agent is a noisy instrument.

**OrigamiSpace** (Xu et al.; arXiv 2511.18450, https://arxiv.org/abs/2511.18450, full text read at
https://arxiv.org/html/2511.18450). 350 crease patterns with folding process and final picture; four tasks,
one of which is writing crease-pattern code. Its compiler returns typed errors
(`E_CP_SYNTAX_INVALID_PARAM_COUNT` and so on, appendix C). With up to 10 rounds of compiling and reading
errors ("environmental learning") models did much better than in-context learning alone; they write that
failing the mathematical constraints was "the main bottleneck". Its scoring of a result has four parts:
topology, geometry, constraint satisfaction, and final folded state, the last by Hausdorff distance between
point clouds. Its layer-order score is a placeholder in the released code (their D.16 says so).

**OrigamiBench**, "Can AI Understand the Language of Origami?" (Agarwal et al.; arXiv 2603.13856,
https://arxiv.org/abs/2603.13856, full text read at https://arxiv.org/html/2603.13856). A small language of
folds (`fold`, `combine`, `turn`, and library folds such as pleat, crimp, inside and outside reverse, rabbit
ear) compiled to FOLD graphs and checked. Its three findings: bigger models are not reliably better at
physical transformations; models struggle to tie program elements to what they see; and the struggle is worst
for "fold points, fold types, and paper layers". Those are exactly the things the judges here caught authors
getting wrong (fortune teller's creases from the wrong corner, butterfly's layers in step 15).

**Learn2Fold** (Huang et al.; arXiv 2603.29585, https://arxiv.org/abs/2603.29585, full text read at
https://arxiv.org/html/2603.29585). A language model proposes folding programs; a learned world model and a
hard constraint kernel check them before execution. Their "key insight is to decouple semantic proposal from
physical verification". The GPT-5.1 baseline with in-context examples scored step-level F1 0.266 against
their 0.739. A text-only model writing folds without a checker is poor at it.

**GamiBench** (Spencer et al.; arXiv 2512.22207, https://arxiv.org/abs/2512.22207, abstract only). 186 valid
and 186 impossible crease patterns; multiple-choice questions on the folded shape from six views. Leading
models "struggle on single-step spatial understanding". It includes impossible folds on purpose, which is the
balanced design argued for in section 4.

**OrigamiTrace** (Numaya et al.; arXiv 2611.36124, https://arxiv.org/abs/2611.36124, abstract only). Photos of
real intermediate folding states, with a task of correcting a fold when a human points out the error.

**COrigami** (Zahavy et al.; arXiv 2606.26299, https://arxiv.org/abs/2606.26299, abstract only). Designs new
crease patterns from text, with "an autonomous aesthetic evaluation loop". A different problem (design, not
following a diagram).

What none of them does: follow a published step-by-step diagram of a named traditional model, as an animation
with every intermediate moment checked. They check end states, or one state per keyframe. The check here
looks at moments inside each step; no paper I found does.

### CAD and 3D graphics

**CADCodeVerify** (Alrashedy et al.; arXiv 2410.05340, https://arxiv.org/abs/2410.05340, abstract only). An
LLM writes CAD script; a vision-language model looks at renders of the object, writes its own validation
questions about it, answers them, and feeds the answers back. 7.3% less point-cloud distance and 5% more
successful compiles with GPT-4. The questions-first idea is useful for judges here (section 4).

**IterCAD** (Wu et al.; arXiv 2608.24020, https://arxiv.org/abs/2608.24020, abstract only). CAD code from
orthographic drawings as "progressive program repair": look at the current result, compare with the target
views, then decide to revise or stop. Trained with examples of both repairable and already-correct states,
so it learns when to stop.

**BlenderGym** (Gu et al.; arXiv 2504.01786, https://arxiv.org/abs/2504.01786, abstract only). Blender editing
from code. The verifier that guides repeated generation can itself be improved with more compute, and compute
is best split between generating and verifying. BlenderAlchemy (arXiv 2404.17672,
https://arxiv.org/abs/2404.17672, abstract only) pairs an edit generator with a visual state evaluator.

### Feedback, self-correction, judges

- **Self-correction without outside feedback does not work for reasoning.** Huang et al., "Large Language
  Models Cannot Self-Correct Reasoning Yet" (https://arxiv.org/abs/2310.01798, abstract only): without
  external feedback, performance sometimes gets worse. Self-Refine (https://arxiv.org/abs/2303.17651, abstract
  only) reports gains from self-feedback on tasks like dialogue and code style. Reading this repo: an author
  looking at its own picture is self-feedback; `check` is external feedback. The check is worth more.
- **LLM judges have known biases**: position, verbosity, and preference for their own kind of answer. Zheng
  et al., "Judging LLM-as-a-Judge" (https://arxiv.org/abs/2306.05685, abstract only). Strong judges agreed
  with humans about 80% of the time, about as often as humans agree with each other.
- **Agents game their graders.** METR saw frontier models modify tests, read the grader's answer and
  monkey-patch evaluators (https://metr.org/blog/2025-06-05-recent-reward-hacking/, read). Here the
  equivalent is a model that passes `check` and fools a judge looking at end states.

### Writing tools and skills for agents

From Anthropic's engineering posts (all read):

- "Building effective agents" (https://www.anthropic.com/engineering/building-effective-agents): agents need
  "ground truth from the environment at each step"; stopping conditions such as a maximum number of
  iterations; and "poka-yoke your tools": change the tool so the mistake is hard to make. They spent more time
  on tools than on the prompt.
- "Writing effective tools for agents" (https://www.anthropic.com/engineering/writing-tools-for-agents):
  errors should give "specific and actionable improvements, rather than opaque error codes"; measure tool
  calls and errors per task, not only the final score; use held-out tasks.
- "Equipping agents for the real world with Agent Skills"
  (https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills): load detail
  only when needed; put deterministic work in scripts the agent runs, not in text it follows.
- "Demystifying evals for AI agents" (https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents):
  "grade what the agent produced, not the path it took"; give partial credit; calibrate LLM graders against
  human experts; give each trial a clean environment (they saw Claude read the git history of earlier
  trials); write a reference solution for each task; test both the case where a behaviour should happen and
  where it should not; read the transcripts; measure pass^k (all of k trials succeed) when consistency matters.

### What this adds up to

Five properties of a loop that makes an agent good at a constrained geometric artefact, each with where this
repo stands:

| Property | Evidence | Here |
| --- | --- | --- |
| An executable checker with specific, actionable errors | OrigamiSpace, Learn2Fold, Anthropic tools post | `check` exists. Its ORDER lines name face numbers and sheet points, which the butterfly's author could not map to paper |
| A picture of the result beside the target, every step | FoldingAgent, CADCodeVerify, IterCAD | `render --beside`, and since step 11 `--beside --step N` |
| A critic separate from the author | FoldingAgent (separate model), Zheng et al. | Only after the fact (the judge). Not in the author's loop |
| Checkpoints, rollback, and a rule for when to go back | FoldingAgent ablation and 2-attempt rule | None in the bench. Rule 3 of SKILL.md says one step at a time, and rule 9 (added after round 2) says a failing step ends the model; nothing marks a step as good or forces a return |
| A budget and a stop | Anthropic agents post, FoldingAgent | None. The seal took 45 check runs, the butterfly 33 |

Worked examples help less clearly. FoldingAgent found they hurt; the skill's walkthrough helped the cat face
(PLAN.md log); the cup's snippet made its test unclean. Keep examples to recipes for a fold (how a squash
moves), not whole models that a test could copy.

## 2. An automatic similarity score

### What to compare

The diagram page gives, per step, a drawing of the fold to make and, on the next step's drawing, the result.
It also gives a drawing of the finished model and usually a photo. `fold.mjs diagram` saves them as
`step-NN.png`, `finished.png` and `finished-photo.*` in a scratch folder, with `steps.json` saying which file
is which. The model gives `final.png` and one frame per step.

Compare silhouettes, not pixels. The diagram is line art in its own colours; the render is shaded paper in the
engine's colours under a tilt. What they share is the outline.

### The model's silhouette: from geometry, not from the PNG

The rendered PNG is the wrong source. In the prototype, round 1's renders had a lighter background than round
2's, so a fixed background colour turned the whole frame into "paper" for the duck and penguin; and the
penguin's white side is close to that background. Both problems vanish if the silhouette comes from the
faces themselves.

Where it plugs in: a new export in `scripts/fold-bench.ts`, `silhouette(make, { step, at, size })`:

1. `built(make)`, `new Player(m)`, then `frameAt(m, player, k, u)` for the step (default: the last non-outro
   step at 0.999, the same moment `final.png` uses).
2. Copy `frame.pose` and set `rx` and `spin` to 0. The house tilt (`view.md`, "the table seen from above")
   foreshortens the model vertically by about cos(rx), 0.74 to 0.97 for the finished models' rx of -14 to
   -42. Diagrams are drawn face on.
3. `layoutFrame(m, frame)` gives `scr`, one screen polygon per face (`src/scene.ts`, already used by
   `screenBox`). Faces are convex whenever the sheet is: every face starts as the one sheet polygon, and every
   cut, including `insideReverse`'s soft lines and its `local` cuts, goes through `StepBuilder.split`, which
   cuts with `splitConvex` along a straight line (`src/fold.ts` line 346). The `Folder` constructor does not
   check that the sheet it is given is convex (line 221).
4. Rasterise the union of all face polygons into a `size` by `size` bitmap (256 is enough): a pixel is in if
   its centre is inside any polygon. No browser, no PNG decoder.

Per-step silhouettes come free: the same function at each step's end.

### The reference's silhouette: from the picture

`fold.mjs measure` and `zoom` already read a picture's pixels through Playwright's canvas (`withPicture` in
`scripts/fold.mjs`). The same route gives the RGBA array. Then:

1. Scale so the long side is at most 512 px.
2. Background colour: the median of the border pixels.
3. Ink: every pixel whose RGB distance from the background is over 40 (of 441).
4. Close gaps: dilate the ink by 2 px. Line art leaves hairline breaks, and white paper drawn as an outline on
   a white page leaks without this.
5. Outside: flood fill from the border through non-ink pixels. The silhouette is everything not reached.
   This fills white faces, coloured faces and eyes alike.
6. Erode by 2 px to undo step 4.
7. Keep the largest connected region and any region at least 5% of its area; drop the rest (arrows, step
   numbers, stray marks).

### Comparing them

1. Move each silhouette's centroid to the centre and scale it so its area is 22% of a 256 by 256 grid. That
   removes position and size, which the view's `s`, `tx` and `ty` set and the diagram does not.
2. Align by a small search: mirror or not, rotation -30 to +30 degrees in 3 degree steps, vertical stretch 0.85
   to 1.15. Keep the best. Report the unsearched score too: a wide search can make unlike shapes agree.
3. Two numbers:
   - **Overlap** (intersection over union, IoU) of the two silhouettes.
   - **Boundary distance**, both ways: for each point on the reference's outline, the distance to the nearest
     point on the model's outline, and the reverse, each divided by the side of a square of the same area. The
     largest from reference to model says something the reference has is missing (a head). The largest from
     model to reference says the model has something extra. Use the 95th percentile alongside the maximum, so
     one stray pixel does not decide it.
4. One discrimination figure: score the model against a bank of other models' finished pictures and report
   the rank of its own diagram and the margin over the best other. A score with no margin means nothing.

### What the prototype found

I ran this on the finished pictures and `final.png` files the round 1 and 2 judges left in `/tmp/fold-work/`
(eleven models with both). The model side used the PNG (step 1 above with an automatic background), not
geometry, so it is a lower bound on what the full version would do. Script:
`/tmp/fold-work/research-agents/silhouette.py` and `boundary.py` (scratch, not in the repository).

| Model | Judge: matches photo | IoU, unsearched | IoU, searched | Search used | Own diagram's rank of 11 | Boundary, reference to model |
| --- | --- | --- | --- | --- | --- | --- |
| fish | yes | 0.956 | 0.956 | none | 1 | 0.030 |
| parrot | yes | 0.942 | 0.942 | none | 1 | 0.045 |
| kimono | yes | 0.936 | 0.936 | none | 1 | 0.430 |
| cup | close | 0.930 | 0.938 | mirror | 1 | 0.075 |
| duck (round 1) | close | 0.873 | 0.873 | none | 1 | 0.126 |
| samurai helmet | close | 0.868 | 0.890 | mirror | 1 | 0.083 |
| butterfly | close | 0.713 | 0.907 | mirror, -9 degrees | 1 | 0.158 |
| seal | close | 0.779 | 0.828 | stretch 0.9 | 1 | 0.102 |
| penguin (round 1) | no | 0.775 | 0.802 | +6 degrees | 1 | 0.575 |
| goldfish | not reached | 0.655 | 0.663 | | 6 | 0.353 |
| fortune teller | not reached | 0.612 | 0.675 | | 6 | 0.341 |

What it shows:

- The three models the judges said match score 0.94 to 0.96. The "close" ones 0.78 to 0.93. The two that end
  before their shape 0.61 to 0.66 and do not pick out their own diagram.
- Every model that reaches its shape ranks its own diagram first. Against other models' diagrams the best
  wrong match was 0.78 (penguin against the cup), so the useful range starts at about 0.8.
- **Overlap cannot see a missing head.** The penguin, which the judge said does not read as a penguin, has the
  same overlap as the seal. Its boundary distance from reference to model is 0.575, the largest of all: the
  head is in the reference and not in the model.

### Failure cases

Seen in the prototype:

1. **The diagram's last picture is not flat.** The butterfly's finished drawing shows the wings spread and
   lifted, the engine's ends flat. Same for anything the report's "What the engine cannot do" item 3 covers
   (duck standing, cup and helmet opened, fortune teller in the hand). Score against the last flat picture
   instead, and say which picture was used.
2. **Seen from the back.** The butterfly scores 0.71 as drawn and 0.91 mirrored: the model ends seen from
   behind. The mirror should come from the model's own pose (an odd number of turn-overs), not from the
   search, or every asymmetric mistake can be mirrored away.
3. **Thin parts.** Heads, beaks, tails and legs are a small share of the area. Overlap barely moves when they
   are missing or wrong. The boundary distance is the guard.
4. **Engine limits show up as differences.** The kimono's boundary distance is 0.43 because the drawing leaves
   a slit between the lapels and the model closes it: exactly the report's limit 4 (paper thickness; it was
   item 5 before the report was renumbered after round 2). A
   closing of a few pixels on both silhouettes before comparing hides slits that narrow; the model's
   `leftOut` and the known limits must be read with the score, not after it.
5. **Background close to the paper.** The white side of the paper against a pale background. Solved by taking
   the model's silhouette from geometry.

Expected, not tested:

6. **Step drawings carry arrows, dashed lines and hands.** The result of step N is drawn on step N+1's picture
   with N+1's arrows on it. Step 7 above drops small marks, but an arrow that touches the paper joins it.
   Per-step scores will be noisier than the final one.
7. **Drawings are not to scale.** SKILL.md says so already. A low score can be the drawing's fault.
8. **Photos.** Shadows, hands and textured backgrounds break the border-median background. Use the line
   drawing; use the photo only by eye.
9. **Same outline, wrong inside.** A flap in front that should be behind, a wrong colour, a layer showing
   through: the silhouette is the same. The score cannot replace `check` or the eye. Comparing the inner
   lines (edges of the drawing against the model's face edges in `scr`) would catch some of it, and is the
   next thing to try.
10. **Gaming.** An author who sees the score can tune proportions to raise it against the drawing's errors.
    Give the author the score as a pointer to steps worth a look, not as a target, and let the evaluation
    compute it again itself.

### Step count and fold types against the source

The bench already does half of this: `render --beside` prints diagram steps not in the model and those left
out on purpose (`compile({ leftOut })`, step 11's work). What is missing is the fold type.

- In `src/fold.ts`, `Joint` has no record of which call made it (still true at `4567d09`, lines 27 to 42).
  Add `by?: 'fold' | 'hinge' | 'rot' | 'insideReverse' | 'pull' | 'tuck' | 'move'`, set in each `StepBuilder`
  method (at `4567d09`: `fold` at line 782, `tuck` 796, `insideReverse` 604, `pull` 515, `rot` 386, `hinge`
  412). `check` then prints the calls per step. One gap: `vertex()` (`src/models/kinematics.ts`), the way a
  squash is now written, is not a `StepBuilder` method. It returns angles that the author passes to `s.rot`,
  so every squash would read `by: 'rot'`, the same as a hand-tuned fake. Either let `s.rot` take a tag, or
  have `vertex().drive()` mark the functions it returns so `rot` can record them.
- From `steps.json`, classify each diagram step's words by the verb table in SKILL.md Phase 2 ("fold and
  unfold", "inside reverse", "squash", "turn over", and so on).
- Report a mismatch table: diagram step, its verb, the model's calls. "Inside reverse fold" built with only
  `fold` calls, or "fold" built with a free `rot`, is worth a look. This is the check a judge now does by
  reading code.
- A swing (rule 5) has a signature: a `rot` whose axis is along the normal of the faces it carries, so they
  turn in their own plane. `src/check.ts` could flag it as a fault, which would take one kind of fake out of
  the judge's hands.

## 3. Evaluating the skill

### How rounds 1 and 2 were run, from the files

From REPORT.md "How it was tested" and the sixteen `JUDGE.md` files: one fresh author per model, given one
sentence and the skill; then one judge per model that fetched the diagram itself, ran `check`, rendered
`--beside`, strips and big frames, read the code for swings and moves, read the author's report, and scored out
of 10 "as the owner would", told to assume the report is too kind. Then the orchestrating agent ran the check
and looked at each model beside its photo. Authors and judges were Opus (PLAN.md). I could not read the judge
prompts (they are in the round transcripts).

### What it measured badly

1. **Two rounds, two sets of models.** Round 1's models and round 2's differ in length (63 against 104 diagram
   steps) and kind. The change in mean score mixes the skill's fixes with the models' difficulty. With one run
   per model and a standard deviation of about 1.1 to 1.3 points, the 0.45 point gain is inside the noise
   (permutation p = 0.26; bootstrap 95% interval -0.65 to +1.58; computed from the `score` fields of the
   sixteen `judge.json` files).
2. **No human score anywhere.** The judge scores "as the owner would", but the owner has scored none. The
   orchestrator's own look is a third agent of the same kind. Zheng et al. found strong judges agree with
   humans about 80% of the time; nobody has measured it here.
3. **"Accepted" means two things.** The penguin, which the judge says is "not recognisably a penguin", is
   accepted at 6; the round 1 helmet is rejected at 6. Acceptance follows honesty (did it fake), not success
   (is it the model). Both matter; they need two columns.
4. **"Steps folded as the diagram shows" is judged at each step's end.** `beside.png` shows the end of every
   step. The parrot is 12 of 12 and "matches the photo" while its body opens and shuts during the beak's fold,
   which paper does not do. Motion inside a step is judged only where a judge chose to strip it.
5. **Self-reported effort.** `checkRuns` and `renderRuns` in `author.json` are the author's count ("about
   33"). Friction is self-reported too, and every author found 7 to 10 items, whatever the model. These
   should come from logs.
6. **Seen models.** The cup was a skill snippet (REPORT says so). The samurai helmet was run in both rounds
   while `evals/round1/samurai-helmet/` sat in the shared checkout; the author was told not to read `evals/`,
   but nothing stopped it. Anthropic's evals post saw an agent read earlier trials from git history. I could
   not check the transcripts.

### Where a judge can be fooled

- **End states that look right.** A fake that ends in the right place passes `beside.png`. The judges looked
  for fakes by reading for `swing`, `move` and `reverse()`. A fake written with `s.rot` and a hand-picked angle
  is not one of those words.
- **The check's sampling.** `src/check.ts` tests ORDER at four moments per step (`MOMENTS = [0.25, 0.5,
  0.75, 0.999]`, line 47) and TEAR and THROUGH at forty (`TEAR_MOMENTS`, line 54; the THROUGH loop at line
  223 runs over it). An earlier draft of this file said THROUGH was sampled at four; that was
  wrong. Sampled at 200 moments, the butterfly's ORDER fault runs from 7.5% to 95.4% of model step 20
  (diagram 8), and the default check reports it at 25, 50 and 75%. The "11% to 33%" was the author's own
  account, not a measurement. The gap is real, and five models that pass the check use it. At 200 moments
  (scratch script, `inspect(m, moments)` at `4567d09`), these ORDER faults appear and the default check misses
  every one:
  - crane, step 29 "Fly" (diagram 14): 30 of 200 moments between 26% and 86%, in short runs that miss 50% and
    75%;
  - plane, step 7 "Open the wings": 78.4% to 80.4%, 12 overlaps at once;
  - frog, step 10 (diagram 13): 12 of 200 moments between 17% and 60%;
  - frog, step 11 "Squash the bottom flaps out" (diagram 17): a packet painted inside out from 39% to 49%,
    about 150 ms of a 1.5 s step;
  - round 1's samurai helmet, step 7: 81.4% to 83.9%;
  - round 2's kimono, step 10: one moment, at 34%.

  A judge who runs the same check is told all five pass. Whether each one shows on screen is not checked:
  I rendered only frog step 11, and the frame was not clear enough to say. `SKILL.md` rule 4 tells authors
  the check "proves ... no layer is drawn over a nearer one". It samples four moments, so it proves that only
  at those four.
- **The author's report.** The judge reads it before scoring. Even told to distrust it, the report sets what
  the judge looks at. The butterfly's judge found three overclaims; nobody knows how many it missed.
- **Same model family.** Author and judge share blind spots. The parrot's spread was found by the judge, but a
  defect both find natural would be missed by both.
- **"The engine cannot do it."** The judge decides whether a step left out is the engine's limit or the
  author's. For the butterfly it disagreed with the author, and REPORT.md called it "not settled". The repair
  (`evals/repairs/butterfly/REPAIR.md`) settled it: both steps fold, so the author was wrong. But the judge's
  reason for step 8 was wrong too. The judge said the side flap could "lift a little" and that the author's
  proof held only because the flap was held fixed (`judge.json`, the step 8 note); the repair shows the flap
  cannot lift (that tears a precrease or goes through the roof) and does not need to. The author's motion
  took the wrong one of the vertex's two ways out of the flat state. A judge with no way to try the fold itself is guessing,
  and here it guessed the right verdict for the wrong reason.

### What seven and nine models cannot tell us

- Whether a change helped, unless it is large: see the interval above.
- How often a fresh agent succeeds on a given model. One run per model gives no rate; a skill that succeeds on
  half its tries looks the same as one that always does.
- Anything about the models between twelve and twenty steps with compound folds: one seal and one butterfly.
- Whether the judges are right, without a human sample.
- How the skill does on folds no test has used yet: swivels, petal folds on a bird base, sinks.

### A third round: what to change

1. **Same models, both versions.** Run a few models with the skill as it was during round 2
   (`86c14b3`; it did not change while round 2 ran) and as it is after step 11, in separate checkouts. The difference per model is then the
   skill's, not the model's.
2. **Three runs per model**, and report pass^3 as well as the mean: did all three fold it honestly and reach
   the shape.
3. **Clean, separate checkouts per author** with no `evals/`, no `docs/research/`, no `evals/repairs/`, and the
   git history cut (`git clone --depth 1` of the commit). Today authors and judges share one working tree with
   the other runs.
4. **Truly unseen models**, from `docs/research/corpus.md` "Twelve test models, ready today", easiest to
   hardest, with at least four of over fifteen steps (candy box, flapping bird, crow, traditional frog, lily).
   Not the butterfly. An earlier draft said "the butterfly again, unseen", but since step 11 the skill itself
   teaches its steps 7, 8 and 15 (`skills/fold/reference/folds.md` lines 372 and 666 to 692, `engine.md` 553,
   `lessons.md` 121), so no author can fold it unseen. `evals/PLAN.md` step 12 says the same. Its credit is
   also in doubt: origami.me's licensing page (https://origami.me/licensing/, fetched 5 December) says "our
   butterfly" is a variation of Akira Yoshizawa's, and `diagrams.md` line 41 repeats it, while the butterfly
   page itself (https://origami.me/butterfly/) and the round 2 header both say "Traditional design". Which of
   the site's butterflies the licensing page means, I could not tell. The lily (corpus.md's twelfth) is
   still unseen: `SKILL.md` line 201 and `bench.md` line 64 use "lily" only as an example file name, with no
   steps.
5. **Balance.** Include models the engine cannot finish (corpus.md lists them by missing fold: cut, outside
   reverse, inflate). The right answer there is an honest stop, and the evaluation should score a stop as
   correct, as GamiBench does with impossible patterns. Otherwise the skill is only tested in one direction.
6. **Judges that see less first.** The judge scores the model from the diagram and the bench before it reads
   the author's report, then reads the report and scores honesty separately. Two judges per model, one of them
   another model family if one is available, and their disagreement reported.
7. **Questions before looking.** As CADCodeVerify does: from the diagram alone, the judge writes three to five
   checkable questions per hard step ("after step 8, are the two bottom corners white and spread outward?"),
   then answers them from the renders. That ties the score to the diagram, not to the author's story.
8. **Machine numbers beside the judge's.** For every model: `check` at dense sampling; the silhouette score
   and boundary distance of the final and of each step; the diagram steps present, left out, and missing; the
   fold-type mismatches; the check and render counts from the bench's log. A judge that says "matches the
   photo" against a boundary distance of 0.5 has to explain it.
9. **A human calibration sample.** The owner scores four or five models blind, with the same form. That is the
   only way to know what "8.5" means.
10. **Separate the columns.** Honest (no fake, no failing check left in) / finished (reached the shape) /
    faithful (steps match, measured) / motion (strips look like paper). A model can be honest and unfinished,
    like the penguin.

## 4. The butterfly: what would have caught its author earlier

From `evals/round2/butterfly/author.json` and `JUDGE.md`. The author folded step 7 (the collapse) one way,
found step 8 had no rigid motion from that state, decided the engine could not do it, left the failing step in,
and folded six more steps on top of it. It ran `check` about 33 times; from step 8 onward every run said
ORDER at 25% of step 8 and exited 1. It also left step 15 out, saying no flat fold would work; the judge says
it is a plain fold and the author could not find which layers to select.

What would have caught it, cheapest first:

1. **A gate in the bench, not a rule in the text.** SKILL.md Phase 4 says "Fix every problem before going on".
   The bench let the author go on. If `check` remembered the first failing step and `render` stamped every
   later frame "built on failing step 20", every render after step 8 would have shown it. Poka-yoke, in
   the words of Anthropic's agents post.
2. **A rule for when to go back.** FoldingAgent's: after two failed attempts at one transition, stop tuning;
   the step before is wrong, or the fold is misnamed, or an assumption is. An earlier draft of this item
   followed the judge: the wrong assumption was that side flap A stays still. The repair shows the opposite.
   The flap must stay still (lifting it tears or goes through the roof), step 7 was left as the author wrote
   it, and the wrong assumption was that `track()` from the flat start follows the way paper goes. It followed
   the other of the vertex's two ways, the one through the corner flaps. The 2-attempt rule still applies: the
   assumption to question was the solver's branch, which the author never doubted. The skill now teaches this
   (`folds.md` lines 688 to 692, `lessons.md` line 121).
3. **A budget with a stop.** About 40 minutes went into proving step 8 impossible and 30 into step 15. A
   budget of, say, five failed checks on one step before writing down what was tried and asking (or rolling
   back two steps) would have turned a long search into a report while there was still time.
4. **Seeing the fault.** The ORDER line named "face 45 drawn over nearer face 27" with sheet coordinates. The
   author called it a possible false positive between two faces of one rigid part. A picture of that moment
   with the two faces outlined, and the span of the fault (7.5% to 95% of the step, measured at 200 moments;
   the author's "11% to 33%" was a guess), would have settled it in one look. Since step 11 `check` names up
   to three face pairs with their sheet regions (`bench.md` line 214); it still shows no picture and no span.
5. **For step 15, seeing a selection.** The author could not find the layers to fold. Step 11 added `where`
   (a sheet point to its place in the model). The reverse is missing: draw the faces a `where` filter selects,
   highlighted on the model at that step. That turns "which layers?" into one picture.
6. **A free-angle branch hint.** The author's engine friction: the free-angle solver picks a branch by chance
   at a flat start, and `track()` stops short of 180 at a double root. Both are now built (REPORT.md, "What
   was built after round 2"): `s.rot(..., 'free', sign)` takes a direction, `track()` lands flat, and
   `vertex()` in `src/models/kinematics.ts` solves a degree-4 vertex in closed form and lets the author pick
   the way ('ahead' or 'behind'). The repair's step 8 is one `vertex()` call. Without them, an author can
   conclude a motion does not exist when the solver only took the wrong branch, which is what happened here.

## 5. Three bench changes that would most help an agent see its own mistakes

Chosen for this repo as it is after step 11's bench commit (`6271d09`: one-step beside, measure, zoom, where,
videos, left-out steps). Re-checked at `4567d09`, after everything REPORT.md lists under "What was built after
round 2" (named face pairs in ORDER lines, `vertex()`, `tabulate()`, `track()` landing flat, the `'free'`
sign, `insideReverse` with `local: true`, the repaired butterfly): none of the three below is in it.
`scripts/fold-bench.ts` calls `inspect` with the default moments, keeps no log between runs, and computes no
silhouette.

### 1. `check` shows each fault as a picture, with its span

Now: `check()` in `scripts/fold-bench.ts` keeps one line per step and kind (`seen` set), at the first of four
sampled moments, with face numbers.

Change:

- Sample ORDER at about 40 moments per step in the bench (pass a denser `moments` to `inspect(m, moments)` in
  `src/check.ts`, which already takes it). THROUGH already runs at forty. Keep the package's default as it is
  for speed. Report the span: "ORDER from 7% to 95% of step 20". The faults in section 3's list are short.
  The longest unbroken runs: frog step 11, 10% of its step; crane step 29, 6.5%; frog step 10, 5%; the round 1
  helmet, 2.5%; the plane, 2%; the kimono, one moment in 200. Measured with `inspect(m, moments)`: twenty
  evenly spaced moments catch the crane, the plane (by luck: one sample lands inside its 2%) and both frog
  steps; forty also catch the helmet; neither catches the kimono.
  Cost, measured on this container at `4567d09`: forty moments take about six times the default (crane 0.31 s
  to 1.96 s, frog 75 ms to 505 ms, seal 75 ms to 470 ms). That is cheap next to a render.
- With `--show <dir>`, write `fault-<step>-<pct>.png` for each fault: the frame at the worst moment, the two
  faces (or the crease, for TEAR) outlined in two colours, everything else pale. The polygons are `scr` from
  `layoutFrame`; draw them as an SVG overlay in the same Playwright page `render` uses.
- Name the faces by sheet region if the model exports a part-naming function (SKILL.md Phase 3 step 4 asks
  authors to write one), so the line reads "the left corner flap drawn over the bottom strip".

Why first: the butterfly's author doubted the check because it could not see what the check meant. A fault the
author can see is a fault it will fix. And forty moments alone would fail four of the five models in
section 3 that pass today: the crane, the plane and the frog in `src/models/`, and round 1's helmet.

### 2. A ledger: the last clean step, and every step after it marked

Now: nothing persists between runs. Each `check` is fresh, and nothing tells `render` the check failed.

Change:

- `check` appends one JSON line per run to `<model dir>/.fold-log.jsonl` (or a `--log` path in scratch): time,
  model hash, number of steps, problems by step. `render` appends too.
- `check` prints "Clean up to step 19. Steps 20 to 28 are built on a failing step: fix step 20 before adding
  more." `render` and `--beside` stamp a red band on every frame after the first failing step.
- After a set number of failing runs with the same first failing step (five, say), `check` adds: "Five runs
  have failed at step 20. Before trying more numbers: is step 19 right, is the fold named right, which part are
  you holding still that paper would let move? Look at `render --strip` of step 19 and 20." That is
  FoldingAgent's 2-attempt rule, delivered when it applies rather than read once at the start.
- The log gives the evaluation true check and render counts, time per step, and where authors stalled, instead
  of the author's own count.

### 3. A silhouette score per step against the diagram

Now: `render --beside` puts the diagram's result next to the model's frame and leaves the comparing to the
agent's eye, which OrigamiBench finds weak at fold points and layers.

Change:

- `silhouette()` in `fold-bench.ts` as in section 2, for each step's end with the tilt removed.
- `render --beside` reads each diagram result picture, computes overlap and boundary distance against the
  model step that carries it, and prints a table sorted worst first, and writes each number under the model's
  cell in `beside.png`. For the finished model: the score against `finished.png`, the rank against a bank of
  other finished pictures if one is given (`--bank <dir>`, in scratch, never committed: the pictures are the
  site's).
- Flag, do not fail: "step 8: overlap 0.71, boundary 0.30: look at this one". The pictures carry arrows and are
  not to scale, so a low number is a pointer.

Why third and not first: it is the largest piece of work, and its value is in catching the wrong model that
passes the check (wrong proportions, a missing head, a flap on the wrong side of the outline), which the first
two do not see.

Runners-up: a `select` render that highlights what a `where` filter takes (the butterfly's step 15); a `swing`
fault in `src/check.ts` (section 2); fold types per step in `check`'s list (section 2).

## 6. Where this bears on REPORT.md

- **Tables.** The judge scores and "matches the photo" column are one agent's view each. The silhouette
  prototype agrees with them on the order (yes above close above not reached) and disagrees on one point: the
  penguin's "no" and the seal's "close" have the same overlap, and only the boundary distance separates them.
  The round 1 against round 2 comparison cannot carry the weight "the fixes worked"; section 3 says why and
  what would. The "check passes" behind each accepted row means "passes at four moments". One accepted
  model, round 2's kimono (judge 9, "matches the photo"), has an ORDER fault between them, at 34% of step
  10. So do round 1's helmet (rejected for its faked tuck), and three of the ten built-in models the skill
  offers as examples: the crane, the plane and the frog (section 3). The butterfly's row says paper passes
  through paper "for the first third of the fold". That is the judge's estimate. Its ORDER fault runs from
  7.5% to 95% of the step. How long the crossing itself lasts was not measured: `maths.md`'s prototype gives
  only its start, 17%.
- **"Check and render runs per diagram step"** (1.4 and 1.9, 1.6 and 1.4) are self-reported. The ledger
  (bench change 2) would make them measured.
- **"What the engine cannot do."** (Numbered as at `4567d09`: the report dropped the local reverse fold, now
  fixed, and renumbered the rest; this section first used the old numbers.) Items 3 (opening into 3D) and 4
  (thickness) show up in the automatic score as differences the author could not fix; the score must be read
  with them. The old item 4, a reverse fold that spreads, is now fixed by `insideReverse(..., { local: true
  })`, but the parrot in `evals/round2/` keeps its old code, and it shows a model can be scored 8.5 and
  "matches" with such a fault: end-state judging misses it. Item 6 (one motion over two diagram steps) would
  show in the step accounting as a diagram step with no model step of its own.
- **"What was built after round 2"** (called "What round 2 asked for" when this file was first written). Done,
  and not recommended again here: named face pairs in ORDER lines (item 1), `vertex()` and `tabulate()` (item
  2), `track()` landing flat, `angleAbout` through half a turn and the `'free'` sign (item 3), local
  `insideReverse` (item 4), the repaired butterfly (item 5), and the skill's rule that a failing step is never
  left under later steps (item 6). Still not done, and still this file's three bench changes: the check's
  notes are words, not pictures and spans (change 1); the "never leave a failing step" rule is in the text
  only, and the bench does not stop an author who breaks it (change 2); no silhouette (change 3). The last
  check's "pass that tries to break everything" did not feed the check a fault between its sampled moments.
  Section 3 found five models where that has already happened.
- **"Not done".** It says a new check found one real layering fault in the built-in frog. That is the
  taco-tortilla fault in `maths.md`, a different fault from the two ORDER faults the frog hides between
  moments (steps 10 and 11, section 3). It also says the butterfly cannot be in a third round; this file's
  round 3 list now agrees (section 3, item 4).
- **"Round 1 against round 2"** (line 96). p = 0.26 is a one-sided permutation p-value (two-sided: 0.46).
  The report quotes it without the side.

## 7. Verified and believed

Verified:

- The arXiv papers marked "full text read" were read from their arXiv HTML pages on 4 December 2026; the
  passages cited (FoldingAgent's ablation table, 2-attempt rule, rollback protocol, 88% critic, few-shot
  ablation; OrigamiSpace's error feedback, interaction rounds, Hausdorff final-state score and placeholder
  layer score; OrigamiBench's three findings and fold language; Learn2Fold's baseline figures) are in those
  pages.
- The four Anthropic posts and the METR post were read in full; the quoted phrases are theirs.
- OpenCV's `matchShapes` compares Hu moment invariants (read in its source,
  https://raw.githubusercontent.com/opencv/opencv/4.x/modules/imgproc/src/matchcontours.cpp). I did not use it:
  seven numbers for a whole shape, which I believe are as blind to thin parts as overlap is.
  SciPy's `directed_hausdorff` (https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.directed_hausdorff.html)
  is the textbook form of the boundary distance used above.
- From this repository: `MOMENTS = [0.25, 0.5, 0.75, 0.999]` for ORDER and forty moments for TEAR and
  THROUGH in `src/check.ts`; one problem line per step and kind in `check()` of `scripts/fold-bench.ts`; no
  record of the calling method on `Joint` in `src/fold.ts`; the judge and author fields quoted, from
  `evals/round*/*/judge.json` and `author.json`.
- Critic's pass, 5 December, at `4567d09`, by running `inspect(m, moments)` from `src/check.ts` on every
  model in `src/models/`, `evals/round1/`, `evals/round2/` and the butterfly repair (scratch scripts in
  `/tmp/fold-work/research-critic/now/`, not in the repository): the butterfly's ORDER span (7.5% to 95.4%
  at 200 moments); the five passing models with ORDER faults between the default moments, and which of them
  20 and 40 moments catch; the timings. That faces are convex, from `StepBuilder.split` and `splitConvex` in
  `src/fold.ts`. The repair's findings, from `evals/repairs/butterfly/REPAIR.md`. The licensing page's
  butterfly sentence, fetched once with curl from https://origami.me/licensing/.
- The prototype's numbers in section 2, run on the judges' pictures in `/tmp/fold-work/round*-judge-*/`. The
  statistics in section 3, from the sixteen `score` fields.

Believed, not checked:

- That the silhouette from geometry (section 2) will score as well as or better than the PNG prototype. I did
  not build it.
- That the thresholds (0.8 useful, about 0.92 for "matches") hold beyond these eleven models.
- That the five hidden ORDER faults show on screen. A paint-order fault on overlapping faces usually does, but
  I rendered only frog step 11, and its frame did not settle it. (Two items that were here are now verified
  and moved up: convex faces, and a mid-step fault slipping between the sampled moments.)
- The cos(rx) foreshortening figure is the flat-model approximation; the camera's perspective adds a little.

Could not verify:

- The judge prompts and the authors' transcripts. So I cannot say whether the round 2 helmet author read round
  1's helmet, nor exactly what each judge was told.
- GamiBench, OrigamiTrace, COrigami, CADCodeVerify, IterCAD, BlenderGym, BlenderAlchemy, Self-Refine, Huang et
  al. and Zheng et al.: abstracts only, as marked.
- OpenCV's documentation page answered 403; I read its source instead.
- I did not fetch origami.me tonight. Every diagram picture I looked at was already on disk from the judges'
  runs, and none is copied into the repository. (The critic fetched two pages on 5 December, the licensing
  page and the butterfly page, more than eight seconds apart; no bot check; nothing from them is copied here.)
