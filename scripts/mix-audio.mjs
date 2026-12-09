#!/usr/bin/env node
/**
 * Audio pipeline: music bed + per-scene VO -> one loudness-normalized master.
 *
 * - Music can be a file (manifest.music.mode === "file") or generated as an
 *   ambient pad (mode === "generated", style "ambient") so the repo stays lean.
 * - VO clips are delayed to their scene start and mixed; when ducking is on the
 *   music runs through ffmpeg's sidechaincompress keyed by the VO bus.
 * - Two-pass loudnorm to the manifest's target (default -14 LUFS / -1.3 dBTP).
 *
 * Usage: node scripts/mix-audio.mjs [manifestPath] [outPath]
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';

const manifestPath = path.resolve(
  process.argv[2] ?? 'build/audio-manifest.json',
);
const outPath = path.resolve(process.argv[3] ?? 'build/audio-master.wav');

if (!fs.existsSync(manifestPath)) {
  console.error(`manifest not found: ${manifestPath} — run "npm run compile" first`);
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const duration = Number(manifest.durationSeconds);
if (!(duration > 0)) {
  console.error('manifest.durationSeconds is missing or invalid');
  process.exit(1);
}

const targetLufs = manifest.loudness?.targetLufs ?? -14;
const truePeak = manifest.loudness?.truePeakDb ?? -1.3;
const music = manifest.music ?? null;
const vo = (manifest.vo ?? []).filter((clip) => {
  if (!fs.existsSync(path.resolve(clip.src))) {
    console.error(`VO file missing: ${clip.src}`);
    process.exit(1);
  }
  return true;
});

function generateAmbient(outFile) {
  // A minor spread (A2–C5). Brighter partials matter: an all-bass pad measures
  // extremely low in LUFS and forces loudnorm into heavy limiting later.
  const chord = [
    {frequency: 110, gain: 0.3},
    {frequency: 220, gain: 0.55},
    {frequency: 261.63, gain: 0.4},
    {frequency: 329.63, gain: 0.35},
    {frequency: 440, gain: 0.22},
    {frequency: 523.25, gain: 0.14},
  ];
  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  for (const note of chord) {
    args.push(
      '-f',
      'lavfi',
      '-i',
      `sine=frequency=${note.frequency}:duration=${duration}:sample_rate=48000`,
    );
  }
  const parts = chord.map(
    (note, index) => `[${index}:a]volume=${note.gain}[a${index}]`,
  );
  parts.push(
    `${chord.map((_, index) => `[a${index}]`).join('')}` +
      `amix=inputs=${chord.length}:normalize=0,` +
      'volume=0.7,lowpass=f=2400,tremolo=f=0.1:d=0.25,' +
      'aecho=0.8:0.7:120|260:0.25|0.12,' +
      `afade=t=in:d=3,afade=t=out:st=${Math.max(0, duration - 5)}:d=5[out]`,
  );
  args.push(
    '-filter_complex',
    parts.join(';'),
    '-map',
    '[out]',
    '-ar',
    '48000',
    '-ac',
    '2',
    // Float so a later loudnorm pass can lift the bed without 16-bit noise.
    '-c:a',
    'pcm_f32le',
    outFile,
  );
  execFileSync('ffmpeg', args, {stdio: 'inherit'});
  console.log(`generated ambient bed: ${path.relative(process.cwd(), outFile)}`);
}

let musicPath = null;
if (music?.mode === 'file') {
  musicPath = path.resolve(music.src);
  if (!fs.existsSync(musicPath)) {
    console.error(`music file missing: ${music.src}`);
    process.exit(1);
  }
} else if (music?.mode === 'generated') {
  if ((music.style ?? 'ambient') !== 'ambient') {
    console.error(`unknown generated music style: ${music.style}`);
    process.exit(1);
  }
  musicPath = path.resolve('build/music-generated.wav');
  fs.mkdirSync(path.dirname(musicPath), {recursive: true});
  generateAmbient(musicPath);
}

if (!musicPath && vo.length === 0) {
  console.log('no music and no VO — writing silence');
  execFileSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
    '-t', String(duration), '-c:a', 'pcm_s16le', outPath,
  ], {stdio: 'inherit'});
  process.exit(0);
}

function buildGraph(loudnormTail) {
  const parts = [];
  const voRefs = vo.map((clip, index) => {
    const delayMs = Math.max(0, Math.round(clip.startSeconds * 1000));
    parts.push(`[${index + 1}:a]aresample=48000,adelay=${delayMs}:all=1[vo${index}]`);
    return `[vo${index}]`;
  });

  if (voRefs.length > 0) {
    if (voRefs.length === 1) {
      parts.push(`${voRefs[0]}anull[voall]`);
    } else {
      parts.push(
        `${voRefs.join('')}amix=inputs=${voRefs.length}:normalize=0[voall]`,
      );
    }
    parts.push('[voall]asplit=2[voMain][voKey]');
  }

  if (musicPath) {
    const volumeDb = Number(music?.volumeDb ?? -20);
    parts.push(`[0:a]aresample=48000,volume=${volumeDb}dB,apad[music]`);
    if (voRefs.length > 0 && music?.duck !== false) {
      const threshold = Number(music?.duckThreshold ?? 0.05);
      const ratio = Number(music?.duckRatio ?? 8);
      parts.push(
        `[music][voKey]sidechaincompress=threshold=${threshold}:ratio=${ratio}:attack=8:release=420:makeup=1[ducked]`,
      );
    } else {
      parts.push('[music]anull[ducked]');
    }
    if (voRefs.length > 0) {
      parts.push('[ducked][voMain]amix=inputs=2:normalize=0[premix]');
    } else {
      parts.push('[ducked]anull[premix]');
    }
  } else {
    parts.push('[voMain]anull[premix]');
  }

  parts.push(`[premix]alimiter=limit=0.95,${loudnormTail}[out]`);
  return parts.join(';');
}

function inputArgs() {
  const args = [];
  if (musicPath) args.push('-i', musicPath);
  for (const clip of vo) args.push('-i', path.resolve(clip.src));
  return args;
}

const common = ['-y', '-hide_banner', '-nostats'];

// Pass 1: measure.
const measureGraph = buildGraph(
  `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=11:print_format=json`,
);
console.log('measuring loudness (pass 1/2)…');
const measure = spawnSync(
  'ffmpeg',
  [...common, '-loglevel', 'info', ...inputArgs(), '-filter_complex', measureGraph, '-map', '[out]', '-t', String(duration), '-f', 'null', '-'],
  {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024},
);
if (measure.status !== 0) {
  console.error(measure.stderr || 'ffmpeg failed');
  process.exit(1);
}

const jsonMatch = /\{[^{}]*"input_i"[^{}]*\}/.exec(measure.stderr);
let loudnormTail = `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=11`;

if (jsonMatch) {
  try {
    const stats = JSON.parse(jsonMatch[0]);
    loudnormTail =
      `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=11` +
      `:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}` +
      `:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}` +
      `:offset=${stats.target_offset}:linear=true:print_format=summary`;
    console.log(
      `measured: I=${stats.input_i} LUFS, TP=${stats.input_tp} dBTP, LRA=${stats.input_lra}`,
    );
  } catch {
    console.warn('could not parse loudnorm JSON — falling back to single pass');
  }
} else {
  console.warn('loudnorm did not print stats — falling back to single pass');
}

// Pass 2: normalize + write.
const finalGraph = buildGraph(loudnormTail);
console.log('normalizing and writing master (pass 2/2)…');
const result = spawnSync(
  'ffmpeg',
  [...common, '-loglevel', 'error', ...inputArgs(), '-filter_complex', finalGraph, '-map', '[out]', '-t', String(duration), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outPath],
  {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024},
);
if (result.status !== 0) {
  console.error(result.stderr || 'ffmpeg failed');
  process.exit(1);
}

const size = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2);
console.log(
  `audio master: ${path.relative(process.cwd(), outPath)} (${size} MB, target ${targetLufs} LUFS / ${truePeak} dBTP)`,
);
