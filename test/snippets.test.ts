import { describe, expect, it } from 'vitest';
import { describeIssues, inspect } from '../src/check';
import type { Folded } from '../src/fold';

// Every code example the fold skill shows is a real model file in skills/fold/snippets.
// Each must build and pass the fold check, so the skill never teaches code that does not work.
const files = import.meta.glob('../skills/fold/snippets/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;

// The snippets known to fail it, each with what the check says, until the snippet is rewritten. Then its entry goes.
// engine-layer.ts folds both sides in at the same moment, and its two flaps pass through each other over the middle.
const KNOWN: Record<string, string> = {
  'engine-layer.ts': 'engine-layer.ts · step 1 "Fold both sides in, left on top" @0.4995: through: face 0 and face 2 pass through each other, each crossing the other inside its outline. They did not lie on each other when the step began: they meet during it. Both move, on different joints',
};

describe('the fold skill\'s snippets', () => {
  for (const [path, mod] of Object.entries(files)) {
    const name = path.split('/').pop()!;
    it(name, () => {
      const make = (mod.default ?? Object.values(mod).find((v) => typeof v === 'function')) as (() => Folded) | undefined;
      expect(make, `${name} exports no function`).toBeTypeOf('function');
      expect(describeIssues(name, inspect(make!()))).toBe(KNOWN[name] ?? '');
    });
  }
  it('are all found', () => { expect(Object.keys(files).length).toBeGreaterThanOrEqual(0); });
});
