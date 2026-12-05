import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// The package has no types for Node's own modules, so these come in untyped. Vitest runs in Node.
// @ts-expect-error: no types for Node's modules
import { spawnSync } from 'node:child_process';
// @ts-expect-error: no types for Node's modules
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
// @ts-expect-error: no types for Node's modules
import { tmpdir } from 'node:os';
// @ts-expect-error: no types for Node's modules
import { inflateSync } from 'node:zlib';
import { Folder } from '../src/index';

// `render --mark` draws face outlines over the frame. Here they are measured against the paper in the picture the
// renderer draws without them: every outline has to land on the paper's own edges, within 2 px, and each face's
// outline on that face. render needs Playwright and its Chromium, which CI does not install: then this is skipped.

declare const process: { execPath: string; env: Record<string, string | undefined> };
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const browser = spawnSync(process.execPath, ['-e', 'process.stdout.write(require("playwright").chromium.executablePath())'], { encoding: 'utf8' });
const canRender = browser.status === 0 && existsSync(browser.stdout);

/**
 * One fold: the right side, x from 0.6 to 1, folded over onto the sheet. At its end the flap lies face down, so it
 * shows the back of the paper, pale, over the coloured front of the rest. Part way, at 30%, it stands at a slant.
 */
const MODEL = `import { Folder } from 'origami-loaders';
export function buildSide() {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold the right side in', duration: 2 }, (s) => { s.fold([0.6, -1], [0.6, 1], { side: [1, 0], toward: 1 }); });
  F.step({ diagram: 2, label: 'Finished', duration: 6 });
  return F.compile();
}
`;
const side = () => {
  const F = new Folder({ rx: -20 });
  F.step({ diagram: 1, label: 'Fold the right side in', duration: 2 }, (s) => { s.fold([0.6, -1], [0.6, 1], { side: [1, 0], toward: 1 }); });
  F.step({ diagram: 2, label: 'Finished', duration: 6 });
  return F.compile();
};

/** A picture's pixels. Reads the 8-bit RGB or RGBA, not interlaced, PNG files Chromium's screenshots are. */
function readPng(file: string) {
  const b: Uint8Array = readFileSync(file);
  const u32 = (p: number) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
  let p = 8, w = 0, h = 0, ch = 0;
  const idat: Uint8Array[] = [];
  while (p < b.length) {
    const len = u32(p), kind = String.fromCharCode(...b.subarray(p + 4, p + 8)), data = b.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') {
      w = u32(p + 8); h = u32(p + 12);
      if (data[8] !== 8 || data[12] !== 0) throw new Error('only 8-bit, not interlaced');
      ch = data[9] === 6 ? 4 : data[9] === 2 ? 3 : 0;
    }
    if (kind === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  if (!ch) throw new Error('only RGB or RGBA');
  const all = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  idat.reduce((at, d) => { all.set(d, at); return at + d.length; }, 0);
  const raw: Uint8Array = inflateSync(all), stride = w * ch, rgb = new Uint8Array(w * h * 3);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      cur[i] = (row[i] + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][filter]) & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) rgb[(y * w + x) * 3 + k] = cur[x * ch + k];
    prev = cur;
  }
  return { w, h, at: (x: number, y: number): number[] => [rgb[(y * w + x) * 3], rgb[(y * w + x) * 3 + 1], rgb[(y * w + x) * 3 + 2]] };
}
type Picture = ReturnType<typeof readPng>;

const BACKGROUND = [222, 218, 209];   // render's background, #dedad1
const BLUE = [0x1f, 0x5b, 0xff], GREEN = [0x0a, 0x8a, 0x3a];   // the first two colours of --mark
const dist = (c: number[], d: number[]) => Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]);
const isPaper = (c: number[]) => dist(c, BACKGROUND) > 12;
/** The back of the paper, lit: pale, and bluer than the background. The coloured front is far from it. */
const isBack = (c: number[]) => c[2] > 218 && c[0] - c[2] < 40;

/**
 * How far the outer edge of the outlines in `marked` lies from the outer edge of a region of `plain`, along every
 * row and column: the first and last outline pixel against the first and last region pixel. Where the edge runs
 * along a row it moves by more than 2 px from row to row, and that row is left to the columns to measure.
 * `lone` counts lines where only one of the two is found, more than 2 lines from where both are.
 */
function measure(plain: Picture, marked: Picture, inRegion: (c: number[]) => boolean, colours: number[][]) {
  const region = (x: number, y: number) => inRegion(plain.at(x, y));
  const mark = (x: number, y: number) => colours.some((m) => dist(marked.at(x, y), m) <= 90);
  let worst = 0, ends = 0, lone = 0;
  for (const across of [true, false]) {
    const lines = across ? plain.h : plain.w, len = across ? plain.w : plain.h;
    const ext = (i: number, f: (x: number, y: number) => boolean) => {
      let a = -1, b = -1;
      if (i >= 0 && i < lines) for (let j = 0; j < len; j++) if (across ? f(j, i) : f(i, j)) { if (a < 0) a = j; b = j; }
      return [a, b];
    };
    const both: boolean[] = [], one: number[] = [];
    for (let i = 0; i < lines; i++) {
      const r = ext(i, region), m = ext(i, mark);
      both[i] = r[0] >= 0 && m[0] >= 0;
      if ((r[0] >= 0) !== (m[0] >= 0)) one.push(i);
      if (!both[i]) continue;
      const before = ext(i - 1, region), after = ext(i + 1, region);
      for (const e of [0, 1]) {
        if (before[e] < 0 || after[e] < 0 || Math.abs(before[e] - r[e]) > 2 || Math.abs(after[e] - r[e]) > 2) continue;
        ends++;
        worst = Math.max(worst, Math.abs(m[e] - r[e]));
      }
    }
    lone += one.filter((i) => ![-2, -1, 1, 2].some((d) => both[i + d])).length;
  }
  return { worst, ends, lone };
}

describe.skipIf(!canRender)('render --mark, measured in the picture', () => {
  let dir = '';
  const pics: Record<string, Picture> = {};
  const render = (name: string, mark: string[], moments: string[]) => {
    const r = spawnSync(process.execPath, [`${root}/scripts/fold.mjs`, 'render', `${dir}/side.ts`, ...moments.flatMap((m) => ['--big', m]), ...mark, '--out', `${dir}/${name}`], { cwd: root, encoding: 'utf8', env: { ...process.env, FOLD_LOG: `${dir}/log.jsonl` } });
    if (r.status !== 0) throw new Error(r.stdout + r.stderr);
    return r.stdout as string;
  };
  let said = '';
  beforeAll(() => {
    dir = mkdtempSync(`${tmpdir()}/fold-mark-test-`);
    writeFileSync(`${dir}/side.ts`, MODEL);
    render('plain', [], ['0@0.3', '0@0.999']);
    said = render('both', ['--mark', '0,1'], ['0@0.3', '0@0.999']);
    render('still', ['--mark', '0'], ['0@0.999']);
    render('flap', ['--mark', '1'], ['0@0.999']);
    for (const name of ['plain', 'both']) for (const f of ['big-0-30', 'big-0']) pics[`${name}/${f}`] = readPng(`${dir}/${name}/${f}.png`);
    for (const name of ['still', 'flap']) pics[`${name}/big-0`] = readPng(`${dir}/${name}/big-0.png`);
  }, 120_000);
  afterAll(() => { if (dir) rmSync(dir, { recursive: true, force: true }); });

  it('says which face is outlined in which colour', () => {
    expect(said).toContain('Outlined, with their numbers, on every frame drawn: face 0 in blue, face 1 in green.');
  });

  it('draws nothing over a picture asked for without --mark', () => {
    const p = pics['plain/big-0'];
    let n = 0;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (dist(p.at(x, y), BLUE) <= 90 || dist(p.at(x, y), GREEN) <= 90) n++;
    expect(n).toBe(0);
  });

  for (const [moment, file] of [['part way, at 30%', 'big-0-30'], ['at the end', 'big-0']]) {
    it(`outlines every face on the paper's edges, ${moment}, within 2 px`, () => {
      const r = measure(pics[`plain/${file}`], pics[`both/${file}`], isPaper, [BLUE, GREEN]);
      expect(r.ends).toBeGreaterThan(1000);
      expect(r.worst).toBeLessThanOrEqual(2);
      expect(r.lone).toBe(0);
    });
  }

  it('outlines each face on that face, not on the other', () => {
    // Which face is the flap: the one that moves in the fold.
    const m = side();
    expect(m.faces.map((_, f) => m.tracks[f][0].chain.length > 0)).toEqual([false, true]);
    // At the end the still face's outline is the whole paper's, and the flap's is the pale back it shows.
    const still = measure(pics['plain/big-0'], pics['still/big-0'], isPaper, [BLUE]);
    const flap = measure(pics['plain/big-0'], pics['flap/big-0'], isBack, [BLUE]);
    expect(still.worst).toBeLessThanOrEqual(2);
    expect(flap.worst).toBeLessThanOrEqual(2);
    expect(Math.min(still.ends, flap.ends)).toBeGreaterThan(500);
    expect(still.lone + flap.lone).toBe(0);
    // And the measure tells them apart: the still face's outline is far from the flap's pale back.
    expect(measure(pics['plain/big-0'], pics['still/big-0'], isBack, [BLUE]).worst).toBeGreaterThan(100);
  });
});
