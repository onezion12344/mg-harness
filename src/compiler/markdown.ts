/**
 * Parses a VIDEO-SCRIPT.md file.
 *
 * Shape:
 *
 *   # Title
 *   ## Meta
 *   - fps: 30
 *   - theme: themes/documentary.json
 *   ## Scenes
 *   | Timecode | Type | Text | Assets | Params |
 *   | 00:00–00:06 | title | Kicker / Title / Subtitle | | align=center |
 *
 * Timecodes are `mm:ss–mm:ss` or `hh:mm:ss–hh:mm:ss` (en dash, em dash,
 * hyphen or tilde). Text fields use ` / ` as the separator. Params are
 * `key=value` pairs separated by `;`. Pipes inside cells are escaped as `\|`.
 */

export interface RawSceneRow {
  type: string;
  text: string;
  assets: string[];
  params: Record<string, string>;
  startSeconds: number;
  endSeconds: number;
  sourceLine: number;
}

export interface ParsedScript {
  meta: Record<string, string>;
  rows: RawSceneRow[];
}

const TIMECODE_RANGE =
  /^(\d{1,3}):(\d{2})(?::(\d{2}))?\s*[–—\-~]\s*(\d{1,3}):(\d{2})(?::(\d{2}))?$/;

function toSeconds(a: string, b: string, c: string | undefined): number {
  if (c === undefined) return Number(a) * 60 + Number(b);
  return Number(a) * 3600 + Number(b) * 60 + Number(c);
}

export function parseTimecodeRange(raw: string): {
  startSeconds: number;
  endSeconds: number;
} {
  const match = TIMECODE_RANGE.exec(raw.trim());
  if (!match) {
    throw new Error(
      `Unrecognised timecode "${raw}" — expected mm:ss–mm:ss or hh:mm:ss–hh:mm:ss`,
    );
  }
  const startSeconds = toSeconds(match[1]!, match[2]!, match[3]);
  const endSeconds = toSeconds(match[4]!, match[5]!, match[6]);
  if (!(endSeconds > startSeconds)) {
    throw new Error(`Timecode "${raw}" ends before it starts`);
  }
  return {startSeconds, endSeconds};
}

/** Split a markdown table row on unescaped pipes. */
export function splitTableRow(line: string): string[] {
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (ch === '\\' && body[i + 1] === '|') {
      current += '|';
      i++;
      continue;
    }
    if (ch === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

export function parseParams(cell: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of cell.split(';')) {
    const entry = part.trim();
    if (!entry) continue;
    const eq = entry.indexOf('=');
    if (eq <= 0) {
      throw new Error(`Bad param "${entry}" — expected key=value`);
    }
    out[entry.slice(0, eq).trim()] = entry.slice(eq + 1).trim();
  }
  return out;
}

/** "Kicker / Title / Subtitle" -> ["Kicker", "Title", "Subtitle"]. */
export function splitText(text: string): string[] {
  return text
    .split(/\s+\/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

const stripBackticks = (value: string): string =>
  value.replace(/^`+|`+$/g, '').trim();

export function parseVideoScript(markdown: string): ParsedScript {
  const lines = markdown.replace(/^﻿/, '').split(/\r?\n/);
  const meta: Record<string, string> = {};
  const rows: RawSceneRow[] = [];

  let section: 'none' | 'meta' | 'scenes' = 'none';
  let tableSeen = false;
  let columns: {time: number; type: number; text: number; assets: number; params: number} | null =
    null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const heading = /^##\s+(.*)$/.exec(line.trim());
    if (heading) {
      const name = heading[1]!.trim().toLowerCase();
      section = name.startsWith('meta')
        ? 'meta'
        : name.startsWith('scene')
          ? 'scenes'
          : 'none';
      tableSeen = false;
      continue;
    }

    if (section === 'meta') {
      const entry = /^\s*[-*]?\s*([A-Za-z][\w.-]*)\s*:\s*(.+?)\s*$/.exec(line);
      if (entry) meta[entry[1]!] = stripBackticks(entry[2]!);
      continue;
    }

    if (section !== 'scenes') continue;
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = splitTableRow(trimmed);

    if (!tableSeen) {
      tableSeen = true;
      const lower = cells.map((cell) => cell.toLowerCase());
      const find = (needle: string, fallback: number): number => {
        const found = lower.findIndex((cell) => cell.includes(needle));
        return found >= 0 ? found : fallback;
      };
      columns = {
        time: find('time', 0),
        type: find('type', 1),
        text: find('text', 2),
        assets: find('asset', 3),
        params: find('param', 4),
      };
      continue;
    }

    if (cells.every((cell) => cell === '' || /^:?-{2,}:?$/.test(cell))) {
      continue; // separator row
    }
    if (!columns) continue;

    const cellAt = (index: number): string => cells[index] ?? '';
    const timecode = cellAt(columns.time);
    const {startSeconds, endSeconds} = parseTimecodeRange(timecode);
    const text = cellAt(columns.text).replace(/\\n/g, '\n');
    const assets = cellAt(columns.assets)
      .split(',')
      .map((asset) => asset.trim())
      .filter((asset) => asset.length > 0);

    rows.push({
      type: cellAt(columns.type).trim().toLowerCase(),
      text,
      assets,
      params: parseParams(cellAt(columns.params)),
      startSeconds,
      endSeconds,
      sourceLine: i + 1,
    });
  }

  if (rows.length === 0) {
    throw new Error(
      'No scene rows found — expected a markdown table under "## Scenes"',
    );
  }
  return {meta, rows};
}
