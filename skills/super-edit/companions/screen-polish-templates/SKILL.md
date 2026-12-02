---
name: screen-polish-templates
description: Screen-recording & SaaS product demo post-production using openscreen/Cap patterns, macOS Tahoe inset bezels, drop-shadow compositing, smooth ease-out zoompan keyframes, and super-video Remotion/HyperFrames overlay chaining.
---

# Screen Polish & Studio Demo Templates (`screen-polish-templates`)

Transform flat 16:9 screen captures into clean studio product demos without manually dragging keyframes in After Effects.

## 1. Aesthetic Baseline (macOS Tahoe Dark & Light Inset Studio)
- **Outer Canvas:** `1920x1080` or `2560x1440` calm obsidian (`#0D1017` subtle radial gradient) or soft slate light (`#EAEFF5`). Never bright neon gradients.
- **Screen Capture Frame:** scale raw screen capture to `88%` width (`1690x950` inside `1920x1080`), apply `18px` rounded corners (`geq` alpha mask) + soft elevation shadow (`-vf boxblur` / pre-rendered shadow plate) so window sits like a native studio card.
- **Typography Overlays:** pair with minimal lower-left/top-left callout badge (Inter / SF Pro Display, crisp 1px `#FFFFFF1F` border).

## 2. Clean FFmpeg Rounded Inset Frame Filter (Zero External Deps)

```bash
# Scale screen recording neatly onto a #0E1117 studio backdrop with rounded corners (r=20)
ffmpeg -y -i screen_raw.mp4 \
  -f lavfi -i "color=c=#0E1117:s=1920x1080:r=60" \
  -filter_complex "\
    [0:v]scale=1696:954:flags=lanczos,format=rgba,\
    geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(abs(W/2-X),W/2-20)*gt(abs(H/2-Y),H/2-20),if(lte(hypot(20-(W/2-abs(W/2-X)),20-(H/2-abs(H/2-Y))),20),255,0),255)'[fg];\
    [1:v][fg]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p[vout]" \
  -map "[vout]" -map "0:a?" -c:v h264_videotoolbox -q:v 74 -c:a copy edited/screen_framed.mp4
```

*Note:* `geq` is CPU-bound on ultra-long 4K captures; for `> 60s` captures, render a single static `1696x954` PNG alpha rounded mask + shadow frame via Python/Pillow (`super-visual`) and composite with fast `alphamerge` + `overlay` (`10x` faster).

## 3. Cursor Zoom & Tempo Compression
- **Tools:** Use `openscreen` (`siddharthvaddem/openscreen`) or `Cap` (`CapSoftware/Cap`) for interactive click-tracked smooth zooms when re-recording or editing `.cap` projects.
- **FFmpeg Smooth Zoom-In (`cutcli-cookbook/templates/animations/smooth-zoom-in.json`):** use `zoompan` over a short cut segment around the clicked UI panel (`z='min(zoom+0.012,1.38)'`) with exact target `(x,y)` coordinates, then crossfade back to full window.
- **Dead-Wait Removal:** trim compiler/build waits with `auto-editor` (or `ffmpeg -vf setpts=0.35*PTS` speed-ramp on silent loading intervals) and layer an unobtrusive `"Building... 3x"` pill.

## 4. Hybrid Handoff to `super-video`
For complex UI annotations (animated cursor arrows, step counters, feature callout bento cards), render transparent HUD layers (`ProRes 4444` or WebM VP9 alpha) in **`super-video`** (HyperFrames or Remotion) and overlay on top of `edited/screen_framed.mp4`.
