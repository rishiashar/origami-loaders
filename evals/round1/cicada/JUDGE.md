# Judge: cicada (round 1)

Source: https://origami.me/cicada/. The page credits "Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me." It has 7 steps and a finished drawing and photo.
Bench: `check` exits 0 with no problems. It reports 12 engine steps (intro, 8 folds, Buzz, Rest, outro). SIZE is 1.85 by 1.96.
Pictures are in `/tmp/fold-work/round1-judge-cicada/` (the diagram in `dl/`, the renders in `out/`). I looked at strips for steps 2, 3, 4, 5, 6, 7L and 7R.

REPORT.md is missing from `evals/round1/cicada/`. The author's own summary says the Write tool refused it, so I judged against that summary.

## Steps

| # | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | Start with the white side up, as a diamond. Fold the bottom corner up to the top on the horizontal diagonal. | One valley fold on y=0, toward the viewer, with `colourDown`. The result is a coloured triangle. | match |
| 2 | Fold the left and right corners up to the top corner, through both layers. | Two valleys along y=±x through all layers. The end frame is a coloured diamond with a centre line, as in picture 3. While the flaps move, each one shows a white face (see defect 1). | minor difference (end state matches; the frames in between show the wrong colour) |
| 3 | Fold the top tips of the two flaps down and out on a shallow V. They stick out past the square as wings. | Each flap is folded from (∓0.5, 0.5) to (0, 0.43), limited to that flap. The measured line matches picture 3: the V meets the centre at 0.426. The result matches picture 4: the wing tips stand below the body point. The same white flash shows while the wings fold. | minor difference (end state matches; frames in between) |
| 4 | Fold only the front layer's top corner down, to the circle on the centre line. | Valley at 0.678, front body layer only. The tip lands at 0.356 (the circle measures 0.355). The result is a white top triangle and a white folded tip, as in picture 5. | match |
| 5 | Fold the back layer's top corner down to just short of the first tip. The colour change makes a white V with a coloured point. | Valley at 0.73, back body layer only. The drawn line measures 0.755, but pictures 6 and 7 put the coloured point at 0.46, so the two disagree. The author followed the result pictures and said so. The result is a white V with a coloured point, as in picture 6. Because the line is lower, the top edge sits 0.03 lower than drawn. | minor difference |
| 6 | Fold the top edge down through every layer, about 1 cm, for the head band. | Valley at 0.62 through every layer (drawn at 0.645), keeping the measured band depth of 0.11. The result matches picture 7. The white slivers in mid-fold are the ones the page's tip mentions. | minor difference |
| 7 | Mountain-fold the left and right sides behind along slanted lines that run from the top edge through the wing edge. | Two mountain folds (toward -1, every layer), mirrored, each its own engine step, left first. The page's tip says to fold one side first. The lines measure well against picture 7. No paper tears or passes through paper in either strip. The zoom changes between the two halves (`s` 2.4, then 2.9), so the model drifts on screen. | minor difference (one diagram step is two engine steps) |

Finished model against the drawing and photo: close. The outline is right: a head band trapezoid that widens downward, a white V with a coloured point, shoulder corners, and long wings past a central body point. The proportions are within a few percent of the drawing: band about 0.135 of the height (drawn 0.146), shoulder at 0.55 (drawn 0.59), body point at 0.82 (drawn 0.85), band top 0.50 of the width (drawn 0.54). The wing tips are slightly wider apart than drawn. The model leaves out the thin white double-layer slivers along the outer wing edges. The model keeps a 20° tilt.

I found no faked folds. Every move is `s.fold` with a real line. There is no swing, no move and no quick reverse. Steps are neither merged nor reordered. The Buzz is a path on the pose added after the finished model; no paper moves in it, and it does not stand in for any diagram step.

## Defects

1. **White flaps in mid-fold in steps 2 and 3 (engine; the author missed it).** Midway through step 2, each corner flap shows as a plain white triangle (frames at 43% and 57%, and `out/big/big-2-43.png`). The same happens to each wing in step 3 (43% and 57%). Both outer faces of each flap are coloured, so no white should show. I reproduced it in a two-fold scratch model. The white appears whenever two folds share one step, even when their `at` windows do not overlap. A single fold in its own step shows no white. So this is an engine paint-order fault in multi-fold steps, and `check` does not catch it. The author found the same kind of fault in step 7 and split that step in two, but left steps 2 and 3 as they were. Their summary says they looked at every frame of the step 2 and 3 strips and that they match. It is transient, but a viewer sees a white flash twice in every loop.
2. **Step 5 and step 6 lines move off the drawn lines** (0.73 against 0.755, and 0.62 against 0.645). The diagram contradicts itself here. The choice is measured and stated, so this is minor.
3. **Step 7 is two engine steps with different zooms**, so the model jumps on screen between the two halves. It is cosmetic, and the split itself is justified by the page's tip.
4. **REPORT.md was never written**, so the deliverable is incomplete. Only the summary in the agent's return carries the report.

## Score

7.5 / 10. Every diagram step is folded honestly, in order, with real lines, and the end of each step matches the next picture. The finished model reads as the drawing. Points come off for the white flash while two flaps fold together in steps 2 and 3, which the author said they had checked, and for the missing REPORT.md. The owner would likely accept the model once steps 2 and 3 are split (or the engine is fixed) so the flash goes away.
