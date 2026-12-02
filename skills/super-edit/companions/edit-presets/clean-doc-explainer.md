# Preset: `clean-doc-explainer`

**Use when:** Brand documentary, founder story, architecture walkthrough, or narrative essay combining interview clips, still photos/diagrams, and clean typographic callouts.

## Target Spec
- **Canvas:** `1920x1080` or `3840x2160` (24fps or 30fps).
- **Pacing:** Measured `--margin 0.25s`; allow rhetorical beats `0.4–0.6s` to land before cutting.
- **Motion:** Subtle `2–4%` Ken Burns drift on still photos/PDF figures (`zoompan`), editorial Swiss/Apple Keynote lower-thirds & full-screen section divider cards (match `super-visual` / `super-video` tokens).
- **Audio:** `-16 LUFS` warm dialogue + subtle room-tone continuity under J-cuts/L-cuts (`0.25s` audio lead-in before video cut).

## Exact Pipeline Recipe

```bash
mkdir -p edited
# High-res gentle Ken Burns pan on a still photo/slide for 5s @ 30fps
ffmpeg -y -loop 1 -i slide_still.png \
  -vf "scale=3840:-1,zoompan=z='min(zoom+0.0008,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=150:s=1920x1080:fps=30,format=yuv420p" \
  -t 5 -c:v libx264 -crf 17 -pix_fmt yuv420p edited/still_motion.mp4
```

Use `engines/seecut/SKILL.md` (editorial shotbook + CapCut layered engineering) or `engines/orkas-videostudio/INDEX.md` (composition design review & visual polish) for complex multi-track essays.

## Complementary Engines to Read
- `engines/seecut/SKILL.md`
- `engines/orkas-videostudio/INDEX.md`
- `engines/video-editor-skills/skills/vlog-pacing/SKILL.md`

## QA Checklist
- [ ] J-cuts/L-cuts bridge visual changes smoothly without abrupt ambient audio drops.
- [ ] Still diagrams zoompan smoothly (`s=1920x1080` upscaled from `>= 3840px` pre-scale to eliminate subpixel jitter).
- [ ] Zero conflicting background music frequencies masking dialogue (`200Hz–3kHz` notched cleanly).
