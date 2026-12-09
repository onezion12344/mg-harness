/**
 * Font loading for Remotion renders.
 *
 * Both families are Google Fonts variable fonts. Google splits Noto SC into
 * ~100 unicode-range chunks; loading every chunk for every weight means
 * hundreds of requests. Instead we scan the text this video will actually
 * render, keep only the chunks that cover those code points, and load one
 * variable file per chunk (all weights from a single file).
 *
 * Adding another Google Font = one import + one REGISTRY entry below.
 */
import {
  getInfo as getSerifInfo,
  loadFont as loadSerifStatic,
  loadVariableFont as loadSerifVariable,
} from '@remotion/google-fonts/NotoSerifSC';
import {
  getInfo as getSansInfo,
  loadFont as loadSansStatic,
  loadVariableFont as loadSansVariable,
} from '@remotion/google-fonts/NotoSansSC';
import type {FontStacks, Theme} from './schema/types.ts';

interface FontFaceMeta {
  subset: string;
  style: string;
  weight: string;
  unicodeRange: string | null;
  src: string;
}

interface FontInfo {
  fontFamily: string;
  subsets?: string[];
  unicodeRanges?: Record<string, string>;
  fonts?: Record<string, Record<string, Record<string, string>>>;
  variable?: {
    axes?: Record<string, {min: number; max: number}>;
    fontFaces?: FontFaceMeta[];
  } | null;
}

interface LoadedFont {
  fontFamily: string;
}

type LoadVariable = (style: string, options: {subsets: string[]}) => LoadedFont;
type LoadStatic = (
  style: string,
  options: {weights: string[]; subsets: string[]},
) => LoadedFont;

interface RegistryEntry {
  getInfo: () => FontInfo;
  loadVariable: LoadVariable;
  loadStatic: LoadStatic;
}

const REGISTRY: Record<string, RegistryEntry> = {
  'Noto Serif SC': {
    getInfo: getSerifInfo as unknown as () => FontInfo,
    loadVariable: loadSerifVariable as unknown as LoadVariable,
    loadStatic: loadSerifStatic as unknown as LoadStatic,
  },
  'Noto Sans SC': {
    getInfo: getSansInfo as unknown as () => FontInfo,
    loadVariable: loadSansVariable as unknown as LoadVariable,
    loadStatic: loadSansStatic as unknown as LoadStatic,
  },
};

function parseRanges(css: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const re = /U\+([0-9a-fA-F]{1,6})(?:-([0-9a-fA-F]{1,6}))?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    const start = Number.parseInt(match[1]!, 16);
    const end = match[2] ? Number.parseInt(match[2], 16) : start;
    ranges.push([start, end]);
  }
  return ranges;
}

function covers(codePoint: number, ranges: Array<[number, number]>): boolean {
  for (const [start, end] of ranges) {
    if (codePoint >= start && codePoint <= end) return true;
  }
  return false;
}

function selectSubsets(
  rangesBySubset: Map<string, string>,
  available: Set<string>,
  text: string,
): string[] {
  const chosen = new Set<string>();
  if (available.has('latin')) chosen.add('latin');

  const codePoints = new Set<number>();
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp !== undefined) codePoints.add(cp);
  }

  for (const [subset, css] of rangesBySubset) {
    if (!available.has(subset)) continue;
    const ranges = parseRanges(css);
    for (const cp of codePoints) {
      if (covers(cp, ranges)) {
        chosen.add(subset);
        break;
      }
    }
  }
  return [...chosen];
}

function loadFamily(family: string, text: string): string {
  const entry = REGISTRY[family];
  if (!entry) {
    console.warn(
      `[mg-harness] Font "${family}" is not in the font registry — falling back to system fonts. Add it in src/fonts.ts.`,
    );
    return family;
  }
  const info = entry.getInfo();
  const variableFaces = (info.variable?.fontFaces ?? []).filter(
    (face) => face.style === 'normal',
  );

  if (variableFaces.length > 0) {
    const rangesBySubset = new Map<string, string>();
    for (const face of variableFaces) {
      if (face.unicodeRange) rangesBySubset.set(face.subset, face.unicodeRange);
    }
    const available = new Set(variableFaces.map((face) => face.subset));
    const subsets = selectSubsets(rangesBySubset, available, text);
    if (subsets.length === 0) {
      throw new Error(`No font subsets selected for "${family}"`);
    }
    return entry.loadVariable('normal', {subsets}).fontFamily;
  }

  const rangesBySubset = new Map<string, string>(
    Object.entries(info.unicodeRanges ?? {}),
  );
  const available = new Set(Object.keys(info.fonts?.normal?.['400'] ?? {}));
  const subsets = selectSubsets(rangesBySubset, available, text);
  return entry.loadStatic('normal', {weights: ['400', '700'], subsets}).fontFamily;
}

/** Loads the theme's serif + sans families for exactly the text in this video. */
export function loadThemeFonts(theme: Theme, text: string): FontStacks {
  // A theme may point serif and sans at the same family (e.g. a sans-only
  // editorial look); load each family once and reuse it.
  const loaded = new Map<string, string>();
  const family = (name: string): string => {
    const cached = loaded.get(name);
    if (cached !== undefined) return cached;
    const result = loadFamily(name, text);
    loaded.set(name, result);
    return result;
  };
  return {
    serif: family(theme.fonts.serif),
    sans: family(theme.fonts.sans),
  };
}
