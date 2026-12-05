# Butterfly repair: steps 8 and 15

`butterfly.ts` is `evals/round2/butterfly/butterfly.ts` with step 8 rewritten and step 15 added. The
header, the step 7 line comment and the show's diagram number (15, the last step folded) changed with
them. Nothing else changed. The check passes.

## Step 8, "push the bottom edge up"

**What went wrong.** The author held the side flap folded and found B's angle with `track()` from 0.
`track` follows the root nearest the last one. At the flat start both ways of the vertex leave 0
together, and the nearer root is the way where the corner C stays behind the strip's front. So the
strip went through the corner for the whole step. The author's claim that the other way "takes B into
A" is wrong: the other way is free of collisions.

**What it needed: one `vertex()` call, the flap still held.** With the side flap A folded on the base,
A and the base turn as one panel, S. At (±0.5, -0.5) four creases move: A–B, B–C, C–T and T's hinge.
`vertex()` takes the creases as lines where they lie at the start of the step, so a panel folded
earlier is fine:

```ts
const rise = (d: number) => -180 * eases.inOut(d);              // T's hinge, about +x
const t = vertex(V, [[0, 0], [0, -1], [σ * 0.5, -1], [-1, -0.5]]).drive(3, rise);
```

Round S: across A–B into B, B–C into C, C–T into T, T's hinge back to S. Driving T's hinge with the
default ('ahead'), A–B and C–T turn further than T at every moment. B swings off the strip early, C
opens off the strip's front, and the corners come out as the strip rises, as in the video. 'behind' is
the author's way, and it passes through the paper.

**The side flap does not lift, and cannot.** The y = 0 precrease splits it in two halves that must turn
together, because its two hinges at sheet (0.5, 0) are on one line. Its upper half lies under the roof
folded in step 7. On the bench, lifting the lower half alone tears that precrease (TEAR at 2%). Lifting
the whole flap drives its upper half through the roof (THROUGH at 5%). Hands get the flap out of the way
because paper bends. A rigid fold of this vertex does not need the lift.

The same call folds step 7 the way the photo does it: a cupboard fold, then the top down with
`vertex(V, [[0, 0], [0, 1], [σ * 0.5, 1], [-1, 0.5]]).drive(3, rise)`. I tried it on the bench (the check
passes, no crossings) and did not put it in, so step 7 stays as its author wrote it.

## Step 15, "fold the top flap to the right"

**Finding the flap.** `stack 25 0.05,-0.2` (between the spine and L, after step 13) shows 18 layers.
Nearest the viewer after the turn-over are the back half's 6. Next is the front half's strip (6), which
step 13 left on this side of L. Farthest is the front wing (6). The back half reaches past L as a narrow
sliver, out to the spine, where it is joined to the strip. The sliver hangs on the back wing across L,
and the strip hangs on the front wing across L. Both hinges are on L, so the two fold together in one
plain fold:

```ts
wing = within(s.fold(L[0], L[1], { where: (f) => f.sheet[0] < 0, side: [0.6, -0.2], toward: 1 }));  // step 13
s.fold(L[0], L[1], { where: (f) => !wing(f), side: [0.03, -0.2], toward: -1 });                       // step 15
```

The sliver lands on the back wing and the strip lies on top. The strip's step-13 crease opens flat, so
the front wing runs on across L into the strip: that is the ridge. Folding the sliver alone tears the
spine, which is what stopped the author.

Drawing 15 is the mirror image of the model after the turn-over that drawings 13 and 14 show: it puts
the nearer wing on the right. The model follows the paper, so on screen the flap folds to the left. The
spreading into 3D is left out.

## How I know

- The check passes, both on this run's engine copy and in the repository.
- I looked at every frame of the strips of steps 8 (12 frames) and 15 (8 frames), and at large frames of
  step 8 from 10% to 85%. Both sides move the same.
- An independent test checked every pair of faces on different motions at 400 moments. It looks for an
  edge passing through the inside of the other face, or a corner crossing the other face's plane inside
  its outline, against the side where it began. It finds no crossings in steps 8, 13 and 15, and 4021 in
  the old step 8.

## Left as it was

Step 7: the same test finds one crossing on each side at 42%, less than 0.001 inside the faces' edges,
at the pinned corner (±0.5, 1). The pin comes apart there by up to 0.014 where T's scripted turn starts.
The check passes it. Nothing in the diagram was found impossible.
