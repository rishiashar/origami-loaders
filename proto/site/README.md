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
