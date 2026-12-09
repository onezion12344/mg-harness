import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Theme} from '../schema/types.ts';

const NOISE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260">' +
  '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>' +
  '<feColorMatrix type="saturate" values="0"/></filter>' +
  '<rect width="260" height="260" filter="url(#n)"/></svg>';
const NOISE_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(NOISE_SVG)}`;

/** Deterministic pseudo-random in [0, 1). */
const rand = (seed: number): number => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/**
 * Film grain: one tiled procedural-noise texture, re-offset at the theme's
 * grain fps. Cheap enough for CPU-only rendering, unlike per-frame turbulence.
 */
export const Grain: React.FC<{theme: Theme}> = ({theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const grainFps = theme.grain.fps > 0 ? theme.grain.fps : 12;
  const step = Math.floor((frame / fps) * grainFps);
  const x = Math.round(rand(step + 1) * 260);
  const y = Math.round(rand(step + 41) * 260);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        opacity: theme.grain.opacity,
        mixBlendMode: 'overlay',
        backgroundImage: `url("${NOISE_URL}")`,
        backgroundSize: '260px 260px',
        backgroundPosition: `${x}px ${y}px`,
        transform: 'scale(1.06)',
      }}
    />
  );
};
