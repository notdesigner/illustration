import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSvg } from './kit/svg.mjs';
import { SceneError } from './spaces/common.mjs';
import { parseSet, expandScene } from './scene.mjs';
import { checkInput, checkScene, checkSet } from './validate.mjs';
import { shoot } from './shoot.mjs';

const USAGE = 'usage: node render.mjs <scenes.json> [--out <dir>] [--check] [--examples] [--shots] [--points] [--plain]';
const EXAMPLES = fileURLToPath(new URL('../examples', import.meta.url));
/** The studio's five approved drawings and the ones it approved later; both count as references. */
const REFERENCE_FILES = ['references.json', 'approved.json'];
/** The part demos: a set may read them, but they are never references. */
const DEMO_FILE = 'demos.json';
/** The output files a run owns: a file here whose id is not a scene of the set is stale and removed. */
const OWNED = [['svg', '.svg'], ['png', '.png']];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The scenes of one example file, each expanded; none when the file does not exist. Returns { scenes, items, errors }:
 * `items` maps each scene that expanded to its items; a scene that is not an object or does not expand is left out
 * and reported as a `set: <file>: ` error.
 */
async function readSceneFile(dir, name) {
  const none = { scenes: [], items: new Map() };
  let text;
  try {
    text = await fs.readFile(path.join(dir, name), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return { ...none, errors: [] };
    return { ...none, errors: [`set: cannot read ${path.join(dir, name)} (${e.code ?? e.message})`] };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { ...none, errors: [`set: ${name} is not valid JSON (${e.message})`] };
  }
  const scenes = [];
  const items = new Map();
  const errors = [];
  (Array.isArray(data?.scenes) ? data.scenes : []).forEach((scene, i) => {
    if (!isObject(scene)) {
      errors.push(`set: ${name}: scene #${i + 1} must be an object`);
      return;
    }
    try {
      items.set(scene, expandScene(scene).items);
      scenes.push(scene);
    } catch (e) {
      if (!(e instanceof SceneError)) throw e;
      errors.push(`set: ${name}: ${e.message}`);
    }
  });
  return { scenes, items, errors };
}

/** Every reference and demo scene in the examples folder `dir`. Returns { references, demos, items, errors }. */
async function readExamples(dir) {
  const references = [];
  const items = new Map();
  const errors = [];
  for (const name of REFERENCE_FILES) {
    const found = await readSceneFile(dir, name);
    references.push(...found.scenes);
    found.items.forEach((v, k) => items.set(k, v));
    errors.push(...found.errors);
  }
  const demos = await readSceneFile(dir, DEMO_FILE);
  demos.items.forEach((v, k) => items.set(k, v));
  errors.push(...demos.errors);
  return { references, demos: demos.scenes, items, errors };
}

/** Two decimals; never "-0.00", so equal points always print the same. */
function fixed(n) {
  const s = n.toFixed(2);
  return s === '-0.00' ? '0.00' : s;
}

function parseArgs(argv) {
  const opts = { file: null, out: null, check: false, examples: false, shots: false, points: false, plain: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') opts.check = true;
    else if (arg === '--examples') opts.examples = true;
    else if (arg === '--shots') opts.shots = true;
    else if (arg === '--points') opts.points = true;
    else if (arg === '--plain') opts.plain = true;
    else if (arg === '--out') {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) return { error: '--out needs a directory' };
      opts.out = argv[++i];
    } else if (arg.startsWith('--') || opts.file !== null) return null;
    else opts.file = arg;
  }
  return opts.file === null ? null : opts;
}

/** An error of the write phase: names the path and the system's code. */
class WriteError extends Error {}

/** Run `action` on `target`; a failure becomes a WriteError naming `verb` and the target. */
async function attempt(verb, target, action) {
  try {
    await action();
  } catch (e) {
    throw new WriteError(`set: cannot ${verb} ${target} (${e.code ?? e.message})`);
  }
}

/** Remove the drawings and previews in `base` whose id is not in `ids`; returns their paths relative to `base`, in order. */
async function removeStale(base, ids) {
  const removed = [];
  for (const [sub, ext] of OWNED) {
    let entries;
    try {
      entries = await fs.readdir(path.join(base, sub), { withFileTypes: true });
    } catch (e) {
      if (e.code === 'ENOENT') continue;
      throw new WriteError(`set: cannot read ${path.join(base, sub)} (${e.code ?? e.message})`);
    }
    const stale = entries.filter((d) => d.isFile() && d.name.endsWith(ext) && !ids.has(d.name.slice(0, -ext.length))).map((d) => d.name).sort();
    for (const name of stale) {
      const file = path.join(base, sub, name);
      await attempt('remove', file, () => fs.unlink(file));
      removed.push(`${sub}/${name}`);
    }
  }
  return removed;
}

/** One scene drawn as the file the command writes. */
const draw = (scene, items) => `${renderSvg({ items, title: scene.name, desc: scene.claim.en, meta: scene })}
`;

/**
 * Validate a set object exactly as the command does and draw it. Never writes.
 * `examples` is the folder of references; `examplesMode` is the command's --examples flag.
 * Returns { errors, svgs } (scene id to SVG; empty when there are errors), plus `expanded` (each scene with its
 * items and named points), which the command needs to print points.
 */
export async function compileSet(set, { examples = EXAMPLES, examplesMode = false, plain = false } = {}) {
  const refs = await readExamples(examples);
  const errors = [...refs.errors];
  const expanded = [];
  for (const scene of set.scenes) {
    // The part count, the reference-only options and the shape of view and allow come first: expanding on them could fail or take long.
    const early = checkInput(scene);
    if (early.length > 0) {
      errors.push(...early);
      continue;
    }
    try {
      const { items, allow, points, owners } = expandScene(scene, { plain });
      errors.push(...checkScene(scene, items, allow, { examples: examplesMode, owners }));
      expanded.push({ scene, items, points });
    } catch (e) {
      if (!(e instanceof SceneError)) throw e;
      if (!errors.includes(e.message)) errors.push(e.message);
    }
  }
  errors.push(...checkSet(set, refs.references, { examples: examplesMode, demos: refs.demos }));
  const svgs = new Map();
  if (errors.length === 0) for (const { scene, items } of expanded) svgs.set(scene.id, draw(scene, items));
  return { errors, svgs, expanded };
}

/**
 * Run the command; returns the exit code. `io` carries the output writers (default: the process streams);
 * `examples` is the folder that holds references.json, approved.json and demos.json (default: the skill's own).
 */
export async function run(argv, io = { out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s) }, { examples = EXAMPLES } = {}) {
  const opts = parseArgs(argv);
  if (!opts || opts.error) {
    io.err(`${opts ? opts.error : USAGE}\n`);
    return 1;
  }
  let text;
  try {
    text = await fs.readFile(opts.file, 'utf8');
  } catch (e) {
    io.err(`set: cannot read ${opts.file} (${e.code ?? e.message})\n`);
    return 1;
  }
  const { set, errors: parseErrors, fatal } = parseSet(text);
  if (fatal) {
    io.err(`${parseErrors.join('\n')}\n`);
    return 1;
  }
  const compiled = await compileSet(set, { examples, examplesMode: opts.examples, plain: opts.plain });
  const { expanded, svgs } = compiled;
  const errors = [...parseErrors, ...compiled.errors];
  if (errors.length > 0) {
    io.err(`${errors.join('\n')}\n`);
    return 1;
  }
  if (set.scenes.length === 0) {
    io.out('set: no scenes, nothing to draw\n');
    return 0;
  }
  const pointLines = (points) => (opts.points ? points.map(([label, p]) => `  point ${label} ${fixed(p.x)} ${fixed(p.y)}\n`).join('') : '');
  if (opts.check) {
    for (const { scene, points } of expanded) io.out(`scene ${scene.id}: ok\n${pointLines(points)}`);
    return 0;
  }

  // Everything is built before the first write, so only a failing write can leave a partial result.
  const base = opts.out ?? path.dirname(path.resolve(opts.file));
  const dir = path.join(base, 'svg');
  let removed;
  try {
    await attempt('write', dir, () => fs.mkdir(dir, { recursive: true }));
    for (const { scene } of expanded) {
      const file = path.join(dir, `${scene.id}.svg`);
      await attempt('write', file, () => fs.writeFile(file, svgs.get(scene.id)));
    }
    removed = await removeStale(base, new Set(svgs.keys()));
  } catch (e) {
    if (!(e instanceof WriteError)) throw e;
    io.err(`${e.message}\n`);
    return 1;
  }
  for (const { scene, points } of expanded) io.out(`scene ${scene.id}: ${path.join(dir, `${scene.id}.svg`)}\n${pointLines(points)}`);
  if (removed.length > 0) io.out(`removed: ${removed.join(', ')}\n`);
  if (opts.shots) {
    const { shot, skipped } = await shoot(base, [...svgs.keys()]);
    const line = skipped ? `previews: ${shot.length} written; ${skipped}` : `previews: ${shot.length} written in ${path.join(base, 'png')}`;
    io.out(`${line}\n`);
  }
  return 0;
}

// Compare real paths: reached through a symlink or junction, argv[1] is the path as typed and import.meta.url the real one.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await run(process.argv.slice(2));
}
