import { NAMES, openPart, resolveRef, claimItemNames, checks, checkPointCount, checkApart } from './common.mjs';
import { curveSamples } from '../kit/svg.mjs';

/** Every kind this space accepts, with the options it accepts (`name` included). */
export const PARTS = {
  ring: ['name', 'at', 'r', 'turn', 'role'],
  lobe: ['name', 'at', 'length', 'width', 'turn', 'role'],
  curve: ['name', 'pts', 'closed', 'role'],
  line: ['name', 'pts', 'closed', 'role'],
  link: ['name', 'from', 'to'],
  axis: ['name', 'from', 'to'],
  marker: ['name', 'at', 'type'],
};

const LAYER = 'figure';
const LOBE_STEP_DEG = 3;
const STROKES = ['ink', 'pale', 'dotted'];

/** Turn a vector clockwise on screen (the y axis points down) by `deg` degrees. */
function turned(x, y, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

/**
 * Expand a flat scene's parts into drawable items, allowed coincidences (none here), named anchors and their
 * frame points ([label, { x, y }], in part order; flat anchors already are frame points), and `owners`: item name ->
 * the name of the part that drew it.
 */
export function expandFlat(scene) {
  const id = scene?.id;
  const parts = Array.isArray(scene?.parts) ? scene.parts : [];
  const anchors = {};
  const rings = {};
  const done = new Set();
  const owners = new Map();
  const items = [];
  const counts = {};

  parts.forEach((part, index) => {
    const { name, where, fail } = openPart(part, index, { id, table: PARTS, names: NAMES.plain, done, counts });

    const { positive, required, optional, pair, oneOf } = checks(part, fail);
    const point = (value, what) => {
      if (typeof value === 'string') return resolveRef(value, what, { done, anchors, fail });
      const [x, y] = pair(value, what);
      return { x, y };
    };
    const points = () => {
      const raw = required('pts');
      checkPointCount(raw, fail);
      return raw.map((p) => point(p, 'pts'));
    };
    const closedFlag = () => {
      const closed = part.closed === undefined ? false : part.closed;
      if (typeof closed !== 'boolean') throw fail('closed must be true or false');
      return closed;
    };
    const anchor = (suffix, p) => {
      anchors[`${name}.${suffix}`] = p;
    };
    const item = (itemName, role, shape) => ({ name: itemName, role, layer: LAYER, shape });

    const own = [];
    switch (part.kind) {
      case 'ring': {
        const c = point(required('at'), 'at');
        const raw = required('r');
        const [rx, ry] = Array.isArray(raw)
          ? pair(raw, 'r').map((n) => positive(n, 'r'))
          : [positive(raw, 'r'), positive(raw, 'r')];
        const turn = optional('turn', 0);
        const role = oneOf('role', [...STROKES, 'face'], 'ink');
        const at = (dx, dy) => {
          const v = turned(dx, dy, turn);
          return { x: c.x + v.x, y: c.y + v.y };
        };
        anchor('centre', c);
        anchor('top', at(0, -ry));
        anchor('bottom', at(0, ry));
        anchor('left', at(-rx, 0));
        anchor('right', at(rx, 0));
        rings[name] = (deg) => {
          const a = (deg * Math.PI) / 180;
          return at(rx * Math.cos(a), -ry * Math.sin(a));
        };
        own.push(item(name, role, { kind: 'ellipse', c, rx, ry, turn }));
        break;
      }
      case 'lobe': {
        const c = point(required('at'), 'at');
        const length = positive(required('length'), 'length');
        const width = positive(required('width'), 'width');
        const turn = optional('turn', 0);
        const role = oneOf('role', STROKES, 'ink');
        const place = (x, y) => {
          const v = turned(x, y, turn);
          return { x: c.x + v.x, y: c.y + v.y };
        };
        const pts = [];
        for (let deg = 0; deg <= 180; deg += LOBE_STEP_DEG) {
          const t = (deg * Math.PI) / 180;
          pts.push(place((width / 2) * Math.sin(2 * t), -length * Math.sin(t)));
        }
        // Both ends are exactly `at`: an open curve then gives a clean corner at the base.
        pts[0] = { ...c };
        pts[pts.length - 1] = { ...c };
        anchor('tip', place(0, -length));
        anchor('base', c);
        own.push(item(name, role, { kind: 'curve', pts, closed: false }));
        break;
      }
      case 'curve': {
        // The samples of the curve the SVG draws, so the rules measure what is drawn.
        const closed = closedFlag();
        const pts = curveSamples(points(), closed);
        own.push(item(name, oneOf('role', STROKES, 'ink'), { kind: 'curve', pts, closed }));
        break;
      }
      case 'line': {
        const pts = points();
        pts.forEach((p, i) => anchor(`p${i + 1}`, p));
        const role = oneOf('role', STROKES, 'ink');
        const closed = closedFlag();
        if (pts.length === 2) checkApart(pts[0], pts[1], fail, 'the two points of pts are the same point');
        own.push(item(name, role, pts.length === 2 && !closed ? { kind: 'line', a: pts[0], b: pts[1] } : { kind: 'poly', pts, closed }));
        break;
      }
      case 'link': {
        const a = point(required('from'), 'from');
        const b = point(required('to'), 'to');
        checkApart(a, b, fail);
        own.push(item(name, 'dotted', { kind: 'line', a, b }));
        break;
      }
      case 'axis': {
        const a = point(required('from'), 'from');
        const b = point(required('to'), 'to');
        checkApart(a, b, fail);
        anchor('end-1', a);
        anchor('end-2', b);
        own.push(item(name, 'dotted', { kind: 'line', a, b }));
        own.push(item(`${name}-end-1`, 'grid', { kind: 'dot', c: a }));
        own.push(item(`${name}-end-2`, 'grid', { kind: 'dot', c: b }));
        break;
      }
      case 'marker': {
        const c = point(required('at'), 'at');
        const type = oneOf('type', ['source', 'target', 'grid'], undefined);
        anchor('at', c);
        own.push(item(name, type, { kind: 'dot', c }));
        break;
      }
    }
    claimItemNames(owners, own, name, where);
    items.push(...own);
    done.add(name);
  });

  // Besides its anchors, a ring names any point of its outline as "ring@deg": degrees counter-clockwise from its right end.
  const pointOf = (ref) => {
    const m = /^([^@]+)@(-?\d+(?:\.\d+)?)$/.exec(ref);
    if (m && Object.hasOwn(rings, m[1])) return rings[m[1]](Number(m[2]));
    if (!Object.hasOwn(anchors, ref)) throw new Error(`"${ref}" is not an anchor of this scene`);
    return anchors[ref];
  };
  return { items, allow: [], anchors, points: Object.entries(anchors), owners, pointOf, names: Object.keys(anchors) };
}
