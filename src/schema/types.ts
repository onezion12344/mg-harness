/**
 * The mg-harness scene schema.
 *
 * A video is a `VideoSpec`: global canvas settings + an ordered list of
 * scenes. Every scene is `{type, durationInFrames, ...params}`; colours,
 * fonts and sizes come from `Theme`, never from the scene itself.
 *
 * The compiler (src/compiler/compile.ts) turns a VIDEO-SCRIPT.md table or an
 * authoring JSON file into this shape; the Remotion components only ever read
 * this shape.
 */

export type SceneType =
  | 'title'
  | 'archive-montage'
  | 'quote-card'
  | 'timeline'
  | 'data-callout'
  | 'end-card';

export const SCENE_TYPES: SceneType[] = [
  'title',
  'archive-montage',
  'quote-card',
  'timeline',
  'data-callout',
  'end-card',
];

export interface SceneBase {
  /** Stable id, e.g. "s01-title". */
  id: string;
  type: SceneType;
  durationInFrames: number;
  /** Human label, used in review still filenames. */
  label?: string;
}

export interface TitleScene extends SceneBase {
  type: 'title';
  kicker?: string;
  title: string;
  subtitle?: string;
  align: 'center' | 'left';
  /**
   * Title reveal motion. `char` (default) is the original per-character
   * reveal; `mask` is the OpenMotion-derived clip-path mask wipe with a soft
   * glow sweep (see src/components/MaskWipe.tsx).
   */
  reveal?: 'char' | 'mask';
}

export type KenBurnsMotion = 'in' | 'out' | 'left' | 'right';

export interface ArchiveImage {
  /** Path relative to the public/ directory. */
  src: string;
  caption?: string;
  credit?: string;
  motion?: KenBurnsMotion;
}

export interface ArchiveMontageScene extends SceneBase {
  type: 'archive-montage';
  images: ArchiveImage[];
  sepia: boolean;
  lightLeak: boolean;
  /** Alternating Ken Burns motion when a single image has none. */
  motion: KenBurnsMotion | 'alternate';
  credit?: string;
}

export interface QuoteCardScene extends SceneBase {
  type: 'quote-card';
  quote: string;
  attribution?: string;
}

export interface TimelineEra {
  year: string;
  label: string;
  detail?: string;
}

export interface TimelineScene extends SceneBase {
  type: 'timeline';
  eras: TimelineEra[];
  heading?: string;
}

export interface DataCalloutScene extends SceneBase {
  type: 'data-callout';
  value: number;
  prefix?: string;
  suffix?: string;
  decimals: number;
  caption: string;
  note?: string;
  source?: string;
}

export interface EndCardScene extends SceneBase {
  type: 'end-card';
  mark: string;
  line?: string;
  links?: string[];
}

export type Scene =
  | TitleScene
  | ArchiveMontageScene
  | QuoteCardScene
  | TimelineScene
  | DataCalloutScene
  | EndCardScene;

export interface Cue {
  startMs: number;
  endMs: number;
  text: string;
}

export interface CaptionsSpec {
  cues: Cue[];
}

export interface VideoMeta {
  title: string;
  slug: string;
}

// A type alias (not an interface) so it satisfies Remotion's
// Record<string, unknown> constraint on Composition defaultProps.
export type VideoSpec = {
  fps: number;
  width: number;
  height: number;
  theme: Theme;
  scenes: Scene[];
  captions: CaptionsSpec | null;
  meta: VideoMeta;
};

export interface ThemeColors {
  bg: string;
  ink: string;
  paper: string;
  muted: string;
  accent: string;
  accentSoft: string;
  line: string;
}

export interface ThemeFonts {
  /** Family name, e.g. "Noto Serif SC" (must exist in the font registry). */
  serif: string;
  sans: string;
}

export interface ThemeType {
  kicker: number;
  title: number;
  subtitle: number;
  quote: number;
  attribution: number;
  body: number;
  caption: number;
  stat: number;
  small: number;
}

export interface Theme {
  name: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  type: ThemeType;
  safe: {x: number; y: number};
  grain: {opacity: number; fps: number};
  vignette: number;
}

/** Resolved font-family stacks handed down to scene components. */
export interface FontStacks {
  serif: string;
  sans: string;
}

export interface SceneContext {
  theme: Theme;
  fonts: FontStacks;
}

/** Frames consumed by each scene-to-scene crossfade. */
export const TRANSITION_FRAMES = 12;

/**
 * Everything below is consumed by the ffmpeg audio stage (scripts/mix-audio.mjs),
 * not by Remotion. Remotion renders a silent video; audio is mixed and muxed in.
 */
export interface MusicSpec {
  mode: 'file' | 'generated';
  /** Repo-relative path when mode === 'file'. */
  src?: string;
  /** Generator preset when mode === 'generated'. */
  style?: 'ambient';
  volumeDb: number;
  duck: boolean;
  duckThreshold: number;
  duckRatio: number;
}

export interface VoClip {
  /** Repo-relative path. */
  src: string;
  /** Absolute seconds from the start of the video. */
  startSeconds: number;
}

export interface AudioManifest {
  fps: number;
  durationInFrames: number;
  durationSeconds: number;
  music: MusicSpec | null;
  vo: VoClip[];
  loudness: {targetLufs: number; truePeakDb: number};
}
