import type {Theme} from '../schema/types.ts';

/**
 * The "documentary" default theme: warm near-black paper, aged gold accent,
 * Noto Serif SC for headlines and Noto Sans SC for supporting text.
 * Every value is overridable by a theme JSON — nothing is baked into components.
 */
export const defaultTheme: Theme = {
  name: 'documentary',
  colors: {
    bg: '#0e0c0a',
    ink: '#efe7d6',
    paper: '#f5eddc',
    muted: '#9c8f79',
    accent: '#c9a227',
    accentSoft: '#6b5518',
    line: '#3b342a',
  },
  fonts: {
    serif: 'Noto Serif SC',
    sans: 'Noto Sans SC',
  },
  type: {
    kicker: 22,
    title: 112,
    subtitle: 40,
    quote: 64,
    attribution: 28,
    body: 34,
    caption: 30,
    stat: 224,
    small: 19,
  },
  safe: {x: 96, y: 74},
  grain: {opacity: 0.075, fps: 12},
  vignette: 0.55,
};
