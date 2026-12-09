import {Config} from '@remotion/cli/config';

// JPEG frames are materially faster to capture than PNG at 1080p and the
// final encode is H.264 anyway. Stills rendered by scripts/stills.mjs override
// this to PNG.
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
// Software GL path: CI runners have no GPU.
Config.setChromiumOpenGlRenderer('swangle');
