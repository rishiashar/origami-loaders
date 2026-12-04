# Judge: pigeon (round 1)

Source: https://origami.me/pigeon/, fetched again for this judgement ("Traditional design. Diagrams: Nick Robinson.
Tutorial: Origami.me."). It has 11 steps, a close-up of step 10 (10.5), a finished drawing and a photo. The pictures are in
/tmp/fold-work/round1-judge-pigeon/dl/ and joined in /tmp/fold-work/round1-judge-pigeon/diagrams.png. The bench renders are in
/tmp/fold-work/round1-judge-pigeon/out/: sheet.png, final.png, strips 4, 5, 6, 8, 10, 11, 13 and 15, and big frames 8, 10, 11, 12, 13@50% and 13.

`check` passes with no problems. There are 17 engine steps and the finished model is 2.10 wide.

There is no REPORT.md in evals/round1/pigeon/. The author says the Write tool would not create it from a subagent. I judged
against the author's summary instead.

## Step by step

| Step | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | White side up. Valley fold on the vertical diagonal, then unfold. | Steps 1 and 2: folds the right half over on x = 0, then hinges it back. The sheet is white and flat with a crease. | match |
| 2 | Fold the top corner down to the bottom on the horizontal diagonal. The result is a coloured triangle with its point down. | Step 3: fold on y = 0 toward you. The result is a coloured triangle with its point down, as in picture 3. | match |
| 3 | Fold both layers' bottom corner up on the line 1/3 down. The bracket marks thirds: 72 of 215 px. | Step 4: fold at y = -1/3 through every layer. The result is a strip with a coloured triangle standing above it, as in picture 4. In the drawing the triangle is about 1.3 times the strip's height, but the bracket gives 1.0, and the model uses the bracket. | match |
| 4 | Fold the top layer's corner down on the line 1/3 up the strip. | Step 5: fold at y = -2/9, where: head (the sheet's bottom corner), toward you. The white diamond shows, with coloured strip ends to each side and a line across at the strip, as in picture 5. | match |
| 5 | Fold in half from right to left. | Step 6: fold on x = 0, every layer. The fold edge is on the right and the coloured triangles sit above and below it, as in picture 6. The strip is clean and nothing passes through. | match |
| 6 | Rotate 90° counterclockwise. | Step 7: pose rz 90. The fold is now the top edge, the strip hangs down and the triangles are left and right, as in picture 7. | match |
| 7 | Fold the top flap's bottom corner up. There is no reference: make the white area square. | Step 8: front layer only, fold at x = -0.27. WING was measured on three drawings. The wing stands up, and the exposed white area is a square diamond with the back strip still hanging below, as in picture 8. The strip is clean. | match |
| 8 | Turn over. | Step 9: pose ry 180. The back strip hangs down and the first wing shows above, with the slant directions as in picture 9. | match |
| 9 | Fold the bottom corner up to meet the top corner. | Step 10: back layer only, on the same wing line, toward the viewer, who is now on the other side. Both wings stand up and the two white breast triangles show, as in picture 10. The camera zooms during the fold, which is fine. | match |
| 10 | Fold the head's left corner down along a line from the lower edge to the spine. Crease and unfold. The dotted landing point is below the tip and outside the head. | Steps 11 and 12: both head layers fold toward the viewer on the measured line and the folded tip hangs down and left of the head. I worked it out: it lands 0.155 below the spine and 0.048 toward the body. That is about 3:1 down to sideways; the close-up shows about 3:1. Then it unfolds back to flat, and the crease shows. The fold uses `where` so that the wing flaps the line would run into are left out. That is correct, because the diagram's line crosses only the head. | match |
| 11 | Inside reverse fold along the crease. Finished: a small white beak points down and left from the front of the head. | Step 13: `s.insideReverse` on the crease, with the true spine (x = 0). I looked at every frame: the tip opens between its own two layers and comes out as a small white beak pointing down and left. Nothing tears and no layer passes through another. A faint extra line is left on the head (see defects). | minor difference |

Steps 14 to 16 are a tilt (rz 110), a lift of both wings and the exit. None of them is in the diagram, and the model's header
says so. The wings lift about their own wing-line creases, the opposite way from the folds that made them, in one shared
breathe ease. No wing passes through the body in any frame of strip 15.

## Finished model against the photo and the finished drawing

final.png matches both. The head is on the left with a small white beak pointing down and left. The breast is two white
triangles. The large near wing points up and to the right, the second wing shows behind it, and the tail is a coloured
triangle at the lower right. The tilt is close to the photo's. In the photo the beak reads a little more upward and the
head is a little rounder at the top; in the flat drawing the beak points down and left, as in the model.

## Faked folds

None found. Every crease is a `fold`, a fold followed by a `hinge` back (the two crease-and-unfold steps), or
`insideReverse`. There is no `swing`, `move` or quick reverse. Steps are not merged, reordered or skipped. The only
hinges outside a crease-and-unfold are in the closing wing lift, which turns each wing about its own crease.

## Defects

1. **An extra line on the head (engine).** After the inside reverse fold, a faint line runs across the head from the top
   end of the beak crease down to the wing line. In big-13 it goes from (235, 404) to (258, 515), and it shows in
   final.png. Real paper has no crease there. The author disclosed it.
2. **A red sliver under the breast (engine and view).** A thin red line shows along the bottom edge under the white breast,
   where several layers end on the wing line and the rx tilt separates them. It is cosmetic, and the author disclosed it.
3. **Two measured values (author, allowed).** WING (0.27) and the beak crease are measured. The diagram gives no
   reference for either, and the model says this in comments. The renders agree with the drawings.
4. **No REPORT.md (harness).** The written report is missing. The author's summary is truthful about the model.

## Score

**9 / 10.** All 11 diagram steps are folded in order, each with the move the diagram shows, and the hard step is a real
inside reverse fold, not a faked one. Each step's result matches the next drawing in outline, colour showing and flap
order, and the finished bird matches the photo. The point comes off for the faint extra line on the head, which is an
engine artefact and was disclosed.
