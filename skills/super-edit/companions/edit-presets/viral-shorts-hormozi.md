# Preset: `viral-shorts-hormozi`

**Use when:** Cutting TikTok, Instagram Reels, or YouTube Shorts (9:16 vertical) from raw talking-head or clipped from a 16:9 long-form video.

## Target Spec
- **Canvas & Safe Zone:** `1080x1920`, `9:16`, 30fps or 60fps. Top HUD clearance `>= 220px`, bottom caption clearance `MarginV >= 280px` (above TikTok/Reels description & buttons).
- **Pacing:** Aggressive `--margin 0.08s` tight jump-cuts. First 1.5 seconds must deliver the hook statement visually or textually. Refresh framing/B-roll every `2.5–4.0s`.
- **Audio:** `-14 LUFS` voice + BGM ducked `-18 dB` via `sidechaincompress`. Optional subtle whoosh SFX (`-16 LUFS`) on chapter cards only (never spam SFX on every word).
- **Caption Style (.ass):** `Be Vietnam Pro` ExtraBold or `Montserrat` Bold (`Fontsize=72` on 1080x1920), `PrimaryColour=&H00FFFFFF`, `SecondaryColour=&H003CE6FF` (warm gold/amber highlight — avoid neon slop), `OutlineColour=&H0009090B`, `Outline=4`, `Shadow=2`, 2–4 words per chunk (`maxChars=22`).

## Exact Pipeline Recipe

```bash
mkdir -p edited
# 1. Crop 16:9 speaker center to 9:16 (or run openshorts/kinocut for smart face track) & trim silence
ffmpeg -y -i raw.mp4 \
  -vf "crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=1080:1920:flags=lanczos" \
  -c:v h264_videotoolbox -q:v 68 -c:a copy edited/vert_raw.mp4

auto-editor edited/vert_raw.mp4 \
  --edit audio:threshold=-32dB \
  --margin 0.08s \
  -o edited/vert_tight.mp4

# 2. Loudness master
ffmpeg-normalize edited/vert_tight.mp4 -nt ebu -t -14 -tp -1 -c:a aac -b:a 192k -o edited/vert_norm.mp4

# 3. Burn styled Vietnamese UTF-8 .ass captions
ffmpeg -y -i edited/vert_norm.mp4 \
  -vf "ass=edited/captions.ass" \
  -c:v h264_videotoolbox -q:v 68 -c:a copy edited/shorts_final.mp4
```

## Complementary Engines to Read
- `engines/openshorts/SKILL.md` (multi-clip viral scoring & speaker framing)
- `engines/kinocut/REPURPOSE_SKILL.md`
- `engines/cutcli-cookbook/cookbook/tiktok-style.md`

## QA Checklist
- [ ] All captions clear `MarginV >= 280` (not hidden by Reels/TikTok caption UI).
- [ ] Maximum 4 words per subtitle line; zero orphaned single-letter wraps.
- [ ] No dead silence `> 0.25s` anywhere in first 10 seconds.
