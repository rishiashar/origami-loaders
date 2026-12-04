# Judge: butterfly (round 2)

Diagram: https://origami.me/butterfly/ (traditional; diagrams by Nick Robinson). 15 steps.
Model: evals/round2/butterfly/butterfly.ts. Pictures: /tmp/fold-work/round2-judge-butterfly/out (beside-1..4, sheet, final) and /strips (strip-19 to strip-25).

Check: 1 problem, so the check fails. `ORDER step 20 "Push the bottom edge up" at 25%: 3 overlap(s) painted back to front`. Size is fine.

## Steps

| # | Diagram | Model | Verdict |
|---|---------|-------|---------|
| 1 | Fold and unfold in half, both ways, white side up | Two crease-and-unfold pairs, white up, both creases show | match |
| 2 | Turn over | ry 180, colour up | match |
| 3 | Fold and unfold both diagonals | Two diagonal creases | match |
| 4 | Fold and unfold the four corners to the centre | Four corner creases, two at a time | match |
| 5 | Turn over | ry 360, white up | match |
| 6 | Fold and unfold each side to the centre line | Creases at x = ±0.5 and y = ±0.5 | match |
| 7 | Collapse: sides to the centre, then top edge down, top corners squashed out (7 and 7(2)) | One collapse: sides in over 0-70%, top from 30%, corners carried out white and squashed. The end matches picture 8 (roof over a two-strip body) | minor difference (overlapping motions, not cupboard then top) |
| 8 | Push the bottom edge up; the bottom corners shift out; result is the hexagon | The end is the hexagon and matches picture 9. Mid-step, the strip is drawn through the corner flaps (check ORDER at 25%). The frames at 14-57% are asymmetric (one corner coloured, the other white at 14%), with spikes below the model at 43% and a dark sheet through the body at 57% | wrong (mid-step paper through paper) |
| 9 | Fold the bottom flaps down along existing creases | Two plain folds, one after the other. Result matches picture 10 (square body, point below, roof above) | match |
| 10 | Mountain fold the top behind | Fold on y = 0, toward -1. Result is the wide inverted triangle with the body square in front, as in picture 11 | match |
| 11 | Fold each top flap in, top corner to the middle of the bottom edge | Two plain folds on (±0.5,0)-(±0.25,-0.75). Result matches picture 12 | match |
| 12 | Fold in half, left over right | Plain fold x = 0. Result matches picture 13: square over a right-hand triangle, tail hanging left | match |
| 13 | Fold the top flap to the left on a free line | Plain fold of the front half on L, measured off the picture. Result matches picture 14 (left wing tilted up, lower wing below, pleat at the body) | match |
| 14 | Turn over | ry 540, plus rz 11.5 to stand the butterfly upright. Matches the outline in picture 15 | match |
| 15 | Fold the top flap to the right (a small valley fold at the body), then spread the wings and lift slightly into 3D | Not in the model. The author says no flat fold works without tearing. This is a plain fold of one flap, and rule 8 does not list it. Only the 3D spread may be left out | missing (the flap fold); the 3D lift is honestly left out |

## Defects

1. **Step 8 passes paper through paper.** For the first third or more of the step, the bottom strip is drawn through the corner flaps, and the check fails on it. The strip also looks wrong: at 14% the two sides differ in colour, at 43% points stick out below the model, and at 57% a dark sheet shows through the body. The author says no rigid motion exists. That proof only holds because the side flap A is held fixed. With A fixed, the vertex at (±0.5, -0.5) is a locked linkage with one degree of freedom. On paper, and in this model's own step 7, the side flap can lift a little and lay back down so the corners can come out. That gives the vertex a second degree of freedom, and the author did not try it. The rule 8 list (outside reverse from a point, sink, crimp, curved paper, inflated or box models) does not include this collapse. So the step had to be folded without paper going through paper, or stopped. It should not have been drawn through the paper and shipped.
2. **Step 15's flap fold is missing.** "Fold the top flap to the right" is a plain fold of a narrow flap over the body. The engine can do plain folds, and paper does this fold flat. The author explains the omission openly but has not shown that the fold is impossible. Because of it, the finished model has no raised body ridge in the middle, which both the finished picture and the photo show.
3. **Step 7 is one overlapping motion, not "sides in, then top down".** The end state is right, so this is a small departure.
4. **The show is a whole-model path (bob and tilt), not wing motion.** It is labelled as the show, so it is not a fake fold. The colour is the engine default, not purple, which is not a defect.

## Final model vs photo

final.png has the right outline. It has two spread upper wings angled up and out, two narrower lower wings with a gap between them, and a seam down the middle. It is seen from the back, as the diagram's last view is. It is flat and lacks the step-15 body fold. In the photo, that fold makes the raised ridge at the centre where the wings meet. The proportions of the wings are close.

## Report vs findings

The report is open about both problems. It overclaims in three places:
- It says step 8 has no rigid motion. That is only shown with the side flap locked.
- It says step 15 cannot be folded without tearing. That is not shown, and it is a plain fold.
- It says steps 1-13 match "at the end of each step". The end states do match, but step 8's motion is visibly broken and asymmetric, which goes beyond "the first third is not exact".

## Score

6 / 10. Thirteen of 15 steps fold correctly and look right beside the diagram, and nothing is swung or rolled. The owner would still reject it: the check fails because paper passes through paper in step 8, and a plain fold the engine can do (step 15) is left out.
