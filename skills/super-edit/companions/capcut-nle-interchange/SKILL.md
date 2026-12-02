---
name: capcut-nle-interchange
description: Export cut plans and layered timelines into CapCut/JianYing drafts (pyJianYingDraft, VectCutAPI, SeeCut jianying_layers), Final Cut Pro FCPXML, DaVinci Resolve Python scripting, OpenTimelineIO, and Trí's T-CapCut / T-Sub / T-Sound / T-Mix Studio apps.
---

# CapCut, NLE & T-App Interchange (`capcut-nle-interchange`)

When automated FFmpeg rendering isn't enough and Trí wants hands-on timeline refinement inside a visual NLE or T-App:

## 1. Programmatic CapCut / JianYing Draft Generation
- **`pyJianYingDraft` / `VectCutAPI`**: build native `draft_content.json` + `draft_meta_info.json` multi-track timelines (video track, picture-in-picture overlay track, styled text/caption track, keyframes, audio tracks + fade envelopes).
- **`SeeCut` Layer Scripts** (`engines/seecut/scripts/jianying_layers.mjs` & `jianying_plan.py`): reference implementation for splitting voice, B-roll, SFX, and typographic overlays cleanly across CapCut tracks without z-index collisions.
- **`cutcli-cookbook` JSON Templates** (`engines/cutcli-cookbook/templates/`): ready animation/caption presets (`glitch-cut.json`, `smooth-zoom-in.json`, `tiktok-bouncy.json`, `cinematic-title.json`, `news-ticker.json`).

## 2. Final Cut Pro (`.fcpxml`) & DaVinci Resolve
- **Final Cut Pro / Motion:** read `engines/fcp-mcp-server/INDEX.md` (`fcpxml-skills/transcript-edit/SKILL.md`, `fcpxml-skills/rough-cut/SKILL.md`, `fcpxml-skills/push-to-final-cut/SKILL.md`, `fcpxml-skills/qc-and-deliver/SKILL.md`).
- **Auto-Editor Native NLE Export:**
  - Resolve / Premiere XML: `auto-editor raw.mp4 --export resolve` / `--export premiere`
  - Final Cut Pro: `auto-editor raw.mp4 --export final-cut-pro`
  - Shotcut MLT: `auto-editor raw.mp4 --export shotcut`
- **DaVinci Resolve Automation:** read `engines/video-editor-skills/skills/resolve-scripting/SKILL.md` for timeline creation, clip append, marker placement, and render-queue dispatch.
- **OpenTimelineIO (`.otio`):** convert cleanly between EDL, FCPXML, Premiere XML, and custom JSON cut lists without re-encoding media.

## 3. Local T-App Suite Bridge (macOS `/Applications/T-*.app`)

| App | Role in `super-edit` Workflow | Handoff Artifact |
|---|---|---|
| **T-CapCut** | Desktop CapCut draft assembly, template inspection & manual polish | `draft_content.json`, cut clips folder, `.srt` |
| **T-Sub** | Interactive Vietnamese subtitle timing, glossary & style tuning | Whisper `.srt` / `.ass` from `caption-sub-dub` |
| **T-Sound** | SFX selection, ambient beds & sound design library | Cue sheet / timeline timestamps |
| **T-Mix Studio** | Multi-track EQ, compressor, ducking & final audio bounce | Clean `dialogue.wav` + `bgm.wav` + `sfx.wav` stems |
