import { describe, expect, it, vi } from 'vitest';
import { Folder, type Folded } from '../src/fold';

// The check lays out each frame with the renderer's own layoutFrame. Here the renderer is made to
// paint from a model that keeps its tuck tags, while the check is handed the same model without
// them: the paint order is the tuck's, and the check's one exception no longer applies.
const painter = vi.hoisted(() => ({ model: undefined as Folded | undefined }));
vi.mock('../src/scene', async (actual) => {
  const scene = await actual<typeof import('../src/scene')>();
  return { ...scene, layoutFrame: (m: Folded, ...rest: [never]) => scene.layoutFrame(painter.model ?? m, ...rest) };
});
const { inspect } = await import('../src/check');

function pocket() {
  const F = new Folder();
  F.step({ diagram: 1, label: 'Fold the strip up', duration: 1 }, (s) => { s.fold([-1, -0.4], [1, -0.4], { side: [0, -1], toward: 1 }); });
  F.step({ diagram: 2, label: 'Tuck the top in', duration: 1 }, (s) => {
    s.tuck([-1, 0.4], [1, 0.4], { side: [0, 1], toward: 1, under: (f) => f.sheet[1] < -0.4 });
  });
  return F.compile();
}

describe('the fold check and a tuck', () => {
  it('accepts the tucked flap painted under its pocket, and only because of the tuck', () => {
    const m = pocket();
    expect(inspect(m)).toEqual([]);
    painter.model = m;
    const untagged: Folded = { ...m, tracks: m.tracks.map((tr) => tr.map(({ tuck: _t, under: _u, ...rest }) => rest)) };
    const issues = inspect(untagged);
    painter.model = undefined;
    expect(issues.map((i) => [i.kind, i.step])).toContainEqual(['order', 1]);
  });
});
