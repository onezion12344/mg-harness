import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

/**
 * MaskWipe — editorial text reveal adapted from OpenMotion's "Text Reveal".
 *
 * Source: https://github.com/Yuan-ManX/open-motion (MIT, © 2026 Yuan-Man),
 * file `open-motion/src/motion/templates/textReveal.ts` (commit a3ef0d3),
 * template id `tpl-text-reveal`.
 *
 * What was adapted (the keyframe specification, not code):
 *   - a left-to-right clip-path wipe `inset(0 100% 0 0)` -> `inset(0 0% 0 0)`
 *     over 1400 ms on an ease-in-out curve;
 *   - a duplicate "glow" text layer delayed 200 ms that fades 0 -> 0.3 -> 0,
 *     clears its 8 px blur, and sweeps translateX -20 px -> +20 px.
 *
 * What is ours: the frame-driven Remotion interpolation below, per-line
 * stagger for CJK titles, and every colour/size — those come from the theme
 * (`themes/template-openmotion.json`). No upstream code or assets are copied.
 * See docs/SCENES.md and the README attribution section.
 */

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

/** CSS `ease-in-out` — the preset's easing curve. */
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);

/** Frames of glow delay (200 ms at 30 fps). */
const GLOW_DELAY = 6;

export const MaskWipe: React.FC<{
  text: string;
  /** Scene frame at which the first line starts wiping. */
  start?: number;
  /** Frames per line (1400 ms at 30 fps). */
  duration?: number;
  /** Extra delay between lines of a multi-line title. */
  lineStagger?: number;
  /** Glow colour; omit to disable the glow layer. */
  glowColor?: string;
  style?: React.CSSProperties;
}> = ({text, start = 0, duration = 42, lineStagger = 8, glowColor, style}) => {
  const frame = useCurrentFrame();
  const lines = text.split('\n');

  return (
    <span style={{display: 'block', ...style}}>
      {lines.map((line, lineIndex) => {
        const lineStart = start + lineIndex * lineStagger;
        const progress = interpolate(frame, [lineStart, lineStart + duration], [0, 1], {
          ...clamp,
          easing: EASE_IN_OUT,
        });
        const wipePercent = (1 - progress) * 100;

        const glow = interpolate(
          frame,
          [lineStart + GLOW_DELAY, lineStart + GLOW_DELAY + duration],
          [0, 1],
          {...clamp, easing: EASE_IN_OUT},
        );
        const glowOpacity = glowColor ? Math.sin(Math.PI * glow) * 0.3 : 0;
        const glowBlur = 8 * (1 - glow);
        const glowShift = -20 + 40 * glow;

        return (
          <span key={lineIndex} style={{display: 'block', position: 'relative'}}>
            <span
              style={{
                display: 'block',
                clipPath: `inset(0 ${wipePercent}% 0 0)`,
              }}
            >
              {line === '' ? ' ' : line}
            </span>
            {glowColor ? (
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'block',
                  color: glowColor,
                  opacity: glowOpacity,
                  filter: `blur(${glowBlur}px)`,
                  transform: `translateX(${glowShift}px)`,
                  clipPath: `inset(0 ${wipePercent}% 0 0)`,
                  pointerEvents: 'none',
                }}
              >
                {line === '' ? ' ' : line}
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
};
