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

Put everything under `/tmp`. Never in the repository.

```sh
mkdir -p /tmp/fold-work/swan && cd /tmp/fold-work/swan
curl -sL -o page.html https://origami.me/swan/
grep -o '"creditText":"[^"]*"' page.html | head -1
```

That prints `"creditText":"Traditional design. Diagrams: Nick Robinson. Tutorial: Origami.me."`.

On origami.me each step is a `<div class="wp-block-group is-style-group-step">` holding an `<h3>Step N</h3>`,
a link to the photo, a link to the diagram, and a `<p>` of text. Save this as `/tmp/fold-work/steps.py`:

```python
import html, re, sys
page = open(sys.argv[1], encoding='utf8').read()
for group in page.split('<div class="wp-block-group is-style-group-step">')[1:]:
    group = re.sub(r'<noscript>.*?</noscript>', '', group.split('<h2')[0], flags=re.S)
    head = re.search(r'<h3[^>]*>(.*?)</h3>', group, re.S)
    name = re.sub(r'<[^>]+>', '', head.group(1)).strip() if head else '?'
    links = re.findall(r'<a href="([^"]+\.(?:png|jpe?g|gif|webp))"', group)
    text = [html.unescape(re.sub(r'<[^>]+>', '', p)).strip() for p in re.findall(r'<p[^>]*>(.*?)</p>', group, re.S)]
    print(name, '|', ' '.join(t for t in text if t))
    for link in links: print('   ', link)
```

Run it with `python3 -I /tmp/fold-work/steps.py page.html` (`-I` so nothing in the download folder can
load as a module). On the swan it prints, among others:

```
Step 7 | Fold the top flap’s left corner to the right. There is no exact reference point, so fold it to your preferred position. This will become the swan’s head.
    https://origami.me/wp-content/uploads/2026/06/origami-swan-step-7.gif
    https://origami.me/wp-content/uploads/2026/06/origami-swan-diagram-step-7.png
```

The `-diagram-step-N.png` link is the line drawing. The other is a photo or GIF of real paper. The last group
("Completed!") holds the finished model's picture. Download the drawings and look at them with the Read tool:

```sh
for n in $(seq 1 10); do curl -sL -o step-$n.png https://origami.me/wp-content/uploads/2026/06/origami-swan-diagram-step-$n.png; done
```

Other sites need their own few lines. origami-club: the diagram page is `zu.html` beside the model's
`index.html`, and the drawing is `zu.gif`. origami.guide: fetch `page/2/`, `page/3/` too. origamiway: take
the `data-src` URLs.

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
| Fold and unfold | Arrow with a head at each end (often one solid, one hollow) | Make the crease, then return the paper. The paper is flat again; only the crease stays. |
| Turn over | Arrow looping round on itself | Flip the whole model left to right (or top to bottom if drawn so). |
| Rotate | Two curved arrows in a circle, maybe with "90" or "1/4" | Turn the model in its own plane. The paper does not fold. |
| Repeat | Arrow with one short stroke across it per repeat | Do the same move here (once per stroke). Often "repeat behind". |
| Push | Fat hollow arrow whose head ends on the paper, or a solid triangle head with no stem | Push the paper in here: a reverse fold, sink or squash starts at this point. origami-club's crane step 9 uses the solid triangles. |
| Pull | Fat hollow arrow that starts on the paper and points away | Draw paper out or up. Which end touches the paper tells push from pull. See "pull" below: this is not a reverse fold. |
| Pleat | A valley line and a mountain line side by side, often a zigzag arrow | Two folds in one: forward, then back. |
| Open | Two small arrows pointing apart, or a hollow arrow into a pocket | Separate layers before the next move. |
| Equal | Small matching marks on two lengths or two angles | These lengths (or angles) are the same. Use it to compute, not measure. |
| Circled points | Circles on two points | Bring these two points together. |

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
| Squash, open and squash | Lift a flap upright, open its layers, press it flat so its spine lands on the centre. | `squash()` in frog.ts. |
| Rabbit ear | Two edges fold in to a crease, the point between them stands up and folds to one side. | whale.ts. |
| Petal fold | Lift one layer of a point up along a crease, the sides fold in. | crane.ts. |
| Sink | A point is pushed down into the model, inside out. | Not possible yet. Say so. |
| Inflate, shape, curve | Paper curves or opens into 3D. | Not possible. Every step ends flat. |
| No exact reference point | The designer leaves it to you. | Measure it off the drawing (below). |

The two that were got wrong here, both more than once:

- **Pull is not a reverse fold.** In a reverse fold the point turns inside out between its own layers, and
  the step has a push arrow or the words "reverse fold". In a pull the point was folded back over the body
  earlier, the model was folded in half round it, and the step says "pull up" with a pull arrow. The swan's
  step 9 is a pull: a hollow arrow lifting the neck, and a mountain line at its base.
- **A mountain fold of a folded model is a plain fold.** Swan step 8 draws a mountain line down the middle
  with a fold-behind arrow: the whole model folds in half, both layers together. It does not tuck anything.

## Measuring a proportion off a diagram

First look for an exact reference. "To the center crease", "to the top corner", "to the nearest
horizontal line", equal marks: each is geometry, so compute it. Measure only when the step text says there
is no reference, or the drawing shows a position the text does not name.

Then measure on the drawing for that step, against edges in the same picture:

1. Open the PNG with Read and pick a row or column of pixels that crosses the fold line and the two ends you
   measure from.
2. Find the dark pixels on it. Save this as `/tmp/fold-work/measure.py` (it needs Pillow):

   ```python
   import sys
   from PIL import Image
   img = Image.open(sys.argv[1]).convert('L')
   axis, at = sys.argv[2], int(sys.argv[3])          # row 250: scan across at y = 250; col 156: scan down at x = 156
   n = img.width if axis == 'row' else img.height
   dark = [i for i in range(n) if img.getpixel((i, at) if axis == 'row' else (at, i)) < 80]
   runs, start = [], None
   for i, d in enumerate(dark):
       if start is None: start = d
       if i + 1 == len(dark) or dark[i + 1] != d + 1:
           runs.append((start, d)); start = None
   print(runs)
   ```

3. Run it and take the middle of each run as the line's position. On swan step 7, the neck lies along
   y = 250 with its tip on the left:

   ```
   $ python3 -I measure.py step-7.png row 250
   [(25, 34), (64, 79), (154, 158), (180, 193), (198, 205), (227, 467), (469, 470)]
   $ python3 -I measure.py step-7.png row 215
   [(62, 65), (154, 158), (181, 191), (468, 470)]
   ```

   The tip is at x = 26 (the left end of the first run; lines meeting at a point make a wide run), the fold
   mark at 156, the neck's base at 469. (156 − 26) / (469 − 26) = 0.29 of the neck from its tip.

4. Write it as a named constant, with what was measured, on which step, and the pixel numbers. Then the next
   person can check it. From `snippets/diagrams-source.ts`:

   ```ts
   /**
    * How much of the neck folds back for the head, as a fraction of the neck from its tip.
    * Measured on origami.me's step 7 diagram (500 px wide): the tip is at x = 26, the neck's base at
    * x = 469, the fold mark at x = 156. (156 − 26) / (469 − 26) = 0.29. The step text says there is
    * no exact reference point, so this is the diagram's choice, not a rule.
    */
   const HEAD = 0.29;
   ```

   and use it as a fraction of a length in model space: `s.fold([-1, 1 - HEAD], [1, 1 - HEAD], ...)`.

Cautions, each from a real case:

- **Measure a fraction of a length in the same picture**, never raw pixels. Each step is drawn at its own
  scale.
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
4. Which steps you followed, and every step you left out, merged or changed, with the reason.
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
step share the number. A skipped number shows the step was left out.

## Before you write any code

- The credit says traditional (or you have the designer's word), and you wrote it down.
- You have every step's text and drawing in `/tmp`, and you have looked at each drawing.
- For each step you know the verb (fold, crease, pull, reverse, squash) and which layers move.
- You know which numbers are exact and which you will measure.
- You know which steps the engine cannot do (sink, outside reverse, inflate), and you have said so instead
  of faking them.
