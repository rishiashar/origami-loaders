# The /fold skill after its first night

Branch `fold-skill`, 4 and 5 December 2026. Nothing here is released: `main` and npm are as they were.

## In plain words

- **The goal.** Any AI should be able to take an origami diagram and turn it into a model for this project that
  folds the way real paper does.
- **What I built.** A step-by-step guide for the AI (the skill), a testing tool that catches mistakes and puts
  the AI's model beside the diagram (the bench), and fixes to the folding engine.
- **How I tested it.** Fresh AIs, each given one diagram and the guide, folded models they had never seen. A
  second AI marked each one like a strict teacher, and I looked at every result beside the real photo.
- **Results.** First test: 6 of 7 passed, average 7.7 out of 10. Second test, on different models: 8 of 9
  passed, average 8.2. Simple and medium models now come out right. The one failure was the butterfly.
- **After the second test** I fixed what the AIs got stuck on. Hard folds like a squash are now a few lines,
  not a page of maths. Folds land exactly flat. A bird's beak folds without the body moving. The butterfly's
  two broken steps now fold correctly. A final AI tried to break all of this and found only small things,
  which it fixed or listed below.
- **Then research and a plan.** I had AIs study other origami software, the maths of folding, 65 traditional
  models and how to test an AI at this. Out of that came a ranked plan (`docs/ROADMAP.md`). Its first finding:
  the checker only looked at four moments of each fold, so a glitch between them went unseen.
- **The checker made stricter.** It now looks 40 times per fold, stops at the first broken step and marks
  everything after it in red, keeps a log of every try, catches two moving flaps passing through each other,
  and draws outlines around the exact pieces of paper it is complaining about. The ten built-in models were
  fixed to pass it; their finished pictures did not change.
- **Not proven yet.** That the guide is better than before. The two tests used different models, so the rise
  could be luck. A third test on six new models is next, once two last gaps in the checker are closed.

## What exists now

Three things, built to be used together by an agent that has never seen this repository:

1. **The skill**, `skills/fold/`. `SKILL.md` is the procedure: read the diagram, plan every step, fold one step at
   a time and look at it, prove the finished model against the diagram. Seven reference files stand behind it
   (the engine's calls, every fold with its code, the view, the bench, reading diagrams, lessons from the first
   ten models, one model walked through), with 54 snippets that each run, and the ten built-in models as examples.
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
flaps were held still where paper lets them lift). An agent with the judge's verdict then folded both steps
(`evals/repairs/butterfly/`, passes the check, matches the photo's outline). The judge was half right: step 15
was a plain fold the author missed. On step 8 the judge was wrong: lifting the side flap tears the paper. What
the author missed was the fold's other way, which the new `vertex()` helper gives directly.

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
4. **Paper thickness.** Flaps that meet on a line meet exactly, so the kimono's lapels touch where real ones leave
   a hair of a gap, and where several layers end on one line a sliver of the one beneath can show (pigeon,
   helmet).
5. **A faint seam where a reverse fold leaves no crease** (pigeon's head, duck's neck, crane's neck), at large
   sizes only. I tried four fixes and dropped them all: giving the two sides one height split the crane's far
   wing; filling the step in the drawing put walls in the frog's legs. The fix left to try is in the paint order.
6. **One motion that spans two diagram steps** (pinwheel, steps 6 and 7) plays as one step.
7. **Marks on the paper.** The fortune teller's colours and numbers cannot be drawn.

Fixed since round 2, and so no longer on this list: an inside reverse fold that would not stay local (the
parrot's body opened while its beak folded; the seal's snout tore unless its crease was moved), and compound
folds that had no closed form (see the next section).

## What was built after round 2

All of it is committed and pushed. A last agent then tried to break it (below).

1. **The bench.** `render --beside <dir> --step N` draws one diagram step large, with every model step it
   holds. `measure` and `zoom` read proportions off a diagram picture. `diagram` waits out the site's bot check,
   and fetches a step's video as a sheet of twelve frames. `where` says where a point of the sheet is in the
   model at a step. `F.compile({ leftOut })` marks a diagram step left out on purpose. `check` gains notes for a
   loop that is too long or short and a fold line that misses the paper, says plainly what SIZE wants written,
   and names every pair ORDER finds with which of them moves. `new --diamond --white-up` starts the way most
   diagrams do.
2. **Folds about one point.** `vertex(V, creases)` gives every crease's angle from one driven angle, exactly,
   for either of the two ways the paper can fold. It reproduces the closed forms the kimono, parrot and goldfish
   authors each derived by hand, to a millionth of a degree, from the creases alone. `tabulate()` turns an
   angle worked out moment by moment into one smooth turn.
3. **Tracked and solved folds.** `track()` now ends exactly flat when a flap lands (it stopped about a degree
   short, which tore a crease two steps later in the seal and the butterfly). `angleAbout` can stay continuous
   through half a turn. `s.rot(..., 'free', { sign })` says which way a solved flap first moves.
4. **The inside reverse fold.** With `local: true` it now lifts only the point's own paper, and softly cuts the
   faces that cross the bend so the rest stays still. A copy of the parrot folds its beak with the body shut; a
   copy of the seal folds its snout where the diagram draws it. Its error for the wrong case names its cause.
5. **The butterfly**, repaired as described above.
6. **The skill's text**, twice: cuts named among what cannot be folded; a step that fails the check is never
   left with later steps on top of it; the bench's new commands; the squash and the fish base taught with
   `vertex()`; a collapse after its neighbours are folded, from the butterfly repair; a dozen smaller fixes
   authors asked for. One bad tip removed: covering an ORDER fault with `s.layer` hid a wrong motion.

**The check of that work.** An agent that had not built any of it ran everything: tsc clean, 157 of 157 tests, every
model and snippet checked (80 pass; the one failure is round 2's butterfly, kept as it was as evidence). All 437
pictures of every model and every step are identical to before the work began, so nothing that worked was
changed. It tried each new command wrongly on purpose, changed the engine on purpose to see whether the tests
notice (18 of 21 such changes were caught), and read every changed document against the code. It fixed eight
small faults. Left for later, all minor: the SIZE note needs writing twice because of perspective; `vertex()`
returns a plain fold for four creases crossing at right angles where the documents say it refuses; three of
its deliberate breakages went unnoticed by the tests; the built-in examples did not yet declare the diagram
steps they skip (since done); a few bench commands give a raw error on wrong input.

I ran tsc, the tests and every check again myself after it finished, with the same results, and looked at the
repaired butterfly beside its photo and at every frame of its step 8.

## The check made stricter (after the research)

The research files are in `docs/research/` (other origami software, the mathematics, a catalogue of 65
traditional models, how to test an agent at this), each after a critic's pass. `docs/ROADMAP.md` ranks sixteen
things to build. Its five "next" items before a third round were built in one run of seven agents, each checked
by me as it finished and then by an agent that tried to break all of it:

1. **Paint order at 40 moments a fold, not 4.** The critic had found paint faults between the four moments in
   the built-in crane, plane and frog and in round 1's helmet. A fault line now says where in the step it runs
   and how long, in milliseconds. A glitch shorter than one frame of a 60 Hz screen is a note, not a failure.
2. **A gate at the first failing step.** `check` names it and says which later steps are built on it. `render`
   stamps every later picture in red. Every run goes into a log outside the repository, and `node scripts/fold.mjs
   log <model>` sums it up. After five failed runs in a row at the same step, it asks the author to look at the
   step before rather than try more numbers. Round 2's butterfly author ran the check 33 times past a failure.
3. **Two moving flaps through each other.** The check only caught a flap passing through paper that stood still.
   Now both may move. This catches round 2's butterfly fault as paper through paper, and nothing else.
4. **`render --mark`.** Each problem line ends with the command that draws numbered outlines around the faces
   it names, so an author can see what the check means.
5. **The built-in examples pass the denser check.** Four had glitches the old check missed. The causes were the
   crane's wing beat going a little too high, the painter choosing badly when stuck in a cycle, and a flipped
   flap in the frog drawn inside out. All fixed; every finished picture of the ten examples is byte-identical.
   The examples also now declare the diagram steps they skip, with the reason.

The breaking agent found and fixed two faults in the run log and two gaps in the tests. My own checks after:
tsc clean, 211 of 211 tests, 79 of 81 models and snippets pass. The two that fail are both kept as evidence:
round 2's butterfly, as before, and round 1's helmet, newly.

The helmet's new failure was a false alarm: the two overlaps it named lay under other paper the whole time, so
nothing showed. And a snippet's two flaps passed through each other without the check seeing it, because they
had not overlapped when the step began. Both would have misled the next round's authors, so two more runs closed
them before round 3 (plan step 15):

- **Only what can be seen counts.** A wrong drawing order is a fault only where it shows, and only where the part
  that shows is at least half a pixel wide in the bench's pictures. The helmet passes again, at any size.
- **Flaps that meet mid-step.** Two pieces that start apart and pass through each other are now caught. So is a
  flap turned past flat about its own crease, into the paper beside it. The snippet that did this now folds its
  two flaps one after the other, as two hands would.
- **Commands that run as printed.** Every command the bench suggests now works from whatever folder it ran in.

Each run ended with an agent trying to break it. After the last: tsc clean, 239 of 239 tests, 80 of 81 models and
snippets pass (only round 2's butterfly fails, kept as evidence), and every finished picture of the ten examples
is byte-identical to before.

## Not done

- **Round 3** on six new models after the fixes: wallet (a control), necktie (a squash), horse (stops at a
  scissors cut?), pajarita (swivels with no recipe), crow (petal folds and small reverse folds), traditional
  frog. Each author works in its own clean copy of the repository, so it cannot see earlier models. A first
  judge writes questions from the diagram before any model exists; a second scores the model without seeing the
  author's report; a third checks the report against the model. Running now.
- **Sceptic's passes** on `engine.md`, `bench.md`, `diagrams.md` and `view.md`. Only `folds.md` has had one.
- **The round 2 models with the new calls.** The parrot and seal in `evals/round2/` keep their old code as
  evidence; only scratch copies show the new reverse fold working on them.

## What needs you

- **0.2.0.** `main` already holds 0.2.0 unreleased. This branch is 86 commits ahead of it and adds to that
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
node scripts/fold.mjs log evals/round2/fish/fish.ts
```

Each model's verdict is beside it: `evals/round2/<name>/JUDGE.md`, with `author.json` (the author's report and
friction) and `judge.json`. The night's log is `evals/PLAN.md`.
