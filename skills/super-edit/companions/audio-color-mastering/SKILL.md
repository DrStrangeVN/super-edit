---
name: audio-color-mastering
description: Post-production audio mastering (-14/-16 LUFS via ffmpeg-normalize), voice denoise (DeepFilterNet/afftdn), stem separation (demucs), sidechain BGM ducking, HDR/Log to Rec.709 LUT color grading, and Apple Silicon VideoToolbox export.
---

# Audio Mastering, Denoise & Color Grading (`audio-color-mastering`)

## 1. Speech Cleanup & Loudness Normalization

```bash
# Clean dialogue + two-pass EBU R128 loudness (-14 LUFS social / -16 LUFS podcast)
ffmpeg-normalize input.mp4 \
  -nt ebu -t -14 -tp -1 \
  --prerate 48000 \
  -prf "highpass=f=80,afftdn=nf=-25" \
  -c:a aac -b:a 192k \
  -o edited/master_loudnorm.mp4
```

- **Heavy room echo / traffic / fan noise:** run `DeepFilterNet` (`deepFilter noisy.wav -o clean/`) before `ffmpeg-normalize`.
- **Extract dialogue from noisy concert/street footage or isolate BGM:** run `demucs --two-stems=vocals input.wav` to cleanly pull `vocals.wav` vs `no_vocals.wav`.

## 2. Sidechain BGM Ducking (Voice Over Music)

```bash
ffmpeg -y -i voice_master.mp4 -stream_loop -1 -i bgm.mp3 \
  -filter_complex "\
    [1:a]volume=0.28[bgm_low];\
    [bgm_low][0:a]sidechaincompress=threshold=0.025:ratio=7:attack=25:release=320[bgm_ducked];\
    [0:a][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2[aout]" \
  -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k -shortest edited/mixed.mp4
```

- Local GUI finishing: send stems or raw mixes to **`T-Mix Studio`** or **`T-Sound`** (`companions/capcut-nle-interchange/SKILL.md`).

## 3. Color Space & HDR / Apple Log / S-Log3 Grading

When `super-edit-probe` reports `isHdrOrLog: true` (`arib-std-b67` HLG, `smpte2084` PQ, or 10-bit Log):

```bash
# Option A: Apply exact camera-to-Rec.709 .cube LUT
ffmpeg -y -i iphone_applelog.mov \
  -vf "lut3d=file='/path/to/AppleLogToRec709.cube',format=yuv420p" \
  -c:v h264_videotoolbox -q:v 72 -c:a copy edited/rec709.mp4

# Option B: HDR HLG/PQ hardware-safe tonemap to SDR Rec.709 without external LUT
ffmpeg -y -i hdr_clip.mov \
  -vf "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p" \
  -c:v h264_videotoolbox -q:v 72 -c:a copy edited/sdr_hable.mp4
```

## 4. Fast Size-Shrink (`halfsize` / VideoToolbox Pattern)

```bash
# Apple Silicon hardware H.265 shrink keeping sharp 1080p/4K detail (~40-65% smaller)
ffmpeg -y -i large_master.mov \
  -c:v hevc_videotoolbox -q:v 62 -tag:v hvc1 \
  -c:a aac -b:a 160k -movflags +faststart edited/compact_master.mp4
```
