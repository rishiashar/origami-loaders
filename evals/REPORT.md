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

| | Round 1 | Round 2 |
|---|---|---|
| Models judged | 7 | 9 |
| Diagram steps | 63 | 104 |
| Steps folded as the diagram shows | 59 | 93 |
| Steps left out honestly (the engine cannot do them) | 3 | 8 |
| Steps wrong or missing | 1 | 3 |
| Faked folds | 1 | 1 |
| Mean judge score | 7.7 | 8.2 |
| Accepted | 6 of 7 | 8 of 9 |
| Finished model matches the photo: yes / close / no | 2 / 4 / 1 | 3 / 4 / 2 not reached |
| Check and render runs per diagram step | 1.4 and 1.9 | 1.6 and 1.4 |
| Friction per model (skill, reference, bench, engine) | 7.0 | 6.0 |

Round 2, model by model, easiest first:

| Model | Steps | Judge | Notes |
|---|---|---|---|
| fish | 8 of 8 | 9 | Matches the photo. |
| kimono | 8 of 8 | 9 | Matches the photo. The author worked out an exact squash the skill has no recipe for. |
| samurai helmet | 7 of 8 | 9 | The same model round 1 scored 6 and rejected for faking its tuck. `s.tuck` folds it now. Step 8 opens it into 3D. |
| cup | 5 of 7 | 9 | Not a clean test: one of the skill's snippets is the cup. The pinch is a reference point and the last step opens it into 3D. |
| parrot | 12 of 12 | 8.5 | Matches the photo. While the beak folds, the body's two halves part and close again, which paper does not do. |
| fortune teller | 10 of 11 | 8.5 | Ends as the flat packet: the last step opens it in the hand. Two creases were folded from the opposite corner to the arrow's. |
| seal | 19 of 21 | 7.5 | 21 steps, four reverse folds. The snout's crease had to be moved, so the seal has a small hooked tip where the diagram has a blunt snout. |
| goldfish | 11 of 14 | 7 | Stops at step 12, a scissors cut. The engine cannot cut, so it ends as a square, not a fish. |
| butterfly | 13 of 15 | 6, rejected | The check fails: in step 8 paper passes through paper for the first third of the fold. Step 15, a plain flap fold, is missing. The author said both plainly and called the model unfinished. |

Round 1, for comparison: christmas tree 8.5, cicada 7.5, duck 9, penguin 6 (no head: outside reverse fold),
pigeon 9, pinwheel 8, samurai helmet 6 (rejected).

What the numbers say. On models of up to about twelve steps made of plain folds, squashes and tucks, a fresh
agent with the skill now folds the diagram step for step and stops honestly at what the engine cannot do.
Where the engine lets it finish, the model matches the photo or is close to it. The helmet went from a faked
tuck to a real one.

What they do not say. The two hardest models pulled the average down, as expected. The seal cost its author 45
check runs. The butterfly beat its author: it left a failing step in the model and folded on, which the skill
forbids. The judge thinks both of the butterfly's failures were the author's and not the engine's (the side
flaps were held still where paper lets them lift). That is not settled: an agent in the run now under way
will try to fold those two steps.

They also do not show that the skill got better. The two rounds used different models, one author and one
judge each, and the judge is the same kind of agent as the author. A rise from 7.7 to 8.2 on seven and nine
models is well inside chance (the research file `docs/research/agents.md` puts it at p = 0.26). The one
like-for-like comparison is the samurai helmet, 6 then 9. A fair test folds the same new models with the old
skill and the new one, more than once each. That has not been run.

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
3. **Opening a flat model into 3D** (the duck standing, the helmet and cup opened, the fortune teller in the
   hand, the seal's flippers). By design: every step ends flat.
4. **An inside reverse fold that stays where it is.** The fold spreads every layer it is given, so the parrot's
   body opens while its beak folds. And a small point inside a larger flap (the seal's snout) tears the crease
   behind it unless the fold line is moved.
5. **Paper thickness.** Flaps that meet on a line meet exactly, so the kimono's lapels touch where real ones leave
   a hair of a gap, and where several layers end on one line a sliver of the one beneath can show (pigeon,
   helmet).
6. **A faint seam where a reverse fold leaves no crease** (pigeon's head, duck's neck, crane's neck), at large
   sizes only. I tried four fixes and dropped them all: giving the two sides one height split the crane's far
   wing; filling the step in the drawing put walls in the frog's legs. The fix left to try is in the paint order.
7. **One motion that spans two diagram steps** (pinwheel, steps 6 and 7) plays as one step.
8. **Marks on the paper.** The fortune teller's colours and numbers cannot be drawn.

Not a limit of the engine, but a wall for authors: **compound folds with no closed form.** Three authors derived
a squash from spherical trigonometry. Two drove a fold by tracking an angle and found it stops about a degree
short of flat, which tears a crease two steps later. The solver for free flaps picks its direction by chance
from a flat start.

## What round 2 asked for

Being built in one run. The usage limit stopped it once, after the first item. Item 1 is built, passes its
tests and is committed as work in progress; nothing has yet been through the run's last pass, which tries to
break it all. Items 2 to 4 are under way. This report will say when each is finished.

1. The bench: `render --beside` for one step, large; measuring and zooming a diagram picture; `diagram` retrying
   the site's bot check and fetching a step's video as a sheet of frames; `where` (a point on the sheet to its
   place in the model); a way to mark a diagram step as left out on purpose; clearer notes from `check`.
2. The engine: a helper for the fold angles about one point, so a squash is a few lines and not a derivation;
   tracked folds that end flat; a direction hint for free flaps; a reverse fold that stays local, and one that
   works on a small point.
3. The butterfly's two steps, tried again by an agent that has the judge's verdict.
4. The skill's text: cuts named among what cannot be done; never leave a failing step in a model; the fish base
   by folding; collapses whose neighbours must lift; a dozen smaller corrections authors asked for.
5. A pass that tries to break everything above before it is called done.

## Not done

- **The roadmap** (plan step 5). The four research files are written in `docs/research/`: other origami
  software, the mathematics, a catalogue of 65 traditional models, and how to test an agent at this. They have
  not had their critic's pass, and `docs/ROADMAP.md` is not written. Three findings worth knowing now. Of the
  65 models, a scissors cut is what blocks the most (nine), ahead of the outside reverse fold (four). The check
  can be made to see the butterfly's fault as paper through paper, and a new check found one real layering
  fault in the built-in frog that nothing reports today. And the butterfly's author ran the check 33 times with
  the failure showing each time: a bench that refuses to go on past a failing step would have stopped it.
- **Sceptic's passes** on `engine.md`, `bench.md`, `diagrams.md` and `view.md`. Only `folds.md` has had one.
- **A third round** on new models after the fixes, with the butterfly again. That is the test of whether the
  fixes help; it has not been run.

## What needs you

- **0.2.0.** `main` already holds 0.2.0 unreleased. This branch is about 50 commits ahead of it and adds to that
  release. I have opened no pull request. Say so and I will; after it merges, the release is your click on Run
  workflow at https://github.com/rishiashar/origami-loaders/actions/workflows/publish.yml.
- **Which models to keep.** Fourteen accepted models sit in `evals/`. Eleven look like their subject: christmas
  tree, cicada, duck, pigeon, pinwheel, fish, kimono, samurai helmet, cup, parrot and seal. Three end before
  they do: penguin (no head), goldfish (a square), fortune teller (a flat packet). None is in the package. The
  ones that match their photo (fish, kimono, parrot among them) could join the ten.
- **The website redesign** is parked on `proto/site-redesign`, as you asked.

## Running it again

```sh
node scripts/fold.mjs diagram https://origami.me/fish/ --out /tmp/fish/diagram
node scripts/fold.mjs check evals/round2/fish/fish.ts
node scripts/fold.mjs render evals/round2/fish/fish.ts --out /tmp/fish/out --beside /tmp/fish/diagram
```

Each model's verdict is beside it: `evals/round2/<name>/JUDGE.md`, with `author.json` (the author's report and
friction) and `judge.json`. The night's log is `evals/PLAN.md`.
