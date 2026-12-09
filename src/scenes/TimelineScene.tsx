import React from 'react';
import {
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {SceneContext, TimelineScene as TimelineSceneType} from '../schema/types.ts';
import {SafeArea} from '../components/SafeArea.tsx';
import {SceneShell} from '../components/SceneShell.tsx';
import {FadeIn} from '../components/TextReveal.tsx';
import {withAlpha} from '../theme/theme.ts';

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

/**
 * Horizontal era timeline: a rail draws itself left to right, each era's
 * marker pops in as the line reaches it, year above / label below.
 */
export const TimelineScene: React.FC<{
  scene: TimelineSceneType;
  ctx: SceneContext;
}> = ({scene, ctx}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {theme, fonts} = ctx;
  const eras = scene.eras;
  const count = eras.length;
  const lineStart = 8;
  const lineDuration = Math.max(24, Math.round(durationInFrames * 0.42));
  const lineProgress = interpolate(frame, [lineStart, lineStart + lineDuration], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  // Keep the rail and every label inside the safe area: markers span 7%–93%.
  const inset = 7;
  const span = 100 - inset * 2;
  const fraction = (index: number): number =>
    count === 1 ? 0.5 : index / (count - 1);
  const position = (index: number): number => inset + fraction(index) * span;
  const showDetails = count <= 5;
  const labelWidth = Math.min(300, Math.max(170, Math.floor(1660 / count) - 16));

  return (
    <SceneShell theme={theme}>
      <SafeArea theme={theme} style={{display: 'flex', flexDirection: 'column'}}>
        {scene.heading ? (
          <FadeIn start={4}>
            <div
              style={{
                fontFamily: fonts.sans,
                fontSize: theme.type.kicker,
                letterSpacing: '0.4em',
                textTransform: 'uppercase',
                color: theme.colors.accent,
              }}
            >
              {scene.heading}
            </div>
          </FadeIn>
        ) : null}

        <div style={{position: 'relative', flex: 1, marginTop: scene.heading ? 48 : 0}}>
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${inset}%`,
              right: `${inset}%`,
              height: 2,
              backgroundColor: withAlpha(theme.colors.ink, 0.13),
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${inset}%`,
              width: `${(lineProgress * span).toFixed(3)}%`,
              height: 2,
              background: `linear-gradient(90deg, ${theme.colors.accentSoft}, ${theme.colors.accent})`,
            }}
          />
          {lineProgress > 0 && lineProgress < 1 ? (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: `${(inset + lineProgress * span).toFixed(3)}%`,
                width: 12,
                height: 12,
                marginLeft: -6,
                marginTop: -6,
                borderRadius: '50%',
                backgroundColor: theme.colors.accent,
                boxShadow: `0 0 24px 8px ${withAlpha(theme.colors.accent, 0.35)}`,
              }}
            />
          ) : null}

          {eras.map((era, index) => {
            const appearAt = lineStart + fraction(index) * lineDuration - 6;
            const progress = interpolate(frame, [appearAt, appearAt + 16], [0, 1], clamp);
            const left = `${position(index)}%`;
            const shared = {
              position: 'absolute' as const,
              left,
              width: labelWidth,
              transform: `translateX(-50%) translateY(${(1 - progress) * 16}px)`,
              opacity: progress,
              textAlign: 'center' as const,
            };

            return (
              <React.Fragment key={`${era.year}-${index}`}>
                <div style={{...shared, bottom: 'calc(50% + 36px)'}}>
                  <div
                    style={{
                      fontFamily: fonts.serif,
                      fontSize: count > 6 ? 38 : 46,
                      fontWeight: 600,
                      color: theme.colors.accent,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {era.year}
                  </div>
                </div>
                <div style={{...shared, top: 'calc(50% + 32px)'}}>
                  <div
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: count > 6 ? 22 : 25,
                      fontWeight: 500,
                      color: theme.colors.ink,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {era.label}
                  </div>
                  {showDetails && era.detail ? (
                    <div
                      style={{
                        fontFamily: fonts.sans,
                        fontSize: 19,
                        lineHeight: 1.5,
                        color: theme.colors.muted,
                        marginTop: 8,
                      }}
                    >
                      {era.detail}
                    </div>
                  ) : null}
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left,
                    top: '50%',
                    width: 10,
                    height: 10,
                    marginLeft: -5,
                    marginTop: -5,
                    transform: `rotate(45deg) scale(${progress})`,
                    backgroundColor: theme.colors.accent,
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>
      </SafeArea>
    </SceneShell>
  );
};
