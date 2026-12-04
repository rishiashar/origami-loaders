// Build the prototype: the real built page, plus the new directions and the picker.
//   npm run build && node proto/site/build.mjs   →   proto/site/dist/index.html (+ assets)
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const read = (f) => readFileSync(join(here, f), 'utf8');
const put = (html, marker, insert, where) => {
  if (!html.includes(marker)) throw new Error('the page has no ' + marker);
  return html.replace(marker, () => (where === 'before' ? insert + marker : marker + insert));
};

let html = readFileSync(join(root, 'demo/dist/index.html'), 'utf8');
// Name the direction before first paint, so nothing flashes.
const early = `<script>(function () { var n = ['pack', 'wall', 'now'], v = parseInt(new URLSearchParams(location.search).get('v'), 10) || 1; document.documentElement.dataset.variant = n[v - 1] || 'pack'; })();</script>\n`;
html = put(html, '<style>', early + `<link rel="preload" href="assets/BricolageGrotesque-Variable.woff2" as="font" type="font/woff2" crossorigin>\n`, 'before');
html = put(html, '</head>', `<style>\n${read('shared.css')}</style>\n`, 'before');
html = put(html, '<main>', ['wall', 'pack'].map((v) => read(`variants/${v}.html`)).join('\n') + '\n', 'before');
html = put(html, '<div class="stage" id="stage">', '\n    <h2 class="proto-h">Make it yours</h2>\n' + read('uses/stage-head.html'), 'after');
// The uses: a heading inside the examples, and the new sections at the end of <main> (CSS orders them).
html = put(html, '<h2>Examples</h2>', '\n' + read('uses/wait-head.html'), 'after');
html = put(html, '</main>', read('uses/sections.html'), 'before');
// The page's own scripts may mention </body>; the real one is the last.
const end = html.lastIndexOf('</body>');
html = html.slice(0, end) + read('picker.html') + `<script>\n${read('proto.js')}</script>\n` + html.slice(end);
html = html.replace(/<title>[^<]*<\/title>/, '<title>origami-loaders · site directions</title>');

mkdirSync(join(here, 'dist/assets'), { recursive: true });
writeFileSync(join(here, 'dist/index.html'), html);
cpSync(join(root, 'demo/dist/assets'), join(here, 'dist/assets'), { recursive: true });
cpSync(join(here, 'fonts'), join(here, 'dist/assets'), { recursive: true });
console.log('proto:', join(here, 'dist/index.html'));
