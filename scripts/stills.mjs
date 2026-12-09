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

// Pick a representative moment per scene type: the midpoint is a bad choice
// for counters (the number has not reached its target yet), so counters and
// the timeline are sampled late. Montages get one still per image so every
// plate is reviewed.
const STILL_FRACTIONS = {
  title: 0.5,
  'quote-card': 0.6,
  timeline: 0.8,
  'data-callout': 0.8,
  'end-card': 0.6,
};

function stillsForScene(scene) {
  if (
    scene.type === 'archive-montage' &&
    Array.isArray(scene.images) &&
    scene.images.length > 0
  ) {
    const per = scene.durationInFrames / scene.images.length;
    return scene.images.map((_, imageIndex) => ({
      offsetInFrames: per * imageIndex + per * 0.5,
      suffix: `-${imageIndex + 1}`,
    }));
  }
  return [
    {
      offsetInFrames:
        scene.durationInFrames * (STILL_FRACTIONS[scene.type] ?? 0.5),
      suffix: '',
    },
  ];
}

let cursor = 0;
const items = [];
props.scenes.forEach((scene, index) => {
  const startFrame = cursor - index * TRANSITION_FRAMES;
  cursor += scene.durationInFrames;
  for (const still of stillsForScene(scene)) {
    const frame = Math.max(
      0,
      Math.min(
        composition.durationInFrames - 1,
        Math.round(startFrame + still.offsetInFrames),
      ),
    );
    items.push({scene, index, frame, suffix: still.suffix});
  }
});

for (const {scene, index, frame, suffix} of items) {
  const name = `${String(index + 1).padStart(2, '0')}-${scene.type}${suffix}.png`;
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
