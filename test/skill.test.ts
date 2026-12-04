import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: a plain .mjs script, without types
import { stale } from '../scripts/sync-skill.mjs';

// The /fold skill ships the ten models as examples; they must match src/models.
describe('the /fold skill examples', () => {
  it('match src/models (run `npm run skill` to update them)', () => {
    expect(stale()).toEqual([]);
  });
});

// The skill sends its reader to other files by name. A name that leads nowhere costs the reader a search
// and then a guess, so every file named in `SKILL.md` or in a reference file has to exist.
describe('the /fold skill', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const skill = join(root, 'skills/fold');
  const docs = ['SKILL.md', ...readdirSync(join(skill, 'reference')).map((f) => `reference/${f}`)];

  /** Where a file named in the skill may live, most specific first. */
  const places = (name: string): string[] => {
    if (/^(src|test|scripts|skills)\//.test(name)) return [join(root, name)];
    if (name.includes('/')) return [join(skill, name)];
    if (name.endsWith('.md')) return [join(skill, 'reference', name), join(skill, name)];
    return [join(skill, 'snippets', name), join(skill, 'examples', name)];
  };

  for (const doc of docs) {
    it(`${doc} names only files that exist`, () => {
      // Fenced code is a transcript of someone's session and names their own files.
      const text = readFileSync(join(skill, doc), 'utf8').replace(/```[\s\S]*?```/g, '');
      const named = [...text.matchAll(/`([A-Za-z0-9_./-]+\.(?:md|ts|mjs))`/g)].map((m) => m[1]);
      const missing = [...new Set(named)].filter((name) => !places(name).some(existsSync));
      expect(missing).toEqual([]);
    });
  }
});
