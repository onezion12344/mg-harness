import React from 'react';
import {Composition} from 'remotion';
import type {VideoSpec} from './schema/types.ts';
import {TRANSITION_FRAMES} from './schema/types.ts';
import {defaultSpec} from './demo/default-spec.ts';
import {MgVideo} from './Video.tsx';

const defaultDuration = Math.max(
  1,
  defaultSpec.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0) -
    Math.max(0, defaultSpec.scenes.length - 1) * TRANSITION_FRAMES,
);

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MgVideo"
    component={MgVideo}
    defaultProps={defaultSpec}
    durationInFrames={defaultDuration}
    fps={defaultSpec.fps}
    width={defaultSpec.width}
    height={defaultSpec.height}
    calculateMetadata={({props}) => {
      const spec = props as VideoSpec;
      const total = spec.scenes.reduce(
        (sum, scene) => sum + scene.durationInFrames,
        0,
      );
      return {
        durationInFrames: Math.max(
          1,
          total - Math.max(0, spec.scenes.length - 1) * TRANSITION_FRAMES,
        ),
        fps: spec.fps,
        width: spec.width,
        height: spec.height,
      };
    }}
  />
);
