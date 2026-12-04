# Judge: samurai helmet (round 2)

Model: `evals/round2/samurai-helmet/samurai-helmet.ts`
Diagram: https://origami.me/samurai-helmet/ (traditional; diagrams by Jimena Candia), 8 steps.
Pictures: `/tmp/fold-work/round2-judge-samurai-helmet/out/` (beside-1.png, beside-2.png, sheet.png, final.png, strip-2 to strip-7).

`check` passes with no problems: 10 steps, 18 faces, 2.28 wide.

## Step by step

| Step | Diagram | Model | Verdict |
|---|---|---|---|
| 1 | White side up, diamond, top corner down to the bottom corner: a coloured triangle. | One valley along y=0, toward the viewer. A coloured triangle. | match |
| 2 | Left and right corners down to the bottom corner: a coloured diamond with a centre seam. | Two valleys along y=±x through both layers, one hand after the other. Ends as a coloured diamond with a centre line. Strip: both flaps lift and land cleanly. | match |
| 3 | Bottom corners of the two top flaps up to the top corner. | Two valleys along the corners' line, each limited to one step 2 flap (both its layers). Ends as a diamond whose upper half is split by the centre seam. Strip is clean. | match |
| 4 | The top corners of those flaps folded out as horns, on lines from the centre. Angle left to the folder. | Two valleys from (0,-0.5), sloping out at 0.46 (measured off the drawing). Only the up-folded flaps move. The horns stand out with near-level top edges, and the coloured diamond sides show below them, as drawn. The horn tips reach about 0.72 of the half-width; the drawing reaches about 0.77. | match (minor difference: horns a little short) |
| 5 | Bottom corner up, top layer only, tip below the top corner. Length left to the folder. | A valley at y=-0.627, front layer only. The white triangle's tip lands at -0.25, halfway up the crown. Its base sits 0.25 of the lower half below the corners' line (the drawing: 0.26). Coloured slivers show at the lower sides, with the white back layer below. Compared with the step 6 picture, the outline, colours and proportions match. | match |
| 6 | Bottom edge of the same layer up along the line between the corners. | A valley along y=-0.5 on the front layer, carrying the lower part of the white triangle with the strip. Result: a white band from the corners' line up to -0.373, with the white crest peak above it and coloured flaps beside it. Compared with the step 7 picture, the band height (0.25 of the half) and the crest match. | match |
| 7 | The remaining bottom corner up along the same line and tucked inside. | `s.tuck` along y=-0.5, back layer only. `stack` at (0,-0.3) and (0,-0.1) puts the corner at layer 1, between the back layer (0) and the front layer (2), so it is inside the pocket. The outline then matches the step 8 picture. Strip: the corner rises and goes in. At 57% its tip shows briefly above the crest because the view is tilted, which is the engine's documented tuck behaviour, not a pass-through. | match |
| 8 | Open the helmet from the bottom and push the corners together into 3D. | Left out. The header comment and the report both say why: this step only opens the flat model into 3D, which rule 8 allows a flat model to omit. | honestly stopped |

Not from the diagram: an intro, a "Bow" path step (labelled diagram 7) and an outro. These are the show, and they do not stand in for any fold.

## Code review

- Every diagram fold is an `s.fold` or `s.tuck`, in the diagram's order. There is no swing, move or quick reverse, and no step is merged, skipped or reordered.
- `where` filters are written on sheet regions (`part()`, `isFront`, `isBack`) and pick exactly the layers the text names ("top flaps", "top layer only", "the remaining corner").
- Two-handed steps use staggered `at` windows inside one step. That is the house pattern, not parts each running on their own clock.
- The two measured constants (HORN, BRIM) are for the two folds the text says have no reference point. I checked both against the drawings, and they agree.

## Defects

1. Minor: the horns are slightly shorter and narrower than in the drawing (tips at about 0.72 against 0.77 of the half-width). The text leaves the angle to the folder, so this is a matter of taste.
2. Cosmetic: in final.png a thin coloured line runs along the bottom edge of the brim, where the folded edge of the tucked corner shows. The photo's brim edge is white.
3. Cosmetic: during the tuck (strip-7, 57 to 71%) the corner's tip shows for a moment above the crest because of the tilt.
4. The finished model is flat and the photo shows it opened. That follows from leaving out step 8, which the model declares.

None of these is a wrong fold.

## final.png against the photo

The outline matches: a coloured crown with a centre seam, two horns with level top edges, coloured flaps beside the crest, a small white crest triangle, and a full-width white band with slanted ends. The only difference is that the photo's brim is bent at the centre and the model's is straight, which comes from the omitted step 8.

## Score

9 / 10. All seven foldable steps are folded with real folds that match the drawings, step 8 is honestly left out as the rule allows, and the author's report is accurate. The point off is for the slightly short horns and the visible coloured edge on the brim.
