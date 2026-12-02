# Edit Presets Index (`companions/edit-presets/`)

Choose **1 edit preset** matched by `super-edit-recommend` (or by source archetype) before building cut lists or rendering. Every preset pairs exact pacing, LUFS loudness targets, typography specs, and runnable FFmpeg / `auto-editor` / `ffmpeg-normalize` recipes.

| Preset ID | Target Format | Pacing & Look | Loudness | Entry File |
|---|---|---|---|---|
| `talking-head-crisp` | 16:9 / 4K YouTube, LinkedIn, Course | Tight `0.15s` margin jump-cuts, subtle 108% punch-in on cuts, clean lower-third | `-14 LUFS` / `-1 dBTP` | [talking-head-crisp.md](talking-head-crisp.md) |
| `viral-shorts-hormozi` | 9:16 1080x1920 TikTok, Reels, Shorts | Aggressive `0.08s` trim, 1.5s hook, high-contrast active `.ass` captions (`MarginV=280`) | `-14 LUFS` / `-1 dBTP` | [viral-shorts-hormozi.md](viral-shorts-hormozi.md) |
| `podcast-multicam` | 16:9 Master + 9:16 Clip Extracts | Speaker-diarized cuts, chapter markers, dual-track room noise cleanup | `-16 LUFS` stereo | [podcast-multicam.md](podcast-multicam.md) |
| `screen-demo-studio` | 16:9 macOS SaaS / Terminal / App Demo | Tahoe rounded bezel, soft shadow, cursor-region zoompan, dead-typing compression | `-14 LUFS` / `-1 dBTP` | [screen-demo-studio.md](screen-demo-studio.md) |
| `event-recap-montage` | 16:9 or 9:16 Multi-Clip Highlight | `scenedetect` split + beat-grid montage + speed-ramp + BGM sidechain ducking | `-14 LUFS` / `-1 dBTP` | [event-recap-montage.md](event-recap-montage.md) |
| `ecommerce-ugc-cut` | 9:16 Shopee Video, TikTok Shop, Meta UGC | 3s problem hook, 1.5–2.2s visual reset rhythm, clean spec/price CTA pill | `-14 LUFS` / `-1 dBTP` | [ecommerce-ugc-cut.md](ecommerce-ugc-cut.md) |
| `clean-doc-explainer` | 16:9 Mini-Doc, Case Study, Essay | Deliberate breathing room, subtle Ken Burns on stills, restrained editorial cards | `-16 LUFS` / `-1 dBTP` | [clean-doc-explainer.md](clean-doc-explainer.md) |
