# Scene & script reference

## Authoring formats

`scripts/compile.ts` accepts either format and emits the same `build/props.json`.

### A. `VIDEO-SCRIPT.md`

```md
## Meta

- title: My video
- slug: my-video
- fps: 30
- size: 1920x1080
- theme: themes/documentary.json
- music: generated:ambient      # or a path, or "none"
- musicVolumeDb: -21
- duck: true
- captions: path/to/captions.srt
- lufs: -14
- truePeak: -1.3

## Scenes

| Timecode | Type | Text | Assets | Params |
| --- | --- | --- | --- | --- |
| 00:00–00:06 | title | Kicker / Title / Subtitle | | align=center |
```

- Timecodes: `mm:ss–mm:ss` or `hh:mm:ss–hh:mm:ss`, separated by `–`, `—`, `-` or `~`.
- `Text` cells split on ` / ` (spaces around the slash). Use `\n` for a hard line break.
- `Assets` are comma-separated paths relative to `public/` (Remotion `staticFile`).
- `Params` are `key=value` pairs separated by `;`.
- Pipes inside table cells are escaped as `\|`.
- Header names are matched loosely (`timecode`, `type`, `text`, `assets`, `params`);
  column order does not matter.

### B. Authoring JSON

```json
{
  "meta": {"fps": 30, "size": "1920x1080", "theme": "themes/documentary.json",
           "music": "generated:ambient", "captions": "demos/ai-history/captions.srt"},
  "scenes": [
    {"duration": 6, "type": "title", "text": "Kicker / Title / Subtitle", "params": {"align": "center"}},
    {"duration": 12, "type": "archive-montage", "text": "Caption A / Caption B",
     "assets": ["demo/stills/a.svg", "demo/stills/b.svg"], "params": {"sepia": true}}
  ]
}
```

Each scene needs `duration` (seconds) or `timecode`; the next scene starts where the
previous one ends. `params` values may be strings, numbers or booleans.

## Meta keys

| Key | Default | Meaning |
| --- | --- | --- |
| `title` | input filename | Video title (metadata only) |
| `slug` | slugified filename | Output name for renders |
| `fps` | `30` | Integer 1–120 |
| `size` | `1920x1080` | `WxH` |
| `theme` | built-in documentary | Repo-relative theme JSON (merged over the default) |
| `music` | `none` | `generated:ambient`, a repo-relative file, or `none` |
| `musicVolumeDb` | `-20` | Music bed gain before ducking |
| `duck` | `true` | Sidechain duck the music under VO |
| `duckThreshold` | `0.05` | `sidechaincompress` threshold (linear) |
| `duckRatio` | `8` | `sidechaincompress` ratio |
| `captions` | none | Repo-relative `.srt` / `.vtt` |
| `lufs` | `-14` | Loudness target (integrated LUFS) |
| `truePeak` | `-1.3` | True-peak ceiling (dBTP) |
| `studio` | `ONEZION STUDIO` | Default end-card mark |

## Scene types

### `title`

`Text`: `kicker / title / subtitle` (with one part = title only, two = title +
subtitle).

| Param | Default | Meaning |
| --- | --- | --- |
| `align` | `center` | `center` or `left` |
| `reveal` | `char` | `char` = per-character reveal; `mask` = OpenMotion-derived clip-path mask wipe with a soft glow sweep (see `docs/SCENES.md`) |
| `vo`, `voOffset` | — | VO file (repo-relative) and offset in seconds (default `0.35`) |

### `archive-montage`

2–6 stills with crossfades, Ken Burns, film grain, optional light leaks and sepia.
`Text`: one caption per image (`caption 1 / caption 2 / …`).

| Param | Default | Meaning |
| --- | --- | --- |
| `motion` | `alternate` | `in`, `out`, `left`, `right`, `alternate` |
| `sepia` | `false` | Sepia grade |
| `lightLeak` | `true` | Animated warm light leaks |
| `credit` | — | Small credit line under the caption |
| `vo`, `voOffset` | — | VO slot |

`Assets`: image paths under `public/`; SVG, PNG or JPG.

### `quote-card`

`Text`: `quote / attribution`.

No extra params. Quote size adapts to length; characters reveal in sequence.

### `timeline`

`Text`: unused. Params:

| Param | Required | Meaning |
| --- | --- | --- |
| `eras` | yes | `year=label` or `year=label=detail`, comma-separated, 2–8 eras |
| `heading` | no | Small uppercase heading above the rail |
| `vo`, `voOffset` | no | VO slot |

### `data-callout`

`Text`: caption line above the number.

| Param | Required | Meaning |
| --- | --- | --- |
| `value` | yes | Target number (supports `1,750` / `1_750`) |
| `decimals` | `0` | Decimal places |
| `prefix`, `suffix` | — | Rendered smaller, accent colour (`$`, `亿`, …) |
| `note` | — | Supporting line below |
| `source` | — | Source line, bottom right |
| `vo`, `voOffset` | — | VO slot |

### `end-card`

`Text`: the tagline line.

| Param | Default | Meaning |
| --- | --- | --- |
| `mark` | meta `studio` | Studio/channel mark, letterspaced |
| `links` | — | Comma-separated links, joined with `·` |
| `vo`, `voOffset` | — | VO slot |

## Theme JSON

Any key may be omitted; it is merged over `src/theme/default-theme.ts`.

```json
{
  "name": "documentary",
  "colors": {"bg": "#0e0c0a", "ink": "#efe7d6", "paper": "#f5eddc", "muted": "#9c8f79",
             "accent": "#c9a227", "accentSoft": "#6b5518", "line": "#3b342a"},
  "fonts": {"serif": "Noto Serif SC", "sans": "Noto Sans SC"},
  "type": {"kicker": 22, "title": 112, "subtitle": 40, "quote": 64, "attribution": 28,
           "body": 34, "caption": 30, "stat": 224, "small": 19},
  "safe": {"x": 96, "y": 74},
  "grain": {"opacity": 0.075, "fps": 12},
  "vignette": 0.55
}
```

Colours must be hex (`#rgb` / `#rrggbb`) — components derive alpha variants from them.
`fonts` must name families present in the font registry (`src/fonts.ts`); unknown
families fall back to system fonts with a warning.

## Compiled props (what Remotion receives)

```ts
VideoSpec = {
  fps, width, height,
  theme: Theme,
  scenes: Scene[],        // each with durationInFrames
  captions: {cues: [{startMs, endMs, text}]} | null,
  meta: {title, slug}
}
```

`calculateMetadata` in `src/Root.tsx` derives the composition duration:
`sum(durationInFrames) − (scenes−1) × 12` with 12-frame fades between scenes.

The audio manifest (`build/audio-manifest.json`) carries `durationSeconds`, the
music spec, VO clips with absolute start seconds, and the loudness targets. It is
consumed only by `scripts/mix-audio.mjs`.
