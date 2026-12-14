import { ellipsePoints, lerp } from './geom.mjs';

/** A stroke is one straight piece { item, a, b, curved }: `item` is the item's name; `curved` is true
 *  for the pieces of a `curve` or an `ellipse`, which are chains of short straight pieces. */

/** Pieces shorter than this (frame units) are dropped. */
const MIN_PIECE = 1e-6;
/** A point closer than this to a ring edge lies on the boundary, which hides nothing. */
const ON_EDGE = 1e-7;

function boxOf(pts) {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of pts) {
    if (p.x < box.minX) box.minX = p.x;
    if (p.y < box.minY) box.minY = p.y;
    if (p.x > box.maxX) box.maxX = p.x;
    if (p.y > box.maxY) box.maxY = p.y;
  }
  return box;
}

/** The straight pieces of a shape in drawing order; a curve is the chain between its points. */
function edgesOf(shape) {
  const out = [];
  const chain = (pts, closed) => {
    for (let k = 1; k < pts.length; k++) out.push([pts[k - 1], pts[k]]);
    if (closed && pts.length > 2) out.push([pts[pts.length - 1], pts[0]]);
  };
  switch (shape.kind) {
    case 'line':
      out.push([shape.a, shape.b]);
      break;
    case 'poly':
    case 'curve':
      chain(shape.pts, shape.closed);
      break;
    case 'ellipse':
      chain(ellipsePoints(shape.c, shape.rx, shape.ry, shape.turn), true);
      break;
    case 'rings':
      for (const ring of shape.rings) chain(ring, true);
      break;
    default:
  }
  return out;
}

/** The filled region of a face: the polygon of a closed poly, closed curve or ellipse, or the rings of a rings shape (even-odd). */
function regionOf(shape) {
  switch (shape.kind) {
    case 'poly':
    case 'curve':
      return shape.closed && shape.pts.length > 2 ? [shape.pts] : null;
    case 'ellipse':
      return [ellipsePoints(shape.c, shape.rx, shape.ry, shape.turn)];
    case 'rings': {
      const rings = shape.rings.filter((r) => r.length > 2);
      return rings.length > 0 ? rings : null;
    }
    default:
      return null;
  }
}

function distToSegment(p, c, d) {
  const dx = d.x - c.x;
  const dy = d.y - c.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - c.x) * dx + (p.y - c.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - c.x - t * dx, p.y - c.y - t * dy);
}

/** Whether `p` lies strictly inside the even-odd region of `region.rings`: inside, and not on any edge. */
function strictlyInside(p, region) {
  const { box } = region;
  if (p.x <= box.minX || p.x >= box.maxX || p.y <= box.minY || p.y >= box.maxY) return false;
  let inside = false;
  for (const ring of region.rings) {
    for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {
      const c = ring[m];
      const d = ring[k];
      if (distToSegment(p, c, d) < ON_EDGE) return false;
      if (c.y > p.y !== d.y > p.y && p.x < c.x + ((p.y - c.y) * (d.x - c.x)) / (d.y - c.y)) inside = !inside;
    }
  }
  return inside;
}

/** Parameters along a-b where it meets the ring edges of `region` (crossings, touches, collinear overlap ends). */
function cutsInto(a, b, region, out) {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const rr = rx * rx + ry * ry;
  const rl = Math.sqrt(rr);
  for (const ring of region.rings) {
    for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {
      const c = ring[m];
      const d = ring[k];
      const qx = d.x - c.x;
      const qy = d.y - c.y;
      const ql = Math.hypot(qx, qy);
      const denom = rx * qy - ry * qx;
      const cx = c.x - a.x;
      const cy = c.y - a.y;
      if (Math.abs(denom) > 1e-12 * rl * ql) {
        const t = (cx * qy - cy * qx) / denom;
        const u = (cx * ry - cy * rx) / denom;
        if (t > 0 && t < 1 && u >= -1e-9 && u <= 1 + 1e-9) out.push(t);
      } else if (Math.abs(cx * ry - cy * rx) / rl < ON_EDGE) {
        // Collinear: the ends of the edge bound the shared part.
        for (const e of [c, d]) {
          const t = ((e.x - a.x) * rx + (e.y - a.y) * ry) / rr;
          if (t > 0 && t < 1) out.push(t);
        }
      }
    }
  }
}

function overlaps(a, b) {
  return a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;
}

const at = (a, b, t) => (t === 0 ? a : t === 1 ? b : lerp(a, b, t));

/** The visible pieces of one raw stroke under the later regions, in order along the stroke. */
function visiblePieces(s, regions, out) {
  const sbox = boxOf([s.a, s.b]);
  const over = regions.filter((r) => r.index > s.index && overlaps(sbox, r.box));
  const len = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
  const piece = (a, b) => out.push({ item: s.item, a, b, curved: s.curved });
  if (over.length === 0) {
    if (len >= MIN_PIECE) piece(s.a, s.b);
    return;
  }
  const ts = [0, 1];
  for (const r of over) cutsInto(s.a, s.b, r, ts);
  ts.sort((x, y) => x - y);
  let start = -1; // start of the current visible run, or -1
  let end = 0;
  const flush = () => {
    if (start >= 0 && (end - start) * len >= MIN_PIECE) piece(at(s.a, s.b, start), at(s.a, s.b, end));
    start = -1;
  };
  for (let k = 1; k < ts.length; k++) {
    const t0 = ts[k - 1];
    const t1 = ts[k];
    if (t1 <= t0) continue;
    const mid = lerp(s.a, s.b, (t0 + t1) / 2);
    if (over.some((r) => strictlyInside(mid, r))) flush();
    else {
      if (start < 0) start = t0;
      end = t1;
    }
  }
  flush();
}

function rawStrokes(items) {
  const out = [];
  items.forEach((it, index) => {
    const curved = it.shape.kind === 'curve' || it.shape.kind === 'ellipse';
    for (const [a, b] of edgesOf(it.shape)) out.push({ index, item: it.name, a, b, curved });
  });
  return out;
}

function faceRegions(items) {
  const out = [];
  items.forEach((it, index) => {
    if (it.role !== 'face') return;
    const rings = regionOf(it.shape);
    if (rings) out.push({ index, rings, box: boxOf(rings.flat()) });
  });
  return out;
}

/**
 * Every stroke of every item, with the parts removed that lie strictly inside the filled region of a
 * later `face` item. An item never hides its own strokes; a stroke on a face's boundary stays visible.
 * Pieces come in scene order, then along each stroke.
 */
export function visibleStrokes(items) {
  const regions = faceRegions(items);
  const out = [];
  for (const s of rawStrokes(items)) visiblePieces(s, regions, out);
  return out;
}

/** The dots whose centre lies strictly inside the region of a later `face` item: [{ dot, face }] by item name, first face only. */
export function dotsUnderFaces(items) {
  const regions = faceRegions(items);
  const out = [];
  items.forEach((it, index) => {
    if (it.shape.kind !== 'dot') return;
    const cover = regions.find((r) => r.index > index && strictlyInside(it.shape.c, r));
    if (cover) out.push({ dot: it.name, face: items[cover.index].name });
  });
  return out;
}

/** The name of the first `face` item after index `after` whose region the point `p` lies strictly inside, or null. */
export function coveringFace(items, p, after = -1) {
  const cover = faceRegions(items).find((r) => r.index > after && strictlyInside(p, r));
  return cover ? items[cover.index].name : null;
}

/** Visible length over total length of the strokes of the items whose name starts with `prefix`; 1 when there are none. */
export function visibleShare(items, prefix) {
  const own = rawStrokes(items).filter((s) => s.item.startsWith(prefix));
  const total = own.reduce((t, s) => t + Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), 0);
  if (!(total > 0)) return 1;
  const regions = faceRegions(items);
  const pieces = [];
  for (const s of own) visiblePieces(s, regions, pieces);
  return pieces.reduce((t, s) => t + Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), 0) / total;
}
