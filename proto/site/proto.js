// Prototype harness: the picker's wiring (from PICKER.md) and the few behaviours the new directions add.
(function () {
  const NAMES = ['now', 'wall', 'sheet', 'guide'];
  const root = document.documentElement;
  const picker = document.querySelector('.proto-picker');
  const highlight = picker.querySelector('.proto-picker-highlight');
  const items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
  const replay = picker.querySelector('.proto-picker-replay');
  let current = 0;

  function moveHighlight() {
    const el = items[current];
    highlight.style.width = el.offsetWidth + 'px';
    highlight.style.transform = `translateX(${el.offsetLeft}px)`;
  }

  // The page is one document, so a direction is mounted by naming it on <html>,
  // going back to the top and starting its opening fold again.
  function mount(i) {
    root.dataset.variant = NAMES[i];
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      const heroes = i === 0 ? [document.getElementById('hero')] : [...document.querySelectorAll('.v-' + NAMES[i] + ' [data-hero]')];
      heroes.forEach((el) => { if (el && el.seek) el.seek(0); });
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

  setActive((parseInt(new URLSearchParams(location.search).get('v'), 10) || 1) - 1);
  // Enable the slide only after first paint, so load doesn't animate.
  requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));

  // ── Sheet: the page is the paper. Picking a colour, here or in "Make it yours", repaints it. ──
  const sheet = document.getElementById('s-sheet');
  /** OKLab lightness of a hex colour: above 0.6 the sheet is light and takes dark ink. */
  function lightness(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  }
  function setSheet(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    sheet.style.setProperty('--sheet', hex);
    sheet.dataset.ink = lightness(hex) > 0.6 ? 'dark' : 'light';
    sheet.querySelectorAll('.s-sw').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hex.toLowerCase() === hex.toLowerCase())));
  }
  sheet.querySelectorAll('.s-sw').forEach((b) => b.addEventListener('click', () => {
    const twin = document.querySelector('.paper[data-hex="' + b.dataset.hex + '"]');
    if (twin) twin.click(); else setSheet(b.dataset.hex);
  }));
  document.querySelectorAll('.paper[data-hex]').forEach((b) => b.addEventListener('click', () => setSheet(b.dataset.hex)));
  const custom = document.querySelector('.paper.custom input');
  if (custom) custom.addEventListener('input', () => setSheet(custom.value));

  const sModel = document.getElementById('s-model');
  sModel.addEventListener('ol-step', (e) => {
    document.getElementById('s-step-n').textContent = 'Step ' + e.detail.diagram + ' of ' + (sModel.stepCount || 14);
    document.getElementById('s-step-l').textContent = e.detail.label;
  });

  // ── Field guide: tap a specimen and it folds once, naming each step, then rests finished. ──
  let folding = null;
  function rest(btn) {
    btn.querySelector('origami-loader').setAttribute('progress', '1');
    btn.setAttribute('aria-pressed', 'false');
    btn.querySelector('.g-note').textContent = btn.dataset.note;
    if (folding === btn) folding = null;
  }
  document.querySelectorAll('.g-plate').forEach((btn) => {
    const el = btn.querySelector('origami-loader');
    let seen = 0;
    el.addEventListener('ol-step', (e) => {
      if (folding !== btn) return;
      if (e.detail.index < seen) { rest(btn); return; }   // it has come round again: one fold is enough
      seen = e.detail.index;
      btn.querySelector('.g-note').textContent = e.detail.label;
    });
    btn.addEventListener('click', () => {
      if (folding === btn) { rest(btn); return; }
      if (folding) rest(folding);
      folding = btn; seen = 0;
      btn.setAttribute('aria-pressed', 'true');
      el.removeAttribute('progress');
      el.seek(0);
    });
  });
})();
