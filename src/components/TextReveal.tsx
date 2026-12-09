import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

/**
 * Per-character reveal. Works for CJK (no word boundaries) and Latin alike;
 * newlines in `text` become separate lines. Characters rise and fade in
 * sequence, which reads as a typing/printing feel rather than a slide.
 */
export const CharReveal: React.FC<{
  text: string;
  start?: number;
  stagger?: number;
  duration?: number;
  style?: React.CSSProperties;
}> = ({text, start = 0, stagger = 1.2, duration = 14, style}) => {
  const frame = useCurrentFrame();
  let index = 0;
  const lines = text.split('\n');

  return (
    <span style={style}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex} style={{display: 'block', minHeight: '1em'}}>
          {Array.from(line).map((char) => {
            const charIndex = index++;
            const from = start + charIndex * stagger;
            const progress = interpolate(frame, [from, from + duration], [0, 1], clamp);
            return (
              <span
                key={charIndex}
                style={{
                  display: 'inline-block',
                  whiteSpace: 'pre-wrap',
                  opacity: progress,
                  transform: `translateY(${(1 - progress) * 0.32}em)`,
                }}
              >
                {char === ' ' ? ' ' : char}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
};

/** Simple fade + rise for non-text elements. */
export const FadeIn: React.FC<{
  start: number;
  duration?: number;
  rise?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({start, duration = 16, rise = 0.3, children, style}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [start, start + duration], [0, 1], clamp);
  return (
    <div
      style={{
        opacity: progress,
        transform: `translateY(${(1 - progress) * rise}em)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Accent rule that draws itself in. */
export const Rule: React.FC<{
  start: number;
  width: number;
  color: string;
  duration?: number;
  thickness?: number;
  style?: React.CSSProperties;
}> = ({start, width, color, duration = 22, thickness = 1, style}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [start, start + duration], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        width: width * progress,
        height: thickness,
        backgroundColor: color,
        opacity: Math.min(1, progress * 1.6),
        ...style,
      }}
    />
  );
};
