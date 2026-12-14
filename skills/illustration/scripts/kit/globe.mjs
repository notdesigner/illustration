/** Perspective view of unit balls.
 *  World: x right, y up, z toward the viewer. The camera sits at the origin and looks along -z.
 *  Vectors are [x, y, z]; frame points are { x, y }. A view is { origin: [x, y], focal, roll, tilt }. */
export const CANON = { origin: [230, 263.5], focal: 836, roll: 18, tilt: 16 };

const rad = (deg) => (deg * Math.PI) / 180;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a)));

/** Frame point of the world point P. */
export function project(view, P) {
  const f = view.focal;
  return { x: view.origin[0] + (f * P[0]) / -P[2], y: view.origin[1] - (f * P[1]) / -P[2] };
}

/** Centre of the unit ball whose outline is centred on the frame point `at` = [x, y] and reaches `r` either way along the line from the view origin. */
export function ballAt(view, at, r) {
  const f = view.focal;
  let ex = at[0] - view.origin[0];
  let ey = at[1] - view.origin[1];
  const rho = Math.hypot(ex, ey);
  if (rho === 0) {
    ex = 1;
    ey = 0;
  } else {
    ex /= rho;
    ey /= rho;
  }
  const hi = Math.atan((rho + r) / f);
  const lo = Math.atan((rho - r) / f);
  const theta = (hi + lo) / 2;
  const D = 1 / Math.sin((hi - lo) / 2);
  return [D * Math.sin(theta) * ex, -D * Math.sin(theta) * ey, -D * Math.cos(theta)];
}

/** The ball's north `n` (tilted by roll and tilt) and two unit vectors `e1`, `e2` spanning its equator. */
export function gridFrame(rollDeg, tiltDeg) {
  const roll = rad(rollDeg);
  const tilt = rad(tiltDeg);
  const n = [Math.sin(roll) * Math.cos(tilt), Math.cos(roll) * Math.cos(tilt), Math.sin(tilt)];
  const e1 = unit(sub([0, 0, 1], mul(n, n[2])));
  return { n, e1, e2: cross(n, e1) };
}

/** Unit direction of latitude `latDeg`, longitude `lonDeg` in the grid frame `g`. */
export function direction(g, latDeg, lonDeg) {
  const la = rad(latDeg);
  const lo = rad(lonDeg);
  return add(mul(g.n, Math.sin(la)), add(mul(g.e1, Math.cos(la) * Math.cos(lo)), mul(g.e2, Math.cos(la) * Math.sin(lo))));
}

/** The point at latitude, longitude and `radius` ball radii from the centre `c`. */
export function onBall(c, g, latDeg, lonDeg, radius = 1) {
  return add(c, mul(direction(g, latDeg, lonDeg), radius));
}

/** Cosine between the outward direction at P (from the centre c) and the direction from P to the camera. */
export function facing(c, P) {
  return dot(unit(sub(P, c)), unit(mul(P, -1)));
}

/** True when the unit ball centred on `c` blocks the camera's view of P. */
export function hidden(c, P) {
  const a = dot(P, P);
  const b = -2 * dot(P, c);
  const k = dot(c, c) - 1;
  const disc = b * b - 4 * a * k;
  if (disc <= 0) return false;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t > 0 && t < 1 - 1e-9;
}

/** The ball's closed outline: the circle where the lines of sight touch it, sampled `n` times. */
export function silhouette(view, c, n = 120) {
  const D2 = dot(c, c);
  const centre = mul(c, 1 - 1 / D2);
  const r = Math.sqrt(1 - 1 / D2);
  const w = unit(c);
  const a = unit(cross(w, [0, 1, 0]));
  const b = cross(w, a);
  const pts = [];
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    pts.push(project(view, add(centre, add(mul(a, r * Math.cos(t)), mul(b, r * Math.sin(t))))));
  }
  return pts;
}

const BISECT_STEPS = 30;

/** The point a fraction `s` of the way from A to B along the circle about `m` (A and B equally far from m). */
function along(m, A, B, s) {
  const a = sub(A, m);
  const b = sub(B, m);
  const phi = Math.acos(Math.max(-1, Math.min(1, dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)))));
  if (phi < 1e-12) return A;
  const k = 1 / Math.sin(phi);
  return add(m, add(mul(a, Math.sin((1 - s) * phi) * k), mul(b, Math.sin(s * phi) * k)));
}

/** Where `keep` changes between the kept sample `inside` and the dropped sample `outside`. */
function boundary(m, inside, outside, keep) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < BISECT_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (keep(along(m, inside, outside, mid))) lo = mid;
    else hi = mid;
  }
  return along(m, inside, outside, lo);
}

/**
 * The kept runs of a closed circle given by evenly spaced samples `pts3`, projected to the frame.
 * A circle kept everywhere is one closed run; otherwise each run is open and its ends are found by
 * bisection along the circle.
 */
export function arcs(view, pts3, keep) {
  const n = pts3.length;
  const kept = pts3.map((P) => keep(P));
  if (kept.every(Boolean)) return [{ pts: pts3.map((P) => project(view, P)), closed: true }];
  if (!kept.some(Boolean)) return [];
  const m = mul(pts3.reduce((s, P) => add(s, P), [0, 0, 0]), 1 / n);
  const start = kept.findIndex((k, i) => k && !kept[(i - 1 + n) % n]);
  const runs = [];
  let run = null;
  for (let step = 0; step < n; step++) {
    const i = (start + step) % n;
    const prev = (i - 1 + n) % n;
    const next = (i + 1) % n;
    if (!kept[i]) continue;
    if (!kept[prev]) run = [boundary(m, pts3[i], pts3[prev], keep)];
    run.push(pts3[i]);
    if (!kept[next]) {
      run.push(boundary(m, pts3[i], pts3[next], keep));
      runs.push({ pts: run.map((P) => project(view, P)), closed: false });
    }
  }
  return runs;
}
