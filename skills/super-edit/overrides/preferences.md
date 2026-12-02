# super-edit Preferences & Source-First Defaults

Enforce these defaults across every source video edit unless Trí specifies otherwise:

## 1. Source-First Safety (Non-Destructive)
- **Never overwrite or delete original source footage.** Always write outputs to an explicit `edited/` subfolder or `<basename>.edited.mp4` sibling file.
- Probe every raw file or clip folder with `super-edit-probe` before building an FFmpeg/auto-editor/CapCut pipeline so trim margins, loudness, HDR-to-Rec.709 tone mapping, and aspect-ratio crops match real source telemetry.

## 2. Audio & Loudness Floor
- **Talking-head / YouTube / Reels / TikTok:** `-14 LUFS`, True Peak `-1.0 dBTP` (`ffmpeg-normalize -nt ebu -t -14 -tp -1`).
- **Podcast / Long-Form Interview:** `-16 LUFS` stereo (`-19 LUFS` mono), True Peak `-1.5 dBTP`.
- **Voice clarity before BGM:** always apply high-pass (`80 Hz`), light speech denoise when floor noise > `-45 dB`, and sidechain ducking (`-14` to `-18 dB`) on background music during speech.

## 3. Visual Restraint & Export Defaults
- **Vietnamese Typography:** use UTF-8 `.ass` subtitles with full diacritic-capable macOS fonts (`Be Vietnam Pro`, `Inter`, `SF Pro Display`, `Helvetica Neue` — never fallback to broken bitmap fonts).
- **Safe Zones:** keep TikTok / Reels / Shorts bottom captions at `MarginV >= 280` (1080x1920 canvas) to clear platform UI bars.
- **Zero gaudy slop:** skip cheesy 3D star-wipes, neon strokes, and excessive shake. Prefer clean jump-cuts, subtle 106–110% punch-ins, smooth ease-out zooms, and clean Tahoe rounded bezels for screen demos.
- **Hardware Encode (Apple Silicon):** prefer `h264_videotoolbox` or `hevc_videotoolbox` (`-q:v 65` or bitrate-matched) for fast draft/social renders, and `libx264 -crf 18 -preset slow -pix_fmt yuv420p` when archival bit-exactness is needed.
