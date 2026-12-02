# Preset: `podcast-multicam`

**Use when:** Long-form (`>= 15 min`) podcast, interview, panel, or livestream recording requiring clean speaker audio, chapter segmentation, 16:9 YouTube master, AND vertical 9:16 highlight clips.

## Target Spec
- **Audio First:** Separate speaker stems / denoise (`DeepFilterNet` or `afftdn`), `loudnorm` / `ffmpeg-normalize` to **`-16 LUFS`** stereo (`-19 LUFS` mono), Peak `-1.5 dBTP`.
- **Master Timeline:** Keep natural conversational beats (`--margin 0.28s` or manual chapter cuts — never over-chop thoughtful pauses).
- **Repurpose Clips:** Extract 3–8 top 30–60s insights using `openshorts`, `FunClip`, or `kinocut` with `viral-shorts-hormozi` formatting.

## Exact Pipeline Recipe

```bash
mkdir -p edited/clips
# 1. Master audio cleanup & -16 LUFS broadcast podcast loudness
ffmpeg-normalize podcast_raw.mp4 \
  -nt ebu -t -16 -tp -1.5 \
  -c:a aac -b:a 192k \
  -o edited/podcast_master.mp4

# 2. Extract 16kHz wav for WhisperX diarization (identify Speaker A / Speaker B + exact timestamps)
ffmpeg -y -i edited/podcast_master.mp4 -ar 16000 -ac 1 edited/podcast_16k.wav
# Run whisperx edited/podcast_16k.wav --diarize --language vi --output_dir edited/
```

## Complementary Engines to Read
- `engines/openshorts/SKILL.md`
- `engines/fcp-mcp-server/fcpxml-skills/transcript-edit/SKILL.md`
- `companions/capcut-nle-interchange/SKILL.md`

## QA Checklist
- [ ] Consistent LUFS between Guest & Host tracks (within ±1.5 LU).
- [ ] Chapter timestamps align with YouTube description format (`00:00`, `04:18`, ...).
- [ ] Extracted Shorts do not cut speakers mid-clause.
