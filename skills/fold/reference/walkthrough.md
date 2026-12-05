# One model, start to finish: the cat face

This is the traditional cat face, folded with the procedure in `SKILL.md` by an agent that had never
seen it. The bench output is real. Three wrong turns are left in, because two of them passed the check
and were caught only by looking. The finished file is `snippets/walkthrough-cat-face.ts`. Because the cat
face is taught here in full, it is not an unseen model: never use it to test the skill. The same holds for
the traditional cup, which `snippets/fold-to-point.ts` folds nearly to the end.

## 1. Find the diagram

origami.me/cat-face has 8 steps, a picture for each, and says "a traditional design".
`node scripts/fold.mjs diagram https://origami.me/cat-face/ --out /tmp/fold-work/cat-face/diagram` put
every step's words and drawing in a scratch folder outside the repository, with all eight drawings on one
sheet, so a render can be held against the right picture in one look (`render --beside`).

## 2. Read every step and name each fold

The table, written before any code. The verb decides the call, not the shape in the picture.

| Step | The diagram says | Fold | Call |
| --- | --- | --- | --- |
| 1 | top corner down to the bottom corner | valley, whole sheet | `fold` |
| 2 | left and right corners down to the bottom | two valleys, two hands | `fold` twice, overlapping `at` |
| 3 | the two bottom flaps up and out, tips past the top edge | two valleys, flaps only | `fold` with `where` |
| 4 | top corner down to where the ears meet | valley, not the ears | `fold` with `where` |
| 5 | turn the model over | change of view | `pose: { ry: 180 }` |
| 6 | bottom corner of the top layer up | valley, one layer | `fold` with `where` |
| 7 | tip of the white triangle down, the nose | valley, one flap | `fold` with `where` |
| 8 | last corner up, tucked inside | tuck, under the muzzle | `tuck` |

Steps 3, 6 and 7 have "no exact reference point", so their lines were measured off the pictures.

## 3. Lay out the sheet and name its parts

White side up, in a diamond: `new Folder(pose, [[0, -1], [1, 0], [0, 1], [-1, 0]])` and
`compile({ colourDown: true })`. The measured lines are constants that say what was measured:

```ts
/** Step 3: the ear crease, measured off diagram 4 (ear tip at (∓0.48, 0.01), crease meets the centre at y = -0.38). */
const EAR_C = -0.383;
const EAR_E: P2 = [0.418, -0.582];
```

Then one function from a sheet point to the part it belongs to. Every `where` in the model goes through
it, because `f.sheet` never changes while face objects go stale at the next cut:

```ts
function part([x, y]: P2): 'base' | 'leftFlap' | 'rightFlap' {
  const q: P2 = [x, -Math.abs(y)]; // after step 1 the top half lies on the bottom half
  if (q[1] > q[0] && q[0] < 0) return 'leftFlap';
  if (q[1] > -q[0] && q[0] > 0) return 'rightFlap';
  return 'base';
}
```

## 4. One step, check, render, look, compare

`node scripts/fold.mjs new /tmp/work/cat.ts` wrote the starting file. Steps 1 and 2 went in one at a
time. Each passed, and each render matched the diagram's next picture.

**Wrong turn 1: a fold with no `where`.** Step 3 went in without one, and the check caught it. This is
that model run again on today's bench, from its own folder, with the face lists cut short and the bench's
path written as it reads from the repository root:

```
4 problems:
  ORDER  step 3 "Fold the flaps up for ears" from 52% to 63% of the step, 104 ms unbroken. At 57%: 2 overlaps painted back to front where they show, the largest first:
      ...
      To see it: node scripts/fold.mjs render cat.ts --big "3@0.57" --mark 18,0,19
  TEAR  step 3 "Fold the flaps up for ears" at 35%: crease 15 opens by 0.0044. The crease runs (0.000, 0.383) to (0.418, 0.582) on the sheet, between face 5 at sheet (0.000, 0.655) and face 6 at sheet (0.272, 0.419). One of them moved and the other did not, or they turned about different lines.
      To see it: node scripts/fold.mjs render cat.ts --big "3@0.34965" --mark 5,6
  THROUGH  step 3 "Fold the flaps up for ears" at 50%: face 5 and face 1 pass through each other, each crossing the other inside its outline. They did not lie on each other when the step began: they meet during it. Face 5 moves; face 1 stays still (face 5 is at sheet (0.000, 0.655); face 1 is at sheet (-0.214, 0.086)).
      To see it: node scripts/fold.mjs render cat.ts --big "3@0.4995" --mark 5,1
  TEAR  step 4 "Away" at 2%: crease 20 opens by 0.9062. ...
      To see it: node scripts/fold.mjs render cat.ts --big "4@0.024975" --mark 7,8

First failing step: 3 "Fold the flaps up for ears". Clean up to step 2. Step 4 is built on it. Fix step 3, or end the model at step 2, before you fold more (SKILL.md rule 9).
```

Step 4 is the outro, built on step 3. It moves no paper, so its TEAR is a crease that step 3 left open.
All four problems went when step 3 was fixed. `fold` cuts every flat face along the whole line. Both ear folds had also taken the triangle behind the
flaps, and both had taken the bottom tip. The render was a crumpled shape. The fix names the flap:

```ts
s.fold([0, EAR_C], [-EAR_E[0], EAR_E[1]], { where: (f) => part(f.sheet) === 'leftFlap', side: [0, -1], toward: 1, at: [0, 0.7] });
```

Step 4's line also crosses the ears, which now stick up past it. It got `where: (f) => !isEar(f)` before
it was ever run.

**After the turn-over, toward the viewer is `toward: -1`.** Step 5 only changes the view. The model's
coordinates stay. From here on, the viewer looks at the −z side, so steps 6 to 8 fold with `toward: -1`.

**Wrong turn 2: the check passed and the model was wrong.** Step 8 folds the last corner up and tucks it
inside. The check passed. The large render (`render --big "Fold the last@0.999"`) showed a plain coloured
triangle where the white muzzle should be. `stack` on that point:

```
Step 8 "Fold the last corner up and tuck it in": 4 flat layers at model (0, -0.6), top first.
  face   4  from sheet (0.000, 0.464)     facing down  layer 4
  face  13  from sheet (0.000, -0.464)    facing up  layer 3
  face  14  from sheet (0.000, -0.791)    facing down  layer 2
  face   3  from sheet (0.000, 0.800)     facing up  layer 0
```

(Each line is followed by the face's corners on the sheet, left out here.) "Top first" is +z. After the turn-over the viewer is on the −z side and sees the bottom of this list
first. The tucked corner (face 3, layer 0) was nearest the eye, in front of the muzzle (face 14). A tuck
goes behind. `s.layer(tucked, s.select(isMuzzle))` put it above the muzzle in z, which is behind it on
screen, and the render then matched the photo of the finished model. The first try was
`s.layer(muzzle, tucked)`: the stack came out the same, which is how you know to swap the arguments.

That fixed the end of the step, not its middle. The picture is painted in true 3D, so in a strip of the
step the corner still covered the muzzle from about half way, then jumped behind it at the end. The step
is now one call, which sets the same order and paints the corner under the muzzle for the whole step:

```ts
s.tuck([-1, MUZZLE], [1, MUZZLE], { where: isFront, side: [0, -1], toward: -1, under: isMuzzle });
```

`under` names the pocket's front, the muzzle. With `toward: -1` the corner ends further along +z, which
is behind the muzzle for a viewer on the −z side: the same order `s.layer` gave.

## 5. The finish

The show: the ears twitch, each a `hinge` about its own crease with `ease: 'breathe'`, one after the
other with `at`.

**Wrong turn 3: a show that passes through paper.** The first version tipped the ears toward the viewer.
On today's bench the check reports `THROUGH  step 9 "Ears twitch" at 12%: face 18 turns past flat into
face 16, about crease 41, which the two share: 1.7° past flat here, and 35° at most in this step. Face 16
stays still.`, and the strip showed the ears ending in front of the face. They lie behind the face, so
toward the viewer they went through it: an ear's crease folded on past flat. Away from the viewer
(`toward: 1` after the turn) is right.

The frame: `check` ends with a SIZE line. At `s: 1.5` it read `1.58 wide ... centred at (0.00, 0.09)`.
The turn-over step got `pose: { ry: 180, s: 1.9, ty: 0.66 }` and it read
`2.03 wide ... centred at (0.00, 0.00)`.

The header comment says what the model is, where its sequence comes from, which corner becomes what, and
how step 8 is drawn: a tuck, the corner rising and going in under the muzzle. Before `s.tuck` existed
the corner was drawn over the muzzle for the second half of the step, and the comment said so. It was
not hidden by turning the fold into a mountain fold the diagram does not have.

## 6. The final proof

```sh
node scripts/fold.mjs check  cat.ts                                             # passes, SIZE 2.03 wide
node scripts/fold.mjs render cat.ts --out /tmp/work/out                         # sheet.png beside the diagram, step by step
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the side"   # every step that moves two parts
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the flaps"
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Fold the last"
node scripts/fold.mjs render cat.ts --out /tmp/work/out --strip "Ears"
```

The flaps strip showed their white backs part way through the turn, as on real paper. The strip of
"Fold the last" with `--frames 12` shows the corner rise, then pass in under the muzzle's lower edge: in
no frame is it drawn over the white.

Two of the three wrong turns passed the check. Looking caught them.
