import React from 'react';
import type {Theme} from '../schema/types.ts';

/** Content box inset by the theme's safe margins. */
export const SafeArea: React.FC<{
  theme: Theme;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({theme, children, style}) => (
  <div
    style={{
      position: 'absolute',
      left: theme.safe.x,
      right: theme.safe.x,
      top: theme.safe.y,
      bottom: theme.safe.y,
      ...style,
    }}
  >
    {children}
  </div>
);
