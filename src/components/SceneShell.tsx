import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Theme} from '../schema/types.ts';
import {Grain} from './Grain.tsx';
import {Vignette} from './Vignette.tsx';

/**
 * Every scene renders inside a SceneShell: theme background, an optional
 * background layer (images, gradients), then grain + vignette on top.
 */
export const SceneShell: React.FC<{
  theme: Theme;
  children: React.ReactNode;
  background?: React.ReactNode;
}> = ({theme, children, background}) => (
  <AbsoluteFill
    style={{backgroundColor: theme.colors.bg, overflow: 'hidden'}}
  >
    {background}
    {children}
    <Grain theme={theme} />
    <Vignette theme={theme} />
  </AbsoluteFill>
);
