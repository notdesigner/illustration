import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const NO_BROWSER = 'no browser found; previews skipped';

/** Where each platform usually keeps Chrome, Edge, Chromium and Brave. */
function candidates(env, platform) {
  if (platform === 'win32') {
    const roots = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
    const tails = [
      ['Google', 'Chrome', 'Application', 'chrome.exe'],
      ['Microsoft', 'Edge', 'Application', 'msedge.exe'],
      ['Chromium', 'Application', 'chrome.exe'],
      ['BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'],
    ];
    return tails.flatMap((tail) => roots.map((root) => path.win32.join(root, ...tail)));
  }
  if (platform === 'darwin') {
    return [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    ];
  }
  return [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/microsoft-edge',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/brave-browser',
    '/snap/bin/chromium',
  ];
}

/** The path of a Chromium-family browser, or null. CHROME_PATH wins; a CHROME_PATH that does not exist is not replaced. */
export function findBrowser({ env = process.env, exists = fs.existsSync, platform = process.platform } = {}) {
  if (env.CHROME_PATH) return exists(env.CHROME_PATH) ? env.CHROME_PATH : null;
  return candidates(env, platform).find((p) => exists(p)) ?? null;
}

/**
 * Where each drawing is read and written, as absolute paths: the browser resolves a relative --screenshot path
 * against its own working directory, not ours.
 */
export function shotPlan(dir, ids) {
  const root = path.resolve(dir);
  return ids.map((id) => ({ id, svg: path.join(root, 'svg', `${id}.svg`), png: path.join(root, 'png', `${id}.png`) }));
}

/** Remove a folder without ever throwing; a browser that was killed may still hold files for a moment on Windows. */
function removeQuietly(target) {
  try {
    fs.rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch {
    // a leftover temporary folder must not stop the other previews
  }
}

/**
 * The browser arguments for one preview: a window the size of the frame at twice the pixel density, so the
 * drawing fills the whole 920 x 1054 image.
 */
export function shotArgs({ profile, png, svg }) {
  return [
    '--headless=new',
    `--user-data-dir=${profile}`,
    `--screenshot=${png}`,
    '--window-size=460,527',
    '--force-device-scale-factor=2',
    '--hide-scrollbars',
    pathToFileURL(svg).href,
  ];
}

const SHOT_TIMEOUT_MS = 30000;
const wrote = (png) => fs.existsSync(png) && fs.statSync(png).size > 0;

/** Take one PNG; true only when the browser left a non-empty file that was not there before. */
function shootOne(browser, svgFile, png) {
  removeQuietly(png);
  let profile = null;
  try {
    profile = fs.mkdtempSync(path.join(os.tmpdir(), 'eleven-shot-'));
    const result = spawnSync(browser, shotArgs({ profile, png, svg: svgFile }), { timeout: SHOT_TIMEOUT_MS, stdio: 'ignore' });
    if (result.error) return false;
    return wrote(png);
  } catch {
    return false;
  } finally {
    if (profile) removeQuietly(profile);
  }
}

/**
 * Take a PNG of each drawing into <dir>/png. `ids` names the drawings of this run; without it every <dir>/svg/*.svg
 * is taken, in name order. Never throws: a drawing that cannot be taken is left out and named in `skipped`.
 * `browserEnv` takes the same inputs as findBrowser.
 */
export async function shoot(dir, ids = null, browserEnv = {}) {
  return shootWith(shootOne, dir, ids, browserEnv);
}

async function shootWith(takeOne, dir, ids, browserEnv) {
  const browser = findBrowser(browserEnv);
  if (!browser) return { shot: [], skipped: NO_BROWSER };
  let plan;
  try {
    const root = path.resolve(dir);
    const names = ids ?? fs.readdirSync(path.join(root, 'svg')).filter((f) => f.endsWith('.svg')).map((f) => path.basename(f, '.svg')).sort();
    plan = shotPlan(root, names);
    fs.mkdirSync(path.join(root, 'png'), { recursive: true });
  } catch (e) {
    return { shot: [], skipped: `previews skipped (${e.code ?? e.message})` };
  }
  const shot = [];
  const failed = [];
  for (const { id, svg, png } of plan) {
    if (await takeOne(browser, svg, png)) shot.push(png);
    else failed.push(id);
  }
  const skipped = failed.length > 0 ? `browser wrote no preview for: ${failed.join(', ')}` : null;
  return { shot, skipped };
}

// Compare real paths: reached through a symlink or junction, argv[1] is the path as typed and import.meta.url the real one.
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const dir = process.argv[2];
  if (!dir) {
    process.stderr.write('usage: node shoot.mjs <dir>\n');
    process.exitCode = 1;
  } else {
    const { shot, skipped } = await shoot(dir);
    process.stdout.write(`${skipped ?? `previews: ${shot.length}`}\n`);
  }
}
