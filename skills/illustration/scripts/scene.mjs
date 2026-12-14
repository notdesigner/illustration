import { expandIso } from './spaces/iso.mjs';
import { expandGlobe } from './spaces/globe.mjs';
import { expandFlat } from './spaces/flat.mjs';
import { SceneError } from './spaces/common.mjs';
import { sketchItems } from './kit/sketch.mjs';

const EXPANDERS = { iso: expandIso, globe: expandGlobe, flat: expandFlat };

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const label = (scene) => `scene ${isObject(scene) && scene.id !== undefined ? scene.id : '?'}`;

/** The reason a scene cannot be expanded at all (not an object, unknown space, no parts), or null. */
function shapeProblem(scene) {
  if (!isObject(scene)) return 'scene must be an object';
  if (!Object.hasOwn(EXPANDERS, scene.space)) {
    return `unknown space ${JSON.stringify(scene.space)} (known: ${Object.keys(EXPANDERS).join(', ')})`;
  }
  if (!Array.isArray(scene.parts) || scene.parts.length === 0) return 'parts must be a non-empty array';
  return null;
}

/** Every key a set file may carry. */
const SET_KEYS = ['title', 'text', 'siblings', 'read', 'scenes'];

/**
 * Read the text of a set file. Returns { set, errors, fatal }; errors holds every problem found in the file's
 * shape (never throws). `fatal` is true when the file is not a JSON object at all: then `errors` is that one
 * problem and nothing else is worth reporting. `set` is { title, text?, siblings, read, scenes }.
 */
export function parseSet(text) {
  const errors = [];
  const empty = { title: '', siblings: [], read: [], scenes: [] };
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { set: empty, errors: [`set: not valid JSON (${e.message})`], fatal: true };
  }
  if (!isObject(data)) return { set: empty, errors: ['set: the file must hold a JSON object'], fatal: true };
  for (const key of Object.keys(data)) {
    if (!SET_KEYS.includes(key)) errors.push(`set: unknown key "${key}" (allowed: ${SET_KEYS.join(', ')})`);
  }
  if (data.text !== undefined && typeof data.text !== 'string') errors.push('set: text must be a string');
  const list = (key) => {
    if (data[key] === undefined) return [];
    if (!Array.isArray(data[key])) {
      errors.push(`set: ${key} must be an array`);
      return [];
    }
    return data[key];
  };
  let scenes = [];
  if (!Array.isArray(data.scenes)) errors.push('set: scenes must be an array');
  else scenes = data.scenes;
  scenes.forEach((scene, i) => {
    const problem = shapeProblem(scene);
    if (problem) errors.push(`${isObject(scene) ? label(scene) : `scene #${i + 1}`}: ${problem}`);
  });
  const set = { title: data.title, siblings: list('siblings'), read: list('read'), scenes };
  if (data.text !== undefined) set.text = data.text;
  return { set, errors, fatal: false };
}

/**
 * Expand one scene in its space: { items, allow, anchors, points, owners }. `points` lists the frame position of
 * each named point, [label, { x, y }] in part order (what --points prints); `owners` maps each item name to the name
 * of the part that drew it. A scene with a `sketch` gets its construction lines behind the figure and its dots and
 * numbers on top, each item marked `sketch`; with `plain` the sketch is left out. Throws SceneError.
 */
export function expandScene(scene, { plain = false } = {}) {
  const problem = shapeProblem(scene);
  if (problem) throw new SceneError(`${label(scene)}: ${problem}`);
  const out = EXPANDERS[scene.space](scene);
  if (scene.sketch === undefined || plain) return out;
  const { behind, above } = sketchItems(scene, out);
  return { ...out, items: [...behind, ...out.items, ...above] };
}

/** Part kinds and their counts, sorted by kind: "box:2,container:1,gate:2". */
export function signature(scene) {
  const counts = {};
  for (const part of Array.isArray(scene?.parts) ? scene.parts : []) {
    const kind = isObject(part) ? String(part.kind) : 'invalid';
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return Object.keys(counts)
    .sort()
    .map((kind) => `${kind}:${counts[kind]}`)
    .join(',');
}
