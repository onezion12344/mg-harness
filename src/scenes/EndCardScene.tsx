import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {EndCardScene as EndCardSceneType, SceneContext} from '../schema/types.ts';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {CharReveal, FadeIn, Rule} from '../components/TextReveal.tsx';

/** Studio mark + tagline + links, with a slow fade to black on the tail. */
export const EndCardScene: React.FC<{
  scene: EndCardSceneType;
  ctx: SceneContext;
}> = ({scene, ctx}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {theme, fonts} = ctx;
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 24, durationInFrames],
    [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const zoom = interpolate(frame, [0, durationInFrames], [1.02, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <SceneShell theme={theme}>
      <AbsoluteFill style={{transform: `scale(${zoom})`}}>
        <SafeArea
          theme={theme}
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <FadeIn start={2} duration={20}>
            <svg width={64} height={64} viewBox="0 0 64 64" style={{display: 'block'}}>
              <rect
                x={17}
                y={17}
                width={30}
                height={30}
                fill="none"
                stroke={theme.colors.accent}
                strokeWidth={2}
                transform="rotate(45 32 32)"
              />
              <circle cx={32} cy={32} r={4.5} fill={theme.colors.accent} />
            </svg>
          </FadeIn>

          <CharReveal
            text={scene.mark}
            start={10}
            stagger={1.6}
            style={{
              marginTop: 34,
              fontFamily: fonts.sans,
              fontSize: 24,
              fontWeight: 500,
              letterSpacing: '0.52em',
              textTransform: 'uppercase',
              color: theme.colors.accent,
            }}
          />

          <Rule
            start={26}
            width={120}
            color={theme.colors.accent}
            style={{marginTop: 30, marginBottom: 34}}
          />

          {scene.line ? (
            <CharReveal
              text={scene.line}
              start={30}
              stagger={1.4}
              duration={18}
              style={{
                fontFamily: fonts.serif,
                fontSize: 58,
                fontWeight: 500,
                lineHeight: 1.3,
                letterSpacing: '0.06em',
                color: theme.colors.ink,
                textAlign: 'center',
              }}
            />
          ) : null}

          {scene.links && scene.links.length > 0 ? (
            <FadeIn start={46} style={{marginTop: 44}}>
              <div
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 23,
                  letterSpacing: '0.16em',
                  color: theme.colors.muted,
                }}
              >
                {scene.links.join('   ·   ')}
              </div>
            </FadeIn>
          ) : null}
        </SafeArea>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          backgroundColor: theme.colors.bg,
          opacity: fadeOut,
          pointerEvents: 'none',
        }}
      />
    </SceneShell>
  );
};
