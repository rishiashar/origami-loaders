# Finding and reading a diagram

Every model in this repo that was folded from memory came out wrong. Fold from a real diagram, step for
step. This page says where to find one, how to pull it down, how to read it, and what to write about it.

## Where to find step-by-step diagrams

Checked in December 2026 with curl. "Credit" is where the page says who designed the model.

| Site | What a model page has | Credit | Verdict |
| --- | --- | --- | --- |
| [origami.me](https://origami.me/) | One line diagram per step (PNG, 500 px), the step text, often a photo or GIF of the hard step | `creditText` in the page's JSON-LD, and the Designer box | First choice. All steps are in the HTML. Used for the swan, frog and whale. |
| [en.origami-club.com](https://en.origami-club.com/) | All steps in one GIF, numbered, short captions; an animated version | Printed in the GIF's corner ("Traditional, Diagram: ...") | Good second source. Captions are terse and use their own words ("pocket fold" for inside reverse fold). |
| [origami.guide](https://origami.guide/) | A photo per step with "Step N:" text, split over several pages ("Page 1 of 3") | "Copyright: Traditional" or a designer's name on each listing | Usable to cross-check. Photos, not line drawings, so harder to measure. Fetch every page. |
| [origamiway.com](https://www.origamiway.com/) | A photo per step with text; image URLs are in `data-src` | None on the page | Usable to cross-check. Judge traditional status elsewhere. |
| [origami-instructions.com](https://www.origami-instructions.com/) | A photo per step with "Step N:" text | None on the page | Usable to cross-check, same caveat. |
| [origami-resource-center.com](https://origami-resource-center.com/) | Links to other sites and PDFs, many dead or on web.archive.org | Per link, if at all | A directory, not a source. Many links are by living designers. Judge each linked diagram on its own. |

For the symbols themselves, the reference is the Yoshizawa-Randlett system
([Wikipedia](https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system)). Every site above uses it,
with small differences in line style.

Use two sources when you can. The step text and the drawing on one site sometimes disagree, and a second
site settles it. If a host is blocked by the session's network, have it unblocked first (see CLAUDE.md).
Do not read a copy of the page somewhere else instead.

## Is it traditional? The rule for a living designer's model

Fold only traditional models, or ones whose designer has said you may. A living designer's model is theirs
to publish, even when a free tutorial for it is online: do not reproduce it as a model here.

- **Read the credit on the page, every time.** On origami.me one command gives it (below). Seen on real
  pages: the swan, crane, duck and bird say `Traditional design`. The heart says `Designer unknown`. The
  envelope says `Design: Keiji Kitamura`.
- **The same name is not the same model.** origami.me's envelope is Kitamura's 24-step locking envelope.
  The envelope in this repo is the four-corner blintz, which is traditional. Check that the steps you follow
  are the ones the credit is for.
- **"Designer unknown" is not "traditional".** It means someone designed it and the site does not know who.
  Prefer a traditional model. If you use one, say so in the header (below) so it can be removed if the
  designer is found.
- **A variation keeps its original's designer.** origami.me's licensing page names its butterfly as a
  variation of Akira Yoshizawa's. Treat a variation like the original.
- **No credit on the page** (origamiway, origami-instructions): find the same model on a site that credits
  it. Classics folded for generations (crane, frog, boat, cup, fox face, waterbomb) are traditional;
  anything with a name like "Warrior Crane" or a named person in it is not until shown otherwise.

## Never copy a site's text or images into the repo

The diagrams are copyright even when the model is traditional. origami.me's
[licensing page](https://origami.me/licensing/) says reposting its diagrams, photos or videos needs
permission, and its robots.txt opts out of AI training crawlers. So:

- Fetch only the page you are folding from, into `/tmp`. Do not mirror a site.
- Look at the images, then describe and link. No PNGs, GIFs or pasted step text in the repo.
- Step labels in the model (`label: 'Fold the edges to the centre'`) are your own short words, not the
  site's sentences.

## Fetch a page and pull out each step

One command does it. Give it a folder outside the repository:

```sh
node scripts/fold.mjs diagram https://origami.me/swan/ --out /tmp/fold-work/swan/diagram
```

It prints the page's title, its credit line (`Credit: Traditional design. Diagrams: Nick Robinson. Tutorial:
Origami.me.`), and one line a step with the step's picture files and the start of its words. Then:

1. Open `diagram.png` with the Read tool: every step's line drawing on one sheet.
2. Read `steps.md`: each step's full words. Where the words and the drawing disagree, the drawing wins.
3. Open a step's own `step-NN.png` when you measure a proportion or cannot read an arrow, and its
   `photo-NN.*` when the drawing leaves the layers unclear: the photo is real paper.
4. Where a step has a video, open its `video-NN.png` before you decide which layers move: 12 frames,
   evenly spaced, each with its time. The kimono's step 8 squash could not be read from the drawing and
   the photo; the video showed it. `photo-NN.jpg` is one still from the video.
5. Look in every step for a scissors symbol or the word "cut", now, before any code. A model with a cut
   is not pure folding: the engine has no cut, so the model ends at the step before it (`SKILL.md`,
   rule 8). If the cut comes early, choose another model.

When the site answers with a bot check, the command waits 15, 30 and 60 s and tries again after each,
saying so each time. The whole run can take nearly two minutes: do not give it a short timeout. After
four tries it prints `Tried 4 times over 105 s.` and asks you to wait a minute and run it again.

What each file is, and what the command does on a page it cannot read exactly: `bench.md`, "The diagram".

### Reading a page the command cannot

The command says so in one of three ways:

- **`GUESSED`.** It found "Step N" only in running text and gave each step the next picture. Open
  `page.html` beside `diagram.png` and check that each picture is the drawing of its step, not a photo, an
  advert or the step before.
- **A step with `NO DIAGRAM`.** The step has words but no drawing the command could tell from a photo. Find
  its picture in `page.html` (search for the step's words) and download it yourself:
  `curl -fsSL --retry 3 -o /tmp/fold-work/swan/diagram/step-07.png <url>`.
- **"Found no steps".** Read `page.html` by hand. Site notes: origami-club keeps the drawing in `zu.gif` on
  the `zu.html` page beside the model's `index.html`. origami.guide splits a model over `page/2/`,
  `page/3/`: run the command on each. origamiway lazy-loads its pictures from `data-src`.

A drawing can be a `.png`, `.jpg` or `.gif`; the command turns them all into PNG. Never judge a step from a
file's name alone: look at it.

## Reading the symbols

Read the symbol, then read the step text, then look at the next step's picture. The next picture shows
what the paper looks like after the move, which settles most doubts.

| Symbol | What it looks like | What the paper does |
| --- | --- | --- |
| Edge of paper | Thick solid line | Nothing. Raw edges and folded edges look the same. |
| Existing crease | Thin solid line | A crease made earlier. Often a reference ("to the center crease"). |
| Valley fold | Dashed line (long dashes) | The paper folds toward you along it; the crease sinks like a valley. |
| Mountain fold | Dash and one or two dots, repeating | The paper folds away from you, behind; the crease stands up like a ridge. |
| X-ray line | Fine dotted line | An edge or crease hidden behind paper, or where a fold will land. Some diagrams draw a fold line that runs on behind a flap this way. |
| Fold arrow | Curved arrow, full solid head | Move this paper over to where the head points, in front (valley). |
| Fold behind | Curved arrow, half or hollow head, going behind | The same, behind the model (mountain). |
| Fold and unfold | Arrow with a head at each end (often one solid, one hollow) | Make the crease, then return the paper. The paper is flat again; only the crease stays. The arrow's tail is the corner that moves; the head it reaches first is where that corner goes. |
| Turn over | Arrow looping round on itself | Flip the whole model left to right (or top to bottom if drawn so). |
| Rotate | Two curved arrows in a circle, maybe with "90" or "1/4" | Turn the model in its own plane. The paper does not fold. |
| Repeat | Arrow with one short stroke across it per repeat | Do the same move here (once per stroke). Often "repeat behind". |
| Push | Fat hollow arrow whose head ends on the paper, or a solid triangle head with no stem | Push the paper in here: a reverse fold, sink or squash starts at this point. origami-club's crane step 9 uses the solid triangles. |
| Pull | Fat hollow arrow that starts on the paper and points away | Draw paper out or up. Which end touches the paper tells push from pull. See "pull" below: this is not a reverse fold. |
| Pleat | A valley line and a mountain line side by side, often a zigzag arrow | Two folds in one: forward, then back. |
| Open | Two small arrows pointing apart, or a hollow arrow into a pocket | Separate layers before the next move. |
| Equal | Small matching marks on two lengths or two angles | These lengths (or angles) are the same. Use it to compute, not measure. |
| Circled points | Circles on two points | Bring these two points together. |
| Scissors | A small pair of scissors on a line, often with a solid line to cut along | Cut the paper. The engine cannot: the model stops before this step. |

Line styles vary. On origami.me (Nick Robinson's drawings) a valley line is long dashes and a mountain line
is a long dash then two dots. A fold line may be drawn only where it crosses the flap, as a short mark: on
swan step 7 it is one dash across the point.

## The words and what they mean for the paper

| Diagram says | What happens | In this engine |
| --- | --- | --- |
| Fold | One part turns 180° about one line. | `s.fold(a, b, { side, toward })` |
| Fold and unfold / crease / pinch | Fold, then return it. A pinch creases only a short bit at an edge. | Two steps, then `s.attach(moved, s.hinge(a, b, side, -toward, 180))`. A pinch is a reference, not a motion: compute the point and skip it. |
| Mountain fold, fold behind | Fold away from you. | `s.fold` with the other `toward`. |
| Mountain fold the model in half | Both halves of an already folded model go together. Still one plain fold. | `s.fold` on everything. Not a reverse fold. |
| Turn over | A change of view. | `pose: { ry: +180 }`. "Toward you" swaps sides after it. |
| Rotate | A change of view. | `pose: { rz: ... }`. Fold lines after it are still in model space. |
| Top flap, one layer | Only the front layer moves. | `where:` naming those faces; the line would cut every layer otherwise. |
| Along the existing crease | The line is a crease you already made. | Reuse the same two points. |
| Inside reverse fold, pocket fold | A point on a folded-in-half model turns inside out and goes between its own two layers. | `s.insideReverse(...)`. Needs the true spine. |
| Outside reverse fold | The point wraps round the outside of its layers. | No exact motion yet. `s.reverse(..., { kind: 'outside' })` exists but its crease opens on the way. |
| Pull ... up and flatten | A point already folded back over the model swings out and up; the crease at its base moves round. | `s.pull(...)` (swan.ts). Not a reverse fold. |
| Squash, open and squash | Lift a flap upright, open its layers, press it flat so its spine lands on the centre. | `vertex()`: `folds.md`, `fold-squash-flap.ts`. |
| Fold the edge down, the corners pull out | An edge folds over a flap folded earlier; the flap's corners open and are pressed flat into triangles. | `vertex()`: `folds.md`, `fold-windmill-base.ts`. |
| Rabbit ear | Two edges fold in to a crease, the point between them stands up and folds to one side. | whale.ts. |
| Petal fold | Lift one layer of a point up along a crease, the sides fold in. | crane.ts. |
| Sink | A point is pushed down into the model, inside out. | Not possible yet. Say so. |
| Cut, scissors | The paper is cut. | Not possible. The model ends at the step before. |
| Write, draw or decorate | Nothing folds. | Leave it out: `F.compile({ leftOut: { 5: 'writes the fortunes' } })`. A turn-over in the same step is still a step. |
| Open it in your hand, play with it | The finished model opens into 3D. | Leave the last step out the same way, with the reason. |
| Inflate, shape, curve | Paper curves or opens into 3D. | Not possible. Every step ends flat. |
| No exact reference point | The designer leaves it to you. | Measure it off the drawing (below). |

The three that were got wrong here, each more than once:

- **Pull is not a reverse fold.** In a reverse fold the point turns inside out between its own layers, and
  the step has a push arrow or the words "reverse fold". In a pull the point was folded back over the body
  earlier, the model was folded in half round it, and the step says "pull up" with a pull arrow. The swan's
  step 9 is a pull: a hollow arrow lifting the neck, and a mountain line at its base.
- **A mountain fold of a folded model is a plain fold.** Swan step 8 draws a mountain line down the middle
  with a fold-behind arrow: the whole model folds in half, both layers together. It does not tuck anything.
- **In a fold and unfold, the arrow still names the corner that moves.** The fortune teller folded the
  opposite corner onto it, twice. The crease is the same and the check passes, but the hand is not the
  diagram's. Put the fold's `side` on the corner at the arrow's tail.

A drawing can also be the mirror image of the model the earlier steps make. The butterfly's drawing 15
is the mirror image of the model after the turn-over that drawings 13 and 14 show: it puts the nearer
wing on the right. Follow the paper: find the flap with `stack`, fold it where it lies (there the flap
folds to the left on screen), and say in the header that the step is mirrored from the drawing.

## Measuring a proportion off a diagram

First look for an exact reference. "To the center crease", "to the top corner", "to the nearest
horizontal line", equal marks: each is geometry, so compute it. Measure only when the step text says there
is no reference, or the drawing shows a position the text does not name.

**Each picture has its own scale.** The pictures of one diagram are often not drawn to one scale, and a
picture can change scale from one step to the next. Take each picture's scale from something in it whose
length you know in model units: the sheet's edge, a diagonal, a fold made earlier at a known place. Never
carry a scale over from another picture. When two pictures disagree about a position, the later one and
the photo decide.

Then measure on the drawing for that step, against lengths in the same picture. The bench has the tools,
with nothing to install:

1. **Find the lines along one row or column of pixels.** Pick a row that crosses the fold line and the two
   ends you measure from, and run `measure`:

   ```
   $ node scripts/fold.mjs measure step-03.png row 250
   step-03.png, 500 x 500 pixels. Dark runs (grey below 80, 0 is black, 255 white) across row y = 250, x from 0 to 499:
       137 to 137
       193 to 194   middle 193.5
       372 to 372
       376 to 376

   A line is the middle of its run. Lines that meet at a point make a wide run: take its end, not its middle.
   ```

   That is the cup's step 3. `col 156` scans down at x = 156 instead. `--dark 120` counts lighter greys as
   lines too, for faint drawings. A transparent pixel counts as white.

2. **Read a proportion by eye, or check which run is which line,** with `zoom`:

   ```
   $ node scripts/fold.mjs zoom step-03.png --box 120,200,80,60
   step-03-zoom-120-200-80-60.png
   step-03.png pixels 120 to 199 across and 200 to 259 down, each drawn 15 x 15. ...
   ```

   It writes the box enlarged, pixels kept square, with a ruler on all four edges in the picture's own pixel
   numbers: a tick marks the left or top edge of its pixel. Without `--box` it zooms the whole picture;
   `--scale k` sets the enlargement, `--out <file>` the file. The file's name starts with `step-`, so a later
   `diagram` run into the same folder deletes it.

3. **Work out the fraction** of a length in the same picture. On the swan's step 7 the neck lies along
   y = 250 with its tip on the left:

   ```
   $ node scripts/fold.mjs measure step-07.png row 250
   step-07.png, 500 x 500 pixels. Dark runs (grey below 80, 0 is black, 255 white) across row y = 250, x from 0 to 499:
        25 to 34    middle 29.5
        64 to 79    middle 71.5
       154 to 158   middle 156
       180 to 193   middle 186.5
       198 to 205   middle 201.5
       227 to 467   middle 347
       469 to 470   middle 469.5
   ```

   The tip is at x = 25 (the left end of the first run: lines meeting at a point make a wide run), the
   fold mark at 156, the neck's base at 469. (156 − 25) / (469 − 25) = 0.295 of the neck from its tip.

4. **Write it as a named constant**, with what was measured, on which step, and the pixel numbers. Then the
   next person can check it. From `snippets/diagrams-source.ts`:

   ```ts
   /**
    * How much of the neck folds back for the head, as a fraction of the neck from its tip.
    * Measured on origami.me's step 7 diagram (500 px wide) with `fold.mjs measure step-07.png row 250`:
    * the tip is at x = 25, the neck's base at x = 469, the fold mark at x = 156.
    * (156 − 25) / (469 − 25) = 0.295, written to two decimals. The step text says there is no exact
    * reference point, so this is the diagram's choice, not a rule.
    */
   const HEAD = 0.29;
   ```

   and use it as a fraction of a length in model space: `s.fold([-1, 1 - HEAD], [1, 1 - HEAD], ...)`.

Cautions, each from a real case:

- **Measure a fraction of a length in the same picture**, never raw pixels, and never with a scale taken
  from another picture.
- **Image y runs down; model y runs up.** And the drawing shows the model as it lies now (after turns and
  rotations), so map the picture's directions onto model space before you use the number.
- **Teaching drawings can be stretched.** origami.me's beginner guide says its technique drawings are
  "intentionally exaggerated and distorted" to show the layers. Measure on the model's own steps, and check
  against the photo where there is one.
- **Two decimals are enough.** The drawing is not more exact than that.

## What to write in the model file's header

The header comment is where the next person learns where the folds came from. Write:

1. What the model is, and that it is traditional (or the designer, if they gave permission).
2. The source: site, page title, URL.
3. The credit line exactly as the page gives it.
4. Which steps you followed, and every step you left out, merged or changed, with the reason. Declare the
   left-out ones in the code as well, `F.compile({ leftOut: { 2: 'a pinch, only a reference point' } })`,
   so `check` and `render --beside` show them as left out, not missing.
5. Which numbers are measured (and name the constants) and which are exact.
6. The sheet coordinates, and which side faces the viewer at the start.

From `snippets/diagrams-source.ts`:

```ts
/**
 * Source: origami.me, "How to Fold an Easy Origami Swan", https://origami.me/swan/
 * Credit on the page: "Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."
 * Followed: steps 2 to 7. Left out: step 1 (a crease the later folds do not need) and step 6
 * (a rotation of the paper, done here with the view instead).
 * Measured: HEAD, off the step 7 diagram (see below). Everything else is exact: each fold has a
 * named reference ("to the center crease", "to the top corner").
 */
```

Give each step's `diagram:` the step number on the source, so a reader can put the two side by side
(`F.step({ diagram: 7, label: 'Fold the tip back for the head', ... })`). Two engine steps for one diagram
step share the number. A number left out of every step must be in `leftOut`, with the reason. The show and
the outro carry the number of the last step folded.

## Before you write any code

- The credit says traditional (or you have the designer's word), and you wrote it down.
- You have every step's text and drawing in `/tmp`, and you have looked at each drawing.
- For each step you know the verb (fold, crease, pull, reverse, squash) and which layers move.
- You know which numbers are exact and which you will measure.
- You know which steps the engine cannot do (a cut, sink, outside reverse, inflate), and you have said so
  instead of faking them. The model ends at the step before the first of them.
- You know which steps fold nothing (writing on the paper, opening it in the hand), to leave out.
