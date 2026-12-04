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
