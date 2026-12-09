#!/usr/bin/env node
/**
 * Packaging: mux the silent Remotion render with the audio master, then
 * produce WebM and a poster frame.
 *
 * Usage:
 *   node scripts/post.mjs --video build/video-silent.mp4 \
 *     [--audio build/audio-master.wav] --out out --name ai-history
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

function readArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = value;
      i++;
    }
  }
  return args;
}

const args = readArgs(process.argv.slice(2));
const videoPath = path.resolve(args.video ?? 'build/video-silent.mp4');
const audioPath = args.audio ? path.resolve(args.audio) : null;
const outDir = path.resolve(args.out ?? 'out');
const name = String(args.name ?? 'video');
const posterAt = String(args['poster-at'] ?? '2.5');

if (!fs.existsSync(videoPath)) {
  console.error(`video not found: ${videoPath}`);
  process.exit(1);
}
if (audioPath && !fs.existsSync(audioPath)) {
  console.error(`audio not found: ${audioPath}`);
  process.exit(1);
}

fs.mkdirSync(outDir, {recursive: true});
const mp4Path = path.join(outDir, `${name}.mp4`);
const webmPath = path.join(outDir, `${name}.webm`);
const posterPath = path.join(outDir, `${name}-poster.jpg`);

const ff = (label, ffArgs) => {
  console.log(`${label}…`);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...ffArgs], {
    stdio: 'inherit',
  });
};

// H.264 + AAC 192k.
const muxArgs = ['-i', videoPath];
if (audioPath) muxArgs.push('-i', audioPath);
muxArgs.push('-map', '0:v:0');
if (audioPath) {
  muxArgs.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
} else {
  muxArgs.push('-an');
}
muxArgs.push('-c:v', 'copy', '-movflags', '+faststart', '-shortest', mp4Path);
ff('muxing mp4 (H.264 crf18 source + AAC 192k)', muxArgs);

// WebM (VP9 + Opus).
ff('encoding webm (VP9 crf34 + Opus 128k)', [
  '-i', mp4Path,
  '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0',
  '-row-mt', '1', '-cpu-used', '4', '-deadline', 'good',
  '-c:a', 'libopus', '-b:a', '128k',
  webmPath,
]);

// Poster frame.
ff(`extracting poster at ${posterAt}s`, [
  '-ss', posterAt, '-i', mp4Path, '-frames:v', '1', '-q:v', '2', posterPath,
]);

const human = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
for (const file of [mp4Path, webmPath, posterPath]) {
  console.log(`${path.relative(process.cwd(), file)} — ${human(fs.statSync(file).size)}`);
}
