# Judge: kimono (round 2)

Diagram: https://origami.me/kimono/ (traditional design, diagrams by Jimena Candia). Fetched to
/tmp/fold-work/round2-judge-kimono/diagram. Model: evals/round2/kimono/kimono.ts.
Pictures: /tmp/fold-work/round2-judge-kimono/out (beside-1.png, beside-2.png, sheet.png, final.png,
strip-3/4/6/7/9/10/12/13.png, strips.png).

`check`: passes. 17 steps, 32 faces, SIZE 2.00 x 1.88, centred. No warnings.

## Step by step

| Step | Diagram | Model | Verdict |
|---|---|---|---|
| 1 | White side up, fold in half vertically, unfold | Real fold on x=0, then a hinge back; white square with a centre crease | match |
| 2 | Fold in half horizontally, bottom up (photo 2) | Real fold on y=0, bottom half comes up in front; coloured rectangle | match |
| 3 | Fold a small strip at the top, unfold | Front layer only, strip S=0.14 folds down (white side shows above, as photo 3), then hinges back; crease left on the front | match |
| 4 | Bottom corners up, side edges onto the step-3 crease | Two real valley folds through both layers on 45° lines from (∓1, TOP) to (∓S, 0); the side edge lands exactly on the crease. Result: V with a flat bottom 2S wide and the vertical centre band, as the step-5 picture | match |
| 5 | Fold the strip down, turn over | Front strip folds down over the triangle tops (white shows, as photo 5), then turn over. After the turn: coloured V, strip band at top, the front strip's ends peeking out at the sides, as the step-6 picture | match |
| 6 | Fold the other strip down, level with the first | Back strip folds down on the same line; white band across the top of the coloured V, as the step-7 picture | match |
| 7 | Top edges to the centre line, every layer, turn over | Two real valley folds from the top centre at 45°, all layers, one hand after the other; the strips swing round into vertical white bands (photo 7). After the turn: diamond, white tip on top, central panel, white strip ends below. The diagram draws the two strip ends as two separate strips; the model's meet on the centre line | minor difference |
| 8 | Open the top layers and squash: lower body up, side flaps open out to the shoulder corners; result 8(2) a wide shoulder rectangle with the white tip and diagonals, lower V with white strips | A real squash: the body below y=MID turns up 180° about the shoulder line; each corner triangle's two pieces turn about their own creases on angle tables solved where the two 45° cones meet (the method of fold-squash.ts / frog.ts, which folds.md names as the way to do a squash). Every frame of the strip stays joined, no tear, check clean. End: shoulder rectangle, white tip, diagonals, lower V with the white strip, as 8(2) | match |
| 8(2) | Turn over: finished | Turn over (view). White lapels from the apex to below the hem, square-topped sleeves with the diagonal fold lines, lower edges tapering into the lapels | match (lapel gap, see below) |

No step is skipped, merged or reordered. No swing, move or quick reverse stands in for a fold: every
paper motion is `s.fold`, `s.hinge` (unfolds) or the geometric `s.rot` squash; the turns are pose
changes. The "Sway" at the end is a whole-model path after the last fold, labelled as the show.

## Defects

1. Minor: the lapels (and in step 7/8 the strip ends below the hem) meet on the centre line. The
   diagram and the photo show a small gap, with colour between the lapels. Paper thickness is not
   modelled; the header says so.
2. Minor: the step 8 motion keeps the layers together (the flat-foldable path); hands in the video
   spread them apart a little. The header says so. The end state is right.
3. Minor: in the two two-hand steps (4 and 7) one side starts after the other. Real paper allows it;
   not a defect of the fold.

None of these changes the outline, which side shows, or which flap is in front.

## Final against the photo

final.png and finished-photo.jpg: same silhouette (square-topped sleeves, outer edges slanting in to
the lapels, lapels standing below the body, white collar peaked at the top). Lapel width to total width
about 0.30 in the model, about 0.33 in the photo. Colours on the right sides.

## The author's report

Honest. Its step table matches what the code and the pictures show, its departures are named in the
file's header, and it claims no step the engine faked.

## Score

9 / 10. Every diagram step is folded with its real motion and matches the diagram's result; the only
differences come from paper thickness. The owner would accept it.
