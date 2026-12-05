import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Folder, type Folded } from '../src/index';
import { inspect } from '../src/check';
import { check, where } from '../scripts/fold-bench';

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

describe('where', () => {
  it('finds a sheet point in the model, on a crease, or off the sheet', () => {
    const t = where(half(), { step: '0', points: [[0.5, -0.5], [0, 0], [1.5, 0]] }).text;
    // The bottom half folds up over the top: (0.5, -0.5) lands on (0.5, 0.5), facing down, on top.
    expect(t).toMatch(/Sheet \(0\.500, -0\.500\): on face \d+: model \(0\.500, 0\.500, 0\.00\d\), screen \([^)]*\), layer 1, facing down\./);
    expect(t).toMatch(/Sheet \(0\.000, 0\.000\): on a crease, between face \d+ and face \d+\./);
    expect(t).toContain('Sheet (1.500, 0.000): off the sheet.');
  });
});
