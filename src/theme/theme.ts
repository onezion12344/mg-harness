/**
 * Theme resolution: a theme JSON may be partial; it is merged over the
 * default theme so scenes always receive a complete Theme object.
 */
import type {Theme, ThemeColors, ThemeFonts, ThemeType} from '../schema/types.ts';
import {defaultTheme} from './default-theme.ts';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const str = (v: unknown, fallback: string): string =>
  typeof v === 'string' && v.trim() !== '' ? v : fallback;

function hexColor(v: unknown, fallback: string): string {
  if (typeof v !== 'string') return fallback;
  const s = v.trim();
  if (/^#[0-9a-fA-F]{3}$/.test(s) || /^#[0-9a-fA-F]{6}$/.test(s)) return s;
  if (/^#[0-9a-fA-F]{8}$/.test(s)) return s.slice(0, 7);
  return fallback;
}

export function resolveTheme(input: unknown, base: Theme = defaultTheme): Theme {
  if (!isObj(input)) return base;
  const colors = isObj(input.colors) ? input.colors : {};
  const fonts = isObj(input.fonts) ? input.fonts : {};
  const type = isObj(input.type) ? input.type : {};
  const safe = isObj(input.safe) ? input.safe : {};
  const grain = isObj(input.grain) ? input.grain : {};

  const resolvedColors = {
    bg: hexColor(colors.bg, base.colors.bg),
    ink: hexColor(colors.ink, base.colors.ink),
    paper: hexColor(colors.paper, base.colors.paper),
    muted: hexColor(colors.muted, base.colors.muted),
    accent: hexColor(colors.accent, base.colors.accent),
    accentSoft: hexColor(colors.accentSoft, base.colors.accentSoft),
    line: hexColor(colors.line, base.colors.line),
  } satisfies ThemeColors;

  const resolvedFonts = {
    serif: str(fonts.serif, base.fonts.serif),
    sans: str(fonts.sans, base.fonts.sans),
  } satisfies ThemeFonts;

  const resolvedType = {
    kicker: num(type.kicker, base.type.kicker),
    title: num(type.title, base.type.title),
    subtitle: num(type.subtitle, base.type.subtitle),
    quote: num(type.quote, base.type.quote),
    attribution: num(type.attribution, base.type.attribution),
    body: num(type.body, base.type.body),
    caption: num(type.caption, base.type.caption),
    stat: num(type.stat, base.type.stat),
    small: num(type.small, base.type.small),
  } satisfies ThemeType;

  return {
    name: str(input.name, base.name),
    colors: resolvedColors,
    fonts: resolvedFonts,
    type: resolvedType,
    safe: {
      x: num(safe.x, base.safe.x),
      y: num(safe.y, base.safe.y),
    },
    grain: {
      opacity: num(grain.opacity, base.grain.opacity),
      fps: num(grain.fps, base.grain.fps),
    },
    vignette: num(input.vignette, base.vignette),
  };
}

/** "#c9a227" + 0.4 -> "rgba(201, 162, 39, 0.4)". */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h.slice(0, 6);
  const n = Number.parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
