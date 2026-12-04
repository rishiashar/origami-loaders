# Judge: round 1, penguin

Source: https://origami.me/penguin/ ("Traditional design. Diagrams: Kelly Tan. Tutorial: Origami.me."),
fetched with curl into /tmp/fold-work/round1-judge-penguin/ (diagram-step-1..7.jpg, diagram-completed.jpg,
paper-fold-completed.jpg). Bench output in /tmp/fold-work/round1-judge-penguin/out/: sheet.png, final.png,
big-4/6/7/8.png, strip-1, 2, 4, 6, 7, 8, 9.

`node scripts/fold.mjs check evals/round1/penguin/penguin.ts`: exit 0, 11 steps, 10 faces, 11.2 s,
"The fold check passes", no FRAME note.

## Step by step

| Diagram step | What the diagram shows | What the model does | Verdict |
| --- | --- | --- | --- |
| 1 | Diamond, coloured side up. Fold and unfold on the vertical diagonal (the picture; the text says "top corner to bottom corner"), then turn over. | Left half valley-folded onto the right on x = 0, hinged back flat, then a view-only turn-over (ry 180). Strip-1/2 clean. Follows the picture, and step 6 folds on this crease, so the picture is the right one to follow. | match |
| 2 | Both top edges folded in on lines from the top corner that stop short of the centre, leaving a gap. Result (picture 3): white kite with coloured flaps and a white gap down the middle. | Two valley folds from TOP to points 0.31 along the lower edges (measured off the picture), toward the viewer. Strip-4: both flaps lift and lay down flat, staggered a little; no paper through paper. Frame 4 matches picture 3: outline, coloured flaps, white gap, flap tips pointing in. | match |
| 3 | Turn over. | View-only turn (ry 360). Frame 5: all-coloured kite with the centre crease, as picture 4. | match |
| 4 | Side corners folded in on short dashed lines. Result (picture 5): each corner shows a coloured triangle above and a white triangle below. | Two valley folds of all layers at each corner, lines measured off picture 4. big-6: coloured triangle on top, white below, on both sides, same as picture 5. Strip-6 clean. | match |
| 5 | Bottom corner up on the level line through the lower ends of the step 4 folds. Result (picture 6): a white triangle at the base pointing up into the coloured body, flat base. | One valley fold on y = TAIL_Y, exactly through those ends. big-7 matches picture 6: white triangle, its tip at the same height, flat base, white sides beside the corners. Strip-7 clean. | match |
| 6 | Fold in half on the step 1 crease, left over right. Result (picture 7): narrow shape, spine on the left, white strip by the spine, the coloured flap, white base, the rear half's edge peeking out on the right. | One valley fold on x = 0, left half over. big-8/final: spine left, white strip, coloured flap, white base; width-to-height about 0.37 against 0.36 on picture 7. The rear half lies exactly behind, so the thin peeking edge of picture 7 is not seen. Strip-8 clean. | minor difference |
| 7 | Outside reverse fold of the top point to make the head. | Not folded. The header and the author's summary say why: an outside reverse fold from a straight point has no exact motion in the engine (SKILL rule 8; `insideReverse` throws for it in src/fold.ts). Nothing stands in for the head. | honestly stopped |

After step 6 the model plays "Waddle" (rz ±5° with a small lift) and "Waddle off" (slide right and fade).
These are show steps on the whole model. They fold nothing and are labelled as diagram 7 only for timing.
They do not stand in for the head.

## Code read for fakes

- No `swing`, `move` or `s.reverse` anywhere. Every paper move is `s.fold` or, for the unfold, `s.hinge`
  attached to the faces that were folded.
- Step 2's two folds and step 4's two folds overlap in time (`at: [0, 0.7]` and `[0.3, 1]`): two hands,
  no separate clocks fighting each other.
- No steps merged, reordered or skipped. The turn-overs are separate view steps, which is how the diagram
  draws them.
- The constants are measured off the pictures and the method is written down (GAP 0.31, CORNER_UP 0.19,
  CORNER_DOWN 0.49). TAIL_Y follows from the text exactly.

## Final against the photo

The photo shows a narrow body: a light strip on the left, a coloured back flap, a light base, and a coloured
head pointing left over the top. final.png has the body with the right proportions and colours, and no head.
Without the head it reads as a two-tone wedge, not a penguin. That is what the honest stop costs, and the
author says so.

## Defects

1. The head (step 7) is not there. That is the engine's limit, and the model handles it the way the skill's
   rule says to. It is not a fault of the model, but the finished shape does not read as a penguin.
2. Step 6: the rear half sits exactly behind the front, so the sliver of rear edge that picture 7 draws on
   the right is missing. Small.
3. REPORT.md is not in evals/round1/penguin/. The author says the harness refused the Write and gave the
   report as text in its summary. That text is accurate: I found nothing in it that overclaims.

## Score

6 / 10. All six foldable steps match the diagram with measured lines and clean strips, and step 7 is
stopped honestly. The score is held down because the finished model is not recognisably a penguin, and it
cannot be until the engine gets an outside reverse fold.
