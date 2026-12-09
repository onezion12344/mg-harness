/**
 * Script -> video compiler.
 *
 * Input:  a VIDEO-SCRIPT.md table, or an authoring .json file.
 * Output: build/props.json           Remotion input props (VideoSpec)
 *         build/audio-manifest.json  what scripts/mix-audio.mjs should mix
 *
 * The compiler is the only place that touches the filesystem: it resolves the
 * theme, embeds captions, checks assets exist, and turns every asset path into
 * a public/-relative path that Remotion can serve with staticFile().
 */
import fs from 'node:fs';
import path from 'node:path';
import type {
  ArchiveMontageScene,
  AudioManifest,
  CaptionsSpec,
  DataCalloutScene,
  EndCardScene,
  KenBurnsMotion,
  MusicSpec,
  QuoteCardScene,
  Scene,
  SceneType,
  Theme,
  TimelineEra,
  TimelineScene,
  TitleScene,
  VideoSpec,
  VoClip,
} from '../schema/types.ts';
import {SCENE_TYPES, TRANSITION_FRAMES} from '../schema/types.ts';
import type {ParsedScript, RawSceneRow} from './markdown.ts';
import {parseTimecodeRange, parseVideoScript, splitText} from './markdown.ts';
import {parseSubtitles} from './srt.ts';
import {resolveTheme} from '../theme/theme.ts';
import {defaultTheme} from '../theme/default-theme.ts';
import {validateVideoSpec} from '../schema/validate.ts';

export interface CompileOptions {
  inputPath: string;
  rootDir?: string;
  outDir?: string;
}

export interface CompileResult {
  spec: VideoSpec;
  manifest: AudioManifest;
  propsPath: string;
  manifestPath: string;
  warnings: string[];
  summary: string;
}

export function compile(options: CompileOptions): CompileResult {
  const rootDir = path.resolve(options.rootDir ?? process.cwd());
  const outDir = path.resolve(rootDir, options.outDir ?? 'build');
  const inputPath = path.resolve(rootDir, options.inputPath);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input not found: ${options.inputPath}`);
  }

  const ext = path.extname(inputPath).toLowerCase();
  const script: ParsedScript =
    ext === '.json'
      ? readJsonScript(inputPath)
      : parseVideoScript(fs.readFileSync(inputPath, 'utf8'));
  const meta = script.meta;
  const warnings: string[] = [];

  const fps = readNumber(meta.fps, 30, 'fps');
  if (!Number.isInteger(fps) || fps < 1 || fps > 120) {
    throw new Error(`fps must be an integer between 1 and 120, got ${fps}`);
  }
  const {width, height} = readSize(meta.size);

  const themeInput: unknown = meta.theme
    ? readJsonFile(path.resolve(rootDir, meta.theme), 'theme')
    : undefined;
  const theme: Theme = resolveTheme(themeInput, defaultTheme);

  const starts: number[] = [];
  let cursor = 0;
  const scenes: Scene[] = script.rows.map((row, index) => {
    const seconds = row.endSeconds - row.startSeconds;
    if (seconds <= 0) {
      throw new Error(`Row ${row.sourceLine}: scene has no duration`);
    }
    const durationInFrames = Math.max(1, Math.round(seconds * fps));
    starts.push(cursor - index * TRANSITION_FRAMES);
    cursor += durationInFrames;
    return buildScene(row, index, durationInFrames, meta);
  });

  for (const scene of scenes) {
    if (scene.type === 'archive-montage') {
      for (const image of scene.images) {
        assertPublicAsset(rootDir, image.src, scene.id);
      }
    }
  }

  let captions: CaptionsSpec | null = null;
  if (meta.captions && meta.captions !== 'none') {
    const captionsPath = path.resolve(rootDir, meta.captions);
    if (!fs.existsSync(captionsPath)) {
      throw new Error(`Captions file not found: ${meta.captions}`);
    }
    const cues = parseSubtitles(fs.readFileSync(captionsPath, 'utf8'));
    if (cues.length === 0) {
      throw new Error(`No cues parsed from ${meta.captions}`);
    }
    captions = {cues};
  }

  const vo: VoClip[] = [];
  script.rows.forEach((row, index) => {
    const voPath = row.params.vo;
    if (!voPath) return;
    if (!fs.existsSync(path.resolve(rootDir, voPath))) {
      throw new Error(`Row ${row.sourceLine}: VO file not found: ${voPath}`);
    }
    const offset = readNumber(row.params.voOffset, 0.35, 'voOffset');
    vo.push({
      src: voPath,
      startSeconds: round3(starts[index]! / fps + offset),
    });
  });

  const music = readMusic(meta, rootDir);

  const totalFrames = scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0);
  const transitions = Math.max(0, scenes.length - 1);
  const effectiveFrames = Math.max(1, totalFrames - transitions * TRANSITION_FRAMES);
  const durationSeconds = round3(effectiveFrames / fps);

  const slug =
    meta.slug ??
    path
      .basename(inputPath, ext)
      .replace(/[^\w.-]+/g, '-')
      .toLowerCase();

  const spec: VideoSpec = validateVideoSpec({
    fps,
    width,
    height,
    theme,
    scenes,
    captions,
    meta: {
      title: meta.title ?? path.basename(inputPath, ext),
      slug,
    },
  });

  const manifest: AudioManifest = {
    fps,
    durationInFrames: effectiveFrames,
    durationSeconds,
    music,
    vo,
    loudness: {
      targetLufs: readNumber(meta.lufs, -14, 'lufs'),
      truePeakDb: readNumber(meta.truePeak, -1.3, 'truePeak'),
    },
  };

  fs.mkdirSync(outDir, {recursive: true});
  const propsPath = path.join(outDir, 'props.json');
  const manifestPath = path.join(outDir, 'audio-manifest.json');
  fs.writeFileSync(propsPath, `${JSON.stringify(spec, null, 2)}\n`);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  if (vo.length > 0 && music === null) {
    warnings.push('VO present but no music bed configured — mix will be VO only.');
  }
  if (music?.mode === 'file' && !music.duck) {
    warnings.push('Music ducking is disabled (duck=false).');
  }

  const table = scenes
    .map((scene, index) => {
      const start = (starts[index]! / fps).toFixed(2).padStart(6);
      return `${String(index + 1).padStart(2, '0')}  ${scene.type.padEnd(16)} ${String(
        scene.durationInFrames,
      ).padStart(5)}f  @${start}s`;
    })
    .join('\n');

  const summary = [
    table,
    '',
    `total ${totalFrames}f -> ${effectiveFrames}f after ${transitions} x ${TRANSITION_FRAMES}f transitions`,
    `${durationSeconds.toFixed(2)}s @ ${fps}fps, ${width}x${height}, theme "${theme.name}"`,
    `wrote ${path.relative(rootDir, propsPath)} and ${path.relative(rootDir, manifestPath)}`,
  ].join('\n');

  return {spec, manifest, propsPath, manifestPath, warnings, summary};
}

function buildScene(
  row: RawSceneRow,
  index: number,
  durationInFrames: number,
  meta: Record<string, string>,
): Scene {
  const type = row.type as SceneType;
  if (!SCENE_TYPES.includes(type)) {
    throw new Error(
      `Row ${row.sourceLine}: unknown scene type "${row.type}" (expected ${SCENE_TYPES.join(', ')})`,
    );
  }
  const base = {
    id: `s${String(index + 1).padStart(2, '0')}-${type}`,
    durationInFrames,
    ...(row.params.label ? {label: row.params.label} : {}),
  };
  const parts = splitText(row.text);

  switch (type) {
    case 'title': {
      const kicker = parts.length >= 3 ? parts[0] : undefined;
      const title = parts.length >= 3 ? parts[1] : parts[0];
      const subtitle = parts.length >= 3 ? parts[2] : parts[1];
      if (!title) {
        throw new Error(`Row ${row.sourceLine}: title scene needs a title`);
      }
      const scene: TitleScene = {
        ...base,
        type,
        kicker,
        title,
        subtitle,
        align: row.params.align === 'left' ? 'left' : 'center',
        ...(row.params.reveal === 'mask' ? {reveal: 'mask' as const} : {}),
      };
      return scene;
    }
    case 'archive-montage': {
      if (row.assets.length < 1) {
        throw new Error(`Row ${row.sourceLine}: archive-montage needs at least one asset`);
      }
      if (row.assets.length > 6) {
        throw new Error(`Row ${row.sourceLine}: archive-montage supports at most 6 images`);
      }
      const scene: ArchiveMontageScene = {
        ...base,
        type,
        images: row.assets.map((src, imageIndex) => ({
          src,
          caption: parts[imageIndex],
        })),
        sepia: row.params.sepia === 'true',
        lightLeak: row.params.lightLeak !== 'false',
        motion: parseMotion(row.params.motion),
        credit: row.params.credit,
      };
      return scene;
    }
    case 'quote-card': {
      const quote = parts[0];
      if (!quote) {
        throw new Error(`Row ${row.sourceLine}: quote-card needs a quote`);
      }
      const scene: QuoteCardScene = {
        ...base,
        type,
        quote,
        attribution: parts[1],
      };
      return scene;
    }
    case 'timeline': {
      const erasRaw = row.params.eras;
      if (!erasRaw) {
        throw new Error(
          `Row ${row.sourceLine}: timeline needs params.eras, e.g. "1956=达特茅斯会议,..."`,
        );
      }
      const eras: TimelineEra[] = erasRaw.split(',').map((entry) => {
        const pieces = entry.split('=').map((piece) => piece.trim());
        const year = pieces[0] ?? '';
        const label = pieces[1] ?? '';
        if (!year || !label) {
          throw new Error(
            `Row ${row.sourceLine}: bad era "${entry.trim()}" — expected year=label or year=label=detail`,
          );
        }
        return {year, label, detail: pieces[2]};
      });
      if (eras.length < 2 || eras.length > 8) {
        throw new Error(`Row ${row.sourceLine}: timeline supports 2–8 eras`);
      }
      const scene: TimelineScene = {
        ...base,
        type,
        eras,
        heading: row.params.heading,
      };
      return scene;
    }
    case 'data-callout': {
      const rawValue = row.params.value;
      if (rawValue === undefined) {
        throw new Error(`Row ${row.sourceLine}: data-callout needs params.value`);
      }
      const value = Number(rawValue.replace(/[,_\s]/g, ''));
      if (!Number.isFinite(value)) {
        throw new Error(`Row ${row.sourceLine}: value "${rawValue}" is not a number`);
      }
      const caption = row.text.trim();
      if (!caption) {
        throw new Error(`Row ${row.sourceLine}: data-callout needs a caption in the Text column`);
      }
      const decimals = row.params.decimals ? Number(row.params.decimals) : 0;
      const scene: DataCalloutScene = {
        ...base,
        type,
        value,
        prefix: row.params.prefix,
        suffix: row.params.suffix,
        decimals: Number.isFinite(decimals) ? decimals : 0,
        caption,
        note: row.params.note,
        source: row.params.source,
      };
      return scene;
    }
    case 'end-card': {
      const links = row.params.links
        ? row.params.links
            .split(',')
            .map((link) => link.trim())
            .filter(Boolean)
        : undefined;
      const scene: EndCardScene = {
        ...base,
        type,
        mark: row.params.mark ?? meta.studio ?? 'ONEZION STUDIO',
        line: row.text.trim() || undefined,
        links,
      };
      return scene;
    }
  }
  const exhaustive: never = type;
  throw new Error(`Unhandled scene type ${String(exhaustive)}`);
}

function parseMotion(raw: string | undefined): KenBurnsMotion | 'alternate' {
  if (raw === 'in' || raw === 'out' || raw === 'left' || raw === 'right') {
    return raw;
  }
  return 'alternate';
}

interface RawJsonScene {
  duration?: number;
  timecode?: string;
  type?: string;
  text?: string;
  assets?: string[];
  params?: Record<string, string | number | boolean>;
}

function readJsonScript(filePath: string): ParsedScript {
  const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Authoring JSON must be an object: {meta, scenes[]}');
  }
  const data = parsed as {
    meta?: Record<string, unknown>;
    scenes?: RawJsonScene[];
  };
  const meta: Record<string, string> = {};
  for (const [key, value] of Object.entries(data.meta ?? {})) {
    meta[key] = String(value);
  }
  if (!Array.isArray(data.scenes) || data.scenes.length === 0) {
    throw new Error('Authoring JSON needs a non-empty "scenes" array');
  }

  let cursor = 0;
  const rows: RawSceneRow[] = data.scenes.map((scene, index) => {
    let startSeconds: number;
    let endSeconds: number;
    if (typeof scene.duration === 'number' && scene.duration > 0) {
      startSeconds = cursor;
      endSeconds = cursor + scene.duration;
      cursor = endSeconds;
    } else if (typeof scene.timecode === 'string') {
      ({startSeconds, endSeconds} = parseTimecodeRange(scene.timecode));
      cursor = endSeconds;
    } else {
      throw new Error(`scenes[${index}] needs "duration" (seconds) or "timecode"`);
    }
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(scene.params ?? {})) {
      params[key] = String(value);
    }
    return {
      type: String(scene.type ?? '').toLowerCase(),
      text: String(scene.text ?? ''),
      assets: (scene.assets ?? []).map(String),
      params,
      startSeconds,
      endSeconds,
      sourceLine: index + 2,
    };
  });
  return {meta, rows};
}

function readMusic(meta: Record<string, string>, rootDir: string): MusicSpec | null {
  const raw = meta.music;
  if (!raw || raw === 'none') return null;
  const base = {
    volumeDb: readNumber(meta.musicVolumeDb, -20, 'musicVolumeDb'),
    duck: meta.duck !== 'false',
    duckThreshold: readNumber(meta.duckThreshold, 0.05, 'duckThreshold'),
    duckRatio: readNumber(meta.duckRatio, 8, 'duckRatio'),
  };
  if (raw.startsWith('generated:')) {
    const style = raw.slice('generated:'.length).trim();
    if (style !== 'ambient') {
      throw new Error(`Unknown generated music preset "${style}" — supported: ambient`);
    }
    return {mode: 'generated', style, ...base};
  }
  if (!fs.existsSync(path.resolve(rootDir, raw))) {
    throw new Error(`Music file not found: ${raw}`);
  }
  return {mode: 'file', src: raw, ...base};
}

function assertPublicAsset(rootDir: string, assetPath: string, sceneId: string): void {
  if (path.isAbsolute(assetPath) || assetPath.split(/[\\/]/).includes('..')) {
    throw new Error(
      `Scene ${sceneId}: asset path must be relative and inside public/: ${assetPath}`,
    );
  }
  const full = path.resolve(rootDir, 'public', assetPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Scene ${sceneId}: missing asset public/${assetPath}`);
  }
}

function readJsonFile(filePath: string, label: string): unknown {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} file not found: ${path.basename(filePath)}`);
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(
      `${label} file ${path.basename(filePath)} is not valid JSON: ${(error as Error).message}`,
    );
  }
}

function readNumber(raw: string | undefined, fallback: number, name: string): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`"${name}" must be a number, got "${raw}"`);
  }
  return value;
}

function readSize(raw: string | undefined): {width: number; height: number} {
  if (!raw) return {width: 1920, height: 1080};
  const match = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/.exec(raw.trim());
  if (!match) {
    throw new Error(`"size" must look like 1920x1080, got "${raw}"`);
  }
  return {width: Number(match[1]), height: Number(match[2])};
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;
