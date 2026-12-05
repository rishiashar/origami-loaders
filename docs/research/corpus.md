# A catalogue of traditional models for the fold engine

Written 4 December 2026 on the branch `fold-skill`, after rounds 1 and 2 (`evals/REPORT.md`). The same data, one
object per model, is in `docs/research/corpus.json`.

**Critic's pass, 5 December, at commit `4567d09`.** Checked against the repository, against REPORT.md as it
now stands, and against two origami.me pages fetched once each (licensing and butterfly), more than eight
seconds apart, with no bot check. Corrected in place:
- `Folder.split` is `StepBuilder.split`.
- The butterfly row: step 15 is a plain fold, and only its spread into 3D may be left out. The "not
  settled" note is settled by the repair.
- The butterfly's credit is in doubt.
- REPORT.md's limits list now has seven items, not eight. The local reverse fold left it as fixed, and the
  item numbers below are updated.
- Squashes now have `vertex()`.
- The catalogue's words have no "crimp" or "sink", though `SKILL.md` rule 8 names both as things the engine
  cannot do.

`docs/research/corpus.json` is not corrected. Its butterfly note still says "not settled".

What it is for: picking unseen test models for the skill, and choosing which missing folds to build next. It
lists 65 traditional models. None is one of the ten in `src/models/`. Sixteen of them have already been used
(rounds 1 and 2, the skill's walkthrough, a snippet) and are marked; they can never be unseen tests again.

## How the models were chosen

- **Traditional only.** origami.me puts a "Designer" field on every tutorial. Its own text under that field
  says a traditional model is a classic passed down through generations that belongs to everyone. I took every
  page whose Designer field reads "Traditional". Of the 181 pages in origami.me's sitemap that I read, 68 say
  Traditional, 83 name a designer (Nick Robinson, Francesco Mancini, Yoshizawa and others; all left out), 4
  say "Unknown", and 26 have no field (round-up articles, how to cut a pentagon, and the like).
- **"Unknown" is not "Traditional".** Two "Unknown" pages are kept and marked: the 12-step heart (the brief
  names it as fine) and the Santa hat. Neither is used in the twelve tests below. The "Yoshizawa butterfly" is
  left out because its name credits a designer. The Christmas star had no steps on its page. (Critic: the
  site's licensing page, https://origami.me/licensing/, says "our butterfly" is a variation of Akira
  Yoshizawa's Butterfly. If that means the butterfly page used in round 2, which says "Traditional design",
  then that model is a variation of a designer's model too. I could not tell which page it means.)
- **Not the ten built here.** Read from the header comments in `src/models/`. Left out as the same model:
  origami.me's crane (the built crane follows the classic diagram of the same model), swan, whale and jumping
  frog (each header says it follows origami.me). Kept as different models with the same subject: the classic
  paper boat (the built boat is a three-fold sailboat), the 12-step heart (the built heart is four folds and a
  blunting), the paper envelope (the built envelope is a blintz), and the traditional frog (a frog base, not the
  built jumping frog).
- **A public diagram.** Two Traditional pages are members-only until mid-December: the bamboo letterfold and
  the coaster. The coaster is left out. The bamboo letterfold is kept with the diagram on
  origami-instructions.com, which gives no designer; its traditional status rests on origami.me's page.
- **One more site tried.** origami-instructions.com says its table is "a traditional origami table", but the
  table starts from a base on another page, and that page answered with a bot check. The table is left out.

## How each page was confirmed

- An earlier run of this task fetched all 181 origami.me pages at about 05:16 UTC and parsed each one's
  Designer field, difficulty and step text (scratch: `/tmp/fold-work/research-corpus/pages.json`).
- This run fetched each catalogue page again with curl, one at a time, about 11 seconds apart, between 20:41 and 20:53 UTC. For each I checked that the page was not the bot check, that the Designer field still says
  Traditional (or Unknown where marked), that the numbered steps run to the count given here, and that the page
  carries diagram pictures (named `...-diagram-step-N` or similar) for its steps. All 64 origami.me pages passed all four checks; none hit the bot check. Every page had at least as many diagram pictures as numbered steps.
- Steps are the page's own numbered steps. Where a page has several parts (the basket's handle, the box's lid,
  the kusudama's assembly, the rose's leaf), the count and the note say which part.
- Nothing from the pages is copied here: each model is described in my own words, and the diagrams are named by
  URL only.

## The words used

**Start**: the paper at step 1. **Steps**: the page's numbered steps. **Techniques**: the project's words, from
`skills/fold/reference/folds.md`, plus four it has no word for yet: `tuck` (now `s.tuck`), `swivel`, `cut`,
`two sheets`.

**Engine today**, using the report's list of what the engine cannot do (no outside reverse fold, no cut, no
opening into 3D):

- **ready**: every diagram step can be folded with the engine as it is. That includes squashes, petal folds and
  swivels, which had no call of their own and had to be worked out each time (`folds.md`, "What cannot be done
  yet"), as the kimono's and the crane's authors did. Their cost shows in the difficulty, not here. (Critic,
  at `4567d09`: a squash is now one `vertex()` call, and `folds.md` teaches it that way. Petal folds and rabbit
  ears still have no call; `folds.md` still lists them under "What cannot be done yet". A swivel turns about
  one point and I believe `vertex()` fits it, but `folds.md` does not say so.)
- **Crimps and sinks are not in these words.** `SKILL.md` rule 8 says the engine has no exact motion for
  either. The catalogue's technique column never names them. I searched the step text cached by the earlier
  run of this task (`/tmp/fold-work/research-corpus/pages.json`) for every Traditional and Unknown page:
  no page names a crimp or a sink. Four pages use the word pleat:
  - the parrot (step 9, on a flat flap);
  - the turtle (steps 15 and 18, the tail);
  - the vase (steps 11 and 12);
  - the sitting crane (step 21, pulling out the pleated wings).

  The catalogue also marks the fan, the leaf and the basket as pleated; their step text does not use the
  word. A pleat folded through a flap that is already folded is a crimp. I did not check the pictures, so a
  crimp drawn but not named would not show here.
- **ready to the end; step N opens it into 3D and is left out**: as the skill allows (`SKILL.md` rule 8) and
  as the duck, cup, helmet and seal did in the rounds. The model ends flat.
- **blocked: needs ...**: a step the engine cannot do comes before the end. The column "first step it cannot
  do" gives that step. `3D before the end` means a step leaves the paper standing, opened or curved and later
  steps carry on from there (every step must end flat: `fold` and `split` in `src/fold.ts` skip faces that are
  not flat).

**Difficulty**, for this engine and an agent with the skill, not for a person: 1 plain folds; 2 plain folds with
a tuck or one inside reverse fold; 3 one kind of compound fold, or thick layers, or a long run; 4 several
compound folds (squash, petal, swivel) or small reverse-folded points; 5 a long model with many compound folds,
or one that is blocked early. It is my judgement from the step text and the two rounds, not measured.

## The catalogue

Ordered: unused and ready first, then unused and blocked, then used; easiest first within each. "(scissors)"
marks a page that is not pure folding.

| Model | Diagram | Start | Steps | Techniques | Engine today | First step it cannot do | Difficulty | Used |
|---|---|---|---|---|---|---|---|---|
| Bamboo letterfold | [www.origami-instructions.com/origami-bamboo-letterfold.html](https://www.origami-instructions.com/origami-bamboo-letterfold.html) | A4 rectangle | 10 | crease, plain folds, turn over, tuck | ready | none | 2 |  |
| Santa hat (designer: Unknown) | [origami.me/santa-hat/](https://origami.me/santa-hat/) | square, coloured side up | 13 | crease, plain folds, turn over, tuck | ready | none | 2 |  |
| Wallet | [origami.me/wallet/](https://origami.me/wallet/) | square, white side up | 13 | crease, plain folds, turn over, tuck | ready | none | 2 |  |
| Candy box | [origami.me/candy-box/](https://origami.me/candy-box/) | square, white side up, diamond | 22 | crease, turn over, preliminary base, plain folds, tuck | ready to the end; step 22 opens it into 3D and is left out | 22 | 3 |  |
| Fan | [origami.me/fan/](https://origami.me/fan/) | rectangle or square, both sides coloured | 11 | crease, pleat, turn over, plain folds, tuck, 3D final shape | ready to the end; step 11 opens it into 3D and is left out | 11 | 3 |  |
| Flapping bird | [origami.me/bird/](https://origami.me/bird/) | square, coloured side up | 17 | crease, turn over, preliminary base, petal, bird base, pull, inside reverse | ready | none | 3 |  |
| Happi coat | [origami.me/happi/](https://origami.me/happi/) | rectangle 1:2, white side up | 9 | plain folds, crease, turn over, squash, tuck | ready | none | 3 |  |
| Heart (12-step) (designer: Unknown) | [origami.me/heart/](https://origami.me/heart/) | square, white side up | 12 | crease, plain folds, turn over, swivel | ready | none | 3 |  |
| Leaf | [origami.me/leaf/](https://origami.me/leaf/) | square, coloured side up | 11 | plain folds, pleat, 3D final shape | ready to the end; step 11 opens it into 3D and is left out | 11 | 3 |  |
| Necktie | [origami.me/necktie/](https://origami.me/necktie/) | square, white side up, diamond | 10 | crease, kite, plain folds, turn over, squash, tuck | ready | none | 3 |  |
| Rose (flat) | [origami.me/rose/](https://origami.me/rose/) | square, white side up | 10 | crease, blintz, plain folds, 3D final shape | ready to the end; step 10 opens it into 3D and is left out | 10 | 3 |  |
| Waterbomb | [origami.me/waterbomb/](https://origami.me/waterbomb/) | square, coloured side up | 9 | crease, turn over, waterbomb base, plain folds, tuck, inflate | ready to the end; step 9 opens it into 3D and is left out | 9 | 3 |  |
| Crow | [origami.me/crow/](https://origami.me/crow/) | square, coloured side up | 17 | crease, turn over, preliminary base, petal, bird base, plain folds, inside reverse | ready | none | 4 |  |
| Hydrangea | [origami.me/hydrangea/](https://origami.me/hydrangea/) | square, coloured side up, diamond | 14 | crease, turn over, preliminary base, plain folds, inside reverse | ready | none | 4 |  |
| Lantern | [origami.me/lantern/](https://origami.me/lantern/) | square, white side up | 5 | crease, blintz, turn over, swivel | ready | none | 4 |  |
| Pajarita | [origami.me/pajarita/](https://origami.me/pajarita/) | square, white side up | 13 | crease, blintz, turn over, swivel, plain folds | ready | none | 4 |  |
| Paper envelope | [origami.me/paper-envelope/](https://origami.me/paper-envelope/) | rectangle (letter paper) | 14 | crease, plain folds, swivel, tuck | ready | none | 4 |  |
| Sanbo box | [origami.me/sanbou-box/](https://origami.me/sanbou-box/) | square, white side up | 13 | crease, blintz, turn over, preliminary base, squash, plain folds, 3D final shape | ready to the end; step 13 opens it into 3D and is left out | 13 | 4 |  |
| Star box | [origami.me/star-box/](https://origami.me/star-box/) | square, white side up | 15 | crease, turn over, preliminary base, squash, plain folds, 3D final shape | ready to the end; step 15 opens it into 3D and is left out | 15 | 4 |  |
| Traditional boat | [origami.me/traditional-boat/](https://origami.me/traditional-boat/) | rectangle, about A4 | 8 | crease, plain folds, tuck, 3D final shape | ready to the end; step 8 opens it into 3D and is left out | 8 | 4 |  |
| Camellia | [origami.me/camellia/](https://origami.me/camellia/) | square, white side up | 13 | crease, plain folds, inside reverse, squash, tuck | ready | none | 5 |  |
| Five-petal lily (scissors) | [origami.me/5-petal-lily/](https://origami.me/5-petal-lily/) | regular pentagon, white side up | 12 | crease, squash, inside reverse, plain folds | ready | none | 5 |  |
| Iris | [origami.me/iris/](https://origami.me/iris/) | square, white side up | 18 | crease, turn over, preliminary base, squash, petal, swivel, plain folds, 3D final shape | ready to the end; step 18 opens it into 3D and is left out | 18 | 5 |  |
| Lazy Susan | [origami.me/lazy-susan/](https://origami.me/lazy-susan/) | square, white side up | 18 | crease, turn over, blintz, plain folds, inside reverse, 3D final shape | ready to the end; step 17 opens it into 3D and is left out | 17 | 5 |  |
| Lily | [origami.me/lily/](https://origami.me/lily/) | square, coloured side up | 20 | crease, turn over, preliminary base, squash, petal, plain folds, 3D final shape | ready to the end; step 20 opens it into 3D and is left out | 20 | 5 |  |
| Sitting crane | [origami.me/sitting-crane/](https://origami.me/sitting-crane/) | square, white side up | 21 | crease, turn over, preliminary base, petal, bird base, plain folds, pleat, inside reverse, 3D final shape | ready to the end; step 21 opens it into 3D and is left out | 21 | 5 |  |
| Traditional frog | [origami.me/traditional-frog/](https://origami.me/traditional-frog/) | square, white side up | 19 | crease, turn over, preliminary base, squash, petal, plain folds, inside reverse | ready | none | 5 |  |
| Vase | [origami.me/vase/](https://origami.me/vase/) | square, coloured side up | 22 | crease, turn over, pleat, petal, plain folds, tuck, 3D final shape | ready to the end; step 22 opens it into 3D and is left out | 22 | 5 |  |
| Balloon rabbit | [origami.me/balloon-rabbit/](https://origami.me/balloon-rabbit/) | square, coloured side up | 15 | crease, turn over, waterbomb base, plain folds, tuck, inflate, 3D final shape | blocked: needs 3D before the end, inflate | 14 | 4 |  |
| Chicken | [origami.me/chicken/](https://origami.me/chicken/) | square, white side up, diamond | 17 | crease, plain folds, inside reverse, squash, turn over, outside reverse | blocked: needs outside reverse | 17 | 4 |  |
| Horse (scissors) | [origami.me/horse/](https://origami.me/horse/) | square, coloured side up, diamond | 20 | crease, turn over, preliminary base, cut, plain folds, inside reverse | blocked: needs cut | 8 | 4 |  |
| Ninja star | [origami.me/ninja-star/](https://origami.me/ninja-star/) | two squares, white side up | 11 | crease, plain folds, turn over, tuck, two sheets | blocked: needs two sheets | 1 | 4 |  |
| Persimmon | [origami.me/persimmon/](https://origami.me/persimmon/) | square, coloured side up, diamond | 15 | crease, turn over, preliminary base, inside reverse, plain folds, inflate, 3D final shape | blocked: needs 3D before the end, inflate | 14 | 4 |  |
| Tulip | [origami.me/tulip/](https://origami.me/tulip/) | square, coloured side up | 16 | crease, turn over, waterbomb base, plain folds, tuck, inflate, 3D final shape | blocked: needs inflate, 3D before the end | 15 | 4 |  |
| Basket (scissors) | [origami.me/basket/](https://origami.me/basket/) | square, cut into a 3:4 piece and a strip | 20 | crease, cut, pleat, turn over, preliminary base, plain folds, tuck, inside reverse, two sheets, 3D final shape | blocked: needs cut, two sheets, 3D before the end | 3 | 5 |  |
| Bellflower | [origami.me/bellflower/](https://origami.me/bellflower/) | square, coloured side up, diamond | 21 | crease, turn over, preliminary base, inside reverse, petal, 3D final shape | blocked: needs 3D before the end | 17 | 5 |  |
| Box (masu) | [origami.me/box/](https://origami.me/box/) | square, white side up | 10 | crease, blintz, 3D final shape | blocked: needs 3D before the end | 7 | 5 |  |
| Celebration crane | [origami.me/celebration-crane/](https://origami.me/celebration-crane/) | square, diamond | 28 | crease, turn over, preliminary base, petal, squash, plain folds, outside reverse, inside reverse, 3D final shape | blocked: needs outside reverse | 22 | 5 |  |
| Crab (scissors) | [origami.me/crab/](https://origami.me/crab/) | square, coloured side up | 32 | crease, turn over, preliminary base, squash, petal, cut, plain folds, tuck | blocked: needs cut | 17 | 5 |  |
| Dolphin (scissors) | [origami.me/dolphin/](https://origami.me/dolphin/) | square, diamond | 17 | crease, fish base, turn over, plain folds, cut, swivel | blocked: needs cut | 11 | 5 |  |
| Dragonfly (scissors) | [origami.me/dragonfly/](https://origami.me/dragonfly/) | square, coloured side up | 17 | crease, turn over, preliminary base, petal, squash, outside reverse, inside reverse, cut, 3D final shape | blocked: needs outside reverse, cut, 3D before the end | 13 | 5 |  |
| Imoseyama (two joined cranes) (scissors) | [origami.me/imoseyama-cranes/](https://origami.me/imoseyama-cranes/) | half a square (1:2), cut | 29 | cut, crease, turn over, bird base, plain folds, swivel, inside reverse, 3D final shape | blocked: needs cut | 13 | 5 |  |
| Kusudama chrysanthemum | [origami.me/kusudama-chrysanthemum/](https://origami.me/kusudama-chrysanthemum/) | six squares, white side up | 14 | crease, turn over, blintz, plain folds, squash, two sheets, 3D final shape | blocked: needs two sheets, 3D before the end | 14 | 5 |  |
| Lotus | [origami.me/lotus/](https://origami.me/lotus/) | square, white side up | 16 | crease, blintz, turn over, plain folds, 3D final shape | blocked: needs 3D before the end | 10 | 5 |  |
| Lucky star | [origami.me/star/](https://origami.me/star/) | long narrow strip | 9 | tuck, plain folds, inflate | blocked: needs knot, inflate | 1 | 5 |  |
| Phoenix | [origami.me/phoenix/](https://origami.me/phoenix/) | square, coloured side up | 26 | crease, turn over, plain folds, inside reverse, petal, 3D final shape | blocked: needs 3D before the end | 20 | 5 |  |
| Sea turtle (scissors) | [origami.me/sea-turtle/](https://origami.me/sea-turtle/) | square, coloured side up, diamond | 27 | crease, turn over, preliminary base, petal, plain folds, inside reverse, cut, squash | blocked: needs cut | 24 | 5 |  |
| Swallow (scissors) | [origami.me/swallow/](https://origami.me/swallow/) | square, coloured side up, diamond | 23 | crease, turn over, preliminary base, petal, bird base, plain folds, swivel, cut | blocked: needs cut | 22 | 5 |  |
| Turtle | [origami.me/turtle/](https://origami.me/turtle/) | square, white side up | 19 | crease, turn over, plain folds, swivel, pleat, 3D final shape | blocked: needs 3D before the end | 15 | 5 |  |
| Cat face | [origami.me/cat-face/](https://origami.me/cat-face/) | square, white side up, diamond | 8 | plain folds, turn over, tuck | ready | none | 1 | skill walkthrough |
| Christmas tree | [origami.me/christmas-tree/](https://origami.me/christmas-tree/) | square, white side up | 8 | crease, kite, plain folds, turn over | ready | none | 1 | round 1 |
| Cicada | [origami.me/cicada/](https://origami.me/cicada/) | square, white side up, diamond | 7 | plain folds | ready | none | 1 | round 1 |
| Cup | [origami.me/cup/](https://origami.me/cup/) | square, white side up, diamond | 7 | plain folds, crease, tuck, 3D final shape | ready to the end; step 7 opens it into 3D and is left out | 7 | 1 | round 2 and a snippet |
| Fish | [origami.me/fish/](https://origami.me/fish/) | square, white side up | 8 | plain folds, turn over | ready | none | 1 | round 2 |
| Duck | [origami.me/duck/](https://origami.me/duck/) | square, white side up | 13 | crease, kite, plain folds, turn over, inside reverse, 3D final shape | ready to the end; step 13 opens it into 3D and is left out | 13 | 2 | round 1 |
| Fortune teller | [origami.me/fortune-teller/](https://origami.me/fortune-teller/) | square, white side up | 11 | crease, blintz, turn over, plain folds, 3D final shape | ready to the end; step 11 opens it into 3D and is left out | 11 | 2 | round 2 |
| Pigeon | [origami.me/pigeon/](https://origami.me/pigeon/) | square, white side up | 11 | crease, plain folds, turn over, inside reverse | ready | none | 2 | round 1 |
| Samurai helmet | [origami.me/samurai-helmet/](https://origami.me/samurai-helmet/) | square, white side up, diamond | 8 | plain folds, tuck, 3D final shape | ready to the end; step 8 opens it into 3D and is left out | 8 | 2 | rounds 1 and 2 |
| Kimono | [origami.me/kimono/](https://origami.me/kimono/) | square, white side up | 8 | crease, plain folds, turn over, squash | ready | none | 3 | round 2 |
| Parrot | [origami.me/parrot/](https://origami.me/parrot/) | square, white side up, diamond | 12 | crease, kite, plain folds, squash, pleat, inside reverse | ready | none | 3 | round 2 |
| Pinwheel | [origami.me/pinwheel/](https://origami.me/pinwheel/) | square, white side up | 9 | crease, plain folds, squash | ready | none | 4 | round 1 |
| Butterfly | [origami.me/butterfly/](https://origami.me/butterfly/) | square, white side up | 15 | crease, turn over, blintz, squash, plain folds, 3D final shape | ready to the end; step 15's flap fold is plain and is folded, only its spread into 3D is left out (repaired, `evals/repairs/butterfly/`) | 15 | 5 | round 2; the skill now teaches its steps 7, 8 and 15 |
| Seal | [origami.me/seal/](https://origami.me/seal/) | square, white side up, diamond | 21 | crease, kite, turn over, fish base, plain folds, inside reverse, 3D final shape | ready to the end; step 21 opens it into 3D and is left out | 21 | 5 | round 2 |
| Penguin | [origami.me/penguin/](https://origami.me/penguin/) | square, coloured side up, diamond | 7 | plain folds, turn over, outside reverse | blocked: needs outside reverse | 7 | 2 | round 1 |
| Goldfish (scissors) | [origami.me/goldfish/](https://origami.me/goldfish/) | square, white side up | 14 | crease, plain folds, turn over, tuck, cut | blocked: needs cut | 12 | 4 | round 2 |

## Notes, model by model

- **Balloon rabbit.** Flat to step 13. Step 14 opens the ears, step 15 inflates the body.
- **Bamboo letterfold.** The diagram is on origami-instructions.com, which gives no designer. Traditional per origami.me (https://origami.me/bamboo-letterfold/), whose own tutorial is members-only until 14 December.
- **Basket.** Not pure folding: the first part cuts a strip off for the handle (its step 3). 3 + 3 + 14 steps. The handle is a second piece tucked in at main step 7; main step 13 opens the basket and step 14 folds inside it.
- **Bellflower.** Steps 1 to 15 fold a base only to crease it; step 16 unfolds it all. From step 17 the page says the paper never lies flat again.
- **Box (masu).** Steps 1 to 6 are flat creases and folds. Step 7 raises the walls; steps 8 to 10 fold flaps into the standing box. The page adds a lid (12 steps).
- **Butterfly.** Round 2: 13 of 15, judge 6, rejected; its check failed at step 8. This file said it was not settled whether the engine or the author was at fault. It is settled: the author was. The repair (`evals/repairs/butterfly/REPAIR.md`) folds step 8 with one `vertex()` call and step 15 as a plain fold, and passes the check. The skill now teaches steps 7, 8 and 15 (`skills/fold/reference/folds.md`), so the butterfly can never be an unseen test again. Its credit is in doubt (see "How the models were chosen").
- **Camellia.** Step 6 folds a corner while reverse folding the layers behind; four squashes; step 10 pulls a flap out of a pocket, which the engine has no call for (s.tuck goes the other way).
- **Candy box.** Long, but every step after the base is a plain fold or a tuck. Step 22 opens the box.
- **Cat face.** The skill's worked example (reference/walkthrough.md).
- **Celebration crane.** Three squashes in a row on stacked flaps (steps 13 to 15), then the neck by an outside reverse fold (step 22).
- **Chicken.** Pinches for references, two inside reverse folds, two squashed wings; the last step, the comb and beak, is an outside reverse fold.
- **Christmas tree.** Round 1: 8 of 8, judge 8.5.
- **Cicada.** Round 1: 7 of 7, judge 7.5.
- **Crab.** Not pure folding: three cutting steps (17, 19, 25) make the legs.
- **Crow.** Bird base, then three inside reverse folds: two feet and the head, each a small point inside a larger flap (the report's old item 4, now fixed by `insideReverse(..., { local: true })`).
- **Cup.** Round 2: 5 of 7, judge 9. Also the skill's fold-to-point snippet.
- **Dolphin.** Not pure folding: step 11 cuts. The halves collapse as rabbit ears (steps 4, 5), as in whale.ts. Step 17 swivels the dorsal fin.
- **Dragonfly.** Not pure folding: step 15 cuts the wings. Step 13 is an outside reverse fold, step 14 rolls the head, step 16 sets the wings square to the body.
- **Duck.** Round 1: 12 of 13, judge 9.
- **Fan.** An accordion of eight pleats collapsed (step 6), folded in half with one flap held open, locked (step 10). Step 11 spreads the fan.
- **Fish.** Round 2: 8 of 8, judge 9.
- **Five-petal lily.** Not pure folding: the page sends you to cut a pentagon from a square with scissors. The engine can start from a pentagon polygon. Step 1 collapses it into a five-flap base, then five squashes and five reverse folds.
- **Flapping bird.** The bird base is the crane's (crane.ts). Neck and tail are pulled out and flattened (steps 14, 15), the head is an inside reverse fold.
- **Fortune teller.** Round 2: 10 of 11, judge 8.5. Steps 5, 7 and 8 are writing and drawing, which the engine cannot show.
- **Goldfish.** Round 2: 11 of 14, judge 7, ends as a square. Needs scissors (step 12).
- **Happi coat.** Close kin of the kimono (round 2): the sleeves are squashes (step 8).
- **Heart (12-step).** origami.me gives the designer as Unknown. A different model from the built heart. Step 8 folds a flap down while two white triangles beside it lift and are folded in at step 9: a swivel.
- **Horse.** Not pure folding: step 8 cuts the front layer up the middle to make legs.
- **Hydrangea.** Not the twist-fold hydrangea credited to Shuzo Fujimoto: origami.me credits this flat flower as Traditional. Step 11 opens layers and reverse folds a corner down on existing creases.
- **Imoseyama (two joined cranes).** Not pure folding: step 2 cuts the square in half (start from the rectangle instead) and step 13 cuts a slit to the centre, which is what lets two cranes share one sheet.
- **Iris.** Frog base with a swivel on each of four flaps. Step 18 opens the petals.
- **Kimono.** Round 2: 8 of 8, judge 9. Its author derived an exact squash.
- **Kusudama chrysanthemum.** One unit (13 steps) is flat and one sheet, with a collapse at step 7 and squashes. The assembly glues six units into a ball.
- **Lantern.** Three blintzes, so the flaps at step 5 are eight layers thick. Step 5 opens two flaps and swivels them flat.
- **Lazy Susan.** Step 11 opens a layer and collapses it on existing creases. Steps 17 and 18 open every pocket (one action, repeated) into the 3D tray.
- **Leaf.** An accordion of pleats (steps 3 to 7), then unfolded to leave the creases (step 8). Step 11 lifts the top layer open.
- **Lily.** The page calls step 4 a waterbomb base but the collapse described is the square base. Step 9 (squash) does not lie flat until step 10 (petal): fold them as one step. Step 20 raises the petals.
- **Lotus.** Four blintzes, flat to step 9. Step 10 pulls flaps up from beneath and reverses them; from there it is 3D.
- **Lucky star.** Step 1 ties a loose knot in the strip; step 9 puffs the star up. Nothing here is flat rigid folding.
- **Necktie.** One squash (step 7) on each side, the rest plain.
- **Ninja star.** Two sheets from step 1. Each unit alone (steps 1 to 5) is plain folds on one sheet and could be folded as its own model. From step 6 the two units are placed and locked together; the engine folds one sheet. A tip at step 3 mentions cutting a square in half; optional.
- **Pajarita.** Three swivel folds (steps 8, 10, 11). Ends flat.
- **Paper envelope.** Step 8 is a swivel that the page says does not lie flat until step 9: fold 8 and 9 as one step, as the pinwheel did.
- **Parrot.** Round 2: 12 of 12, judge 8.5. The beak's reverse fold opens the body (the report's old item 4; a scratch copy with `local: true` keeps the body shut, per REPORT.md).
- **Penguin.** Round 1: 6 of 7, judge 6, no head.
- **Persimmon.** Flat to step 13. Step 14 opens it into a cross, step 15 inflates it.
- **Phoenix.** Step 20 leaves a flap standing at 90 degrees before the model is folded in half; steps 25 and 26 curve and spread the tail.
- **Pigeon.** Round 1: 11 of 11, judge 9. Faint seam at the head (report item 5; it was 6).
- **Pinwheel.** Round 1: 9 of 9, judge 8. Steps 6 and 7 are one motion (report item 6; it was 7).
- **Rose (flat).** Three blintzes make thick flaps; the petals are plain folds of each layer outward. Step 10 curls the petals. The page also has a 3-step leaf.
- **Samurai helmet.** Round 1 (judge 6, faked tuck), round 2 (7 of 8, judge 9).
- **Sanbo box.** A blintzed square collapsed like a preliminary base (step 5), then squashed (step 7). Step 13 opens the box.
- **Santa hat.** origami.me gives the designer as Unknown, not Traditional. Pinch marks for references; the last step tucks two corners inside, as the cup does.
- **Sea turtle.** Not pure folding: step 24 cuts one layer for the back legs.
- **Seal.** Round 2: 19 of 21, judge 7.5, 45 check runs. The snout's reverse fold tore until its crease was moved (the report's old item 4; a scratch copy with `local: true` folds it where the diagram draws it, per REPORT.md).
- **Sitting crane.** Bird base, then a seven-step wing sequence of folds and unfolds that ends as a pleat. Step 21 pulls the wings into shape.
- **Star box.** Four squashes of a preliminary base. Step 15 pulls out the flaps and flattens the bottom: a box.
- **Swallow.** Not pure folding: step 22 cuts the tail. Step 13 creases a flap while the paper is not flat, then step 14 folds two flaps at once on those creases.
- **Traditional boat.** The classic paper boat, not the built sailboat. Steps 6 and 8 open the hat at the bottom and flatten it the other way; step 6 ends flat, so it is a compound collapse, not a 3D step. Without step 8 it ends as a flat diamond, not a boat.
- **Traditional frog.** Frog base: four squashes and four petal folds, then eight inside reverse folds for the legs and feet. Not the built jumping frog.
- **Tulip.** Flat to step 14. Step 15 inflates it, step 16 peels the petals open.
- **Turtle.** Step 15 pleats the tail and, the page says, gives the shell a 3D form: a crimp-like pleat that does not lie flat. Step 13 is a swivel.
- **Vase.** A grid of sixths, two crossing pleats (steps 11, 12), four petal folds. Step 22 opens the vase. Step 20 (corners folded in around the centre) may already leave the flat; not checked against its picture.
- **Wallet.** Plain folds on a sheet folded in half; corners to a crease; one tuck under two flaps.
- **Waterbomb.** Flat until step 9, which inflates it. A note on that step offers a cut for a real water bomb; it is optional.

## Where this bears on the report

The report's "What the engine cannot do" listed eight limits from sixteen models when this was written. At
`4567d09` it lists seven: the local inside reverse fold (old item 4) moved to "Fixed since round 2", and items
5 to 8 became 4 to 7. The numbers below are the old ones, with the new in brackets. Across 65 models:

- **Item 2, the cut, blocks more models than any other missing fold**: 9 of 65, and it is the only thing in the
  way for 7 (goldfish, horse, dolphin, swallow, sea turtle, crab, Imoseyama). Every one of those pages needs
  scissors, so none is pure folding. Ten pages in all use scissors (the five-petal lily only to make its
  pentagon).
- **Item 1, the outside reverse fold**, blocks 4 (penguin, chicken, celebration crane, dragonfly), and is the
  only block for 3. Round 1 made it look like the main gap; in this sample it is third.
- **Item 3, opening into 3D**, splits in two. As a last step it costs nothing more than a model that ends flat:
  19 models end that way and count as ready. Before the end (box, bellflower, lotus, phoenix, turtle, and with
  inflating the tulip, balloon rabbit and persimmon) it blocks 11, and is the only block for 5.
- **Item 4, an inside reverse fold that stays local** (now fixed, off the list), is not a block but a cost: 8
  of the 28 unused ready models fold small points by inside reverse folds inside larger flaps (flapping bird,
  crow, hydrangea, camellia, traditional frog, sitting crane, five-petal lily, Lazy Susan). The crow and the
  traditional frog are close cousins of the seal's snout problem. Since step 11, `insideReverse(..., { local:
  true })` is the call for them; no round has used it on a model yet.
- **Item 7 [6], one motion over two diagram steps**, comes up again: the lily (steps 9 and 10) and the paper
  envelope (8 and 9) both say in the text that the paper does not lie flat between the two.
- **Item 8 [7], marks on the paper**, touches only the fortune teller.
- **Compound folds with no closed form** (the report's "wall for authors"): 17 of the 28 unused ready models
  need a squash, a petal fold or a swivel. That was the case for round 2's first engine ask, a helper for the
  fold angles about one point. It is built: `vertex()` (REPORT.md, "What was built after round 2", item 2).
  Petal folds still need working out by hand.
- **Two limits the report does not list**: two sheets (ninja star, kusudama, basket) and a knot (lucky star).
  `Folder` takes one sheet polygon (`constructor(pose, sheet: P2[])` in `src/fold.ts`).

## Where the missing folds would plug in

Read from the source as it stood at about 21:00 UTC; `src/` is being changed by another run. (Critic:
re-read at `4567d09`; the facts below still hold, with the method's owner corrected.)

- **Cut.** `StepBuilder.split(faces, a, b, soft)` in `src/fold.ts` (line 346 at `4567d09`; called as `s.split`
  in a step, not on `Folder`) already cuts faces along a line without moving them, and records a crease line
  in `this.F.chords` unless `soft`. What it cannot say is that the two sides are
  no longer joined. The compiled model joins faces through `edges`, built in `compile()` from sheet vertices two
  faces share; `src/check.ts` reports a tear when any such edge opens (the loop over `m.edges` under "Tearing").
  A cut would be a third kind of split: record the segment and its step (beside `chords`), give each `Edge` the
  step from which it is cut, let `check.ts` skip cut edges from that step on, and draw no crease for it. The
  segment must stop where the cut stops (the goldfish cuts two-thirds of an edge), so it is a segment on the
  sheet, not an infinite line. (Critic: a cut that stops inside the paper leaves a face that is not convex
  if split along the segment only. `split` cuts with `splitConvex` along the whole line, and other code
  assumes convex faces: the stacking in `finish()` intersects faces with `clipConvex`, line 969. So a cut
  needs either the whole-line split plus a "cut" mark on only the part of the chord inside the segment, or
  non-convex faces throughout. I believe the first fits the engine as it is; I did not try it. For export,
  FOLD has an edge assignment for cuts, `C`; see `software.md`.)
- **Outside reverse fold.** `reverse(faces, crease, { kind: 'outside', ... })` exists in `src/fold.ts`, but
  `folds.md` says its crease opens every time, and `insideReverse` throws "the point would land outside its own
  sides". The report says the fix needs paper that bends during the fold, as `insideReverse` allows with its
  soft line.
- **3D before the end.** `split` and the fold call both filter on `isFlat(f.T)`, so a face left standing is
  skipped by every later fold. Folding a standing face needs the fold line in 3D, not on the model plane.
- **Two sheets.** The constructor makes one face from one polygon. Several polygons, placed apart inside
  [-1, 1]², would share no vertices, so `compile()` would join nothing across them. I believe that is most of
  the work; I have not tried it, and I have not read every place that assumes one sheet.

## Twelve test models, ready today

None of these is among the ten built in or the sixteen used. All are Traditional on origami.me, so the bench's
`diagram` command reads their pages. Easiest first. (Critic, at `4567d09`: still unseen. The skill uses
"lily" only as an example file name, `SKILL.md` line 201 and `bench.md` line 64, with none of its steps.
The butterfly is not a candidate: the skill teaches its steps, `evals/PLAN.md` step 12.)

1. **Wallet** (13 steps, 2). Plain folds and one tuck under two flaps. https://origami.me/wallet/
2. **Necktie** (10, 3). A kite, pinches for references, one squash each side. https://origami.me/necktie/
3. **Happi coat** (9, 3). A 1:2 rectangle start; squashed sleeves. https://origami.me/happi/
4. **Rose, flat** (10, 3). Three blintzes; tests layer order in thick flaps; last step left out. https://origami.me/rose/
5. **Waterbomb** (9, 3). The waterbomb base and tucks; the inflation at step 9 is left out. https://origami.me/waterbomb/
6. **Candy box** (22, 3). A long run of plain folds and tucks on a preliminary base; step 22 left out. https://origami.me/candy-box/
7. **Flapping bird** (17, 3). Bird base (the crane's), two pulls, one inside reverse fold. https://origami.me/bird/
8. **Pajarita** (13, 4). Three swivels; no recipe in the skill. https://origami.me/pajarita/
9. **Star box** (15, 4). Four squashes of a preliminary base; step 15 left out. https://origami.me/star-box/
10. **Crow** (17, 4). Bird base, then three inside reverse folds on small points (the report's old item 4; now a test of `local: true`). https://origami.me/crow/
11. **Traditional frog** (19, 5). Frog base (four squashes, four petals), then eight reverse folds. https://origami.me/traditional-frog/
12. **Lily** (20, 5). Squashes that only lie flat after the petal fold that follows them; step 20 left out. https://origami.me/lily/

## Missing folds, ranked by models unlocked

Counted over the 23 blocked models. "Alone" means the only thing in the way; "in all" counts every model that
needs it. The order is greedy: each line counts what it unlocks once the lines above it exist.

1. **Cut**: unlocks 7 alone (goldfish, horse, dolphin, swallow, sea turtle, crab, Imoseyama); needed by 9 in all.
2. **3D before the end** (a step that leaves paper standing, opened or curved, with folds after it): unlocks 5
   alone (box, bellflower, lotus, phoenix, turtle); needed by 11 in all.
3. **Outside reverse fold**: unlocks 3 alone (penguin, chicken, celebration crane), then the dragonfly once cut
   and 3D exist; needed by 4.
4. **Inflate**: with 3D, unlocks 3 (tulip, balloon rabbit, persimmon); also the waterbomb's last step.
5. **Two sheets**: unlocks 1 alone (ninja star), then the kusudama and, with a cut, the basket; needed by 3.
6. **Knot**: the lucky star, 1.

Not blocks, but what most of the ready models cost: squash (13 of 42 ready models), petal (7), swivel (5),
inside reverse on a small point (8 unused models). (Critic: squash and the small inside reverse fold now
have calls, `vertex()` and `local: true`. Petal and swivel do not.)

Crimps and sinks are not counted here: the technique column has no word for them (see "The words used"). If
the pictures show any, they belong in this list, below the outside reverse fold. A crimp is two reverse
folds, one of them outside (`maths.md`, section 4).

## What I verified and what I believe

Verified, by fetching and reading the page: each origami.me URL answers, is not the bot check, gives the
Designer field shown, numbers its steps to the count shown, and carries diagram pictures for its steps; the step
text behind every "first step it cannot do" (I read each step's text, and many in full). The bamboo
letterfold's steps on origami-instructions.com. The engine facts named above, from `src/fold.ts`,
`src/check.ts`, `skills/fold/reference/folds.md` and `SKILL.md`.

Believed, not verified:

- I read step text, not the pictures. A step whose text is plain but whose picture shows something harder (or
  the reverse) would change a row. The vase's step 20, the phoenix's step 20 and the turtle's step 15 are the
  rows I am least sure of.
- "Ready" for models with squashes, swivels and collapses means a real motion exists and an agent can derive it,
  as rounds 1 and 2 did; nobody has folded these.
- The difficulties are my judgement.
- Whether a model labelled Traditional on origami.me is traditional everywhere. The hydrangea is the one I
  would check: the well-known hydrangea is Shuzo Fujimoto's, a different model from this flat flower.
- That several sheets would mostly work by passing several polygons.

Critic's pass, 5 December. Verified:
- `StepBuilder.split`, `chords`, the `isFlat` filters and `reverse(..., { kind: 'outside' })` in `src/fold.ts`
  at `4567d09`.
- REPORT.md's list of seven limits and its "Fixed since round 2".
- The repair's two steps, in `evals/repairs/butterfly/REPAIR.md`.
- The licensing page's butterfly sentence (https://origami.me/licensing/) and the butterfly page's
  "Traditional design" credit (https://origami.me/butterfly/), one fetch each.
- No "crimp" or "sink" in any cached Traditional or Unknown step text.

Not verified:
- Which butterfly the licensing page means.
- Whether any picture shows a crimp or a sink that the text does not name.
