/**
 * Runtime validation of a compiled VideoSpec. Cheap insurance: the compiler
 * calls it on its own output, and anyone feeding --props by hand gets a clear
 * error instead of a cryptic Remotion stack trace.
 */
import type {Scene, VideoSpec} from './types.ts';
import {SCENE_TYPES} from './types.ts';

const fail = (message: string): never => {
  throw new Error(`Invalid video spec: ${message}`);
};

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export function validateVideoSpec(spec: VideoSpec): VideoSpec {
  if (!isFiniteNumber(spec.fps) || spec.fps <= 0) fail('fps must be > 0');
  if (!isFiniteNumber(spec.width) || spec.width <= 0) fail('width must be > 0');
  if (!isFiniteNumber(spec.height) || spec.height <= 0) fail('height must be > 0');
  if (!spec.theme || typeof spec.theme !== 'object') fail('theme is missing');
  if (!Array.isArray(spec.scenes) || spec.scenes.length === 0) {
    fail('scenes must be a non-empty array');
  }
  spec.scenes.forEach((scene, index) => validateScene(scene, index));
  return spec;
}

function validateScene(scene: Scene, index: number): void {
  const at = `scenes[${index}]`;
  if (!scene || typeof scene !== 'object') fail(`${at} is not an object`);
  if (!SCENE_TYPES.includes(scene.type)) fail(`${at}.type "${scene.type}" is unknown`);
  if (!isFiniteNumber(scene.durationInFrames) || scene.durationInFrames < 1) {
    fail(`${at}.durationInFrames must be >= 1`);
  }
  switch (scene.type) {
    case 'title':
      if (!scene.title) fail(`${at}.title is empty`);
      break;
    case 'archive-montage':
      if (!Array.isArray(scene.images) || scene.images.length < 1) {
        fail(`${at}.images must contain at least one image`);
      }
      break;
    case 'quote-card':
      if (!scene.quote) fail(`${at}.quote is empty`);
      break;
    case 'timeline':
      if (!Array.isArray(scene.eras) || scene.eras.length < 2) {
        fail(`${at}.eras must contain at least two eras`);
      }
      break;
    case 'data-callout':
      if (!isFiniteNumber(scene.value)) fail(`${at}.value must be a number`);
      if (!scene.caption) fail(`${at}.caption is empty`);
      break;
    case 'end-card':
      if (!scene.mark) fail(`${at}.mark is empty`);
      break;
    default: {
      const exhaustive: never = scene;
      fail(`Unhandled scene ${String(exhaustive)}`);
    }
  }
}
