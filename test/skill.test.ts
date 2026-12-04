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
  const docs = import.meta.glob(['../skills/fold/SKILL.md', '../skills/fold/reference/*.md'], { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
  // Vite names this folder's own files './x', the rest '../folder/x'.
  const exists = new Set(Object.keys(import.meta.glob(['../skills/fold/**/*', '../src/**/*', '../test/*', '../scripts/*', '../*.md'])).map((k) => k.replace(/^\.\//, '../test/')));
  const skill = '../skills/fold/';
  /** Files the bench writes into the writer's scratch folder: named in the skill, never in the repository. */
  const written = new Set(['steps.md']);

  /** Where a file named in the skill may live, most specific first. */
  const places = (name: string): string[] => {
    if (/^(src|test|scripts|skills)\//.test(name)) return [`../${name}`];
    if (name.includes('/')) return [skill + name];
    if (name.endsWith('.md')) return [`${skill}reference/${name}`, skill + name, `../${name}`];
    return [`${skill}snippets/${name}`, `${skill}examples/${name}`];
  };

  it('has its reference files', () => { expect(Object.keys(docs).length).toBeGreaterThan(5); });

  for (const [path, body] of Object.entries(docs)) {
    it(`${path.slice(skill.length)} names only files that exist`, () => {
      // Fenced code is a transcript of someone's session and names their own files.
      const text = body.replace(/```[\s\S]*?```/g, '');
      const named = [...text.matchAll(/`([A-Za-z0-9_./-]+\.(?:md|ts|mjs))`/g)].map((m) => m[1]);
      const missing = [...new Set(named)].filter((name) => !written.has(name) && !places(name).some((p) => exists.has(p)));
      expect(missing).toEqual([]);
    });
  }
});
