# Preset: `talking-head-crisp`

**Use when:** Single-camera creator talking to lens for YouTube, LinkedIn, SaaS educational videos, or course lessons where raw recording has pauses, breaths, false starts, or low mic volume.

## Target Spec
- **Canvas & Encode:** Source native (`1920x1080` or `3840x2160`), CFR 30/60fps, `yuv420p`, `h264_videotoolbox` or `libx264 -crf 18`.
- **Pacing:** Remove silence >= `0.35s` keeping `--margin 0.15s` natural cadence. Apply alternating `1.00x` ↔ `1.08x` subtle scale punch-in at jump-cuts so edits feel intentional instead of glitches.
- **Audio:** `highpass=f=80` + light `afftdn=nf=-25` (if room noise present) -> `ffmpeg-normalize -nt ebu -t -14 -tp -1`.
- **Captions:** Optional clean soft-sub `.srt` or subtle bottom lower-third (`Inter` / `Be Vietnam Pro`, 44px on 1080p, 85% white on `rgba(12,12,14,0.65)` pill).

## Exact Pipeline Recipe

```bash
mkdir -p edited
# 1. Remove dead air & false-start pauses cleanly
auto-editor raw.mp4 \
  --edit audio:threshold=-34dB \
  --margin 0.15s \
  -o edited/raw_cut.mp4

# 2. High-pass + EBU R128 loudness normalize to -14 LUFS
ffmpeg-normalize edited/raw_cut.mp4 \
  -nt ebu -t -14 -tp -1 \
  -c:a aac -b:a 192k \
  -o edited/raw_norm.mp4

# 3. Extract clean audio & transcribe Vietnamese/English captions with whisper-cli
ffmpeg -y -i edited/raw_norm.mp4 -ar 16000 -ac 1 -c:a pcm_s16le edited/audio16k.wav
whisper-cli -m ~/.cache/whisper/ggml-large-v3-turbo.bin -l auto -osrt -of edited/captions edited/audio16k.wav
```

## Complementary Engines to Read
- `engines/herk-edit-kit/skills/cut-mistakes/SKILL.md` (remove repeated/botched takes using transcript diff)
- `engines/auto-editor/skills/auto-editor/SKILL.md`
- `engines/ffmpeg-skill/SKILL.md`

## QA Checklist
- [ ] Zero clipped syllables at cut boundaries (`--margin 0.15s` respected).
- [ ] Integrated loudness measures `-14 LUFS` (±0.5 LU) with Peak `<= -1.0 dBTP`.
- [ ] Vietnamese diacritics crisp without missing glyphs if burned in.
