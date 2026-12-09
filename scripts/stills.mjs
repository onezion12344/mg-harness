#!/usr/bin/env node
/**
 * Renders one review still per scene (at each scene's midpoint) plus a
 * contact sheet. Used by the PR review gate in CI.
 *
 * Usage: node scripts/stills.mjs [propsPath] [outDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {ensureBrowser, renderStill, selectComposition} from '@remotion/renderer';

const TRANSITION_FRAMES = 12;
const root = process.cwd();
const propsPath = path.resolve(root, process.argv[2] ?? 'build/props.json');
const outDir = path.resolve(root, process.argv[3] ?? 'build/stills');

if (!fs.existsSync(propsPath)) {
  console.error(`props not found: ${propsPath} — run "npm run compile" first`);
  process.exit(1);
}
const props = JSON.parse(fs.readFileSync(propsPath, 'utf8'));

console.log('ensuring Chrome headless shell…');
await ensureBrowser();

console.log('bundling…');
const serveUrl = await bundle({
  entryPoint: path.resolve(root, 'src/index.ts'),
  publicDir: path.resolve(root, 'public'),
});

const composition = await selectComposition({
  serveUrl,
  id: 'MgVideo',
  inputProps: props,
});

fs.mkdirSync(outDir, {recursive: true});

let cursor = 0;
const items = props.scenes.map((scene, index) => {
  const startFrame = cursor - index * TRANSITION_FRAMES;
  cursor += scene.durationInFrames;
  const mid = startFrame + Math.floor(scene.durationInFrames / 2);
  const frame = Math.max(
    0,
    Math.min(composition.durationInFrames - 1, Math.round(mid)),
  );
  return {scene, index, frame};
});

for (const {scene, index, frame} of items) {
  const name = `${String(index + 1).padStart(2, '0')}-${scene.type}.png`;
  const output = path.join(outDir, name);
  await renderStill({
    composition,
    serveUrl,
    output,
    frame,
    inputProps: props,
    imageFormat: 'png',
  });
  console.log(`still ${index + 1}/${items.length}: ${name} (frame ${frame})`);
}

// Contact sheet: one image to eyeball the whole sequence.
const stills = fs
  .readdirSync(outDir)
  .filter((file) => file.endsWith('.png'))
  .sort();
if (stills.length > 0) {
  const cols = Math.min(3, stills.length);
  const rows = Math.ceil(stills.length / cols);
  const sheet = path.join(outDir, 'contact-sheet.jpg');
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-pattern_type',
      'glob',
      '-i',
      path.join(outDir, '*.png'),
      '-filter_complex',
      `scale=640:-1,tile=${cols}x${rows}`,
      '-frames:v',
      '1',
      sheet,
    ],
    {stdio: 'inherit'},
  );
  if (result.status === 0) {
    console.log(`contact sheet: ${path.relative(root, sheet)}`);
  } else {
    console.warn('contact sheet skipped (ffmpeg unavailable or failed)');
  }
}

console.log(`done: ${items.length} stills in ${path.relative(root, outDir)}`);
