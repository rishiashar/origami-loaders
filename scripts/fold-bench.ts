// The analysis behind `scripts/fold.mjs`: what a model writer needs to know about the model so far.
// Bundled together with the model being written, so both see the same engine.
import { apply, mul, translate, type Mat, type Vec3 } from '../src/math';
import { ccw, centroid, clipConvex, signedArea, type P2 } from '../src/geom';
import { LAYER, type Folded } from '../src/fold';
import { Player, type Frame } from '../src/player';
import { defaultCamera, layoutFrame, poseMatrix } from '../src/scene';
import { inspect, MOMENTS, type Issue } from '../src/check';

export interface Report { ok: boolean; text: string }

/** A step, as the gate and the log name it. */
export interface StepName { step: number; label: string; diagram: number }
/** What `check` finds, with what the log keeps of it. */
export interface CheckReport extends Report {
  /** The first step with a problem, or null when no step has one. */
  first: StepName | null;
  /** The problems, by step: each step's kinds (ORDER, TEAR ...). Step null holds the model's own (SHEET, DIAGRAM, LEFT OUT). */
  problems: { step: number | null; label?: string; kinds: string[] }[];
  /** The line naming the first failing step and the steps built on it, or null. */
  gate: string | null;
  /** The line that says what to look at after GO_BACK_AFTER runs in a row have failed at that step, or null. */
  hint: string | null;
}
/** An earlier run of the same model, from the log: its first failing step, or `error` if the model did not build. */
export interface EarlierRun { first?: { step: number; label: string } | null; error?: string }

/** n moments through a step, evenly spaced, the last at 0.999 as a step's end is drawn. */
const grid = (n: number) => Array.from({ length: n }, (_, i) => (i + 1 === n ? 0.999 : (i + 1) / n));
/** Where `check` looks at paint order: every fortieth of every step. These include src/check.ts's four MOMENTS. */
const ORDER_MOMENTS = grid(40);
/** The widest gap, in seconds, between the moments at which a step with a paint fault is looked at again. */
const FINE_GAP = 0.005;
/** How many times the gap at each end of a run of faulty moments is halved, to place the end more closely. */
const EDGE_HALVINGS = 5;
/** One frame at 60 Hz, in ms. A paint fault shorter than this may never be drawn: it is a note, not a problem. */
const FRAME_MS = 1000 / 60;
/** Half the loader's view box: the model is cut off beyond this. */
const VIEW = 1.6;
/** The whole loop, in seconds: at least LOOP_MIN, and at most LOOP_MAX or LOOP_PER_STEP for each diagram step, whichever is more. */
const LOOP_MIN = 8;
const LOOP_MAX = 25;
const LOOP_PER_STEP = 1.4;
/**
 * After this many runs in a row fail at the same step, `check` says what to look at before trying more numbers.
 * Adapted from FoldingAgent's 2-attempt rule (https://arxiv.org/html/2609.00377): after two failed tries at one
 * transition, stop changing numbers, since the cause is a wrong fold, a wrong state before it or a wrong assumption.
 */
const GO_BACK_AFTER = 5;
const n3 = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
const n2 = (v: number) => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(2);
const pt = (p: readonly number[]) => `(${n3(p[0])}, ${n3(p[1])})`;
const sheetOf = (m: Folded, f: number): P2 => centroid(m.faces[f].map((v) => m.verts[v]));
const isFlat = (T: Mat) => Math.abs(Math.abs(T[10]) - 1) < 1e-4;

/** What a printed command says for the model file when the bench was not told the path the writer typed. */
const SOME_MODEL = '<model.ts>';
/** A path as a shell reads it: as it is when it is plain, in single quotes when not. */
const sh = (s: string) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);
/** A moment of a step as `render` takes it after the @: the fraction itself, without float noise. */
const frac = (u: number) => String(Number(u.toFixed(6)));
/**
 * The render command that draws faces outlined, with their numbers: at one moment of step k, or on a row of
 * frames through the whole step (`strip`). `model` is the model's path as the writer typed it.
 */
function markCommand(model: string | undefined, k: number, at: number | 'strip', faces: readonly number[]): string {
  const frame = at === 'strip' ? `--strip "${k}"` : `--big "${k}@${frac(at)}"`;
  return `node scripts/fold.mjs render ${model ? sh(model) : SOME_MODEL} ${frame} --mark ${faces.join(',')}`;
}
/** Each number once, in the order first given. */
const once = (fs: number[]) => [...new Set(fs)];
/** How many colours `render --mark` has (MARK_COLOURS in fold.mjs). Past that, two faces share a colour. */
const MARK_COLOURS = 8;
/** For a command that marks more faces than there are colours: how to mark fewer, the first ones, instead. */
const fewer = (faces: readonly number[], which: string) => (faces.length > MARK_COLOURS
  ? `\nWith more than ${MARK_COLOURS} faces the colours repeat. To mark fewer at a time, give --mark only some of them, for example ${which}: --mark ${faces.slice(0, 6).join(',')}`
  : '');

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
  throw usage(`${fits.length} steps ${whole.length ? 'are labelled' : 'start with'} "${which}": ${list(fits)}. Give more of the label, or the step's number in check's list instead (for example ${fits[0]}).`);
}
const frameAt = (m: Folded, player: Player, k: number, u: number): Frame => player.evaluate(m.starts[k] + m.steps[k].duration * u);

/** Screen box of the whole model at a moment, in view-box units. */
function screenBox(m: Folded, frame: Frame) {
  const { scr } = layoutFrame(m, frame);
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const poly of scr) for (const [x, y] of poly) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }
  return b;
}

/** Area of a face on the sheet. */
const sheetArea = (m: Folded, f: number) => Math.abs(signedArea(m.faces[f].map((v) => m.verts[v])));

/** How two faces move in step k: together, one of them, or each on its own joints. */
function moves(m: Folded, k: number, f: number, g: number): string {
  const a = m.tracks[f][k].chain, b = m.tracks[g][k].chain;
  if (!a.length && !b.length) return `Neither face moves in this step.`;
  if (a.join() === b.join()) {
    const shared = m.faceEdges[f].some((e) => m.edges[e].faces.includes(g));
    return `They move together in this step (the same joints)${shared ? ', and share an edge' : ''}.`;
  }
  if (!a.length) return `Face ${g} moves in this step; face ${f} stays still.`;
  if (!b.length) return `Face ${f} moves in this step; face ${g} stays still.`;
  return `Both move in this step, on different joints (face ${f} on ${a.join(', ')}, face ${g} on ${b.join(', ')}).`;
}

/** Distance along the eye ray through a screen point to a face's plane (as src/check.ts measures it). */
function depthAt(p0: Vec3, n: Vec3, sx: number, sy: number, D: number): number {
  const dir: Vec3 = [sx, -sy, -D];
  const den = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2];
  if (Math.abs(den) < 1e-9) return Infinity;
  return (n[0] * p0[0] + n[1] * p0[1] + n[2] * (p0[2] - D)) / den;
}

/**
 * The overlaps painted back to front at one moment, largest overlap first. The same test as the order
 * check in src/check.ts (which decides what is a fault); this only lists every pair it finds, not one.
 */
function backToFront(m: Folded, player: Player, k: number, u: number) {
  const D = defaultCamera.distance;
  const { W, pts, scr, panels, order } = layoutFrame(m, frameAt(m, player, k, u));
  const panelOf = new Int32Array(m.faces.length);
  panels.forEach((p, i) => p.faces.forEach((f) => (panelOf[f] = i)));
  const rank = new Int32Array(panels.length);
  order.forEach((p, i) => (rank[p] = i));
  const polys = scr.map((q) => ccw(q.slice()));
  const normals: Vec3[] = W.map((w) => [w[2], w[6], w[10]]);
  const out: { near: number; far: number; area: number }[] = [];
  for (let f = 0; f < polys.length; f++) {
    for (let g = f + 1; g < polys.length; g++) {
      if (panelOf[f] === panelOf[g]) continue;
      const inter = clipConvex(polys[f], polys[g]);
      const area = inter.length < 3 ? 0 : Math.abs(signedArea(inter));
      if (area < 2e-4) continue;
      const [sx, sy] = centroid(inter);
      const df = depthAt(pts[f][0], normals[f], sx, sy, D), dg = depthAt(pts[g][0], normals[g], sx, sy, D);
      if (!isFinite(df) || !isFinite(dg) || Math.abs(df - dg) < 2e-5 * Math.max(1, Math.abs(df))) continue;
      const near = df < dg ? f : g, far = near === f ? g : f;
      if (rank[panelOf[near]] > rank[panelOf[far]]) continue;
      const tuck = m.tracks[near][k].tuck;
      if (tuck !== undefined && m.tracks[far][k].under?.includes(tuck)) continue;
      out.push({ near, far, area });
    }
  }
  return out.sort((x, y) => y.area - x.area);
}

/**
 * Say where a problem is, in terms the writer can act on: sheet positions of the paper involved. `faces` are the
 * faces the text names, in the order it names them, for the render command that outlines them.
 */
function explain(m: Folded, player: Player, i: Issue): { text: string; faces: number[] } {
  if (i.kind === 'tear') {
    const e = m.edges[Number(/crease (\d+)/.exec(i.detail)?.[1])];
    if (!e) return { text: i.detail, faces: [] };
    const [a, b] = [m.verts[e.a], m.verts[e.b]];
    return { text: `${i.detail}. The crease runs ${pt(a)} to ${pt(b)} on the sheet, between ${e.faces.map((f) => `face ${f} at sheet ${pt(sheetOf(m, f))}`).join(' and ')}. One of them moved and the other did not, or they turned about different lines.`, faces: [...e.faces] };
  }
  if (i.kind === 'order' && /painted back to front/.test(i.detail)) {
    const pairs = backToFront(m, player, i.step, i.at);
    if (pairs.length) {
      const shown = pairs.slice(0, 3).map((p) => `face ${p.far} (sheet ${pt(sheetOf(m, p.far))}) is drawn over face ${p.near} (sheet ${pt(sheetOf(m, p.near))}), which is nearer the eye. They overlap by ${p.area.toFixed(3)} on screen. ${moves(m, i.step, p.far, p.near)}`);
      return {
        text: `${pairs.length} overlap${pairs.length > 1 ? 's' : ''} painted back to front, the largest first:\n${shown.map((x) => '      ' + x).join('\n')}${pairs.length > 3 ? `\n      and ${pairs.length - 3} more` : ''}`,
        faces: once(pairs.slice(0, 3).flatMap((p) => [p.far, p.near])),
      };
    }
  }
  const faces = once([...i.detail.matchAll(/face (\d+)/g)].map((x) => Number(x[1])));
  const more = i.kind === 'order' && faces.length === 2 ? ` ${moves(m, i.step, faces[0], faces[1])}` : '';
  return { text: faces.length ? `${i.detail} (${faces.map((f) => `face ${f} is at sheet ${pt(sheetOf(m, f))}`).join('; ')}).${more}` : i.detail, faces };
}

/** Shortest distance from the line through p along unit u to a polygon, and the polygon's point nearest it (0 if the line crosses it). */
function lineToPoly(p: P2, u: P2, poly: P2[]): { d: number; at: P2 } {
  const sd = (q: P2) => (q[0] - p[0]) * u[1] - (q[1] - p[1]) * u[0];
  const ds = poly.map(sd);
  if (Math.min(...ds) <= 0 && Math.max(...ds) >= 0) return { d: 0, at: poly[0] };
  let best = 0;
  ds.forEach((d, i) => { if (Math.abs(d) < Math.abs(ds[best])) best = i; });
  return { d: Math.abs(ds[best]), at: poly[best] };
}

/**
 * Fold lines that miss the paper they fold: for every rotation about a line in the model's plane, the faces
 * it carries that lie flat when the step begins. A fold turns paper about a crease on that paper, so the
 * line should touch it. Empty when every line does.
 */
function linesOffPaper(m: Folded): string[] {
  const out: string[] = [];
  m.steps.forEach((s, k) => {
    s.joints.forEach((j, ji) => {
      if (!j.rot || Math.abs(j.u[2]) > 1e-6 || Math.abs(j.p[2]) > 1e-3) return;
      const len = Math.hypot(j.u[0], j.u[1]);
      if (len < 1e-9) return;
      const u: P2 = [j.u[0] / len, j.u[1] / len], p: P2 = [j.p[0], j.p[1]];
      let near: { d: number; at: P2 } | undefined;
      for (let f = 0; f < m.faces.length; f++) {
        const tr = m.tracks[f][k];
        if (!tr.chain.includes(ji) || !isFlat(tr.T)) continue;
        const r = lineToPoly(p, u, m.faces[f].map((v) => { const q = apply(tr.T, m.verts[v][0], m.verts[v][1], 0); return [q[0], q[1]] as P2; }));
        if (!near || r.d < near.d) near = r;
        if (r.d < 1e-3) return;
      }
      if (!near) return;
      const t = (near.at[0] - p[0]) * u[0] + (near.at[1] - p[1]) * u[1];
      const foot: P2 = [p[0] + t * u[0], p[1] + t * u[1]];
      const deg = (((Math.atan2(u[1], u[0]) * 180) / Math.PI) % 180 + 180) % 180;
      out.push(`LINE  step ${k} "${s.label}": joint ${ji} turns paper about a line that does not touch it. The line runs through model ${pt(foot)} at ${deg.toFixed(0)}° (from +x, turning toward +y); the paper it turns is ${near.d.toFixed(3)} away at its nearest, at model ${pt(near.at)}. A fold's line lies on the paper it folds: check the line's points, and that the filter picks the paper you meant.`);
    });
  });
  return out;
}

/**
 * Where a paint fault runs in step k, as unbroken runs from and to fractions of the step, and the issue at a
 * moment in the middle of the longest run. The step is looked at again at least every 1/200 of it and every
 * FINE_GAP seconds; the count is a multiple of 40, so every moment of ORDER_MOMENTS is among them. Faulty
 * moments next to each other make a run. Each end of a run lies in the gap between its faulty moment and
 * the clean one beside it (or the step's start or end); that gap is halved EDGE_HALVINGS times to place it.
 * A gap in the fault shorter than the spacing can be missed, so "unbroken" is at that spacing.
 */
function orderRuns(m: Folded, k: number): { runs: { from: number; to: number }[]; longest: number; at: Issue } {
  const n = 40 * Math.max(5, Math.ceil(m.steps[k].duration / (40 * FINE_GAP)));
  const us = grid(n);
  const faulty = (moments: number[]) => inspect(m, moments, { steps: [k] }).filter((i) => i.kind === 'order');
  const fine = faulty(us);
  const bad = new Set(fine.map((i) => i.at));
  const spans: [number, number][] = [];   // index ranges into us
  us.forEach((u, i) => {
    if (!bad.has(u)) return;
    const last = spans[spans.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else spans.push([i, i]);
  });
  // Both ends of every run, each between a faulty moment and a clean one, halved together.
  const ends = spans.flatMap(([a, b]) => [{ bad: us[a], clean: a > 0 ? us[a - 1] : 0 }, { bad: us[b], clean: b < n - 1 ? us[b + 1] : 1 }]);
  for (let h = 0; h < EDGE_HALVINGS; h++) {
    const mids = ends.map((e) => (e.bad + e.clean) / 2);
    const hit = new Set(faulty(mids).map((i) => i.at));
    ends.forEach((e, i) => { if (hit.has(mids[i])) e.bad = mids[i]; else e.clean = mids[i]; });
  }
  const runs = spans.map((_, r) => ({ from: (ends[2 * r].bad + ends[2 * r].clean) / 2, to: (ends[2 * r + 1].bad + ends[2 * r + 1].clean) / 2 }));
  let longest = 0;
  runs.forEach((r, i) => { if (r.to - r.from > runs[longest].to - runs[longest].from) longest = i; });
  const [a, b] = spans[longest];
  const mid = us[Math.round((a + b) / 2)];
  return { runs, longest, at: fine.find((i) => i.at === mid)! };
}

/**
 * A paint fault, as `check` reports it: where it runs in the step and how long it lasts unbroken at the longest,
 * then what is wrong at a moment in the middle of that, and the render command that draws that moment with the
 * faces it names outlined. `problem` is false when it lasts less than one frame. `model` is the path the writer typed.
 */
function orderLine(m: Folded, player: Player, k: number, model?: string): { problem: boolean; text: string } {
  const { runs, longest, at: middle } = orderRuns(m, k);
  const pc = (u: number) => `${Math.round(u * 100)}%`;
  const range = (from: number, to: number) => (pc(from) === pc(to) ? `at ${pc(from)}` : `from ${pc(from)} to ${pc(to)}`);
  const L = runs[longest];
  const ms = (L.to - L.from) * m.steps[k].duration * 1000;
  const problem = ms >= FRAME_MS;
  // Whole ms, except just under a frame, where they would round up to the frame's 17.
  const shown = !problem && Math.round(ms) >= Math.round(FRAME_MS) ? ms.toFixed(1) : String(Math.round(ms));
  const where = `${range(runs[0].from, runs[runs.length - 1].to)} of the step`;
  const span = runs.length > 1 ? `, in ${runs.length} runs; the longest is ${shown} ms unbroken, ${range(L.from, L.to)}` : `, ${shown} ms unbroken`;
  const frame = problem ? '' : `. That is shorter than one frame at 60 Hz (${Math.round(FRAME_MS)} ms), so at that rate a loop draws ${runs.length > 1 ? 'each run' : 'it'} in one frame at most, and some loops miss it`;
  // The moment explained: the middle of the longest run, with as few decimals as keep it inside the run and the
  // fault still there when the check looks at that very moment. The line is worked out at it, so the render
  // command at the end draws what the line says. The middle itself is a moment with the fault, if nothing shorter is.
  const faultAt = (p: string) => {
    const u = Number(p) / 100;
    return u >= L.from && u <= L.to ? inspect(m, [u], { steps: [k] }).find((i) => i.kind === 'order') : undefined;
  };
  let inside = String(Number((middle.at * 100).toFixed(4))), issue = middle;
  for (const d of [0, 1, 2, 3]) {
    const p = (middle.at * 100).toFixed(d), found = faultAt(p);
    if (found) { inside = p; issue = found; break; }
  }
  const { text, faces } = explain(m, player, issue);
  const see = faces.length ? `\n      To see it: ${markCommand(model, k, issue.at, faces)}` : '';
  return { problem, text: `ORDER  step ${k} "${m.steps[k].label}" ${where}${span}${frame}. At ${inside}%: ${text}${see}` };
}

/** The first failing step, and the steps built on it (SKILL.md rule 9: a failing step never stays with later steps on top). */
function gateLine(m: Folded, k: number): string {
  const last = m.steps.length - 1;
  const clean = k > 0 ? ` Clean up to step ${k - 1}.` : '';
  const after = last > k
    ? ` ${last > k + 1 ? `Steps ${k + 1} to ${last} are` : `Step ${k + 1} is`} built on it. Fix step ${k}${k > 0 ? `, or end the model at step ${k - 1},` : ''} before you fold more (SKILL.md rule 9).`
    : ' No step comes after it yet: fix it before you add one (SKILL.md rule 9).';
  return `First failing step: ${k} "${m.steps[k].label}".${clean}${after}`;
}

/**
 * How many runs in a row, this one included, have failed at step `first`: the earlier runs, newest last, are
 * counted back until one has another first failing step or none. A run in which the model did not build says
 * nothing about any step and is passed over.
 */
function runsFailingAt(first: StepName, earlier: readonly EarlierRun[]): number {
  let n = 1;
  for (let i = earlier.length - 1; i >= 0; i--) {
    const r = earlier[i];
    if (r.error) continue;
    if (r.first?.step !== first.step || r.first?.label !== first.label) break;
    n++;
  }
  return n;
}

/** What to look at once GO_BACK_AFTER runs in a row have failed at one step. Null before that. */
function goBack(first: StepName, n: number): string | null {
  if (n < GO_BACK_AFTER) return null;
  const k = first.step;
  return `${n} runs in a row have failed at step ${k}. Before you try more numbers: ${k > 0 ? `is step ${k - 1} right? Is` : 'is'} step ${k} the fold the diagram names? Is a solved angle (vertex(), track(), a 'free' sign) on the wrong one of its two ways?`;
}

/**
 * Everything `check` reports: the steps, the fold check, and the mistakes it does not catch. Then the first
 * failing step and the steps built on it. `earlier` is this model's earlier runs from the log, oldest first:
 * from them it says when GO_BACK_AFTER runs in a row have failed at the same step. `model` is the model's path as
 * the writer typed it: a problem line that names faces ends with the render command that draws them outlined.
 */
export function check(make: () => Folded, o: { earlier?: readonly EarlierRun[]; model?: string } = {}): CheckReport {
  const t0 = performance.now();
  const m = built(make);
  const ms = performance.now() - t0;
  const player = new Player(m);
  const out: string[] = [];
  const whole = m.faces.reduce((a, _, f) => a + sheetArea(m, f), 0);
  out.push(`${m.steps.length} steps, ${m.faces.length} faces in the finished model, ${m.duration.toFixed(1)} s a loop, built in ${ms.toFixed(0)} ms${m.colourDown ? ', coloured side down' : ''}`, '');
  m.steps.forEach((s, k) => {
    const moved = m.faces.reduce((a, _, f) => a + (m.tracks[f][k].chain.length ? sheetArea(m, f) : 0), 0) / whole;
    const share = moved > 0.995 ? 'all' : moved < 0.005 ? 'under 1%' : `${Math.round(moved * 100)}%`;
    const what = s.joints.length ? `${share} of the paper moves` : s.path ? 'moves along a path' : s.pose ? 'the view changes' : 'holds';
    out.push(`${String(k).padStart(3)}  #${String(s.diagram).padEnd(3)} ${s.label.padEnd(38).slice(0, 38)} ${s.duration.toFixed(2)} s  ${what}${s.phase ? `  [${s.phase}]` : ''}`);
  });
  const left = Object.entries(m.leftOut ?? {}).map(([n, why]) => ({ n: Number(n), why }));
  if (left.length) out.push('', 'Diagram steps left out on purpose:', ...left.map((l) => `       #${String(l.n).padEnd(3)} ${l.why}`));

  // Each problem with its kind, and its step when it is a step's motion that fails. SHEET, DIAGRAM and LEFT OUT
  // are the model's own (step null): a step with the wrong diagram number still folds, so it is no failing step.
  const problems: { step: number | null; kind: string; text: string }[] = [];
  const brief: string[] = [];   // paint faults shorter than a frame: notes
  const issues = inspect(m, ORDER_MOMENTS);
  const seen = new Set<string>();
  for (const i of issues) {
    const key = `${i.step}|${i.kind}`;
    if (seen.has(key)) continue;   // one line per step and kind
    seen.add(key);
    if (i.kind === 'order') {
      // Paint order: where the fault runs in the step, and whether it lasts a frame.
      const line = orderLine(m, player, i.step, o.model);
      if (line.problem) problems.push({ step: i.step, kind: 'ORDER', text: line.text });
      else brief.push(line.text);
    } else {
      // The other kinds: the first moment it shows, drawn at that moment. A fold that undoes itself is back where
      // it began at the step's end, so it is drawn as a row of frames through the step.
      const { text, faces } = explain(m, player, i);
      const see = faces.length ? `\n      To see it: ${markCommand(o.model, i.step, i.kind === 'cancel' ? 'strip' : i.at, faces)}` : '';
      problems.push({ step: i.step, kind: i.kind.toUpperCase(), text: `${i.kind.toUpperCase()}  step ${i.step} "${i.label}" at ${Math.round(i.at * 100)}%: ${text}${see}` });
    }
  }
  m.steps.forEach((s, k) => {
    if (s.joints.length && !m.tracks.some((tr) => tr[k].chain.length)) {
      problems.push({ step: k, kind: 'IDLE', text: `IDLE  step ${k} "${s.label}": its fold moved no paper. The filter matched no face, the faces were not flat, or the line misses them.` });
    }
  });
  for (const v of m.verts) {
    if (Math.abs(v[0]) > 1 + 1e-6 || Math.abs(v[1]) > 1 + 1e-6) { problems.push({ step: null, kind: 'SHEET', text: `SHEET  the sheet reaches ${pt(v)}: it must fit inside [-1, 1] by [-1, 1], where the paper texture is.` }); break; }
  }
  const unset = m.steps.map((s, k) => ({ s, k })).filter(({ s }) => !(Number.isInteger(s.diagram) && s.diagram >= 1));
  if (unset.length) problems.push({ step: null, kind: 'DIAGRAM', text: `DIAGRAM  ${unset.map(({ s, k }) => `step ${k} "${s.label}" (#${s.diagram})`).join(', ')}: a diagram number is the number of the diagram's step this step folds, 1 or more. Set ${unset.length > 1 ? 'each one' : 'it'} from the diagram.` });
  const twice = left.filter((l) => m.steps.some((s) => s.diagram === l.n));
  if (twice.length) problems.push({ step: null, kind: 'LEFT OUT', text: `LEFT OUT  ${twice.map((l) => `#${l.n}`).join(', ')} ${twice.length > 1 ? 'are' : 'is'} named in compile({ leftOut }) and also carried by a step (${twice.map((l) => m.steps.map((s, k) => (s.diagram === l.n ? k : -1)).filter((k) => k >= 0).join(', ')).join('; ')}). A diagram step is in the model or left out, not both.` });

  const notes: string[] = [...brief];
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
  notes.push(...linesOffPaper(m));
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
  // The loop: long enough to read each fold, short enough to wait through. A long diagram earns more time.
  const numbers = new Set(m.steps.map((s) => s.diagram)).size;
  const most = Math.max(LOOP_MAX, LOOP_PER_STEP * numbers);
  if (m.duration < LOOP_MIN || m.duration > most + 1e-9) {
    const bound = most > LOOP_MAX
      ? `${most.toFixed(1)} s, which is ${LOOP_PER_STEP} s for each of the model's ${numbers} diagram steps, as that is more than ${LOOP_MAX} s`
      : `${LOOP_MAX} s (or ${LOOP_PER_STEP} s for each diagram step in the model when that is more; this one has ${numbers}, ${(LOOP_PER_STEP * numbers).toFixed(1)} s)`;
    const what = m.duration < LOOP_MIN ? 'Lengthen the steps or the show.' : `The bound used: ${bound}. Shorten the steps, the crease-and-unfold pairs first, or the show.`;
    notes.push(`LOOP  the whole loop is ${m.duration.toFixed(1)} s. It should be ${LOOP_MIN} s at least and ${most.toFixed(1)} s at most. ${what}`);
  }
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
  const setter = m.steps.map((s, k) => (k <= last && s.pose && ['s', 'tx', 'ty'].some((key) => key in s.pose!) ? k : -1)).filter((k) => k >= 0).pop();
  const where = setter === undefined ? 'No step sets s, tx or ty, so they come from new Folder(pose); write them there, or in a step\'s pose.' : `The last step to set any of them is step ${setter} "${m.steps[setter].label}"; write them in its pose, or in a later step's.`;
  const now = `It ends with s: ${end.pose.s.toFixed(2)}, tx: ${n2(end.pose.tx)}, ty: ${n2(end.pose.ty)} now.`;
  let fix = '';
  if (grow !== 1) fix = ` To get there, set s to ${(end.pose.s * grow).toFixed(2)}, tx to ${n2(grow * (end.pose.tx - cx))} and ty to ${n2(grow * (end.pose.ty - cy))} in the pose it ends in. These are the values to write, not amounts to add, and the tx and ty are for that s: a different s needs different ones. ${now} ${where}`;
  else if (off) fix = ` To get there, set tx to ${n2(end.pose.tx - cx)} and ty to ${n2(end.pose.ty - cy)} in the pose it ends in, and keep s at ${end.pose.s.toFixed(2)}. These are the values to write, not amounts to add. ${now} ${where}`;
  notes.push(`SIZE  finished, the model is ${w.toFixed(2)} wide and ${h.toFixed(2)} tall on screen, centred at (${cx.toFixed(2)}, ${cy.toFixed(2)}), in a frame 3.2 across. The larger of the two should be 1.8 to 2.4, and the centre near (0, 0).${fix}`);

  out.push('');
  if (problems.length) out.push(`${problems.length} problem${problems.length > 1 ? 's' : ''}:`, ...problems.map((p) => '  ' + p.text));
  else out.push('The fold check passes. At 40 moments in every step, no crease comes apart, no flap goes through the paper it lies on, and no layer is drawn over one nearer the eye for a frame or longer. No fold undoes itself. A fault shorter than a fortieth of its step can fall between the moments. It does not know what the model should look like: render it and compare with the diagram.');
  const failing = problems.map((p) => p.step).filter((k): k is number => k !== null);
  const k1 = failing.length ? Math.min(...failing) : -1;
  const first = k1 >= 0 ? { step: k1, label: m.steps[k1].label, diagram: m.steps[k1].diagram } : null;
  const gate = first && gateLine(m, first.step);
  const hint = first && goBack(first, runsFailingAt(first, o.earlier ?? []));
  if (gate) out.push('', gate);
  if (hint) out.push(hint);
  out.push('', ...notes.map((p) => '  ' + p));
  const steps = [...new Set(problems.map((p) => p.step))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const byStep = steps.map((k) => ({ step: k, ...(k === null ? {} : { label: m.steps[k].label }), kinds: [...new Set(problems.filter((p) => p.step === k).map((p) => p.kind))] }));
  return { ok: problems.length === 0, text: out.join('\n'), first, problems: byStep, gate, hint };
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
export function stack(make: () => Folded, o: { step: string; x: number; y: number; at?: number; model?: string }): Report {
  const m = built(make);
  const player = new Player(m);
  const k = findStep(m, o.step);
  const u = o.at ?? 0.999;
  const fr = frameAt(m, player, k, u);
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
  else out.push('', '"from sheet" is the middle of the face. The corners say which piece of the sheet it is: two faces can have middles close together and be different parts.',
    `To see these faces outlined, with their numbers: ${markCommand(o.model, k, u, hit)}${fewer(hit, 'the top 6')}`);
  return { ok: true, text: out.join('\n') };
}

/** Whether a sheet point lies in a face (outline included), and whether it lies on the outline. */
function onFace(poly: P2[], q: P2): { inside: boolean; edge: boolean } {
  let edge = false, inside = true;
  const c = ccw(poly);
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / len;   // > 0: inside this side
    if (d < -1e-6) inside = false;
    else if (d < 1e-6) {
      const t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (len * len);
      if (t > -1e-6 && t < 1 + 1e-6) edge = true;
    }
  }
  return { inside, edge: inside && edge };
}

/** Whether q lies on the segment a to b. */
function onSegment(a: P2, b: P2, q: P2): boolean {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (len * len);
  return t > -1e-6 && t < 1 + 1e-6 && Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / len < 1e-6;
}

/** Sheet points to their place in the model at the end of a step: the face, the model position, the screen position, the layer. */
export function where(make: () => Folded, o: { step: string; points: P2[]; at?: number; model?: string }): Report {
  const m = built(make);
  const player = new Player(m);
  const k = findStep(m, o.step);
  const u = o.at ?? 0.999;
  const fr = frameAt(m, player, k, u);
  const M = poseMatrix(fr.pose);
  const D = defaultCamera.distance;
  const out = [`Step ${k} "${m.steps[k].label}" at ${Math.round(u * 100)}%. Model x, y, z are the model's own space, z with the layer height; screen x, y are the loader's frame, ${-VIEW} to ${VIEW}, y up.`];
  const named: number[] = [];   // the faces the lines name, for the render command at the end
  const place = (f: number, q: P2) => {
    named.push(f);
    const L = fr.lift;
    const p = apply(fr.T[f], q[0], q[1], 0);
    const mp: Vec3 = [p[0] + L[3 * f], p[1] + L[3 * f + 1], p[2] + L[3 * f + 2]];
    const w = apply(mul(M, translate(L[3 * f], L[3 * f + 1], L[3 * f + 2])), p[0], p[1], p[2]);
    const kk = D / (D - w[2]);
    const T = fr.T[f];
    const facing = isFlat(T) ? (T[10] > 0 ? 'facing up' : 'facing down') : 'tilted';
    return { mp, sc: [w[0] * kk, w[1] * kk] as P2, text: `face ${f}: model (${n3(mp[0])}, ${n3(mp[1])}, ${n3(mp[2])}), screen (${n2(w[0] * kk)}, ${n2(w[1] * kk)}), layer ${Math.round(fr.z[f] / LAYER)}, ${facing}` };
  };
  for (const q of o.points) {
    const head = `Sheet ${pt(q)}`;
    const hits = m.faces.map((poly, f) => ({ f, ...onFace(poly.map((v) => m.verts[v]), q) })).filter((h) => h.inside);
    if (!hits.length) { out.push(`${head}: off the sheet. No face covers it.`); continue; }
    // On the sheet's own edge: on an edge of the finished model's faces that only one face has.
    const rim = m.edges.some((e) => e.faces.length === 1 && hits.some((h) => h.f === e.faces[0]) && onSegment(m.verts[e.a], m.verts[e.b], q));
    const edge = rim ? 'on the edge of the sheet, ' : '';
    if (hits.length === 1) {
      out.push(`${head}: ${edge}on ${place(hits[0].f, q).text}.`);
      continue;
    }
    // On a line between faces: a crease if they lie differently now, else one piece of paper here.
    const fs = hits.map((h) => h.f);
    const groups: number[][] = [];
    // Faces lie as one where they turn the same way, within a fraction of a degree (a step's end is drawn at 99.9%).
    const same = (f: number, g: number) => { const A = fr.T[f], B = fr.T[g]; return A[0] * B[0] + A[4] * B[4] + A[8] * B[8] > 1 - 1e-4 && A[2] * B[2] + A[6] * B[6] + A[10] * B[10] > 1 - 1e-4; };
    for (const f of fs) {
      const g = groups.find((x) => same(x[0], f));
      if (g) g.push(f); else groups.push([f]);
    }
    if (groups.length === 1) {
      const lines = m.edges.filter((e) => e.faces.length === 2 && fs.includes(e.faces[0]) && fs.includes(e.faces[1]) && onSegment(m.verts[e.a], m.verts[e.b], q));
      const made = lines.some((e) => e.born <= k);
      named.push(...fs);
      out.push(`${head}: ${edge}on a line between faces ${fs.join(', ')} that lies flat at this step (${made ? 'a crease made earlier and lying open' : 'a line a later step folds or cuts'}), so one piece of paper here: ${place(fs[0], q).text}.`);
      continue;
    }
    named.push(...fs);
    const where = groups.map((g) => place(g[0], q));
    const apart = Math.max(...where.map((w) => Math.hypot(w.mp[0] - where[0].mp[0], w.mp[1] - where[0].mp[1])));
    out.push(`${head}: ${edge}on a crease${groups.length > 2 ? ', where creases meet' : ''}, between ${groups.map((g) => `face${g.length > 1 ? 's' : ''} ${g.join(', ')}`).join(' and ')}.${apart > 2e-3 ? ` The faces are ${apart.toFixed(3)} apart here: the crease has come open.` : ''}`);
    for (const w of where) out.push(`  ${w.text}`);
  }
  out.push('', 'Layer 0 is the bottom of the stack. "facing up" means the side that began toward +z still faces +z.');
  if (named.length) out.push(`To see these faces outlined, with their numbers: ${markCommand(o.model, k, u, once(named))}${fewer(once(named), 'the first 6')}`);
  return { ok: true, text: out.join('\n') };
}

/**
 * Where some faces lie on screen, for `render --mark`: at each time, each face's outline as the renderer lays it
 * out (layoutFrame), and a point inside it for its number. Both are in the loader's view box, -1.6 to 1.6 with
 * y down, so an SVG with the loader's view box laid over the frame draws them on the paper. A time is taken round
 * the loop, as the loader's seek() takes it. With no times, it only checks that the faces exist.
 */
export function marks(make: () => Folded, o: { faces: number[]; times: number[] }): { outline: P2[]; inside: P2 }[][] {
  const m = built(make);
  const n = m.faces.length;
  const bad = o.faces.find((f) => !(Number.isInteger(f) && f >= 0 && f < n));
  if (bad !== undefined) throw usage(`There is no face ${bad}: the model has ${n} faces, 0 to ${n - 1}. --mark takes the face numbers check, dump, stack and where print.`);
  if (!o.times.length) return [];
  const player = new Player(m);
  const d = m.duration;
  return o.times.map((t) => {
    const { scr } = layoutFrame(m, player.evaluate(d ? ((t % d) + d) % d : 0));
    return o.faces.map((f) => ({ outline: scr[f], inside: centroid(scr[f]) }));
  });
}

/** Step names and timings, for the renderer, the diagram steps left out, and the steps it was asked to find. */
export function outline(make: () => Folded, o?: { find?: string[] }) {
  const m = built(make);
  return {
    steps: m.steps.map((s, k) => ({ k, label: s.label, diagram: s.diagram, start: m.starts[k], duration: s.duration, phase: s.phase ?? '' })),
    duration: m.duration,
    leftOut: m.leftOut ?? {},
    found: (o?.find ?? []).map((w) => findStep(m, w)),
  };
}
