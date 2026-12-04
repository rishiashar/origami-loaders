import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (f: string) => fileURLToPath(new URL(`./src/${f}`, import.meta.url));

export default defineConfig({
  // The skill's examples and snippets import the package by name, as a model outside this repo would.
  resolve: { alias: [{ find: /^origami-loaders\/check$/, replacement: src('check.ts') }, { find: /^origami-loaders$/, replacement: src('index.ts') }] },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
