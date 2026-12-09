import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Theme} from '../schema/types.ts';

export const Vignette: React.FC<{theme: Theme}> = ({theme}) => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: `radial-gradient(ellipse 78% 72% at 50% 48%, rgba(0, 0, 0, 0) 42%, rgba(0, 0, 0, ${theme.vignette}) 100%)`,
    }}
  />
);
