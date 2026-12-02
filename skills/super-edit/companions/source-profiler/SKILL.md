---
name: source-profiler
description: How to run super-edit-probe on raw media files or clip folders, read JSON telemetry (orientation, duration, HDR/Log, silenceRatio, loudness), and choose the right cleanup & editing sequence.
---

# Source Profiler — `super-edit-probe`

Always inspect raw footage before writing cut lists, crop filters, or caption pipelines.

## Commands

```bash
# Profile one clip or a folder of B-roll/event clips
super-edit-probe /path/to/raw.mp4 --json
super-edit-probe /path/to/broll-folder --json

# Fast metadata-only scan (skip silence/loudness pass on huge multi-file batches)
super-edit-probe /path/to/clips --skip-audio-scan --json

# Custom silence threshold for noisy rooms (-28 dB) or quiet studio (-40 dB)
super-edit-probe /path/to/talk.mp4 --silence-db -32 --silence-min 0.35 --json
```

## Interpreting Probe Output

| Telemetry Field | Threshold / Signal | Action |
|---|---|---|
| `isHdrOrLog === true` | HLG / PQ / Apple Log / S-Log / 10-bit | Apply Rec.709 LUT (`lut3d`) or `zscale=t=linear:npl=100,tonemap=hable` before any LUT-free burn-in or encode (`companions/audio-color-mastering/SKILL.md`). |
| `silenceRatio >= 0.18` | Heavy dead-air / pauses | Run `auto-editor` (`--margin 0.15s`) or `herk-edit-kit` cut-mistakes/cut-silences pass first. |
| `needsLoudnorm === true` | `meanVolumeDb < -20` or `maxVolumeDb > -0.5` | Run two-pass `ffmpeg-normalize` (`-14 LUFS` social / `-16 LUFS` podcast) and `highpass=f=80`. |
| `orientation === "landscape"` & goal is `shorts/tiktok/reels` | `16:9` -> `9:16` | Use face/speaker-aware crop (`openshorts` / `kinocut` / `AI-Youtube-Shorts-Generator`) or stacked 16:9+context layout (`screen-demo-studio`). |
| `clipCount >= 4` (folder) | Event / travel / UGC batch | Detect cut boundaries with `scenedetect`, normalize fps/color space first, assemble via montage preset. |
| `detectedArchetype === "screen-recording-polish"` | 60fps / desktop res / screen hint | Apply `screen-demo-studio` preset (`companions/screen-polish-templates/SKILL.md`) for bezel, cursor zoom, and idle trim. |

## Chaining Probe Directly Into Recommender

```bash
super-edit-recommend --source /path/to/raw.mp4 --query "cắt gọn bỏ ậm ừ, thêm sub tiếng Việt đăng Reels"
```
