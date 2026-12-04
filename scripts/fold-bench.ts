// The analysis behind `scripts/fold.mjs`: what a model writer needs to know about the model so far.
// Bundled together with the model being written, so both see the same engine.
import { apply, type Mat } from '../src/math';
import { centroid, type P2 } from '../src/geom';
import type { Folded } from '../src/fold';
import { Player, type Frame } from '../src/player';
import { layoutFrame } from '../src/scene';
import { inspect, MOMENTS, type Issue } from '../src/check';

export interface Report { ok: boolean; text: string }

/** Half the loader's view box: the model is cut off beyond this. */
const VIEW = 1.6;
const n3 = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
const n2 = (v: number) => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(2);
const pt = (p: readonly number[]) => `(${n3(p[0])}, ${n3(p[1])})`;
const sheetOf = (m: Folded, f: number): P2 => centroid(m.faces[f].map((v) => m.verts[v]));
const isFlat = (T: Mat) => Math.abs(Math.abs(T[10]) - 1) < 1e-4;

/** A mistake the message explains in full (a step that does not exist, a missing return): fold.mjs prints it without a stack. */
const usage = (msg: string) => Object.assign(new Error(msg), { usage: true });

/** Build the model, and say so plainly if the function did not return `F.compile()`. */
function built(make: () => Folded): Folded {
  const m = make() as Folded | undefined;
  if (!m?.steps || !m.faces) throw usage(`${make.name || 'The model function'}() returned ${m === undefined ? 'nothing' : typeof m}, not a folded model. End it with \`return F.compile();\`.`);
  return m;
}

/**
 * Pick a step by index, by its whole label, or by the start of its label.
 * A start that fits several steps is refused: picking the first one silently has compared the wrong step with a diagram.
 */
function findStep(m: Folded, which: string): number {
  const list = (ks: number[]) => ks.map((k) => `${k} "${m.steps[k].label}"`).join(', ');
  const all = m.steps.map((_, k) => k);
  if (/^\d+$/.test(which)) {
    const k = Number(which);
    if (k >= m.steps.length) throw usage(`There is no step ${k}: the model has ${m.steps.length} (0 to ${m.steps.length - 1}).`);
    return k;
  }
  const w = which.trim().toLowerCase();
  const whole = all.filter((k) => m.steps[k].label.toLowerCase() === w);
  const fits = whole.length ? whole : all.filter((k) => m.steps[k].label.toLowerCase().startsWith(w));
  if (fits.length === 1) return fits[0];
  if (!fits.length) throw usage(`No step's label starts with "${which}". Steps: ${list(all)}`);
  throw usage(`${fits.length} steps ${whole.length ? 'are labelled' : 'start with'} "${which}": ${list(fits)}. Give more of the label, or the step's index.`);
}
const frameAt = (m: Folded, player: Player, k: number, u: number): Frame => player.evaluate(m.starts[k] + m.steps[k].duration * u);

/** Screen box of the whole model at a moment, in view-box units. */
function screenBox(m: Folded, frame: Frame) {
  const { scr } = layoutFrame(m, frame);
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const poly of scr) for (const [x, y] of poly) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }
  return b;
}

/** Say where a problem is, in terms the writer can act on: sheet positions of the paper involved. */
function explain(m: Folded, i: Issue): string {
  if (i.kind === 'tear') {
    const e = m.edges[Number(/crease (\d+)/.exec(i.detail)?.[1])];
    if (!e) return i.detail;
    const [a, b] = [m.verts[e.a], m.verts[e.b]];
    return `${i.detail}. The crease runs ${pt(a)} to ${pt(b)} on the sheet, between the faces at sheet ${e.faces.map((f) => pt(sheetOf(m, f))).join(' and ')}. One of them moved and the other did not, or they turned about different lines.`;
  }
  const faces = [...i.detail.matchAll(/face (\d+)/g)].map((x) => Number(x[1]));
  return faces.length ? `${i.detail} (${faces.map((f) => `face ${f} is at sheet ${pt(sheetOf(m, f))}`).join('; ')})` : i.detail;
}

/** Everything `check` reports: the steps, the fold check, and the mistakes it does not catch. */
export function check(make: () => Folded): Report {
  const t0 = performance.now();
  const m = built(make);
  const ms = performance.now() - t0;
  const player = new Player(m);
  const out: string[] = [];
  out.push(`${m.steps.length} steps, ${m.faces.length} faces in the finished model, ${m.duration.toFixed(1)} s a loop, built in ${ms.toFixed(0)} ms${m.colourDown ? ', coloured side down' : ''}`, '');
  m.steps.forEach((s, k) => {
    const moved = m.tracks.filter((tr) => tr[k].chain.length > 0).length;
    const what = s.joints.length ? `${moved} of ${m.faces.length} faces move` : s.path ? 'moves along a path' : s.pose ? 'the view changes' : 'holds';
    out.push(`${String(k).padStart(3)}  #${String(s.diagram).padEnd(3)} ${s.label.padEnd(38).slice(0, 38)} ${s.duration.toFixed(2)} s  ${what}${s.phase ? `  [${s.phase}]` : ''}`);
  });

  const problems: string[] = [];
  const issues = inspect(m);
  const seen = new Set<string>();
  for (const i of issues) {
    const key = `${i.step}|${i.kind}`;
    if (seen.has(key)) continue;   // one line per step and kind: the first moment it shows
    seen.add(key);
    problems.push(`${i.kind.toUpperCase()}  step ${i.step} "${i.label}" at ${Math.round(i.at * 100)}%: ${explain(m, i)}`);
  }
  m.steps.forEach((s, k) => {
    if (s.joints.length && !m.tracks.some((tr) => tr[k].chain.length)) {
      problems.push(`IDLE  step ${k} "${s.label}": its fold moved no paper. The filter matched no face, the faces were not flat, or the line misses them.`);
    }
  });
  for (const v of m.verts) {
    if (Math.abs(v[0]) > 1 + 1e-6 || Math.abs(v[1]) > 1 + 1e-6) { problems.push(`SHEET  the sheet reaches ${pt(v)}: it must fit inside [-1, 1] by [-1, 1], where the paper texture is.`); break; }
  }

  const notes: string[] = [];
  // Faces left standing off the table. fold() and split() skip them, so later folds pass them by.
  let before = new Set<number>();
  m.steps.forEach((s, k) => {
    if (k === m.steps.length - 1) return;
    const now = new Set(m.faces.map((_, f) => f).filter((f) => !isFlat(m.tracks[f][k + 1].T)));
    const fresh = [...now].filter((f) => !before.has(f));
    before = now;
    if (!fresh.length || !m.steps.slice(k + 1).some((t) => t.joints.length)) return;
    notes.push(`TILT  step ${k} "${s.label}" ends with ${fresh.length} face${fresh.length > 1 ? 's' : ''} not lying flat (face ${fresh[0]}, from sheet ${pt(sheetOf(m, fresh[0]))}). fold() and split() skip faces that are not flat. Right if a later step turns them with rot, hinge or attach, or this is the finished pose; wrong if a later fold is meant to carry them.`);
  });
  m.steps.forEach((s, k) => {
    if (s.phase) return;
    let worst = 0, how = '';
    for (const u of MOMENTS) {
      const b = screenBox(m, frameAt(m, player, k, u));
      const over: [number, string][] = [[-b.x0 - VIEW, 'left'], [b.x1 - VIEW, 'right'], [-b.y0 - VIEW, 'top'], [b.y1 - VIEW, 'bottom']];
      for (const [d, side] of over) if (d > worst) { worst = d; how = `${side} by ${d.toFixed(2)} at ${Math.round(u * 100)}%`; }
    }
    if (worst > 0.02) notes.push(`FRAME  step ${k} "${s.label}": the paper runs off the ${how}. The frame is ${-VIEW} to ${VIEW}; change the step's pose (s, tx, ty).`);
  });
  const last = m.steps.map((s, k) => (s.phase === 'outro' ? -1 : k)).filter((k) => k >= 0).pop() ?? 0;
  const end = frameAt(m, player, last, 0.999);
  const b = screenBox(m, end);
  const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
  const [cx, cy] = [(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2];
  // What to write in the pose to fix it. The pose scales the model about the origin and then moves it,
  // so a new scale moves the centre too: the offsets below already allow for that.
  const across = Math.max(w, h);
  const grow = across < 1.8 || across > 2.4 ? 2.1 / across : 1;
  const off = Math.hypot(cx, cy) > 0.05 || grow !== 1;
  const fix = [
    grow !== 1 ? `s: ${(end.pose.s * grow).toFixed(2)}` : '',
    off ? `tx: ${n2(grow * (end.pose.tx - cx))}, ty: ${n2(grow * (end.pose.ty - cy))}` : '',
  ].filter(Boolean).join(', ');
  notes.push(`SIZE  finished, the model is ${w.toFixed(2)} wide and ${h.toFixed(2)} tall on screen, centred at (${cx.toFixed(2)}, ${cy.toFixed(2)}), in a frame 3.2 across. The larger of the two should be 1.8 to 2.4, and the centre near (0, 0).${fix ? ` To get there, the pose it ends in wants { ${fix} } (it has s: ${end.pose.s.toFixed(2)}, tx: ${n2(end.pose.tx)}, ty: ${n2(end.pose.ty)}).` : ''}`);

  out.push('');
  if (problems.length) out.push(`${problems.length} problem${problems.length > 1 ? 's' : ''}:`, ...problems.map((p) => '  ' + p));
  else out.push('The fold check passes: no crease comes apart, no fold undoes itself, no layer is drawn over one nearer the eye, no flap goes through the paper it lies on. It does not know what the model should look like: render it and compare with the diagram.');
  out.push('', ...notes.map((p) => '  ' + p));
  return { ok: problems.length === 0, text: out.join('\n') };
}

/** Every face at one moment: where it came from on the sheet, where it lies, which way it faces, how high it is stacked. */
export function dump(make: () => Folded, o: { step: string; at?: number }): Report {
  const m = built(make);
  const player = new Player(m);
  const k = findStep(m, o.step);
  const u = o.at ?? 0.999;
  const fr = frameAt(m, player, k, u);
  const out = [`Step ${k} "${m.steps[k].label}" at ${Math.round(u * 100)}%. ${m.faces.length} faces, highest in the stack first.`,
    'face  sheet centre       facing  layer  moving  where it lies now (model x, y)'];
  const order = m.faces.map((_, f) => f).sort((a, b) => fr.z[b] - fr.z[a] || a - b);
  const moving = (f: number) => (m.tracks[f][k].chain.length ? 'yes' : '-');
  for (const f of order) {
    const T = fr.T[f];
    const pts = m.faces[f].map((v) => apply(T, m.verts[v][0], m.verts[v][1], 0));
    const flat = isFlat(T);
    const facing = flat ? (T[10] > 0 ? 'up' : 'down') : 'tilted';
    const where = pts.map((p) => (flat ? pt(p) : `(${n3(p[0])}, ${n3(p[1])}, z ${n3(p[2])})`)).join(' ');
    out.push(`${String(f).padStart(4)}  ${pt(sheetOf(m, f)).padEnd(17)}  ${facing.padEnd(6)}  ${String(Math.round(fr.z[f] / 0.0015)).padStart(5)}  ${moving(f).padEnd(6)}  ${where}`);
  }
  let folded = 0, flatCount = 0;
  const open: string[] = [];
  m.edges.forEach((e) => {
    if (e.faces.length !== 2 || (e.born > k && e.born !== Infinity)) return;   // not creased yet (Infinity: a soft line)
    const [A, B] = [fr.T[e.faces[0]], fr.T[e.faces[1]]];
    const d = A[2] * B[2] + A[6] * B[6] + A[10] * B[10];
    if (d > 1 - 1e-6) flatCount++;
    else if (d < -1 + 1e-6) folded++;
    else open.push(`faces ${e.faces[0]} and ${e.faces[1]} open ${(180 - (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI).toFixed(0)}° along sheet ${pt(m.verts[e.a])} to ${pt(m.verts[e.b])}`);
  });
  out.push('', `Creases made by this step: ${folded} folded flat, ${flatCount} lying open${open.length ? `, ${open.length} part way (0° is folded flat, 180° lies open):` : '.'}`, ...open.slice(0, 24).map((s) => '  ' + s));
  if (open.length > 24) out.push(`  and ${open.length - 24} more`);
  out.push('', '"facing up" means the side that began toward +z still faces +z. Layer 0 is the bottom of the stack.',
    'The faces are the finished model\'s, so a face here may already be cut along a line a later step folds.');
  return { ok: true, text: out.join('\n') };
}

/** The layers under one point of the model at the end of a step, top first: what a `where` filter has to tell apart. */
export function stack(make: () => Folded, o: { step: string; x: number; y: number; at?: number }): Report {
  const m = built(make);
  const player = new Player(m);
  const k = findStep(m, o.step);
  const fr = frameAt(m, player, k, o.at ?? 0.999);
  const hit: number[] = [];
  m.faces.forEach((poly, f) => {
    if (!isFlat(fr.T[f])) return;
    const pts = poly.map((v) => apply(fr.T[f], m.verts[v][0], m.verts[v][1], 0));
    let sign = 0, inside = true;
    for (let i = 0; i < pts.length && inside; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const c = (b[0] - a[0]) * (o.y - a[1]) - (b[1] - a[1]) * (o.x - a[0]);
      if (Math.abs(c) < 1e-9) continue;
      if (sign && Math.sign(c) !== sign) inside = false;
      sign = Math.sign(c);
    }
    if (inside) hit.push(f);
  });
  hit.sort((a, b) => fr.z[b] - fr.z[a]);
  const out = [`Step ${k} "${m.steps[k].label}": ${hit.length} flat layer${hit.length === 1 ? '' : 's'} at model (${o.x}, ${o.y}), top first.`];
  for (const f of hit) {
    out.push(`  face ${String(f).padStart(3)}  from sheet ${pt(sheetOf(m, f)).padEnd(17)}  facing ${fr.T[f][10] > 0 ? 'up' : 'down'}  layer ${Math.round(fr.z[f] / 0.0015)}`,
      `            its corners on the sheet: ${m.faces[f].map((v) => pt(m.verts[v])).join(' ')}`);
  }
  if (!hit.length) out.push('  No flat paper there. Use `dump` to see where the faces lie.');
  else out.push('', '"from sheet" is the middle of the face. The corners say which piece of the sheet it is: two faces can have middles close together and be different parts.');
  return { ok: true, text: out.join('\n') };
}

/** Step names and timings, for the renderer, and the steps it was asked to find. */
export function outline(make: () => Folded, o?: { find?: string[] }) {
  const m = built(make);
  return {
    steps: m.steps.map((s, k) => ({ k, label: s.label, diagram: s.diagram, start: m.starts[k], duration: s.duration, phase: s.phase ?? '' })),
    duration: m.duration,
    found: (o?.find ?? []).map((w) => findStep(m, w)),
  };
}
