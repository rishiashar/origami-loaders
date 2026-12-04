# Judge: traditional seal (evals/round2/seal/seal.ts)

Diagram: https://origami.me/seal/ ("Traditional design. Diagrams: Nick Robinson."), fetched fresh to
/tmp/fold-work/round2-judge-seal/diagram. Renders: /tmp/fold-work/round2-judge-seal/out (beside-1 to 6,
sheet, final, strips of steps 9, 10, 11, 13, 17, 22, 25, 28, big-25, big-28).

Check: passes (31 model steps, 58 faces, 2.11 x 1.52, centred).

## Step by step

| Step | Diagram shows | Model does | Verdict |
| --- | --- | --- | --- |
| 1 | Fold and unfold both diagonals, white side up | Two folds, each hinged back | match |
| 2 | Bottom edges to the centre line (kite) | Two valley folds from B; white top, coloured kite | match |
| 3 | Turn over | ry 180 | match |
| 4 | Bottom corner up to top corner (pentagon) | Valley on the horizontal diagonal; pentagon | match |
| 5 | Turn over (white triangle over coloured trapezoid) | ry 360; same picture as diagram 6 | match |
| 6 | Left edge to centre while the flap swings down, in one motion | Three hinges about real creases (T-V, V-P, V-O), angles solved so the ear's corner stays one point; strip shows no tear or pass-through; result is diagram 7's shape | match (last frame snapped about 1 degree to flat) |
| 7 | Same on the right | Same; result is the fish-base outline of diagram 8 | match |
| 8 | Top (back) corner down along the existing crease: fish base | The back half unfolds down behind; rhombus with ears in front | match |
| 9 | Fold in half left to right | An extra turn-over, then the valley; straight spine on the left, point on the right, as diagram 10 | minor difference (the turn-over is not drawn, but diagram 9's plain back and the flippers outside later support it; disclosed) |
| 10 | Rotate 90 degrees | rz -90; long low triangle as diagram 11 | match |
| 11 | Neck: crease and unfold | Fold + hinge on a line measured off the diagram | match |
| 12 | Inside reverse fold the neck | insideReverse; neck rises up and right of the flipper, as diagram 13 | match |
| 13 | Top flipper to the left | Fold on the front ear only; flipper hangs down-left | match |
| 14 | Repeat behind | Same on the back ear | match |
| 15 | Tail: crease and unfold ("adjust the angle to your liking") | Crease at 28 degrees off the spine, drawn about 20 | minor difference (the page says no fixed reference) |
| 16 | Inside reverse fold the tail | insideReverse (local); tail stands up as in diagram 17 and 21 | match |
| 17 | Head: crease and unfold | Fold + hinge across the neck | match |
| 18 | Inside reverse fold the head | insideReverse (local); head turns down to the left. Head reads a little shorter than diagram 19's | match |
| 19 | Snout: crease and unfold, "align the bottom edges", crease 0.45 in from the tip | Crease moved to 0.3 from the tip and tilted 11.6 degrees, so the edges are not aligned | minor difference (disclosed; I confirmed the drawn crease, and a square one at 0.3, both TEAR in the engine's spread) |
| 20 | Inside reverse fold the snout: a blunt, squared snout | Real insideReverse, but the reflected tip lands about 0.04 past the head's open edge and shows as a small hook sticking up above the head | wrong (the result does not look like the diagram's blunt snout) |
| 21 | Flippers out at 90 degrees so it stands | Left out: it opens the model into 3D (rule 8) | honestly stopped |

## Defects

1. **The snout (steps 19 and 20).** The drawn snout is a blunt, squared end. The model's snout is a pointed head with a small hooked sliver poking out above it: the tip after the reverse fold sits outside the head's open edge (model x -0.751 against an edge at about -0.708). It is not paper through paper, because the open edge has a gap, but it is the wrong shape, and it is on the head, where people look first. The cause is real and disclosed. With the drawn crease, or with the crease square to the edge, `insideReverse` tears the head's crease by about 0.0025 to 0.003 (I checked three variants on a scratch copy). The author tilted the crease and moved it toward the tip until the check passed, and did not stop at step 19. It is honest, but the result is a compromise to get past the check rather than the diagram's fold.
2. **Unmarked turn-over before step 9.** The diagram does not draw it. The pictures support it, and the model says so.
3. **Tail angle 28 degrees, not the drawn 20.** The page allows any angle, so this is cosmetic.
4. **Steps 6 and 7 snap about 1 degree on the last frame.** You cannot see it in the strips.
5. **Proportions.** The head is a little short next to diagram 19, and the body reaches a little further right. Neither changes what the model reads as.

Nothing is faked. No fold is done with a swing, move or the quick reverse. Steps 6 and 7 turn parts about the real creases, with the ear's angles solved from the kite flap's (not separate clocks). Every reverse fold uses `insideReverse`. The steps are in the diagram's order; none is merged or skipped. "Nod" is a show after the last fold, not a stand-in for step 21. The report is accurate. It names the snout sliver and the crease move. It calls the snout "blunt", and that is generous: it reads as a hooked point.

## Final against the photo

The outline is right: the head and neck raised on the left, the flipper forward and down, the long body, the tail up. The differences are the snout (a hook, not the photo's blunt head) and the flippers lying flat, which comes from leaving out step 21 as the rules allow.

## Score

7.5 / 10. Steps 1 to 18 are folded faithfully, the hard compound step (6 and 7) included. Step 21 is left out correctly. The snout is the one visible miss, and the report owns up to it.
