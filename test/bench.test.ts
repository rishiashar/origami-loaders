import { describe, expect, it } from 'vitest';
import { Folder } from '../src/index';
import { check, where } from '../scripts/fold-bench';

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

describe('where', () => {
  it('finds a sheet point in the model, on a crease, or off the sheet', () => {
    const t = where(half(), { step: '0', points: [[0.5, -0.5], [0, 0], [1.5, 0]] }).text;
    // The bottom half folds up over the top: (0.5, -0.5) lands on (0.5, 0.5), facing down, on top.
    expect(t).toMatch(/Sheet \(0\.500, -0\.500\): on face \d+: model \(0\.500, 0\.500, 0\.00\d\), screen \([^)]*\), layer 1, facing down\./);
    expect(t).toMatch(/Sheet \(0\.000, 0\.000\): on a crease, between face \d+ and face \d+\./);
    expect(t).toContain('Sheet (1.500, 0.000): off the sheet.');
  });
});
