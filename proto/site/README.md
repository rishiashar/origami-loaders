# Prototype: site directions

Throwaway. Four versions of the demo site's opening behind a picker, to choose a direction for the redesign.
Nothing in `src/` or `demo/` imports from here, and it is deleted once a direction is chosen.

- **Now**: the page as it is, unchanged.
- **Wall**: the examples are the site.
- **Sheet**: one model on a sheet of coloured paper.
- **Guide**: the ten models as a specimen sheet, in a serif.

```sh
npm run build && node proto/site/build.mjs
cd proto/site/dist && python3 -m http.server 8765    # then open http://localhost:8765
```

Keys: `1`–`4` or `←` `→` switch, `R` replays the opening fold.

Instrument Serif (in `fonts/`) is licensed under the SIL Open Font License 1.1.

## Decisions so far

- **Structure: Wall.** The examples stay and lead as a grid. Chosen over Sheet (examples a scroll away) and Guide.
  All four looked wrong visually, so Wall is the structure to keep, not the look.
- **Positioning: animated origami for the web, and the engine that folds it.** Loading is one use case, not the identity.
  Rejected: "loaders for long waits" as the headline position. It stays as the main use case.
- **Use cases kept:**
  - Wait: the eight loader examples.
  - Progress: an onboarding checklist, one fold per finished step.
  - Teach: fold along, print the instructions, geometry lessons.
  - Moments: success, empty states and 404s, unfold to reveal, send someone a crane.
  - Identity: a logo that folds, avatars, an icon family.
  - Fold your own: ask an AI to fold it, designers publishing their own models, your own mascot or logo.
- **Use cases cut:** the focus timer and countdowns. A fold only reads as a fold when it moves in seconds, so
  folding is driven by events (a step finishes, one fold plays), never by slow clock time. Streaks are parked.
- **Rule for other people's models:** traditional models and a company's own marks are fine. A living designer's
  model is that designer's to publish, so nothing here reproduces one without them.
- **Open:** whether the name `origami-loaders` still fits, and what exactly looked wrong in round one.
