# mg-harness · 脚本转视频动效框架

基于 [Remotion 4](https://www.remotion.dev) 的「脚本 → 成片」框架：写一张场景表，
自动生成提案/文章类视频（1920×1080 @ 30fps），带样式字幕与混音，输出 MP4 / WebM。

**渲染只在 GitHub Actions 里跑**，不在 Mac 或 A1 上出片。

## 能做什么

- 6 种场景模板：`title`、`archive-montage`（档案图片 Ken Burns）、`quote-card`、
  `timeline`、`data-callout`、`end-card`；颜色/字体/尺寸/安全边距全部来自主题 JSON。
- 编译器读取 `VIDEO-SCRIPT.md` 表格（时间码、类型、文本、素材、参数）或 JSON，
  生成 Remotion props 与音频清单。
- 音频：每场景旁白槽位 + 音乐床，ffmpeg 侧链压缩闪避，两遍 loudnorm 到
  −14 LUFS / −1.3 dBTP，AAC 192k。
- 字幕：SRT/VTT 在编译期解析，按主题样式烧录进画面。

## 快速开始

```bash
npm install
npm run compile -- demos/ai-history/VIDEO-SCRIPT.md
npm run dev     # Remotion Studio 预览
```

出片：在 GitHub Actions 里运行 `render` workflow（或打 `v*` tag 自动出片并挂到
Release）。PR 会渲染每个场景一张 still 作为审片门禁。

脚本表格写法与全部参数见 [docs/scene-schema.md](docs/scene-schema.md)；示例见
`demos/ai-history/VIDEO-SCRIPT.md`（约 50 秒的「AI 发展史」teaser）。

## 目录

- `src/scenes/` 六个场景组件；`src/compiler/` 脚本编译器
- `scripts/` 编译、stills、混音、打包
- `themes/` 主题；`public/` Remotion 静态素材
- `docs/SCENES.md` 场景说明与第三方来源/许可清单

## 许可

自有代码与示例素材 MIT；Remotion 及 `@remotion/*` 按 Remotion License（个人与
≤3 人公司免费）；Noto 字体 SIL OFL 1.1。外部模板须为 MIT/Apache-2.0/CC0/CC-BY，
并在 `docs/SCENES.md` 登记来源与许可。
