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
- [ ] 4. Reference files for the skill, each written from the source and then checked against it:
      `skills/fold/reference/engine.md`, `folds.md`, `view.md`, `bench.md`, `diagrams.md`
- [ ] 5. Research: what would make this the tool for the job (`docs/research/*.md`, then `docs/ROADMAP.md`)
- [ ] 6. `skills/fold/SKILL.md`: three drafts from different angles, judged, then one written from the best
- [ ] 7. Round 1: fresh Opus agents each write one unseen traditional model into `evals/round1/<name>/`
      with a report of where they got stuck; an independent judge compares each with its diagram
- [ ] 8. Read round 1. Fix the skill. Add to the engine what agents kept needing.
- [ ] 9. Round 2 on different models. Compare with round 1.
- [ ] 10. Morning report: `evals/REPORT.md`, and a short message to the owner.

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
