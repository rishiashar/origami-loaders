# The /fold skill after its first night

Branch `fold-skill`, 4 December 2026. Nothing here is released: `main` and npm are as they were.

## What exists now

Three things, built to be used together by an agent that has never seen this repository:

1. **The skill**, `skills/fold/`. `SKILL.md` is the procedure: read the diagram, plan every step, fold one step at
   a time and look at it, prove the finished model against the diagram. Seven reference files stand behind it
   (the engine's calls, every fold with its code, the view, the bench, reading diagrams, lessons from the first
   ten models, one model walked through), with 51 snippets that each run, and the ten built-in models as examples.
2. **The bench**, `node scripts/fold.mjs`. `check` runs the fold check and says what is wrong and where. `render`
   draws every step. `dump` and `stack` show where every face is and what lies on what. `diagram <url>` reads a
   diagram page into step pictures, and `render --beside` sets each diagram step next to the model's step.
3. **The engine**, with what the first round of agents kept needing: `tuck`, `pull`, `layer` by filter, `within`,
   two more faults in the check (a flap that goes through paper, a flap painted inside out), and no white flash
   when a thick flap turns over.

## How it was tested

A fresh agent gets one sentence ("fold the traditional X, the diagram is at this page") and the skill, nothing
else. It may not read other models in `evals/`. When it returns, a second agent that has not seen its work fetches
the diagram itself, renders the model beside it, reads the code for faked folds, and scores it out of 10 as the
owner would. The judge is told to assume the author's report is too kind. I then ran the check and looked at
every finished model against its photo myself.

Round 1 used the skill's first version. Its friction was read, the skill, bench and engine were fixed, and round 2
ran on different models.

## Round 1 against round 2

| | Round 1 | Round 2 so far |
|---|---|---|
| Models judged | 7 | 5 (4 more running) |
| Diagram steps | 63 | 45 |
| Steps folded as the diagram shows | 59 | 39 |
| Steps left out honestly (the engine cannot do them) | 3 | 6 |
| Steps wrong | 1 | 0 |
| Faked folds | 1 | 0 |
| Mean judge score | 7.7 | 8.6 |
| Accepted | 6 of 7 | 5 of 5 |
| Finished model matches the photo: yes / close / no | 2 / 4 / 1 | 2 / 2 / 1 not reached |
| Check and render runs per model | 13 and 17 | 11 and 13 |
| Friction per model (skill, reference, bench, engine) | 7.0 | 5.8 |

Round 2, model by model:

| Model | Steps | Judge | Notes |
|---|---|---|---|
| fish | 8 of 8 | 9 | Matches the photo. |
| kimono | 8 of 8 | 9 | Matches the photo. The author worked out an exact squash the skill has no recipe for. |
| samurai helmet | 7 of 8 | 9 | The same model round 1 scored 6 and rejected for faking its tuck. `s.tuck` folds it now. Step 8 opens it into 3D. |
| cup | 5 of 7 | 9 | Not a clean test: one of the skill's snippets is the cup. The pinch is a reference point and the last step opens it into 3D. |
| goldfish | 11 of 14 | 7 | Stops at step 12, a scissors cut. The engine cannot cut, so it ends as a square, not a fish. Step 11's collapse was worked out exactly. |
| parrot, fortune teller, butterfly, seal | | | Running. The usage limit cut them off once; they were restarted at 20:06 UTC. |

Round 1, for comparison: christmas tree 8.5, cicada 7.5, duck 9, penguin 6 (no head: outside reverse fold),
pigeon 9, pinwheel 8, samurai helmet 6 (rejected).

What the numbers do and do not say. No round 2 author faked a fold or folded one wrong, and every stop was at
something the engine really cannot do and was said plainly. That is the behaviour the skill is written to
produce. The sample is small, the models are simple to middling, and the judge is another agent, not you. The
harder models (butterfly, 15 steps; seal, 21 steps) are still running and will pull the average down if anything
does.

## What changed between the rounds

- **A thick flap no longer flashes white as it turns over.** 33 of the 226 steps across all seventeen models then
  written showed it, the crane, fox, frog, heart, plane, swan and whale among them. A packet that turns over now
  keeps its layers in order, as stiff paper does. Every finished picture is unchanged.
- **`s.tuck`**: a flap folds into a pocket and is drawn sliding under the pocket's front layer. Round 1's helmet
  faked this; round 2's folds it.
- **The check finds two more faults.** THROUGH: a flap that lies on a layer and swings into it. ORDER also reports
  a flap of several layers painted inside out.
- **Two folds in one step** with their own time windows stack as two steps would.
- **`fold.mjs diagram` and `render --beside`.** Round 1 authors each wrote their own page scraper and their own
  side-by-side picture. Round 2's used the two commands.
- **The skill** lost a rule it had grown around the white-flash bug, gained the wording fixes seven authors asked
  for, and now fails its own test if it names a file that does not exist.

## What the engine cannot do

Each of these stopped a model, or shows in a finished picture:

1. **Outside reverse fold.** The penguin has no head. An agent tried to build it and found no rigid way to turn
   the point inside out with the body still and shut. It needs paper that bends during the fold, as
   `insideReverse` already allows for its own case.
2. **A cut.** The goldfish has no tail. Splitting a face in two along part of a line is small in the engine; the
   check would need to know the cut is meant.
3. **Opening a flat model into 3D** (the duck standing, the helmet and cup opened). By design: every step ends flat.
4. **Paper thickness.** Flaps that meet on a line meet exactly, so the kimono's lapels touch where real ones leave
   a hair of a gap, and where several layers end on one line a sliver of the one beneath can show (pigeon,
   helmet).
5. **A faint seam where a reverse fold leaves no crease** (pigeon's head, duck's neck, crane's neck), at large
   sizes only. I tried two fixes and dropped both: giving the two sides one height split the crane's far wing;
   filling the step in the drawing put walls in the frog's legs. The fix left to try is in the paint order.
6. **One motion that spans two diagram steps** (pinwheel, steps 6 and 7) plays as one step.

## What round 2's authors asked for

Not done yet. In order of how many asked and how much time it cost them:

1. `render --beside` for one step, larger. Four of five authors cropped the sheet by hand.
2. Measuring a diagram: a bench command for the measuring script, a zoom, and the picture's scale in model units.
   The fish author spent 20 minutes on this.
3. The list of what the engine cannot do should name cuts, and say to stop at the first such step.
4. `diagram` should retry the site's bot check itself, and fetch a step's video as a sheet of frames. The kimono's
   squash could only be read from the video.
5. A general recipe for a squash or collapse about one point, and a helper for a table of sampled angles. Two
   authors derived theirs from first principles.
6. A way to mark a diagram step as left out on purpose, so `--beside` does not show it as forgotten.
7. Small ones: `check` should say when the loop is outside 8 to 25 s and when a fold line misses the paper; the
   starter file's step numbers; six one-line additions to the reference files.
8. The cup snippet and the cat-face walkthrough use real models, so neither can be a test again.

## Not done

- **Research and a roadmap** (plan step 5). One of four research files is written, `docs/research/software.md`.
  The rest was put behind the rounds and then behind the usage limit.
- **Sceptic's passes** on `engine.md`, `bench.md`, `diagrams.md` and `view.md`. Only `folds.md` has had one.

## What needs you

- **0.2.0.** `main` already holds 0.2.0 unreleased. This branch is 42 commits ahead of it and adds to that
  release. I have opened no pull request. Say so and I will; after it merges, the release is your click on Run
  workflow at https://github.com/rishiashar/origami-loaders/actions/workflows/publish.yml.
- **Which models to keep.** Eleven accepted models sit in `evals/`: christmas tree, cicada, duck, pigeon,
  pinwheel, fish, kimono, samurai helmet and cup, and two that end before they look like their subject (penguin,
  goldfish). None is in the package. The ones that match their photo could join the ten.
- **The website redesign** is parked on `proto/site-redesign`, as you asked.

## Running it again

```sh
node scripts/fold.mjs diagram https://origami.me/fish/ --out /tmp/fish/diagram
node scripts/fold.mjs check evals/round2/fish/fish.ts
node scripts/fold.mjs render evals/round2/fish/fish.ts --out /tmp/fish/out --beside /tmp/fish/diagram
```

Each model's verdict is beside it: `evals/round2/<name>/JUDGE.md`, with `author.json` (the author's report and
friction) and `judge.json`. The night's log is `evals/PLAN.md`.
