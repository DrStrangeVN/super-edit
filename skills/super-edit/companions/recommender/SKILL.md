---
name: recommender
description: Internal recommender guide for super-edit. Always run super-edit-probe (when raw source files exist) and super-edit-recommend before picking presets, companions, and engines.
---

# `super-edit` Recommender Guide

Use `super-edit-recommend` (backed by `catalog.json` + `probe-source.mjs`) to turn raw source files and/or natural-language editing goals into a compact, exact reading list and runnable CLI recipe.

## CLI Usage

```bash
# Source-first recommendation (profiles media + combines with user intent)
super-edit-recommend --source /path/to/raw.mp4 --query "cắt khoảng lặng thêm phụ đề tiktok"

# Text-only query recommendation
super-edit-recommend --query "ghép nhiều clip du lịch theo nhạc và chỉnh màu apple log"

# Force specific preset or output structured JSON
super-edit-recommend --source /path/to/demo.mov --preset screen-demo-studio --json

# List all 7 presets & 18 editing archetypes
super-edit-recommend --list
```

## Progressive Disclosure Discipline
1. Run `super-edit-recommend`.
2. Read **only** the returned `readFirst` files (`overrides/preferences.md`, the selected preset/companion, and 1–3 exact `engineRefs`).
3. Never read all 14 `engines/` directories upfront.
