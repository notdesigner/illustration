/** Errors a scene author can fix; the message names the scene and the part. */
export class SceneError extends Error {}

/** The part's own name, or `<kind>-<n>` where n counts parts of that kind from 1. `counts` is updated. */
export function partName(part, index, counts) {
  const kind = typeof part?.kind === 'string' ? part.kind : 'part';
  counts[kind] = (counts[kind] ?? 0) + 1;
  if (typeof part?.name === 'string' && part.name !== '') return part.name;
  return typeof part?.kind === 'string' ? `${kind}-${counts[kind]}` : `part-${index + 1}`;
}

/** "name.anchor" -> { part, anchor }; anything else -> null. */
export function parseRef(text) {
  if (typeof text !== 'string') return null;
  const m = /^([^.\s]+)\.([^.\s]+)$/.exec(text);
  return m ? { part: m[1], anchor: m[2] } : null;
}

/** Throw when `part` carries an option that is not in `allowed`; `where` names the scene and part. */
export function onlyKeys(part, allowed, where) {
  for (const key of Object.keys(part)) {
    if (key === 'kind' || allowed.includes(key)) continue;
    throw new SceneError(`${where}: unknown option "${key}" (allowed: ${allowed.join(', ')})`);
  }
}

/**
 * Record the names of `items` (emitted by part `owner`) in `owners`, a Map of item name -> part name.
 * Throws a SceneError naming the item and the part that already uses it; `where` names the scene and part.
 */
export function claimItemNames(owners, items, owner, where) {
  for (const { name } of items) {
    if (owners.has(name)) {
      throw new SceneError(`${where}: item name "${name}" is already used by part "${owners.get(name)}"`);
    }
    owners.set(name, owner);
  }
}

export const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

/**
 * Option checks for one part. `fail(reason)` builds the SceneError that names the scene and the part.
 * Returns { number, positive, required, optional, pair, oneOf }.
 */
export function checks(part, fail) {
  const number = (value, what) => {
    if (!isNum(value)) throw fail(`${what} must be a finite number`);
    return value;
  };
  const positive = (value, what) => {
    if (number(value, what) <= 0) throw fail(`${what} must be a positive number`);
    return value;
  };
  const required = (key) => {
    if (part[key] === undefined) throw fail(`${key} is required`);
    return part[key];
  };
  const optional = (key, fallback) => (part[key] === undefined ? fallback : number(part[key], key));
  const pair = (value, what) => {
    if (!Array.isArray(value) || value.length !== 2) throw fail(`${what} must be [a, b]`);
    return value.map((n) => number(n, what));
  };
  const oneOf = (key, allowed, fallback) => {
    const value = part[key] === undefined ? fallback : part[key];
    if (!allowed.includes(value)) throw fail(`${key} must be one of ${allowed.join(', ')}`);
    return value;
  };
  return { number, positive, required, optional, pair, oneOf };
}

/** Name rules: dots and spaces are reserved by "part.anchor" references; `@` too where globe points use it. */
export const NAMES = {
  plain: { pattern: /^[^.\s]+$/, text: 'dots or spaces' },
  globe: { pattern: /^[^.\s@]+$/, text: 'dots, spaces or @' },
};

/**
 * The checks every part goes through before its own kind is handled: it is an object, its kind is in `table`
 * (a space's PARTS), its options are known, its name is well formed and not taken (`done` holds earlier names).
 * `names` is one of NAMES. Returns { name, where, fail }; `fail(reason)` builds the SceneError.
 */
export function openPart(part, index, { id, table, names, done, counts }) {
  const name = partName(part, index, counts);
  const where = `scene ${id}, part ${index + 1} (${name})`;
  const fail = (reason) => new SceneError(`${where}: ${reason}`);
  if (part === null || typeof part !== 'object' || Array.isArray(part)) throw fail('a part must be an object');
  if (!Object.hasOwn(table, part.kind)) {
    throw fail(`unknown kind ${JSON.stringify(part.kind)} (known: ${Object.keys(table).join(', ')})`);
  }
  onlyKeys(part, table[part.kind], where);
  if (part.name !== undefined && (typeof part.name !== 'string' || !names.pattern.test(part.name))) {
    throw fail(`name must be a non-empty string without ${names.text}`);
  }
  if (done.has(name)) throw fail(`the name "${name}" is already taken by an earlier part`);
  return { name, where, fail };
}

/** The anchor point a "part.anchor" string names; `done` holds earlier part names, `anchors` the known anchors. */
export function resolveRef(value, what, { done, anchors, fail }) {
  const ref = parseRef(value);
  if (!ref) throw fail(`${what}: "${value}" is not a point or a "part.anchor" reference`);
  if (!done.has(ref.part)) throw fail(`${what}: part "${ref.part}" is not defined before this part`);
  const found = anchors[`${ref.part}.${ref.anchor}`];
  if (!found) throw fail(`${what}: part "${ref.part}" has no anchor "${ref.anchor}"`);
  return found;
}

/** The most points a `line` or `curve` may list. */
export const MAX_PTS = 200;

/** Throw unless `raw` is a list of 2 to MAX_PTS points (the points themselves are checked by the space). */
export function checkPointCount(raw, fail) {
  if (!Array.isArray(raw) || raw.length < 2) throw fail('pts must hold at least two points');
  if (raw.length > MAX_PTS) throw fail(`pts must hold at most ${MAX_PTS} points`);
}

/** Throw when the frame points a and b coincide: a stroke between them would draw nothing. */
export function checkApart(a, b, fail, message = 'from and to are the same point') {
  if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-6) throw fail(message);
}
