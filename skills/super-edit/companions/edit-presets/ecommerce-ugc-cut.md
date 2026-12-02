# Preset: `ecommerce-ugc-cut`

**Use when:** Product demo, unboxing, testimonial, or Shopee Video / TikTok Shop / Meta Ads creative cut from phone clips + voiceover.

## Target Spec
- **Canvas:** `1080x1920` (9:16) or `1080x1350` (4:5 Meta feed).
- **Hook Architecture (0–3s):** Lead immediately with strongest visual proof/before-after clip + 4-word bold hook banner (`<= 3s`).
- **Retention Rhythm:** Switch product angle / hand shot / close-up every `1.5–2.2s`; keep total runtime `18–35s` unless deep tutorial.
- **Audio & Captions:** Punchy voiceover (`-14 LUFS`), light upbeat bed (`-24 dB` relative), crisp Vietnamese captions at `MarginV=300` so Shop anchor card never hides text.

## Exact Pipeline Recipe

```bash
mkdir -p edited
# Trim VO pauses fast & tighten pace for UGC conversion
auto-editor ugc_raw.mp4 --edit audio:threshold=-30dB --margin 0.06s -o edited/ugc_tight.mp4
ffmpeg-normalize edited/ugc_tight.mp4 -nt ebu -t -14 -tp -1 -c:a aac -b:a 192k -o edited/ugc_norm.mp4
```

Layer `cutcli-cookbook/cookbook/product-promo.md` cards or export straight to `T-CapCut` / `pyJianYingDraft` (`companions/capcut-nle-interchange/SKILL.md`) for sticker/price-pill finishing.

## Complementary Engines to Read
- `engines/cutcli-cookbook/cookbook/product-promo.md`
- `engines/fablecut/skills/remake-reel/SKILL.md`
- `engines/seecut/SKILL.md`

## QA Checklist
- [ ] Product benefit & core visual shown within frame 0–45 (`<= 1.5s`).
- [ ] Lower 340px kept clear of key text for TikTok Shop / Shopee Video product pill.
- [ ] Real skin/product colors preserved (never oversaturated orange skin).
