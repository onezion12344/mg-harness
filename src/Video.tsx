import React, {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import type {FontStacks, Scene, SceneContext, VideoSpec} from './schema/types.ts';
import {TRANSITION_FRAMES} from './schema/types.ts';
import {resolveTheme} from './theme/theme.ts';
import {loadThemeFonts} from './fonts.ts';
import {CaptionsOverlay} from './components/Captions.tsx';
import {TitleScene} from './scenes/TitleScene.tsx';
import {ArchiveMontageScene} from './scenes/ArchiveMontageScene.tsx';
import {QuoteCardScene} from './scenes/QuoteCardScene.tsx';
import {TimelineScene} from './scenes/TimelineScene.tsx';
import {DataCalloutScene} from './scenes/DataCalloutScene.tsx';
import {EndCardScene} from './scenes/EndCardScene.tsx';

/**
 * Punctuation/digits that appear in rendered output but may not appear in any
 * scene text field (quotation marks drawn by components, counter digits).
 * They are folded into the font-subset scan so nothing falls back mid-render.
 */
const GLYPH_SAMPLE =
  '“”‘’—–·《》，。、：；！？（）0123456789.,:%$+- ';

export function collectSpecText(spec: VideoSpec): string {
  const chunks: string[] = [];
  for (const scene of spec.scenes) {
    switch (scene.type) {
      case 'title':
        chunks.push(scene.kicker ?? '', scene.title, scene.subtitle ?? '');
        break;
      case 'archive-montage':
        chunks.push(
          scene.credit ?? '',
          ...scene.images.flatMap((image) => [image.caption ?? '', image.credit ?? '']),
        );
        break;
      case 'quote-card':
        chunks.push(scene.quote, scene.attribution ?? '');
        break;
      case 'timeline':
        chunks.push(
          scene.heading ?? '',
          ...scene.eras.flatMap((era) => [era.year, era.label, era.detail ?? '']),
        );
        break;
      case 'data-callout':
        chunks.push(
          scene.caption,
          scene.prefix ?? '',
          scene.suffix ?? '',
          scene.note ?? '',
          scene.source ?? '',
        );
        break;
      case 'end-card':
        chunks.push(scene.mark, scene.line ?? '', ...(scene.links ?? []));
        break;
    }
  }
  if (spec.captions) {
    chunks.push(...spec.captions.cues.map((cue) => cue.text));
  }
  return chunks.join('') + GLYPH_SAMPLE;
}

const SceneRenderer: React.FC<{scene: Scene; ctx: SceneContext}> = ({scene, ctx}) => {
  switch (scene.type) {
    case 'title':
      return <TitleScene scene={scene} ctx={ctx} />;
    case 'archive-montage':
      return <ArchiveMontageScene scene={scene} ctx={ctx} />;
    case 'quote-card':
      return <QuoteCardScene scene={scene} ctx={ctx} />;
    case 'timeline':
      return <TimelineScene scene={scene} ctx={ctx} />;
    case 'data-callout':
      return <DataCalloutScene scene={scene} ctx={ctx} />;
    case 'end-card':
      return <EndCardScene scene={scene} ctx={ctx} />;
  }
};

export const MgVideo: React.FC<VideoSpec> = (spec) => {
  const theme = useMemo(() => resolveTheme(spec.theme), [spec.theme]);
  const text = useMemo(() => collectSpecText(spec), [spec]);
  const families = useMemo<FontStacks>(
    () => loadThemeFonts(theme, text),
    [theme, text],
  );

  const fonts: FontStacks = {
    serif: `${families.serif}, ${theme.fonts.serif}, 'Songti SC', serif`,
    sans: `${families.sans}, ${theme.fonts.sans}, 'PingFang SC', sans-serif`,
  };

  const children: React.ReactNode[] = [];
  spec.scenes.forEach((scene, index) => {
    children.push(
      <TransitionSeries.Sequence
        key={`seq-${scene.id}`}
        durationInFrames={scene.durationInFrames}
      >
        <SceneRenderer scene={scene} ctx={{theme, fonts}} />
      </TransitionSeries.Sequence>,
    );
    if (index < spec.scenes.length - 1) {
      children.push(
        <TransitionSeries.Transition
          key={`tr-${scene.id}`}
          presentation={fade()}
          timing={linearTiming({durationInFrames: TRANSITION_FRAMES})}
        />,
      );
    }
  });

  return (
    <AbsoluteFill style={{backgroundColor: theme.colors.bg}}>
      <TransitionSeries>{children}</TransitionSeries>
      {spec.captions ? (
        <CaptionsOverlay cues={spec.captions.cues} theme={theme} fonts={fonts} />
      ) : null}
    </AbsoluteFill>
  );
};
