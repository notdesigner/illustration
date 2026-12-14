// The sketch layer: what a drawing is constructed from, shown. Pale construction lines that run through real points
// of the figure and out to the edges of the frame, a dot on the corners and centres they pass, and a few small
// numbers that measure the figure. The figure itself is untouched: the lines lie behind it, the dots and numbers on top.

import { FRAME, STYLE } from './style.mjs';
import { coveringFace } from './occlude.mjs';
import { SceneError } from '../spaces/common.mjs';

/** How much a sketch may hold, and how its numbers are set. */
export const SKETCH = { lines: 14, dots: 30, labels: 6, gap: 5, pad: 2.5, cap: 0.72, char: 0.55 };
/** A label is a measure, never a word: a multiple, an angle, a share or a count. */
const MEASURE = /^[*×+\-<>≈]?\d+([.,]\d+)?(°|%)?$/;
/** Where a label sits from its point; `c` is on the point itself, for a number on a white face. */
export const SIDES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw', 'c'];
const KEYS = ['lines', 'dots', 'labels'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

/** The part of the segment a-b inside `box`, as [t0, t1] along it, or null. */
export function insideBox(a, b, box) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [[-dx, a.x - box.x0], [dx, box.x1 - a.x], [-dy, a.y - box.y0], [dy, box.y1 - a.y]]) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  return t0 < t1 ? [t0, t1] : null;
}

export const grown = (box, by) => ({ x0: box.x0 - by, y0: box.y0 - by, x1: box.x1 + by, y1: box.y1 + by });

/** The line through `p` along `d`, as far as the frame's edges: [a, b], or null when it misses the frame. */
function acrossFrame(p, d) {
  const far = FRAME.w + FRAME.h;
  const a = { x: p.x - d.x * far, y: p.y - d.y * far };
  const b = { x: p.x + d.x * far, y: p.y + d.y * far };
  const cut = insideBox(a, b, { x0: 0, y0: 0, x1: FRAME.w, y1: FRAME.h });
  if (!cut) return null;
  const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  return [at(cut[0]), at(cut[1])];
}

/** The pieces of a-b that lie outside every one of `boxes`. */
function outside(a, b, boxes) {
  const cuts = boxes.map((box) => insideBox(a, b, box)).filter(Boolean).sort((x, y) => x[0] - y[0]);
  const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const out = [];
  let from = 0;
  for (const [t0, t1] of cuts) {
    if ((t0 - from) * len > 1) out.push([at(from), at(t0)]);
    from = Math.max(from, t1);
  }
  if ((1 - from) * len > 1) out.push([at(from), at(1)]);
  return out;
}

/** Where a label's text sits beside the point `p`: { at (start of the baseline), box }. */
function place(p, text, side) {
  const size = STYLE.measureSize;
  const w = SKETCH.char * size * text.length;
  const h = SKETCH.cap * size;
  const diagonal = side.length === 2;
  const gap = diagonal ? SKETCH.gap * 0.75 : SKETCH.gap;
  const x0 = side.includes('e') ? p.x + gap : side.includes('w') ? p.x - gap - w : p.x - w / 2;
  const base = side.includes('n') ? p.y - gap : side.includes('s') ? p.y + gap + h : p.y + h / 2;
  return { at: { x: x0, y: base }, box: { x0, y0: base - h, x1: x0 + w, y1: base } };
}

/**
 * The items of a scene's `sketch`: { behind, above }. `behind` (the construction lines) is drawn before the figure,
 * so its white faces cover them; `above` (dots, then labels) after it. `ctx` is what the space's expander returned:
 * `items` and `owners` of the figure, `pointOf(ref)` (the frame point a reference names; throws an Error saying why
 * not) and `names` (every anchor label, for the `part.o*` form). Throws SceneError.
 */
export function sketchItems(scene, ctx) {
  const sketch = scene.sketch;
  const fail = (reason) => new SceneError(`scene ${scene.id}, sketch: ${reason}`);
  if (!isObject(sketch)) throw fail('sketch must be an object with lines, dots and labels');
  for (const key of Object.keys(sketch)) if (!KEYS.includes(key)) throw fail(`unknown key "${key}" (allowed: ${KEYS.join(', ')})`);
  const list = (key) => {
    const value = sketch[key] ?? [];
    if (!Array.isArray(value)) throw fail(`${key} must be a list`);
    if (value.length > SKETCH[key]) throw fail(`${key} holds ${value.length}; at most ${SKETCH[key]}. A sketch shows how the figure is built, it does not fill the frame`);
    return value;
  };
  const point = (ref, what) => {
    if (typeof ref !== 'string') throw fail(`${what}: a point is named by a reference ("part.anchor"), so that it lies on the figure`);
    try {
      return ctx.pointOf(ref);
    } catch (e) {
      if (e instanceof SceneError) throw e;
      throw fail(`${what}: ${e.message}`);
    }
  };
  /** The index of the last item the part a reference belongs to drew: only what is drawn after it can hide the point. */
  const lastItemOf = (ref) => {
    const part = ref.split(/[.@]/)[0];
    let last = -1;
    ctx.items.forEach((it, i) => {
      if (ctx.owners.get(it.name) === part) last = i;
    });
    return last;
  };

  // Labels first: the construction lines make room for them.
  const labels = list('labels').map((label, i) => {
    const what = `label ${i + 1}`;
    if (!isObject(label)) throw fail(`${what} must be { "at": …, "text": …, "side": … }`);
    for (const key of Object.keys(label)) if (!['at', 'text', 'side'].includes(key)) throw fail(`${what}: unknown key "${key}" (allowed: at, text, side)`);
    if (typeof label.text !== 'string' || !MEASURE.test(label.text)) {
      throw fail(`${what}: text ${JSON.stringify(label.text)} is not a measure. A label is a number that is true of the figure: a multiple (*2), an angle (30°), a share (50%) or a count (3); never a word`);
    }
    const side = label.side ?? 'ne';
    if (!SIDES.includes(side)) throw fail(`${what}: side must be one of ${SIDES.join(', ')}`);
    let p;
    if (Array.isArray(label.at) && label.at.length === 2 && label.at.every(isNum)) p = { x: label.at[0], y: label.at[1] };
    else if (Array.isArray(label.at) && label.at.length === 2) {
      const [a, b] = label.at.map((ref) => point(ref, `${what}, at`));
      p = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    } else if (label.at !== undefined) p = point(label.at, `${what}, at`);
    else throw fail(`${what}: at is required`);
    return { text: label.text, ...place(p, label.text, side) };
  });
  const room = labels.map((l) => grown(l.box, SKETCH.pad));

  const lines = list('lines').map((line, i) => {
    const what = `line ${i + 1}`;
    if (!Array.isArray(line) || line.length !== 2) throw fail(`${what} must be [point, point], [point, "v"], [point, "h"] or [point, degrees]`);
    const p = point(line[0], what);
    let d;
    if (line[1] === 'v') d = { x: 0, y: 1 };
    else if (line[1] === 'h') d = { x: 1, y: 0 };
    else if (isNum(line[1])) d = { x: Math.cos((line[1] * Math.PI) / 180), y: -Math.sin((line[1] * Math.PI) / 180) };
    else {
      const q = point(line[1], what);
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      if (len < 1) throw fail(`${what}: its two points are the same point; give a direction ("v", "h" or degrees) instead`);
      d = { x: (q.x - p.x) / len, y: (q.y - p.y) / len };
    }
    const ends = acrossFrame(p, d);
    if (!ends) throw fail(`${what} does not cross the frame`);
    return { p, d, ends };
  });
  lines.forEach((a, i) => {
    lines.slice(i + 1).forEach((b, k) => {
      const parallel = Math.abs(a.d.x * b.d.y - a.d.y * b.d.x) < 0.02;
      const apart = Math.abs((b.p.x - a.p.x) * a.d.y - (b.p.y - a.p.y) * a.d.x);
      if (parallel && apart < 1.5) throw fail(`lines ${i + 1} and ${i + k + 2} are the same line`);
    });
  });

  const dots = [];
  const add = (p) => {
    if (!dots.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.5)) dots.push(p);
  };
  list('dots').forEach((ref, i) => {
    const what = `dot ${i + 1}`;
    if (typeof ref === 'string' && ref.endsWith('*')) {
      // the numbered anchors of that name, the ones behind a later face left out: "core.o*" is the corners you can see
      const stem = ref.slice(0, -1);
      const found = ctx.names.filter((name) => name.startsWith(stem) && /^\d+$/.test(name.slice(stem.length)));
      if (found.length === 0) throw fail(`${what}: no numbered anchor starts with "${stem}" (as in "box.o*", "plane.c*", "gate.h*")`);
      for (const name of found) {
        const p = ctx.pointOf(name);
        if (!coveringFace(ctx.items, p, lastItemOf(name))) add(p);
      }
      return;
    }
    const p = point(ref, what);
    const face = coveringFace(ctx.items, p, lastItemOf(ref));
    if (face) throw fail(`${what}: "${ref}" is behind "${face}"; a corner that cannot be seen gets no dot`);
    add(p);
  });

  const item = (name, role, layer, kind, shape, more = {}) => ({ name, role, layer, sketch: kind, shape, ...more });
  const behind = lines.flatMap(({ ends }, i) =>
    outside(ends[0], ends[1], room).map(([a, b], k) =>
      item(k === 0 ? `sketch-line-${i + 1}` : `sketch-line-${i + 1}-${k + 1}`, 'construct', 'construction', 'line', { kind: 'line', a, b })),
  );
  const above = [
    ...dots.map((c, i) => item(`sketch-dot-${i + 1}`, 'anchor', 'anchors', 'dot', { kind: 'dot', c })),
    ...labels.map((l, i) => item(`sketch-label-${i + 1}`, 'measure', 'labels', 'label', { kind: 'text', at: l.at, text: l.text }, { box: l.box })),
  ];
  return { behind, above };
}
