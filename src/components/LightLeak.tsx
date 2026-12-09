import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/**
 * Warm film light leaks drifting across archive imagery. Screen-blended so it
 * reads as exposure on the footage rather than a flat overlay.
 */
export const LightLeak: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const t = durationInFrames > 1 ? frame / (durationInFrames - 1) : 0;
  // Screen blend is additive on dark footage but barely lifts light paper —
  // keep these low so archive plates never blow out.
  const left = interpolate(t, [0, 0.35, 0.7, 1], [0.08, 0.22, 0.12, 0.06]);
  const right = interpolate(t, [0, 0.5, 1], [0.14, 0.06, 0.11]);
  const drift = interpolate(t, [0, 1], [-6, 6]);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      <div
        style={{
          position: 'absolute',
          left: '-18%',
          top: '-28%',
          width: '70%',
          height: '120%',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 40% 40%, rgba(255, 146, 64, 0.78), rgba(255, 88, 18, 0.3) 45%, rgba(255, 88, 18, 0) 72%)',
          filter: 'blur(60px)',
          opacity: left,
          transform: `translateX(${drift}%) rotate(-8deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: '-22%',
          bottom: '-30%',
          width: '62%',
          height: '110%',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 60% 60%, rgba(255, 116, 48, 0.6), rgba(255, 80, 20, 0.22) 50%, rgba(255, 80, 20, 0) 75%)',
          filter: 'blur(70px)',
          opacity: right,
          transform: `translateY(${-drift}%)`,
        }}
      />
    </AbsoluteFill>
  );
};
