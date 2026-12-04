# Judge: samurai helmet (round 1)

Source: https://origami.me/samurai-helmet/ ("Traditional design. Diagrams: Jimena Candia."). 8 step
diagrams, a finished diagram and a photo, fetched into /tmp/fold-work/round1-judge-samurai-helmet/.
Bench: `check` exits 0 with no problems (10 steps, 18 faces, 2.16 wide). Rendered sheet.png, final.png and
strips of steps 2 to 7 and the show, all frames looked at, in /tmp/fold-work/round1-judge-samurai-helmet/out/.

REPORT.md does not exist in evals/round1/samurai-helmet/. The author says its Write tool refused it; the
judging below compares against the author's summary instead.

## Step by step

| Step | Diagram | Model | Verdict |
| --- | --- | --- | --- |
| 1 | White side up, diamond; top corner down to bottom corner. | Valley fold on the horizontal diagonal, colourDown so it starts white. Result is a coloured triangle, as on diagram 2. | match |
| 2 | Left and right corners down to the bottom corner. | Two valley folds through the top-edge midpoint to the bottom, both layers, staggered hands. Result is a coloured diamond with a centre line, as on diagram 3. | match |
| 3 | Bottom points of the two flaps up to the top corner. | Fold along y = -0.5 (the side-corner line), each flap by its own `where`. Result is the diamond with the horizontal line, as on diagram 4. | match |
| 4 | Top corners of the lifted flaps out as horns; lines start at the centre, angle free. | Valley folds from the centre (0, -0.5), 25 degrees off vertical (measured off the drawing). Horn tips land at about 0.73 of the half-width and 0.67 of the height; I measure about 0.77 and 0.66 on diagram 5. | match |
| 5 | Front layer's bottom corner up, tip just below the top corner; height free. | Fold at y = -0.625, front layer only, white side comes out in front of the flaps. White tip at -0.25 against about -0.255 on diagram 6. | match |
| 6 | Bottom edge of that layer up along the side-corner line. | Fold along y = -0.5, front layer only. White band from -0.5 to -0.375, that is a quarter of the crown height, as on diagram 7 (48 of 190 px). | match |
| 7 | Remaining (back) corner up along the same line and tucked inside the model (dotted arrow behind the band). | Valley fold of the back corner toward the viewer, then `s.layer` reorders it behind everything at the end of the step. In the strip at 57% the coloured corner covers the whole front of the model, at 71% it still covers the crown, then it jumps inside. The end state is right; the motion is paper going through the front layers and a layer swap that stands in for the tuck. | wrong (faked tuck) |
| 8 | Open the helmet from below and push the side corners together into 3D. | Left out, as the rule allows for a last step that only opens a flat model. Said so in the header. The show (a whole-model nod) replaces it; no paper moves in it. | honestly stopped |

## Final model against the photo

final.png matches diagram 8's flat picture and the photo's outline: crown with two horns, white peak under
it, full-width white band along the bottom. Proportions are close. The photo is opened into 3D; the model is
flat, as declared.

## Defects

1. Step 7 is faked. The engine has no tuck, so the author folds the back corner toward the viewer, over the
   whole front of the model, and then uses `s.layer` to put it inside. For roughly the second half of the
   step the corner is drawn in front of the band, peak and horns (plainly visible at 57% and 71% of the
   strip), which is paper passing through paper, followed by a layer jump. The skill's rule is to fold as far
   as the engine honestly can and stop, saying why; here the step is shown anyway with a fake motion. The
   author does disclose it, which is to their credit, but disclosure does not make the motion correct.
2. Minor: a thin coloured line shows along the bottom edge of the band in the final model and along the
   band's crease at the end of step 6. The diagram shows a plain edge there.
3. Minor: REPORT.md was not written, so there is no report in the eval folder to check.

Steps 1 to 6 are clean: every fold is a plain `s.fold` on the line the diagram shows, with the layers the
diagram names, and the measured constants (HORN, BRIM) agree with my own measurements of the drawings.
No swing, move or reverse is used, and no step is merged, reordered or invented.

## Score

6 / 10. Six of eight steps fold exactly as the diagram does and the finished shape is right, but step 7,
the step that finishes the helmet, is shown with the corner sweeping over the front of the model and then
swapped inside. The owner has rejected that kind of fold before; this model would not be accepted as is.
The fix is to stop after step 6 (or end step 7 honestly some other way) and say why.
