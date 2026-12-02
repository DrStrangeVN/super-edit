# super-edit

**Source-First Video Post-Production, Auto-Editing, Clipping, Captioning, Audio/Color Mastering & CapCut/NLE Assembly Hub.**

`super-edit` complements [`super-video`](https://github.com/DrStrangeVN/super-video):
- **`super-video`**: generative & code-to-video creation from scratch (HyperFrames, Remotion, Veo/Flow, Manim).
- **`super-edit`**: **source-first editing** — feed raw footage (talking-head, podcast, livestream, screen recording, event/travel folder, product clip) → `super-edit-probe` inspects codec/HDR/aspect/silence/loudness via `ffprobe` & `ffmpeg` → `super-edit-recommend` picks the optimal lane, edit preset, caption styling, and CLI/NLE pipeline to turn raw footage into polished video.

## Quick Start

```bash
git clone https://github.com/DrStrangeVN/super-edit.git ~/Projects/super-edit
cd ~/Projects/super-edit
bash scripts/install.sh
```

Then probe any raw video or clip folder and get an exact edit plan:

```bash
super-edit-probe /path/to/raw.mp4 --json
super-edit-recommend --source /path/to/raw.mp4 --query "cắt khoảng lặng thêm phụ đề tiktok"
super-edit-recommend --list
```

## CLI Wrappers Installed to `~/.local/bin`

- `super-edit-probe` — analyzes raw video/audio or clip directory (`ffprobe` + `silencedetect` + `volumedetect`) and classifies the editing archetype.
- `super-edit-recommend` — deterministic Vietnamese/English recommender combining source metrics + user intent into preset, companions, engine refs, and runnable CLI pipeline.
- `super-edit-doctor` — verifies skill symlinks, companions, 7 edit presets, 14 vendored engines, self-tests, and local media binaries (`ffmpeg`, `ffprobe`, `auto-editor`, `scenedetect`, `ffmpeg-normalize`, `whisper-cli`, `yt-dlp`).
- `super-edit-sync` — syncs upstream engines from `sources.json` and updates `sources.lock.json` + `UPSTREAM-WATCH.md`.
- `super-edit-update [--sync]` — pulls latest repo and optionally refreshes upstream engines.

## 8-Lane Architecture

1. **Source Profiling & Cut-List Planning** (`companions/source-profiler/SKILL.md`, `auto-editor`, `PySceneDetect`)
2. **Talking-Head & Mistake/Silence Cutting** (`herk-edit-kit`, `auto-editor`, `take-one`)
3. **Long-Form → Viral Shorts / Reels Repurposing** (`openshorts`, `kinocut`, `AI-Youtube-Shorts-Generator`)
4. **Screen Recording & SaaS Demo Polish** (`companions/screen-polish-templates/SKILL.md`, `openscreen`, `Cap`, `cutcli-cookbook`)
5. **Motion Overlays, Beat-Sync Montage & Remake** (`fablecut`, `orkas-videostudio`, `editor-pro-max`, `seecut`)
6. **Subtitles, Karaoke Captions & AI Dubbing** (`companions/caption-sub-dub/SKILL.md`, `whisper-cli`, `whisperX`, `VideoCaptioner`, `VideoLingo`, `pyvideotrans`)
7. **Audio Mastering, Denoise & Color Grading** (`companions/audio-color-mastering/SKILL.md`, `ffmpeg-skill`, `ffmpeg-normalize`, `DeepFilterNet`, `demucs`)
8. **CapCut / JianYing / FCPXML / Resolve / T-Apps Interchange** (`companions/capcut-nle-interchange/SKILL.md`, `fcp-mcp-server`, `video-editor-skills`, `pyJianYingDraft`, `VectCutAPI`, `T-CapCut`, `T-Sub`, `T-Sound`, `T-Mix Studio`)

## 7 Ready-to-Run Edit Presets (`companions/edit-presets/`)

- `talking-head-crisp` — YouTube / Course talking-head jumpcut + punch-in + `-14 LUFS`
- `viral-shorts-hormozi` — 9:16 TikTok / Reels / Shorts tight cut + active Vietnamese `.ass` captions
- `podcast-multicam` — Diarized multicam master (`-16 LUFS`) + automated vertical clip splits
- `screen-demo-studio` — macOS Tahoe inset bezel + cursor zoompan + dead-time trim
- `event-recap-montage` — Multi-clip scene-detect beat montage + sidechain BGM ducking + Rec.709 LUT
- `ecommerce-ugc-cut` — Fast 3s-hook Shopee / TikTok Shop product edit + CTA overlay
- `clean-doc-explainer` — Measured mini-doc essay with Ken Burns stills & editorial lower-thirds
