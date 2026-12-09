# Themes

A theme is a partial `Theme` JSON merged over `src/theme/default-theme.ts`
(colours, font families, type scale, safe margins, grain, vignette).

| File | Look |
| --- | --- |
| `documentary.json` | Original look: warm near-black paper, aged-gold accent, Noto Serif SC display, heavier grain and vignette. |
| `template-openmotion.json` | Cool near-black canvas, `#f4f6fb` ink, one electric-blue accent (`#4a9eff`), sans-only display type, quieter grain — built for the `reveal=mask` title scene. |

## `template-openmotion` attribution

Derived from **OpenMotion**'s *Text Reveal* template (`tpl-text-reveal`):

- Source: <https://github.com/Yuan-ManX/open-motion>
- File: `open-motion/src/motion/templates/textReveal.ts`
- Commit: `a3ef0d34c2dc3beb6e8153811eb849934e1d4d9b`
- Licence: MIT, © 2026 Yuan-Man

What this theme takes from the template: the palette idea (near-white
`#f4f6fb` text and a single electric-blue glow `#4a9eff` on a dark canvas) and
its restrained, editorial character. The motion itself — a 1400 ms left→right
`clip-path` mask wipe on an ease-in-out curve plus a 200 ms-delayed soft-glow
sweep — is implemented in `src/components/MaskWipe.tsx` and switched on per
scene with `reveal=mask` on a `title` row.

Nothing is copied verbatim: no upstream code, fonts or assets are included.
Type is Noto Sans SC (SIL OFL 1.1, loaded at render time); grain and vignette
are the harness's own procedural layers.
