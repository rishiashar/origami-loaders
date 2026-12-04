# Judge: Christmas tree (round 1)

Source: https://origami.me/christmas-tree/ ("Traditional design. Diagrams: Jimena Candia."), 8 steps, plus the
photo of the finished model. I fetched the page and all eight diagrams myself (in /tmp/fold-work/round1-judge-christmas-tree/).

Bench: `check` passes with no problems (12 engine steps, 24 faces, SIZE 1.41 x 1.93). I rendered the sheet and final.png,
large frames at the end of steps 5, 6 and 7, and strips of every fold step, the turn-over and the sway.

## Step by step

| Step | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | White side up; fold the top-left corner to the bottom-right along the diagonal, then unfold | Square shown turned so the crease runs bottom-left to top-right; the top-left half folds over as a real fold, then unfolds with a hinge back to flat. The crease stays | match |
| 2 | Rotate 45° so the crease is vertical, corner at the top | View turns to a diamond with a vertical crease. The text says clockwise, but going from diagram 1's crease to diagram 2's needs counter-clockwise, and the model follows the pictures. The header says so | minor difference (disclosed) |
| 3 | Kite: both top edges to the centre line | Two real folds on lines from the top corner through (±K, 0), K = tan 22.5°. The result is a coloured kite over a white bottom diamond, with the wide corners at the right height (0.70 down), as diagram 4 draws. The two flaps fold one after the other (`at`), not at the same time | match |
| 4 | Bottom corner up to the top corner along the horizontal diagonal | One real fold of all layers along y = 0. It gives a coloured pentagon, as diagram 5 draws | match |
| 5 | The top edges of the front flap to the centre again | The same two lines, and only the front flap's shoulders have paper outside them. The result (frame big-6) is a triangle with white shoulders on top and coloured triangles below, and the lines from the outer corners to the centre, just as in diagram 6. The thin coloured centre strip in the diagram is missing because the folds are exact | minor difference |
| 6 | The top corner of the front flap folds down on the line given by the reference dots | A real fold at y = H = 0.2426, worked out from the dots. I measured 0.235 on diagram 6 and 0.239 on diagram 7. `where` limits it to the step-4 flap, so the kite stays. In frame big-7 the paper layers come out right: there is a coloured band from H down to about 0.07 (the kite flap pieces inside the flap, now showing their coloured side), white below it, and the corner triangles stay coloured. This is the same layering as diagram 7, which I checked by working it out layer by layer | match |
| 7 | The hanging tip folds up so it meets the bottom edge of the tree | A real fold at TRUNK = (2H-1)/2 = -0.257. I measured -0.259 on the diagram. The tip lands on y = 0, and the trunk is a trapezoid with the up-pointing tip triangle, as diagram 8 draws. The diagram's thin green strip in the tip is again missing because the folds are exact | minor difference |
| 8 | Turn over | A real ry 180 turn, shown with an arc. The back shows a plain coloured triangle and a white trapezoid trunk with a centre crease | match |

The model adds a sway and an outro after step 8. Both are pose-only "show" steps (`path` / `pose`) that move the whole model, and none of them stands in for a fold.

## Fakes

None found. Every fold step uses `s.fold`, and the unfold uses a hinge on the step-1 crease. Nothing uses swing, move or the quick reverse on a part, nothing runs on its own clock, and no step is merged, reordered or skipped. Every fold line has a reason: K is exact, H comes from the step-6 reference dots, and TRUNK comes from the step-7 text. Each was measured on the diagrams as a check.

## Final vs the photo

final.png has a coloured triangle on top of a white trapezoid trunk that widens upward, with a centre crease. This is the photo. The proportions are slightly off. The model keeps the rx -20 tilt from the start, so with perspective the tree looks squatter (about 0.95 wide per unit of height, against 0.86 in diagram 8) and the trunk looks a little long (0.30 of the tree's height on screen, against about 0.26 in the diagram and the photo). The geometry itself is right (the trunk is 0.257 of the tree's height in model units). This is a view problem, not a folding problem.

## Defects

1. **REPORT.md does not exist.** The author's summary says it is at evals/round1/christmas-tree/REPORT.md, but the directory holds only christmas-tree.ts. This is a false claim about what was delivered. The model's header comment carries most of what a report would say.
2. Minor: the final view is still tilted (rx -20), which squashes the tree and makes the trunk look longer than in the photo. The code works around the tilt by moving the model up (the `+ 0.11` in TY) instead of removing it.
3. Minor, disclosed: there is no centre strip where the diagrams draw the flaps falling just short of the centre line (steps 5 and 7). Folding exactly is defensible.
4. Minor, disclosed: step 2 turns counter-clockwise, against the text, because the pictures require it.
5. Cosmetic: in step 3 the two kite flaps fold one after the other, where the diagram shows them as a pair. Each is still a real fold.

## Score

**8.5 / 10.** All 8 diagram steps are folded as real folds, in order, on exact lines, and the paper layering matches the diagrams down to the coloured band in diagram 7. The finished shape matches the photo. Points come off for the missing REPORT.md that the summary says exists, and for the tilted final view that distorts the proportions a little.
