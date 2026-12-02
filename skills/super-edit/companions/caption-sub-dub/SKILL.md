---
name: caption-sub-dub
description: Word-level SRT/ASS speech transcription, Vietnamese diacritic-safe karaoke subtitles, translation proofreading, and AI dubbing workflows using whisper-cli, whisperX, VideoCaptioner, VideoLingo, pyvideotrans, and FunClip.
---

# Captioning, Karaoke Subtitles & AI Dubbing (`caption-sub-dub`)

Turn raw dialogue into frame-accurate `.srt` / `.ass` subtitles, active-word viral captions, or translated multi-speaker dubs.

## 1. Local Transcription Matrix

| Need | Tool | Command / Pattern |
|---|---|---|
| Fast offline single-track STT (`vi` / `en`) | `whisper-cli` (installed on macOS) | Extract `16kHz mono WAV` -> `whisper-cli -m ggml-large-v3-turbo.bin -l auto -osrt -of edited/sub edited/a16.wav` |
| Word-level karaoke timestamps & multi-speaker diarization | `whisperX` | `whisperx audio.wav --model large-v3 --diarize --align_model WAV2VEC2_ASR_LARGE_LV60K_960H` |
| Bilingual proofreading & styled `.ass` segmentation | `VideoCaptioner` (`WEIFENG2333/VideoCaptioner`) | LLM semantic split -> max 18 chars/line CJK or 24 chars/line Latin/VI |
| Netflix-grade EN↔VI translation + voice-cloned dub | `VideoLingo` / `pyvideotrans` | Translates contextually, speeds/stretches TTS slightly to match lip slot, mixes `-14 LUFS` voice over ducked M&E stem |
| Transcript-selected highlight cutting | `FunClip` / `herk-edit-kit/skills/cut-mistakes` | Match transcript sentences to timestamps -> cut mistakes or export clip ranges |

## 2. Vietnamese-Safe `.ass` Karaoke Template (`1080x1920`)

Save UTF-8 with LF line endings and burn using FFmpeg `ass=`:

```ini
[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ActiveWord,Be Vietnam Pro,74,&H003CE6FF,&H00FFFFFF,&H0009090B,&H8009090B,-1,0,0,0,100,100,0,0,1,4.5,2,2,60,60,300,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.20,0:00:01.60,ActiveWord,,0,0,0,,{\k45}Cat {\k55}video {\k40}nhanh
```

- **Font Fallback on macOS:** If `Be Vietnam Pro` is not installed locally, substitute `Inter`, `SF Pro Display`, or `Helvetica Neue` — all ship clean Vietnamese Unicode tone marks.
- **Burn-In vs Soft Sub:**
  - Burn-in (TikTok/Reels/Shorts): `-vf "ass=edited/captions.ass"`
  - Soft-sub mux (YouTube/MKV/MP4 toggleable): `ffmpeg -i video.mp4 -i captions.srt -c copy -c:s mov_text out.mp4`
- **Local App Integration:** Hand generated `.srt`/`.ass` straight into **`T-Sub`** or **`T-CapCut`** for GUI timing tweaks before final export (`companions/capcut-nle-interchange/SKILL.md`).
