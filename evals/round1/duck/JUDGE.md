# Judge: round 1, duck

Source: https://origami.me/duck/ (credit "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."), 13 steps.
The diagram, photo and renders are in /tmp/fold-work/round1-judge-duck/ (diagram-all.png, photo.png, out/sheet.png,
out/final.png, strip-*/).

Bench: `check` exits 0: 21 steps, 60 faces, no problems, SIZE 1.89 x 1.37, centred. I rendered the sheet, the final
picture, and strips of engine steps 5, 6, 8, 9, 11, 12, 14, 15, 16 and 18. I also drew step 12 at 60% large and dumped it.

REPORT.md does not exist. The author put its report in its summary and said the harness refused the file. I judged
that summary.

## Step by step

| # | Diagram shows | Model does | Verdict |
|---|---|---|---|
| 1 | Fold and unfold both diagonals. The arrows fold the right corner to the left and the bottom corner up. | Folds and unfolds both diagonals as real folds and hinges. It folds left to right and top to bottom, the mirror of the arrows. | minor difference (direction only; the creases are the same) |
| 2 | The bottom edges go to the centre line, making a kite. White triangle at the top. | Two folds at 22.5 degrees from the bottom corner. The result matches d-3. The strip is clean. | match |
| 3 | The top edges go to the centre line, through the flaps, making a long diamond. | Two folds from the top corner through every layer. The result matches d-4. The strip is clean. | match |
| 4 | Turn over. | ry 180. The result matches d-5. The step 1 horizontal crease still shows, which is true of the paper. | match |
| 5 | Fold in half, right to left. | A valley fold on the spine. The fold is on the right and the point on the left, as in d-6. | match |
| 6 | Fold the bottom point up and to the left, then unfold. | A fold through all layers on a measured crease (y = -0.115, -38 degrees), then a hinge back. | match |
| 7 | Inside reverse fold the bottom point. The text says "tail"; the pictures make it the neck. | A real insideReverse with spine and front. The strip shows the halves spreading and the point passing between them, with no tear. The result matches d-8. Following the pictures over the text is right, and the author said so. | match |
| 8 | Fold the top point down and to the left, then unfold. | Split, then a fold limited to the tip (4 faces, both halves: the dump shows only the two sheet layers lie beyond the crease), then a hinge back. | match |
| 9 | Inside reverse fold the top point. | insideReverse with local: true, on the body and tail only. The strip is clean and the neck stays intact. The result matches d-10. | match |
| 10 | Rotate 90 degrees clockwise. | rz 90, which shows clockwise because the view is turned over. The strip turns the neck from pointing left to pointing up, clockwise. The result matches d-11. | match |
| 11 | Fold the neck's tip down and to the left, then unfold. | Split the neck, fold the tip (both neck layers), hinge back. | match |
| 12 | Inside reverse fold the tip to make the head. | insideReverse with local: true on the neck's own layers. The strip is clean. The result matches d-13: a small head pointing forward. | match |
| 13 | Open the wing so the duck stands (3D). | Left out, and both the header and the summary say why. A flat model may leave out a last step that only opens it. | honestly stopped |

After step 12 the model plays a bob and a swim-off. These are show steps, not folds, and they are labelled as such.

## Faked folds

None. Every fold is a fold, hinge or insideReverse on a stated crease. No swing, no move, no quick reverse. No part runs
on its own clock, and no step stands in for another. The steps are in diagram order and none is merged or skipped
(steps 1, 6, 8 and 11 are each a fold and an unfold, as drawn).

## Defects

1. Step 1 folds in the mirror direction of the arrows (left to right and top to bottom, where the diagram goes right to
   left and bottom up). The creases are the same. Cosmetic.
2. A faint light dashed line runs across the body and neck in the finished model (see final.png, from the neck base
   toward the head). The author saw it and did not explain it. It is a render artefact of a crease, not a tear.
3. Proportions differ a little from the photo. The photo's head is larger and its beak longer, with the head crease
   further down the neck, and its tail is taller. Against d-13, the model's neck leans a little more and its tail is a
   little shorter. These come from measured creases the text gives no reference for, and they are within what the
   drawings disagree on.
4. REPORT.md was never written. The report exists only in the agent's summary.
5. At about 57% of the tail pre-crease (engine step 12), one frame shows the folding tip pale, close to edge-on. It is
   coloured again at 60%. This is a shading moment, not wrong paper.

## Final against the photo

final.png has the photo's outline: the flat-bottomed body, the neck rising on the left with a small head pointing
forward, and the thin tail on the right. The photo's head is bigger, and the photo has the wing opened (step 13), which
the model left out on purpose. Close.

## The author's summary

It is honest. Its step table matches what I saw. It names the text-versus-picture conflict at step 7, the step 13
omission, the shorter tail, and the unexplained dashed line. It does not mention the mirrored direction in step 1. Calling
every result "matches" is slightly generous on proportions, but not wrong.

## Score

9 / 10. The duck is folded step for step from the diagram with real folds and real reverse folds, and nothing tears. It
leaves out only the 3D last step, and says so. It loses a point for the mirrored step 1 direction, small proportion
drift, the unexplained crease line, and the missing REPORT.md.
