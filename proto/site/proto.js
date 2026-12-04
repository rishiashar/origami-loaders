// Prototype harness: the picker's wiring (from PICKER.md) and the behaviours the Pack direction adds.
(function () {
  const NAMES = ['pack', 'wall', 'now'];   // the newest direction first, so it is what opens
  const root = document.documentElement;
  const picker = document.querySelector('.proto-picker');
  const highlight = picker.querySelector('.proto-picker-highlight');
  const items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
  const replay = picker.querySelector('.proto-picker-replay');
  let current = 0;

  // ── Folding on demand ──
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gliding = new WeakMap();
  /** Seconds the model takes to fold, start to finished. */
  const seconds = (el) => (el.player ? el.player.model.content[1] - el.player.model.content[0] : 4);
  /** Progress at the end of the model's nth fold, from its own timings. */
  function endOf(el, n) {
    const m = el.player.model, [a, b] = m.content;
    const first = m.starts.findIndex((t) => t >= a - 1e-6);
    const i = first + n - 1;
    return Math.min(1, (m.starts[i] + m.steps[i].duration - a) / (b - a));
  }
  /** Move a loader's `progress` to a value over `ms`. Even progress keeps each fold's own easing. */
  function glide(el, to, ms, done) {
    cancelAnimationFrame(gliding.get(el) || 0);
    const from = parseFloat(el.getAttribute('progress') || '0') || 0;
    if (still || ms <= 0 || from === to) { el.setAttribute('progress', String(to)); if (done) done(); return; }
    let t0 = 0;
    const tick = (t) => {
      if (!t0) t0 = t;
      const u = Math.min(1, (t - t0) / ms);
      el.setAttribute('progress', (from + (to - from) * u).toFixed(4));
      if (u < 1) gliding.set(el, requestAnimationFrame(tick)); else if (done) done();
    };
    gliding.set(el, requestAnimationFrame(tick));
  }
  /** Fold a model once from the flat sheet, no slower than `cap` ms, and rest finished. */
  function foldOnce(el, cap, done) {
    cancelAnimationFrame(gliding.get(el) || 0);
    el.setAttribute('progress', '0');
    glide(el, 1, Math.min(seconds(el) * 1000, cap), done);
  }

  // ── The pack: ten sheets fold into the ten models, a few at a time so a phone keeps up ──
  const chips = [...document.querySelectorAll('.k-chip')].map((c) => c.querySelector('origami-loader'));
  let wave = 0;
  function foldPack() {
    if (still) return;
    const mine = ++wave;
    chips.forEach((el) => { cancelAnimationFrame(gliding.get(el) || 0); el.setAttribute('progress', '0'); });
    let next = 0;
    const pump = () => {
      if (mine !== wave || next >= chips.length) return;
      foldOnce(chips[next++], 3400, pump);
    };
    setTimeout(() => { pump(); setTimeout(pump, 500); setTimeout(pump, 1000); }, 300);
  }
  document.querySelectorAll('.k-chip').forEach((c) => c.addEventListener('click', () => { wave++; foldOnce(c.querySelector('origami-loader'), 4200); }));

  function moveHighlight() {
    const el = items[current];
    highlight.style.width = el.offsetWidth + 'px';
    highlight.style.transform = `translateX(${el.offsetLeft}px)`;
  }

  // The page is one document, so a direction is mounted by naming it on <html>,
  // going back to the top and starting its opening again.
  let first = true;
  function mount(i) {
    root.dataset.variant = NAMES[i];
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      if (NAMES[i] === 'pack') {
        // The real page would play this once a session; the picker and Replay always play it.
        let seen = false;
        try { seen = first && sessionStorage.getItem('ol-pack-intro') === '1'; sessionStorage.setItem('ol-pack-intro', '1'); } catch (e) { /* sandboxed */ }
        if (!seen) foldPack();
      } else {
        const hero = NAMES[i] === 'now' ? document.getElementById('hero') : document.querySelector('.v-' + NAMES[i] + ' [data-hero]');
        if (hero && hero.seek) hero.seek(0);
      }
      first = false;
    });
  }

  function setActive(i) {
    if (i < 0 || i >= NAMES.length) return;
    current = i;
    items.forEach((el, j) => {
      el.toggleAttribute('data-active', j === i);
      if (j === i) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
    });
    moveHighlight();
    try {
      const url = new URL(location);
      url.searchParams.set('v', i + 1);
      history.replaceState(null, '', url);
    } catch (e) { /* a sandboxed frame may refuse; the choice just won't survive a reload */ }
    mount(i);
  }

  items.forEach((el, i) => el.addEventListener('click', () => setActive(i)));
  replay?.addEventListener('click', () => mount(current));
  window.addEventListener('resize', moveHighlight);

  document.addEventListener('keydown', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= NAMES.length) setActive(num - 1);
    else if (e.key === 'ArrowRight') setActive((current + 1) % NAMES.length);
    else if (e.key === 'ArrowLeft') setActive((current - 1 + NAMES.length) % NAMES.length);
    else if (e.key === 'r' || e.key === 'R') mount(current);
  });

  setActive(Math.min(NAMES.length, parseInt(new URLSearchParams(location.search).get('v'), 10) || 1) - 1);
  // Enable the slide only after first paint, so load doesn't animate.
  requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));

  // ── 02 Progress: each task ticked folds one corner; all four seal the envelope ──
  const env = document.getElementById('d-env');
  const boxes = [...document.querySelectorAll('.d-task input')];
  function setup() {
    const n = boxes.filter((b) => b.checked).length;
    document.getElementById('d-setup-count').textContent = n + ' of ' + boxes.length;
    document.getElementById('d-setup-status').textContent =
      n === boxes.length ? 'All set. The envelope is sealed.' : n ? (boxes.length - n) + ' to go.' : 'Tick a task to fold a corner.';
    const to = n === boxes.length ? 1 : n === 0 ? 0 : endOf(env, n);
    const from = parseFloat(env.getAttribute('progress') || '0') || 0;
    glide(env, to, (seconds(env) * Math.abs(to - from) * 1000) / 1.25);
  }
  boxes.forEach((b) => b.addEventListener('change', setup));
  document.getElementById('d-setup-reset').addEventListener('click', () => { boxes.forEach((b) => { b.checked = false; }); setup(); });

  // ── 04 Moments ──
  const like = document.getElementById('d-like');
  like.addEventListener('click', () => {
    const on = like.getAttribute('aria-pressed') !== 'true';
    like.setAttribute('aria-pressed', String(on));
    document.getElementById('d-like-n').textContent = on ? '129' : '128';
    // Not liked, it is a line drawing of the finished heart. Liked, it is paper, folded from the flat sheet.
    const heart = like.querySelector('origami-loader');
    cancelAnimationFrame(gliding.get(heart) || 0);
    heart.setAttribute('look', on ? 'paper' : 'ink');
    if (on) foldOnce(heart, 2600); else heart.setAttribute('progress', '1');
  });

  const note = document.getElementById('d-note');
  note.addEventListener('click', () => {
    const open = note.getAttribute('aria-expanded') !== 'true';
    note.setAttribute('aria-expanded', String(open));
    note.setAttribute('aria-label', open ? 'Fold the envelope again' : 'Open the envelope');
    document.getElementById('d-note-hint').textContent = open ? 'Tap to fold it back' : 'Tap to open';
    glide(note.querySelector('origami-loader'), open ? 0 : 1, 1500);
  });

  const boat = document.getElementById('d-boat'), go = document.getElementById('d-empty-go');
  const title = document.getElementById('d-empty-title'), text = document.getElementById('d-empty-text');
  go.addEventListener('click', () => {
    go.disabled = true;
    title.textContent = 'Draft started';
    text.textContent = 'Off it goes.';
    boat.removeAttribute('progress');
    boat.complete();   // plays the model's own ending: the boat sails away
  });
  boat.addEventListener('ol-complete', () => setTimeout(() => {
    boat.setAttribute('progress', '1');
    title.textContent = 'No messages yet';
    text.textContent = 'When someone writes to you, it lands here.';
    go.disabled = false;
  }, 900));

  // ── 05 Identity: the logo folds again when touched ──
  const logo = document.getElementById('d-logo');
  const refold = () => foldOnce(logo.querySelector('origami-loader'), 2600);
  logo.addEventListener('click', refold);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) logo.addEventListener('pointerenter', refold);
})();
