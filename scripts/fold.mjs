#!/usr/bin/env node
// The model writer's bench: fetch the diagram, then check, see and inspect a model beside it while you write it.
//
//   node scripts/fold.mjs diagram <url> --out <dir>              the diagram's steps, text and pictures, off its page
//   node scripts/fold.mjs check  <model.ts>                      steps, the fold check, and what it found
//   node scripts/fold.mjs render <model.ts> [options]            pictures of every step, to look at
//   node scripts/fold.mjs dump   <model.ts> <step> [--at 0.5]    every face at one moment
//   node scripts/fold.mjs stack  <model.ts> <step> <x,y>         the layers under one point, top first
//   node scripts/fold.mjs new    <path/name.ts>                  a starting file
//
// The working loop: diagram once, then for each step check, and render --out <dir> --beside <diagram dir>.
//
// <model.ts> exports a function that returns `F.compile()` (default export, or one named build…),
// and imports the engine from 'origami-loaders', as a model outside this repo would.
// <step> is a step's index, its whole label, or the start of its label if no other step starts the same way.
// --at is a fraction of the step, 0 to 1 (default 0.999).
// check also type-checks the model file, because a misspelt option is ignored when the model runs.
//
// render options:
//   --out <dir>            where the pictures go (default: out/ beside the model)
//   --beside <dir>         also beside.png: each diagram step's picture, its result and the model's frame, one row
//                          a step (<dir> is what `diagram` wrote; a long model wraps into beside-1.png, beside-2.png ...)
//   --step "Label@0.5"     also draw this moment of a step (repeat for more)
//   --strip "Label"        one step as a row of frames, start to end (--frames 8); repeat for more steps
//   --big "Label@0.999"    one moment, large; repeat for more
//                          With --strip or --big only those pictures are drawn. Without them: sheet.png, every
//                          step's end side by side, and final.png, the finished model large.
//   --look paper|ink|graphite|blueprint    --front "#E4685A"    --size 260    --cols 6
//
// diagram fetches the page with curl (through the session's proxy) and writes into <dir>: steps.md (each step's
// number, text and pictures; the credit and URL at the top), steps.json (the same, for --beside), step-01.png ...
// (the diagram pictures), photo-01.jpg ... (photos, where the page has them), finished.png and finished-photo.*,
// diagram.png (every step picture on one sheet) and page.html. It reads origami.me's step blocks, or any page whose
// steps are "Step N" headings; on a page with neither it guesses from "Step N" in the text and says so. <dir> must be outside the repository: the pictures and
// words are the site's, not ours to commit.
import { build } from 'esbuild';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

process.setSourceMapsEnabled?.(true);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Inside this repo, 'origami-loaders' is the source itself. */
const engine = {
  name: 'engine',
  setup(b) {
    b.onResolve({ filter: /^origami-loaders(\/check)?$/ }, (a) => ({ path: join(root, a.path.endsWith('/check') ? 'src/check.ts' : 'src/index.ts') }));
  },
};
const PICK = `const pick = (M) => M.default ?? Object.values(M).find((v) => typeof v === 'function' && /^build/i.test(v.name)) ?? Object.values(M).find((v) => typeof v === 'function');
const make = pick(M);
if (!make) throw new Error('The model file exports no function. Export one that returns F.compile(), for example: export function buildCup() { ... }');`;

function fail(msg) { console.error(msg); process.exit(1); }
function modelPath(arg) {
  if (!arg) fail('Which model? Give the path to its file, for example: node scripts/fold.mjs check evals/cup/model.ts');
  const p = resolve(arg);
  if (!existsSync(p)) fail(`No file at ${p}`);
  return p;
}
function flag(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}
function at(args) {
  const v = flag(args, '--at');
  if (v === undefined) return undefined;
  const u = Number(v);
  if (!(u >= 0 && u <= 1)) fail(`--at is a fraction of the step, 0 to 1 (0.5 is halfway), not "${v}".`);
  return u;
}
function flags(args, name) {
  const out = [];
  args.forEach((a, i) => { if (a === name) out.push(args[i + 1]); });
  return out;
}

/** Bundle the bench with the model and load it in Node. */
async function bench(file) {
  const dir = mkdtempSync(join(tmpdir(), 'fold-'));
  const outfile = join(dir, 'bench.mjs');
  try {
    await build({
      stdin: { contents: `import * as M from ${JSON.stringify(file)};\nimport * as B from ${JSON.stringify(join(root, 'scripts/fold-bench.ts'))};\n${PICK}\nexport const run = (cmd, o) => B[cmd](make, o);`, resolveDir: root, loader: 'ts' },
      bundle: true, platform: 'node', format: 'esm', outfile, sourcemap: 'inline', logLevel: 'silent', plugins: [engine],
    });
  } catch (e) {
    fail('The model does not compile:\n' + (e.errors ?? []).map((x) => `  ${x.location ? `${x.location.file}:${x.location.line}:${x.location.column}: ` : ''}${x.text}`).join('\n'));
  }
  const done = () => rmSync(dir, { recursive: true, force: true });
  try {
    return { run: (await import(pathToFileURL(outfile).href)).run, done };
  } catch (e) { done(); fail(`The model failed while it was being loaded:\n  ${e?.message ?? e}`); }
}

/** What went wrong in the model, with the lines of .ts files that led there. A bench mistake has no stack. */
function failed(e) {
  if (e?.usage) return e.message;
  return `The model failed while it was being built:\n  ${e?.message ?? e}\n${String(e?.stack ?? '').split('\n').filter((l) => /\.ts:\d+/.test(l)).slice(0, 6).join('\n')}`;
}

/** Type errors in the model file and what it imports, as "file:line:col: message". Empty when clean or TypeScript is missing. */
function typeErrors(file) {
  const tsc = join(root, 'node_modules/typescript/bin/tsc');
  if (!existsSync(tsc)) return [];
  const dir = mkdtempSync(join(tmpdir(), 'fold-types-'));
  try {
    writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ extends: join(root, 'tsconfig.json'), compilerOptions: { types: [] }, files: [file], include: [] }));
    const r = spawnSync(process.execPath, [tsc, '-p', join(dir, 'tsconfig.json'), '--pretty', 'false'], { encoding: 'utf8' });
    return r.stdout.split('\n').filter((l) => / error TS\d+: /.test(l)).map((l) => l.replace(/^(.*?)\((\d+),(\d+)\): error TS\d+: /, '$1:$2:$3: '));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

async function text(cmd, file, o) {
  const b = await bench(file);
  try {
    const r = b.run(cmd, o);
    console.log(r.text);
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) {
    console.error(failed(e));
    process.exitCode = 1;
  } finally { b.done(); }
}

async function render(file, args) {
  const out = resolve(flag(args, '--out', join(dirname(file), 'out')));
  const look = flag(args, '--look', 'paper');
  const front = flag(args, '--front', '#E4685A');
  const size = Number(flag(args, '--size', 260));
  const cols = Number(flag(args, '--cols', 6));
  const dir = flag(args, '--beside') && resolve(flag(args, '--beside'));
  if (dir && !existsSync(join(dir, 'steps.json'))) fail(`No steps.json in ${dir}. Make it first: node scripts/fold.mjs diagram <url> --out ${dir}`);
  mkdirSync(out, { recursive: true });

  // A moment is "Label" or "Label@0.5". Every label is looked up once, by the same rule as dump and stack.
  const spec = (text, fallback = 0.999) => {
    const m = /^(.*)@(\d*\.?\d+)$/.exec(text);
    return m ? { label: m[1], u: Number(m[2]) } : { label: text, u: fallback };
  };
  const strips = flags(args, '--strip').map((t) => spec(t));
  const bigs = flags(args, '--big').map((t) => spec(t));
  const extra = flags(args, '--step').map((t) => spec(t, 0.5));
  const asked = [...strips, ...bigs, ...extra];
  if (asked.some((a) => a.label === undefined)) fail('--strip, --big and --step each take a step: its index or the start of its label.');

  const b = await bench(file);
  let steps;
  try {
    const o = b.run('outline', { find: asked.map((a) => a.label) });
    steps = o.steps;
    asked.forEach((a, i) => { a.k = o.found[i]; });
  } catch (e) { b.done(); fail(failed(e)); }
  b.done();

  const bundle = await build({
    stdin: { contents: `import { registerModel } from 'origami-loaders';\nimport * as M from ${JSON.stringify(file)};\n${PICK}\nregisterModel('wip', make);`, resolveDir: root, loader: 'ts' },
    bundle: true, platform: 'browser', format: 'iife', write: false, logLevel: 'silent', plugins: [engine],
  });
  const js = bundle.outputFiles[0].text;

  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { fail('render needs Playwright (npm i -D playwright, or set NODE_PATH to a global install).'); }
  // Darker than white paper, so a sheet that starts white side up can be seen against it.
  const bg = '#dedad1';
  const browser = await chromium.launch();
  const shoot = async (px, moments, caption) => {
    const page = await browser.newPage({ viewport: { width: px, height: px + (caption ? 30 : 0) } });
    await page.setContent(`<body style="margin:0;background:${bg};font:12px system-ui,sans-serif;color:#333">${caption ? '<div id=cap style="height:30px;padding:8px 8px 0;box-sizing:border-box;white-space:nowrap;overflow:hidden"></div>' : ''}</body>`);
    await page.addScriptTag({ content: js });
    // The loader goes in once the model is registered, so it finds it.
    await page.evaluate(([look, px, bg, front]) => {
      const l = document.createElement('origami-loader');
      l.id = 'l';
      for (const [k, v] of Object.entries({ model: 'wip', look, paused: '', texture: 'none' })) l.setAttribute(k, v);
      l.style.cssText = `display:block;width:${px}px;height:${px}px;--ol-bg:${bg};--ol-front:${front}`;
      document.body.append(l);
    }, [look, px, bg, front]);
    await page.waitForTimeout(250);
    const shots = [];
    for (const { k, u } of moments) {
      const s = steps[k];
      await page.evaluate(([t, c]) => { document.getElementById('l').seek(t); const cap = document.getElementById('cap'); if (cap) cap.textContent = c; }, [s.start + s.duration * Math.min(u, 0.9999), `${k}. ${s.label}${u < 0.99 ? ` · ${Math.round(u * 100)}%` : ''}`]);
      await page.waitForTimeout(40);
      shots.push(await page.screenshot());
    }
    await page.close();
    return shots;
  };
  const sheet = async (shots, px, perRow, path) => {
    const page = await browser.newPage({ viewport: { width: Math.min(shots.length, perRow) * (px + 2), height: 100 } });
    await page.setContent(`<body style="margin:0;background:#bbb;display:flex;flex-wrap:wrap;gap:2px">${shots.map((s) => `<img src="data:image/png;base64,${s.toString('base64')}" width=${px} height=${px + 30}>`).join('')}</body>`);
    await page.screenshot({ path, fullPage: true });
    await page.close();
  };

  // What a picture shows, beside its path: files are named by step index, diagrams by their own numbers.
  const said = (path, k) => console.log(`${path}    step ${k} "${steps[k].label}", diagram ${steps[k].diagram}`);
  const n = Number(flag(args, '--frames', 8));
  for (const { k } of strips) {
    const path = join(out, `strip-${k}.png`);
    await sheet(await shoot(size, Array.from({ length: n }, (_, i) => ({ k, u: i / (n - 1) })), true), size, n, path);
    said(path, k);
  }
  for (const m of bigs) {
    const path = join(out, `big-${m.k}${m.u < 0.99 ? `-${Math.round(m.u * 100)}` : ''}.png`);
    writeFileSync(path, (await shoot(720, [m], false))[0]);
    said(path, m.k);
  }
  if (!strips.length && !bigs.length) {
    const all = [...steps.map((s) => ({ k: s.k, u: 0.999 })), ...extra];
    const path = join(out, 'sheet.png');
    await sheet(await shoot(size, all, true), size, cols, path);
    console.log(path);
    const last = steps.filter((s) => s.phase !== 'outro').pop();
    writeFileSync(join(out, 'final.png'), (await shoot(720, [{ k: last.k, u: 0.999 }], false))[0]);
    console.log(join(out, 'final.png'));
  } else {
    console.log('Only the pictures asked for were drawn. sheet.png and final.png come from a render with no --strip and no --big.');
  }
  if (dir) await beside(browser, steps, shoot, dir, out);
  await browser.close();
}

/** Diagram steps to a picture, a few rows each, so every picture stays readable at about 1600 px wide. */
const BESIDE_ROWS = 4;

/**
 * beside.png: one row per diagram step. The diagram's picture of the step (the fold to make), its next picture
 * (the result), and the model at the end of the last step that names that diagram step. Outro steps are left
 * out: the model has faded away by their end.
 */
async function beside(browser, steps, shoot, dir, out) {
  const d = JSON.parse(readFileSync(join(dir, 'steps.json'), 'utf8'));
  const own = steps.filter((s) => s.phase !== 'outro');
  const rows = d.steps.map((ds, i) => {
    const mine = own.filter((s) => s.diagram === ds.n);
    const result = d.steps[i + 1]?.drawings[0] ?? d.finished?.drawings[0];
    return { ds, mine, at: mine[mine.length - 1], result, resultName: d.steps[i + 1] ? `step ${d.steps[i + 1].n}` : 'finished' };
  });
  const px = 400;
  const shots = await shoot(px, rows.filter((r) => r.at).map((r) => ({ k: r.at.k, u: 0.999 })), false);
  rows.filter((r) => r.at).forEach((r, i) => { r.shot = shots[i]; });

  const img = (src) => `<img src="${src}" style="width:100%;height:${px}px;object-fit:contain;display:block">`;
  const empty = (why) => `<div style="height:${px}px;display:flex;align-items:center;justify-content:center;color:#a33;font-size:22px">${why}</div>`;
  const cell = (cap, body, bg = '#fff') => `<div style="background:${bg}"><div style="padding:6px 8px;font-size:15px;color:#555;height:20px;white-space:nowrap;overflow:hidden">${cap}</div>${body}</div>`;
  const row = (r) => `<div style="display:grid;grid-template-columns:250px repeat(3,${px}px);gap:4px">
    <div style="background:#fff;padding:10px;font-size:14px;line-height:1.35;overflow:hidden;max-height:${px + 32}px"><div style="font:bold 26px system-ui,sans-serif">Step ${r.ds.n}</div>${esc(cut(r.ds.text.join(' '), 420))}</div>
    ${cell(`Step ${r.ds.n}: the fold`, r.ds.drawings.length ? `<div style="display:flex">${r.ds.drawings.map((f) => `<div style="flex:1">${img(dataUri(join(dir, f)))}</div>`).join('')}</div>` : empty('no picture'))}
    ${cell(`Its result (${r.resultName})`, r.result ? img(dataUri(join(dir, r.result))) : empty('no picture'))}
    ${cell(r.at ? esc(`Model ${r.mine.map((s) => s.k).join(', ')}: ${r.at.label}`) : 'The model', r.shot ? img(`data:image/png;base64,${r.shot.toString('base64')}`) : empty('not in the model'), '#f4f2ec')}
  </div>`;
  const head = `<div style="display:grid;grid-template-columns:250px repeat(3,${px}px);gap:4px;font:bold 16px system-ui,sans-serif;padding:4px 0">
    <div>${esc(cut(d.title, 70))}</div><div>The diagram: the fold to make</div><div>The diagram: its result</div><div>The model, at the end of its step</div></div>`;

  for (const f of readdirSync(out)) if (/^beside(-\d+)?\.png$/.test(f)) rmSync(join(out, f));
  const pages = [];
  for (let i = 0; i < rows.length; i += BESIDE_ROWS) pages.push(rows.slice(i, i + BESIDE_ROWS));
  const page = await browser.newPage({ viewport: { width: 250 + 3 * px + 12 + 16, height: 100 } });
  for (const [i, part] of pages.entries()) {
    await page.setContent(`<body style="margin:0;padding:8px;background:#bbb;font:14px system-ui,sans-serif;color:#222;display:flex;flex-direction:column;gap:4px">${head}${part.map(row).join('')}</body>`);
    await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
    const path = join(out, pages.length > 1 ? `beside-${i + 1}.png` : 'beside.png');
    await page.screenshot({ path, fullPage: true });
    console.log(path);
  }
  await page.close();

  const known = new Set(d.steps.map((s) => s.n));
  const stray = own.filter((s) => s.phase !== 'intro' && !known.has(s.diagram));
  if (stray.length) console.log(`Model steps whose diagram number is not a step on the page: ${stray.map((s) => `${s.k} "${s.label}" (#${s.diagram})`).join(', ')}`);
  const missing = rows.filter((r) => !r.at).map((r) => r.ds.n);
  if (missing.length) console.log(`Diagram steps not in the model: ${missing.join(', ')}`);
}

// ---- diagram: a diagram's steps off its page ----

/** Some sites answer a script with a bot check, so curl says it is a browser. */
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/** Download one URL to a file with curl, which goes through the session's proxy. Resolves to an error message, or '' when it worked. */
function curl(url, file) {
  return new Promise((done) => {
    const p = spawn('curl', ['-sSfL', '--retry', '3', '-A', UA, '-o', file, '-w', '%{http_code}', url]);
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => done(`curl did not run: ${e.message}`));
    p.on('close', (code) => done(code === 0 ? '' : `curl exit ${code}${out && out !== '000' ? `, HTTP ${out}` : ''}${err.trim() ? `: ${err.trim().split('\n').pop()}` : ''}`));
  });
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', deg: '°', times: '×' };
/** HTML to plain text: tags gone, entities read, white space squeezed. */
function plain(html) {
  return html.replace(/<\/?(?:a|b|i|em|strong|span|mark|code|sub|sup)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ').trim();
}
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1];

/** The whole <div> that opens at `start`, to its matching </div>. */
function divAt(html, start) {
  const re = /<(\/?)div\b[^>]*>/gi;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (depth === 0) return html.slice(start, re.lastIndex); }
  return html.slice(start);
}

/**
 * Every picture in a piece of a page, in order, full size: links to images, lazy-loaded and plain <img>, and a
 * video's poster (on origami.me the poster is the photo of hands folding the step).
 */
function pictures(html, base) {
  const out = [];
  for (const [tag] of html.matchAll(/<(?:a|img|video)\b[^>]*>/gi)) {
    const kind = tag.match(/^<(\w+)/)[1].toLowerCase();
    const src = kind === 'a' ? attr(tag, 'href') : kind === 'video' ? attr(tag, 'poster') : attr(tag, 'data-lazy-src') ?? attr(tag, 'data-src') ?? attr(tag, 'src');
    if (!src || src.startsWith('data:') || !/\.(png|jpe?g|gif|webp)(\?|$)/i.test(src)) continue;
    if (/logo|avatar|gravatar|icon|emoji/i.test(src)) continue;
    const w = Number(attr(tag, 'width'));
    if (w && w < 150) continue;
    const url = new URL(src.replace(/&amp;/g, '&'), base).href.replace(/-\d+x\d+(\.\w+)$/, '$1');
    const alt = attr(tag, 'alt') ?? attr(tag, 'aria-label') ?? '';
    const seen = out.find((p) => p.url === url);
    if (seen) seen.alt ||= alt;
    else out.push({ url, alt, video: kind === 'video' });
  }
  return out;
}
/** A line drawing, not a photo: origami.me names them so, in the file and the alt text. */
const isDrawing = (p) => !p.video && /diagram/i.test(p.url + ' ' + p.alt);

/**
 * origami.me: each step is a block (a group with the class is-style-group-step, or on older pages a column with
 * the class step-container) holding a "Step N" heading, a video or photo, the diagram and paragraphs of text.
 * The block headed "... Complete" holds the finished model. Null when the page has no such blocks.
 */
function origamiMe(html, base) {
  const blocks = [...html.matchAll(/<div\b[^>]*\bclass="([^"]*)"[^>]*>/gi)]
    .filter((m) => m[1].split(/\s+/).some((c) => c === 'is-style-group-step' || c === 'step-container'))
    .map((m) => divAt(html, m.index).replace(/<noscript>[\s\S]*?<\/noscript>/gi, ''));
  if (!blocks.length) return null;
  const steps = [], others = [];
  for (const b of blocks) {
    const head = plain(b.match(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/i)?.[1] ?? '');
    const text = [...b.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => plain(m[2])).filter(Boolean);
    const pics = pictures(b, base);
    const part = { name: head, text, drawings: pics.filter(isDrawing).map((p) => p.url), photos: pics.filter((p) => !isDrawing(p)).map((p) => p.url) };
    const n = head.match(/^step\s*(\d+)/i);
    if (n) steps.push({ n: Number(n[1]), ...part });
    else if (steps.length && pics.length) others.push(part);
  }
  // The finished model: the block after the steps that says so ("... Is Complete", "Ready to Be Displayed!" with a -completed picture).
  const finished = others.find((o) => /complet|finish/i.test(o.name + o.drawings + o.photos)) ?? others[0] ?? null;
  return steps.length ? { how: "origami.me's step blocks", guessed: false, steps, finished } : null;
}

/**
 * A page whose steps are headings: "Step 1", "Step 2" ... each followed by its pictures and words, up to the next
 * heading. origami.me's pages built with column blocks are like this, and so are many other sites. Null when the
 * page has no such headings.
 */
function byHeadings(html, base) {
  const body = html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  const heads = [...body.matchAll(/<h([2-5])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ at: m.index, end: m.index + m[0].length, name: plain(m[2]) }));
  const steps = [];
  let finished = null;
  heads.forEach((h, i) => {
    const n = h.name.match(/^step\s*(\d{1,3})\b/i);
    const last = steps[steps.length - 1];
    const isEnd = !n && last && !finished && /complet|finish|done|ready/i.test(h.name);
    if (!n && !isEnd) return;
    const piece = body.slice(h.end, heads[i + 1]?.at ?? h.end + 20000);
    const text = [...piece.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => plain(m[2])).filter(Boolean);
    const pics = pictures(piece, base);
    const part = { name: h.name, text, drawings: pics.filter(isDrawing).map((p) => p.url), photos: pics.filter((p) => !isDrawing(p)).map((p) => p.url) };
    if (isEnd) finished = part;
    // A page can list its steps twice (a summary first): keep the run 1, 2, 3 ... that comes with pictures.
    else if (Number(n[1]) === 1 && steps.length && !steps.some((s) => s.drawings.length + s.photos.length)) steps.splice(0, steps.length, { n: 1, ...part });
    else if (!last || Number(n[1]) > last.n) steps.push({ n: Number(n[1]), ...part });
  });
  if (steps.length < 2) return null;
  // No picture on the page is named as a diagram: then a step's first picture is its diagram.
  let how = 'the page\'s "Step N" headings';
  if (!steps.some((s) => s.drawings.length)) {
    for (const part of [...steps, finished].filter(Boolean)) part.drawings = part.photos.splice(0, 1);
    how += ', each step with the first picture under its heading (no picture on the page is named a diagram)';
  }
  return { how, guessed: false, steps, finished };
}

/**
 * Any other site: find "Step N" in the page's text and give each step the pictures that follow it, up to the
 * next step (or those before it, if that fits the page better). A guess: the output says so.
 */
function guessSteps(html, base) {
  const body = html.replace(/<(script|style|head|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  // Look for "Step N" in the text only, not in attributes ("alt="step 1""): tags become spaces, so positions still match.
  const text = body.replace(/<[^>]*>/g, (t) => ' '.repeat(t.length));
  const words = [...text.matchAll(/\bstep[ \t]*(\d{1,3})\b/gi)].map((m) => ({ n: Number(m[1]), at: m.index, end: m.index + m[0].length, by: '"Step N" in the text' }));
  // Some sites number their steps only in markup: <li class="step 2">, or <p class="step">2. Fold ...
  const tags = [...body.matchAll(/<(?:li|div|section|figure|p|h\d)\b[^>]*\bclass="([^"]*\bstep\b[^"]*)"[^>]*>/gi)].map((m) => {
    const end = m.index + m[0].length;
    const n = m[1].match(/\d+/)?.[0] ?? plain(body.slice(end, end + 400)).match(/^\D{0,20}?(\d{1,3})\b/)?.[1];
    return n && { n: Number(n), at: m.index, end, by: 'blocks with the class "step"' };
  }).filter(Boolean);
  // A page can list its steps twice (a summary, then the real thing): take the run 1, 2, 3 ... that has the most pictures.
  const runs = [];
  for (const marks of [words, tags]) for (const m of marks) {
    const run = runs[runs.length - 1];
    if (m.n === 1 || !run || run[0].by !== m.by) runs.push([m]);
    else if (m.n === run[run.length - 1].n) continue;
    else if (m.n === run[run.length - 1].n + 1) run.push(m);
  }
  const imgs = [...body.matchAll(/<(?:a|img)\b[^>]*>/gi)].flatMap((m) => pictures(m[0], base).map((p) => ({ ...p, at: m.index })));
  const assign = (run, after) => run.map((m, i) => {
    const lo = after ? m.end : i ? run[i - 1].end : 0, hi = after ? run[i + 1]?.at ?? body.length : m.at;
    const urls = [...new Set(imgs.filter((p) => p.at >= lo && p.at < hi).map((p) => p.url))];
    const text = plain(body.slice(m.end, run[i + 1]?.at ?? m.end + 2000).replace(/<[^>]*$/, '')).replace(/^[\s:.)-]+/, '').replace(new RegExp(`^${m.n}\\b[\\s:.)-]*`), '').slice(0, 600);
    return { n: m.n, name: `Step ${m.n}`, text: [text], drawings: urls.slice(0, 1), photos: [] , extra: urls.slice(1) };
  });
  let best = null;
  for (const run of runs) for (const after of [true, false]) {
    const steps = assign(run, after);
    const score = steps.filter((s) => s.drawings.length).length * 1000 + steps.length;
    if (!best || score > best.score) best = { score, steps, after, by: run[0].by };
  }
  if (!best) return null;
  for (const s of best.steps) delete s.extra;
  return { how: `guessed from ${best.by}, each step with the first picture ${best.after ? 'after' : 'before'} it`, guessed: true, steps: best.steps, finished: null };
}

/** Who designed the model, as the page says it. */
function credit(html) {
  const ld = html.match(/"creditText"\s*:\s*"([^"]*)"/);
  if (ld) return plain(ld[1]);
  const box = html.match(/>\s*Designer\s*<[\s\S]{0,600}?>\s*([^<>]{2,80}?)\s*</);
  if (box) return `Designer: ${plain(box[1])}`;
  return /\btraditional\b/i.test(plain(html)) ? 'No credit line found, but the page says "traditional" somewhere. Read the page.' : 'No credit found on the page. Find the model on a site that credits it (diagrams.md).';
}

/** Whether `p` lies inside the repository. */
const inRepo = (p) => { const r = relative(root, p); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
const dataUri = (file) => `data:${MIME[extname(file).toLowerCase()] ?? 'image/png'};base64,${readFileSync(file).toString('base64')}`;
/** Text cut to n characters, with an ellipsis if it was longer. */
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function chromiumOrFail() {
  try { return createRequire(import.meta.url)('playwright').chromium; } catch { fail('This needs Playwright (npm i -D playwright, or set NODE_PATH to a global install).'); }
}

async function diagram(url, args) {
  if (!url || !/^https?:\/\//.test(url)) fail('Which page? Give its URL, for example: node scripts/fold.mjs diagram https://origami.me/cat-face/ --out /tmp/fold-work/cat-face/diagram');
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop()?.replace(/\.\w+$/, '') || 'page';
  const out = resolve(flag(args, '--out', join(tmpdir(), 'fold-work', slug, 'diagram')));
  if (inRepo(out)) fail(`${out} is inside the repository. Give a folder outside it, for example --out /tmp/fold-work/${slug}/diagram: a site's pictures and words are not ours to commit.`);
  mkdirSync(out, { recursive: true });

  const pageFile = join(out, 'page.html');
  const err = await curl(url, pageFile);
  if (err) fail(`Could not download ${url} (${err}). If the session's network blocks the host, have it allowed (CLAUDE.md); do not read a copy elsewhere.`);
  const html = readFileSync(pageFile, 'utf8');
  const title = plain(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '') || url;
  if (/bot verification|captcha|just a moment/i.test(title)) fail(`The site answered with a bot check ("${title}"), not the page. Wait a minute and run the command again.`);

  const found = origamiMe(html, url) ?? byHeadings(html, url) ?? guessSteps(html, url);
  if (!found) fail(`Found no steps on ${url}: no step blocks, no "Step N" headings and no "Step N" in its text. The page is at ${pageFile}; read it by hand (diagrams.md, "Reading a page the command cannot").`);
  const { steps, finished, how, guessed } = found;
  const next = html.match(/<a\b[^>]*rel="next"[^>]*href="([^"]+)"|<a\b[^>]*href="([^"]+)"[^>]*>\s*Next Page/i);

  // Download everything, a few at a time, and name it by step.
  const pad = (n) => String(n).padStart(2, '0');
  const jobs = [];
  const failed = [];
  const want = (src, name) => { jobs.push({ src, name }); return name; };
  for (const s of steps) {
    s.drawings = s.drawings.map((u, i) => want(u, `step-${pad(s.n)}${i ? String.fromCharCode(97 + i) : ''}${extname(new URL(u).pathname).toLowerCase()}`));
    s.photos = s.photos.map((u, i) => want(u, `photo-${pad(s.n)}${i ? String.fromCharCode(97 + i) : ''}${extname(new URL(u).pathname).toLowerCase()}`));
  }
  if (finished) {
    finished.drawings = finished.drawings.slice(0, 1).map((u) => want(u, `finished${extname(new URL(u).pathname).toLowerCase()}`));
    finished.photos = finished.photos.slice(0, 1).map((u) => want(u, `finished-photo${extname(new URL(u).pathname).toLowerCase()}`));
  }
  for (const f of readdirSync(out)) if (/^(step-|photo-|finished|beside)/.test(f)) rmSync(join(out, f));
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j; (j = queue.shift());) {
      const e = await curl(j.src, join(out, j.name));
      if (e) { failed.push(`${j.name} from ${j.src}: ${e}`); j.failed = true; }
    }
  }));
  const ok = (name) => !jobs.find((j) => j.name === name)?.failed;
  for (const part of [...steps, finished].filter(Boolean)) { part.drawings = part.drawings.filter(ok); part.photos = part.photos.filter(ok); }

  // Diagram pictures become PNG (some sites draw in JPEG or GIF), and all of them go on one sheet.
  const chromium = chromiumOrFail();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const toPng = async (name) => {
    if (name.endsWith('.png')) return name;
    await page.setContent(`<body style="margin:0;background:#fff"><img id=i src="${dataUri(join(out, name))}"></body>`);
    const size = await page.evaluate(async () => { const i = document.getElementById('i'); await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
    await page.setViewportSize({ width: size[0], height: size[1] });
    const png = name.replace(/\.\w+$/, '.png');
    await page.screenshot({ path: join(out, png), clip: { x: 0, y: 0, width: size[0], height: size[1] } });
    rmSync(join(out, name));
    return png;
  };
  for (const part of [...steps, finished].filter(Boolean)) for (let i = 0; i < part.drawings.length; i++) part.drawings[i] = await toPng(part.drawings[i]);

  const tiles = [...steps.flatMap((s) => s.drawings.map((d, i) => ({ d, cap: `Step ${s.n}${i ? ` (${i + 1})` : ''}` }))), ...(finished?.drawings ?? []).map((d) => ({ d, cap: 'Finished' }))];
  await page.setViewportSize({ width: 1600, height: 200 });
  await page.setContent(`<body style="margin:0;padding:8px;background:#ccc;font:bold 22px system-ui,sans-serif;display:grid;grid-template-columns:repeat(5,1fr);gap:8px">${tiles.map((t) => `<figure style="margin:0;background:#fff;padding:6px"><figcaption style="padding:2px 4px">${esc(t.cap)}</figcaption><img src="${dataUri(join(out, t.d))}" style="width:100%;aspect-ratio:1;object-fit:contain"></figure>`).join('')}</body>`);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await page.screenshot({ path: join(out, 'diagram.png'), fullPage: true });
  await browser.close();

  const who = credit(html);
  const record = { url, title, credit: who, how, guessed, steps, finished };
  writeFileSync(join(out, 'steps.json'), JSON.stringify(record, null, 2));
  const md = [`# ${title}`, '', `URL: ${url}`, `Credit: ${who}`, `Read with: ${how}`, '',
    ...steps.flatMap((s) => [`## Step ${s.n}`, '', `Diagram: ${s.drawings.join(', ') || 'none'}${s.photos.length ? `. Photo: ${s.photos.join(', ')}` : ''}`, '', ...s.text.flatMap((t) => [t, ''])]),
    ...(finished ? ['## Finished', '', `Diagram: ${finished.drawings.join(', ') || 'none'}${finished.photos.length ? `. Photo: ${finished.photos.join(', ')}` : ''}`, '', ...finished.text.flatMap((t) => [t, ''])] : []),
    ...(failed.length ? ['## Downloads that failed', '', ...failed.map((f) => `- ${f}`), ''] : [])];
  writeFileSync(join(out, 'steps.md'), md.join('\n'));

  console.log(`${title}\n${url}\nCredit: ${who}\n`);
  if (guessed) console.log(`GUESSED. The page has no step blocks and no "Step N" headings, so the steps were ${how}. Check every step's text and picture against the page: a picture can belong to the step before or after.\n`);
  for (const s of steps) console.log(`  ${`Step ${s.n}`.padEnd(8)} ${(s.drawings.join(' ') || 'NO DIAGRAM').padEnd(22)} ${(s.photos.join(' ') || '').padEnd(16)} ${cut(s.text.join(' '), 90)}`);
  if (finished) console.log(`  ${'Finished'.padEnd(8)} ${(finished.drawings.join(' ') || 'NO DIAGRAM').padEnd(22)} ${(finished.photos.join(' ') || '').padEnd(16)}`);
  else console.log('  No picture of the finished model found on the page.');
  const gaps = steps.filter((s, i) => s.n !== i + 1).map((s) => s.n);
  if (gaps.length) console.log(`\nThe step numbers do not run 1, 2, 3 ... (${steps.map((s) => s.n).join(', ')}). Look at the page.`);
  if (next) console.log(`\nThe page links to a next page (${new URL(next[1] ?? next[2], url).href}). Its steps are not here: run the command on it too, with another --out.`);
  if (failed.length) console.log(`\n${failed.length} download${failed.length > 1 ? 's' : ''} failed:\n${failed.map((f) => '  ' + f).join('\n')}`);
  console.log(`\nWrote ${out}: steps.md, steps.json, diagram.png (every step on one sheet), ${steps.reduce((a, s) => a + s.drawings.length, 0)} step pictures, ${steps.reduce((a, s) => a + s.photos.length, 0)} photos, page.html.`);
  console.log(`Next: open diagram.png and steps.md, then: node scripts/fold.mjs render <model.ts> --out <dir> --beside ${out}`);
  if (failed.length || steps.some((s) => !s.drawings.length)) process.exitCode = 1;
}

const TEMPLATE = (name) => `import { Folder, type P2 } from 'origami-loaders';

/**
 * ${name}: say what it is, where the folding sequence comes from, and what it does when finished.
 *
 * Sheet coordinates: the square [-1, 1] by [-1, 1]. Say here which corner or edge becomes what.
 */
export function build${name}() {
  // The starting pose: tilted back a little, lifted and invisible, so the intro can bring it in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 });

  F.step({ diagram: 1, label: 'Start with a square', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // A fold: two points on the line, a point on the side that moves, and toward you (1) or away (-1).
  F.step({ diagram: 2, label: 'Fold in half', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 2, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 2, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile();
}
`;

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'check') {
  const file = modelPath(args[0]);
  const errs = typeErrors(file);
  if (errs.length) console.log(`${errs.length} type error${errs.length > 1 ? 's' : ''}. Fix ${errs.length > 1 ? 'them' : 'it'} first: a misspelt option is ignored when the model runs, so the paper does something you did not write.\n${errs.map((l) => '  ' + l).join('\n')}\n`);
  await text('check', file);
  if (errs.length) process.exitCode = 1;
}
else if (cmd === 'dump') {
  if (!args[1]) fail('Which step? Give its index or the start of its label: node scripts/fold.mjs dump model.ts "Fold in half"');
  await text('dump', modelPath(args[0]), { step: args[1], at: at(args) });
} else if (cmd === 'stack') {
  const xy = (args[2] ?? '').split(',').map(Number);
  if (!args[1] || xy.length !== 2 || xy.some(Number.isNaN)) fail('Usage: node scripts/fold.mjs stack model.ts <step> <x,y>   for example: stack model.ts "Fold in half" 0.2,-0.5');
  await text('stack', modelPath(args[0]), { step: args[1], x: xy[0], y: xy[1], at: at(args) });
} else if (cmd === 'render') await render(modelPath(args[0]), args.slice(1));
else if (cmd === 'diagram') await diagram(args[0], args.slice(1));
else if (cmd === 'new') {
  if (!args[0]) fail('Where? For example: node scripts/fold.mjs new evals/cup/model.ts');
  const p = resolve(args[0]);
  if (existsSync(p)) fail(`${p} already exists.`);
  const base = basename(dirname(p)) === '.' || basename(p) !== 'model.ts' ? basename(p).replace(/\.[jt]s$/, '') : basename(dirname(p));
  const name = base.replace(/(^|[-_ ])(\w)/g, (_, __, c) => c.toUpperCase());
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, TEMPLATE(name));
  console.log(`${p}\nNext: node scripts/fold.mjs check ${args[0]}`);
} else {
  console.log('Usage: node scripts/fold.mjs diagram <url> | check|render|dump|stack|new <model.ts> …   (see the top of scripts/fold.mjs)');
  process.exitCode = cmd ? 1 : 0;
}
