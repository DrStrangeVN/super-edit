# Preset: `event-recap-montage`

**Use when:** A folder of multiple raw B-roll clips (4 to 50+ files) from events, travel, factory tours, or workshops needing unified color/fps, beat-synced montage cuts, and ducked background music.

## Target Spec
- **Pre-normalize All Clips:** Detect shot boundaries with `scenedetect`, conform every clip to single target CFR (`30fps` or `60fps`) and resolution (`1920x1080` or `1080x1920`), apply Rec.709 LUT to any Apple Log / S-Log clips so footage matches seamlessly.
- **Cut Rhythm:** Match B-roll cuts to BPM grid (`0.5s–2.0s` per shot on chorus/drops, `2.5s–3.5s` on ambient intros). Prefer clean straight cuts + subtle `0.25s` cross-dissolve only across location shifts.
- **Audio Mix:** BGM at `-16 LUFS`, ducked `-15 dB` via `sidechaincompress` whenever narration/ambient speaker kicks in.

## Exact Pipeline Recipe

```bash
mkdir -p edited/scenes
# 1. Auto-split long multi-take B-roll into individual shots
scenedetect -i event_long_take.mp4 detect-content -t 27 split-video -o edited/scenes

# 2. Conforming sample clip to 1080p 30fps yuv420p for zero-glitch xfade concat
ffmpeg -y -i raw_clip.mov \
  -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,format=yuv420p" \
  -c:v h264_videotoolbox -q:v 72 -an edited/clip_01.mp4
```

For multi-clip declarative JSON timeline assembly & sidechain BGM ducking, see `companions/audio-color-mastering/SKILL.md` and `engines/video-editor-skills/skills/broll/SKILL.md`.

## Complementary Engines to Read
- `engines/video-editor-skills/skills/broll/SKILL.md`
- `engines/video-editor-skills/skills/music-and-sound/SKILL.md`
- `engines/editor-pro-max/INDEX.md`

## QA Checklist
- [ ] Consistent frame rate & color space across all stitched clips (no blown-out Log clips).
- [ ] No flash-frames (`1–2` frame camera shake at clip start/end) left un-trimmed.
- [ ] Audio dips smoothly underneath any spoken soundbite.
