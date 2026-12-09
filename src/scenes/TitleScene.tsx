import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {SceneContext, TitleScene as TitleSceneType} from '../schema/types.ts';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {CharReveal, Rule} from '../components/TextReveal.tsx';

export const TitleScene: React.FC<{scene: TitleSceneType; ctx: SceneContext}> = ({
  scene,
  ctx,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {theme, fonts} = ctx;
  const centered = scene.align === 'center';
  const zoom = interpolate(frame, [0, durationInFrames], [1.04, 1], {
    extrapolateRight: 'clamp',
  });
  const titleLength = Array.from(scene.title).length;
  const subtitleStart = 12 + Math.min(96, titleLength * 1.8 * 0.7);

  return (
    <SceneShell theme={theme}>
      <AbsoluteFill style={{transform: `scale(${zoom})`}}>
        <SafeArea
          theme={theme}
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: centered ? 'center' : 'flex-start',
            textAlign: centered ? 'center' : 'left',
          }}
        >
          {scene.kicker ? (
            <CharReveal
              text={scene.kicker}
              start={6}
              stagger={1.4}
              style={{
                fontFamily: fonts.sans,
                fontSize: theme.type.kicker,
                fontWeight: 500,
                letterSpacing: '0.42em',
                textTransform: 'uppercase',
                color: theme.colors.accent,
              }}
            />
          ) : null}
          <Rule
            start={16}
            width={centered ? 132 : 104}
            color={theme.colors.accent}
            style={{marginTop: 28, marginBottom: 36}}
          />
          <CharReveal
            text={scene.title}
            start={10}
            stagger={1.8}
            duration={18}
            style={{
              fontFamily: fonts.serif,
              fontSize: theme.type.title,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: '0.03em',
              color: theme.colors.ink,
            }}
          />
          {scene.subtitle ? (
            <CharReveal
              text={scene.subtitle}
              start={subtitleStart}
              stagger={1.1}
              style={{
                fontFamily: fonts.sans,
                fontSize: theme.type.subtitle,
                fontWeight: 400,
                letterSpacing: '0.08em',
                color: theme.colors.muted,
                marginTop: 32,
              }}
            />
          ) : null}
        </SafeArea>
      </AbsoluteFill>
    </SceneShell>
  );
};
