#!/usr/bin/env node
// The model writer's bench: fetch the diagram, then check, see and inspect a model beside it while you write it.
//
//   node scripts/fold.mjs diagram <url> --out <dir>              the diagram's steps, text, pictures and videos, off its page
//   node scripts/fold.mjs check  <model.ts>                      steps, the fold check, and what it found
//   node scripts/fold.mjs render <model.ts> [options]            pictures of every step, to look at
//   node scripts/fold.mjs dump   <model.ts> <step> [--at 0.5]    every face at one moment
//   node scripts/fold.mjs stack  <model.ts> <step> <x,y>         the layers under one point of the model, top first
//   node scripts/fold.mjs where  <model.ts> <step> <x,y> ...     where points of the sheet are in the model
//   node scripts/fold.mjs log    <model.ts>                      the model's check and render runs, from the log
//   node scripts/fold.mjs new    <path/name.ts> [--diamond] [--white-up]    a starting file
//   node scripts/fold.mjs measure <picture> row|col <n> [--dark 80]         the dark runs along one row or column
//   node scripts/fold.mjs zoom   <picture> [--box x,y,w,h] [--scale k] [--out <file>]   an enlarged crop with a pixel ruler
//
// The working loop: diagram once, then for each step check, and render --out <dir> --beside <diagram dir> --step <N>.
// A step that fails is fixed before the next is added (SKILL.md rule 9).
//
// <model.ts> exports a function that returns `F.compile()` (default export, or one named build…),
// and imports the engine from 'origami-loaders', as a model outside this repo would.
// <step> is a step's number in check's list, its whole label, or the start of its label if no other step starts the
// same way. Labels repeat ("Turn over"): then give the number.
// --at is a fraction of the step, 0 to 1 (default 0.999).
// check also type-checks the model file, because a misspelt option is ignored when the model runs.
// A model names the diagram steps it leaves out on purpose in F.compile({ leftOut: { 2: 'why' } }): check lists them,
// and --beside shows them as left out, not missing.
//
// The gate. After its problems, check names the first failing step and the steps built on it: "First failing step:
// 20 "Push the bottom edge up". Clean up to step 19. Steps 21 to 28 are built on it." A failing step is one with a
// TEAR, THROUGH, ORDER, CANCEL or IDLE problem; SHEET, DIAGRAM and LEFT OUT belong to no step. When five check or
// render runs in a row, as the log has them, have failed at the same step (same number and label), check and render
// say what to look at before trying more numbers. render runs the check once and stamps every frame of a later step
// "Built on failing step 20" in red, on sheet.png, final.png, strips, big frames and beside.png's rows alike.
//
// The log. Every check and render run appends one line of JSON to a log outside the repository: $FOLD_LOG if it is
// set (an evaluation gives each author one), otherwise <system temp folder>/fold-log/<model name>-<hash of its
// path>.jsonl. A line holds time (when the run began, ISO, UTC), file (the model's absolute path), hash (the first
// 16 hex digits of the SHA-256 of its text), command ('check' or 'render'), ok (the check passed; for check, with
// no type error either), first (the first failing step as { step, label, diagram }, or null), problems (by step:
// [{ step, label, kinds }], step null for the model's own), and for check typeErrors; error when the model did not
// build. A line is written at once when its run ends, so runs at the same time do not mix their lines; log sorts
// them by time. check and render end with the log's path. A log inside the repository, or behind a link into it,
// is refused before the run, and so is one that cannot be written. log prints, for one model, its check and render
// runs, how many failed, the first failing step of each, and the time from the first run to the last.
//
// render options:
//   --out <dir>            where the pictures go (default: out/ beside the model)
//   --beside <dir>         also beside.png: each diagram step's picture, its result and the model's frame, one row
//                          a step (<dir> is what `diagram` wrote; a long model wraps into beside-1.png, beside-2.png ...)
//   --beside <dir> --step <N>    instead, beside-step-NN.png for diagram step N alone, large: its words, each of its
//                          pictures and its result, and the model at the end of every step that carries N, in order.
//                          Repeat --step for more. With --beside, --step takes diagram step numbers only.
//   --step "Label@0.5"     (without --beside) also draw this moment of a step on sheet.png (repeat for more)
//   --strip "Label"        one step as a row of frames, start to end (--frames 8); repeat for more steps
//   --big "Label@0.999"    one moment, large; repeat for more
//                          With --strip, --big or --beside --step, only those pictures are drawn. Without them:
//                          sheet.png, every step's end side by side, and final.png, the finished model large.
//                          --step, --strip and --big take a step's number in check's list as well as its label.
//   --mark 45,27           outline these faces on every frame drawn, each in its own colour with its number inside
//                          it, or beside it on a short line when the face is too small for it; repeat for more. The
//                          numbers are the faces check, dump, stack and where name.
//   --look paper|ink|graphite|blueprint    --front "#E4685A"    --size 260    --cols 6
//
// A check problem that names faces (ORDER, THROUGH, TEAR, CANCEL) ends with a line "To see it: node scripts/fold.mjs
// render <model> --big "20@0.34" --mark 57,53": the moment the check found it (for CANCEL, a strip of the whole
// step), with those faces outlined. stack and where end with the same command for the faces they name. --mark lays
// an SVG with the loader's own view box over the frame and draws each face's outline where the renderer's own
// layout puts it, on top of everything, so a face hidden under others is outlined too.
//
// Every command the bench prints runs as printed from the folder it was run in. It names the model as it was typed,
// and this file as scripts/fold.mjs from the repository root, by its path relative to the folder from inside the
// repository or from a folder that holds it, and by its absolute path from anywhere else. A path the shell would
// split is in single quotes.
//
// where prints, for each sheet point at the end of the step (or --at): the face it is on, its place in the model
// (x, y, z) and on screen, its layer and which way it faces. On a crease it names the faces on both sides; it also
// says when the point is on the sheet's edge or off the sheet.
//
// measure lays the picture on white, takes each pixel's grey (0 black, 255 white, as Pillow's convert('L')) and
// prints the runs darker than --dark along row y = n or column x = n. zoom writes <picture>-zoom-x-y-w-h.png beside
// the picture (or --out): the box enlarged with square pixels, a ruler in the picture's own pixels on every edge.
//
// new writes a model for the square, coloured side up; --diamond starts from the diamond with corners (0, ±1) and
// (±1, 0), and --white-up compiles with { colourDown: true }. Its diagram numbers are 0, which check refuses until
// each is set from the diagram.
//
// diagram fetches the page with curl (through the session's proxy) and writes into <dir>: steps.md (each step's
// number, text and pictures; the credit and URL at the top), steps.json (the same, for --beside), step-01.png ...
// (the diagram pictures), photo-01.jpg ... (photos, where the page has them), video-01.mp4 ... (a step's video) with
// video-01.png (12 frames from it, evenly spaced and numbered; needs ffmpeg), finished.png and finished-photo.*,
// diagram.png (every step picture on one sheet) and page.html. It reads origami.me's step blocks, or any page whose
// steps are "Step N" headings; on a page with neither it guesses from "Step N" in the text and says so. When the site
// answers with a bot check, it waits 15, 30 and 60 s, trying again after each, before it gives up. <dir> must be
// outside the repository: the pictures, videos and words are the site's, not ours to commit.
import { build } from 'esbuild';
import { appendFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

process.setSourceMapsEnabled?.(true);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** A word as a POSIX shell reads it: as it is when it is plain, in single quotes when not. fold-bench.ts quotes the same way. */
const sh = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);
/**
 * This file's path as typed in the folder the bench was run from, for the commands it prints: relative when that
 * folder holds it or lies inside the repository, so from the root it is scripts/fold.mjs; absolute from anywhere
 * else, where a run of ../ is hard to read. The commands print the model's path as it was typed, which is relative
 * to the same folder, so each one runs as printed from there.
 */
const SELF = (() => {
  const file = fileURLToPath(import.meta.url);
  const here = realpathSync(process.cwd());
  const rel = relative(here, file);
  const up = (r) => r === '..' || r.startsWith(`..${sep}`) || isAbsolute(r);
  return up(rel) && up(relative(realpathSync(root), here)) ? file : rel;
})();
/** The command that runs the bench, as the commands it prints begin. */
const RUN = `node ${sh(SELF)}`;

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
  if (!arg) fail(`Which model? Give the path to its file, for example: ${RUN} check evals/cup/model.ts`);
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

/** A mistake explained in full by its message: failed() prints it without a stack. */
const usage = (msg) => Object.assign(new Error(msg), { usage: true });

/** Bundle the bench with the model and load it in Node. Throws, with the reason, if the model does not compile or load. */
async function bench(file) {
  const dir = mkdtempSync(join(tmpdir(), 'fold-'));
  const outfile = join(dir, 'bench.mjs');
  const done = () => rmSync(dir, { recursive: true, force: true });
  try {
    await build({
      stdin: { contents: `import * as M from ${JSON.stringify(file)};\nimport * as B from ${JSON.stringify(join(root, 'scripts/fold-bench.ts'))};\n${PICK}\nexport const run = (cmd, o) => B[cmd](make, o);`, resolveDir: root, loader: 'ts' },
      bundle: true, platform: 'node', format: 'esm', outfile, sourcemap: 'inline', logLevel: 'silent', plugins: [engine],
    });
  } catch (e) {
    done();
    throw usage('The model does not compile:\n' + (e.errors ?? []).map((x) => `  ${x.location ? `${x.location.file}:${x.location.line}:${x.location.column}: ` : ''}${x.text}`).join('\n'));
  }
  try {
    return { run: (await import(pathToFileURL(outfile).href)).run, done };
  } catch (e) { done(); throw usage(`The model failed while it was being loaded:\n  ${e?.message ?? e}`); }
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
  let b;
  try { b = await bench(file); } catch (e) { fail(failed(e)); }
  try {
    const r = b.run(cmd, o);
    console.log(r.text);
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) {
    console.error(failed(e));
    process.exitCode = 1;
  } finally { b.done(); }
}

// ---- the log: one line of JSON for every check and render run ----

const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/**
 * Where a model's runs are logged: $FOLD_LOG when it is set (one file for every model, as an evaluation gives each
 * author), otherwise a file for this model under the system temp folder. Never inside the repository.
 */
function logFile(file) {
  const p = process.env.FOLD_LOG ? resolve(process.env.FOLD_LOG) : join(tmpdir(), 'fold-log', `${basename(file, extname(file))}-${sha256(file).slice(0, 8)}.jsonl`);
  if (inRepo(p)) fail(`The run log would be ${p}${realPath(p) === p ? '' : `, which is ${realPath(p)}`}, inside the repository. The log lives outside it: set FOLD_LOG to a file outside, for example FOLD_LOG=/tmp/fold-work/log.jsonl.`);
  return p;
}

/** What to say when the log cannot be read or written: where it is, why, and what to do. */
const unusableLog = (log, e) => `The run log ${log} cannot be used (${e?.code ?? e?.message ?? e}). Set FOLD_LOG to a file you can write, outside the repository, for example FOLD_LOG=/tmp/fold-work/log.jsonl.`;

/** The runs of one model in a log, oldest first. A line that does not parse (one another process is still writing) is skipped. */
function runsOf(log, file) {
  if (!existsSync(log)) return [];
  let text;
  try { text = readFileSync(log, 'utf8'); } catch (e) { fail(unusableLog(log, e)); }
  return text.split('\n').flatMap((line) => {
    try { const r = JSON.parse(line); return r?.file === file ? [r] : []; } catch { return []; }
  });
}

/**
 * A run about to start: the time, the model file's path and a hash of its text as it is now, and the command.
 * `end` adds what the run found and appends it to the log as one line, written at once, so the lines of runs
 * in other processes at the same time do not mix. A log that cannot be written stops the run before it starts;
 * if the line still cannot be written at the end, `end` says so and returns false.
 */
function startRun(file, command) {
  const log = logFile(file);
  try {
    mkdirSync(dirname(log), { recursive: true });
    appendFileSync(log, '');
  } catch (e) { fail(unusableLog(log, e)); }
  const earlier = runsOf(log, file);
  const run = { time: new Date().toISOString(), file, hash: sha256(readFileSync(file)).slice(0, 16), command };
  return {
    log, earlier,
    end(found) {
      try {
        appendFileSync(log, JSON.stringify({ ...run, ...found }) + '\n');
        return true;
      } catch (e) {
        console.error(`This run is not in the log. ${unusableLog(log, e)}`);
        return false;
      }
    },
    /** Where the log is, said once per run. */
    where: (arg) => `Log: ${log}, run ${earlier.length + 1} of this model. Its runs: ${RUN} log ${sh(arg)}`,
  };
}

/** check: type errors, then the fold check; the run goes in the log. */
async function checkRun(file, arg) {
  const run = startRun(file, 'check');
  const errs = typeErrors(file);
  if (errs.length) console.log(`${errs.length} type error${errs.length > 1 ? 's' : ''}. Fix ${errs.length > 1 ? 'them' : 'it'} first: a misspelt option is ignored when the model runs, so the paper does something you did not write.\n${errs.map((l) => '  ' + l).join('\n')}\n`);
  let b, r;
  try {
    b = await bench(file);
    r = b.run('check', { earlier: run.earlier, model: arg, bench: RUN });
  } catch (e) {
    console.error(failed(e));
    if (run.end({ ok: false, first: null, problems: [], typeErrors: errs.length, error: failed(e).split('\n')[0] })) console.log(`\n${run.where(arg)}`);
    process.exitCode = 1;
    return;
  } finally { b?.done(); }
  console.log(r.text);
  const ok = r.ok && !errs.length;
  const logged = run.end({ ok, first: r.first, problems: r.problems, typeErrors: errs.length });
  if (logged) console.log(`\n${run.where(arg)}`);
  process.exitCode = ok && logged ? 0 : 1;
}

/** "2026-12-05T06:01:12.345Z" as "2026-12-05 06:01:12". */
const clock = (iso) => iso.replace('T', ' ').replace(/\.\d+Z$/, '');
/** A time between two runs, in words. */
function span(ms) {
  if (ms < 10000) return `${(ms / 1000).toFixed(1)} s`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}
const runs = (n) => `${n} run${n === 1 ? '' : 's'}`;

/** log: how many check and render runs a model has had, how many failed, the first failing step of each, and how long. */
function showLog(arg) {
  if (!arg) fail(`Which model? Give the path to its file, for example: ${RUN} log evals/cup/model.ts`);
  const file = resolve(arg);
  const log = logFile(file);
  // A line goes in when its run ends, so runs that overlapped can be out of order: sort them by when they began.
  const all = runsOf(log, file).sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  if (!all.length) {
    console.log(`No runs of ${file} in ${log}.${process.env.FOLD_LOG ? '' : ' FOLD_LOG is not set: a run made with it set is logged there instead.'}`);
    return;
  }
  const failedAt = (r) => r.error ? `did not build: ${r.error}`
    : r.first ? `fails at step ${r.first.step} "${r.first.label}"`
    : r.ok ? 'passes'
    : `fails at no step: ${[...(r.typeErrors ? [`${r.typeErrors} type error${r.typeErrors > 1 ? 's' : ''}`] : []), ...(r.problems ?? []).flatMap((p) => p.kinds)].join(', ')}`;
  const out = [`${file}: ${runs(all.length)} in ${log}`];
  for (const command of ['check', 'render']) {
    const rs = all.filter((r) => r.command === command);
    if (rs.length) out.push(`  ${command.padEnd(7)} ${runs(rs.length)}, ${rs.filter((r) => !r.ok).length} failed`);
  }
  const t0 = clock(all[0].time), t1 = clock(all[all.length - 1].time);
  const between = t0.slice(0, 10) === t1.slice(0, 10) ? `${t0} to ${t1.slice(11)}` : `${t0} to ${t1}`;
  out.push(`  From the first run to the last: ${span(Date.parse(all[all.length - 1].time) - Date.parse(all[0].time))} (${between} UTC).`);
  const versions = new Set(all.map((r) => r.hash)).size;
  out.push(`  ${versions} version${versions === 1 ? '' : 's'} of the file's text.`, '', 'Every run, oldest first:');
  all.forEach((r, i) => out.push(`  ${String(i + 1).padStart(4)}  ${clock(r.time)}  ${r.command.padEnd(7)} ${r.hash.slice(0, 8)}  ${failedAt(r)}`));
  const tally = new Map();
  for (const r of all.filter((x) => !x.ok)) {
    const key = r.first ? `step ${r.first.step} "${r.first.label}" (diagram ${r.first.diagram})` : 'no failing step';
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
  if (tally.size) out.push('', 'Runs that failed, by their first failing step:', ...[...tally].map(([k, n]) => `  ${k}: ${runs(n)}`));
  console.log(out.join('\n'));
}

async function render(file, args, arg) {
  const out = resolve(flag(args, '--out', join(dirname(file), 'out')));
  const look = flag(args, '--look', 'paper');
  const front = flag(args, '--front', '#E4685A');
  const size = Number(flag(args, '--size', 260));
  const cols = Number(flag(args, '--cols', 6));
  const dir = flag(args, '--beside') && resolve(flag(args, '--beside'));
  if (dir && !existsSync(join(dir, 'steps.json'))) fail(`No steps.json in ${dir}. Make it first: ${RUN} diagram <url> --out ${sh(dir)}`);
  mkdirSync(out, { recursive: true });

  // A moment is "Label" or "Label@0.5". Every label is looked up once, by the same rule as dump and stack.
  const spec = (text, fallback = 0.999) => {
    const m = /^(.*)@(\d*\.?\d+)$/.exec(text);
    return m ? { label: m[1], u: Number(m[2]) } : { label: text, u: fallback };
  };
  const strips = flags(args, '--strip').map((t) => spec(t));
  const bigs = flags(args, '--big').map((t) => spec(t));
  // With --beside, --step names a diagram step to draw as one row; without it, a moment of the model to add to sheet.png.
  const rows = dir ? flags(args, '--step') : [];
  for (const t of rows) if (!/^\d+$/.test(t ?? '')) fail(`With --beside, --step takes the number of a step on the diagram, for example --step 8, not "${t}". To draw a moment of the model, use --big "Label@0.5" or --strip.`);
  const extra = dir ? [] : flags(args, '--step').map((t) => spec(t, 0.5));
  const asked = [...strips, ...bigs, ...extra];
  if (asked.some((a) => a.label === undefined)) fail('--strip, --big and --step each take a step: its number in check\'s list, or its label (or the start of it).');
  // Faces to outline, with their numbers, on every frame drawn: --mark 45,27 (repeat it for more).
  const marked = flags(args, '--mark');
  const bad = marked.findIndex((v) => !/^\d+(,\d+)*$/.test(v ?? ''));
  if (bad >= 0) fail(`--mark takes face numbers, as check, dump, stack and where print them, separated by commas: for example --mark 45,27, not "${marked[bad] ?? ''}".`);
  const mark = [...new Set(marked.flatMap((v) => v.split(',').map(Number)))];

  // The fold check, once: every frame of a step after the first failing step is stamped. The run goes in the log
  // when its pictures are drawn, or when its model does not build; a step label or face that is not in the model
  // is not a run.
  const run = startRun(file, 'render');
  let b, verdict, steps, leftOut;
  try {
    b = await bench(file);
    verdict = b.run('check', { earlier: run.earlier, model: arg, bench: RUN });
  } catch (e) {
    b?.done();
    console.error(failed(e));
    if (run.end({ ok: false, first: null, problems: [], error: failed(e).split('\n')[0] })) console.log(`\n${run.where(arg)}`);
    process.exit(1);
  }
  try {
    const o = b.run('outline', { find: asked.map((a) => a.label) });
    steps = o.steps;
    leftOut = o.leftOut;
    asked.forEach((a, i) => { a.k = o.found[i]; });
    b.run('marks', { faces: mark, times: [] });
  } catch (e) { b.done(); fail(failed(e)); }
  // The bench's files go now. It stays loaded, so the outlines of marked faces are still worked out by it below.
  b.done();
  const after = verdict.first ? verdict.first.step : Infinity;
  const stamp = (k) => (k > after ? `Built on failing step ${after}` : '');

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
    // A frame of a step built on a failing step gets a red line of words along its foot. A page with no such
    // frame gets no element for it, so its pictures are as they were.
    if (moments.some(({ k }) => stamp(k))) {
      await page.evaluate((px) => {
        const st = document.createElement('div');
        st.id = 'stamp';
        st.style.cssText = `position:fixed;left:0;right:0;bottom:0;padding:${Math.round(px / 90)}px 6px;background:rgba(255,255,255,0.85);color:#c00;font:bold ${Math.max(12, Math.round(px / 22))}px system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden`;
        document.body.append(st);
      }, px);
    }
    // The moment each frame shows, as the loader is seeked to it.
    const times = moments.map(({ k, u }) => steps[k].start + steps[k].duration * Math.min(u, 0.9999));
    // Faces asked for with --mark: an SVG with the loader's own view box laid exactly over it, under the stamp, takes
    // their outlines at each moment as the bench lays the frame out. A render without --mark gets no such element.
    const outlines = mark.length ? b.run('marks', { faces: mark, times }) : null;
    if (outlines) {
      await page.evaluate(() => {
        const r = document.getElementById('l').getBoundingClientRect();
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'marks';
        svg.setAttribute('viewBox', '-1.6 -1.6 3.2 3.2');
        svg.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;pointer-events:none`;
        document.body.insertBefore(svg, document.getElementById('stamp'));
      });
    }
    await page.waitForTimeout(250);
    const shots = [];
    for (const [i, { k, u }] of moments.entries()) {
      const s = steps[k];
      await page.evaluate(([t, c, why, drawn]) => {
        document.getElementById('l').seek(t);
        const cap = document.getElementById('cap');
        if (cap) cap.textContent = c;
        const st = document.getElementById('stamp');
        if (st) { st.textContent = why; st.style.visibility = why ? 'visible' : 'hidden'; }
        const mk = document.getElementById('marks');
        if (mk) mk.innerHTML = drawn;
      }, [times[i], `${k}. ${s.label}${u < 0.99 ? ` · ${Math.round(u * 100)}%` : ''}`, stamp(k), outlines ? markSvg(mark, outlines[i], px) : '']);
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
  if (!strips.length && !bigs.length && !rows.length) {
    const all = [...steps.map((s) => ({ k: s.k, u: 0.999 })), ...extra];
    const path = join(out, 'sheet.png');
    await sheet(await shoot(size, all, true), size, cols, path);
    console.log(path);
    const last = steps.filter((s) => s.phase !== 'outro').pop();
    writeFileSync(join(out, 'final.png'), (await shoot(720, [{ k: last.k, u: 0.999 }], false))[0]);
    console.log(join(out, 'final.png'));
  } else {
    console.log('Only the pictures asked for were drawn. sheet.png and final.png come from a render with no --strip, --big or --step.');
  }
  if (dir && rows.length) for (const n of rows) await besideStep(browser, steps, leftOut, shoot, dir, out, Number(n));
  else if (dir) await beside(browser, steps, leftOut, shoot, dir, out);
  await browser.close();
  if (mark.length) console.log(`Outlined, with their numbers, on every frame drawn: ${mark.map((f, i) => `face ${f} in ${MARK_COLOURS[i % MARK_COLOURS.length][0]}`).join(', ')}.`);
  if (verdict.gate) {
    const last = steps.length - 1;
    console.log(`\n${verdict.gate}`);
    if (last > after) console.log(`Every frame of ${last > after + 1 ? `steps ${after + 1} to ${last}` : `step ${last}`} is stamped "${stamp(last)}" in red. The problems: ${RUN} check ${sh(arg)}`);
  }
  if (verdict.hint) console.log(verdict.hint);
  if (run.end({ ok: verdict.ok, first: verdict.first, problems: verdict.problems })) console.log(`${verdict.gate ? '' : '\n'}${run.where(arg)}`);
  else process.exitCode = 1;
}

/**
 * Colours of the faces --mark outlines, in the order it names them: dark and strong against the paper's red and
 * cream. Past the last they start again. fold-bench.ts counts them too (MARK_COLOURS), to say when they repeat.
 */
const MARK_COLOURS = [['blue', '#1f5bff'], ['green', '#0a8a3a'], ['violet', '#8e2fd0'], ['black', '#111111'], ['teal', '#00808c'], ['magenta', '#d0007d'], ['brown', '#7a4a12'], ['navy', '#0b2a6f']];

/** Whether point q lies inside the convex polygon poly, either way round. */
function inConvex(poly, [x, y]) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const c = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    if (c && sign && c !== sign) return false;
    sign ||= c;
  }
  return true;
}

/**
 * The marked faces at one moment, as SVG in the loader's view box: each outline in its colour over a white edge,
 * then each face's number in the same colour. `list` is what the bench's marks() gives for the moment. A number
 * goes inside its face when it fits there and covers no number already placed, a line up or down if need be.
 * Otherwise it goes beside the face, joined to the face's middle by a thin line, so it does not hide a small face.
 */
function markSvg(faces, list, px) {
  const unit = 3.2 / px;   // view-box units in one pixel
  const line = Math.max(1.5, px / 300);
  const font = Math.max(11, Math.round(px / 36)) * unit;
  const colour = (i) => MARK_COLOURS[i % MARK_COLOURS.length][1];
  const n4 = (v) => v.toFixed(4);
  const edge = (poly, stroke, width, more = '') => `<polygon points="${poly.map(([x, y]) => `${n4(x)},${n4(y)}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" vector-effect="non-scaling-stroke"${more}/>`;
  const placed = [];
  const free = (b) => b.x0 >= -1.6 && b.x1 <= 1.6 && b.y0 >= -1.6 && b.y1 <= 1.6 && !placed.some((p) => p.x0 < b.x1 && b.x0 < p.x1 && p.y0 < b.y1 && b.y0 < p.y1);
  const leaders = [], numbers = [];
  list.forEach(({ outline, inside: c }, i) => {
    const w = (String(faces[i]).length * 0.62 + 0.4) * font, h = 1.1 * font;
    const box = ([x, y]) => ({ x, y, x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 });
    const fits = (b) => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].every((q) => inConvex(outline, q));
    let at = [0, 1, -1, 2, -2].map((s) => box([c[0], c[1] + s * h])).find((b) => fits(b) && free(b));
    if (!at) {
      // Beside the face: below, above, right, left and the corners of its box, a little way out, then further.
      const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const tries = [];
      for (const gap of [0.6 * h, 1.8 * h, 3 * h]) {
        const dx = w / 2 + gap, dy = h / 2 + gap;
        tries.push([c[0], y1 + dy], [c[0], y0 - dy], [x1 + dx, c[1]], [x0 - dx, c[1]], [x1 + dx, y1 + dy], [x0 - dx, y1 + dy], [x1 + dx, y0 - dy], [x0 - dx, y0 - dy]);
      }
      at = tries.map(box).find(free) ?? box(c);
      const end = [Math.min(Math.max(c[0], at.x0), at.x1), Math.min(Math.max(c[1], at.y0), at.y1)];
      if (Math.hypot(end[0] - c[0], end[1] - c[1]) > 0) {
        const seg = `x1="${n4(c[0])}" y1="${n4(c[1])}" x2="${n4(end[0])}" y2="${n4(end[1])}" stroke-linecap="round" vector-effect="non-scaling-stroke"`;
        leaders.push(`<line ${seg} stroke="#fff" stroke-opacity="0.8" stroke-width="${line + 1.5}"/><line ${seg} stroke="${colour(i)}" stroke-width="${Math.max(1, line / 2)}"/>`);
      }
    }
    placed.push(at);
    numbers.push(`<text x="${n4(at.x)}" y="${n4(at.y)}" font-size="${n4(font)}" font-family="system-ui,sans-serif" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${colour(i)}" stroke="#fff" stroke-width="${n4(0.22 * font)}" stroke-linejoin="round" paint-order="stroke">${faces[i]}</text>`);
  });
  return [...list.map((f) => edge(f.outline, '#fff', line + 2, ' stroke-opacity="0.8"')), ...list.map((f, i) => edge(f.outline, colour(i), line)), ...leaders, ...numbers].join('');
}

/** Diagram steps to a picture, a few rows each, so every picture stays readable at about 1600 px wide. */
const BESIDE_ROWS = 4;

/** Each diagram step with the model steps that carry its number, and the picture of its result (the next step's). */
function besideRows(d, steps) {
  const own = steps.filter((s) => s.phase !== 'outro');
  return d.steps.map((ds, i) => {
    const mine = own.filter((s) => s.diagram === ds.n);
    const result = d.steps[i + 1]?.drawings[0] ?? d.finished?.drawings[0];
    return { ds, mine, at: mine[mine.length - 1], result, resultName: d.steps[i + 1] ? `step ${d.steps[i + 1].n}` : 'finished' };
  });
}
const besideImg = (src, h) => `<img src="${src}" style="width:100%;height:${h}px;object-fit:contain;display:block">`;
/** A model cell with no model in it: in red when the step is missing, in grey when the model leaves it out on purpose. */
const besideEmpty = (h, why, quiet) => `<div style="height:${h}px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 16px;box-sizing:border-box;color:${quiet ? '#777' : '#a33'};font-size:22px">${esc(why)}</div>`;
const besideCell = (cap, body, bg = '#fff') => `<div style="background:${bg}"><div style="padding:6px 8px;font-size:15px;color:#555;height:20px;white-space:nowrap;overflow:hidden">${cap}</div>${body}</div>`;

/**
 * beside.png: one row per diagram step. The diagram's picture of the step (the fold to make), its next picture
 * (the result), and the model at the end of the last step that names that diagram step. Outro steps are left
 * out: the model has faded away by their end.
 */
async function beside(browser, steps, leftOut, shoot, dir, out) {
  const d = JSON.parse(readFileSync(join(dir, 'steps.json'), 'utf8'));
  const rows = besideRows(d, steps);
  const px = 400;
  const shots = await shoot(px, rows.filter((r) => r.at).map((r) => ({ k: r.at.k, u: 0.999 })), false);
  rows.filter((r) => r.at).forEach((r, i) => { r.shot = shots[i]; });

  const img = (src) => besideImg(src, px);
  const model = (r) => r.shot ? img(`data:image/png;base64,${r.shot.toString('base64')}`) : leftOut[r.ds.n] ? besideEmpty(px, `left out: ${leftOut[r.ds.n]}`, true) : besideEmpty(px, 'not in the model');
  const row = (r) => `<div style="display:grid;grid-template-columns:250px repeat(3,${px}px);gap:4px">
    <div style="background:#fff;padding:10px;font-size:14px;line-height:1.35;overflow:hidden;max-height:${px + 32}px"><div style="font:bold 26px system-ui,sans-serif">Step ${r.ds.n}</div>${esc(cut(r.ds.text.join(' '), 420))}</div>
    ${besideCell(`Step ${r.ds.n}: the fold`, r.ds.drawings.length ? `<div style="display:flex">${r.ds.drawings.map((f) => `<div style="flex:1">${img(dataUri(join(dir, f)))}</div>`).join('')}</div>` : besideEmpty(px, 'no picture'))}
    ${besideCell(`Its result (${r.resultName})`, r.result ? img(dataUri(join(dir, r.result))) : besideEmpty(px, 'no picture'))}
    ${besideCell(r.at ? esc(`Model ${r.mine.map((s) => s.k).join(', ')}: ${r.at.label}`) : 'The model', model(r), '#f4f2ec')}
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
    console.log(`${path}    diagram steps ${part.map((r) => r.ds.n).join(', ')}`);
  }
  await page.close();

  const own = steps.filter((s) => s.phase !== 'outro');
  const known = new Set(d.steps.map((s) => s.n));
  const stray = own.filter((s) => s.phase !== 'intro' && !known.has(s.diagram));
  if (stray.length) console.log(`Model steps whose diagram number is not a step on the page: ${stray.map((s) => `${s.k} "${s.label}" (#${s.diagram})`).join(', ')}`);
  const missing = rows.filter((r) => !r.at && !leftOut[r.ds.n]).map((r) => r.ds.n);
  if (missing.length) console.log(`Diagram steps not in the model: ${missing.join(', ')}`);
  const left = rows.filter((r) => !r.at && leftOut[r.ds.n]).map((r) => `${r.ds.n} (${leftOut[r.ds.n]})`);
  if (left.length) console.log(`Diagram steps left out on purpose: ${left.join(', ')}`);
  console.log('To see one diagram step large: --beside <dir> --step <its number>.');
}

/**
 * beside-step-NN.png: one diagram step, large enough to read alone. Its words across the top; then each of its
 * pictures and its result, one to a cell; then the model at the end of every step that carries its number, in order.
 */
async function besideStep(browser, steps, leftOut, shoot, dir, out, n) {
  const d = JSON.parse(readFileSync(join(dir, 'steps.json'), 'utf8'));
  const r = besideRows(d, steps).find((x) => x.ds.n === n);
  if (!r) fail(`Diagram step ${n} is not on the page. Its steps are ${d.steps.map((s) => s.n).join(', ')}.`);
  const px = 460;
  const shots = r.mine.length ? await shoot(px, r.mine.map((s) => ({ k: s.k, u: 0.999 })), false) : [];
  const img = (src) => besideImg(src, px);
  const pics = r.ds.drawings.map((f, i) => besideCell(`Step ${n}: the fold${r.ds.drawings.length > 1 ? ` (picture ${i + 1} of ${r.ds.drawings.length})` : ''}`, img(dataUri(join(dir, f)))));
  if (!pics.length) pics.push(besideCell(`Step ${n}: the fold`, besideEmpty(px, 'no picture')));
  pics.push(besideCell(`Its result (${r.resultName})`, r.result ? img(dataUri(join(dir, r.result))) : besideEmpty(px, 'no picture')));
  const models = r.mine.map((s, i) => besideCell(esc(`Model ${s.k}: ${s.label}`), img(`data:image/png;base64,${shots[i].toString('base64')}`), '#f4f2ec'));
  if (!models.length) models.push(besideCell('The model', leftOut[n] ? besideEmpty(px, `left out: ${leftOut[n]}`, true) : besideEmpty(px, 'not in the model'), '#f4f2ec'));
  const line = (cells) => `<div style="display:grid;grid-template-columns:repeat(3,${px}px);gap:6px">${cells.join('')}</div>`;
  const label = (t) => `<div style="font:bold 16px system-ui,sans-serif;padding:6px 0 0">${t}</div>`;
  const page = await browser.newPage({ viewport: { width: 3 * px + 12 + 16, height: 100 } });
  await page.setContent(`<body style="margin:0;padding:8px;background:#bbb;font:15px system-ui,sans-serif;color:#222;display:flex;flex-direction:column;gap:6px">
    <div style="background:#fff;padding:10px 12px;line-height:1.4"><div style="font:bold 28px system-ui,sans-serif">Step ${n} <span style="font:14px system-ui,sans-serif;color:#666">${esc(cut(d.title, 90))}</span></div>${esc(r.ds.text.join(' '))}</div>
    ${label('The diagram: the fold to make, and its result')}${line(pics)}
    ${label(r.mine.length > 1 ? `The model at the end of each of its ${r.mine.length} steps for diagram step ${n}, in order` : 'The model, at the end of its step')}${line(models)}
  </body>`);
  await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
  const path = join(out, `beside-step-${String(n).padStart(2, '0')}.png`);
  await page.screenshot({ path, fullPage: true });
  await page.close();
  console.log(`${path}    diagram step ${n}: ${r.mine.length ? `model step${r.mine.length > 1 ? 's' : ''} ${r.mine.map((s) => s.k).join(', ')}` : leftOut[n] ? `left out (${leftOut[n]})` : 'not in the model'}`);
}

// ---- diagram: a diagram's steps off its page ----

/** Some sites answer a script with a bot check, so curl says it is a browser. */
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/**
 * Download one URL to a file with curl, which goes through the session's proxy. Resolves to an error message, or ''
 * when it worked. `asBrowser: false` sends curl's own name: WordPress's API refuses a browser's name without a browser.
 */
function curl(url, file, { asBrowser = true } = {}) {
  return new Promise((done) => {
    const p = spawn('curl', ['-sSfL', '--retry', '3', ...(asBrowser ? ['-A', UA] : []), '-o', file, '-w', '%{http_code}', url]);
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
 * Every video in a piece of a page, in order: a <video> or its <source> with a file, or a VideoPress player
 * (an <iframe> from videopress.com/embed/<id>, whose file is looked up later).
 */
function videos(html, base) {
  const out = [];
  for (const [tag] of html.matchAll(/<(?:video|source|iframe)\b[^>]*>/gi)) {
    const src = attr(tag, 'src') ?? attr(tag, 'data-src') ?? attr(tag, 'data-lazy-src');
    if (!src) continue;
    const press = src.match(/(?:videopress\.com|video\.wordpress\.com)\/embed\/(\w+)/i);
    const url = press ? null : /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src) ? new URL(src.replace(/&amp;/g, '&'), base).href : null;
    if (press && !out.some((v) => v.guid === press[1])) out.push({ guid: press[1], embed: new URL(src.replace(/&amp;/g, '&'), base).href });
    else if (url && !out.some((v) => v.url === url)) out.push({ url });
  }
  return out;
}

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
    const part = { name: head, text, drawings: pics.filter(isDrawing).map((p) => p.url), photos: pics.filter((p) => !isDrawing(p)).map((p) => p.url), videos: videos(b, base) };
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
    const part = { name: h.name, text, drawings: pics.filter(isDrawing).map((p) => p.url), photos: pics.filter((p) => !isDrawing(p)).map((p) => p.url), videos: videos(piece, base) };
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
    return { n: m.n, name: `Step ${m.n}`, text: [text], drawings: urls.slice(0, 1), photos: [], videos: [], extra: urls.slice(1) };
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

/**
 * Where a file written at `p` really goes: every link in the path followed, as far as the path exists, then the
 * rest of it. A link that points into the repository is inside it, even when its target does not exist yet.
 */
function realPath(p) {
  const rest = [];
  let q = resolve(p);
  for (let hops = 0; hops < 40; hops++) {
    let st = null;
    try { st = lstatSync(q); } catch { /* not there: look at the folder above */ }
    if (st?.isSymbolicLink()) { q = resolve(dirname(q), readlinkSync(q)); continue; }
    if (st) return join(realpathSync(q), ...rest);
    const up = dirname(q);
    if (up === q) break;
    rest.unshift(basename(q));
    q = up;
  }
  return join(q, ...rest);
}
/** Whether a file written at `p` lands inside the repository, links followed. */
const inRepo = (p) => { const r = relative(realPath(root), realPath(p)); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
const dataUri = (file) => `data:${MIME[extname(file).toLowerCase()] ?? 'image/png'};base64,${readFileSync(file).toString('base64')}`;
/** Text cut to n characters, with an ellipsis if it was longer. */
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function chromiumOrFail() {
  try { return createRequire(import.meta.url)('playwright').chromium; } catch { fail('This needs Playwright (npm i -D playwright, or set NODE_PATH to a global install).'); }
}

/** Seconds to wait before each new try when a site answers with a bot check. */
const BOT_WAITS = [15, 30, 60];

/** Whether ffmpeg runs here: it makes the sheet of frames from a step's video. */
const hasFfmpeg = () => spawnSync('ffmpeg', ['-version']).status === 0;

/** The length of a video in seconds, from ffmpeg's own report. NaN if it cannot be read. */
function videoSeconds(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(r.stderr ?? '');
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
}

/** Twelve frames from a video, evenly spaced, as PNG buffers with their times. Empty if ffmpeg could not read it. */
function videoFrames(file, n = 12) {
  const secs = videoSeconds(file);
  if (!(secs > 0)) return [];
  const dir = mkdtempSync(join(tmpdir(), 'fold-frames-'));
  try {
    const frames = [];
    for (let i = 0; i < n; i++) {
      const t = (secs * (i + 0.5)) / n;
      const png = join(dir, `f${i}.png`);
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(3), '-i', file, '-frames:v', '1', '-vf', 'scale=480:-2', png]);
      if (r.status === 0 && existsSync(png)) frames.push({ t, png: readFileSync(png) });
    }
    return frames;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** A VideoPress player's video file, from WordPress's public video API. Resolves to { url } or { error }. */
async function videoPressFile(guid, dir) {
  const file = join(dir, `videopress-${guid}.json`);
  const err = await curl(`https://public-api.wordpress.com/rest/v1.1/videos/${guid}`, file, { asBrowser: false });
  if (err) return { error: err };
  try {
    const j = JSON.parse(readFileSync(file, 'utf8'));
    const base = j.file_url_base?.https ?? `https://videos.files.wordpress.com/${guid}/`;
    const name = j.files?.hd?.mp4 ?? j.files?.dvd?.mp4 ?? j.files?.std?.mp4;
    return name ? { url: base + name } : j.original ? { url: j.original } : { error: 'the API names no mp4 file' };
  } catch (e) { return { error: `the API's answer is not JSON (${e.message})` }; } finally { rmSync(file, { force: true }); }
}

async function diagram(url, args) {
  if (!url || !/^https?:\/\//.test(url)) fail(`Which page? Give its URL, for example: ${RUN} diagram https://origami.me/cat-face/ --out /tmp/fold-work/cat-face/diagram`);
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop()?.replace(/\.\w+$/, '') || 'page';
  const out = resolve(flag(args, '--out', join(tmpdir(), 'fold-work', slug, 'diagram')));
  if (inRepo(out)) fail(`${out} is inside the repository. Give a folder outside it, for example --out /tmp/fold-work/${slug}/diagram: a site's pictures and words are not ours to commit.`);
  mkdirSync(out, { recursive: true });

  const pageFile = join(out, 'page.html');
  let html, title;
  // A burst of requests gets a bot check instead of the page. It passes after a short wait, so wait and try again.
  for (let attempt = 0; ; attempt++) {
    const err = await curl(url, pageFile);
    if (err) fail(`Could not download ${url} (${err}). If the session's network blocks the host, have it allowed (CLAUDE.md); do not read a copy elsewhere.`);
    html = readFileSync(pageFile, 'utf8');
    title = plain(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '') || url;
    if (!/bot verification|captcha|just a moment/i.test(title)) break;
    if (attempt === BOT_WAITS.length) {
      console.log(`Tried ${attempt + 1} times over ${BOT_WAITS.reduce((a, b) => a + b, 0)} s.`);
      fail(`The site answered with a bot check ("${title}"), not the page. Wait a minute and run the command again.`);
    }
    console.log(`The site answered with a bot check ("${title}"), not the page. Waiting ${BOT_WAITS[attempt]} s, then trying again (${attempt + 1} of ${BOT_WAITS.length}).`);
    await new Promise((done) => setTimeout(done, BOT_WAITS[attempt] * 1000));
  }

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
  // Videos: each belongs to the step whose block or heading it is under. A player is looked up for its file first.
  // Any other video on the page is kept too, as video-other-N.mp4.
  const owned = [...steps, finished].filter(Boolean).flatMap((p) => p.videos ?? []);
  const key = (v) => v.url ?? v.guid;
  const others = videos(html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' '), url).filter((v) => !owned.some((o) => key(o) === key(v)));
  const videoParts = [...steps.map((s) => ({ part: s, base: `video-${pad(s.n)}` })), ...(finished ? [{ part: finished, base: 'video-finished' }] : []), { part: { videos: others }, base: 'video-other-' }];
  for (const { part, base } of videoParts) {
    const list = [];
    for (const [i, v] of (part.videos ?? []).entries()) {
      let src = v.url;
      if (!src) {
        const r = await videoPressFile(v.guid, out);
        if (r.error) { failed.push(`the video in ${v.embed}: its file could not be looked up (${r.error})`); continue; }
        src = r.url;
      }
      const name = base.endsWith('-') ? `${base}${i + 1}` : `${base}${i ? String.fromCharCode(97 + i) : ''}`;
      list.push({ file: want(src, `${name}${extname(new URL(src).pathname).toLowerCase() || '.mp4'}`), frames: null, url: src });
    }
    part.videos = list;
  }
  const otherVideos = videoParts[videoParts.length - 1].part.videos;
  for (const f of readdirSync(out)) if (/^(step-|photo-|finished|beside|video-)/.test(f)) rmSync(join(out, f));
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j; (j = queue.shift());) {
      const e = await curl(j.src, join(out, j.name));
      if (e) { failed.push(`${j.name} from ${j.src}: ${e}`); j.failed = true; }
    }
  }));
  const ok = (name) => !jobs.find((j) => j.name === name)?.failed;
  for (const part of [...steps, finished].filter(Boolean)) { part.drawings = part.drawings.filter(ok); part.photos = part.photos.filter(ok); part.videos = part.videos.filter((v) => ok(v.file)); }
  const allVideos = [...[...steps, finished].filter(Boolean).flatMap((p) => p.videos), ...otherVideos.filter((v) => ok(v.file))];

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

  // Each video as one sheet of numbered frames, evenly spaced through it, beside its mp4.
  const ffmpeg = allVideos.length && hasFfmpeg();
  if (ffmpeg) {
    for (const v of allVideos) {
      const frames = videoFrames(join(out, v.file));
      if (!frames.length) { failed.push(`${v.file}: ffmpeg could not read frames from it`); continue; }
      await page.setViewportSize({ width: 1600, height: 200 });
      await page.setContent(`<body style="margin:0;padding:8px;background:#ccc;font:bold 20px system-ui,sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${frames.map((f, i) => `<figure style="margin:0;background:#fff;padding:4px"><figcaption style="padding:2px 4px">${i + 1} <span style="font-weight:normal;color:#555">at ${f.t.toFixed(1)} s</span></figcaption><img src="data:image/png;base64,${f.png.toString('base64')}" style="width:100%;display:block"></figure>`).join('')}</body>`);
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
      v.frames = v.file.replace(/\.\w+$/, '.png');
      await page.screenshot({ path: join(out, v.frames), fullPage: true });
    }
  }
  await browser.close();
  for (const v of allVideos) delete v.url;

  const who = credit(html);
  const record = { url, title, credit: who, how, guessed, steps, finished, ...(otherVideos.length ? { otherVideos } : {}) };
  const videoNote = (vs) => (vs?.length ? `. Video: ${vs.map((v) => `${v.file} (${v.frames ? `frames: ${v.frames}` : 'no sheet of frames'})`).join(', ')}` : '');
  writeFileSync(join(out, 'steps.json'), JSON.stringify(record, null, 2));
  const md = [`# ${title}`, '', `URL: ${url}`, `Credit: ${who}`, `Read with: ${how}`, '',
    ...steps.flatMap((s) => [`## Step ${s.n}`, '', `Diagram: ${s.drawings.join(', ') || 'none'}${s.photos.length ? `. Photo: ${s.photos.join(', ')}` : ''}${videoNote(s.videos)}`, '', ...s.text.flatMap((t) => [t, ''])]),
    ...(finished ? ['## Finished', '', `Diagram: ${finished.drawings.join(', ') || 'none'}${finished.photos.length ? `. Photo: ${finished.photos.join(', ')}` : ''}${videoNote(finished.videos)}`, '', ...finished.text.flatMap((t) => [t, ''])] : []),
    ...(otherVideos.length ? ['## Videos not under any step', '', ...otherVideos.map((v) => `- ${v.file} (${v.frames ? `frames: ${v.frames}` : 'no sheet of frames'})`), ''] : []),
    ...(failed.length ? ['## Downloads that failed', '', ...failed.map((f) => `- ${f}`), ''] : [])];
  writeFileSync(join(out, 'steps.md'), md.join('\n'));

  console.log(`${title}\n${url}\nCredit: ${who}\n`);
  if (guessed) console.log(`GUESSED. The page has no step blocks and no "Step N" headings, so the steps were ${how}. Check every step's text and picture against the page: a picture can belong to the step before or after.\n`);
  for (const s of steps) console.log(`  ${`Step ${s.n}`.padEnd(8)} ${(s.drawings.join(' ') || 'NO DIAGRAM').padEnd(22)} ${([...s.photos, ...s.videos.map((v) => v.file)].join(' ') || '').padEnd(16)} ${cut(s.text.join(' '), 90)}`);
  if (finished) console.log(`  ${'Finished'.padEnd(8)} ${(finished.drawings.join(' ') || 'NO DIAGRAM').padEnd(22)} ${(finished.photos.join(' ') || '').padEnd(16)}`);
  else console.log('  No picture of the finished model found on the page.');
  const gaps = steps.filter((s, i) => s.n !== i + 1).map((s) => s.n);
  if (gaps.length) console.log(`\nThe step numbers do not run 1, 2, 3 ... (${steps.map((s) => s.n).join(', ')}). Look at the page.`);
  if (next) console.log(`\nThe page links to a next page (${new URL(next[1] ?? next[2], url).href}). Its steps are not here: run the command on it too, with another --out.`);
  if (allVideos.length) {
    console.log(`\nVideos: ${[...steps.flatMap((s) => s.videos.map((v) => `step ${s.n}: ${v.file}`)), ...(finished?.videos ?? []).map((v) => `finished: ${v.file}`), ...otherVideos.map((v) => `not under any step: ${v.file}`)].join(', ')}.`);
    console.log(ffmpeg ? 'Each has a sheet of 12 numbered frames, evenly spaced through it, with the same name and .png.' : 'ffmpeg is not installed, so there are no sheets of frames: the mp4 files are kept. Install ffmpeg and run the command again for them.');
  }
  if (failed.length) console.log(`\n${failed.length} download${failed.length > 1 ? 's' : ''} failed:\n${failed.map((f) => '  ' + f).join('\n')}`);
  console.log(`\nWrote ${out}: steps.md, steps.json, diagram.png (every step on one sheet), ${steps.reduce((a, s) => a + s.drawings.length, 0)} step pictures, ${steps.reduce((a, s) => a + s.photos.length, 0)} photos, ${allVideos.length} video${allVideos.length === 1 ? '' : 's'}, page.html.`);
  console.log(`Next: open diagram.png and steps.md, then: ${RUN} render <model.ts> --out <dir> --beside ${sh(out)}`);
  if (failed.length || steps.some((s) => !s.drawings.length)) process.exitCode = 1;
}

/** The starter file. Its diagram numbers are 0, which check refuses, so each one is set from the diagram. */
const TEMPLATE = (name, o) => `import { Folder, type P2 } from 'origami-loaders';

/**
 * ${name}: say what it is, where the folding sequence comes from, and what it does when finished.
 *
 * Sheet coordinates: ${o.diamond ? 'the diamond with corners (0, ±1) and (±1, 0)' : 'the square [-1, 1] by [-1, 1]'}${o.whiteUp ? ', white side up at the start' : ''}. Say here which corner or edge becomes what.
 */
${o.diamond ? `const DIAMOND: P2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

` : ''}export function build${name}() {
  // The starting pose: tilted back a little, lifted and invisible, so the intro can bring it in.
  const F = new Folder({ rx: -20, ty: 0.6, tz: 0.4, o: 0 }${o.diamond ? ', DIAMOND' : ''});

  // Every diagram: 0 below is to be set to the number of the diagram's step that the step folds, and check
  // refuses a 0. The diagram's step 1 may be a picture of the bare sheet or already the first fold.
  F.step({ diagram: 0, label: 'Start with a ${o.diamond ? 'diamond' : 'square'}', duration: 0.7, phase: 'intro', ease: 'out', pose: { ty: 0, tz: 0, o: 1 } });

  // A fold: two points on the line, a point on the side that moves, and toward you (1) or away (-1).
  F.step({ diagram: 0, label: 'Fold in half', duration: 0.8 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });

  F.step({ diagram: 0, label: 'Finished', duration: 1.2 });
  F.step({ diagram: 0, label: 'Away', duration: 0.8, phase: 'outro', ease: 'in', pose: { ty: 0.6, o: 0 } });
  return F.compile(${o.whiteUp ? '{ colourDown: true }' : ''});
}
`;

// ---- measure and zoom: reading a diagram picture by its pixels ----

/** A picture on disk, drawn onto a canvas over white in a browser page; `job` runs in the page with the canvas's context. */
async function withPicture(file, job, arg) {
  if (!file || !existsSync(file)) fail(`No picture at ${file ? resolve(file) : '(none given)'}.`);
  const chromium = chromiumOrFail();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<body style="margin:0"><img id=i src="${dataUri(resolve(file))}"></body>`);
    return await page.evaluate(job, arg);
  } finally { await browser.close(); }
}

/** Grey of every pixel along one row or column, as Pillow's convert('L') gives it, after laying the picture on white. */
async function measure(file, args) {
  const axis = args[0], at = Number(args[1]);
  if (!['row', 'col'].includes(axis) || !Number.isInteger(at)) fail(`Usage: ${RUN} measure <picture> row|col <n> [--dark 80]   row 250 scans across at y = 250; col 156 scans down at x = 156.`);
  const dark = Number(flag(args, '--dark', 80));
  if (!(dark >= 1 && dark <= 255)) fail(`--dark is a grey from 1 to 255: pixels below it count as lines. For example --dark 120, not "${flag(args, '--dark')}".`);
  const r = await withPicture(file, async ([axis, at]) => {
    const i = document.getElementById('i');
    await i.decode();
    const [w, h] = [i.naturalWidth, i.naturalHeight];
    if (at < 0 || at >= (axis === 'row' ? h : w)) return { w, h, grey: null };
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.drawImage(i, 0, 0);
    const d = axis === 'row' ? g.getImageData(0, at, w, 1).data : g.getImageData(at, 0, 1, h).data;
    const grey = [];
    for (let p = 0; p < d.length; p += 4) grey.push((d[p] * 299 + d[p + 1] * 587 + d[p + 2] * 114) / 1000);
    return { w, h, grey };
  }, [axis, at]);
  if (!r.grey) fail(`${basename(file)} is ${r.w} x ${r.h} pixels: ${axis} ${at} is outside it (${axis === 'row' ? `rows 0 to ${r.h - 1}` : `columns 0 to ${r.w - 1}`}).`);
  const runs = [];
  r.grey.forEach((v, i) => {
    if (v >= dark) return;
    const last = runs[runs.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else runs.push([i, i]);
  });
  const along = axis === 'row' ? `across row y = ${at}, x from 0 to ${r.w - 1}` : `down column x = ${at}, y from 0 to ${r.h - 1}`;
  console.log(`${basename(file)}, ${r.w} x ${r.h} pixels. Dark runs (grey below ${dark}, 0 is black, 255 white) ${along}:`);
  if (!runs.length) console.log('  none');
  for (const [a, b] of runs) console.log(`  ${String(a).padStart(5)} to ${String(b).padEnd(5)} ${b > a ? `middle ${(a + b) / 2}` : ''}`);
  console.log(`\nA line is the middle of its run. Lines that meet at a point make a wide run: take its end, not its middle.`);
}

/** Pick a step for ruler ticks: the smallest of 1, 2, 5, 10, 20, 50 ... pixels that spans at least `min` screen pixels. */
const nice = (min, scale) => { for (let p = 1; ; p *= 10) for (const m of [1, 2, 5]) if (p * m * scale >= min) return p * m; };

/** An enlarged crop of a picture, pixels kept square, with a ruler in the picture's own pixels on every edge. */
async function zoom(file, args) {
  const box = flag(args, '--box');
  const b = box ? box.split(',').map(Number) : null;
  if (box && (b.length !== 4 || b.some((v) => !Number.isInteger(v)) || b[2] < 1 || b[3] < 1)) fail(`--box is x,y,w,h in whole pixels of the picture, for example --box 120,200,80,60, not "${box}".`);
  const size = await withPicture(file, async () => { const i = document.getElementById('i'); await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
  const [x, y, w, h] = b ?? [0, 0, ...size];
  if (x < 0 || y < 0 || x + w > size[0] || y + h > size[1]) fail(`--box ${x},${y},${w},${h} runs outside ${basename(file)}, which is ${size[0]} x ${size[1]} pixels.`);
  const scale = Number(flag(args, '--scale', Math.max(1, Math.min(40, Math.floor(1200 / Math.max(w, h))))));
  if (!(Number.isInteger(scale) && scale >= 1 && scale <= 40)) fail('--scale is how many screen pixels one picture pixel becomes, a whole number from 1 to 40.');
  const out = resolve(flag(args, '--out', join(dirname(resolve(file)), `${basename(file, extname(file))}-zoom-${x}-${y}-${w}-${h}.png`)));
  const minor = nice(8, scale), major = nice(70, scale);
  const png = await withPicture(file, async ([x, y, w, h, scale, minor, major]) => {
    const i = document.getElementById('i');
    await i.decode();
    const M = 44;   // room for the ruler on each side
    const c = document.createElement('canvas');
    c.width = w * scale + 2 * M; c.height = h * scale + 2 * M;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(i, x, y, w, h, M, M, w * scale, h * scale);
    g.strokeStyle = '#000'; g.lineWidth = 1;
    g.strokeRect(M - 0.5, M - 0.5, w * scale + 1, h * scale + 1);
    g.font = '12px sans-serif'; g.fillStyle = '#000';
    // Ticks at picture pixels; a tick marks the left or top edge of its pixel. Faint lines across at the labelled ones.
    const ticks = (from, n, along) => {
      for (let v = Math.ceil(from / minor) * minor; v <= from + n; v += minor) {
        const s = M + (v - from) * scale + 0.5, big = v % major === 0, len = big ? 12 : 6;
        g.beginPath();
        if (along === 'x') { g.moveTo(s, M - len); g.lineTo(s, M); g.moveTo(s, M + h * scale); g.lineTo(s, M + h * scale + len); }
        else { g.moveTo(M - len, s); g.lineTo(M, s); g.moveTo(M + w * scale, s); g.lineTo(M + w * scale + len, s); }
        g.stroke();
        if (!big) continue;
        g.save(); g.strokeStyle = 'rgba(220, 0, 0, 0.35)'; g.beginPath();
        if (along === 'x') { g.moveTo(s, M); g.lineTo(s, M + h * scale); } else { g.moveTo(M, s); g.lineTo(M + w * scale, s); }
        g.stroke(); g.restore();
        g.textAlign = 'center'; g.textBaseline = 'middle';
        if (along === 'x') { g.fillText(String(v), s, M - 22); g.fillText(String(v), s, M + h * scale + 22); }
        else { g.fillText(String(v), M - 24, s); g.fillText(String(v), M + w * scale + 24, s); }
      }
    };
    ticks(x, w, 'x');
    ticks(y, h, 'y');
    return c.toDataURL('image/png').split(',')[1];
  }, [x, y, w, h, scale, minor, major]);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(png, 'base64'));
  console.log(`${out}\n${basename(file)} pixels ${x} to ${x + w - 1} across and ${y} to ${y + h - 1} down, each drawn ${scale} x ${scale}. The ruler counts the picture's own pixels: a small tick every ${minor}, a number and a faint red line every ${major}. A tick marks the left or top edge of its pixel.`);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'check') await checkRun(modelPath(args[0]), args[0]);
else if (cmd === 'log') showLog(args[0]);
else if (cmd === 'dump') {
  if (!args[1]) fail(`Which step? Give its index or the start of its label: ${RUN} dump model.ts "Fold in half"`);
  await text('dump', modelPath(args[0]), { step: args[1], at: at(args) });
} else if (cmd === 'stack') {
  const xy = (args[2] ?? '').split(',').map(Number);
  if (!args[1] || xy.length !== 2 || xy.some(Number.isNaN)) fail(`Usage: ${RUN} stack model.ts <step> <x,y>   for example: stack model.ts "Fold in half" 0.2,-0.5`);
  await text('stack', modelPath(args[0]), { step: args[1], x: xy[0], y: xy[1], at: at(args), model: args[0], bench: RUN });
} else if (cmd === 'where') {
  const rest = args.slice(2).filter((a, i, all) => a !== '--at' && all[i - 1] !== '--at');
  const points = rest.map((a) => a.split(',').map(Number));
  if (!args[1] || !points.length || points.some((p) => p.length !== 2 || p.some(Number.isNaN))) fail(`Usage: ${RUN} where model.ts <step> <x,y> [<x,y> ...]   sheet points, for example: where model.ts "Fold in half" 0.5,0.5 -1,0`);
  await text('where', modelPath(args[0]), { step: args[1], points, at: at(args), model: args[0], bench: RUN });
} else if (cmd === 'render') await render(modelPath(args[0]), args.slice(1), args[0]);
else if (cmd === 'measure') await measure(args[0], args.slice(1));
else if (cmd === 'zoom') await zoom(args[0], args.slice(1));
else if (cmd === 'diagram') await diagram(args[0], args.slice(1));
else if (cmd === 'new') {
  if (!args[0] || args[0].startsWith('--')) fail(`Where? For example: ${RUN} new evals/cup/model.ts --diamond --white-up`);
  const p = resolve(args[0]);
  if (existsSync(p)) fail(`${p} already exists.`);
  const base = basename(dirname(p)) === '.' || basename(p) !== 'model.ts' ? basename(p).replace(/\.[jt]s$/, '') : basename(dirname(p));
  const name = base.replace(/(^|[-_ ])(\w)/g, (_, __, c) => c.toUpperCase());
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, TEMPLATE(name, { diamond: args.includes('--diamond'), whiteUp: args.includes('--white-up') }));
  console.log(`${p}\nIts diagram numbers are 0: set each from the diagram (check refuses a 0). Next: ${RUN} check ${sh(args[0])}`);
} else {
  console.log(`Usage: ${RUN} diagram <url> | check|render|dump|stack|where|log|new <model.ts> … | measure|zoom <picture> …   (see the top of ${SELF})`);
  process.exitCode = cmd ? 1 : 0;
}
