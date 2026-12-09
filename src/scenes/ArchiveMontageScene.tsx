import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {
  KenBurnsMotion,
  SceneContext,
  ArchiveMontageScene as ArchiveMontageSceneType,
} from '../schema/types.ts';
import {LightLeak} from '../components/LightLeak.tsx';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {withAlpha} from '../theme/theme.ts';

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

function motionTransform(motion: KenBurnsMotion, progress: number): React.CSSProperties {
  switch (motion) {
    case 'in':
      return {transform: `scale(${(1.05 + progress * 0.11).toFixed(4)})`};
    case 'out':
      return {transform: `scale(${(1.16 - progress * 0.11).toFixed(4)})`};
    case 'left':
      return {
        transform: `scale(1.14) translateX(${((0.5 - progress) * 4).toFixed(3)}%)`,
      };
    case 'right':
      return {
        transform: `scale(1.14) translateX(${((progress - 0.5) * 4).toFixed(3)}%)`,
      };
  }
}

/**
 * 2–6 stills, crossfaded, each with a Ken Burns move, film grain, optional
 * light leaks and sepia grade, plus per-image caption and credit.
 */
export const ArchiveMontageScene: React.FC<{
  scene: ArchiveMontageSceneType;
  ctx: SceneContext;
}> = ({scene, ctx}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {theme, fonts} = ctx;
  const count = scene.images.length;
  const per = durationInFrames / count;
  const fade = 16;

  return (
    <SceneShell
      theme={theme}
      background={scene.lightLeak ? <LightLeak /> : null}
    >
      {scene.images.map((image, index) => {
        const local = frame - index * per;
        if (local < -1 || local > per + fade) return null;

        const fadeIn = interpolate(local, [0, fade], [0, 1], clamp);
        const fadeOutStart = Math.max(0, Math.min(per - fade, per));
        const fadeOut = interpolate(local, [fadeOutStart, per + 2], [1, 0], clamp);
        const opacity = Math.min(fadeIn, fadeOut);
        const progress = interpolate(local, [0, Math.max(1, per + fade)], [0, 1], clamp);
        const motion: KenBurnsMotion =
          image.motion ??
          (scene.motion === 'alternate'
            ? index % 2 === 0
              ? 'in'
              : 'out'
            : scene.motion);
        const captionOpacity = interpolate(local, [fade, fade + 16], [0, 1], clamp);

        return (
          <AbsoluteFill key={`${image.src}-${index}`} style={{opacity}}>
            <Img
              src={staticFile(image.src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                ...motionTransform(motion, progress),
                filter: scene.sepia
                  ? 'sepia(0.45) saturate(0.92) contrast(1.03) brightness(1.08)'
                  : 'saturate(0.92) contrast(1.03) brightness(1.02)',
              }}
            />
            {image.caption ? (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: '40%',
                  background:
                    'linear-gradient(to top, rgba(6, 4, 3, 0.68), rgba(6, 4, 3, 0))',
                }}
              />
            ) : null}
            <SafeArea theme={theme} style={{display: 'flex', alignItems: 'flex-end'}}>
              <div style={{opacity: captionOpacity}}>
                {image.caption ? (
                  <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
                    <div
                      style={{
                        width: 46,
                        height: 2,
                        backgroundColor: theme.colors.accent,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: fonts.sans,
                        fontSize: theme.type.body,
                        letterSpacing: '0.12em',
                        color: theme.colors.paper,
                      }}
                    >
                      {image.caption}
                    </span>
                  </div>
                ) : null}
                {image.credit ?? scene.credit ? (
                  <div
                    style={{
                      marginTop: 10,
                      fontFamily: fonts.sans,
                      fontSize: theme.type.small,
                      color: withAlpha(theme.colors.paper, 0.72),
                      letterSpacing: '0.08em',
                    }}
                  >
                    {image.credit ?? scene.credit}
                  </div>
                ) : null}
              </div>
            </SafeArea>
          </AbsoluteFill>
        );
      })}
    </SceneShell>
  );
};
