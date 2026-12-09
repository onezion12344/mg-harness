import type {VideoSpec} from '../schema/types.ts';
import {defaultTheme} from '../theme/default-theme.ts';

/**
 * Props used by Remotion Studio when no --props file is passed, and a sanity
 * baseline for the composition metadata. Render pipelines always pass the
 * compiler output instead.
 */
export const defaultSpec: VideoSpec = {
  fps: 30,
  width: 1920,
  height: 1080,
  theme: defaultTheme,
  meta: {title: 'mg-harness default', slug: 'default'},
  captions: null,
  scenes: [
    {
      id: 's01-title',
      type: 'title',
      durationInFrames: 90,
      kicker: 'MG HARNESS',
      title: '默认示例',
      subtitle: '用 npm run dev 打开，或编译自己的脚本',
      align: 'center',
    },
    {
      id: 's02-end-card',
      type: 'end-card',
      durationInFrames: 90,
      mark: 'ONEZION STUDIO',
      line: 'AI 工具与自动化',
      links: ['onezion.top'],
    },
  ],
};
