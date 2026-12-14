import { FRAME, STYLE, attrsFor } from './style.mjs';

/** Item  = { name, role, layer?, shape }
 *  Shape = { kind:'line', a, b } | { kind:'poly', pts, closed } | { kind:'curve', pts, closed }
 *        | { kind:'ellipse', c, rx, ry, turn } | { kind:'rings', rings } | { kind:'dot', c } | { kind:'text', at, text }
 *  Points are { x, y } in frame units. Order is paint order. */

/** The id of the background rect; no group or element may take it. */
const GROUND_ID = 'ground';

function num(n) {
  return String(Number(n.toFixed(2)));
}

function escText(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escAttr(s) {
  return escText(s).replace(/"/g, '&quot;');
}

function attrString(attrs) {
  return Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${escAttr(v)}"`)
    .join('');
}

const pt = (p) => `${num(p.x)},${num(p.y)}`;

/** Markers that carry meaning are drawn at the full marker size; grid dots at the smaller one. */
function dotRadius(role) {
  if (role === 'anchor') return STYLE.anchorDot / 2;
  return role === 'source' || role === 'target' ? STYLE.marker / 2 : STYLE.gridMarker / 2;
}

function ringPath(ring) {
  return `${ring.map((p, i) => `${i === 0 ? 'M' : 'L'}${pt(p)}`).join(' ')} Z`;
}

/**
 * The cubic Bezier spans of a uniform Catmull-Rom curve through `pts`: [{ p1, c1, c2, p2 }].
 * An open curve repeats its end points; a closed one wraps around.
 */
function catmullRom(pts, closed) {
  const n = pts.length;
  const at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const spans = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    spans.push({
      p1,
      c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      p2,
    });
  }
  return spans;
}

function curvePath(pts, closed) {
  let d = `M${pt(pts[0])}`;
  for (const { c1, c2, p2 } of catmullRom(pts, closed)) d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  return closed ? `${d} Z` : d;
}

/**
 * Points along the curve `curvePath` draws through `pts`: `steps` per span, the given points included.
 * An open curve starts and ends at its end points; a closed one does not repeat its first point.
 */
export function curveSamples(pts, closed, steps = 8) {
  const out = closed ? [] : [{ ...pts[0] }];
  for (const { p1, c1, c2, p2 } of catmullRom(pts, closed)) {
    if (closed) out.push({ ...p1 });
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const s = 1 - t;
      const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      out.push({
        x: w[0] * p1.x + w[1] * c1.x + w[2] * c2.x + w[3] * p2.x,
        y: w[0] * p1.y + w[1] * c1.y + w[2] * c2.y + w[3] * p2.y,
      });
    }
    if (!closed) out.push({ ...p2 });
  }
  return out;
}

function geometry(shape, role) {
  switch (shape.kind) {
    case 'line':
      return {
        tag: 'line',
        attrs: { x1: num(shape.a.x), y1: num(shape.a.y), x2: num(shape.b.x), y2: num(shape.b.y) },
      };
    case 'poly':
      return {
        tag: shape.closed ? 'polygon' : 'polyline',
        attrs: { points: shape.pts.map(pt).join(' ') },
      };
    case 'curve':
      return { tag: 'path', attrs: { d: curvePath(shape.pts, shape.closed) } };
    case 'ellipse': {
      const attrs = { cx: num(shape.c.x), cy: num(shape.c.y), rx: num(shape.rx), ry: num(shape.ry) };
      if (shape.turn) attrs.transform = `rotate(${num(shape.turn)} ${num(shape.c.x)} ${num(shape.c.y)})`;
      return { tag: 'ellipse', attrs };
    }
    case 'rings':
      return {
        tag: 'path',
        attrs: { d: shape.rings.filter((r) => r.length > 0).map(ringPath).join(' '), 'fill-rule': 'evenodd' },
      };
    case 'dot':
      return { tag: 'circle', attrs: { cx: num(shape.c.x), cy: num(shape.c.y), r: num(dotRadius(role)) } };
    case 'text':
      return { tag: 'text', attrs: { x: num(shape.at.x), y: num(shape.at.y) }, text: shape.text };
    default:
      throw new Error(`unknown shape kind "${shape.kind}"`);
  }
}

function element(item, id) {
  const { tag, attrs, text } = geometry(item.shape, item.role);
  const all = { id, ...attrs, ...attrsFor(item.role) };
  return text === undefined
    ? `<${tag}${attrString(all)}/>`
    : `<${tag}${attrString(all)}>${escText(text)}</${tag}>`;
}

/**
 * Hands out the ids of one document: a wanted id that is already taken gets the next free
 * suffix, `-2`, `-3`, ... Ids are taken in document order, so the result is deterministic.
 */
function idAllocator() {
  const used = new Set();
  return (wanted) => {
    let id = wanted;
    for (let k = 2; used.has(id); k++) id = `${wanted}-${k}`;
    used.add(id);
    return id;
  };
}

/**
 * Splits the items into runs of consecutive items with the same layer (`layer`, or the role when
 * there is none or it is empty). The runs keep the item order, so the SVG paints exactly in item
 * order; a layer that comes back later starts a new run.
 */
function runsOf(items) {
  const runs = [];
  for (const item of items) {
    const layer = item.layer || item.role;
    const last = runs[runs.length - 1];
    if (last && last.layer === layer) last.items.push(item);
    else runs.push({ layer, items: [item] });
  }
  return runs;
}

export function renderSvg({ items, title, desc, meta, background = true }) {
  const w = num(FRAME.w);
  const h = num(FRAME.h);
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`,
    `<title>${escText(title)}</title>`,
    `<desc>${escText(desc)}</desc>`,
    `<metadata>${escText(JSON.stringify(meta) ?? 'null')}</metadata>`,
  ];
  // Every id comes from one allocator. `ground` is always reserved, so ids do not shift with the background toggle.
  const allocate = idAllocator();
  allocate(GROUND_ID);
  if (background) {
    out.push(`<rect id="${GROUND_ID}" x="0" y="0" width="${w}" height="${h}" fill="${escAttr(STYLE.ground)}"/>`);
  }
  for (const run of runsOf(items)) {
    const groupId = allocate(run.layer);
    out.push(`<g id="${escAttr(groupId)}">`);
    for (const it of run.items) out.push(element(it, allocate(`${groupId}/${it.name}`)));
    out.push('</g>');
  }
  out.push('</svg>');
  return out.join('\n');
}
