import { iso, VIEW } from '../kit/iso.mjs';
import { NAMES, openPart, resolveRef, claimItemNames, checks, checkPointCount, checkApart } from './common.mjs';

/** Every kind this space accepts, with the options it accepts (`name` included). */
export const PARTS = {
  container: ['name', 'lines'],
  box: ['name', 'at', 'size', 'look', 'edges'],
  plane: ['name', 'at', 'size', 'look'],
  gate: ['name', 'at', 'size', 'opening', 'drop', 'axis'],
  ring: ['name', 'at', 'r', 'normal', 'role'],
  line: ['name', 'pts', 'role', 'closed'],
  link: ['name', 'from', 'to'],
  axis: ['name', 'from', 'to'],
  marker: ['name', 'at', 'type'],
};

const CONTAINER_EDGE = 1;
const TICK = 0.115;
/** How far short of the centre (frame units, along the edge) the container's back edges to the top, right-bottom and
 *  left-bottom corners end: measured from the studio's drawing (source-links.svg), where they do not reach the centre. */
const BACK_EDGE_GAPS = [5, 22, 22];
const RING_STEP_DEG = 3;
const LAYER = 'figure';

/** Corner signs of the hexagonal outline: top, right-top, right-bottom, bottom, left-bottom, left-top. */
const OUTLINE = [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, 1, 1]];

function along(from, to, len) {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + ((to.x - from.x) / d) * len, y: from.y + ((to.y - from.y) / d) * len };
}

function outlineOf(centre, half) {
  return OUTLINE.map(([sx, sy, sz]) => [centre[0] + sx * half[0], centre[1] + sy * half[1], centre[2] + sz * half[2]]);
}

/** The looks of the guide cube: which of its lines are drawn, and how. `ticks` is the studio's first drawing; the
 *  others are the same cube in the same pen, so that a set of box scenes does not stand on one identical stage. */
export const CONTAINER_LINES = ['ticks', 'dotted', 'solid', 'frame', 'box', 'corners'];

/** Back and front items of the container cube (edge 1, centred on the 3D origin), drawn as `lines` says. */
function container(lines = 'ticks') {
  const out = outlineOf([0, 0, 0], [CONTAINER_EDGE / 2, CONTAINER_EDGE / 2, CONTAINER_EDGE / 2]).map((p) => iso(p));
  const c = iso([0, 0, 0]);
  const len = TICK * CONTAINER_EDGE * VIEW.unit;
  const line = (name, role, a, b, layer) => ({ name, role, layer, shape: { kind: 'line', a, b } });
  const ticks = () => out.flatMap((p, i) =>
    [out[(i + 1) % 6], out[(i + 5) % 6], c].map((target, j) =>
      line(`container-tick-${i * 3 + j + 1}`, 'ink', p, along(p, target, len), 'container-front'),
    ),
  );
  if (lines === 'corners') return { back: [], front: ticks() };
  if (lines !== 'ticks') {
    // every edge runs the whole way, corner to corner: all dotted, all solid, a solid outline around dotted inner
    // edges, or (box) a solid outline and front edges with the three back edges dotted: a glass box
    const inner = lines === 'solid' ? 'guide' : 'dotted';
    const outer = lines === 'dotted' ? 'dotted' : 'guide';
    const near = lines === 'box' ? 'guide' : inner;
    return {
      back: [0, 2, 4].map((idx, i) => line(`container-back-edge-${i + 1}`, inner, c, out[idx], 'container-back')),
      front: [
        ...out.map((p, i) => line(`container-outline-${i + 1}`, outer, p, out[(i + 1) % 6], 'container-front')),
        ...[3, 5, 1].map((idx, i) => line(`container-front-edge-${i + 1}`, near, c, out[idx], 'container-front')),
      ],
    };
  }
  const centreEdge = (idx) => [c, along(out[idx], c, len)];
  const back = [0, 2, 4].map((idx, i) => {
    const [, b] = centreEdge(idx);
    return line(`container-back-edge-${i + 1}`, 'dotted', along(c, out[idx], BACK_EDGE_GAPS[i]), b, 'container-back');
  });
  const outlines = out.map((p, i) => {
    const q = out[(i + 1) % 6];
    return line(`container-outline-${i + 1}`, 'dotted', along(p, q, len), along(q, p, len), 'container-front');
  });
  const edges = [3, 5, 1].map((idx, i) => {
    const [a, b] = centreEdge(idx);
    return line(`container-front-edge-${i + 1}`, 'dotted', a, b, 'container-front');
  });
  return { back, front: [...outlines, ...edges, ...ticks()] };
}

/** Expand a scene's parts into drawable items, named anchors, their frame points ([label, { x, y }], in part order) and the owner part of each item. */
export function expandIso(scene) {
  const id = scene?.id;
  const parts = Array.isArray(scene?.parts) ? scene.parts : [];
  const anchors = {};
  const done = new Set();
  const owners = new Map();
  const back = [];
  const middle = [];
  const front = [];
  const counts = {};
  const allow = [];

  parts.forEach((part, index) => {
    const { name, where, fail } = openPart(part, index, { id, table: PARTS, names: NAMES.plain, done, counts });

    const { number, positive, required, pair, oneOf } = checks(part, fail);
    const point = (value, what) => {
      if (typeof value === 'string') return resolveRef(value, what, { done, anchors, fail });
      if (!Array.isArray(value) || value.length !== 3) throw fail(`${what} must be [x, y, z] or a "part.anchor" reference`);
      return value.map((n) => number(n, what));
    };
    const at = () => (part.at === undefined ? [0, 0, 0] : point(part.at, 'at'));
    const anchor = (suffix, p) => {
      anchors[`${name}.${suffix}`] = p;
    };
    const item = (itemName, role, shape) => ({ name: itemName, role, layer: LAYER, shape });
    const P = (p) => iso(p);

    const items = [];
    switch (part.kind) {
      case 'container': {
        if (counts.container > 1) throw fail('only one container is allowed');
        const lines = part.lines ?? 'ticks';
        if (!CONTAINER_LINES.includes(lines)) throw fail(`lines must be one of ${CONTAINER_LINES.join(', ')}`);
        const { back: b, front: f } = container(lines);
        back.push(...b);
        front.push(...f);
        anchor('centre', [0, 0, 0]);
        outlineOf([0, 0, 0], [CONTAINER_EDGE / 2, CONTAINER_EDGE / 2, CONTAINER_EDGE / 2]).forEach((p, i) => anchor(`o${i + 1}`, p));
        claimItemNames(owners, [...b, ...f], name, where);
        break;
      }
      case 'box': {
        const size = required('size');
        if (Array.isArray(size) && size.length !== 3) throw fail('size must be a number or [sx, sy, sz]');
        const full = Array.isArray(size) ? size.map((n) => positive(n, 'size')) : Array(3).fill(positive(size, 'size'));
        const look = oneOf('look', ['solid', 'wire', 'ghost', 'glass'], 'solid');
        const c = at();
        const half = full.map((s) => s / 2);
        const out = outlineOf(c, half);
        const outPts = out.map(P);
        anchor('centre', c);
        anchor('top', [c[0], c[1], c[2] + half[2]]);
        anchor('bottom', [c[0], c[1], c[2] - half[2]]);
        anchor('left', [c[0], c[1] + half[1], c[2]]);
        anchor('right', [c[0] + half[0], c[1], c[2]]);
        out.forEach((p, i) => anchor(`o${i + 1}`, p));
        anchor('near', [c[0] + half[0], c[1] + half[1], c[2] + half[2]]);
        const bodyShape = { kind: 'poly', pts: outPts, closed: true };
        if (part.edges !== undefined && (look !== 'ghost' || typeof part.edges !== 'boolean')) {
          throw fail('edges is true or false, and only for a ghost box');
        }
        if (look === 'ghost') {
          // A cube is its outline and the three edges that meet at the near corner. Without them a dotted cube
          // is a flat hexagon: the studio's most repeated correction. Only a reference that draws those edges
          // itself (as links to a core inside) turns them off.
          items.push(item(`${name}-body`, 'dotted', bodyShape));
          if (part.edges !== false) {
            const near = P([c[0] + half[0], c[1] + half[1], c[2] + half[2]]);
            [5, 1, 3].forEach((idx, i) => items.push(item(`${name}-edge-${i + 1}`, 'dotted', { kind: 'line', a: near, b: outPts[idx] })));
          }
        } else if (look === 'glass') {
          // A see-through block: ink outline and near edges, the three hidden edges dotted, no face.
          const far = P([c[0] - half[0], c[1] - half[1], c[2] - half[2]]);
          const near = P([c[0] + half[0], c[1] + half[1], c[2] + half[2]]);
          items.push(item(`${name}-body`, 'ink', bodyShape));
          [5, 1, 3].forEach((idx, i) => items.push(item(`${name}-edge-${i + 1}`, 'ink', { kind: 'line', a: near, b: outPts[idx] })));
          [0, 2, 4].forEach((idx, i) => items.push(item(`${name}-edge-${i + 4}`, 'dotted', { kind: 'line', a: far, b: outPts[idx] })));
          items.forEach((x, i) => items.slice(i + 1).forEach((y) => allow.push([x.name, y.name])));
        } else if (look === 'wire') {
          // All six inner edges: three from the far corner, three from the near corner (same screen point).
          const far = P([c[0] - half[0], c[1] - half[1], c[2] - half[2]]);
          const near = P([c[0] + half[0], c[1] + half[1], c[2] + half[2]]);
          items.push(item(`${name}-body`, 'pale', bodyShape));
          [0, 2, 4].forEach((idx, i) => items.push(item(`${name}-edge-${i + 1}`, 'pale', { kind: 'line', a: far, b: outPts[idx] })));
          [1, 3, 5].forEach((idx, i) => items.push(item(`${name}-edge-${i + 4}`, 'pale', { kind: 'line', a: near, b: outPts[idx] })));
          // In a box with two equal sides a near edge falls on a hidden edge: the projection does that, so the
          // box's own items may run along each other.
          items.forEach((x, i) => items.slice(i + 1).forEach((y) => allow.push([x.name, y.name])));
        } else {
          const near = P([c[0] + half[0], c[1] + half[1], c[2] + half[2]]);
          items.push(item(`${name}-body`, 'face', bodyShape));
          [5, 1, 3].forEach((idx, i) => items.push(item(`${name}-edge-${i + 1}`, 'ink', { kind: 'line', a: near, b: outPts[idx] })));
        }
        break;
      }
      case 'plane': {
        const [w, d] = pair(required('size'), 'size').map((n) => positive(n, 'size'));
        const look = oneOf('look', ['solid', 'wire', 'ghost'], 'solid');
        const c = at();
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [c[0] + (sx * w) / 2, c[1] + (sy * d) / 2, c[2]]);
        anchor('centre', c);
        corners.forEach((p, i) => anchor(`c${i + 1}`, p));
        items.push(item(name, look === 'ghost' ? 'dotted' : look === 'wire' ? 'pale' : 'face', { kind: 'poly', pts: corners.map(P), closed: true }));
        break;
      }
      case 'gate': {
        const [w, h] = pair(required('size'), 'size').map((n) => positive(n, 'size'));
        const [ow, oh] = pair(required('opening'), 'opening').map((n) => positive(n, 'opening'));
        if (ow >= w || oh >= h) throw fail('opening must be smaller than size in both directions');
        const drop = part.drop === undefined ? 0 : number(part.drop, 'drop');
        const room = (h - oh) / 2;
        if (Math.abs(drop) >= room) {
          throw fail(`drop must keep the opening inside the gate: |drop| must be less than (size[1] - opening[1]) / 2 = ${+room.toFixed(4)}`);
        }
        const alongY = oneOf('axis', ['x', 'y'], 'x') === 'y';
        const c = at();
        const ring = (cz, rw, rh) =>
          [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, sz]) => {
            const across = (alongY ? c[0] : c[1]) + (s * rw) / 2;
            const z = cz + (sz * rh) / 2;
            return alongY ? [across, c[1], z] : [c[0], across, z];
          });
        const [outer, hole] = [ring(c[2], w, h), ring(c[2] - drop, ow, oh)];
        anchor('centre', c);
        anchor('opening', [c[0], c[1], c[2] - drop]);
        outer.forEach((p, i) => anchor(`c${i + 1}`, p));
        hole.forEach((p, i) => anchor(`h${i + 1}`, p));
        items.push(item(name, 'face', { kind: 'rings', rings: [outer.map(P), hole.map(P)] }));
        break;
      }
      case 'ring': {
        const r = positive(required('r'), 'r');
        const normal = oneOf('normal', ['z', 'x', 'y'], 'z');
        const role = oneOf('role', ['ink', 'pale', 'dotted'], 'ink');
        const c = at();
        const pts = [];
        for (let deg = 0; deg < 360; deg += RING_STEP_DEG) {
          const a = (deg * Math.PI) / 180;
          const u = r * Math.cos(a);
          const v = r * Math.sin(a);
          pts.push(P(normal === 'z' ? [c[0] + u, c[1] + v, c[2]] : normal === 'x' ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1], c[2] + v]));
        }
        anchor('centre', c);
        items.push(item(name, role, { kind: 'curve', pts, closed: true }));
        break;
      }
      case 'line': {
        const raw = required('pts');
        checkPointCount(raw, fail);
        const given = raw.map((p) => point(p, 'pts'));
        given.forEach((p, i) => anchor(`p${i + 1}`, p));
        const pts = given.map(P);
        if (pts.length === 2) checkApart(pts[0], pts[1], fail, 'the two points of pts are the same point');
        const role = oneOf('role', ['ink', 'pale', 'dotted'], 'ink');
        const closed = part.closed === undefined ? false : part.closed;
        if (typeof closed !== 'boolean') throw fail('closed must be true or false');
        items.push(item(name, role, pts.length === 2 && !closed ? { kind: 'line', a: pts[0], b: pts[1] } : { kind: 'poly', pts, closed }));
        break;
      }
      case 'link': {
        const a = P(point(required('from'), 'from'));
        const b = P(point(required('to'), 'to'));
        checkApart(a, b, fail);
        items.push(item(name, 'dotted', { kind: 'line', a, b }));
        break;
      }
      case 'axis': {
        const from = point(required('from'), 'from');
        const to = point(required('to'), 'to');
        const [a, b] = [P(from), P(to)];
        checkApart(a, b, fail);
        anchor('end-1', from);
        anchor('end-2', to);
        items.push(item(name, 'dotted', { kind: 'line', a, b }));
        items.push(item(`${name}-end-1`, 'grid', { kind: 'dot', c: a }));
        items.push(item(`${name}-end-2`, 'grid', { kind: 'dot', c: b }));
        break;
      }
      case 'marker': {
        const p = point(required('at'), 'at');
        const type = oneOf('type', ['source', 'target', 'grid'], undefined);
        anchor('at', p);
        items.push(item(name, type, { kind: 'dot', c: P(p) }));
        break;
      }
    }
    claimItemNames(owners, items, name, where);
    middle.push(...items);
    done.add(name);
  });

  const points = Object.entries(anchors).map(([label, p]) => [label, iso(p)]);
  const pointOf = (ref) => {
    if (!Object.hasOwn(anchors, ref)) throw new Error(`"${ref}" is not an anchor of this scene`);
    return iso(anchors[ref]);
  };
  return { items: [...back, ...middle, ...front], allow, anchors, points, owners, pointOf, names: Object.keys(anchors) };
}
