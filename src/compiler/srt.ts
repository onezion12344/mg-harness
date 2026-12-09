/**
 * Minimal SRT / WebVTT parser. Captions are baked into the props JSON so the
 * Remotion bundle never needs filesystem access at render time.
 */
import type {Cue} from '../schema/types.ts';

const TIMESTAMP =
  /(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/;

function toMs(h: string, m: string, s: string, frac: string): number {
  const ms = Number(frac.padEnd(3, '0').slice(0, 3));
  return Number(h) * 3_600_000 + Number(m) * 60_000 + Number(s) * 1000 + ms;
}

export function parseSubtitles(source: string): Cue[] {
  const normalized = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: Cue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((line) => line.trimEnd());
    const timestampIndex = lines.findIndex((line) => TIMESTAMP.test(line));
    if (timestampIndex === -1) continue; // WEBVTT header, NOTE blocks, etc.

    const match = TIMESTAMP.exec(lines[timestampIndex]!)!;
    const startMs = toMs(match[1]!, match[2]!, match[3]!, match[4]!);
    const endMs = toMs(match[5]!, match[6]!, match[7]!, match[8]!);
    const text = lines
      .slice(timestampIndex + 1)
      .filter((line) => line.trim() !== '' && !/^NOTE\b/.test(line))
      .join('\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\{\\[^}]+\}/g, '')
      .trim();

    if (text === '' || !(endMs > startMs)) continue;
    cues.push({startMs, endMs, text});
  }

  cues.sort((a, b) => a.startMs - b.startMs);
  return cues;
}
