# Origami software and file formats: what to borrow, what to talk to, what to ignore

Written 2026-12-04 for the fold skill work (evals/PLAN.md, step 5). The question: which existing tools and
formats matter to an engine that folds paper step by step, the way a diagram teaches, with exact motion
between flat states and a check that no crease comes apart?

Each section says what I read, and where. "Verified" means I opened the primary source (spec, README,
licence file, source code) and saw it myself. "Believed" means it is my reading or inference and I did
not confirm it. A list of what I could not open is at the end.

**Critic's pass, 5 December, at commit `4567d09`.**

Re-verified on 5 December:
- the FOLD spec v1.2 text, including the `C` cut edge;
- that Rabbit Ear 0.9.42 is still the latest on npm (registry metadata, published 15 November 2026);
- that its `reverseFold.js` and `squashFold.js` still say "DO NOT USE";
- that arXiv 2609.14912 exists.

Corrected in place:
- line numbers in `src/fold.ts`;
- `Folded` has a new field, `leftOut`;
- the engine now has `vertex()`, a closed form for four creases about one point, which belongs in "What
  nobody else does";
- the limits list now includes cut and crimp;
- FOLD's `C` edge is the export for the cut that `corpus.md` ranks as the missing fold that blocks most
  models.

Added: two agent systems from `agents.md`, FoldingAgent and OrigamiBench, which write fold sequences over
FOLD states.

None of this file's recommendations is built at `4567d09`. There is no `toFOLD`, no `src/fold-format.ts`,
no `fold` bench command, no `check --cp`, and no `s.foldCrease` (searched `src/`, `scripts/` and `skills/`).

## The short answer

- **Export FOLD. Do not import it as the main way to write a model.** FOLD is the one format every
  serious tool reads (ORIPA, Oriedita, Origami Simulator, Rabbit Ear, Flat-Folder). Our compiled `Folded`
  maps onto it almost field for field. Export costs one new file and gives us outside checkers for free.
- **A FOLD crease pattern is most useful to us as a target, not as a source.** Use a published crease
  pattern to check that a model's creases land where the designer's do. A crease pattern cannot replace
  the step list: it has no order, no intermediate mountain/valley states, and no motion.
- **Nobody else does what this engine does.** Several tools play a sequence of folds (Lang's 1992
  Origami Simulation, Origami Editor 3D, Eos). Several tools collapse a whole crease pattern at once
  (Origami Simulator, Freeform Origami). I found none that plays compound folds (reverse fold, pull,
  squash) as continuous rigid motion with every crease checked shut at every moment. Eos, the closest
  academic system, models a squash fold by cutting the crease, folding, and gluing it back. (Critic: two
  agent systems found since, FoldingAgent and OrigamiBench, also write fold sequences, but as flat states
  in FOLD, not as motion; see "Tools that animate a step-by-step sequence".)

## FOLD (edemaine/fold)

Sources: spec v1.2 at https://raw.githubusercontent.com/edemaine/fold/main/doc/spec.md, README at
https://raw.githubusercontent.com/edemaine/fold/main/README.md, history at
https://raw.githubusercontent.com/edemaine/fold/main/doc/history.md, API at
https://raw.githubusercontent.com/edemaine/fold/main/doc/api.md, npm package `fold` 0.12.0
(https://registry.npmjs.org/fold/-/fold-0.12.0.tgz, which I unpacked and read).

**What it is (verified).** A JSON file of parallel arrays, by Erik Demaine, Jason Ku and Robert Lang.
Licence: MIT (LICENSE in the npm package, "Copyright (c) 2016 Erik Demaine, Jason Ku, Robert Lang").
The fields that matter to us:

- `vertices_coords`: one coordinate per vertex, 2D or 3D.
- `faces_vertices`: vertex ids per face, counter-clockwise. "The counterclockwise ordering of each face
  defines the side/sign of its normal vector."
- `edges_vertices`, `edges_faces`: endpoints and the faces either side.
- `edges_assignment`: `B` border, `M` mountain, `V` valley, `F` flat (a crease that is there but not
  folded), `U` unknown, `C` cut, `J` join ("present only for modeling purposes ... the incident faces
  should in fact be treated as a single effective face"). `C` and `J` were added in 1.2.
- `edges_foldAngle`: degrees in [-180, 180], positive for valley, negative for mountain.
- `faceOrders`: triples `[f, g, s]`. `s = +1` means face f lies above face g "on the side pointed to by
  g's normal vector in the folded state", `-1` the other side, `0` unknown. Only pairs that overlap need
  a triple. Cycles are allowed (a square twist).
- `file_classes` includes `"diagrams"` ("a sequence of frames representing folding steps, as in origami
  diagrams") and `"animation"` ("illustrating a continuous folding motion").
- `frame_classes`: `"creasePattern"`, `"foldedForm"` and others.
- **Frames.** The top level is frame 0. `file_frames` holds frames 1 and on. A frame can set
  `frame_parent` and `frame_inherit: true`, and then only needs the fields that change, for example new
  `vertices_coords` over the parent's mesh. "Support for multiple frames is optional."
- Custom fields go behind a colon: `"edges_tm:structuralType"`. Oriedita uses `oriedita:circles_coords`
  and similar (https://oriedita.github.io/fold/).

**Folded state fields outside the spec (verified in the library).** The FOLD library's
`convert.flatFoldedGeometry` (src/convert.coffee in the npm package, line 255) writes
`vertices_flatFoldCoords`, `faces_flatFoldTransform` (a 2x3 matrix per face, unfolded to folded) and
`faces_flatFoldOrientation` (+1 or -1). These are library conventions, not spec fields. The bundled
example `examples/diagonal-folded.fold` is a crease pattern with these fields added, produced by
`fold-convert --flat-fold`.

**State of frames in practice.** The README says multiple frames are "not yet supported in any code".
That line is out of date: Rabbit Ear has `flattenFrame` and `getFramesByClassName`
(module/fold/frames.js in rabbit-ear 0.9.42), and ORIPA's CLI writes "a multiple frame FOLD"
(README, below). I found no tool that plays a FOLD `diagrams` file as a sequence. Origami Simulator's
loader does not read `file_frames` or `faceOrders` at all (I grepped js/pattern.js and js/importer.js
at https://raw.githubusercontent.com/amandaghassaei/OrigamiSimulator/master/js/pattern.js; neither
name appears).

**What FOLD cannot hold.** Motion. A frame is a state. Between two frames FOLD says nothing about the
path, so "continuous motion" can only be stored as many sampled frames. It also has one position per
vertex, so it cannot hold our layer heights as coordinates (see the mapping below).

**Verdict: interoperate (export).** Borrow its vocabulary for edges (`M V F B J`) in the bench output.

## Rabbit Ear (Kraft)

Sources: npm `rabbit-ear` 0.9.42 (https://registry.npmjs.org/rabbit-ear/-/rabbit-ear-0.9.42.tgz),
unpacked and read; changelog at https://rabbit-ear.github.io/rabbit-ear/changelog.html. I could not
open the docs at https://rabbitear.org/docs/ (TLS certificate does not match the host name).

**What it does (verified).** "A Javascript library for modeling origami ... Origami models are encoded in
FOLD format." Modules: axioms (the seven Huzita-Justin axioms), FOLD graph editing, flat folding a graph
along a line (`graph/fold/flatFold.js`, `foldGraph.js`, `simpleFold.js`), a layer solver for flat and 3D
states (`layer/solve.js`, `solveFaceOrders`, `solveFaceOrders3D`), SVG and WebGL rendering, diagram
arrows (`diagrams/arrows.js`), and SVG, OBJ and ORIPA `.opx` conversion.

**Good at.** A FOLD-native toolkit in JavaScript, the same language as ours. The layer solver and the
"fold this graph along this line" operation are the parts closest to our engine.

**Limits (verified in source).** In 0.9.42, `reverseFold` and `simpleSquashFold` both start with
`console.warn("DO NOT USE. This method is in progress...")` and return `{}`
(module/graph/fold/reverseFold.js, squashFold.js). So it folds simple folds into a crease pattern and
solves layers, but it has no working reverse or squash fold. It works on states, not on motion between
them.

**Licence (verified): GPLv3** (package.json `"license": "GPLv3"`, readme, and the `license` file).
origami-loaders is MIT and has no dependencies. We cannot bundle or copy Rabbit Ear code without
taking on the GPL. Use it only as an outside tool, for example to load our exported FOLD and run its
layer solver on our final state.

**Does it do what we do?** No. **Verdict: interoperate through FOLD files; do not depend on it.**

## Origami Simulator (Amanda Ghassaei)

Source: README and LICENSE at https://raw.githubusercontent.com/amandaghassaei/OrigamiSimulator/master/.

**What it does (verified).** "Rather than folding paper in a set of sequential steps, this simulation
attempts to fold every crease simultaneously." A GPU solver moves an initially flat sheet under forces from
the creases. A Fold Percent slider runs from 0 to 100% (and to -100% for the reversed assignment). Reads
SVG and FOLD, writes FOLD, STL, OBJ, and GIF/WebM video. Strain view shows how far the paper stretches.
The paper is "Fast, Interactive Origami Simulation using GPU Computation" (7OSME).

**Good at.** Showing how a crease pattern collapses in 3D, live, with strain. It reads `edges_foldAngle`
as target angles (js/pattern.js: `foldData.edges_foldAngle = [];//target angles`).

**Licence (verified): MIT** (Copyright (c) 2018 Amanda Ghassaei).

**Does it do what we do?** No. All creases at once, faces may stretch (it shows strain), and no layer
order is read from the file (no `faceOrders` in the loader). It cannot show a reverse fold as a step,
because a step is not a concept in it.

**Verdict: interoperate.** Our exported crease pattern with `edges_foldAngle` should load in it. That is a
quick visual check that our creases are right, by a program that knows nothing about our steps.

## ORIPA (Mitani, now oripa/oripa)

Sources: README at https://raw.githubusercontent.com/oripa/oripa/master/README.md and
documents/algorithms.md in the same repository.

**What it does (verified).** "A drawing software dedicated to designing the crease patterns of origami.
The unique feature of ORIPA is calculation of the folded shape from the pattern." First released 2005,
open source since 2012. Its fold algorithm (algorithms.md): check local flat foldability at each vertex,
move every face by composed reflections across creases, then work out face overlap relations and
"enumerate all foldable overlap relation matrices by backtracking". "ORIPA finds all possible folded
states while Oriedita doesn't for some cases." CLI: `--convert` between `.opx`, `.fold` and images,
`--fold folded.fold cp.opx` to "output as a multiple frame FOLD", `--image folded.svg -n 0` to draw the
folded model "at the given index".

**Believed, not verified:** the frames in ORIPA's folded FOLD output are the different valid layer orders
of one crease pattern (that is what "all possible folded states" and "at the given index" suggest), not
steps.

**Licence (verified): GPLv3** (the original read-me text quoted in README; LICENSE file starts
"GNU GENERAL PUBLIC LICENSE Version 3").

**Does it do what we do?** No. Crease pattern in, final flat state(s) out. No sequence, no motion.

**Verdict: interoperate as a checker.** Feed it our final crease pattern; if ORIPA says the pattern is not
flat-foldable, or our layer order is not among its solutions, our model has a bug.

## Oriedita (fork of Orihime)

Sources: README at https://raw.githubusercontent.com/oriedita/oriedita/master/README.md, LICENSE.md in the
same repository, FOLD page at https://oriedita.github.io/fold/.

**What it does (verified).** A crease pattern editor that "can simulate folding a crease pattern and show
if a crease pattern is flat-foldable, and show a folded version". Fork of Orihime with speed work so it
can fold very complex patterns. Saves `.ori`, `.cp` and `.fold`; its FOLD extras use the `oriedita:`
namespace (circles and text).

**Licence (verified): MIT** (LICENSE.md, "The MIT License (MIT) Copyright © 2021").

**Does it do what we do?** No. Same class as ORIPA. **Verdict: optional checker; ORIPA is the stronger
one for layer orders by its own account.**

## Flat-Folder (Jason Ku)

Source: README and LICENSE at https://raw.githubusercontent.com/origamimagiro/flat-folder/main/.

**What it does (verified).** "Software ... to compute and analyze valid flat-foldable states of
flat-foldable crease patterns, both assigned and unassigned." Runs in the browser at
https://origamimagiro.github.io/flat-folder/. Reads FOLD, SVG, OPX and CP. **Licence: MIT**
(Copyright (c) 2022 Jason S. Ku).

**Does it do what we do?** No. **Verdict: interoperate as a checker, and the one layer solver we could
legally learn from in detail**, since it is MIT like us. I did not read its solver source.

## TreeMaker (Robert Lang)

Sources: https://langorigami.com/article/treemaker/ and README.txt at
https://raw.githubusercontent.com/bugfolder/treemaker/master/README.txt.

**What it does (verified).** Origami design: from a stick figure (a tree) to the crease pattern of a base.
Version 5.0.1; the Mac build "requires Mac OS X between 10.4 (Tiger) and 10.14 (Mojave)" and Lang has "no
plans to port". Source is on GitHub. **Licence: GPL version 2 or later** (README.txt). The FOLD spec
mentions a future `tm:` namespace for TreeMaker data; I found no sign it was released.

**Does it do what we do?** No. It designs crease patterns for new models; it has no folding sequence.
**Verdict: ignore.** This project folds traditional models from diagrams (lessons.md: "Traditional models
only, or the designer's own"). Design tools are out of scope.

## Origamizer (Tomohiro Tachi), and Freeform Origami, Rigid Origami Simulator

Source: https://origami.c.u-tokyo.ac.jp/~tachi/software/.

**What they do (verified).** Origamizer: "generates a crease pattern that folds into a given polyhedron"
(win32 binary, ver 0.47, 2008). Freeform Origami: edit a crease pattern while keeping it developable,
flat-foldable and with planar facets (ver 1.1, 2020). Rigid Origami Simulator: "Simulates kinematics of
rigid origami from *.opx or *.dxf crease pattern" (ver 0.09, 2010). The FOLD README lists Freeform Origami
as reading and writing FOLD.

**Licence (verified): proprietary.** Non-commercial use only, with attribution, and "please contact me in
advance". Windows binaries, no source.

**Does it do what we do?** Rigid Origami Simulator is the nearest in spirit: rigid faces, motion solved
from the creases. But it moves a whole crease pattern along one motion, not a sequence of steps.
**Verdict: ignore as software; cite Tachi's rigid origami papers if we write up the solver.**

## ReferenceFinder (Robert Lang)

Sources: https://langorigami.com/article/referencefinder/, LICENSE.txt at
https://raw.githubusercontent.com/bugfolder/referencefinder/master/LICENSE.txt, README at
https://raw.githubusercontent.com/MuTsunTsai/reference-finder/master/README.md.

**What it does (verified).** Given a point or line on the square, it searches short sequences of the seven
Huzita-Justin folds that locate it, and draws them as diagrams. Version 4.0.1. Mu-Tsun Tsai's web version
compiles the original C++ to WebAssembly (https://mutsuntsai.github.io/reference-finder/). **Licence: GNU
GPL** (LICENSE.txt: "ReferenceFinder is distributed under the terms of the GNU GPL").

**Does it do what we do?** No, but it touches a real need. Lessons.md says "Proportions come from the
diagram ... write them as named constants". When a diagram says "fold so this corner meets that crease",
the exact proportion is a Huzita-Justin construction. **Verdict: borrow the idea, not the code.** A small
set of helpers in our own code (point-to-point fold line, point-onto-line through a point, and so on) would
let a model say how a fold line is found instead of a measured decimal. I believe this would cut a class of
"close but not quite" errors; it is not tested.

## Tools that animate a step-by-step sequence

This is the class that matters most, and it is small.

**Origami Simulation (Robert Lang, 1980s to 1992).** Source: https://langorigami.com/article/origami-simulation/.
Verified: "You select tools ... to perform valley folds, mountain folds, rotations, turn-overs ... you can
'grab' a corner or edge, and drag it to a position; when you release the mouse, you can watch the fold
happening in animation. In this way, you can define a sequence of folding actions." Lang calls what it
can do "Pureland Origami" (simple folds only). Runs only in Mac Classic mode. Source code is offered on the
page; I did not download it, and the page states no licence. **Same idea as ours, simple folds only.**

**Origami Editor 3D (ba-sz-at on SourceForge).** Sources: https://sourceforge.net/projects/origamieditor3d/
(read through a fetch tool) and the source from https://git.code.sf.net/p/origamieditor3d/code (cloned;
the newest commit in the clone is from 2014-12-02, while the project page says last update 2017-04-05).
Verified from the page: "an advanced paper folding simulator ... a geometric abstraction of the
Yoshizawa-Randlett system", "Origami files created with the program preserve the entire folding process",
export to PDF diagrams, animated GIF and standalone Java programs, "Folding operations: reflecting,
rotating and cutting", "OrigamiScript, a script language for origami". **Licence: GPLv3.** Verified from
source (src/origamieditor3d/origami/Origami.java): the model is a history of operations, each a plane
(point and normal) and, for a rotation fold, an angle in whole degrees, optionally limited to one polygon
group. OrigamiScript commands include `reflect`, `rotate`, `plane`, `angle`, `target`. I found no layer
order or tear check in that 2014 source (grep for "layer", "collision", "intersect" found nothing
relevant). **This is the closest existing tool to ours.** It writes a model as a sequence of folds,
plays it, and exports diagrams. Believed, not verified: it has no compound folds that move several
hinges together with the creases kept shut, since its operations are single-plane reflections and
rotations.

**Eos, the e-origami system (Tetsuo Ida).** Source: Ida, "A New Modeling of Classical Folds in
Computational Origami", https://arxiv.org/abs/2201.00536 (PDF read in full as text). Verified: Eos runs in
Mathematica, stores origami as faces with an adjacency relation and a superposition (layer) relation, and
folds by Huzita-Justin operations, one fold line per fold. The paper says a squash fold "invokes three
simultaneous face moves by three fold lines. It is a sophisticated motion, and none of Huzita-Justin rules
can cope with it." Its fix: `CutEdge`, then three ordinary folds, then `GlueEdges`. Inside and outside
reverse folds and the rabbit ear are done the same way. So Eos goes from flat state to flat state and the
paper is torn and mended on the way. Licence: not stated in what I read.

**Akitaya, Mitani, Kanamori, Fukui (SIGGRAPH 2013 poster).** Source:
https://history.siggraph.org/wp-content/uploads/2023/01/2013-Poster-47-Akitaya_Generating-Folding-Sequences-from-Crease-Patterns-of-Flat-Foldable-Origami.pdf.
Verified: works backwards from a flat-foldable crease pattern, removing groups of creases ("reflection
paths") or applying four catalogued "maneuvers", keeping the pattern flat-foldable, then reverses the
list to get a step sequence and draws diagram notation. Output is diagrams (states), not motion. No
software release that I found.

**A Lean formalisation (2026).** https://arxiv.org/abs/2609.14912 (abstract only): Huzita operations as
Lean 4 theorems, with a "Crease Pattern Inspector" for visualisation. Not a folding animator. Ignore.

**Agent systems over FOLD (added in the critic's pass; both read in full for `agents.md`, the FOLD passages
re-checked on 5 December).**
- **FoldingAgent** (https://arxiv.org/abs/2609.00377). A vision-language model watches a folding video and
  writes a program of parametric folds. Its section 4.1 stores each folded state as standard FOLD vertices,
  edges (labelled boundary, flat, mountain, valley) and faces, plus two extensions of its own: which side of
  each face is up, and an explicit bottom-to-top list of layers instead of FOLD's `faceOrders`. Its folds are
  Pureland: simple mountain and valley folds along straight creases, with unfold, rotate and flip. States
  only, no motion between them.
- **OrigamiBench** (https://arxiv.org/abs/2603.13856). A small language of folds (`fold`, `combine`,
  `turn`, and library folds) that compiles "into FOLD graphs for foldability checking and rendering". Its
  library names crimps and outside reverse folds, which this engine cannot fold. States only.

Both confirm FOLD as the format such systems share, and neither has motion or a per-moment check. They are
the nearest consumers of a `toFOLD` export. I did not check the licence of either one's code.

## Should the engine import or export FOLD?

**Export: yes.** Import: only crease patterns, and only as a check (next section).

### What maps to what

Our compiled model is `Folded` in src/fold.ts (lines 75 to 91 when written; lines 86 to 104 at `4567d09`).
Mapping, field by field:

| `Folded` | FOLD | Notes |
|---|---|---|
| `verts: P2[]` (sheet, in [-1,1]²) | frame 0 `vertices_coords` | Exact. `frame_classes: ["creasePattern"]`, `frame_attributes: ["2D"]`. |
| `faces: number[][]` (ccw on the sheet) | `faces_vertices` | Exact. Both use ccw, so FOLD's face normal is our front (+z on the flat sheet). `compile()` already removes T-junctions, so faces share edges as FOLD wants. |
| `edges[i].a, .b` | `edges_vertices` | Exact. |
| `edges[i].faces` | `edges_faces` | FOLD wants `[left, right]` relative to a→b; ours are in discovery order, so sort them. Border edges: length 1. |
| `edges[i].born` | per frame `edges_assignment` | Step k: `faces.length < 2` → `B`; `born > k` → `J` (the cut exists in the final mesh but not yet on the paper); otherwise `M`, `V` or `F` from the fold angle at the end of step k. `born = Infinity` (a `soft` line, or a split that left no chord) → `J` always. |
| `faceEdges` | `faces_edges` | Exact. |
| `tracks[f][k]` + `steps[k]` | per frame `vertices_coords` (3D) | End of step k: apply the face's end transform to its sheet vertices. |
| `tracks[f][k].z1` (layer height) | per frame `faceOrders` | See below. Must not go into coordinates. |
| `steps[k].label`, `.diagram` | `frame_title`, `ol:diagram` | Custom fields need a colon. |
| `steps[k].pose`, `Folded.pose` | `ol:pose` | View only. FOLD has no camera. |
| `colourDown` | `ol:colourDown` | Which side is coloured. |
| `leftOut` (added since; diagram steps left out on purpose, with reasons) | `ol:leftOut` | No FOLD field. Critic's addition. |
| a cut, once the engine has one | `edges_assignment` `C` | FOLD 1.2: "cut/slit edge (should be treated as multiple `B` edges)". The cut is the missing fold that blocks most catalogue models (`corpus.md`). FOLD can already carry it. A cut that stops inside the paper is a `C` edge for the cut part and an ordinary edge for the rest of the same line. |
| `steps[k].joints`, `table`, `restack`, eases | none | Motion. Only as sampled frames, or as a custom blob that only we read. |

Fold angle for an interior edge at the end of step k: take the two faces' end transforms, compare their
normals about the edge, sign it by FOLD's rule (valley when the front normals point into each other). In a
flat state that gives ±180 or 0, which sets `M`, `V` or `F`, and `edges_foldAngle`.

**Layer heights.** I tested this (scratch script in /tmp, not in the repo): for all ten models, at the end
of the last folding step, every vertex shared by several faces lands at the same place to within 5e-15
when the transforms are applied without layer heights. With the `z` from `Player.evaluate` added, the same
vertex differs by up to 0.047 (the frog), because each face carries its own layer offset. So FOLD
`vertices_coords` must be the zero-thickness positions, and the layer order goes into `faceOrders`: for
each pair of faces that overlap at the end of step k (the same `clipConvex` test `StepBuilder.finish()`
already runs, src/fold.ts lines 715 to 730 when written; at `4567d09` `finish()` is lines 919 to 1026 and the
`clipConvex` test is at line 969), write `[f, g, s]` with `s = +1` if f is on the side of g's
front normal. In our terms: if g's end transform has `T[10] > 0` (front up) then `s = sign(level_f -
level_g)`, else the opposite.

### Where it plugs in

- New file `src/fold-format.ts` with `toFOLD(m: Folded, o?: { samples?: number }): object`. It needs only
  `Folded`, `Player` (src/player.ts, `evaluate(t)` gives `T[]` and `z` per face), `apply` (src/math.ts) and
  `clipConvex` (src/geom.ts). No dependency. Export it from src/index.ts beside `Folder`.
- One frame per step end (`file_classes: ["diagrams"]`), each with `frame_parent: 0`,
  `frame_inherit: true`, overriding `vertices_coords`, `edges_assignment`, `edges_foldAngle`,
  `faceOrders`, `frame_title`. With `samples > 0`, also N frames inside each step, and
  `file_classes: ["animation"]`. Sampling is lossy but it is the only way FOLD can carry motion.
- Bench: `node scripts/fold.mjs fold <model.ts> [--samples 8]` writing `<name>.fold` beside the model,
  next to the `render` and `dump` commands in scripts/fold.mjs.
- What it buys: load the final frame in ORIPA, Flat-Folder or Rabbit Ear's layer solver to confirm the
  crease pattern is flat-foldable and our layer order is one of the valid ones; load frame 0 with fold
  angles in Origami Simulator to see the creases collapse; publish models in a format others can read.

## Could a FOLD crease pattern plus a list of steps be a second way to write a model?

**As a full replacement: no.** A crease pattern is the end of the story. It does not say which crease is
folded first, which layers a fold carries, which creases are made and then unfolded (lessons.md: a crease
is two steps), or how a reverse fold or pull moves. Worse, `edges_assignment` gives each crease one
mountain/valley value, for the final state only. A reverse fold turns part of an existing crease from
valley to mountain; the final crease pattern hides that this ever happened. Akitaya et al. show that
recovering a sequence from a crease pattern is a research problem with its own search, and it yields
diagrams, not motion. And most traditional models (the ones this project folds) come as diagrams, not
crease patterns.

**As a helper and a check: yes, in two ways.**

1. **Fold lines given on the sheet, not in model space.** lessons.md spends a whole section on model space
   versus sheet space ("Every fold line ... is given in model space ... a point's model position is its
   mirror image across the fold line"). A crease from a crease pattern is a sheet segment. A helper on
   `StepBuilder` (src/fold.ts), say `s.foldCrease(p: P2, q: P2, o)`, would find a flat face whose sheet
   polygon contains the segment's midpoint, map p and q through that face's current `T` (the same way
   `info()` maps a centroid), and call the existing `fold(a, b, o)` with the model-space points. The rest
   of the step stays as it is (`where`, `side`, `toward`, `insideReverse`, `pull`). I believe this removes
   most "the line is in the wrong place after a turn-over" mistakes, but it is not tested.
2. **The crease pattern as an answer key.** Add `--cp <file.fold>` to `check` in scripts/fold.mjs. After
   compiling, take every edge with `born < Infinity` and its final assignment, and compare with the given
   crease pattern: every reference crease should be covered by our creases, and every crease of ours that
   is not in the reference should be flagged. This tells an agent "your step 7 fold line is 0.03 off", which
   the current check cannot, since today it only knows the paper did not tear (lessons.md: "The check
   passing means the paper is not torn ... It does not mean the model is the right model").

Import code for this is small: read `vertices_coords`, `edges_vertices`, `edges_assignment`; scale the
crease pattern's bounding box onto the sheet passed to `new Folder(pose, sheet)`. No faces or frames are
needed.

## What nobody else does that this does

Verified by reading each tool's own description or source, as cited above:

1. **Compound folds as continuous rigid motion with the creases shut.** `insideReverse` and `pull` in
   src/fold.ts work out the motion exactly (a soft flex line and a lift angle `atan(sin a / tan κ)` for the
   reverse fold; the spine kept in the plane for the pull), and `pin` plus the Gauss-Newton solver
   (`StepBuilder.solve`) handles squash and petal folds. Eos cuts and glues for the same folds. Rabbit Ear's
   reverse and squash folds are stubs. Origami Editor 3D, from its source, has single-plane reflections and
   rotations. (Critic, at `4567d09`. Since then:
   - `vertex(V, creases)` in `src/models/kinematics.ts` gives the exact motion of any four creases about one
     point (Akitaya et al.'s Theorem 6, https://arxiv.org/abs/1812.01160), either of its two ways. The skill
     now teaches squashes with it (`folds.md`); petal folds still use `pin` and the solver.
   - `insideReverse(..., { local: true })` turns its soft line toward the crease so that only the point's
     own paper lifts.
   - `s.rot(..., 'free', { sign })` chooses which way a solved flap starts.

   I found no other tool with a closed form for the four-crease vertex used as a folding step.)
2. **A tear check at every moment.** src/check.ts samples 40 moments per step and fails if any two faces
   that share a crease drift more than 2e-3 apart. The other sequence tools check flat states, if anything.
3. **Layer order carried through motion.** Per-face layer heights (`Track.z0`, `z1`) blend during a step,
   with a `restack` window for when layers trade places. FOLD and the solvers give an order for a state;
   nothing else I read says when, during a fold, the order changes.
4. **Diagram-faithful steps.** Each step carries the matching diagram step number (`StepMeta.diagram`) and
   label, and the lesson element (src/lesson.ts) teaches one step at a time.
5. **Small, MIT, zero dependencies, live SVG in the browser.** The animators that exist are a 1992 Mac
   Classic program, a Java program last updated in 2017, and a Mathematica package.

The honest limits (lessons.md, "What the engine cannot do yet"): no outside reverse fold from a straight
point, no sinks, no curved paper, every step must end flat. A sink is exactly the kind of fold that cut and
glue (Eos) handles easily and continuous rigid motion does not, so it is the open problem to watch.
(Critic, at `4567d09`: two more belong on this list. `lessons.md` now lists a cut first. `SKILL.md` rule 8
also lists crimps. A crimp is two reverse folds, one of them outside, so it waits on the outside reverse
fold (`maths.md`, section 4). OrigamiBench's language has both crimp and outside reverse as library folds,
as flat states only.)

## Summary table

| Tool | Licence | What it is | Steps with motion? | Verdict |
|---|---|---|---|---|
| FOLD | MIT | File format and JS library | No (states only; frames possible) | Export to it |
| Rabbit Ear | GPLv3 | FOLD toolkit, layer solver, axioms | No (reverse/squash are stubs) | Use as outside checker only |
| Origami Simulator | MIT | Whole crease pattern collapses at once | No | Load our crease patterns into it |
| ORIPA | GPLv3 | CP editor, all flat folded states | No | Checker for flat-foldability and layers |
| Oriedita | MIT | CP editor, flat folding | No | Optional checker |
| Flat-Folder | MIT | Flat layer-order solver | No | Checker; MIT solver to study |
| TreeMaker | GPL-2.0+ | Design CPs from a tree | No | Ignore |
| Origamizer and Tachi tools | Proprietary, non-commercial | Polyhedron to CP; rigid kinematics of a CP | No (one motion, not steps) | Ignore |
| ReferenceFinder | GPL | Huzita-Justin reference sequences | Diagrams, no motion | Borrow the idea |
| Origami Simulation (Lang) | Not stated | Sequence of simple folds, animated | Yes, simple folds | Prior art |
| Origami Editor 3D | GPLv3 | Sequence of reflect/rotate folds, GIF and PDF | Yes, single-plane folds | Closest prior art |
| Eos (Ida) | Not stated | Mathematica; HJ folds, cut-and-glue for classical folds | No (flat to flat) | Prior art; contrast |
| FoldingAgent (critic) | Not checked | Agent writes Pureland fold programs from video; FOLD states | No (states) | Possible consumer of our FOLD export |
| OrigamiBench (critic) | Not checked | Fold language compiled to FOLD; benchmark | No (states) | Possible consumer of our FOLD export |

## What I could not verify

- https://rabbitear.org/docs/ would not open (TLS certificate does not match the host). I read the npm
  package source instead.
- github.com web pages and the GitHub API were refused for these repositories in this session, so I read
  files through raw.githubusercontent.com. I could not list the FOLD repository's `examples/` folder; I read
  the examples shipped in the npm package.
- I did not read Flat-Folder's solver source, ORIPA's FOLD writer, or Rabbit Ear's layer solver in detail.
  What ORIPA's multiple frames contain is my inference.
- Origami Editor 3D: the source I read is from 2014; a 2017 version may add things (layers, compound folds)
  that I did not see. Its page was read through a fetch tool that summarises.
- Lang's Origami Simulation: I did not download its source or check its licence.
- Eos: licence and availability not checked; i-eos.org not opened.
- Tachi's Rigid Origami Simulator: I read only its one-line description.
- The `toFOLD` mapping is checked only for shared vertex positions (the scratch test above). I did not
  write a file and load it in ORIPA, Origami Simulator or Flat-Folder.
- Critic's pass: I did not re-run the shared-vertex test at `4567d09`, re-read ORIPA, Oriedita,
  Flat-Folder, TreeMaker, Tachi's page or ReferenceFinder, or check the licences of FoldingAgent's and
  OrigamiBench's code.
