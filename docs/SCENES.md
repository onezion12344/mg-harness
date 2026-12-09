# Scenes: implementation & provenance

## Scene catalog

| Type | What it does | Implementation |
| --- | --- | --- |
| `title` | Typographic title card: kicker, accent rule, serif headline, subtitle; slow push-in. `reveal=mask` swaps the headline and supporting text for an OpenMotion-derived clip-path mask wipe with a soft glow sweep. | Original, `src/scenes/TitleScene.tsx`; mask variant adapts OpenMotion *Text Reveal* (see table below) |
| `archive-montage` | 2–6 stills with crossfades and Ken Burns pan/zoom, film grain, animated light leaks, optional sepia, per-image captions and credit. | Original, `src/scenes/ArchiveMontageScene.tsx` |
| `quote-card` | Pull-quote typography: oversized opening quote glyph, per-character reveal, attribution rule. | Original, `src/scenes/QuoteCardScene.tsx` |
| `timeline` | Horizontal era rail that draws itself; markers pop in with year/label/detail. | Original, `src/scenes/TimelineScene.tsx` |
| `data-callout` | Big stat with counter animation, prefix/suffix, note, source line. | Original, `src/scenes/DataCalloutScene.tsx` |
| `end-card` | Studio mark (diamond), letterspaced name, tagline, links; fades to black. | Original, `src/scenes/EndCardScene.tsx` |

All colours, fonts, sizes, safe margins, grain and vignette values are theme
parameters — no scene hardcodes visual constants or content.

## External templates and assets

The harness ships **one adapted third-party motion template** — OpenMotion's
*Text Reveal*, used by `reveal=mask` on the `title` scene and by the
`template-openmotion` theme. It is recorded in the table below before merge, as
required. Every other scene is written for this repo: the harness owns its
rendering path, so there is no other upstream template licence to track.

If an external template, Lottie animation or motion asset is ever pulled in, it must
be recorded here **before** it is merged, with the columns below. Accepted licences
are MIT, Apache-2.0, CC0 and CC-BY (BOM permitting). Anything else is rejected.

| Source | What was used | Licence | Where |
| --- | --- | --- | --- |
| **OpenMotion** — "Text Reveal" (`tpl-text-reveal`), <https://github.com/Yuan-ManX/open-motion>, commit `a3ef0d3`, file `open-motion/src/motion/templates/textReveal.ts` | Keyframe specification + motion character only: 1400 ms left→right `clip-path: inset(0 100% 0 0 → 0 0 0 0)` wipe on `ease-in-out`, plus a 200 ms-delayed soft-glow duplicate text (8 px→0 blur, −20→+20 px sweep, 0→0.3→0 opacity). Reimplemented as frame-driven Remotion interpolation; palette/type are ours, no code or assets copied. | MIT, © 2026 Yuan-Man | `src/components/MaskWipe.tsx`, `themes/template-openmotion.json`, `demos/ai-history-openmotion/` |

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
