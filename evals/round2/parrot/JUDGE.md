# Judge: traditional parrot (evals/round2/parrot/parrot.ts)

Diagram: https://origami.me/parrot/ (Traditional design. Diagrams: Kelly Tan). Fetched afresh into
/tmp/fold-work/round2-judge-parrot/diagram. The bench ran on the model: `check` exits 0 with no problems,
17 steps, 52 faces, SIZE in range. Pictures: /tmp/fold-work/round2-judge-parrot/out (beside-1..3, sheet,
final), /tmp/fold-work/round2-judge-parrot/strips (strip-4, 5, 6, 7, 9, 10, 11, 12, 14), and
/tmp/fold-work/round2-judge-parrot/big (beak at 45% and at the end).

## Step by step

| Diagram step | What the diagram shows | What the model does | Verdict |
|---|---|---|---|
| 1 | Diamond, white side up; fold in half on the vertical diagonal and unfold | `s.fold` on x=0, then hinges the same faces back 180°. Ends a white diamond with a centre crease | match |
| 2 | Bottom edges to the centre line (kite) | Two `s.fold` from the bottom corner at 22.5° off the centre, staggered. Coloured kite with a white top triangle, as diagram 3 | match |
| 3 | Mountain fold the white top triangle behind | `s.fold` on y=√2−1, toward −1. Coloured triangle point-down, as diagram 4 | match |
| 4 | On each side, top edge to the centre line | Two valley folds through every layer, from the top to (±K,0). White square at the top, coloured below, as diagram 5 | match |
| 5 | Unfold the top right flap | Hinges the right flap back on the same crease. Matches diagram 6's left picture: flap out to the right, the white left half still folded | match |
| 6 | Open the flap from the centre, fold on the dotted line, corner to the centre point (squash) | Splits the kite flap on the dotted line, then three `s.rot` joints about the step 4 crease, the dotted line and the kite crease, angles from a closed-form degree-4 vertex solution. This is the method folds.md gives for a squash (frog.ts, fold-squash.ts). Strip: the flap lifts, opens from the centre, its white back shows mid-turn, lands flat; no swing, no jump. End matches diagram 7: white square on top, grey triangle and a flap hanging to the lower right | match |
| 7 | Repeat 5–6 on the left | Unfold and squash mirrored, two steps. Strip clean; end matches diagram 8 (both flaps hanging) | match |
| 8 | Fold the top flaps' bottom edges up to the nearest crease | Valley fold of each two-layer flap from the centre point at −11.25°, both flaps, `where` limited to the flap. End matches diagram 9: two wings out to the sides, top edges near horizontal | match |
| 9 | Pleat the tail (valley above, mountain below) | Mountain at y=−0.69 and valley at y=−0.56 in one step, positions measured off the picture. Strip shows the tip turning back as the strip lifts; ends with a band and the tip in front of it, pointing down, as diagram 10 | match |
| 10 | Fold in half right to left | `s.fold` on x=0, toward the viewer. End matches diagram 11 in outline: spine on the right, white head at the top reaching about half the spine (diagram 11 measures about 51%, the model about 48%), the wings at the left, the tail tip below | match |
| 11 | Rotate a quarter turn counter-clockwise | A pose turn of 68°, not 90°, chosen so the back slopes about 22° as diagram 12 and the finished drawing show. Disclosed | minor difference |
| 12 | Inside reverse fold the top corner for the beak | `s.insideReverse` with the spine on the centre line and the front half named. Ends with the white beak hooked down in front of the head, as the finished drawing. Mid-step (strip-14 and big-14-45) the whole front of the body opens out, from the head down through the breast to the front foot, and the two feet part and close again. That is the non-local spread. Real paper opens only at the head. A thin coloured sliver shows at the bottom of the beak. Beak length taken from the finished picture rather than diagram 12's arrow, which the page's own tip allows | minor difference |

Not in the diagram: a two-nod "bob" show done as a `path` on the whole model, and the outro. Neither stands in for a diagram step.

## The code

- No swing, `move` or quick `reverse()` anywhere. Every fold is `s.fold`, `s.hinge` on its own crease, the scripted squash on real crease lines, or `s.insideReverse`.
- The squash's three joints run on one clock: θ and ψ are functions of φ, and φ comes from one eased parameter. They are not separate parts each on its own clock.
- The steps come in the diagram's order. None are merged or skipped. Step 1 is split into a fold and an unfold, and step 7 into an unfold and a squash, as the text says.
- Selectors are written on sheet regions (`part()`, `FLAP`, `KITE`).

## Final model and photo

final.png: white hooked head, coloured body, two pointed feet below the front, a pointed tail sticking out at the back, and the back sloping down to the tail. This matches the finished drawing and the photo in outline, colour split and proportions. The photo's beak hangs a little further below the head than the model's does, which is within the "tweak the angle" the page allows.

## Defects

1. Step 12, mid-fold: the inside reverse fold uses the non-local spread. A large part of the front body half, including the front foot, hinges outward, and the feet visibly separate before they close. The end state is right, but the motion is broader than the paper's. The author says so, but the report's "real paper opens the same way" is too generous: real paper opens only at the head.
2. Step 12, end: a small sliver of the coloured side shows at the lower edge of the beak. In the drawing and the photo the beak is all white.
3. Step 11: the turn is 68°, not 90°. It matches the next picture, so this is only a small departure, and the author discloses it.
4. The report says diagram 11 draws the white head reaching further down the back than the model does. Measured, diagram 11 and the model agree, at about half the spine. This is a harmless misstatement, not a model defect.

## Score

8.5 / 10. All twelve diagram steps are folded in order with real motions. The hard step, the squash, is solved exactly by the sanctioned method and looks right in every frame. Every end state matches the next picture. Points come off for the over-wide spread during the beak's reverse fold, the coloured sliver on the beak, and a report that is slightly too kind about the spread.
