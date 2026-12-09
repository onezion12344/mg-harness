import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {Cue, FontStacks, Theme} from '../schema/types.ts';
import {withAlpha} from '../theme/theme.ts';

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

/**
 * SRT/VTT cues, styled: lower-third, accent rule on the left, theme fonts.
 * Captions are baked into the frame (no player-side subtitle track).
 */
export const CaptionsOverlay: React.FC<{
  cues: Cue[];
  theme: Theme;
  fonts: FontStacks;
}> = ({cues, theme, fonts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const cue = cues.find((entry) => ms >= entry.startMs && ms < entry.endMs);
  if (!cue) return null;

  const fadeMs = 180;
  const fadeIn = interpolate(ms, [cue.startMs, cue.startMs + fadeMs], [0, 1], clamp);
  const fadeOut = interpolate(ms, [cue.endMs - fadeMs, cue.endMs], [1, 0], clamp);
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingBottom: theme.safe.y + 40,
      }}
    >
      <div
        style={{
          opacity,
          maxWidth: 1500,
          padding: '14px 32px 16px',
          backgroundColor: withAlpha(theme.colors.bg, 0.68),
          borderLeft: `4px solid ${theme.colors.accent}`,
          color: theme.colors.paper,
          fontFamily: fonts.sans,
          fontSize: theme.type.caption,
          lineHeight: 1.5,
          letterSpacing: '0.02em',
          textAlign: 'center',
          whiteSpace: 'pre-wrap',
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};
