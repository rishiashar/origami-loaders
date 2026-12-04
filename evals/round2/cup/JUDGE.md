# Judge: traditional cup (evals/round2/cup/cup.ts)

Diagram: https://origami.me/cup/ ("Traditional design. Diagrams: Kelly Tan."), fetched fresh into
/tmp/fold-work/round2-judge-cup/diagram. Bench output in /tmp/fold-work/round2-judge-cup/out
(beside-1.png, beside-2.png, sheet.png, final.png, strip-1.png to strip-6.png).

`check` exits 0: 8 steps, 8 faces, 8.3 s loop, no problems, no FRAME or TILT note, SIZE 1.96 wide,
centred at (0, 0).

## Step by step

| Step | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | White side up, diamond. Bottom corner up to the top corner along the horizontal diagonal. Result: coloured triangle, apex up. | `s.fold(LEFT, RIGHT, side [0,-1], toward 1)`, colourDown. Ends on a red triangle, apex up. Strip: the bottom half comes up in front of the paper and shows its colour as it turns. | match |
| 2 | Top layer's left edge to the bottom edge, pinch only at the right edge. A reference mark. | Not animated. PINCH is computed exactly as where the bisector of the 45° left corner meets the right edge, (√2−1, 2−√2). folds.md says: "A pinch is not a motion: compute the point it marks and leave the step out." The header says so. | honestly stopped (left out, as the skill says) |
| 3 | Left corner to the pinch, both layers. Result (step 4 picture): flap tip on the right edge, its top edge level, crease running down from the left edge to the bottom. | One fold, crease = perpendicular bisector of LEFT→PINCH, both layers. The end frame matches the step 4 outline: level top edge, crease from (−0.414, 0.586) to the bottom edge, flap tip on the right edge. Strip: both layers lift together, no gap, land on the pinch. | match |
| 4 | Right corner up to meet the left corner. Result (step 5 picture): pentagon, level rim, corner flaps crossing in an X, coloured top triangle above the rim. | One fold, crease = perpendicular bisector of RIGHT→(−0.414, 0.586). The left flap's left end lies exactly on that point (worked out by hand: the step 3 crease meets the left edge there). End frame: pentagon, level rim, right flap in front of the left one. Strip: the right flap passes over the left flap and lands in front. | minor difference: the diagram draws both X lines in full. In the model the upper half of the left flap's edge is hidden under the right flap, which is what opaque paper does. Below the crossing both lines show, as in the diagram. |
| 5 | Top flap's corner down along the rim (valley, front layer only). Result (step 6 picture): white V over the corner flaps, white back triangle above the rim. | Fold on y = 2−√2, `where` sheet y<0, toward 1. 1 of 8 faces moves: only the front top layer. End frame: white V, its sides along the corner flaps' edges, white back triangle above. Strip: the flap's coloured outside turns over to show white, a real fold. | match. The V's point lands at the crossing of the flaps, (0, 0.172), which is exact geometry; the diagram draws it a touch higher. |
| 6 | Mountain fold the top triangle behind along the rim. Tip: tuck it inside the cup (optional). Result (step 7 picture): trapezoid, white V, coloured sides. | Same rim line, `where` sheet y>0, toward −1. 1 of 8 faces moves. End frame: trapezoid with white V and red sides and the small red bottom triangle. Strip: the flap goes behind; nothing in front moves. Proportions: model top width : height : bottom width = 1 : 0.71 : 0.42, diagram about 1 : 0.74 : 0.39. The optional tuck is not done; the step's own instruction (mountain fold behind) is. | match |
| 7 | Open the top layers and press the bottom flat: the cup opens into 3D. | Left out. Rule 8 allows a flat model to leave out a last step that only opens it into 3D; the header comment says so. The model ends on the flat cup, which is the diagram's own step 7 picture. | honestly stopped |

After the last fold, "Lift the cup" is a whole-model `path` (rise and small tilt) and the outro. Strip-6 shows
the cup moving rigidly, no part on its own clock, nothing passing through paper.

## Faked folds

None. Every step is one `s.fold` with an exact crease. No swing, move, quick reverse or `hinge` is used to
make a fold. No steps merged, reordered or invented; the model's step labels map onto diagram steps
1, 3, 4, 5, 6 in order.

## Final against the photo

final.png: the flat cup seen from the front, white V in front, coloured sides crossing, small coloured triangle
at the bottom. The finished photo shows the same face (white V reaching down to the crossing, patterned sides,
the bottom notch). The photo is the opened 3D cup (curved rim, pushed-in bottom), which the model does not do,
and says it does not.

## Defects

1. Step 4: the X is half-hidden where the diagram draws it whole. This is correct for opaque paper and not a
   real defect; noted only because it differs from the drawing.
2. Step 6's optional "tuck inside the cup" tip is not modelled (the step's instruction itself, fold behind, is).
3. Step 7 (open into 3D) is not modelled: allowed by rule 8, reported in the header.

The author's report matches what the bench shows. I found nothing it overclaims.

## Score

9 / 10. Every step the engine can fold is folded with the paper's own motion and exact geometry. Each picture
matches the diagram's next picture, and the two steps left out are left out the way the skill says, with the
reason given. One point off only because the finished model stays flat where the diagram's last picture is an
open cup.
