import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// The package has no types for Node's own modules, so these three come in untyped. Vitest runs in Node.
// @ts-expect-error: no types for Node's modules
import { spawnSync } from 'node:child_process';
// @ts-expect-error: no types for Node's modules
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
// @ts-expect-error: no types for Node's modules
import { tmpdir } from 'node:os';
import { Folder, type Folded } from '../src/index';
import { inspect } from '../src/check';
import { Player } from '../src/player';
import { layoutFrame } from '../src/scene';
import { check, marks, stack, where, type EarlierRun } from '../scripts/fold-bench';

// The player keeps a packet rigid when it stands past upright and lands the same side up. The paint-fault tests
// below need a fault of a known length, so while `zOnly.on` is set the player stacks such a packet along z, as it
// did before, and past upright draws it inside out.
const zOnly = vi.hoisted(() => ({ on: false }));
vi.mock('../src/player', async (actual) => {
  const mod = await actual<typeof import('../src/player')>();
  class Player extends mod.Player {
    constructor(m: Folded) {
      super(m);
      if (zOnly.on) (this as unknown as { tips: Uint8Array[] }).tips.forEach((t) => t.fill(0));
    }
  }
  return { ...mod, Player };
});

/** A square folded in half, bottom up, then held: diagram steps 1 and 3, with 2 left out unless told otherwise. */
const half = (o: { leftOut?: Record<number, string>; diagram?: number; top?: number } = {}) => () => {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: o.diagram ?? 1, label: 'Fold in half', duration: 4 }, (s) => {
    s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 });
  });
  if (o.top !== undefined) {
    const y = o.top;
    F.step({ diagram: 3, label: 'Fold the top down', duration: 4 }, (s) => { s.fold([-1, y], [1, y], { side: [0, 0.5], toward: 1 }); });
  } else F.step({ diagram: 3, label: 'Finished', duration: 4 });
  return F.compile(o.leftOut ? { leftOut: o.leftOut } : {});
};

describe('diagram steps left out on purpose', () => {
  it('compile() keeps them, and only when given', () => {
    expect(half({ leftOut: { 2: 'a pinch' } })().leftOut).toEqual({ 2: 'a pinch' });
    expect('leftOut' in half()()).toBe(false);
  });

  it('check lists them and still passes', () => {
    const r = check(half({ leftOut: { 2: 'a pinch, only a reference point' } }));
    expect(r.ok).toBe(true);
    expect(r.text).toContain('Diagram steps left out on purpose:');
    expect(r.text).toMatch(/#2 +a pinch, only a reference point/);
  });

  it('check refuses a diagram step that is both left out and in the model', () => {
    const r = check(half({ leftOut: { 3: 'not folded' } }));
    expect(r.ok).toBe(false);
    expect(r.text).toContain('LEFT OUT  #3 is named in compile({ leftOut }) and also carried by a step (1)');
  });
});

describe('check', () => {
  it('says how much of the paper a step moves, not a count of the finished faces', () => {
    expect(check(half()).text).toMatch(/Fold in half +4\.00 s {2}50% of the paper moves/);
  });

  it('refuses a diagram number of 0, which `new` writes to be set', () => {
    const r = check(half({ diagram: 0 }));
    expect(r.ok).toBe(false);
    expect(r.text).toContain('DIAGRAM  step 0 "Fold in half" (#0)');
  });

  it('notes a loop outside 8 to 25 s, and says the bound it used', () => {
    expect(check(half()).text).not.toContain('LOOP');
    const short = check(() => { const F = new Folder(); F.step({ diagram: 1, label: 'Hold', duration: 2 }); return F.compile(); });
    expect(short.ok).toBe(true);
    expect(short.text).toContain('LOOP  the whole loop is 2.0 s. It should be 8 s at least and 25.0 s at most.');
  });

  it('notes a fold whose line does not touch the paper it turns, and is quiet when it does', () => {
    expect(check(half({ top: 0.5 })).text).not.toContain('LINE');
    const r = check(half({ top: 1.2 }));
    expect(r.text).toContain('LINE  step 1 "Fold the top down": joint 0 turns paper about a line that does not touch it.');
    expect(r.text).toContain('the paper it turns is 0.200 away at its nearest');
  });
});

/**
 * A square folded in half, then lifted by its crease to 100° and laid back down. The turn rises and falls
 * evenly over the part w of the step centred on c, so the packet stands past upright, more than 90°, from
 * c - w/20 to c + w/20. With `zOnly.on`, its two layers are painted inside out while it does: the player stacks
 * the packet along z, so past upright the layer that should be in front is drawn behind. The model then has a
 * paint fault exactly that long, and nothing else the check finds.
 */
const lifted = (c: number, w: number) => () => {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold in half', duration: 1 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Lift it and lay it back', duration: 1 }, (s) => {
    s.attach(s.select(), s.rot([-1, 0], [1, 0], (d) => Math.max(0, 100 * (1 - Math.abs((2 * (d - c)) / w)))));
  });
  F.step({ diagram: 3, label: 'Finished', duration: 1 });
  return F.compile();
};
const orderLine = (text: string) => text.split('\n').find((l) => l.includes('ORDER  '));

describe('check and a paint fault that lasts a moment', () => {
  beforeEach(() => { zOnly.on = true; });
  afterEach(() => { zOnly.on = false; });

  it('finds a 40 ms fault the package\'s four moments miss, says where it runs and how long, and fails it', () => {
    const make = lifted(0.4, 0.4);   // past upright from 38% to 42% of a 1 s step
    expect(inspect(make())).toEqual([]);
    const r = check(make);
    expect(r.ok).toBe(false);
    const line = orderLine(r.text);
    expect(r.text).toContain('1 problem:');
    expect(line).toMatch(/^ {2}ORDER {2}step 1 "Lift it and lay it back" from 38% to 42% of the step, 40 ms unbroken\. At 40%: a packet's layers are painted inside out/);
  });

  it('notes a fault shorter than one frame at 60 Hz, and passes', () => {
    const r = check(lifted(0.601, 0.1));   // past upright from 59.6% to 60.6%: 10 ms
    expect(r.ok).toBe(true);
    expect(r.text).toContain('The fold check passes.');
    const line = orderLine(r.text);
    expect(line).toMatch(/^ {2}ORDER {2}step 1 "Lift it and lay it back" from 60% to 61% of the step, 10 ms unbroken\. That is shorter than one frame at 60 Hz \(17 ms\), so at that rate a loop draws it in one frame at most, and some loops miss it\. At 60\.5%: a packet's layers are painted inside out/);
  });

  it('inspect looks at only the steps it is given', () => {
    const m = lifted(0.4, 0.4)();
    expect(inspect(m, [0.4], { steps: [1] }).map((i) => [i.kind, i.step])).toEqual([['order', 1]]);
    expect(inspect(m, [0.4], { steps: [0, 2] })).toEqual([]);
  });

  it('has no fault with the real player, which keeps the packet rigid past upright', () => {
    zOnly.on = false;
    const r = check(lifted(0.4, 0.4));
    expect(r.ok).toBe(true);
    expect(orderLine(r.text)).toBeUndefined();
  });
});

/** A square folded in half, then a fold whose line misses the paper (IDLE, step 1), then `after` steps that hold. */
const IDLE_MODEL = (after: number) => `import { Folder } from 'origami-loaders';
export function buildIdle() {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold in half', duration: 4 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Fold nothing', duration: 4 }, (s) => { s.fold([-1, 3], [1, 3], { side: [0, 4], toward: 1 }); });
  for (let i = 0; i < ${after}; i++) F.step({ diagram: 3 + i, label: \`Hold \${i + 1}\`, duration: 4 });
  return F.compile();
}
`;
const idle = (after: number) => () => {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold in half', duration: 4 }, (s) => { s.fold([-1, 0], [1, 0], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Fold nothing', duration: 4 }, (s) => { s.fold([-1, 3], [1, 3], { side: [0, 4], toward: 1 }); });
  for (let i = 0; i < after; i++) F.step({ diagram: 3 + i, label: `Hold ${i + 1}`, duration: 4 });
  return F.compile();
};

describe('the gate at the first failing step', () => {
  it('names the first failing step, the clean steps before it and the steps built on it', () => {
    const r = check(idle(2));
    expect(r.ok).toBe(false);
    expect(r.first).toEqual({ step: 1, label: 'Fold nothing', diagram: 2 });
    expect(r.problems).toEqual([{ step: 1, label: 'Fold nothing', kinds: ['IDLE'] }]);
    expect(r.gate).toBe('First failing step: 1 "Fold nothing". Clean up to step 0. Steps 2 to 3 are built on it. Fix step 1, or end the model at step 0, before you fold more (SKILL.md rule 9).');
    // After the list of problems, before the notes.
    expect(r.text).toMatch(/ {2}IDLE {2}step 1 "Fold nothing"[^\n]*\n\nFirst failing step: 1 /);
    expect(check(idle(1)).gate).toContain('Clean up to step 0. Step 2 is built on it. Fix step 1, or end the model at step 0, before you fold more');
    expect(check(idle(0)).gate).toBe('First failing step: 1 "Fold nothing". Clean up to step 0. No step comes after it yet: fix it before you add one (SKILL.md rule 9).');
  });

  it('at step 0 has no clean steps to name', () => {
    const r = check(() => {
      const F = new Folder({ rx: -20 });
      F.step({ diagram: 1, label: 'Fold nothing', duration: 4 }, (s) => { s.fold([-1, 3], [1, 3], { side: [0, 4], toward: 1 }); });
      F.step({ diagram: 2, label: 'Finished', duration: 4 });
      return F.compile();
    });
    expect(r.gate).toBe('First failing step: 0 "Fold nothing". Step 1 is built on it. Fix step 0 before you fold more (SKILL.md rule 9).');
  });

  it('is not there when the folds pass, even when the check fails on the model as a whole', () => {
    const pass = check(half());
    expect(pass.first).toBeNull();
    expect(pass.gate).toBeNull();
    expect(pass.text).not.toContain('First failing step');
    const unset = check(half({ diagram: 0 }));
    expect(unset.ok).toBe(false);
    expect(unset.first).toBeNull();
    expect(unset.problems).toEqual([{ step: null, kinds: ['DIAGRAM'] }]);
    expect(unset.text).not.toContain('First failing step');
  });
});

describe('the rule for going back, after five runs in a row fail at one step', () => {
  const at1: EarlierRun = { first: { step: 1, label: 'Fold nothing' } };
  const go = '5 runs in a row have failed at step 1. Before you try more numbers: is step 0 right? Is step 1 the fold the diagram names? Is a solved angle (vertex(), track(), a \'free\' sign) on the wrong one of its two ways?';

  it('comes on the fifth run, once, after the gate line', () => {
    expect(check(idle(2), { earlier: [at1, at1, at1] }).hint).toBeNull();
    const r = check(idle(2), { earlier: [at1, at1, at1, at1] });
    expect(r.hint).toBe(go);
    expect(r.text.split(go).length).toBe(2);
    expect(r.text).toContain(`(SKILL.md rule 9).\n${go}`);
    expect(check(idle(2), { earlier: [at1, at1, at1, at1, at1, at1] }).hint).toMatch(/^7 runs in a row have failed at step 1\./);
  });

  it('counts only the runs since the last one that failed elsewhere or passed', () => {
    expect(check(idle(2), { earlier: [at1, at1, { first: null }, at1, at1, at1] }).hint).toBeNull();
    expect(check(idle(2), { earlier: [at1, { first: { step: 3, label: 'Hold 2' } }, at1, at1, at1] }).hint).toBeNull();
    // The same number with another label is another step: one was put in before it.
    expect(check(idle(2), { earlier: [at1, at1, at1, { first: { step: 1, label: 'Fold in half' } }] }).hint).toBeNull();
  });

  it('passes over a run in which the model did not build', () => {
    expect(check(idle(2), { earlier: [at1, at1, { error: 'The model does not compile:' }, at1, at1] }).hint).toBe(go);
  });

  it('is not given when the folds pass', () => {
    expect(check(half(), { earlier: [at1, at1, at1, at1, at1] }).hint).toBeNull();
  });
});

declare const process: { execPath: string; env: Record<string, string | undefined> };

describe('the log of every run, through scripts/fold.mjs', () => {
  const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
  let dir = '';
  beforeEach(() => { dir = mkdtempSync(`${tmpdir()}/fold-log-test-`); });
  afterEach(() => { rmSync(dir, { recursive: true, force: true }); });
  const fold = (args: string[], env: Record<string, string | undefined>): { out: string; status: number } => {
    const r = spawnSync(process.execPath, [`${root}/scripts/fold.mjs`, ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, FOLD_LOG: undefined, ...env } });
    return { out: r.stdout + r.stderr, status: r.status };
  };
  const lines = (log: string): Record<string, unknown>[] => (readFileSync(log, 'utf8') as string).trim().split('\n').map((l) => JSON.parse(l));

  it('adds one line of JSON per check run to $FOLD_LOG, gives the rule for going back on the fifth, and `log` counts them', () => {
    const model = `${dir}/idle.ts`, log = `${dir}/runs/log.jsonl`;
    writeFileSync(model, IDLE_MODEL(2));
    const outs = [1, 2, 3, 4, 5].map(() => fold(['check', model], { FOLD_LOG: log }));
    outs.forEach((o, i) => {
      expect(o.status).toBe(1);
      expect(o.out).toContain('First failing step: 1 "Fold nothing". Clean up to step 0. Steps 2 to 3 are built on it.');
      expect(o.out).toContain(`Log: ${log}, run ${i + 1} of this model. Its runs: node scripts/fold.mjs log ${model}`);
      expect(o.out.includes('runs in a row have failed at step 1')).toBe(i === 4);
    });
    const runs = lines(log);
    expect(runs.length).toBe(5);
    const hash = runs[0].hash;
    expect(hash).toMatch(/^[0-9a-f]{16}$/);
    for (const l of runs) {
      expect(Object.keys(l)).toEqual(['time', 'file', 'hash', 'command', 'ok', 'first', 'problems', 'typeErrors']);
      expect(l).toMatchObject({ file: model, hash, command: 'check', ok: false, first: { step: 1, label: 'Fold nothing', diagram: 2 }, problems: [{ step: 1, label: 'Fold nothing', kinds: ['IDLE'] }], typeErrors: 0 });
      expect(Number.isNaN(Date.parse(l.time as string))).toBe(false);
    }
    // A new text gets a new hash; this one passes.
    writeFileSync(model, IDLE_MODEL(2).replace('[-1, 3], [1, 3], { side: [0, 4]', '[-1, 0.5], [1, 0.5], { side: [0, 1]'));
    const pass = fold(['check', model], { FOLD_LOG: log });
    expect(pass.status).toBe(0);
    expect(pass.out).not.toContain('First failing step');
    const last = lines(log).pop()!;
    expect(last).toMatchObject({ ok: true, first: null, problems: [] });
    expect(last.hash).not.toBe(hash);

    const summary = fold(['log', model], { FOLD_LOG: log }).out;
    expect(summary).toContain(`${model}: 6 runs in ${log}`);
    expect(summary).toMatch(/\n {2}check {3}6 runs, 5 failed\n/);
    expect(summary).not.toContain('render ');
    expect(summary).toMatch(/From the first run to the last: \d+\.\d s \(/);
    expect(summary).toContain('2 versions of the file\'s text.');
    expect(summary.match(/check {3}[0-9a-f]{8} {2}fails at step 1 "Fold nothing"/g)?.length).toBe(5);
    expect(summary).toMatch(/ {5}6 {2}\d{4}-\d\d-\d\d \d\d:\d\d:\d\d {2}check {3}[0-9a-f]{8} {2}passes/);
    expect(summary).toContain('Runs that failed, by their first failing step:\n  step 1 "Fold nothing" (diagram 2): 5 runs');
  }, 120_000);

  it('logs a run whose model does not build, and keeps other models\' runs apart in one $FOLD_LOG', () => {
    const a = `${dir}/a.ts`, b = `${dir}/b.ts`, log = `${dir}/log.jsonl`;
    writeFileSync(a, IDLE_MODEL(0).replace('return F.compile();', 'return F.compile('));
    writeFileSync(b, IDLE_MODEL(0));
    expect(fold(['check', a], { FOLD_LOG: log }).out).toContain('The model does not compile:');
    fold(['check', b], { FOLD_LOG: log });
    expect(lines(log).map((l) => [l.file, l.error ?? null])).toEqual([[a, 'The model does not compile:'], [b, null]]);
    expect(fold(['log', a], { FOLD_LOG: log }).out).toMatch(/1 run in [^\n]*\n {2}check {3}1 run, 1 failed\n[\s\S]*did not build: The model does not compile:/);
  }, 120_000);

  it('without $FOLD_LOG, keeps a file for the model under the system temp folder', () => {
    const model = `${dir}/idle.ts`;
    writeFileSync(model, IDLE_MODEL(0));
    const out = fold(['check', model], { TMPDIR: dir }).out;
    const path = /Log: (\S+), run 1 of this model/.exec(out)?.[1];
    expect(path).toMatch(new RegExp(`^${dir}/fold-log/idle-[0-9a-f]{8}\\.jsonl$`));
    expect(existsSync(path!)).toBe(true);
    expect(fold(['log', model], { TMPDIR: dir }).out).toContain(`${model}: 1 run in ${path}`);
  }, 120_000);

  it('refuses a log inside the repository', () => {
    const model = `${dir}/idle.ts`, log = `${root}/fold-log-test.jsonl`;
    writeFileSync(model, IDLE_MODEL(0));
    const r = fold(['check', model], { FOLD_LOG: log });
    expect(r.status).toBe(1);
    expect(r.out).toContain(`The run log would be ${log}, inside the repository.`);
    expect(existsSync(log)).toBe(false);
  }, 120_000);
});

describe('where', () => {
  it('finds a sheet point in the model, on a crease, or off the sheet', () => {
    const t = where(half(), { step: '0', points: [[0.5, -0.5], [0, 0], [1.5, 0]] }).text;
    // The bottom half folds up over the top: (0.5, -0.5) lands on (0.5, 0.5), facing down, on top.
    expect(t).toMatch(/Sheet \(0\.500, -0\.500\): on face \d+: model \(0\.500, 0\.500, 0\.00\d\), screen \([^)]*\), layer 1, facing down\./);
    expect(t).toMatch(/Sheet \(0\.000, 0\.000\): on a crease, between face \d+ and face \d+\./);
    expect(t).toContain('Sheet (1.500, 0.000): off the sheet.');
  });
});
