import {
  CANON, project, ballAt, gridFrame, direction, onBall, facing, hidden, silhouette, arcs,
  add, mul, dot, cross, unit, sub,
} from '../kit/globe.mjs';
import { NAMES, openPart, parseRef, claimItemNames, checks, checkApart } from './common.mjs';

/** Every kind this space accepts, with the options it accepts (`name` included). */
export const PARTS = {
  globe: ['name', 'at', 'r', 'lines', 'turn', 'lats', 'step', 'count'],
  orbit: ['name', 'on', 'r', 'through', 'turn'],
  parallel: ['name', 'on', 'lat', 'role'],
  link: ['name', 'from', 'to', 'bow'],
  marker: ['name', 'at', 'type'],
  note: ['name', 'at', 'lines', 'top', 'side'],
};

/** Latitudes and great-circle meridians of each line density. */
const DENSITY = {
  open: { lats: [-34, 0, 34], count: 3, step: 60 },
  fine: { lats: [-52, -25, 0, 25, 52], count: 4, step: 45 },
};
const LINE_FACING = 0.08;
const DOT_FACING = 0.012;
const STEP_DEG = 3;
const ORBIT_R = 1.14;
const LINK_SAMPLES = 49;
/** The most meridians a reference globe may ask for with `count`. */
const MAX_COUNT = 12;
const NOTE = { top: 75.6, first: 5.7, leading: 9.66, left: [-87.5, -39.5], right: [12, 60] };

const rad = (deg) => (deg * Math.PI) / 180;
const GLOBE_REF = /^([^.\s@]+)@([^,]+),([^,]+)(?:,([^,]+))?$/;

/** Evenly spaced samples of the circle about `c` spanned by the unit vectors a and b, radius r. */
function circle(c, a, b, r) {
  const pts = [];
  for (let deg = 0; deg < 360; deg += STEP_DEG) {
    const t = rad(deg);
    pts.push(add(c, add(mul(a, r * Math.cos(t)), mul(b, r * Math.sin(t)))));
  }
  return pts;
}

/** Cubic Bezier from a to b that bows up the frame by `bow` times the distance. */
function bowed(a, b, bow) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy);
  let p = { x: dy / L, y: -dx / L };
  if (p.y > 0 || (p.y === 0 && p.x > 0)) p = { x: -p.x, y: -p.y };
  const c1 = { x: a.x + 0.358 * dx + 0.019 * bow * L * p.x, y: a.y + 0.358 * dy + 0.019 * bow * L * p.y };
  const c2 = { x: a.x + 0.701 * dx + bow * L * p.x, y: a.y + 0.701 * dy + bow * L * p.y };
  const pts = [];
  for (let k = 0; k < LINK_SAMPLES; k++) {
    const t = k / (LINK_SAMPLES - 1);
    const s = 1 - t;
    const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    pts.push({ x: w[0] * a.x + w[1] * c1.x + w[2] * c2.x + w[3] * b.x, y: w[0] * a.y + w[1] * c1.y + w[2] * c2.y + w[3] * b.y });
  }
  return pts;
}

/** The visible runs of the circle at latitude `lat` on the ball centred on `c`: where it faces the camera, like the grid. */
function latitudeRuns(view, g, c, lat) {
  const cl = add(c, mul(g.n, Math.sin(rad(lat))));
  return arcs(view, circle(cl, g.e1, g.e2, Math.cos(rad(lat))), (P) => facing(c, P) > LINE_FACING);
}

/**
 * Expand a globe scene's parts into drawable items, allowed coincidences, named anchors and the frame points
 * --points prints ([label, { x, y }], in part order): each globe's centre, each marker under its name, and each
 * link end given as a globe point under `<link>.from` / `<link>.to`. `owners` maps each item name to its part's name.
 */
export function expandGlobe(scene) {
  const id = scene?.id;
  // a scene may turn the grid (`pose`); the camera, and so every outline, stays where it is
  const view = scene?.view ?? (scene?.pose ? { ...CANON, roll: scene.pose.roll ?? CANON.roll, tilt: scene.pose.tilt ?? CANON.tilt } : CANON);
  const g = gridFrame(view.roll, view.tilt);
  const parts = Array.isArray(scene?.parts) ? scene.parts : [];
  const anchors = {};
  const points = [];
  const globes = new Map();
  const done = new Set();
  const owners = new Map();
  const items = [];
  const allow = [];
  const counts = {};

  parts.forEach((part, index) => {
    const { name, where, fail } = openPart(part, index, { id, table: PARTS, names: NAMES.globe, done, counts });

    const { number, positive, required, optional, pair, oneOf } = checks(part, fail);
    const globe = (ref, what) => {
      if (!done.has(ref)) throw fail(`${what}: part "${ref}" is not defined before this part`);
      const found = globes.get(ref);
      if (!found) throw fail(`${what}: part "${ref}" is not a globe`);
      return found;
    };
    /** A frame point: [x, y], "a.centre" or "m.at", "a@lat,lon" (front surface) or "a@lat,lon,radius" (in sight). */
    const point = (value, what) => {
      if (typeof value === 'string') {
        const m = GLOBE_REF.exec(value);
        if (m) {
          const [lat, lon, radius] = [m[2], m[3], m[4] ?? '1'].map(Number);
          if (![lat, lon, radius].every(Number.isFinite)) throw fail(`${what}: "${value}" is not a point`);
          if (radius < 1) throw fail(`${what}: "${value}" lies inside globe ${m[1]} (radius must be at least 1)`);
          const { c } = globe(m[1], what);
          const P = onBall(c, g, lat, lon, radius);
          const away = m[4] === undefined ? facing(c, P) <= 0 : hidden(c, P);
          if (away) throw fail(`${what}: "${value}" is on the far side of globe ${m[1]}`);
          return project(view, P);
        }
        const ref = parseRef(value);
        if (!ref) throw fail(`${what}: "${value}" is not a point, a "globe.centre" or a "globe@lat,lon[,radius]" reference`);
        if (!done.has(ref.part)) throw fail(`${what}: part "${ref.part}" is not defined before this part`);
        const found = anchors[`${ref.part}.${ref.anchor}`];
        if (!found) throw fail(`${what}: part "${ref.part}" has no anchor "${ref.anchor}"`);
        return found;
      }
      const [x, y] = pair(value, what);
      return { x, y };
    };
    const item = (itemName, role, layer, shape) => ({ name: itemName, role, layer, shape });

    const own = [];
    switch (part.kind) {
      case 'globe': {
        const at = point(required('at'), 'at');
        const r = positive(required('r'), 'r');
        const lines = oneOf('lines', ['open', 'fine', 'none'], 'open');
        const turn = optional('turn', 0);
        const c = ballAt(view, [at.x, at.y], r);
        const face = `${name}-face`;
        globes.set(name, { c, face });
        anchors[`${name}.centre`] = { x: at.x, y: at.y };
        points.push([`${name}.centre`, anchors[`${name}.centre`]]);
        // the four points where the outline is widest and tallest: what a construction line is tangent to
        anchors[`${name}.top`] = { x: at.x, y: at.y - r };
        anchors[`${name}.bottom`] = { x: at.x, y: at.y + r };
        anchors[`${name}.left`] = { x: at.x - r, y: at.y };
        anchors[`${name}.right`] = { x: at.x + r, y: at.y };
        // The outline at 45 degrees, and the corners of the square that holds it: where a draughtsman measures a circle.
        const k = r * Math.SQRT1_2;
        anchors[`${name}.ne`] = { x: at.x + k, y: at.y - k };
        anchors[`${name}.se`] = { x: at.x + k, y: at.y + k };
        anchors[`${name}.sw`] = { x: at.x - k, y: at.y + k };
        anchors[`${name}.nw`] = { x: at.x - k, y: at.y - k };
        anchors[`${name}.q1`] = { x: at.x - r, y: at.y - r };
        anchors[`${name}.q2`] = { x: at.x + r, y: at.y - r };
        anchors[`${name}.q3`] = { x: at.x + r, y: at.y + r };
        anchors[`${name}.q4`] = { x: at.x - r, y: at.y + r };
        for (const k2 of ['top', 'bottom', 'left', 'right', 'ne', 'se', 'sw', 'nw', 'q1', 'q2', 'q3', 'q4']) points.push([`${name}.${k2}`, anchors[`${name}.${k2}`]]);
        own.push(item(face, 'face', 'spheres', { kind: 'curve', pts: silhouette(view, c, 360 / STEP_DEG), closed: true }));
        if (lines === 'none') break;

        const density = DENSITY[lines];
        const lats = part.lats === undefined ? density.lats : part.lats;
        if (!Array.isArray(lats) || lats.length === 0) throw fail('lats must be a non-empty list of numbers');
        lats.forEach((la) => number(la, 'lats'));
        const step = optional('step', density.step);
        const count = part.count === undefined ? density.count : part.count;
        if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw fail(`count must be a whole number from 1 to ${MAX_COUNT}`);
        const lons = Array.from({ length: count }, (_, k) => turn + (k - (count - 1) / 2) * step);
        const front = (P) => facing(c, P) > LINE_FACING;
        const lineItems = [];
        const drawn = (base, runs) => {
          runs.forEach((run, i) => {
            lineItems.push(item(i === 0 ? base : `${base}-${i + 1}`, 'pale', 'grid', { kind: 'curve', pts: run.pts, closed: run.closed }));
          });
        };
        lats.forEach((la, k) => drawn(`${name}-lat-${k + 1}`, latitudeRuns(view, g, c, la)));
        lons.forEach((lo, k) => drawn(`${name}-mer-${k + 1}`, arcs(view, circle(c, direction(g, 0, lo), g.n, 1), front)));
        own.push(...lineItems);
        // Grid dots: each latitude against the fan longitudes themselves; the +180 halves get none.
        lats.forEach((la, i) => {
          lons.forEach((lo, j) => {
            const P = onBall(c, g, la, lo);
            if (facing(c, P) >= DOT_FACING) own.push(item(`${name}-dot-${i + 1}-${j + 1}`, 'grid', 'grid', { kind: 'dot', c: project(view, P) }));
          });
        });
        for (const it of lineItems) allow.push([it.name, face]);
        break;
      }
      case 'orbit': {
        const { c } = globe(required('on'), 'on');
        const r = part.r === undefined ? ORBIT_R : positive(part.r, 'r');
        const [lat, lon] = pair(required('through'), 'through');
        const turn = rad(optional('turn', 0));
        const d = direction(g, lat, lon);
        const north = sub(g.n, mul(d, dot(g.n, d)));
        if (Math.sqrt(dot(north, north)) < 1e-9) throw fail('through must not be a pole');
        const u = unit(north);
        const v = cross(d, u);
        const m = add(mul(u, Math.cos(turn)), mul(v, Math.sin(turn)));
        const pts3 = circle(c, d, unit(cross(m, d)), r);
        const runs = (base, role, keep) =>
          arcs(view, pts3, keep).forEach((run, i) => {
            own.push(item(i === 0 ? base : `${base}-${i + 1}`, role, 'orbits', { kind: 'curve', pts: run.pts, closed: run.closed }));
          });
        runs(`${name}-front`, 'pale', (P) => !hidden(c, P));
        runs(`${name}-back`, 'dotted', (P) => hidden(c, P));
        break;
      }
      case 'parallel': {
        const on = required('on');
        const { c, face } = globe(on, 'on');
        const lat = number(required('lat'), 'lat');
        if (lat <= -90 || lat >= 90) throw fail('lat must be strictly between -90 and 90');
        const role = oneOf('role', ['ink', 'pale', 'dotted'], 'ink');
        const runs = latitudeRuns(view, g, c, lat);
        if (runs.length === 0) throw fail(`lat ${lat} is on the far side of globe ${on}`);
        runs.forEach((run, i) => {
          const it = item(i === 0 ? name : `${name}-${i + 1}`, role, 'parallels', { kind: 'curve', pts: run.pts, closed: run.closed });
          own.push(it);
          allow.push([it.name, face]);
        });
        break;
      }
      case 'link': {
        const a = point(required('from'), 'from');
        const b = point(required('to'), 'to');
        const onGlobe = (end) => typeof part[end] === 'string' && GLOBE_REF.test(part[end]);
        if (onGlobe('from')) points.push([`${name}.from`, a]);
        if (onGlobe('to')) points.push([`${name}.to`, b]);
        checkApart(a, b, fail);
        const bow = optional('bow', 0);
        const shape = bow === 0
          ? { kind: 'line', a, b }
          : { kind: 'curve', pts: bowed(a, b, bow), closed: false };
        own.push(item(name, 'dotted', 'links', shape));
        break;
      }
      case 'marker': {
        const c = point(required('at'), 'at');
        const type = oneOf('type', ['source', 'target', 'grid'], undefined);
        anchors[`${name}.at`] = c;
        points.push([name, c]);
        own.push(item(name, type, 'markers', { kind: 'dot', c }));
        break;
      }
      case 'note': {
        const at = point(required('at'), 'at');
        const rows = required('lines');
        if (!Array.isArray(rows) || rows.length < 1 || rows.length > 3) throw fail('lines must hold 1 to 3 [label, value] pairs');
        for (const row of rows) {
          if (!Array.isArray(row) || row.length !== 2 || !row.every((s) => typeof s === 'string')) {
            throw fail('each of lines must be [label, value] with two strings');
          }
        }
        const top = optional('top', NOTE.top);
        const [labelDx, valueDx] = NOTE[oneOf('side', ['left', 'right'], 'left')];
        own.push(item(`${name}-leader`, 'pale', 'note', { kind: 'line', a: { x: at.x, y: top }, b: at }));
        rows.forEach(([label, value], k) => {
          const y = top + NOTE.first + NOTE.leading * k;
          own.push(item(`${name}-label-${k + 1}`, 'label', 'note', { kind: 'text', at: { x: at.x + labelDx, y }, text: label }));
          own.push(item(`${name}-value-${k + 1}`, 'value', 'note', { kind: 'text', at: { x: at.x + valueDx, y }, text: value }));
        });
        break;
      }
    }
    claimItemNames(owners, own, name, where);
    items.push(...own);
    done.add(name);
  });

  /** The frame point a sketch reference names: an anchor, or a point on a globe ("a@lat,lon" or "a@lat,lon,radius"). */
  const pointOf = (ref) => {
    const m = GLOBE_REF.exec(ref);
    if (m) {
      const [lat, lon, radius] = [m[2], m[3], m[4] ?? '1'].map(Number);
      const found = globes.get(m[1]);
      if (!found) throw new Error(`"${m[1]}" is not a globe of this scene`);
      if (![lat, lon, radius].every(Number.isFinite) || radius < 1) throw new Error(`"${ref}" is not a point`);
      const P = onBall(found.c, g, lat, lon, radius);
      if (m[4] === undefined ? facing(found.c, P) <= 0 : hidden(found.c, P)) throw new Error(`"${ref}" is on the far side of globe ${m[1]}`);
      return project(view, P);
    }
    if (!Object.hasOwn(anchors, ref)) throw new Error(`"${ref}" is not an anchor of this scene`);
    return anchors[ref];
  };
  return { items, allow, anchors, points, owners, pointOf, names: Object.keys(anchors) };
}
