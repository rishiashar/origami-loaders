# Judge: fortune teller (round 2)

Model: `evals/round2/fortune-teller/fortune-teller.ts`
Diagram: https://origami.me/fortune-teller/ (11 steps; "Traditional design" on the page's own credit)
Bench: `check` passes, exit 0, 19 engine steps, SIZE 2.20 x 1.00, no FRAME note. Rendered beside-1/2/3, sheet, final, and strips of engine steps 5, 6, 7, 10, 12, 14, 16 and 17. I looked at every frame.

## Step by step

| Step | Diagram | Model | Verdict |
|---|---|---|---|
| 1 | White side up. Fold in half on one diagonal and unfold. The filled arrowhead says the bottom-left corner goes up to the top-right. | Valley fold on the same diagonal, then the documented hinge unfold. It folds the top-right corner down onto the bottom-left. | Minor difference: the opposite corner moves. The crease and the result are the same. |
| 2 | Fold on the other diagonal and unfold. The bottom-right corner goes up to the top-left. | The same diagonal and the same unfold, but the top-left corner comes down to the bottom-right. | Minor difference: the corner is reversed, as in step 1. The result is the same. |
| 3 | Fold all four corners to the centre. The result is a diamond with the colour out. | Four exact folds through the edge midpoints, done as two hands in staggered pairs. The strip is clean: each corner lifts and lands on the centre with no overlap or passing through paper. The result is a coloured diamond with the step 1 and 2 creases and the flap edges. | Match |
| 4 | Turn over. The result is a diamond divided into four squares. | `ry 180`. The result is a diamond in four squares. | Match |
| 5 | Write the fortunes. | Left out, and the model says so. Nothing is folded. | Minor difference: writing only, no fold. |
| 6 | Fold the four corners to the centre again, through every layer. The result is a square with eight triangles. | Four exact folds (x and y = ±0.5) toward the viewer, in staggered pairs. The strip is clean. The result is a square with both diagonals and both middle lines. | Match |
| 7 | Write the numbers, then turn over. The result is four squares. | Turn over only, no numbers. The result is a square with the four-square lines and the diagonals. | Match (the writing is not drawn) |
| 8 | Draw pictures, then turn over. The result is the triangles side. | Turn over only. The result is the triangles side. | Match (the writing is not drawn) |
| 9 | Crease in half on both diagonals and down the middle, then unfold. The arrows show bottom-right to top-left, top-right to bottom-left, and the right half onto the left. Photo 9 shows the pictures outside, so these are valleys from the numbers side. | Three folds and three hinge unfolds. Each moves the part the arrow names: the strips show triangles TL-TR-BL, then TL-BL-BR, then the left half. Each is a valley toward the viewer, and each unfolds flat. | Match |
| 10 | Fold in half horizontally, bottom up. The result is a 2:1 rectangle with the pictures out and the diagonals in a V meeting at the bottom middle. | One valley fold through the whole stack. The strip is clean: the bottom half comes toward the viewer and lands on top. The result is a 2.2 x 1 rectangle with a V meeting at the bottom middle, matching the step 11 drawing and photo 10. | Match |
| 11 | Lift the flaps and slide the fingers in. The model opens into its 3D four-pointed shape. | Not folded. The header comment and the report both say this is rule 8 (opening into 3D). The model ends flat, as in the step 11 drawing, then does a small pose rock as its show. | Honestly stopped |

## Code read for fakes

- No `swing`, `move`, `rot` or `reverse` is used to make a fold. Every fold is `s.fold`. Every unfold is `s.attach(moved, s.hinge(same line, same side, opposite toward, 180))`, the "Fold and unfold" recipe in `skills/fold/reference/folds.md`.
- In steps 3 and 6, four corners share one engine step on overlapping `at` windows. Each corner is still its own real fold, and the strips show no collision. This matches "fold all four corners" in a single diagram step.
- The show (`rock`) is a pose path on the whole model. It is not presented as a fold, and the comment says it is not an opening.
- No steps are merged, reordered or skipped, apart from step 5 and the writing parts of steps 7 and 8, which fold nothing.

## Final versus the photo

`final.png` is the flat folded-in-half rectangle. The photo shows the opened 3D fortune teller, so it does not match. That gap is the honest stop at step 11, and the rules allow a flat model to leave out a last step that only opens it into 3D. The final does match the step 11 drawing and photo 10: two squares side by side, closed edge at the bottom.

## Defects

1. Steps 1 and 2: the corner that moves is the opposite of the one the arrows name. The crease and the result are identical, so only the motion differs. Minor.
2. None of the writing or pictures from steps 5, 7 and 8 is drawn. Because of that, the picture can't show which side (numbers or pictures) faces out after step 10. The code and the strip direction are right (valley toward the viewer on the numbers side, so the pictures end up outside, as in photo 10). Minor, and stated.
3. It ends flat with no working show, because of the step 11 engine limit. This is stated honestly and is not a fake.

The report is accurate. It does not claim the finished photo is matched. Its one overstatement is "each one matches its picture" for steps 1 and 2, where the corner moves the other way.

## Score

8.5 / 10. Every foldable step is folded with real motions, in order, and the results match the diagram's pictures. The 3D opening is honestly left out under rule 8. The deductions are for the reversed corners in steps 1 and 2 and for a model that ends flat rather than as the finished fortune teller.
