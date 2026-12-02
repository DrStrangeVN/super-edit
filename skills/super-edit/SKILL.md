---
name: super-edit
description: Unified Source-First Video Post-Production, Auto-Editing, Silence/Mistake Cutting, Shorts Repurposing, Vietnamese Captions & Dubbing, Color/Audio Mastering, Screen Demo Polish, and CapCut/Resolve/FCPXML Assembly Hub. Use whenever Trí provides existing raw video/audio footage or a clips folder to edit into polished video (use super-video when generating video from scratch).
---

# super-edit

One source-first post-production hub for transforming existing raw footage into finished video. Never generate scratch video when raw footage can be edited cleanly here (`super-video` handles pure generation), never overwrite original source files, never load all engines at once, and always enforce `overrides/preferences.md`.

`<super-edit-dir>` is the directory containing this `SKILL.md`. Resolve all relative paths from `<super-edit-dir>`.

## Rule 0 — Probe Source First & Progressive Disclosure

1. Read `overrides/preferences.md` first.
2. When Trí provides a raw file or clip folder, run the source profiler + deterministic recommender:
   ```bash
   super-edit-probe /path/to/source --json
   super-edit-recommend --source /path/to/source --query "<goal / platform>"
   ```
   (Or run `super-edit-recommend --query "<goal>"` if Trí describes the edit first.)
3. Read **only** the selected edit preset (`companions/edit-presets/*.md`), relevant companion(s), and 1–3 exact engine entry files below.

## Source-to-Edit Quick Matrix

| Source / Task | Companion / Preset | Key Engines | Output Standard |
|---|---|---|---|
| **Talking-head raw clip** (pauses, mistakes, retakes) | `edit-presets/talking-head-crisp.md` | `herk-edit-kit` · `auto-editor` · `take-one` | `0.15s` margin, 108% cut punch-in, `-14 LUFS` |
| **TikTok / Reels / Shorts (9:16 + active subs)** | `edit-presets/viral-shorts-hormozi.md` | `herk-edit-kit/short-form-edit` · `cutcli-cookbook` | `1080x1920`, `MarginV>=280`, UTF-8 `.ass` captions |
| **Long video / podcast / livestream → Shorts** | `edit-presets/podcast-multicam.md` | `openshorts` · `kinocut` · `fcp-mcp-server` | `-16 LUFS` master + multi-clip `9:16` extracts |
| **Screen recording / SaaS demo / CLI walkthrough** | `screen-polish-templates/SKILL.md` | `cutcli-cookbook` · `herk-edit-kit` · `openscreen`/`Cap` | 88% Tahoe rounded card, cursor zoompan, fast idle |
| **Event / travel / B-roll folder montage** | `edit-presets/event-recap-montage.md` | `video-editor-skills/broll` · `music-and-sound` | `scenedetect` split, Rec.709 uniform, beat montage |
| **Ecommerce / Shopee / TikTok Shop UGC** | `edit-presets/ecommerce-ugc-cut.md` | `cutcli-cookbook/product-promo` · `fablecut` · `seecut` | 1.5s hook, rapid cuts, `MarginV=300` clean CTA |
| **Vietnamese SRT/ASS captions & AI dubbing** | `caption-sub-dub/SKILL.md` | `whisper-cli` · `VideoCaptioner` · `VideoLingo` · `T-Sub` | Clean UTF-8 tone marks (`Be Vietnam Pro` / `Inter`) |
| **Denoise, LUFS loudness, BGM ducking, Log LUT** | `audio-color-mastering/SKILL.md` | `ffmpeg-skill` · `ffmpeg-normalize` · `DeepFilterNet` · `demucs` | EBU R128 `-14`/`-16 LUFS`, `lut3d` / `hable` Rec.709 |
| **CapCut / JianYing / FCPXML / DaVinci / T-Apps** | `capcut-nle-interchange/SKILL.md` | `seecut` · `fcp-mcp-server` · `resolve-scripting` · `T-CapCut` | Editable `draft_content.json` / `.fcpxml` / Resolve XML |

## 8-Lane Auto-Routing Table

| Lane | Scope & Intent | Primary Entry Files to Read | Notes |
|---|---|---|---|
| **1: Source Profiling & Cut-List** | Inspect codec, HDR/Log, silence %, loudness; split shots | `companions/source-profiler/SKILL.md` · `engines/auto-editor/INDEX.md` | Always run `super-edit-probe` before editing |
| **2: Talking-Head & Mistake Trim** | Remove silences, filler words, bad takes, jump-cuts | `companions/edit-presets/talking-head-crisp.md` · `engines/herk-edit-kit/INDEX.md` · `engines/take-one/SKILL.md` | Preserve `0.15s` speech tail; never clip syllables |
| **3: Long-Form → Viral Shorts** | Highlight scoring, 16:9→9:16 crop, batch vertical reels | `companions/edit-presets/viral-shorts-hormozi.md` · `engines/openshorts/SKILL.md` · `engines/kinocut/INDEX.md` | Hooks within 1.5s; verify eyes inside 9:16 crop |
| **4: Screen Recording & App Demo** | Tahoe rounded frame, cursor zoompan, build-wait speed-up | `companions/screen-polish-templates/SKILL.md` · `companions/edit-presets/screen-demo-studio.md` | Use `lanczos` scale so code/UI stays crisp |
| **5: Montage, Motion & Remake** | Multi-clip B-roll montage, lower-thirds, reel remake | `engines/fablecut/INDEX.md` · `engines/orkas-videostudio/INDEX.md` · `engines/editor-pro-max/INDEX.md` · `engines/seecut/SKILL.md` | Pre-scale stills >= 2x before Ken Burns `zoompan` |
| **6: Captions, Subtitles & Dubbing** | Local Whisper STT, diarization, bilingual `.ass`, AI dubs | `companions/caption-sub-dub/SKILL.md` · `engines/video-editor-skills/skills/captions/SKILL.md` | Use `demucs` to keep BGM/SFX intact when dubbing |
| **7: Audio & Color Mastering** | `-14/-16 LUFS`, neural denoise, sidechain duck, Log→Rec.709 | `companions/audio-color-mastering/SKILL.md` · `engines/ffmpeg-skill/SKILL.md` · `engines/video-editor-skills/skills/voice-and-audio/SKILL.md` | Hardware encode `h264_videotoolbox` / `hevc_videotoolbox` |
| **8: CapCut / NLE / T-App Export** | CapCut drafts, FCPXML, Resolve Python, OTIO, T-CapCut/T-Sub/T-Mix | `companions/capcut-nle-interchange/SKILL.md` · `engines/fcp-mcp-server/INDEX.md` · `engines/cutcli-cookbook/cookbook/index.md` | Write drafts to isolated folder; inspect rendered frames |

## Hybrid Chaining (`super-video` · `super-visual` · `T-Apps`)

- **Raw footage + generative B-roll / motion HUD:** master & cut real footage in `super-edit` first -> generate transparent Remotion/HyperFrames overlays or missing B-roll shots in `super-video` -> composite cleanly in FFmpeg or `T-CapCut`.
- **Finished video -> thumbnail & cover graphic:** extract sharp keyframe via FFmpeg -> style cover/thumbnail in `super-visual`.
- **Automated rough-cut -> manual T-App finish:** export cut clips + `.srt` + audio stems from `super-edit` straight into **`T-CapCut`**, **`T-Sub`**, **`T-Sound`**, or **`T-Mix Studio`**.

## Maintenance & CLI

- Probe raw video/folder: `super-edit-probe /path/to/raw --json`
- Recommend pipeline: `super-edit-recommend --source /path/to/raw --query "..."`
- List all presets & archetypes: `super-edit-recommend --list`
- Health check: `super-edit-doctor`
- Pull repo & re-sync engines: `super-edit-update --sync`
- Validate integrity: `super-edit-sync --validate`
