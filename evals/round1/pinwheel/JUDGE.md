# Judge: round 1, pinwheel

Model: `evals/round1/pinwheel/pinwheel.ts`. Diagram: https://origami.me/pinwheel/ (credit on the page:
"Traditional design. Diagrams: Jimena Candia. Tutorial: Origami.me."), fetched fresh into
`/tmp/fold-work/round1-judge-pinwheel/dl/`. Bench output in `/tmp/fold-work/round1-judge-pinwheel/out/`
(sheet.png, final.png, strips of engine steps 7, 12, 13, 14, 15, and large frames of steps 12 and 14).

`node scripts/fold.mjs check` passes: 18 engine steps, no crease opens, no fold undoes itself, no ORDER,
finished size 2.00 by 1.88, centred.

`evals/round1/pinwheel/REPORT.md` does not exist. The author's summary says the Write tool refused it. The
model's header still says "see REPORT.md".

## Step by step

Arrow convention, taken from the diagram itself: paper moves from the hollow head to the solid head. In
step 2 the hollow head is on the edge and the solid head on the centre line.

| Step | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | White side up. Fold in half both ways and unfold: bottom half up, left half right. | Four engine steps: bottom up, unfold, left over to the right, unfold. Folds the right halves in the right directions. | match |
| 2 | Left and right edges to the vertical centre, then unfold. | Both sides fold, staggered like two hands, then both unfold. | match |
| 3 | Top and bottom edges to the horizontal centre, left folded. The result is a 2 by 1 coloured strip with the slit across the middle. | Same, staggered. The end pose matches diagram 4's strip: coloured, 2 by 1, slit at y = 0. | match |
| 4 | Fold and unfold on the diagonal y = -x through the centre square, every layer. The hollow head is at the bottom-left circle and the solid head at the top-right circle, so the lower-left half goes up. | Same crease, folded and unfolded. The model moves the upper-right half down onto the lower-left, the opposite half from the arrow. After the unfold the result is the same. | minor difference |
| 5 | The same on y = x. The lower-right half goes up to the top-left. | Same crease. The model moves the upper-left half down, again the opposite half. After the unfold the result is the same. | minor difference |
| 6 | Left side: pull the two door flaps' inner corners out from the centre point, one up and one down. Mountain at x = -0.5, valleys on the diagonals. | Merged with step 7 into one engine step. The doors' inner triangles turn up about the diagonals while the back strip's end rises. At about 55% the pose is close to diagram 7's picture: white end standing, corners going up and down, coloured triangle at the bottom. There is no stop at diagram 7's pose. The merge is stated in the header with an engine reason (ORDER from the layer lift of a face that starts the step tilted). | minor difference (merged with 7, disclosed) |
| 7 | Push the left end in and flatten on the existing creases. The corners point up and down. The result (diagram 8's picture) is 1.5 wide: a 0.5-wide left part with blades whose vertical edge is on x = 0 and whose slanted edge is on the outside. All colour. | Same end pose: 1.5 wide, the blade tip on the inner line at a third of the width, the slanted edges outside, all colour. One driven angle with a closed-form follower θ(φ) keeps the sheet corner on both chains. It is a real collapse on hinges, with no swing or move. | match |
| 8 | Repeat 6 and 7 on the right. The result is diagram 9's picture: a 1-wide hexagon with blades up and down, tips on the centre line. | The same collapse, mirrored. The end pose matches diagram 9: a hexagon with tips on the centre, all colour. | match (carries the step 6/7 merge) |
| 9 | Top-left flap down to the left, bottom-right flap up to the right, on y = -x. | Two valley folds on y = -x, staggered, each with a `where` that takes the blade layers, the door triangle and the end square's triangle. The end pose matches the completed drawing: same handedness, diagonal creases in the top-left and bottom-right squares, body 0.5 of the overall width. | match |
| Completed / photo | Four blades, all colour. In the photo the blades are slightly open. | final.png has the same outline and handedness, all colour, lying flat. It is viewed with the template's rx -20 tilt, so it is slightly in perspective. | match (flat, which is allowed) |

## Defects

1. **Steps 6 and 7 are one engine step.** The diagram gives the pull-out its own picture (diagram 7's
   pose), and the model passes through that pose without stopping. The merge is disclosed, it is
   physically one continuous motion, and the mid pose does resemble diagram 7. It is still a departure
   from the step order the owner asks for, and its cause is an engine ORDER problem, not the paper. Step 8
   inherits the merge.
2. **Steps 4 and 5 fold the opposite half from the arrow.** The diagram's arrows run from the hollow head
   (bottom-left in step 4, bottom-right in step 5) to the solid head. The model moves the upper half
   down in both. The crease and the unfolded result are identical, but the animation does not show what
   the diagram draws. Steps 1 and 2 get this convention right, so it is inconsistent rather than a style.
3. **No REPORT.md.** The file was not written, and the model's header refers to it. The proof and Friction
   exist only in the author's returned summary.
4. **Small things.** The whole loop has the rx -20 tilt. The finished model lies flat where the photo's
   blades are slightly open, which the rules allow and the summary states.

Nothing in the code is faked. There is no `swing`, `move` or quick reverse. The collapse uses hinged
rotations tied by an exact constraint. Every line comes from an exact reference, and nothing is measured.
The strips of both collapses and of the blade step show no paper passing through paper. The check
agrees.

## On the author's summary

Most of it is accurate. "Every frame of sheet.png matched the diagram's picture of the same step"
overstates steps 4 and 5, where the wrong half moves (defect 2). The step 6/7 merge is disclosed openly.

## Score

**8 / 10.** All nine steps are folded with real geometry. Every end pose matches the next diagram picture,
and the finished model matches the completed drawing and the photo in outline, colour and handedness. The
model loses points for merging diagram steps 6 and 7 into one motion (disclosed, with an engine reason),
for moving the wrong half in steps 4 and 5, and for the missing REPORT.md.
