# Judge: goldfish (evals/round2/goldfish/goldfish.ts)

Diagram: https://origami.me/goldfish/ (traditional; diagrams by Nick Robinson), 14 steps plus the finished picture.
Fetched afresh into /tmp/fold-work/round2-judge-goldfish/diagram. Bench output in /tmp/fold-work/round2-judge-goldfish/out
(beside-1..4.png, sheet.png, final.png), strips in strip4/, strip5/, strip13/ and strip14/, and big frames of the collapse at 40% and 55%.

`node scripts/fold.mjs check` exits 0. It finds no TEAR, ORDER, CANCEL, THROUGH, IDLE or TILT. SIZE is 2.15 x 2.02, centred.

## Step by step

| Step | Diagram shows | Model does | Verdict |
|---|---|---|---|
| 1 | Fold the vertical diagonal and unfold, white side up | `s.fold` on x=0, then a hinge back. A white diamond with the crease showing | match |
| 2 | Top corner down to the bottom corner: a coloured triangle | `s.fold` y=0, valley. A coloured triangle pointing down | match |
| 3 | Left and right corners to the bottom corner: a diamond | Two real valley folds on the 45° lines, staggered with `at`. The strip shows each landing cleanly. The result is a coloured diamond | match |
| 4 | Bottom corners of the top flaps up to the top corner | `s.fold` y=-0.5, limited to the flaps. The strip shows the flaps rising, and the horizontal crease shows. Diamond | match |
| 5 | Left flap's top corner out to the left so its edge turns level | A valley from C at 22.5°, on the corner flap only. The left fin sticks out with a level top edge | match |
| 6 | The same on the right | Mirror of 5. Both fins stand out as in diagram 7 | match |
| 7 | Bottom corner of the top layer up on a line with no reference point | Valley at y=-0.62 (measured off the diagram), front layer only. A white triangle with its tip at the fins' meeting point and coloured strips along the lower edges, as in diagram 8 | match |
| 8 | Top two layers up on the centre line | Valley y=-0.5 on the front. A white band, with the white triangle's tip showing above it under the fins, as in diagram 9 | match |
| 9 | Turn over | A pose turn (ry 180). A coloured diamond with the fin tips peeking out, as in diagram 10 | match |
| 10 | Bottom corner up to the top, then turn back over | A valley (toward -1 while turned), then a pose turn back. The result is the triangle with a white band and fins, as in diagram 11 | match |
| 11 | Open the pocket, spread the layers and fold in half, collapsing into a square | A four-panel collapse about creases meeting at T, all driven from one angle (`s.rot` with closed-form coupling, BL carried on BR). The strip and big frames show the tube opening, the front folding behind and the back swinging round, with nothing torn or passing through. It lands as a square on its corner with an upright diagonal: white band on the lower left, coloured stripes beside the diagonal, white right half. The fin pokes across the diagonal into the white half. Diagram 12 does not draw that, but photo 12 (mirrored) and the finished picture show it, and the header says so | minor difference |
| 12 | Cut only the top layer with scissors, from the bottom corner two-thirds up | Not modelled. The engine has no cut: nothing in src, skills or the bench splits paper into separate pieces, and separating a crease reports TEAR. The model stops here and says why, in the header and the report | honestly stopped |
| 13 | Fold the right corner in, crease, unfold (prepares 14) | Not modelled. On its own the engine could make this fold, but it comes after the stop and only serves step 14 | honestly stopped |
| 14 | Unwrap the cut layer to the back on both sides to make the tail | Not modelled. It needs the cut from step 12 | honestly stopped |

## Code read for fakes

- Every fold in steps 1 to 10 is an `s.fold` along the diagram's line, or a `pose` turn for a turn-over. The model never uses a swing, a move or `reverse()` to make a fold.
- Step 11 uses `s.rot`/`s.attach`, but as a true rigid collapse. It splits along the centre crease first, then FL, BR and BL hang off one clock: β is derived from α, and γ from both (angleAbout). The parts do not each run on their own clock, and the check confirms no crease opens.
- The steps keep the diagram's order. None is merged or skipped before the stop. The step-1 unfold is a separate engine step, which is fine.
- The show is a sway on the pose, a path that returns to rest. It is not a fold and passes through nothing (strip 14).

## Defects

1. **The model is not a fish (expected, engine limit).** It ends on the step-11 square, so final.png looks nothing like the finished photo. Steps 12 to 14 are missing because the engine cannot cut. This is the honest stop rule 8 asks for. Rule 8's list does not name cutting, but cutting is not folding and the engine has no call for it. The report says this plainly.
2. **Step 11's fin position departs from diagram 12's drawing.** The fin (the eye) lies across the diagonal into the white half. That follows the real paper (photo 12, mirrored) and the finished picture, and the header says so. It is minor.
3. **Step 13 could have been folded as a crease before stopping.** I do not count this against the model: the rule says to stop at the first step the engine cannot do, and step 13 follows it.
4. **Colour.** The renderer's theme is red and the diagram is orange. This is the theme, not a model defect.

## Final versus photo

Not reached. final.png is the flat square from the step before the cut. The photo shows the fish with its tail unwrapped.

## Score

7/10. Steps 1 to 11 are folded faithfully with real motions; step 11 is a genuine exact collapse, and it is the hard part. The model stops honestly at the scissors cut and fakes nothing. The report's claims hold up against the pictures. The score is held down because the owner gets a square rather than a goldfish, but the shortfall comes from the engine (it has no cut), not from the author.
