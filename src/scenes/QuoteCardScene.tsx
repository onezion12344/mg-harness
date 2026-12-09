import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {QuoteCardScene as QuoteCardSceneType, SceneContext} from '../schema/types.ts';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {CharReveal, FadeIn} from '../components/TextReveal.tsx';
import {withAlpha} from '../theme/theme.ts';

export const QuoteCardScene: React.FC<{
  scene: QuoteCardSceneType;
  ctx: SceneContext;
}> = ({scene, ctx}) => {
  const {theme, fonts} = ctx;
  const length = Array.from(scene.quote).length;
  const quoteSize =
    length > 52
      ? Math.round(theme.type.quote * 0.78)
      : length > 34
        ? Math.round(theme.type.quote * 0.9)
        : theme.type.quote;
  const attributionStart = 8 + length * 1.5 + 24;

  return (
    <SceneShell theme={theme}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(58% 52% at 50% 54%, ${withAlpha(
            theme.colors.accent,
            0.07,
          )} 0%, rgba(0, 0, 0, 0) 100%)`,
        }}
      />
      <SafeArea
        theme={theme}
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <FadeIn start={2} duration={18}>
          <div
            style={{
              fontFamily: fonts.serif,
              fontSize: 250,
              lineHeight: 0.55,
              height: 110,
              color: withAlpha(theme.colors.accent, 0.24),
              textAlign: 'center',
            }}
          >
            “
          </div>
        </FadeIn>
        <CharReveal
          text={scene.quote}
          start={8}
          stagger={1.5}
          duration={20}
          style={{
            fontFamily: fonts.serif,
            fontSize: quoteSize,
            fontWeight: 500,
            lineHeight: 1.55,
            letterSpacing: '0.02em',
            color: theme.colors.ink,
            textAlign: 'center',
            maxWidth: 1480,
          }}
        />
        {scene.attribution ? (
          <FadeIn start={attributionStart} style={{marginTop: 54}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
              <div
                style={{width: 38, height: 1, backgroundColor: theme.colors.accent}}
              />
              <span
                style={{
                  fontFamily: fonts.sans,
                  fontSize: theme.type.attribution,
                  letterSpacing: '0.14em',
                  color: theme.colors.muted,
                }}
              >
                {scene.attribution}
              </span>
            </div>
          </FadeIn>
        ) : null}
      </SafeArea>
    </SceneShell>
  );
};
