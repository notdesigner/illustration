import { visibleStrokes } from './occlude.mjs';

/** One visible straight piece, prepared for the comparisons below. */
function seg(stroke) {
  const dx = stroke.b.x - stroke.a.x;
  const dy = stroke.b.y - stroke.a.y;
  const len = Math.hypot(dx, dy);
  if (!(len > 1e-12)) return null;
  return {
    ax: stroke.a.x,
    ay: stroke.a.y,
    dx,
    dy,
    len,
    ux: dx / len,
    uy: dy / len,
    minX: Math.min(stroke.a.x, stroke.b.x),
    minY: Math.min(stroke.a.y, stroke.b.y),
    maxX: Math.max(stroke.a.x, stroke.b.x),
    maxY: Math.max(stroke.a.y, stroke.b.y),
  };
}

/** Narrows [lo, hi] to the t for which `x0 + t * dx` lies in [min, max]; null when empty. */
function clip(lo, hi, x0, dx, min, max) {
  if (Math.abs(dx) < 1e-12) return x0 >= min && x0 <= max ? [lo, hi] : null;
  let ta = (min - x0) / dx;
  let tb = (max - x0) / dx;
  if (ta > tb) [ta, tb] = [tb, ta];
  const a = Math.max(lo, ta);
  const b = Math.min(hi, tb);
  return a <= b ? [a, b] : null;
}

/**
 * The parameter interval [t0, t1] of the part of `s` that lies within `tol` of the segment `o`, or
 * null when it is empty. The points within `tol` of a segment form a capsule (a rectangle plus two end
 * discs); a segment meets a convex capsule in one interval, the union of its intersections with the
 * three pieces.
 */
function nearInterval(s, o, tol) {
  // Work in o's frame: u along o from its start, v across it.
  const rx = s.ax - o.ax;
  const ry = s.ay - o.ay;
  const u0 = rx * o.ux + ry * o.uy;
  const v0 = -rx * o.uy + ry * o.ux;
  const du = s.dx * o.ux + s.dy * o.uy;
  const dv = -s.dx * o.uy + s.dy * o.ux;
  let lo = Infinity;
  let hi = -Infinity;
  const take = (r) => {
    if (!r) return;
    lo = Math.min(lo, r[0]);
    hi = Math.max(hi, r[1]);
  };

  const inU = clip(0, 1, u0, du, 0, o.len);
  take(inU && clip(inU[0], inU[1], v0, dv, -tol, tol));

  const a = du * du + dv * dv;
  for (const cu of [0, o.len]) {
    const pu = u0 - cu;
    const b = 2 * (pu * du + v0 * dv);
    const c = pu * pu + v0 * v0 - tol * tol;
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const root = Math.sqrt(disc);
    const t1 = Math.max(0, (-b - root) / (2 * a));
    const t2 = Math.min(1, (-b + root) / (2 * a));
    if (t1 <= t2) take([t1, t2]);
  }
  return hi > lo ? [lo, hi] : null;
}

function nearLength(s, o, tol) {
  const r = nearInterval(s, o, tol);
  return r ? (r[1] - r[0]) * s.len : 0;
}

/** Length of the part of `s` within `tol` of any of the pieces `others` that run at less than the angle limit to it. */
function nearUnion(s, others, tol, maxSin) {
  const spans = [];
  for (const o of others) {
    // Strokes are undirected, so the angle between them is in [0, 90] and |sin| orders it.
    if (Math.abs(s.ux * o.uy - s.uy * o.ux) >= maxSin) continue;
    if (s.minX > o.maxX + tol || o.minX > s.maxX + tol || s.minY > o.maxY + tol || o.minY > s.maxY + tol) continue;
    const r = nearInterval(s, o, tol);
    if (r) spans.push(r);
  }
  spans.sort((p, q) => p[0] - q[0]);
  let total = 0;
  let end = -Infinity;
  for (const [t0, t1] of spans) {
    total += Math.max(0, t1 - Math.max(t0, end));
    end = Math.max(end, t1);
  }
  return total * s.len;
}

const JOIN = 1e-6;

/** Whether piece `q` starts where piece `p` ends. */
const joins = (p, q) => Math.hypot(q.ax - (p.ax + p.dx), q.ay - (p.ay + p.dy)) <= JOIN;

/**
 * Walks the pieces of a curve in order, adding up the length that runs alongside `others`. A piece that
 * does not run alongside resets the total, and so does a piece that does not start where the previous one
 * ended (a stretch hidden by a face). When the last piece ends where the first begins (a closed curve
 * or an ellipse) the list is walked twice, so a run across the seam is not split.
 */
function curveRunsAlong(curve, others, tol, minLen, maxSin) {
  const closed = curve.length > 2 && joins(curve[curve.length - 1], curve[0]);
  const near = curve.map((s) => nearUnion(s, others, tol, maxSin));
  let run = 0;
  for (let k = 0; k < (closed ? 2 * curve.length : curve.length); k++) {
    const i = k % curve.length;
    const continuous = k === 0 || joins(curve[(k - 1) % curve.length], curve[i]);
    run = near[i] > 0 ? (continuous ? run : 0) + near[i] : 0;
    if (run >= minLen) return true;
  }
  return false;
}

function straightPairCoincides(pa, pb, tol, minLen, maxSin) {
  for (const p of pa) {
    for (const q of pb) {
      if (Math.abs(p.ux * q.uy - p.uy * q.ux) >= maxSin) continue;
      if (p.minX > q.maxX + tol || q.minX > p.maxX + tol || p.minY > q.maxY + tol || q.minY > p.maxY + tol) continue;
      if (nearLength(p, q, tol) >= minLen || nearLength(q, p, tol) >= minLen) return true;
    }
  }
  return false;
}

/**
 * Pairs of items whose visible strokes run on top of each other, as [nameA, nameB]; pairs come ordered by the scene position of each item's first visible stroke.
 * Between two straight strokes the angle must be below `maxAngleDeg` and the part of one within `tol` of
 * the other at least `minLen` long. When either item is a `curve` or an `ellipse`, the visible pieces of
 * the curve are walked in order: a piece within `tol` of a piece of the other item that runs at less than
 * `maxAngleDeg` to it adds its near length to a running total, any other piece resets the total to zero,
 * and the pair coincides once the total reaches `minLen`. Strokes are compared as `visibleStrokes` leaves
 * them, so what a later white face hides never counts. Thresholds are frame units.
 *
 * Two curves that only touch (rings that share one point, one inside the other or side by side) lie within `tol`
 * of each other for a while on both sides of that point. `touchLen` is the run two curved items may share before
 * it counts: left at `minLen`, touching is a coincidence like any other.
 */
export function coincidences(items, { tol = 1.15, minLen = 7, maxAngleDeg = 3, touchLen = minLen } = {}) {
  const maxSin = Math.sin((maxAngleDeg * Math.PI) / 180);
  const byItem = new Map();
  for (const s of visibleStrokes(items)) {
    const g = seg(s);
    if (!g) continue;
    if (!byItem.has(s.item)) byItem.set(s.item, { curved: s.curved, segs: [] });
    byItem.get(s.item).segs.push(g);
  }
  const names = [...byItem.keys()];
  const out = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = byItem.get(names[i]);
      const b = byItem.get(names[j]);
      const hit =
        a.curved || b.curved
          ? (a.curved && curveRunsAlong(a.segs, b.segs, tol, a.curved && b.curved ? touchLen : minLen, maxSin)) ||
            (b.curved && curveRunsAlong(b.segs, a.segs, tol, a.curved && b.curved ? touchLen : minLen, maxSin))
          : straightPairCoincides(a.segs, b.segs, tol, minLen, maxSin);
      if (hit) out.push([names[i], names[j]]);
    }
  }
  return out;
}

/** The coincident pairs of `items` that are not among the `allowed` ones (pairs of item names, in either order). */
export function unexpected(items, allowed = [], options = {}) {
  const ok = (a, b) => allowed.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return coincidences(items, options).filter(([a, b]) => !ok(a, b));
}
