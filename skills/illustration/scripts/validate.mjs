import { visibleStrokes, visibleShare, dotsUnderFaces } from './kit/occlude.mjs';
import { unexpected } from './kit/overlap.mjs';
import { ellipsePoints } from './kit/geom.mjs';
import { FRAME, STYLE } from './kit/style.mjs';
import { insideBox, grown } from './kit/sketch.mjs';
import { partName, isNum } from './spaces/common.mjs';
import { signature } from './scene.mjs';

const INSIDE = { x: [14, 446], y: [14, 513] };
const SIZE = { min: 253, max: 414 };
const MIN_VISIBLE = 0.35;
const CLEARANCE = { near: 0.5, far: 4 };
const FAMILY = { iso: 'box', globe: 'sphere', flat: 'flat' };
const MAX_SCENES = 12;
const MAX_PARTS = 40;
/** The kinds that are a body. A scene holds at least one (references/verdicts.md, "No charts"). */
export const BODIES = ['box', 'plane', 'gate', 'ring', 'lobe', 'globe'];
/** In a flat scene two curves may touch: share up to this long a run around one point (rings on one tangent point). */
const TOUCH_LEN = 90;
const MAX_ID = 64;
/** Names Windows will not use for a file, whatever the extension. */
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/;
/** Every key a scene may carry. */
const SCENE_KEYS = ['id', 'name', 'title', 'claim', 'relation', 'family', 'space', 'confusable', 'variantOf', 'allow', 'parts', 'reference', 'demo', 'view', 'pose', 'sketch'];
/** How far a globe scene may turn its grid: degrees of roll (the pole leaning sideways) and tilt (toward the viewer). */
export const POSE = { roll: [-60, 60], tilt: [-40, 70] };
/** Estimated width of one character of note text: 0.55 of the type size. */
const CHAR_WIDTH = 0.55 * STYLE.noteSize;
/** Width of a note label's column: the label starts 48 units before its value. */
const NOTE_COLUMN = 48;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string';

/** Whether `view` is { origin: [x, y], focal, roll, tilt } with finite numbers and a positive focal, and nothing else. */
function isView(view) {
  if (!isObject(view)) return false;
  const keys = Object.keys(view).sort().join(',');
  if (keys !== 'focal,origin,roll,tilt') return false;
  const { origin, focal, roll, tilt } = view;
  return Array.isArray(origin) && origin.length === 2 && origin.every(isNum) && isNum(focal) && focal > 0 && isNum(roll) && isNum(tilt);
}

/**
 * The problems that must be found before a scene is expanded, because expanding would fail on them, take long or
 * crash: the part count, the options that belong to references, and the shape of `view` and `allow`. Each message
 * starts with `scene <id>: `. A scene that is not an object yields none (the set reader reports it).
 */
export function checkInput(scene) {
  if (!isObject(scene)) return [];
  const out = [];
  const say = (msg) => out.push(`scene ${scene.id}: ${msg}`);
  const parts = Array.isArray(scene.parts) ? scene.parts : [];
  if (!Array.isArray(scene.parts) || parts.length < 1 || parts.length > MAX_PARTS) say(`parts must hold 1 to ${MAX_PARTS} parts`);
  if (scene.reference !== true) {
    if (scene.view !== undefined) say('view is only allowed in a reference scene');
    if (parts.length <= MAX_PARTS) {
      parts.forEach((part, i) => {
        if (!isObject(part)) return;
        for (const key of ['lats', 'step', 'count', 'edges']) {
          if (part[key] !== undefined) say(`part ${i + 1} (${part.name ?? part.kind}): ${key} is only allowed in a reference scene`);
        }
      });
    }
  } else if (scene.view !== undefined && !isView(scene.view)) {
    say('view must be an object with numbers origin [x, y], focal (positive), roll and tilt');
  }
  if (scene.pose !== undefined) {
    const within = (v, [lo, hi]) => v === undefined || (Number.isFinite(v) && v >= lo && v <= hi);
    const pose = scene.pose;
    if (scene.space !== 'globe') say('pose is only for a globe scene');
    else if (scene.view !== undefined) say('a scene has a view or a pose, not both');
    else if (!isObject(pose) || Object.keys(pose).some((k) => k !== 'roll' && k !== 'tilt') || Object.keys(pose).length === 0
      || !within(pose.roll, POSE.roll) || !within(pose.tilt, POSE.tilt)) {
      say(`pose must be an object with roll (${POSE.roll[0]} to ${POSE.roll[1]}) and/or tilt (${POSE.tilt[0]} to ${POSE.tilt[1]}) in degrees`);
    }
  }
  const pair = (p) => Array.isArray(p) && p.length === 2 && p.every(isText);
  if (scene.allow !== undefined && !(Array.isArray(scene.allow) && scene.allow.every(pair))) say('allow must be a list of [item, item] pairs of names');
  return out;
}

/** The points of a shape that count for the frame and size rules (text is left out). */
function shapePoints(shape) {
  switch (shape.kind) {
    case 'line': return [shape.a, shape.b];
    case 'poly':
    case 'curve': return shape.pts;
    case 'ellipse': return ellipsePoints(shape.c, shape.rx, shape.ry, shape.turn ?? 0);
    case 'rings': return shape.rings.flat();
    case 'dot': return [shape.c];
    default: return [];
  }
}

/** Distance from point p to the segment a-b. */
function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Items of the parts that draw a white face: { part, own: item names, prefix } for the visibility rule. */
function faceParts(scene) {
  const counts = {};
  const out = [];
  scene.parts.forEach((part, index) => {
    const name = partName(part, index, counts);
    if (!isObject(part)) return;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (scene.space === 'iso' && part.kind === 'box' && (part.look ?? 'solid') === 'solid') {
      out.push({ part: name, prefix: `${name}-`, own: (n) => new RegExp(`^${escaped}-(body|edge-\\d+)$`).test(n) });
    } else if (scene.space === 'globe' && part.kind === 'globe') {
      out.push({ part: name, prefix: `${name}-`, own: (n) => new RegExp(`^${escaped}-(face|(lat|mer)-\\d+(-\\d+)?|dot-\\d+-\\d+)$`).test(n) });
    } else if (scene.space === 'iso' && ((part.kind === 'plane' && (part.look ?? 'solid') === 'solid') || part.kind === 'gate')) {
      out.push({ part: name, prefix: name, own: (n) => n === name });
    } else if (scene.space === 'flat' && part.kind === 'ring' && part.role === 'face') {
      out.push({ part: name, prefix: name, own: (n) => n === name });
    }
  });
  return out;
}

/**
 * The parts, in item order, none of whose items shows anything: no visible stroke piece (`pieces`) and no dot that
 * is not under a later face (`buried`). Text items are ignored, and so is the container, whose back edges lie behind
 * every part by design. A box whose edges are partly under another part's face shows its other edges, so it passes.
 */
function unseenParts(scene, items, owners, pieces, buried) {
  const counts = {};
  const containers = new Set();
  (Array.isArray(scene.parts) ? scene.parts : []).forEach((part, index) => {
    const name = partName(part, index, counts);
    if (isObject(part) && part.kind === 'container') containers.add(name);
  });
  const shown = new Set(pieces.map((p) => owners.get(p.item)));
  const parts = [];
  for (const it of items) {
    const part = owners.get(it.name);
    if (it.shape.kind === 'text' || part === undefined || containers.has(part)) continue;
    if (!parts.includes(part)) parts.push(part);
    if (it.shape.kind === 'dot' && !buried.has(it.name)) shown.add(part);
  }
  return parts.filter((part) => !shown.has(part));
}

/**
 * Problems of one expanded scene: an array of messages that each start with `scene <id>: `. `owners` (from
 * expandScene: item name -> part name) enables the rule that every part shows something; without it that rule is skipped.
 */
export function checkScene(scene, all, allow, { examples = false, owners = null } = {}) {
  // The rules below are about the figure. The sketch layer (construction lines edge to edge, dots, numbers) is
  // checked on its own, at the end: its lines run along the figure's edges and out of the frame on purpose.
  const items = all.filter((it) => !it.sketch);
  const id = scene.id;
  const out = [];
  const say = (msg) => out.push(`scene ${id}: ${msg}`);
  const special = scene.reference === true || scene.demo === true;

  // A drawing is bodies in a relation. Lines, links and dots alone make a chart (a tree, a scale, a lattice),
  // which the studio turned down outright.
  if (Array.isArray(scene.parts) && !scene.parts.some((p) => BODIES.includes(p?.kind))) {
    say(`no body: the scene is only lines, links and dots. A drawing needs at least one of ${BODIES.join(', ')}; lines alone make a chart`);
  }

  // 1. Fields
  for (const key of Object.keys(scene)) {
    if (!SCENE_KEYS.includes(key)) say(`unknown key "${key}" (allowed: ${SCENE_KEYS.join(', ')})`);
  }
  if (!isText(id) || !/^[a-z0-9-]+$/.test(id)) say('id must be lowercase letters, digits and hyphens');
  else if (id.length > MAX_ID) say(`id must be at most ${MAX_ID} characters`);
  else if (RESERVED.test(id)) say(`id "${id}" is a reserved file name on Windows`);
  if (!isText(scene.name) || scene.name.length < 1 || scene.name.length > 40) say('name must be 1 to 40 characters');
  if (!isObject(scene.claim)) say('claim must be an object of sentences, { "en": …, "tr": … }');
  else {
    for (const [lang, value] of Object.entries(scene.claim)) if (!isText(value)) say(`claim.${lang} must be a string`);
  }
  const claim = scene.claim?.en;
  if (!isText(claim) || claim.length < 10 || claim.length > 140) say('claim.en must be 10 to 140 characters');
  if (!isText(scene.relation) || !/^[a-z]+(-[a-z]+)*$/.test(scene.relation)) say('relation must be lowercase words joined by hyphens');
  if (!['box', 'sphere', 'flat'].includes(scene.family)) say('family must be box, sphere or flat');
  else if (FAMILY[scene.space] !== scene.family) say(`family "${scene.family}" does not match space "${scene.space}" (expected ${FAMILY[scene.space]})`);
  if (!special && (!isText(scene.confusable) || scene.confusable.trim() === '')) say('confusable must say what this drawing could be mistaken for');
  // 1, 8. Part count, options that belong to references, the shape of view and allow
  out.push(...checkInput(scene));

  // 9. Reference and demo scenes
  if (special && !examples) say('reference and demo scenes are accepted only with --examples');

  // 7. Budget
  const budget = { source: 0, target: 0, note: 0 };
  for (const part of Array.isArray(scene.parts) ? scene.parts : []) {
    if (!isObject(part)) continue;
    if (part.kind === 'note') budget.note++;
    else if (part.kind === 'marker' && (part.type === 'source' || part.type === 'target')) budget[part.type]++;
  }
  for (const [what, n] of Object.entries(budget)) if (n > 1) say(`at most one ${what} is allowed, found ${n}`);

  // 2. Frame
  const drawn = items.filter((it) => it.shape.kind !== 'text');
  for (const it of items) {
    if (it.shape.kind === 'text') {
      const { x, y } = it.shape.at;
      if (x < 0 || x > FRAME.w || y < 0 || y > FRAME.h) {
        say(`item "${it.name}": text starts outside the frame`);
        continue;
      }
      const width = CHAR_WIDTH * it.shape.text.length;
      if (x < INSIDE.x[0] || x + width > INSIDE.x[1]) {
        say(`item "${it.name}": text runs outside the frame margin (x ${INSIDE.x.join('..')}): from ${x.toFixed(1)} to ${(x + width).toFixed(1)}`);
      }
      const label = it.role === 'label' ? /^(.+)-label-(\d+)$/.exec(it.name) : null;
      if (label && width > NOTE_COLUMN) {
        say(`note "${label[1]}", line ${label[2]}: label "${it.shape.text}" is about ${width.toFixed(1)} wide; its column holds ${NOTE_COLUMN}`);
      }
      continue;
    }
    const outside = shapePoints(it.shape).find((p) => p.x < INSIDE.x[0] || p.x > INSIDE.x[1] || p.y < INSIDE.y[0] || p.y > INSIDE.y[1]);
    if (outside) say(`item "${it.name}": point (${outside.x.toFixed(1)}, ${outside.y.toFixed(1)}) is outside the frame margin (x ${INSIDE.x.join('..')}, y ${INSIDE.y.join('..')})`);
  }

  // 3. Size
  const pts = drawn.flatMap((it) => shapePoints(it.shape));
  if (pts.length > 0) {
    const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const p of pts) {
      box.minX = Math.min(box.minX, p.x);
      box.minY = Math.min(box.minY, p.y);
      box.maxX = Math.max(box.maxX, p.x);
      box.maxY = Math.max(box.maxY, p.y);
    }
    const long = Math.max(box.maxX - box.minX, box.maxY - box.minY);
    if (long < SIZE.min || long > SIZE.max) say(`the drawing's long side is ${long.toFixed(1)}, it must be ${SIZE.min} to ${SIZE.max}`);
  }

  // 4. Overlaps
  for (const [a, b] of unexpected(items, [...allow, ...(Array.isArray(scene.allow) ? scene.allow : [])], scene.space === 'flat' ? { touchLen: TOUCH_LEN } : {})) {
    say(`items "${a}" and "${b}" run along each other`);
  }

  // 5. Hidden parts
  const reported = new Set();
  if (Array.isArray(scene.parts)) {
    for (const { part, prefix, own } of faceParts(scene)) {
      // Items of other parts that merely share the prefix must not count as this part's strokes.
      const scoped = items.map((it) => (it.name.startsWith(prefix) && !own(it.name) ? { ...it, name: `\0${it.name}` } : it));
      const share = visibleShare(scoped, prefix);
      if (share < MIN_VISIBLE) {
        say(`part "${part}" is hidden: only ${(share * 100).toFixed(0)}% of it is visible (at least ${MIN_VISIBLE * 100}%)`);
        reported.add(part);
      }
    }
  }
  const buried = dotsUnderFaces(items);
  for (const { dot, face } of buried) say(`item "${dot}" is hidden under the white face "${face}"`);
  const pieces = visibleStrokes(items);
  if (pieces.length === 0) say('the drawing has no visible stroke');
  if (owners) {
    for (const part of unseenParts(scene, items, owners, pieces, new Set(buried.map((b) => b.dot)))) {
      if (!reported.has(part)) say(`part "${part}" is hidden: nothing of it is visible`);
    }
  }

  // 6. Marker clearance
  for (const marker of items.filter((it) => it.shape.kind === 'dot' && (it.role === 'source' || it.role === 'target'))) {
    const nearest = new Map();
    for (const p of pieces) {
      if (p.item === marker.name) continue;
      const d = distToSegment(marker.shape.c, p.a, p.b);
      nearest.set(p.item, Math.min(nearest.get(p.item) ?? Infinity, d));
    }
    for (const [item, d] of nearest) {
      if (d > CLEARANCE.near && d < CLEARANCE.far) {
        say(`marker "${marker.name}" has a stroke of "${item}" passing ${d.toFixed(2)} away (it should touch, within ${CLEARANCE.near}, or keep ${CLEARANCE.far} clear)`);
      }
    }
  }

  // 10. The sketch layer: its dots and numbers stay inside the margin, and a number never sits on a line or on another
  const sketch = all.filter((it) => it.sketch);
  const inMargin = (x, y) => x >= INSIDE.x[0] && x <= INSIDE.x[1] && y >= INSIDE.y[0] && y <= INSIDE.y[1];
  for (const it of sketch.filter((s) => s.sketch === 'dot')) {
    if (!inMargin(it.shape.c.x, it.shape.c.y)) say(`sketch: a dot at (${it.shape.c.x.toFixed(1)}, ${it.shape.c.y.toFixed(1)}) is outside the frame margin`);
  }
  const labels = sketch.filter((s) => s.sketch === 'label');
  labels.forEach((label, i) => {
    const text = label.shape.text;
    const { box } = label;
    if (!inMargin(box.x0, box.y0) || !inMargin(box.x1, box.y1)) say(`sketch: label "${text}" runs outside the frame margin (x ${INSIDE.x.join('..')}, y ${INSIDE.y.join('..')})`);
    const around = grown(box, 1);
    const hit = pieces.find((p) => insideBox(p.a, p.b, around));
    if (hit) say(`sketch: label "${text}" sits on a line of "${hit.item}"; give it another side, or another point`);
    const dot = sketch.find((s) => s.sketch === 'dot' && s.shape.c.x > around.x0 && s.shape.c.x < around.x1 && s.shape.c.y > around.y0 && s.shape.c.y < around.y1);
    if (dot) say(`sketch: label "${text}" sits on a dot; give it another side`);
    for (const other of labels.slice(i + 1)) {
      const b = grown(other.box, 1);
      if (around.x0 < b.x1 && b.x0 < around.x1 && around.y0 < b.y1 && b.y0 < around.y1) say(`sketch: labels "${text}" and "${other.shape.text}" overlap`);
    }
  });
  return out;
}

/**
 * Problems of the variantOf fields. Returns { problems, related(a, b) }: related is true for a variant and its
 * base, and for two variants of the same base, which may share relation and family.
 */
function variants(scenes) {
  const problems = [];
  const byId = new Map(scenes.map((s) => [s.id, s]));
  for (const s of scenes) {
    if (s.variantOf === undefined) continue;
    if (!isText(s.variantOf)) {
      problems.push(`scene "${s.id}": variantOf must be the id of another scene in the set`);
      continue;
    }
    const base = byId.get(s.variantOf);
    if (!base) problems.push(`scene "${s.id}" is a variant of "${s.variantOf}", which is not a scene in this set`);
    else if (base.variantOf !== undefined) problems.push(`scene "${s.id}" is a variant of "${s.variantOf}", which is itself a variant`);
    else if (base.relation !== s.relation || base.family !== s.family) {
      problems.push(
        `scene "${s.id}" is a variant of "${base.id}" but has relation "${s.relation}" and family "${s.family}" (its base has "${base.relation}" and "${base.family}")`,
      );
    }
  }
  const baseOf = (s) => (isText(s.variantOf) ? s.variantOf : null);
  const related = (a, b) => baseOf(a) === b.id || baseOf(b) === a.id || (baseOf(a) !== null && baseOf(a) === baseOf(b));
  return { problems, related };
}

/**
 * Problems of the whole set, each starting with `set: `. `references` is the list of reference scenes;
 * with `examples` (the example files: a collection, not a set of ideas for one title) the scenes may repeat
 * references, there may be any number of them, and neither the relation-and-family rule nor variantOf applies.
 * A reference with a scene's own id is that scene, approved: it is not a repeat. `demos` (the part demos) may be
 * listed in `read` like references, but a scene is never checked against them for repeats.
 */
export function checkSet(set, references = [], { examples = false, demos = [] } = {}) {
  const out = [];
  const say = (msg) => out.push(`set: ${msg}`);
  const scenes = Array.isArray(set.scenes) ? set.scenes.filter(isObject) : [];
  if (!isText(set.title) || set.title.trim() === '') say('title must not be empty');
  if (!examples && (scenes.length < 1 || scenes.length > MAX_SCENES)) say(`a set holds 1 to ${MAX_SCENES} scenes, found ${scenes.length}`);

  const seen = new Set();
  for (const s of scenes) {
    if (seen.has(s.id)) say(`id "${s.id}" is used by more than one scene`);
    seen.add(s.id);
  }
  if (!examples) {
    const { problems, related } = variants(scenes);
    problems.forEach(say);
    scenes.forEach((a, i) => {
      for (const b of scenes.slice(i + 1)) {
        if (a.relation === b.relation && a.family === b.family && !related(a, b)) {
          say(`scenes "${a.id}" and "${b.id}" share relation "${a.relation}" and family "${a.family}"`);
        }
      }
    });
    // one stage for every drawing is the template the client complained about: three or more box scenes may not all
    // stand in the same guide cube, and three or more globe scenes may not all show the globe from the same side
    const stage = (s) => (Array.isArray(s.parts) ? s.parts : []).find((p) => isObject(p) && p.kind === 'container');
    const cubes = scenes.filter((s) => s.space === 'iso' && stage(s)).map((s) => stage(s).lines ?? 'ticks');
    if (cubes.length >= 3 && new Set(cubes).size === 1) {
      say(`all ${cubes.length} box scenes with a container draw it the same way ("${cubes[0]}"); vary its lines`);
    }
    const poses = scenes.filter((s) => s.space === 'globe').map((s) => `${s.pose?.roll ?? 'canon'}/${s.pose?.tilt ?? 'canon'}`);
    if (poses.length >= 3 && new Set(poses).size === 1) {
      say(`all ${poses.length} globe scenes show the globe from the same side; give some a pose`);
    }
    for (const s of scenes) {
      const sig = signature(s);
      const twin = references.find((r) => r.id !== s.id && r.relation === s.relation && r.family === s.family && signature(r) === sig);
      if (twin) say(`scene "${s.id}" repeats reference "${twin.id}" (same relation, family and parts)`);
    }
  }
  const known = new Set([...references, ...demos].map((r) => r.id));
  for (const name of Array.isArray(set.read) ? set.read : []) {
    if (!known.has(name)) say(`read lists "${name}", which is not a reference id`);
  }
  return out;
}
