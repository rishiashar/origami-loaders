#!/usr/bin/env node
// The model writer's bench: check, see and inspect a model while you write it.
//
//   node scripts/fold.mjs check  <model.ts>                      steps, the fold check, and what it found
//   node scripts/fold.mjs render <model.ts> [options]            pictures of every step, to look at
//   node scripts/fold.mjs dump   <model.ts> <step> [--at 0.5]    every face at one moment
//   node scripts/fold.mjs stack  <model.ts> <step> <x,y>         the layers under one point, top first
//   node scripts/fold.mjs new    <path/name.ts>                  a starting file
//
// <model.ts> exports a function that returns `F.compile()` (default export, or one named build…),
// and imports the engine from 'origami-loaders', as a model outside this repo would.
// <step> is a step's index, its whole label, or the start of its label if no other step starts the same way.
// --at is a fraction of the step, 0 to 1 (default 0.999).
// check also type-checks the model file, because a misspelt option is ignored when the model runs.
//
// render options:
//   --out <dir>            where the pictures go (default: out/ beside the model)
//   --step "Label@0.5"     also draw this moment of a step (repeat for more)
//   --strip "Label"        one step as a row of frames, start to end (--frames 8); repeat for more steps
//   --big "Label@0.999"    one moment, large; repeat for more
//                          With --strip or --big only those pictures are drawn. Without them: sheet.png, every
//                          step's end side by side, and final.png, the finished model large.
//   --look paper|ink|graphite|blueprint    --front "#E4685A"    --size 260    --cols 6
import { build } from 'esbuild';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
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
  await browser.close();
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
  console.log('Usage: node scripts/fold.mjs check|render|dump|stack|new <model.ts> …   (see the top of scripts/fold.mjs)');
  process.exitCode = cmd ? 1 : 0;
}
