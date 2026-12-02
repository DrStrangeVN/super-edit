# Preset: `screen-demo-studio`

**Use when:** Raw macOS/browser/terminal screen recording (SaaS product demo, CLI showcase, bug walkthrough, tutorial) that looks flat or has slow typing/loading gaps.

## Target Spec
- **Canvas & Aesthetic:** `1920x1080` or `2560x1440` studio backdrop (subtle dark obsidian `#0E1015` or Tahoe frosted neutral canvas), inner screen clip scaled ~88% with `20px` rounded corners + soft drop shadow (`companions/screen-polish-templates/SKILL.md`).
- **Motion & Focus:** Speed up dead loading/typing spans `2.5x–4x`, trim dead silence, apply `ease-out` `1.35x` cursor/UI-region `zoompan` punches on key clicks.
- **Audio:** Voiceover `-14 LUFS`, crisp de-essed narration; suppress harsh mechanical keyboard clicks with `highpass=f=120,lowpass=f=12000`.

## Exact Pipeline Recipe

```bash
mkdir -p edited
# 1. Trim dead pauses if voiceover is present
auto-editor screen_raw.mp4 --edit audio:threshold=-36dB --margin 0.2s -o edited/screen_paced.mp4

# 2. Normalize voiceover + hardware encode crisp 60fps master
ffmpeg-normalize edited/screen_paced.mp4 -nt ebu -t -14 -tp -1 -c:a aac -b:a 192k -o edited/screen_norm.mp4
```

Apply rounded bezel + shadow + keyframe zoom filtergraph from `companions/screen-polish-templates/SKILL.md` or open in `openscreen` / `Cap` / `T-CapCut` for interactive cursor zoom.

## Complementary Engines to Read
- `companions/screen-polish-templates/SKILL.md`
- `engines/cutcli-cookbook/templates/animations/smooth-zoom-in.json`
- `engines/herk-edit-kit/MOTION_PHILOSOPHY.md`

## QA Checklist
- [ ] UI text remains sharp (scale with `lanczos`, avoid blurry `bilinear` downscales).
- [ ] Rounded corners & backdrop margin uniform on all 4 sides.
- [ ] Typing/build waits compressed smoothly without jarring audio pitch shifts.
