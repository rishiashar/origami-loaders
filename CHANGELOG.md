# Changelog

## 0.2.0

- `<origami-lesson>` teaches a model one step at a time: Back and Next (or ← and →) move between steps, Next plays that step's fold, and Replay plays it again. It shows the step number and label, follows the loader's looks and themes, and stops before the model's own show, such as the crane flying off.
- The fold check ships in the package as `origami-loaders/check`, so anyone writing a model can check that the right side of the paper shows, no fold undoes itself and no crease comes apart.
- The geometry the ten models are written with is exported too (`P2`, `Vec3`, `side`, `intersect`, `apply`, `rotation`, and `turn`, `angleAbout`, `track` and their vector helpers), so a model of your own can be written the same way.
- A flap of two or more layers no longer flashes its inside while it turns over. Its layers keep their order across the flap for the whole turn, as stiff paper does. The crane, fox, frog, heart, plane, swan and whale all showed a white flash mid-fold on some step; none does now.
- Two folds in one step with `at` windows stack as the same two folds in two steps would: the hand that lands later lands on top.
- `tuck` folds a flap into a pocket: it turns like any fold and ends under the pocket's front layer, and it is drawn sliding under that layer on the way.
- `layer` takes a filter as well as a list of faces, so a layer order can be named by where the paper came from.
- `within` and `inside` are exported: `within(moved)` is a filter for everything a fold moved, and it still holds after later folds cut those faces.
- `vertex(V, creases)` is exported: give how far one of four creases that meet at a point has turned, and it gives how far each of the others has, exactly. A squash, or a pocket opened and pressed flat, is a few lines with it. `tabulate` is exported too: it turns an angle worked out moment by moment into one smooth turn, with no jump of 360°.
- `track` follows a root where the function touches zero without changing sign, as it often does where a flap lands flat. A root that ends within 0.06° of a multiple of 90° ends exactly on it when the function is zero there too. Where no root is near the last one, it throws and says at which moment, instead of holding the last value. `angleAbout` takes `near`, the turn to stay within half a turn of, so an angle that passes ±180° stays continuous.
- `rot(a, b, 'free', { sign: 1 | -1 })` says which way a solved angle leaves 0. From flat paper a collapse can often fold more than one way, and without a sign the solver can take one the paper does not, such as a plain fold where a squash was meant. A step whose angle never turns the way it is told throws. Solved angles that end within 0.1 rad of a multiple of 90° end exactly on it when the pins hold there at least as well, so a solved collapse ends flat.
- `insideReverse` with `local: true` keeps the spread in the point's own paper: the soft line turns toward the crease until it clears every other face, and the rest of the model stays still. Where it cannot, it throws and names the face in the way. The outside reverse fold error says the crease is taken as the whole line, and names the piece on the wrong side.
- `compile({ leftOut: { 2: 'why' } })` records the diagram steps a model leaves out on purpose, each with its reason. The type is `LeftOut`.
- The fold check finds two more faults. THROUGH: a flap that lies flat on, or under, a layer and goes through it, whether that layer stays still or moves too, such as a fold turned the wrong way, a wing beat on a wing with paper against it, or two flaps that swing through each other. ORDER also reports a flap of several layers painted inside out.
- THROUGH also catches two flaps that start apart and pass through each other where they meet, such as two flaps folded in from both sides at once that overlap in the middle. It catches paper that comes to lie on a layer during a step and then goes through it, too.
- ORDER reports two faces painted in the wrong order only where some of their overlap shows. Where paper drawn after both covers the overlap, the order cannot be seen, and nothing is reported. A strip of overlap under half a pixel wide, in a picture of the loader 720 px across, does not count either.
- THROUGH also catches two faces joined along a crease that fold past lying flat on each other, such as a flap hinged 200° about its own crease, or a flick that swings to both sides of a tail lying against the body. Tearing and THROUGH look more often inside a fold whose `at` window is short, so a flap folded over a small part of a step is not passed over.
- `inspect(model, moments, { steps })` checks only the steps named, by index, so one step can be looked at again at more moments.
- Four steps drew a far layer over a nearer one for part of the step: the plane opening its wings, the frog folding its sides to the centre and squashing out its back legs (drawn inside out for a moment), and the crane flying off. None does now, at any of 200 moments a step. The finished models look as they did.
- The crane's wings, as it flies off, beat down from where they spread and rise less than 2° above it. Any higher, their roots were drawn in the wrong order against the body.
- The whale's steps carry origami.me's numbers, 3 to 9 where they were 2 to 8, so `currentStep` and `ol-step` give the step of their diagram. The frog, swan and whale name the diagram steps they leave out, each with its reason.

## 0.1.2

- `swan` folds the way paper does. The tip folds back for the head before the model folds in half; then the neck is pulled up and the head after it, as origami.me teaches. Each pull is worked out exactly: the crease at the base swings round and the chest folds with it, so the neck never comes loose from the body.
- `whale` folds its tail with a plain mountain fold, as origami.me does, and flicks it by opening that fold a little.
- `crane` no longer comes apart at its neck, tail and head. The engine can now flex paper: for an inside reverse fold the layers beside the crease spread open along a soft line, the point swings through between them, and they close again. `insideReverse` is on the step builder for your own models.
- The fold check is stricter: every crease of every model is checked at 40 moments of every step, with no exceptions.
- The crane stays in the frame while its neck and tail fold up: the view closes in on the body only once the second leg has risen.

## 0.1.1

- `frog` folds the way origami.me teaches it. After the front legs, the bottom folds up and the sides fold in. Then the bottom is pushed up and its side flaps squash out to become real back legs. The bottom then folds up and back down in half for the spring. The finished frog sits side-on and pitches nose-up as it hops.
- The README links to the demo site, [origami-loaders.vercel.app](https://origami-loaders.vercel.app), where every model, look and paper colour folds live.
- The package's homepage on npm is the demo site.

## 0.1.0

The first release. `<origami-loader>` is a loader that folds a sheet of paper into an origami model, drawn in 3D as live SVG. It is one web component with no dependencies, and works in plain HTML, React, Vue, Svelte or any other framework.

```sh
npm i origami-loaders
```

```html
<script src="https://cdn.jsdelivr.net/npm/origami-loaders"></script>
<origami-loader model="crane" look="paper"></origami-loader>
```

### Ten models

- `crane`: all 14 steps of the classic diagram, then it flies off.
- `plane`: the classic dart in 7 steps. It circles once, then flies off.
- `pleat`: an accordion that breathes, for waits with no end in sight.
- `envelope`: four corners to the centre, so a quarter of the work is one corner.
- `boat`: a sailboat in three folds. It rocks, then sails off.
- `frog`: the traditional jumping frog. It hops twice, then hops away.
- `swan`: kite, neck, head. It drifts, then glides off.
- `heart`: the classic heart. It beats.
- `whale`: the traditional whale, from a fish base. It swims, flicks its tail and dives.
- `fox`: a fox's face. It tilts its head and twitches its ears.

### Four looks

`ink` line art, `blueprint` wireframe with fold lines, `graphite` shading and two-tone `paper` with a grain that folds with the sheet. Each one works in light and dark, and can be recoloured with CSS custom properties.

### Real progress

Set `progress` from 0 to 1 and the paper shows that point of the fold. Call `complete()` when the work is done: the model plays its ending, then fires `ol-complete`. `seek()`, `currentStep` and the `ol-step` event let a page follow the fold step by step.

### Built in

- Reduced motion is respected, and loaders pause when they scroll off screen.
- Safe to import during server rendering (Next.js, Nuxt, SvelteKit, Astro).
- About 21 kB gzipped with all ten models. The Paper Shaders grain loads on demand as its own chunk.
- The folding engine is exported (`Folder`, `registerModel`), so a page can fold and register its own models.
