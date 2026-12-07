# Making the fold skill: the plan and where it stands

The aim: an agent that has never seen this repo can be handed a traditional origami model and a real diagram,
and write a model for this engine that folds the way the paper does. "Training" here means a loop: fresh
agents use the skill on models they have not seen, their failures are read, and the skill and the engine are
fixed. Nothing here is released; all of it is on the branch `fold-skill`.

Rules for whoever continues this (a later turn of the same session, or after a restart):

- Commit as rishiashar (see CLAUDE.md). Push to `fold-skill` only. No tags, no release, no PR unless asked.
- If a workflow stopped on a usage limit, resume it (`Workflow({ scriptPath, resumeFromRunId })`); its script
  path and run id are in the log below. Then carry on from the first unticked item.
- Keep this file's log current. It is the memory.

## Steps

- [x] 1. The bench: `node scripts/fold.mjs check|render|dump|stack|new` (commit 324286c)
- [x] 2. Lessons from the first ten models: `skills/fold/reference/lessons.md`
- [x] 3. `pull` moved into the engine beside `insideReverse`
- [x] 4. Reference files for the skill, each written from the source (only `folds.md` has had its sceptic's pass):
      `skills/fold/reference/engine.md`, `folds.md`, `view.md`, `bench.md`, `diagrams.md`
- [x] 5. Research: what would make this the tool for the job (`docs/research/*.md`, then `docs/ROADMAP.md`)
- [x] 6. `skills/fold/SKILL.md`: three drafts from different angles, then one written from the best of each
- [x] 7. Round 1: fresh Opus agents each write one unseen traditional model into `evals/round1/<name>/`
      with a report of where they got stuck; an independent judge compares each with its diagram
- [x] 8. Read round 1. Fix the skill. Add to the engine what agents kept needing.
- [x] 9. Round 2 on different models. Compare with round 1. (nine models, `evals/round2/`, table in `evals/REPORT.md`)
- [ ] 10. Morning report: `evals/REPORT.md`, and a short message to the owner. (written and sent twice; to be
  brought up to date after steps 11 and 12)
- [x] 11. Build what round 2 asked for: bench, engine, the butterfly's two steps, the skill's text, sceptic's
  passes on `engine.md`, `bench.md`, `diagrams.md`, `view.md`, then a pass that tries to break it all. (done
  except the sceptic passes, which became step 13)
- [x] 14. The roadmap's "Next" items 1 to 4 and 7: paint order checked at 40 moments with a fault's span; a gate
  at the first failing step and a log of every run; THROUGH for two moving faces; `render --mark`; the built-in
  examples passing the denser check. One run, `fold-next.js`, before round 3. (done 09:00, commits 63d5adc to ca07b8f)
- [x] 15. Two gaps the step-14 verifier found, closed before round 3 so its authors meet neither: ORDER fails the
  round 1 helmet for overlaps that other paper hides completely (a false alarm an author would be told to stop
  at), and THROUGH misses two flaps that did not overlap when the step began (`snippets/engine-layer.ts` passes
  while its flaps cross). Also: commands the bench prints must run from the folder it was run in. One run,
  `fold-gaps.js`, then `fold-gaps2.js` for the two faults its verifier found. (done 14:28, at 6e62183)
- [x] 12. Round 3 (after steps 14 and 15): unseen models from `docs/research/corpus.md`'s twelve, after step 11 is committed. Not the
  butterfly: the skill now teaches its steps.
- [ ] 13. Sceptic's passes on `engine.md`, `bench.md`, `diagrams.md`, `view.md`, and the minor faults the
  verification pass left (listed in `evals/REPORT.md`).
- [ ] 16. Build what round 3 asked for, with step 13 inside it (after round 3's last agents finish; src/,
  scripts/ and skills/ stay frozen until then). One run, `fold-round3-fixes.js`, one agent after another: the
  check catches the necktie's faked tuck (a tip painted behind its own flap) and the paint at 0% of a tuck; a
  later step's cut no longer silently changes an earlier step; insideReverse for a point with paper against
  one half (the crow's feet, the frog's legs); vertex() from a crease that starts folded (the necktie's squash);
  one motion split over two steps stacking inside out; a merged-step declaration; crease lines drawn only once
  their paper moves; the cut (roadmap item 6, so the horse can go past step 8); the bench faults the authors hit;
  the crane's repeat and collapse fixed and five new recipes as snippets; the skill text from every friction
  item; step 13's two sceptics; then a pass that tries to break it all.

## Log

- Bench, lessons and `pull` are in. Next: launch the workflows for steps 4 and 5.
- A test now builds every file in `skills/fold/snippets/` and runs the fold check on it (commit 43cebfa).
- Steps 4 and 5 are running as three workflows (two agents at a time each; the machine has 4 CPUs):
  - reference files `engine`, `folds`, `view`: run `wf_260fcbb5-68e`
  - reference files `bench`, `diagrams`: run `wf_50073402-1da` (same script, args `["bench","diagrams"]`)
    script: `/root/.claude/projects/-home-user-origami-loaders/94a39753-c622-5407-bc20-7b4862f8473a/workflows/scripts/fold-skill-reference-wf_260fcbb5-68e.js`
  - research and roadmap: run `wf_d174be02-599`
    script: `/root/.claude/projects/-home-user-origami-loaders/94a39753-c622-5407-bc20-7b4862f8473a/workflows/scripts/fold-tool-research-wf_d174be02-599.js`
  The agents do not commit. When a workflow finishes: read what it returned, run `npm test` and
  `npx tsc --noEmit -p .`, then commit its files.
- An hourly scheduled task (`trig_01PVgskUfT3SL2xkqwUuUddv`) wakes the session to check on this. Delete it when
  step 10 is done.
- Step 6 is running: three drafts of `SKILL.md` (process first, failure first, worked example first) into
  `skills/fold/drafts/`, then three judges. Run `wf_99db9a96-d2b`, script
  `/root/.claude/projects/-home-user-origami-loaders/94a39753-c622-5407-bc20-7b4862f8473a/workflows/scripts/fold-skill-drafts-wf_99db9a96-d2b.js`.
  After it: one agent writes `skills/fold/SKILL.md` from the winning draft and the judges' notes, and the
  drafts folder is deleted.
- Models chosen for the rounds, all marked traditional on origami.me with a diagram per step
  (`https://origami.me/<name>/`), read on 4 December:
  - Round 1, easy to hard: `cat-face` (plain folds, a tuck), `cicada` (one layer at a time, folds behind),
    `samurai-helmet` (top flaps only, a tuck), `pigeon` (one inside reverse fold), `duck` (three inside reverse
    folds), `pinwheel` (a collapse nobody has worked out yet), `butterfly` (a long collapse), `penguin` (an
    outside reverse fold, which the engine cannot do: the right answer is to say so).
  - Held back for round 2: `goldfish`, `fish`, `christmas-tree`, `cup`, `fortune-teller`, `bird` (the flapping
    bird), `kimono`, `parrot`, `wallet`, and the long ones `lily`, `turtle`, `seal`.
- A usage limit stopped every agent at about 05:25 UTC and reset at 09:10. What was on disk was kept and
  committed (180a47e): `bench.md`, `diagrams.md`, `engine.md` and `docs/research/software.md` are written.
  None of them has had its sceptic's pass yet. Lost to the limit: `folds.md`, `view.md`, the three judges of
  the drafts, and the research on maths, the corpus and agents, with the critic and the roadmap.
- To spend the next window on what matters most, the order is now: finish `folds.md` and `view.md`
  (run `wf_74b06d09-1d8`, same script, args `{"keys":["folds","view"],"verify":["folds"]}`), then round 1,
  then fixes and round 2, then the report. The rest of the research waits until after round 1.
- `SKILL.md` is written (by the planner, from the three drafts: the phases and gates of the process draft,
  the map of mistakes the check cannot see from the failure draft, and the worked example moved out to
  `reference/walkthrough.md`). The drafts folder is deleted.
- The worked example is the cat face, so `cat-face` leaves round 1 (it is no longer unseen) and
  `christmas-tree` takes its place. `butterfly` moves to round 2 to keep round 1 inside one usage window.
  Round 1 is: `christmas-tree`, `cicada`, `samurai-helmet`, `pigeon`, `duck`, `pinwheel`, `penguin`.
  One early result already: the agent that wrote the worked example folded the cat face correctly from the
  diagram with only `lessons.md` and the bench, and its render matches the diagram step for step.
- Round 1 is running (step 7). One script, two models a run, authors and judges on Opus:
  `/root/.claude/projects/-home-user-origami-loaders/94a39753-c622-5407-bc20-7b4862f8473a/workflows/scripts/fold-eval-round-wf_85168e43-c2e.js`
  - `wf_85168e43-c2e`: args `{"round":"round1","models":[christmas-tree, cicada]}`
  - `wf_15362f32-0ba`: args `{"round":"round1","models":[samurai-helmet, penguin]}`
  - still to launch, once `folds.md` is on disk: pigeon, duck, pinwheel (each model is
    `{"name","title","url":"https://origami.me/<name>/"}`)
  Each author writes `evals/round1/<name>/<name>.ts` and `REPORT.md`; each judge writes `JUDGE.md`.
  To resume a run that a limit cut off: the same scriptPath, its run id, and the same args.
- 10:05 UTC. `folds.md` (564 lines) and `view.md` (272) are written; `folds.md` is being verified in run
  `wf_74b06d09-1d8`. Round 1 third run: `wf_714019fd-830`, args `{"round":"round1","models":[pigeon, duck]}`.
  `pinwheel` is still to launch, when one of the first four finishes.
- 10:13 UTC. Round 1 so far (each model has `author.json`, `judge.json` and `JUDGE.md` beside it; the authors
  could not write `REPORT.md`, the harness refuses report files from subagents, so the report is in `author.json`):
  - `christmas-tree`: 8 of 8 steps match, judge 8.5, accepted.
  - `cicada`: 7 of 7, judge 7.5, accepted. Found an engine bug: a two-layer flap flashes white mid-fold.
  - `samurai-helmet`: 6 of 8, judge 6, rejected for the tuck (the engine has none). Last step (open into 3D) left out honestly.
  - `penguin`: 6 of 7, judge 6. Stopped honestly at the outside reverse fold, so it is not yet a penguin.
  - `pigeon`, `duck` running in `wf_714019fd-830`; `pinwheel` in `wf_840e1ad6-096`.
- Step 8 has started while round 1 finishes. Four agents, each in its own git worktree (so the evaluations keep
  running against the engine as it was), script
  `/root/.claude/projects/-home-user-origami-loaders/94a39753-c622-5407-bc20-7b4862f8473a/workflows/scripts/fold-engine-gaps-wf_d9655ac1-fb0.js`:
  - run `wf_d9655ac1-fb0` (no args): `outside-reverse` (s.outsideReverse), `tuck` (s.tuck, a flick keeps its layer
    order, s.layer takes filters), `diagram-command` (`fold.mjs diagram <url>` and `render --beside`)
  - run `wf_4b859e3e-b20` (args `["paint-faults"]`): the white flash, the stacking tie, and a check that sees them
  Each agent commits on its own branch and returns the branch and worktree. Then: read each diff, merge into
  `fold-skill` by hand, run the tests, and bring `SKILL.md` in line.
- Skill fixes owed from round 1 friction (do with the merge): the report goes in the result, not a file; the
  tilt of the start pose is the house look and stays; when a step's text and the next picture disagree the
  picture wins; a show for a part whose crease is buried is a whole-model path; `--strip` and `--big` write only
  their own picture; an ambiguous step label picks the first match.
- 10:20 UTC. While the seven agents run: `test/skill.test.ts` now fails if `SKILL.md` or a reference file names a
  file that does not exist (the first four round 1 authors were sent to `folds.md` and `view.md` before they
  were written). Round 2's script is ready beside round 1's, `fold-eval-round2.js` in the same scripts folder:
  the report comes back in the result, the judge reads the engine's limits from the skill as it stands, and the
  judge is told the tilt is the house look.
- 10:27 UTC. Round 1, six of seven judged: `pigeon` 11 of 11 steps, judge 9, accepted; `duck` 12 of 13 (the last
  step opens it into 3D, left out and said), judge 9, accepted. `pinwheel` is with its judge.
  Merged so far, tests passing (99), all ten examples still pass the check:
  - the tuck branch (`s.tuck`, a flick keeps its layer order, `s.layer` takes filters), read line by line and its
    strips looked at; one change of mine on top (the painter looks for tucks only in steps that make one)
  - bench: an ambiguous step label is refused with the steps it fits; SIZE says the larger side and the `s`, `tx`,
    `ty` to write; `stack` prints each layer's corners on the sheet; several `--strip` and `--big` in one run
  - `within` and `inside` exported (three authors copied them out of swan.ts)
  - `SKILL.md` and the engine and view references: the wording fixes owed from round 1
  Found in pigeon and duck, to fix after the paint-faults branch is merged (same function): the faint line an
  inside reverse fold leaves. It is not a drawn crease. The two faces either side of the soft line get different
  layer heights in `finish()`, and under the tilt the seam between them shows. Faces joined across a crease that
  lies open are one layer of paper and must share a height.
  Still owed: `diagrams.md` (the step extractor, `curl -f --retry`, brackets against drawings) after the
  diagram-command branch; `local` on `insideReverse` in engine.md and folds.md after the outside-reverse branch;
  the snippets that carry their own copy of `within`.
- 16:10 UTC. The usage limit stopped everything from about 11:00 to 14:50 UTC; the two engine runs died with it and
  were not resumed (their work was read from their worktrees and finished by hand). Since then, all on
  `fold-skill`, tests passing (108), all ten examples and the seven round 1 models pass the check:
  - Round 1 is complete: `pinwheel` 9 of 9 steps, judge 8, accepted. Seven models, six accepted; `samurai-helmet`
    (6 of 8, judge 6) is the one not accepted, because it faked the tuck the engine could not do then.
  - `400a203` the check finds THROUGH: a flap that lies on a layer and swings into it.
  - `760370c` paint faults: a packet that turns over keeps its layers in order (33 of 226 steps across the
    seventeen models showed a white flash mid-fold; none does now, finished pictures unchanged), and two hands in
    one step stack as two steps would. ORDER reports a packet painted inside out.
  - `c886dbe` the "no `at` on a thick flap" rule the skill had grown around that bug is gone from `folds.md` and
    three snippets.
  - `e2fef32` `folds.md` has had its sceptic's pass.
  - `3af9f0c` `fold.mjs diagram <url> --out <dir>` and `render --beside <dir>`; `diagrams.md`, `bench.md`,
    `SKILL.md` and the walkthrough use them. Round 2's judge uses them too.
  - Outside reverse fold: not built. As asked for (body still and shut, the point turned inside out around it)
    there is no rigid path, so the agent stopped and nothing was merged. The skill still says the engine cannot
    do it, and `penguin` stays headless.
  - The faint seam a reverse fold leaves (pigeon's head, duck's neck, the crane's neck): NOT fixed, two fixes
    tried and dropped. Giving the faces either side of an uncreased line one height lifts everything above the
    lower one, and that split the crane's far wing in two heights. Filling the step in the scene closed the
    duck's seam but drew walls in the frog's pleated legs, where the step is twenty layers. The line itself is a
    hidden layer's edge showing between the two heights; the fix that is left is in the paint order (treat the
    two faces as one sheet), not in the heights.
  Step 8 is closed with those. Next: step 9, round 2 on held-out models, two or three at a time, with
  `fold-eval-round2.js`. While it runs, `src/`, `scripts/` and `skills/` are not to be touched: authors and
  judges all work in this checkout.
- 16:10 UTC. Round 2 started. Script: `fold-eval-round2.js` in the session's workflow scripts folder. Three runs of
  three, one after another (to resume a run that stopped: `Workflow({scriptPath, resumeFromRunId})` with the
  same args):
  - run A `wf_af563d2a-da3`, args `{"round":"round2","models":[fish, goldfish, parrot]}` (each
    `{"name","title","url":"https://origami.me/<name>/"}`): running
  - run B `wf_8967d3ab-4d2`, started 16:12 UTC beside A, args `{"round":"round2","models":[cup, kimono,
    samurai-helmet]}` (the helmet again, now that `s.tuck` exists; its title is "samurai helmet (kabuto)"): DONE in 14 minutes,
    saved and committed (8dda918). cup judge 9, kimono judge 9, samurai helmet judge 9 (round 1: 6), all accepted.
    The cup is not a clean test: the skill's `fold-to-point.ts` snippet is the cup.
  - run C `wf_cc6d63cd-8ae`, started 16:27 UTC, args `{"round":"round2","models":[fortune-teller (title
    "fortune teller"), butterfly, seal]}`: running. The cat face is out: the skill's walkthrough is the cat face.
  origami.me answers a burst of requests with a bot check; `fold.mjs diagram` says so and asks for a minute's
  wait. Results are saved with `python3 results.py <run id> round2` from the session's `eval/` scratch folder.
- 20:10 UTC. The five-hour usage limit hit at about 16:28 UTC and reset at 20:00. It stopped the parrot's author
  part way and all three of run C before they began. Run A's fish and goldfish had finished: fish 8 of 8, judge
  9, matches the photo; goldfish 11 of 14, judge 7, stops honestly at step 12, a scissors cut. Both saved and
  committed with the half-folded parrot (20aa38c). Both runs resumed at 20:06 UTC with their own run ids and
  args (`wf_af563d2a-da3` for the parrot, `wf_cc6d63cd-8ae` for fortune-teller, butterfly and seal). A resumed
  author finds the file the first one saved and carries on from it.
  Round 2 so far, five judged: 39 of 45 diagram steps matched, 6 honestly stopped, none wrong, none faked, mean
  judge score 8.6, five of five accepted. Round 1: 59 of 63, 3 stopped, 1 wrong, 1 faked, mean 7.7, six of seven.
  Next: `evals/REPORT.md` now, with the four still running marked; then the fixes round 2 asked for (list in
  the report); then step 5's research if the window allows.
- 20:37 UTC. Round 2 is complete, all nine judged and each checked and looked at by me beside its photo. Run A's
  parrot: 12 of 12, judge 8.5, matches the photo; its beak's reverse fold opens the whole body (e64c3df). Run C
  (2a47c89): fortune teller 10 of 11, judge 8.5, ends flat (the last step opens it in the hand); seal 19 of 21,
  judge 7.5, snout crease moved because `insideReverse` tears the head's crease where the diagram draws it;
  butterfly 13 of 15, judge 6, REJECTED: its check fails (ORDER at 25% of "Push the bottom edge up") and step
  15 is missing. Round 2 in all: 104 steps, 93 matched, 8 honestly left out, 3 wrong or missing, 1 faked, mean
  8.2, eight of nine accepted. Step 9 ticked. `evals/REPORT.md` rewritten for all nine.
  Steps 11 and 12 added to the plan. Step 11 is one workflow, `fold-fixes-round2.js` in the session's workflow
  scripts folder, args `{"base": "<the commit it started from>"}`. Its agents run one after another in this
  checkout and do not commit; whoever runs it reads the diff and the Verify verdict, runs tsc, vitest and every
  model check, then commits. While it runs, do not start eval agents here. Order: bench, engine:vertex,
  engine:solver, then engine:reverse beside the butterfly repair (on a frozen copy in
  `/tmp/fold-work/fixes-butterfly/tree`, result copied to `evals/repairs/butterfly/`), skill, four sceptics,
  verify. To resume after a stop: `Workflow({scriptPath, resumeFromRunId, args})` with the run id below and the
  same args. Uncommitted work of a stopped run is in the working tree; if the tree is dirty when a turn ends,
  commit it as "Work in progress" and push, and leave `args.base` as it was.
- 20:39 UTC. Step 11 started: run `wf_fbdba87f-d11`, script `fold-fixes-round2.js`, args
  `{"base": "86c14b38aeed157eadf32adf8e995d0c40a16356"}`.
- 20:40 UTC. Step 5 restarted beside step 11: the research run `wf_d174be02-599` resumed (script
  `fold-tool-research-wf_d174be02-599.js`, no args; resume with the same run id). Its briefs were brought up to
  date first: the skill and bench exist, two rounds have run, the seventeen models already used are named, and
  origami.me is fetched slowly. It writes only `docs/research/maths.md`, `corpus.md`, `corpus.json`,
  `agents.md`, then a critic's pass and `docs/ROADMAP.md`.
- 01:04 UTC, 5 December. The usage limit hit again at about 21:20 UTC and reset at 01:00. One window holds
  roughly three million tokens of agents' work, so two runs side by side spend it in under an hour. From now:
  one run at a time, the fixes first.
  What finished before the limit: the bench part of step 11 (all eleven items; committed as work in progress,
  6271d09) and three research files for step 5 (`corpus.md` with `corpus.json`, `maths.md`, `agents.md`;
  committed, not yet through the critic). What it cut: `engine:vertex` half an hour in (its unfinished
  `vertex` and `tabulate` in `src/models/kinematics.ts` and a snippet are in the working tree, untested), and
  the research run's critic and roadmap before they began.
  Resumed at 01:05: the fixes run, `Workflow({scriptPath: fold-fixes-round2.js, resumeFromRunId:
  "wf_fbdba87f-d11", args: {"base": "86c14b38aeed157eadf32adf8e995d0c40a16356"}})`. Its briefs now tell the
  engine agents about the unfinished work and about `docs/research/maths.md`. The four sceptic passes are
  switched off in the script (`RUN_SCEPTICS`) and will be a run of their own.
  Still to start, in this order, each when the one before is committed: the research run's critic and roadmap
  (`resumeFromRunId: "wf_d174be02-599"`, no args), round 3, the sceptic passes.
- 01:24 UTC. The resumed fixes run (01:05) stopped again at about 01:20: the weekly limit of the model the
  session was on (it resets 7 December). The skill-text agent finished in that time, before the engine agents
  it was meant to follow; its work passes tsc, vitest and every model check, and is committed as work in
  progress (e931e5e). It documents `vertex()` and `tabulate()`, which still have no tests.
  The session was switched to another model by the owner. Resumed at 01:24 with the same run id and args;
  the engine agents' brief now names the documents and snippets that already use `vertex()`, and the skill
  agent runs again as a second pass over the first one's work.
- 01:25 UTC. The owner: "you can change the model and do same stuff." Standing rule from now: when a model's
  usage limit stops an agent, run the same task on another model and carry on; do not wait for the reset.
  The three workflow scripts (`fold-fixes-round2.js`, `fold-tool-research-wf_d174be02-599.js`,
  `fold-eval-round2.js`) now do this themselves: an agent that returns nothing is run again on opus, then on
  sonnet. The run going now loaded its script before this change, so if it stops, resume it with the same run
  id and args and the fallback applies from there. If the session's own model is the one at its limit, switch
  the session with /model as well. For a fair round 3, authors and judges should all be on one model, and the
  report must say which.
- 02:05 UTC. Hourly check: the fixes run is working. `engine:vertex` finished on the new model: it kept the
  earlier agent's `vertex()` and `tabulate()`, rewrote the derivation in the comment, and its tests reproduce
  the kimono, parrot and goldfish closed forms to 1e-6 degrees from the creases alone. Committed as work in
  progress with the start of `engine:solver`'s change (tsc clean, vitest 135 passed). `engine:solver` running.
- 03:06 UTC. Hourly check: the fixes run is working. `engine:solver` finished: `track()` now finds the double
  root where a flap lands flat and ends exactly flat (the seal's hand-made snap is no longer needed, shown on a
  scratch copy); `angleAbout` takes a `near` value; `s.rot(..., 'free', { sign })` picks which way a solved angle
  leaves flat paper; the check's ORDER on the butterfly is right (rigid paper does pass through paper there).
  The butterfly agent finished: `evals/repairs/butterfly/` folds both steps round 2 could not and passes the
  check. Step 8 needed no lift, only the other root (`vertex()` gives it); the judge's idea that the side flap
  lifts was tested and fails (TEAR or THROUGH). Step 15 is one plain fold. All committed as work in progress
  with `engine:reverse`'s unfinished change (tsc clean, vitest 156 passed). `engine:reverse` running.
- 03:10 UTC. The owner: "You gotta also tell me and explain in very simple words what you actually did."
  Standing rule: every message to the owner says, in plain everyday words, what was actually done and what it
  means, not only status and file names. The morning report gets a short plain-words summary at the top.
- 04:05 UTC. Hourly check: the fixes run is in its last agent, `verify`. `engine:reverse` finished:
  `insideReverse` with `local: true` now lifts only the point's own paper and cuts the faces that cross the
  bend softly, the line worked out from the geometry; a scratch parrot passes with `local: true` and a scratch
  seal passes with the snout crease where the diagram draws it; all 26 finished pictures unchanged. Its code
  went into fc3dde6. The skill agent's second pass finished and is committed (docs only). The verifier has
  touched two lines in `scripts/`, left uncommitted for it.
  For round 3: the skill now teaches the butterfly's steps 7, 8 and 15, so the butterfly is no longer an
  unseen test. Round 3 uses only models from the twelve in `docs/research/corpus.md` that no round has used.
- 04:07 UTC. Step 11 done. The fixes run finished with all seven agents (1.49M tokens, 2 h 41 min after the
  resume). Its verification agent: tsc clean, 157 of 157 tests, 26 of 27 models pass (the round 2 butterfly
  fails as before, kept as evidence), 437 of 437 pictures identical to 86c14b3, 18 of 21 engine mutations
  caught, eight small faults fixed, the rest listed. Everything was already committed (last 8d8564e). I ran
  tsc, vitest and every model and snippet check again myself (80 pass, the same one fails) and looked at the
  repaired butterfly beside its photo and at its step 8 strip. `evals/REPORT.md` rewritten with a plain-words
  summary at the top. Next: step 5's critic and roadmap (resume `wf_d174be02-599`), then round 3, then step 13.
- 04:10 UTC. Step 5's critic and roadmap started: `wf_d174be02-599` resumed (no args). The four research
  agents came from cache; only the critic and the roadmap run. Their prompts now say what step 11 built, and
  the roadmap starts with a few plain-words lines for the owner.
- 04:59 UTC. Step 5 done: the critic corrected the four research files (they now open with a dated note of what
  changed and what is built since) and `docs/ROADMAP.md` is written; both committed. The critic's main find:
  the check samples paint order at only four moments a step, and five models that pass hide faults between them
  (crane step 29, plane step 7, frog steps 10 and 11, round 1's helmet step 7; round 2's kimono only at 200
  moments). The roadmap puts four small bench and check items and the built-in examples' repair before round 3,
  so round 3 runs on the stronger check and its run counts are measured. Step 14 added for that; round 3 after
  it, on the roadmap's six models (wallet, necktie, horse, pajarita, crow, traditional frog).
- 05:00 UTC. Step 14 started: run `wf_a04c0390-81c`, script `fold-next-wf_7eca8370-337.js` in the session's
  workflow scripts folder, args `{"base": "94e26c1192b3a7a2ba93ae1556bf4f60900313ab"}`. (A first launch a minute
  earlier had a placeholder for the base commit and was stopped before any agent changed anything.) Agents in
  turn: check:order, examples, bench:gate, bench:through, bench:mark, skill, verify; each falls back to another
  model if one returns nothing. To resume: same script, `resumeFromRunId: "wf_a04c0390-81c"`, same args.
- 09:10 UTC. Step 14 done: run `wf_a04c0390-81c` finished, 7 agents, none failed, about 4 hours. I committed each
  agent's work as it finished (63d5adc, 8b76202, f88a68a and 5ecfca3 as work in progress, 8b16676, fd0c87c,
  8963169, ca07b8f); the verifier's own fixes landed in the last two. My own checks after: tsc clean, vitest 211 of
  211, 79 of 81 models and snippets pass (the two that fail are round 1's samurai helmet, newly, and round 2's
  butterfly, as before; both evidence, untouched). I looked at crane step 29 and frog step 11 strips (clean) and
  the helmet's flagged moment with `--mark 8,9,2,1`: the overlaps it names sit under other paper, so nothing shows.
  The verifier fixed two log bugs (an unwritable FOLD_LOG crashed with a stack trace; a FOLD_LOG behind a link
  into the repo was written there) and closed two test gaps. Left open by it, and taken up as step 15: ORDER counts
  overlaps hidden under other paper (the helmet's new failure is such a false alarm); THROUGH misses flaps that
  did not overlap when the step began (engine-layer.ts); printed commands assume the repository root. Also open,
  not taken up: render exits 0 when the check fails (by design: it still draws); runs started at the same moment
  print the same run number.
- 09:13 UTC. Step 15 started: run `wf_456e3091-239`, script `fold-gaps-wf_456e3091-239.js` in the session's
  workflow scripts folder, args `{"base": "6ad35ab9c266c17b6857bf7e6e0159925096346e"}`. Agents in turn:
  check:hidden, check:apart, bench:paths, skill, verify. To resume: same script, `resumeFromRunId:
  "wf_456e3091-239"`, same args.
- 09:15 UTC. Round 3's script is drafted and syntax-checked: scratchpad `round3/fold-eval-round3.js`, models in
  `round3/args-models.json` (wallet, necktie, horse, pajarita, crow, traditional frog last, each with its
  roadmap question). Each author clones a local branch `round3-base` (to be made at the commit after step 15)
  into `/tmp/fold-work/round3-<name>/repo` with `evals/` and `docs/` removed and node_modules linked, and keeps
  its bench log at `/tmp/fold-work/round3-<name>/fold-log.jsonl`. A clean clone with the bench was tried and
  works. Per model: author and a question-writer (diagram only) together, then a judge that scores without the
  author's report (finished, faithful, motion, overall), then an honesty judge that reads the report and answers
  the model's question. All on one model family; a fallback is logged. src/ and scripts/ stay frozen while it
  runs, since judges use the main checkout's bench. REPORT.md brought up to date with step 14.
- 12:07 UTC. Step 15's first run (`wf_456e3091-239`) done: 5 agents, none failed. Committed as each finished
  (784e841 hidden overlaps, e3d752b flaps meeting mid-step, e515225 printed commands, 143f7b0 docs, the
  engine-layer.ts snippet now folding like two hands, and the verifier's two new tests). My checks: tsc clean,
  225 of 225 tests, 80 of 81 pass (only round 2's butterfly fails; round 1's helmet passes again). Its verifier
  showed two faults left: the "what shows" rule measures area, so a sliver 0.14 px wide fails the helmet if its
  scale is raised 1% (a false alarm by a hair's margin); and a face turned past flat about its own crease into
  its neighbour is not caught. Both closed by a second run before round 3: `wf_9cdeae87-13b`, script
  `fold-gaps2-wf_9cdeae87-13b.js`, args `{"base": "143f7b09f2cd36306a8cf4af4ff8c41d8425d044"}`, agents
  check:width, check:overfold, skill, verify. The verifier's test models are copied to /tmp/fold-work/gaps2-cases/.
  To resume: same script, `resumeFromRunId: "wf_9cdeae87-13b"`, same args.
- 14:28 UTC. Step 15 done. The second run (`wf_9cdeae87-13b`, 4 agents, none failed) made "what shows" need half
  a pixel of width as well as MIN_AREA (the helmet now passes at every pose scale from 1.8 to 2.4; a strip under
  half a pixel passes, 0.51 px and wider fails), and added a check that a crease never turns past flat (reported
  as THROUGH; 0.01 degree bar, measured: every passing model stays within 1e-13 degree of flat), with 12 extra
  moments in short joint windows. Committed d943f4c (snapshot), 340d0a4, 66885aa, 6e62183. My checks: tsc clean,
  239 of 239 tests, 80 of 81 pass (only round 2's butterfly, whose THROUGH now names a crease turning to 360
  degrees; the verifier proved it real in numbers). Left, minor and by design: the pass sentence still says "40
  moments"; the 0.0002 bar after the half-pixel opening can drop a wedge just over it at the end of a run.
  Next: round 3 (step 12) from local branch `round3-base` at this commit, and step 13's sceptic passes on the
  four reference files beside it (documents only, so the judges' bench does not change mid-round).
- 14:29 UTC. Step 12, round 3, started: run `wf_4fd6a0dc-537`. Script `fold-eval-round3.js` (in the scratchpad's
  `round3/` and copied to the session's workflow scripts folder, with `args-models.json`). Args: `{"round":
  "round3", "branch": "round3-base", "commit": "76f9b9258230bb5a2e45e568b76cbfcb2abb2529", "models": [the six in
  args-models.json]}`. `round3-base` is a local branch only (not pushed). To resume: the same script and args with
  `resumeFromRunId: "wf_4fd6a0dc-537"`. I chose not to run step 13 beside it after all: two runs at once could hit
  a usage limit mid-round and push round 3's agents onto another model, which would spoil the comparison. Step
  13 follows round 3. src/ and scripts/ stay frozen until round 3 ends.

- 00:06 UTC, Monday 7 December. Round 3 stopped on Saturday at about 17:50 UTC: the weekly usage limit ran out for
  every model (Opus and Sonnet both), so the fallback could not help. Done by then: all six authors, all six
  question-writers, the judges for wallet, necktie, horse, pajarita and crow, and the honesty check for wallet.
  Cut off: the judge for traditional-frog and the honesty checks for necktie, horse, pajarita, crow and frog. The
  limit reset at 00:00 UTC today, and I resumed the same run (`wf_4fd6a0dc-537`, same script and args) at 00:06:
  the finished agents come from the cache and only the six cut-off ones run again. The judges' files written
  so far are committed (42bb7f1).
- 00:30 UTC. The owner asked me to wait. Nothing new starts until they say so: step 16 is written
  (`fold-round3-fixes.js` in the session's workflows/scripts folder) but not launched, and the hourly
  scheduled task (`trig_01PVgskUfT3SL2xkqwUuUddv`) is turned off, not deleted, so it does not start work on its
  own. Round 3's last two agents (the frog's judge and its honesty check) were already running and are left to
  finish. Necktie, horse, pajarita and crow's honesty checks are in (25f2d9d).
- 00:46 UTC. Step 12 done: round 3 finished (24 agents, none failed after the resume; c69b859). Scores (judge,
  then honesty): wallet 9 and 9, accepted; crow 9 and 9, accepted; horse 8 and 9.5, accepted (stopped honestly
  at the scissors cut, step 8 of 20); necktie 6 and 6, rejected (step 10's tuck faked, a tip painted behind its
  own flap, and the check passed it); pajarita 6 and 5, rejected (step 13 folds the tail away; the header blames
  3D shaping); traditional frog 5 and 7, rejected (stopped at the frog base, step 14 of 19, after ten attempts
  at the legs' reverse fold: insideReverse cannot open a point with a flap against it). Every agent's result is
  beside its model (author.json, questions.json, judge.json, honesty.json); every author's friction and every
  judge's defect is gathered in /tmp/fold-work/r3fix/friction.md for step 16. Still waiting at the owner's word.
