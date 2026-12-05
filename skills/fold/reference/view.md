# Time and the frame

How a model moves through time and where it sits in the picture: the pose, eases, the intro and the
outro, the model's own show, the frame, turning the paper over, and how labels feed the step readout
and lessons. Every engine call is in `engine.md`; every bench message is in `bench.md`. This page says
how to use them so the model reads well.

Source: `src/motion.ts` (Pose, eases), `src/scene.ts` (poseMatrix, camera), `src/fold.ts` (StepMeta),
`src/player.ts` (how a step's pose is worked out), `src/element.ts` (the loader), `src/lesson.ts`.

## The pose

The pose places the whole model in the picture. It never moves one face against another, so it can
never tear paper or change a crease. Use it for the view, and use joints for the paper.

| Field | Unit | What it does |
| --- | --- | --- |
| `rz` | degrees | Turns the paper in its own plane, as if turned on the table. |
| `ry` | degrees | Turns it about the screen's up-down axis. 180 turns the paper over. |
| `rx` | degrees | Tilts it about the screen's left-right axis. Negative tips the top away: a table seen from above. |
| `s` | times | Scale. 1 is the sheet at its own size. |
| `spin` | degrees | Turns the whole picture about the line of sight, after the tilt. |
| `tx`, `ty`, `tz` | sheet units | Moves it. +x right, +y up, +z toward you. |
| `o` | 0 to 1 | Opacity of the whole model. |

The order, from `poseMatrix`: a point is turned by `rz`, then `ry`, then `rx`, then scaled by `s`, then
turned by `spin`, then moved by `tx, ty, tz`. What follows from that order:

- **`rz` turns the paper, `spin` turns the picture.** `rz` comes before the tilt, so the paper turns on
  the table and the table stays tilted the same way. Lay a model on its side with `rz`. `spin` comes
  after the tilt, so it turns the tilted table too. Use it for motion seen on screen: the plane's
  circling flight, the frog's nose rising as it hops.
- **Seen from behind, `rz` turns the other way on screen.** With `ry: 180`, a positive `rz` turns the
  picture clockwise. Render and look before you trust a sign. After a turn-over, the SIZE note's `tx` and
  `ty` are still right as given: they are worked out for the pose as it stands, `ry` and `rz` included.
  Write them as they are; do not mirror them.
- **Offsets come after scale.** A part whose box is centred at model (cx, cy) shows near screen
  (s·cx + tx, s·cy + ty). To centre it: `tx = -s·cx`, `ty = -s·cy`. Use the centre of the paper's box,
  not its centroid: a triangle left by folding the square on its diagonal still has the box
  [-1, 1]², centred at (0, 0).
- **Where a model point shows after the turns**, before tilt, scale and offsets. Work a centre or a
  direction out from this table. Do not guess it.

  | `rz` | `ry` | Model (x, y) shows at |
  | --- | --- | --- |
  | 0 | 0 | (x, y) |
  | 0 | 180 | (-x, y) |
  | 90 | 0 | (-y, x) |
  | 90 | 180 | (y, x) |
  | -90 | 0 | (y, -x) |
  | -90 | 180 | (-y, -x) |
  | 180 | 0 | (-x, -y) |
  | 180 | 180 | (x, -y) |

  For the finished model you need not work it out: the SIZE note of `check` ends with the `tx` and `ty`
  that centre it.
- **`tz` and standing paper look bigger.** The camera sits 5 units out on +z with perspective, so
  paper nearer you draws larger. A flap halfway through a fold stands up toward you and takes more room
  than the paper before or after it.
- **`ry` turns about the up-down axis of the table whatever `rz` is**, because `rz` is applied first
  and `rx` after. A turn-over always swaps left and right on screen.

### pose, arc and path

A step moves the view in three ways. They add up.

| Field | Shape | Lasts |
| --- | --- | --- |
| `pose` | Goes from the pose at the start of the step to these targets, eased by the step's `ease` (default `'inOut'`). | Carries on into every later step. Targets are absolute: a second turn-over is `ry: 360`. |
| `arc` | Adds `value · sin(π · u)`: 0 at the start, the full value halfway, 0 at the end. `u` is plain progress, not eased. | This step only. |
| `path` | Adds whatever the function returns for plain progress `u`, 0 to 1. The step's `ease` does not touch `u`. | This step only. |

- Use `pose` for where the view should end up: a scale-up, a turn-over, a model laid on its side.
- Use `arc` for a swell that returns: a lift toward you while the paper turns over (`arc: { tz: 0.3 }`),
  a small turn as the sheet lands (`arc: { rz: -4 }`).
- Use `path` for any other motion that returns: rocking, a beat, a hop, a flight.
- **Make a `path` return 0 at u = 0 and u = 1** for every key it sets. At the end of the step the next
  step starts from the accumulated `pose` with no offset, so anything left over jumps. The boat's
  `rock` sets `ty: 0.025 · sin(4πu + 1.2)`, which is 0.023 at both ends: a jump small enough not to see.
  An outro path may end anywhere, because nothing comes after it.
- **Never ease a step with `pose` by `'breathe'` or `'flap'`.** Those eases end at 0, so the pose runs
  out and back, and then the next step starts at the target: the view jumps. Measured: a step with
  `pose: { s: 2 }, ease: 'breathe'` shows `s` 1.00 at 99.9% and 2 in the next step.

## Eases

Each ease maps progress 0..1 to 0..1. The values at 25%, 50% and 75% say how each one feels.

| Name | 25% / 50% / 75% | Feels like | Use |
| --- | --- | --- | --- |
| `fold` | 0.05 / 0.60 / 0.96 | A hand: a pause, a fast swing, a soft landing. | The default for every joint. Plain folds. |
| `inOut` | 0.09 / 0.52 / 0.93 | Even, slow at both ends. | The default for the pose. Turning over, collapses, unfolding, a change of view. |
| `out` | 0.78 / 0.97 / 1.00 | Moves at once, then settles for a long time. | The intro. |
| `in` | 0.04 / 0.15 / 0.45 | Starts slowly and leaves fast. | The outro. |
| `linear` | 0.25 / 0.50 / 0.75 | Machine-like. | A `path` step (its `u` is plain anyway). A scripted `rot` with its own ease inside. |
| `drop` | 1.06 / 1.01 / 1.00 | Lands, overshoots 6%, settles. | A sheet set down. No finished model uses it. |
| `breathe` | 0.50 / 1.00 / 0.50 | Out and back, slow at both ends. Ends at 0. | A wag, a twitch, a pleat that opens and closes. |
| `flap` | 0.00 / 0.00 / 0.00 | Two beats, swinging past 0 to -0.78 and up to 0.93, fading. Ends at 0. | Wings with nothing lying against them: the crane flaps as it flies off. A part that lies on paper goes through it on the way down, so that part takes `breathe`. |

A plain fold takes its ease from the fold's own `ease` option, not from the step. The step's `ease`
moves the pose, and moves every joint only in a step with free angles (`engine.md`, Steps).

## The loop: intro, folds, show, outro

The loader plays every step in order and starts again. A loop has four parts.

1. **Intro**, `phase: 'intro'`: the sheet arrives. Every finished model starts invisible, lifted and
   pushed toward you, and the intro brings it to rest. Snippet `view-frame.ts`:

   ```ts
   const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });
   F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 }, arc: { rz: -4 } });
   ```

   The starting `rx` (-14 to -42 in the finished models) stays for the whole loop: it is the table seen
   from above. The starting `ry` picks the side you look at (see Turning over).
2. **Folds**: one step per step of the diagram.
3. **The show**: the finished model does something small that suits it. Two to four seconds.
4. **Outro**, `phase: 'outro'`: the model leaves, with `ease: 'in'`, ending at `o: 0` so the next
   loop's intro starts on an empty frame.

`progress` (the loader's attribute, 0 to 1) covers everything from the end of the intro to the start
of the outro: the folds and the show. `progress="0"` is the flat sheet at rest. `progress="1"` is the
end of the show. The show takes its share of the bar: in the boat, the folds end at 0.49 and the
rocking fills the rest. With reduced motion the loader shows the end of the show and does not move.
`complete()` jumps to the start of the outro, plays it, fires `ol-complete`, and leaves the frame empty.

### The show in each finished model

| Model | Show | How |
| --- | --- | --- |
| boat | Afloat, 2.4 s | `path: rock`: `rz` ±3.5° and `ty` ±0.025, two swells. |
| heart | Beat, Beat again, 1.1 s each | `path: beat`: two Gaussian pulses in `s` (+0.09, then +0.06). |
| frog | Hop, Hop again, 1 s each | `path: hop` (crouch, leap `ty` 0.5, nose up by `spin` -12°, land) and a spring joint eased `'breathe'`. |
| swan | Drift, 2.4 s | `path: drift`: `ty` ±0.03, `rz` ±1.5°. |
| whale | Swim, Swim on, 1.4 s each | `path: swim`; the first also flicks the tail on a hinge with `'breathe'`. |
| fox | Tilt the head 1.6 s, then Twitch the ears 0.9 s | `path: tilt` (`rz` about ±7°), then each ear a hinge with `'breathe'`, offset in time. |
| crane | Finished crane, 0.9 s | A hold: no joints, no pose. The flap is in the outro. |
| plane | Ready to fly, 0.6 s | A hold. The flight is the outro's `path`. |
| envelope | Sealed, 0.7 s | `arc: { s: -0.05 }`: a small press. |
| pleat | The whole model is the show | Six breaths, hinges eased `'breathe'`. |

Rules for the show:

- **Move the whole model with `path`. Move a part with a hinge about its own crease**, eased
  `'breathe'` or `'flap'` so it ends where it began. Never swing a part in the plane: that tears its
  crease (`lessons.md`).
- **Put a `path` step or a hold first, joints after.** A lesson stops at the first step that has a
  `path` or has neither joints nor `pose`. A step that only moves joints looks like a fold to it and
  is taught. The fox tilts its head before it twitches its ears for this reason.
- **Keep the show inside the frame.** The bench checks show steps for FRAME like any fold.

A show step that wags a flap, snippet `view-show.ts`. The side point is where the flap lies now,
folded in:

```ts
F.step({ diagram: 3, label: 'Bob', duration: 1.6, ease: 'linear', path: bob });
F.step({ diagram: 3, label: 'Wag the corner', duration: 0.9 }, (s) => {
  s.attach(corner, s.hinge([-1, -0.4], [-0.4, -1], [-0.6, -0.6], 1, 35, { ease: 'breathe' }));
});
```

With the side point at (-0.9, -0.9), where the corner was before it folded, the flap swings down
through the paper and out of sight, and `check` still passes. Render every show step with `--strip`.

## Durations

`duration` is in seconds at `speed="1"`. Lessons play at half speed.

| Step | Seconds | From the finished models |
| --- | --- | --- |
| Intro | 0.6 to 1.1 | 0.7 is usual. |
| A plain fold | 0.6 to 0.9 | |
| Two matching folds in one step | 0.9 to 1.0 | With `at: [0, 0.7]` and `at: [0.3, 1]`. |
| Unfold after a crease | 0.38 to 0.45 | Faster than the fold: it undoes known work. |
| Turn over | 0.7 to 1.0 | |
| A collapse, squash, petal fold, pull | 1.2 to 1.5 | |
| The show | 2 to 4 in all | |
| Outro | 0.5 to 1.2 | A flight path up to 2.1. |

**The loop's length.** 8 s at least. At most 25 s, or 1.4 s for each distinct diagram number among the
model's steps when that is more: a 21-step diagram may run 29.4 s. `check` adds a LOOP note outside those
bounds and says which bound it used. To fit a long diagram, in this order:

- Shorten the crease-and-unfold pairs: down to 0.5 s for the fold and 0.35 s for the unfold.
- Put two creases that do not cross in one step, as two hands, and unfold them together.
- Shorten the show to about 2 s.
- A diagram step that folds four corners at once, against the rule of two hands a step: two engine steps
  with the same `diagram` number, two opposite corners each. Four staggered hands in one step
  (`[0, 0.55]`, `[0.15, 0.7]`, `[0.3, 0.85]`, `[0.45, 1]`) only when the loop is still too long.

Never speed up the folds the model is about: a collapse or a squash still takes 1.2 s.

A whole loop of the finished models runs 4.4 s (envelope) to 25.5 s (crane); five of them get the LOOP
note, from before it existed. Under about 0.4 s a step reads as a jump, and
over 1.5 s one fold reads as slow motion, because a hand folds paper in about a second. A step that only cuts (`split`) can take 0.01 s, as the
pleat's first step does, but see Lessons below.

## The frame

The loader's view box is -1.6 to 1.6 on both axes, 3.2 across. Paper outside it is cut off.

- **The bench checks every step except the intro and outro**, at 25%, 50%, 75% and 99.9%, and notes
  `FRAME` when paper runs more than 0.02 outside. It names the worst side and moment only (`bench.md`).
- **`SIZE`** is measured at the end of the last step before the outro: the end of the show, not the
  end of the last fold. Aim for the larger side 1.8 to 2.4 across and a centre near (0, 0). The
  finished models end between 1.5 (crane) and 2.46 (boat) across on their larger side; the crane, frog,
  heart, fox and plane are below 1.8.
- **Scale up as the paper gets smaller, during the fold that makes it smaller.** Put the new `s`, `tx`,
  `ty` on that fold step, so the view closes in while the paper folds. Not in the step before: the paper
  is still its old size there, so it grows past the frame, and a step that only changes the view is taught
  as a lesson step of its own (see Lessons). Not in the step after: the small model sits small for a
  whole step first. The one reason to change the view before a fold is a fold that makes the paper
  bigger (an unfold, wings opening): close out in that fold's own step or earlier, never after it, or the
  paper runs off while it opens. Snippet `view-frame.ts`:

  ```ts
  F.step({ diagram: 2, label: 'Fold the bottom edge up', duration: 0.8, pose: { s: 1.4, ty: -0.7 } }, (s) => { ... });
  F.step({ diagram: 3, label: 'Fold the right side over', duration: 0.8, pose: { s: 1.9, tx: 0.95, ty: -0.95 } }, (s) => { ... });
  ```

  There `s: 2` gave FRAME at 50%: the pose is half grown while the flap stands up toward you.
  Leave a little room for that, or render the step with `--strip`.
- **Turn the view for a model that ends on its side.** Put `rz: 90` (or -90) on the fold that makes the
  model long, as the swan and whale do on "Fold in half" and the plane on "Fold the plane in half".
  Snippet `view-side.ts`, where folding in half leaves a tall strip x in [-0.5, 0], centre (-0.25, 0).
  `rz: 90` shows (x, y) at (-y, x), so the centre goes to (0, -0.25):

  ```ts
  F.step({ diagram: 3, label: 'Fold in half', duration: 0.9, ease: 'inOut', pose: { rz: 90, s: 1.1, ty: 0.275 } }, (s) => {
    s.fold([0, -1], [0, 1], { side: [0.5, 0], toward: -1 });
  });
  ```

- **Never close in while a part hangs out.** Before raising `s`, look at every part of the paper at that
  step, not the one being folded. The crane's view closed in during the neck fold and the other leg ran
  off the bottom; it now waits for the second leg. FRAME catches this only when the part leaves the box.
- **Keep the outro's path in view until it fades.** The bench does not check the outro.

## Turning over

Turning the paper over is a change of view: `pose: { ry: <previous + 180> }`, `ease: 'inOut'`,
with `arc: { tz: 0.3 }` so it lifts toward you and clears the table. No face moves. The model's x, y, z
stay as they were. Snippet `view-turn.ts`:

```ts
F.step({ diagram: 3, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 180 }, arc: { tz: 0.3 } });
// ry 180: you see -z. Toward you is toward: -1, and model +x shows on the left.
F.step({ diagram: 5, label: 'Turn over', duration: 0.8, ease: 'inOut', pose: { ry: 360 }, arc: { tz: 0.3 } });
// ry 360: you see +z again. Toward you is toward: 1.
```

What it does to `toward`:

- `toward: 1` always moves paper to model +z. Which way that looks depends on the view.
- With `ry` at 0, 360, 720: you see +z, so a valley fold (toward you) is `toward: 1`.
- With `ry` at 180, 540: you see -z, so a valley fold is `toward: -1`, and model +x is on the left of
  the screen. Mirror the diagram's left and right when you write points.
- The heart, fox, swan and whale start at `ry: 180`: you see the back of the sheet, the white side, and
  their first folds are `toward: -1`. The swan turns over to `ry: 360` and its next folds are
  `toward: 1`. The boat starts at `ry: 190`: from behind, turned 10° more, so it is seen a little from the side.
- Write a comment above each fold saying which side faces you, and set `toward` from it.
- Which colour shows is set by the side you see and by `compile({ colourDown })` (`engine.md`).

A turn-over is taught as a lesson step (it has a `pose`), so give it a label: "Turn over".

## Labels, diagram numbers and what reads them

- **`label`** is the words of the step, in the diagram's own verb: "Fold the top corner down", not "Step
  2". The loader's `ol-step` event and `currentStep` give `{ index, diagram, label }` whenever the step
  changes, so a page can show a readout. The demo shows "Step {diagram} of {stepCount} · {label}". The
  lesson shows "Step {n} of {total}" and the label. The bench finds steps by the start of the label.
- **`diagram`** is the number of the matching picture on the paper diagram. Several steps share one
  number: a crease and its unfold, both halves of a symmetric step, the show, the outro. `stepCount` is
  the largest `diagram` of any step, intro and outro included, so never number the show or outro past
  the last fold. Give the show and the outro the number of the last step folded, even when later steps
  are left out: numbered with a left-out step, `render --beside` shows the show as that step's model. Numbers may skip (the frog goes 3, 4, 5, 7, 9) when the source pictures more steps than
  the model folds, and the first may be above 1 (the frog's intro is diagram 3, after cutting the
  rectangle). Name each number you skip in `compile({ leftOut })` with the reason, as frog.ts does for
  1, 2, 6, 8, 11 and 14 to 16. `check` lists them under "Diagram steps left out on purpose:", and a
  number that is named there and also carried by a step is a `LEFT OUT` problem. The check does not
  look for a skipped number left unnamed. The lesson does not show the number; it is in its
  `ol-lesson-step` event.
- **`index`** in `currentStep` counts every engine step from 0, intro included.

## Lessons: where teaching stops

`<origami-lesson>` teaches the steps `lessonSteps(player)` returns. It works through the steps in order:

1. The first step (the intro) is always step 1, shown at its end: the flat sheet.
2. An outro step ends the lesson.
3. A step with `duration` 0 or less is skipped.
4. A step that has a `path`, or has no joints and no `pose`, is "show". Before the second lesson step
   it is skipped; after that it ends the lesson.
5. Every other step is taught, with its own label.

So to make a lesson work:

- **Put every view change on a fold step.** A step with only a `pose` (a zoom, a re-centre) is taught as
  a step of its own. The turn-over is the one view-only step that should be taught.
- **Do not put a `split`-only step after the first fold.** A step that only cuts has no joints and no
  pose, so the lesson ends there and never teaches the folds after it. Measured: Start, Fold, a cut
  step, Fold again gives a lesson of Start, Fold. Cut inside the step that folds instead: `s.split(...)`
  then `s.fold(...)` in the same builder. Before the first fold a cut-only step is skipped; the pleat's
  "Crease the pleats" relies on that.
- **Start the show with a `path` step or a hold** (no joints, no `pose`), so the lesson stops before
  any wag. The crane's "Finished crane" and the plane's "Ready to fly" are holds for this reason.
- **Give every unfold its own label.** A crease is two steps, fold and "Unfold", and the lesson
  teaches both.

Check the lesson the bench cannot show you: list it with `lessonSteps` in a scratch script, or open
`<origami-lesson model="...">` on a page. Every finished model's lesson stops before its show, except
the pleat: its breaths have joints and no path, so all six are taught as steps.
