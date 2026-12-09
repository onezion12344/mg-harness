# Scenes: implementation & provenance

## Scene catalog

| Type | What it does | Implementation |
| --- | --- | --- |
| `title` | Typographic title card: kicker, accent rule, serif headline, subtitle; slow push-in. | Original, `src/scenes/TitleScene.tsx` |
| `archive-montage` | 2–6 stills with crossfades and Ken Burns pan/zoom, film grain, animated light leaks, optional sepia, per-image captions and credit. | Original, `src/scenes/ArchiveMontageScene.tsx` |
| `quote-card` | Pull-quote typography: oversized opening quote glyph, per-character reveal, attribution rule. | Original, `src/scenes/QuoteCardScene.tsx` |
| `timeline` | Horizontal era rail that draws itself; markers pop in with year/label/detail. | Original, `src/scenes/TimelineScene.tsx` |
| `data-callout` | Big stat with counter animation, prefix/suffix, note, source line. | Original, `src/scenes/DataCalloutScene.tsx` |
| `end-card` | Studio mark (diamond), letterspaced name, tagline, links; fades to black. | Original, `src/scenes/EndCardScene.tsx` |

All colours, fonts, sizes, safe margins, grain and vignette values are theme
parameters — no scene hardcodes visual constants or content.

## External templates and assets

**v0 uses no third-party motion templates or Lottie files.** Every scene is written
for this repo. This is deliberate: the harness owns its rendering path, so there is
no upstream template licence to track per scene.

If an external template, Lottie animation or motion asset is ever pulled in, it must
be recorded here **before** it is merged, with the columns below. Accepted licences
are MIT, Apache-2.0, CC0 and CC-BY (BOM permitting). Anything else is rejected.

| Source | What was used | Licence | Where |
| --- | --- | --- | --- |
| _(none yet)_ | | | |

## Third-party components used by the harness

| Component | Licence | Notes |
| --- | --- | --- |
| `remotion`, `@remotion/cli`, `@remotion/renderer`, `@remotion/bundler`, `@remotion/google-fonts`, `@remotion/transitions` | [Remotion License](https://www.remotion.dev/license) | Free for individuals and companies ≤3 employees; not MIT. |
| `react`, `react-dom` | MIT | |
| Noto Serif SC / Noto Sans SC (Google Fonts) | SIL OFL 1.1 | Loaded at render time; only used unicode chunks are fetched. |
| Demo stills (`public/demo/ai-history/stills/*.svg`) | Original, MIT | Generated plates, not photographs. Labelled as such on screen. |
| Demo music | Original, generated at render time by `scripts/mix-audio.mjs` (ffmpeg synthesis) | No audio files in git. |

## Asset policy

- No copyrighted stills, footage, music or fonts in the repo or in CI caches.
- Documentary imagery must be public-domain / CC0 / CC-BY (or client-supplied with
  a signed licence) and credited on screen when the licence requires attribution.
- The demo uses generated placeholder cards on purpose, so the repository stays
  clean of rights questions.
