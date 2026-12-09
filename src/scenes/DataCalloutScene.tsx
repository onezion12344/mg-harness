import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {DataCalloutScene as DataCalloutSceneType, SceneContext} from '../schema/types.ts';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {FadeIn} from '../components/TextReveal.tsx';
import {withAlpha} from '../theme/theme.ts';

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

const formatterFor = (decimals: number): Intl.NumberFormat =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** Big stat with counter animation, caption, note and source line. */
export const DataCalloutScene: React.FC<{
  scene: DataCalloutSceneType;
  ctx: SceneContext;
}> = ({scene, ctx}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {theme, fonts} = ctx;
  const counterStart = 8;
  const counterDuration = Math.max(24, Math.round(durationInFrames * 0.5));
  const progress = interpolate(
    frame,
    [counterStart, counterStart + counterDuration],
    [0, 1],
    {...clamp, easing: Easing.out(Easing.cubic)},
  );
  const shown = scene.value * progress;
  const formatted = formatterFor(scene.decimals).format(shown);
  const underline = interpolate(
    frame,
    [counterStart + Math.round(counterDuration * 0.35), counterStart + counterDuration + 8],
    [0, 1],
    clamp,
  ).toFixed(4);

  return (
    <SceneShell theme={theme}>
      <SafeArea
        theme={theme}
        style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}
      >
        <FadeIn start={2}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{width: 40, height: 2, backgroundColor: theme.colors.accent}} />
            <span
              style={{
                fontFamily: fonts.sans,
                fontSize: 28,
                letterSpacing: '0.2em',
                color: theme.colors.muted,
              }}
            >
              {scene.caption}
            </span>
          </div>
        </FadeIn>

        <div style={{display: 'flex', alignItems: 'baseline', marginTop: 18}}>
          {scene.prefix ? (
            <span
              style={{
                fontFamily: fonts.serif,
                fontSize: Math.round(theme.type.stat * 0.42),
                color: theme.colors.accent,
                marginRight: 14,
              }}
            >
              {scene.prefix.trim()}
            </span>
          ) : null}
          <span
            style={{
              fontFamily: fonts.serif,
              fontSize: theme.type.stat,
              fontWeight: 600,
              lineHeight: 1,
              color: theme.colors.ink,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.01em',
            }}
          >
            {formatted}
          </span>
          {scene.suffix ? (
            <span
              style={{
                fontFamily: fonts.serif,
                fontSize: Math.round(theme.type.stat * 0.34),
                color: theme.colors.accent,
                marginLeft: 18,
              }}
            >
              {scene.suffix.trim()}
            </span>
          ) : null}
        </div>

        <div
          style={{
            marginTop: 12,
            width: `${Number(underline) * 52}%`,
            maxWidth: 620,
            height: 3,
            background: `linear-gradient(90deg, ${theme.colors.accent}, ${withAlpha(theme.colors.accent, 0)})`,
          }}
        />

        {scene.note ? (
          <FadeIn start={counterStart + Math.round(counterDuration * 0.45)} style={{marginTop: 40}}>
            <div
              style={{
                fontFamily: fonts.sans,
                fontSize: theme.type.body,
                lineHeight: 1.65,
                color: theme.colors.muted,
                maxWidth: 1180,
              }}
            >
              {scene.note}
            </div>
          </FadeIn>
        ) : null}

        {scene.source ? (
          <div
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              fontFamily: fonts.sans,
              fontSize: theme.type.small,
              letterSpacing: '0.08em',
              color: withAlpha(theme.colors.muted, 0.8),
            }}
          >
            {scene.source}
          </div>
        ) : null}
      </SafeArea>
    </SceneShell>
  );
};
