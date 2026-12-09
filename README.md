# mg-harness

Script-to-video motion-graphics harness built on [Remotion 4](https://www.remotion.dev).
You write a table of scenes; the harness compiles it to Remotion props, renders
1920×1080 @ 30 fps, and produces a finished MP4/WebM with baked styled captions
and a mixed, loudness-normalized audio bed.

Rendering happens **only in GitHub Actions** — the repo never needs to build on
a laptop or a small VPS.

```
VIDEO-SCRIPT.md ──compile──▶ build/props.json ─────Remotion────▶ video-silent.mp4 ─┐
     or .json           └──▶ build/audio-manifest.json ──ffmpeg──▶ audio-master.wav ─┼─post─▶ mp4 / webm / poster
                                                                                    ┘
```

## What's in the box

- **Scene schema** — a video is an ordered list of scenes (`type` + params +
  `durationInFrames`), plus a theme. Colours, fonts, sizes and safe margins all
  come from the theme JSON; scenes hardcode no content.
- **Six scene templates (v0)** — `title`, `archive-montage`, `quote-card`,
  `timeline`, `data-callout`, `end-card`. See [docs/SCENES.md](docs/SCENES.md).
- **OpenMotion-derived theme + motion** — `themes/template-openmotion.json` is a
  second editorial look (cool near-black, sans-only display type, one electric
  accent), and `reveal=mask` on a `title` scene adds a clip-path mask wipe with
  a soft glow sweep, adapted from [OpenMotion](https://github.com/Yuan-ManX/open-motion)'s
  *Text Reveal* template (MIT). See [Attribution](#attribution).
- **Script compiler** — accept a `VIDEO-SCRIPT.md` table (timecode, type, text,
  assets, params) or an authoring `.json`; emits Remotion props and an audio
  manifest.
- **Audio pipeline** — per-scene VO slot, music bed with ffmpeg `sidechaincompress`
  ducking, two-pass `loudnorm` to −14 LUFS / −1.3 dBTP, AAC 192 kbps.
- **Captions** — SRT/VTT parsed at compile time, rendered as styled subtitles
  (theme fonts/colours) and baked into the frame.
- **CI review gate** — every PR renders one still per scene plus a contact sheet
  as artifacts; the `render` workflow produces MP4 (H.264 crf18), WebM (VP9) and
  a poster.

## Quickstart

```bash
npm install
npm run compile -- demos/ai-history/VIDEO-SCRIPT.md   # -> build/props.json, build/audio-manifest.json
npm run dev                                            # Remotion Studio on the compiled props
```

Rendering is CI-only:

| Workflow | Trigger | Output |
| --- | --- | --- |
| `ci` | PR / push to `main` / manual | typecheck + one still per scene + contact sheet (artifact `stills`) |
| `render` | Actions → Run workflow / tag `v*` | `out/<demo>.mp4`, `.webm`, `-poster.jpg` (artifact `render-output`; release assets on tags) |

## Writing a script table

`demos/ai-history/VIDEO-SCRIPT.md` is a working 50-second example:

```md
## Meta

- fps: 30
- size: 1920x1080
- theme: themes/documentary.json
- music: generated:ambient
- captions: demos/ai-history/captions.srt

## Scenes

| Timecode | Type | Text | Assets | Params |
| --- | --- | --- | --- | --- |
| 00:00–00:06 | title | ONEZION STUDIO / AI 发展史 / 从规则到推理 | | align=center |
| 00:06–00:18 | archive-montage | 规则的年代 / 连接的年代 | demo/ai-history/stills/1956.svg, demo/ai-history/stills/1986.svg | sepia=true |
| 00:18–00:26 | quote-card | 机器常常令我惊讶。 / 艾伦·图灵，1950 | | |
| 00:26–00:36 | timeline | | | eras=1956=达特茅斯会议,1986=反向传播,2012=AlexNet |
| 00:36–00:44 | data-callout | GPT-3 的参数量 | | value=1750; suffix=亿; source=OpenAI，2020 |
| 00:44–00:52 | end-card | AI 工具与自动化 | | mark=ONEZION STUDIO; links=onezion.top |
```

Rules of thumb:

- Timecodes: `mm:ss–mm:ss` or `hh:mm:ss–hh:mm:ss` (`–`, `—`, `-` or `~`).
- `Text` fields use ` / ` as the separator (title: `kicker / title / subtitle`;
  quote: `quote / attribution`; montage: one caption per image).
- `Assets` are comma-separated paths **relative to `public/`**.
- `Params` are `key=value` pairs separated by `;`.
- Duration per scene comes from the timecode; with 12-frame crossfades the final
  runtime is `sum(durations) − (scenes−1) × 12` frames.

Full reference: [docs/scene-schema.md](docs/scene-schema.md).

## Audio pipeline

Remotion renders the picture silent. `scripts/mix-audio.mjs` then:

1. resolves the music bed — a file, or `generated:ambient` (a slow pad synthesized
   with ffmpeg so the repo stays free of audio binaries);
2. delays each scene's VO file to its scene start and mixes the VO bus;
3. ducks the music with `sidechaincompress` keyed by the VO bus (threshold/ratio
   from the manifest; off when `duck=false`);
4. runs two-pass `loudnorm` to the target (default `-14` LUFS, `-1.3` dBTP) and
   writes a 48 kHz PCM master.

`scripts/post.mjs` muxes that master into the H.264 render as AAC 192 kbps,
then encodes WebM (VP9 + Opus) and a poster frame.

VO slots are declared per scene: add `vo=assets/vo/s01.mp3` (repo-relative) to a
row's params. TTS generation itself is out of scope for v0 — Kokoro on box1 or
`edge-tts` produce the files.

## Fonts

Noto Serif SC + Noto Sans SC via `@remotion/google-fonts`. Google splits Noto SC
into ~100 unicode-range chunks; `src/fonts.ts` scans the text the video will
actually render and downloads only the chunks covering those code points (one
variable file per chunk covers all weights). Adding another Google Font = one
import + one registry entry.

## Project layout

```
src/
  schema/types.ts        VideoSpec, Scene, Theme, AudioManifest
  schema/validate.ts     runtime validation of compiled props
  compiler/              markdown + srt parsers, script -> props compiler
  theme/                 default theme, merge/alpha helpers
  fonts.ts               subset-aware Google Fonts loader
  components/            grain, vignette, light leak, safe area, captions, reveals
  scenes/                six scene templates
  Video.tsx              scene list -> TransitionSeries + captions overlay
  Root.tsx               Composition + calculateMetadata (duration from props)
scripts/
  compile.ts             CLI compiler
  stills.mjs             review stills + contact sheet (uses @remotion/renderer)
  mix-audio.mjs          music/VO mix, ducking, loudness normalization
  post.mjs               mux, WebM, poster
demos/ai-history/        demo script table, captions, JSON authoring example
demos/ai-history-openmotion/  same cut in the OpenMotion-derived theme (reveal=mask)
themes/                  documentary + template-openmotion themes (see themes/README.md)
public/                  assets served by Remotion (staticFile)
docs/                    scene reference, provenance + licenses
```

## Themes and the OpenMotion-derived look

`themes/documentary.json` is the warm serif look the `ai-history` demo was
built for. `themes/template-openmotion.json` is a second, deliberately
different look for typographic essay/documentary teasers: cool near-black
canvas (`#0b0d12`), `#f4f6fb` ink, a single electric-blue accent (`#4a9eff`),
sans-only display type (Noto Sans SC) and quieter grain.

The theme ships with a matching title motion: `reveal=mask` switches the
`title` scene from the per-character reveal to a cinematic left-to-right
`clip-path` mask wipe with a 200 ms-delayed soft-glow sweep — the keyframe
character of OpenMotion's **Text Reveal** template, reimplemented as
frame-driven Remotion interpolation in `src/components/MaskWipe.tsx`. Nothing
from upstream is copied; the palette is derived from the template's own colours
and everything else (type, scale, grain, vignette) is ours.

`demos/ai-history-openmotion/` is the 46 s teaser variant of the AI-history
cut rendered in this theme, for a direct before/after against `ai-history`:

```bash
# CI only — renders on ubuntu-latest
gh workflow run render.yml -f demo=ai-history-openmotion
```

PRs render stills for **both** demos, so the review gate shows the old and the
new look side by side.

## Attribution

- **OpenMotion** — <https://github.com/Yuan-ManX/open-motion>, MIT, © 2026
  Yuan-Man. Adapted: the keyframe specification and motion character of the
  *Text Reveal* template (`tpl-text-reveal`), file
  `open-motion/src/motion/templates/textReveal.ts` at commit `a3ef0d3` — a
  1400 ms `clip-path: inset(0 100% 0 0 → 0 0 0 0)` wipe on an `ease-in-out`
  curve, plus a 200 ms-delayed duplicate-text glow that fades 0 → 0.3 → 0,
  clears its 8 px blur and sweeps −20 px → +20 px. Reimplemented in
  `src/components/MaskWipe.tsx`; theme values in
  `themes/template-openmotion.json`. No upstream source files, fonts or assets
  are included.
- **Open Design (OpenDesign Motion)** — <https://github.com/nexu-io/open-design>,
  Apache-2.0. Consulted for structure and art-direction reference only; nothing
  is copied.

## Why CI-only rendering

Remotion renders by driving headless Chrome frame by frame; a 1080p minute is
minutes of CPU on several cores. The owner's rule is no builds on the Mac or the
small A1 host, so both workflows run on `ubuntu-latest`. Locally you may run
typecheck, the compiler, and Studio preview — nothing that renders the full
timeline.

Reference timings for the 50 s demo (1560 frames, GitHub `ubuntu-latest`, 4 cores):
silent H.264 render ≈ 1m50s, audio mix ≈ 2s, WebM + mux + poster ≈ 45s; the PR
stills job (typecheck + one still per scene/montage image) ≈ 1m15s.

## License

Our code and the demo stills/music are MIT (see [LICENSE](LICENSE)).
Remotion and `@remotion/*` are licensed separately under the
[Remotion License](https://www.remotion.dev/license) (free for individuals and
companies with up to three employees). Noto fonts are SIL OFL 1.1.
Third-party provenance is tracked in [docs/SCENES.md](docs/SCENES.md).
