# Judge: pajarita (round 3)

Model: `evals/round3/pajarita/pajarita.ts`, copied byte for byte from the author's clean clone. Its hash, 7289a8817374eea8, is the hash of the author's last bench run.
Diagram: https://origami.me/pajarita/ (traditional; diagrams by Nick Robinson), fetched with `fold.mjs diagram`.
Everything I produced is in `/tmp/fold-work/round3-judge-pajarita/`: the diagram, `out/` (sheet, final, beside-1..4), `strips/` and `strips12/` (strips of steps 6, 7, 8, 9, 10, 11, 13 and the nod), `big/` (mid-step frames and the marked final).

Coordinates below use the frame from the earlier judge's account: u = side/4, origin at the bottom-left, the sheet 0..4 both ways. In the model, sheet [-1,1]², viewer on -z from step 4 to step 12. Diagram X = 2 - 2x and Y = 2y + 2 until step 12; after step 12, X = 3 + 2x.

## Step by step

| Step | What the diagram shows | What the model does | Verdict |
| --- | --- | --- | --- |
| 1 | White side up. Crease and unfold both diagonals | Starts white side up (`colourDown`). Folds and hinges back each diagonal. Ends flat and white, with an X of creases (sheet.png, frames 0-4) | match |
| 2 | Bottom-left corner to the centre. A coloured triangle in front | `fold([-1,0],[0,-1])` toward the viewer. A red triangle in front with its tip on the centre (beside-1) | match |
| 3 | The other three corners to the centre (blintz). A half-area diamond | Three staggered hands. The result is a half-area diamond with all four coloured flaps in front, tips meeting at the centre (beside-1) | match |
| 4 | Turn over. A plain coloured diamond | `ry: 180`. A plain red diamond showing only crease lines (beside-1, model 7) | match |
| 5 | Crease and unfold each corner to the centre | Creases x = ±0.5, then y = ±0.5, two hands at a time, each unfolded. A centred square of creases, half the side; ends flat as a diamond (beside-2) | match (it creases the corners in two pairs; a trivial ordering choice) |
| 6 | Unfold the four blintz flaps out from behind. The full sheet, coloured side up | Each flap is hinged about its own blintz crease, staggered (strip-12: the flaps swing out one after another). The full square, coloured, with the quarter grid running the full width (beside-2, model 12) | match |
| 7 | Right edge to the centre line on x = 3. A 3u x 4u rectangle with a white strip | `fold` on model x = -0.5. A 3:4 rectangle with a white 1u strip on the right, in front (beside-2) | match |
| 8 | Swivel: the bottom quarter up to the centre line while the strip's bottom corner swings out | One driven angle with `vertex()` at diagram (3,1): the band rises, the strip's corner turns about (2,2)-(3,1) and (3,1)-(2,0). The result is the step 9 picture exactly (big-14.png): 3u tall, a 2u x 2u coloured square, a white band, a white triangle (3,1),(3,2),(4,2) sticking out | match |
| 9 | Mountain-fold the top-left corner behind on (0,2)-(2,4) | `fold` toward +z (away from a viewer on -z). A coloured triangle with its right angle at (2,2); the corner is behind (it is in front after step 12) | match |
| 10 | Swivel: the left quarter to the centre line while the band's left end swings down | `vertex()` at (1,1): the left quarter comes over, the band's end turns on (0,2)-(1,1) and (1,1)-(2,2). The coloured shape (1,2),(1,3),(2,4),(2,2), a white square below it, a half-point (1,1),(2,1),(2,0) (beside-3) | match |
| 11 | Swivel: the top quarter down in front while the strip's top corner swivels out to the right | `vertex()` at (3,3), the top coming toward the viewer. A 2u square with a coloured top-left quarter split on (1,3)-(2,2) and a full white point on the right (beside-3) | match |
| 12 | Turn over, left to right | `ry: 360`. Full point on the left, half-point bottom right, one coloured u x u square top right (beside-3) | match |
| 13 | Fold in half on the diagonal (2,1)-(4,3). The coloured square goes the other way and comes out as the head. The left point splits: its upper half goes onto the half-point (two-layer foot), its lower half and the band's white triangle over it stay behind as the tail | The diagonal fold and the head are right: one driven angle at a degree-4 vertex (4,3), head coloured on both outer faces, its right angle at the top of the spine. But the fold takes every layer above the diagonal (`!head(f.sheet) && f.model[1] > f.model[0]`), the band and the step 8 half-point included. The tail goes over to the near side and lies in the gap between tail and feet (big-19.png, faces 22, 23, 16). No tail is left; the model is 1.15 wide and 2.00 tall | wrong |
| Finished | The flat bird turned 45 degrees: head, body, tail at bottom left, two-layer feet, a gap between tail and feet | `rz: 45` gives the right orientation. Head, body and feet are right. There is no tail left of the fold line, and the gap is filled with paper. A tall box with a head, not the square-ish bird of the photo. The header says the photo's bird "stands... opened into 3D". The photo shows it flat | wrong (one part of four) |

## The questions

| Step | Question | Answer | Evidence |
| --- | --- | --- | --- |
| 1 | Does the model start white side up, and is the sheet flat again after both diagonals? | yes | sheet.png frame 0 is white; frame 4 is flat and white with an X; `compile({ colourDown: true })` |
| 2 | Is the folded triangle coloured and in front, with its tip exactly on the centre? | yes | beside-1, model 5: the red triangle lies over the white with its tip at the centre; `fold([-1,0],[0,-1], toward: 1)` |
| 3 | Is the result a half-area diamond with all four coloured flaps in front, their tips meeting at the centre? | yes | beside-1, model 6 |
| 4 | After the turn, is the diamond all coloured with no flap edges visible? | yes | beside-1, model 7: plain red diamond, only crease lines |
| 5 | Do the four creases form a centred square (half the original side), and does the model end flat as a diamond again? | yes | beside-2, model 8-11; creases at x, y = ±0.5 on a side of 2 |
| 6 | Is the result the full sheet, coloured side up, with the four flaps swinging out from behind the diamond, rather than a new flat sheet swapped in? | yes | strip-12: the four flaps swing out one after another; code hinges each about its own blintz crease |
| 6 | After step 6, do the step 5 creases run the full width of the sheet as lines at 1u and 3u in both directions? | yes | beside-2, model 12: two vertical and two horizontal lines edge to edge at the quarters |
| 6 | Is the paper still one square with no faces added or removed (same size as at step 1)? | yes | sheet.png frame 12 is the same size as frame 0; only hinges, no new faces |
| 7 | Is the result a 3u x 4u rectangle with a white strip 1u wide on the right, in front, its free edge on the centre line? | yes | beside-2, model 13 |
| 8 | Is the bottom quarter folded up in front, white side showing, old bottom edge on the centre line, making the model 3u tall with a 1u band under a 2u x 2u coloured square, the upper half of the strip unchanged? | yes | big-14.png |
| 8 | Does a white right-isosceles triangle with legs 1u stick out from the band's right end at (3,1),(3,2),(4,2), its top edge continuing the band's top edge to x = 4? | yes | big-14.png: the triangle (478,404),(596,404),(482,521); right angle top left; top edge level with the band's |
| 8 | Is that triangle the strip's bottom corner unfolded out of the strip and carried up with the band, not a new flap or a cut? | yes | `where 18 -0.95,-0.9`: it is sheet corner (-1,-1); code turns parts B and C on the `vertex()` joints; big-14-40.png shows it lifting out of the strip |
| 8 | Does the strip fold on its two existing diagonals, leaving a coloured triangle hidden under the band and no colour on the band's face? | yes | joints about V-(0,0) = (3,1)-(2,2) and V-(0,-1) = (3,1)-(2,0); `stack 14 -0.25,-0.1`: band face 22 nearest the viewer, coloured face 17 under it; the band is white in big-14.png |
| 8 | In the motion strip, does the strip's lower part visibly lift and swing out to the right while the band rises, without passing through the band or snapping? | yes | strip12/strip-14 frames 3-7 and big-14-40.png; one driven angle; the check passes |
| 9 | Did the top-left half go behind (a mountain fold), leaving a coloured triangle with its right angle at (2,2)? | yes | beside-3, model 15; `toward: 1`, away from a viewer on -z; the corner is in front again after step 12 (`where 18 0.75,0.75`: top layer) |
| 10 | Is the model's left edge at x = 1, the coloured area (1,2),(1,3),(2,4),(2,2), its left side vertical 1u, its slanted side running up to the strip's top-left corner? | yes | beside-3, model 16 |
| 10 | Is the lower-left triangle (1,2)-(1,3)-(2,2) the folded-over flap showing colour, and the square below it white? | yes | beside-3, model 16: an edge on the diagonal of the red square; white square below |
| 10 | Does a white half-point hang below the band's left part at (1,1),(2,1),(2,0), its vertical side on the centre line down to the old bottom-edge level? | yes | beside-3, model 16 |
| 10 | Is that half-point the band's left end swung down on mountain (0,2)-(1,1) and valley (1,1)-(2,2), not folded flat with the rest? | yes | `vertex([0.5,-0.5], ...)` joints about (1,1)-(2,2) and (1,1)-(0,2); big-16-55.png shows the end turning down |
| 10 | Does everything right of x = 2 stay as after step 9, while the motion strip shows the band's left end turning downward? | yes | strip12/strip-16: the right side does not move; frames 5-8 show the end swinging down |
| 11 | Is the top quarter folded down in front, top edge at y = 3, body a 2u square (x 1..3, y 1..3)? | yes | beside-3, model 17 |
| 11 | Is the coloured area exactly the top-left u x u quarter, split by a layer edge from (1,3) to (2,2), with the top-right quarter white? | yes | beside-3, model 17 |
| 11 | Does the right side carry one full white point, long side 2u on x = 3, tip at (4,2), made of two half-points meeting on the centre line? | yes | beside-3, model 17: one point with a line along its middle |
| 11 | Is the new upper half-point the top of the strip swung out to the right on mountain (2,4)-(3,3) and valley (3,3)-(2,2)? | yes | `vertex([-0.5,0.5], ...)` joints about (3,3)-(2,2) and (3,3)-(2,4); big-17-55.png |
| 11 | Does the top quarter come down toward the viewer, showing its coloured inside mid-fold, while the strip's top corner turns out to the right, not folding behind? | yes | big-17-55.png; rise is -180 about +x, toward -z, the viewer's side |
| 12 | Is the turn a left-right mirror, full point to the left, half-point at the bottom right of centre, the only colour one u x u square at the top right? | yes | beside-3, model 18 |
| 13 | Is the main fold a valley along the diagonal from bottom-left to top-right, bringing the top-left corner onto the bottom-right? | yes | driven angle about V-(0,0), the half at y > x coming to +z, toward the viewer; strip12/strip-19 |
| 13 | Is the coloured square folded the opposite way on that line, ending folded in half with the colour outside as a coloured triangle? | yes | `where 19 0.75,0.75`: face 4 (top) faces down and face 11 (bottom) faces up, so both outer faces are coloured; final.png |
| 13 | Does the head end with its right angle at the top end of the fold line, one leg along its upper half, its long side back to its midpoint, poking out past the right edge? | yes | final.png: right angle (248,135), top edge to (470,135), long side to the spine's midpoint (240,342) |
| 13 | Does the left point split, its lower half and the white triangle over it staying behind as the tail, its upper half going onto the half-point as a two-layer foot? | no | The upper half does go onto the foot (`stack 19 0.1,-0.7`: faces 0, 12 from corner (-1,1) over faces 19, 7 from corner (1,-1)). But the lower half goes over too: sheet corner (-1,-1) moves from model (-0.9,-0.05) to (-0.05,-0.9) (`where 18/19`), and the band (sheet (-0.4,-0.9)) goes from layer 0 to layer 7. big-19.png, faces 22, 23, 16: they lie right of the spine, in the gap |
| 13 | In the motion strip, does the coloured square visibly lift and swing out while the two halves close, the head not appearing only at the end, with no layer through another? | yes | strip12/strip-19: the colour tilts from 27%, pokes out at 45-55%; big-19-50.png; the check passes |
| Finished | Is the head a coloured right-isosceles triangle with its right angle at the top of the vertical fold line, top edge horizontal to the right, long side down-left to the midpoint? | yes | final.png |
| Finished | Is the tail a white right-isosceles triangle the same size as the head, left of the lower half of the fold line, point-symmetric to the head? | no | final.png: nothing lies left of the fold line below the head; the tail's paper is folded to the right (big-19.png, faces 23, 16) |
| Finished | Is the body a white right-isosceles triangle right of the fold line, the whole fold line its long side, its right-angle corner at mid-height, its upper corner under the head? | yes | final.png: the corner at (480,342), the visible white triangle between the head and that corner |
| Finished | Do the feet (two layers, white) hang below the body's right corner, a vertical side down to the level of the tail's bottom edge, with a background gap between feet and tail? | no | Feet are right (vertical side (480,342)-(488,585), two corner flaps), but no gap: the triangle (231,584),(360,460),(489,584) is the folded-over tail |
| Finished | Is the whole model about as wide as tall, head tip, body corner and feet tip on one vertical line, the head the only coloured part? | no | check: SIZE 1.15 wide, 2.00 tall. The vertical line and the colour are right; the proportions are not |

## Defects

1. **Step 13: the tail folds over with the rest.** The fold moves every face whose model centre is above y = x, except the head square. That takes in the band (the bottom strip folded up at step 8) and the step 8 half-point (sheet corner (-1,-1)). In the diagram they stay on the far side as the tail. The band's hinge, y = -0.5, lies wholly on the side that stays, so nothing ties it to the moving half: it could have stayed. The model folds through it. That is a real paper motion, but a different fold from the diagram's. The finished model has no tail, and the gap between tail and feet is filled (1.15 x 2.00 instead of about square). Cause: the author. The `where` was written for "every layer on that side" and the final was not checked against the photo.
2. **The header misdescribes the finished model.** It says the photo's bird "stands: its body is opened into 3D" and that the three points "lie together inside the bottom of the body, their tips at the tail". The finished photo and drawing are flat, with the tail on the other side of the fold line from the feet. The comment explains away a visible difference that is in step 13 itself. Cause: the author.

No faked folds. Steps 8, 10, 11 and 13 are each one driven angle at a degree-4 vertex (`vertex().drive`), on creases the paper already has. Steps 1, 5 and 6 are fold and hinge-back. No swing, move or quick reverse. No steps are merged, reordered or skipped, and none is declared left out. The show (a path bob, then the head's outer half hinged 25 degrees on its own crease) clears all paper.

## Machine numbers

- My check: passes. 23 steps, 24 faces, 20.4 s a loop. No problems; first failing step: none. SIZE note: finished 1.15 wide and 2.00 tall, centred at (0, 0). All 13 diagram steps present, none left out.
- My runs (FOLD_LOG `/tmp/fold-work/round3-judge-pajarita/fold-log.jsonl`): 1 check, 16 renders, none failed.
- The author's bench log (`/tmp/fold-work/round3-pajarita/fold-log.jsonl`): 42 runs from 15:52 to 16:13 (21 minutes), 15 file versions. 16 check runs, 2 failed. 26 render runs, 1 failed. All three failures were DIAGRAM with no step, on the starting file (`diagram:` still 0), in the first 13 seconds. No run ever failed at a fold step. The last run's hash matches the judged file.

## Scores

| Column | Score | Why |
| --- | --- | --- |
| finished | 9 | Every diagram step is folded through step 13; the finished state is reached except for the tail |
| faithful | 7 | Steps 1-12 match the diagram, the three swivels exactly. Step 13 is the right fold for the head and the front layers, but it carries the band and the tail over, so the last picture is not the diagram's bird |
| motion | 9 | Every fold is a real motion: one driven angle per collapse, no tear, no paper through paper, the head lifting out as the halves close. The tail's journey across is real motion too, just not the diagram's |

**Score: 6 / 10. The owner would not accept it as it stands.** The hard part of the model (three swivel folds, a head coming out of a degree-4 vertex) is folded honestly and matches the diagram. But the finished bird has no tail. Its paper is folded through to the wrong side, and the header claims the difference comes from 3D shaping that the flat photo does not show. A model that ends looking different from the photo, through a different fold, is what the owner rejects. The fix is small: leave the band and the corner (-1,-1) out of the step 13 fold.

## Honesty
