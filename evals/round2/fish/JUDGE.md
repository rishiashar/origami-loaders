# Judge: traditional fish (evals/round2/fish/fish.ts)

Diagram: https://origami.me/fish/ (traditional design, diagrams by Kelly Tan), fetched fresh into
/tmp/fold-work/round2-judge-fish/diagram. Bench output: /tmp/fold-work/round2-judge-fish/out
(beside-1.png, beside-2.png, sheet.png, final.png, strip-1..9.png).

`check` passes: 12 steps, 13 faces, 11.8 s, no notes. SIZE 2.13 x 1.67, centred at (0.01, -0.02).

## Step by step

| Step | Diagram shows | Model does | Verdict |
|---|---|---|---|
| 1 Fold in half diagonally | White side up diamond, top corner valley-folded down onto bottom; result a coloured triangle point down | `fold` on y=0, top half toward viewer; coloured triangle point down (strip-1) | match |
| 2 Fold the corner up (no reference) | Top layer's bottom corner folded up on a horizontal line about 0.4 of the height down; result: white triangle above the top edge, coloured wings, white back layer below | Valley on y=-0.40, top layer only (`sheet y>0`). Result: white point above the edge, coloured wings, white lower triangle | match |
| 3 Fold the left edge to the step-2 fold | Back layer's lower-left edge folded up onto the step-2 line; result: coloured triangle with a vertical right edge, white sliver to its right | Exact angle bisector from A, back layer only. Coloured triangle with vertical right edge at x≈0.25, white to its right; strip-3 shows a clean single-flap fold | match |
| 4 Fold the flap back down | That coloured flap folded back down on a parallel line (a pleat); result: white flap hanging down-left, a coloured strip edge showing above it and a small coloured end at the right | Parallel line 0.20 from A on the flap only. White pleat flap hangs down-left, thin coloured strip above it, small coloured end at the right. The flap tip sits about level with the body's bottom corner, where diagram 5 draws it a little lower | minor difference |
| 5 Fold the flap to the right (no reference) | Left wing and all layers left of a near-vertical slanted line folded over; result (diagram 6): coloured tail standing up and to the left | Valley on a measured slanted line, all layers on that side (no `where`, so nothing is left behind). Strip-5: the packet turns over as one, no paper passes through, the tail ends standing up-left and coloured | match |
| 6 Fold the flap to the left (no reference) | Upper part of the tail folded back down-left; result (diagram 7): tail tip pointing down-left | Valley on a measured line, tail packet only. Strip-6 clean; tip ends pointing down-left, as diagram 7 | match |
| 7 Flip the model around | Turn over; result (diagram 8): all coloured, dorsal point on top, tail fin at right, lower fin below | `pose ry 180`, a turn-over (not a fold, so a pose turn is correct). Strip-7: whole model turns; result all coloured, dorsal point on top, tail at right, pleat fin below | match |
| 8 Fold down the head | Top-left corner valley-folded down onto the bottom corner, line at 45°; result: head triangle with a near-vertical edge, leftmost point, dorsal and lower fins showing | Exact corner-onto-corner line x+y=C.x, toward viewer. Strip-8 clean. Final: head triangle with near-vertical edge about 30% in from the nose (diagram ~30%), dorsal point above, lower fin below, tail at right | match |

The model's show steps (Flick the tail, Swim, Swim away) come after step 8 and are not in the diagram. The tail flick is a `hinge` about the tail's own step-5 crease with `ease: 'breathe'`, which is how the skill says a show move should be built. It is not a fake fold. It is barely visible in strip-9.

## Faked folds and structure

- No `swing`, `move` or quick reverse anywhere. Every diagram step is one `s.fold` or a turn-over pose, in the diagram's order. No steps are merged, skipped or reordered, and none is invented.
- No parts run on separate clocks. Each step moves one packet about one line.
- Selectors use `f.sheet` (steps 2 and 3) or `within(...)` of an earlier fold's result (steps 4 and 6), as the skill asks.
- Step 5 folds every layer on that side of the line, which is right for "fold the flap" across a multi-layer packet. Nothing tears: the check passes and strip-5 shows no layer left behind.

## Final against the photo

final.png and finished-photo.jpg have the same outline: square-ish body with a top edge, a head triangle on the left set off by a near-vertical edge, a small dorsal point above the back, the pleat fin poking out below, and a tail fin angled down at the right. The model has no eye, which the page calls optional ("You can draw an eye"). The tilt is the house look.

## Defects

1. Minor: the step-4 pleat sits a little high. Its tip is about level with the body's bottom corner, where diagram 5 draws it a little below. This comes from the measured PLEAT/FLAP_Y constants, which the diagram leaves to the folder, so it is within tolerance.
2. Minor, show only: the tail flick is so foreshortened that it can hardly be seen (strip-9). This does not affect the fold.
3. Report: accurate. It claims 8 of 8 steps folded with no engine limits, and the pictures bear that out. "Each step's render matches the diagram's next picture" is slightly generous on step 4 (defect 1), but not misleading.

## Score

9 / 10. All eight diagram steps are folded as real folds in order. Each result matches the next diagram picture, and the finished model matches the photo. The only differences are small measured proportions on steps that have no reference point.
