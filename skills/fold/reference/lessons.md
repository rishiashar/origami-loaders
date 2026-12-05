# Lessons from folding the first ten models

Written by the agent that folded them, straight after. Each lesson cost at least one wrong model. Where a
lesson names a file, the working code is in `examples/`.

## Start from real paper, not from the picture in your head

- **Fetch a real diagram and follow it step for step.** Every model that was folded from memory was wrong,
  and the owner saw it at once. The swan was rebuilt three times. origami.me has step text, a diagram per
  step and often a photo or GIF of hands doing the hard step.
- **Read the verb.** "Fold" is a plain fold. "Fold and unfold" is a crease. "Mountain fold" on a model that
  is folded in half means both layers go behind together: it is still a plain fold. "Pull the neck up and
  flatten" is a *pull* (the crease at the base swings round), not a reverse fold. "Inside reverse fold" is
  the only one that tucks a point between its own layers. Three models were wrong because a pull or a plain
  mountain fold was built as a reverse fold.
- **Keep the order.** If the diagram folds the head before folding the model in half, do that. The order
  decides which layers wrap which, and that decides how the later folds can move.
- **Proportions come from the diagram.** Measure them off the picture (where a fold line meets an edge, as a
  fraction of the edge), write them as named constants with a comment saying what was measured.
- **Traditional models only**, or the designer's own. A living designer's model is theirs to publish.

## Where things are

- **The sheet** is fixed: a polygon inside [-1, 1] by [-1, 1]. A diamond-start model uses the corners
  (0, ±1) and (±1, 0). A rectangle fits inside the square (the frog's 1 : 2 is x in [-0.5, 0.5]).
- **Model space** is where the paper lies now. Every fold line, `side` point and axis is given in model
  space, on the paper as it lies after the previous step. While the paper is flat and unfolded the two are
  the same. After a fold, a point's model position is its mirror image across the fold line.
- **A face is known by where it came from.** `f.sheet` is the centre of a face on the flat sheet, and it
  never changes. Write a function from a sheet point to a name ("which part of the paper is this?") and
  select faces with it. See `sector()` in frog.ts, `region()` in whale.ts, `piece()` in frog.ts.
- **Face objects go stale.** Every fold cuts faces into new ones. An array of faces returned by a fold is
  good until the next cut and no longer. To remember "everything this fold moved", keep their sheet
  polygons and test centres against them later (`within()` in swan.ts).
- **Turning the paper over is a change of view, not of coordinates.** "Turn over" is `pose: { ry: +180 }`.
  The model's x, y, z stay as they were. So "toward you" swaps: before the turn it was one z direction,
  after it the other. Say in a comment which way faces the viewer, and set `toward` from that.
  Seen from behind, model +x is on the left of the screen.
- **`toward: 1` moves paper to +z, `toward: -1` to −z.** Which of those is a valley fold depends on which
  side you are looking from (see above). If the wrong side of the paper shows after a fold, flip `toward`.
- **`compile({ colourDown: true })`** when the diagram starts "white side up". Then the folds bring the
  colour out, as on real paper.

## Folds cut along the whole line

- `s.fold(a, b, …)` cuts **every selected face along the infinite line through a and b**, then turns the
  ones on `side`'s side. With no `where`, that is every flat face of the model.
- So a fold meant for one flap also cuts and turns anything else lying on that side of the line. Use
  `where` to name the flap. The check's CANCEL and TEAR problems usually mean a line ran on into paper it
  was not meant for, or stopped short of paper it had to carry.
- **A fold has to carry every layer that is joined there.** If a flap is one sheet with the layer behind it
  (joined along an edge the fold crosses), both must fold, or the crease between them tears. The frog's side
  folds had to run on through the back layers of the head. The check tells you which crease opened and
  between which two parts of the sheet: add the missing part to `where`.
- **Before folding a stack along a line where different parts stop and others run on, cut first.**
  `s.split(faces, a, b)` cuts without moving. The frog's body ran on into the head's back layers, so the
  line between them had to be cut before the body could fold up alone.
- **`fold` only touches faces that lie flat.** If an earlier step left a face tilted (its angle did not
  land on 0 or 180), later folds skip it and the check reports IDLE or a tear. Every step of a flat model
  should end flat.
- **Two matching folds in one step**: give them `at: [0, 0.7]` and `at: [0.3, 1]` so they overlap in time
  like two hands.
- **A crease** (fold, then unfold) is two steps: fold and keep the moved faces, then
  `s.attach(moved, s.hinge(a, b, side, -toward, 180))`.

## Layers

- After each step the engine works out which face is on top wherever two overlap, from where the paper was
  just before it landed. Each hand is judged near the end of its own `at` window, so two hands in one step
  stack as two steps would. That is right for plain folds.
- When several things land in one plane at once, or a packet turns inside out, say it:
  `s.layer(above, below)`. A flap that folds over toward you reverses its own stack: what was at the back of
  the packet ends at the front.
- If the picture shows a flap in front that should be behind at the end of a step, use `stack` on that
  point to see the layers, then add `s.layer`. If the check says ORDER part way through a step, read how
  the pair moves first (`bench.md`, ORDER): paper through paper is fixed in the motion, not with `s.layer`.

## Folds that move several creases at once

A plain fold turns one part about one line. Anything else (a base collapsing, a squash, a point pulled up,
a reverse fold) moves several parts about several lines together. If each just runs 0 to 180 on its own,
the creases between them open: the check reports TEAR part way through the step.

The method that has worked every time:

1. Find the parts that move as one rigid piece each, and the line each turns about.
2. Pick one angle to drive (0 to 180, eased).
3. For each other part, write where a shared point goes under both rotations, and solve for its angle so
   the point stays shared. Closed form if you can, `track()` (kinematics) if not. Four creases about one
   point need neither: `vertex()` gives the other three turns from one.
4. Give each part a scripted joint: `s.rot(a, b, (d) => degrees)`. Chain a part that rides on another:
   `s.attach(faces, own, carrier)` (its own turn first, then its carrier's).
5. Force the final layers with `s.layer`.

Worked out so far, each exact (no crease opens at any moment):

| Fold | Where | The relation |
| --- | --- | --- |
| Waterbomb base | frog.ts | sides turn θ, the top comes down γ = 2·atan(tan(θ/2)/√2) |
| Rabbit ear (fish base) | whale.ts | flap turns θ, ear found with `track` so its spine stays on the centre line |
| Squash | frog.ts `squash()` | the middle triangle turns to keep its two creases 45° apart |
| Any four creases about one point (a squash, a pocket flattened, the folded fish base, the windmill base) | `vertex()`, `fold-squash-flap.ts`, `fold-fish-base-folded.ts`, `fold-windmill-base.ts` | closed form: give one crease's turn, get the other three |
| Pull (a point folded back, pulled up) | swan.ts `pull()` | the wedge turns over, the point opens to keep its spine between the two sides |
| Inside reverse fold | engine `insideReverse` | the layers beside the crease lift about a soft line while the point folds by a: by atan(sin a / tan κ) with the soft line square to the crease; with `local`, only the point's own paper lifts, and the soft line turns toward the crease as far as it must to clear the rest |
| Petal fold (bird base) | crane.ts | free angles and `pin`: the engine solves them |

- **A reverse fold cannot be faked with a swing.** Turning a point in the plane about a pivot tears its
  crease. So does rolling it over. Use `insideReverse`.
- **An inside reverse fold needs the true spine**: the folded edge that joins the point's two sides. Find it
  with `dump` (a crease between a face on the near half and one on the far half). The point must land
  *between* its own sides; if it would land outside them, that is an outside reverse fold, and there is no
  exact motion for that yet.
- **A pull only works on a point that is already folded back** over the model, with the model folded in
  half around it. The pivot is where the old crease meets the spine.
- **Four creases about one point is `vertex()`, not a derivation.** Three round-2 authors (goldfish,
  kimono, parrot) each spent most of a session working out one squash by hand. `vertex(V, creases)` does
  it in one line (`folds.md`, "Squash fold").
- **A collapse beside a flap folded flat earlier is still four creases about one point.** Count the
  folded flap and the paper under it as one panel, give `vertex()` the creases where they lie, and try
  both ways. With no two creases on one line the vertex folds two ways, and a root followed from flat
  (`track()`, or a free angle with no `sign`) can take the one through paper. The butterfly's author
  followed that one, wrote that the other way collides, and shipped step 8 failing. The other way was
  clean, and the flap never needed to lift (`folds.md`, "A collapse beside a flap already folded
  flat").
- **A step that fails the check ends the model.** Never fold more steps on top of it. The butterfly's
  author ran the check 33 times with one failure showing, kept folding, and the model was rejected.
- **A flick, flap or wag of a finished part is a hinge about its own crease**, a few degrees out and back
  (`ease: 'breathe'` or `'flap'`). Never a swing in the plane.

## Time

- **Paper folds when something happens, in about a second.** A step is 0.6 to 1.4 s. A whole loop is 8 to
  25 s, or 1.4 s for each diagram step when that is more (`view.md`, "Durations"). Nothing folds on a slow
  clock.
- The first step is the intro (`phase: 'intro'`): the sheet arrives. The last is the outro
  (`phase: 'outro'`): the model leaves. Between the last fold and the outro the model does its own small
  show (the boat rocks, the heart beats, the frog hops). `progress` 0 to 1 covers everything between intro
  and outro.

## The frame

- The view box is −1.6 to 1.6. The whole model has to stay inside it at every moment of every step that is
  not the intro or outro. `check` reports FRAME when it does not.
- Each step can move the view with `pose` (`s` scale, `tx`, `ty`, `rz`, `rx`, `ry`). As the paper gets
  smaller, scale up, so the finished model is 1.8 to 2.4 across. A model that ends on its side turns the
  view with `rz: 90`.
- Do not close in on one part while another still hangs out of the frame. The crane's view closed in during
  the neck fold and the other leg ran off the bottom; it now waits for the second leg.

## Working method

- Add one step. Run `check`. Render and **look at the picture**. Compare it with the diagram's picture of
  the same step. Then add the next step. A model written in one go and checked at the end fails in ten
  places at once and none of them is clear.
- The check passing means the paper is not torn and the right layers show. It does not mean the model is the
  right model. Only looking at it beside the diagram tells you that.
- When the picture is wrong, do not guess: `dump` the step and read where the faces are.
- Mid-step matters. Use `render --strip "Label"` on every step that moves more than one part.

## What the engine cannot do yet (say so, do not fake it)

- A cut. A scissors symbol means the model is not pure folding; the model ends at the step before it.
- An outside reverse fold from a straight point.
- Sinks, and anything that needs paper to curve rather than hinge (a soft line stands in for one flex).
- Models that end as a box or are inflated: every step must end flat, except a final pose that opens hinges.

When one of these sits in the middle of the diagram, stop at the step before it. Do not fold the later
steps around it.
