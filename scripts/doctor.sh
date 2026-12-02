#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if command -v python3 >/dev/null 2>&1; then
  REAL_HOME="$(python3 -c 'import pwd,os; print(pwd.getpwuid(os.getuid()).pw_dir)')"
else
  REAL_HOME="$HOME"
fi

export PATH="$REAL_HOME/.local/bin:$PATH"

ERRORS=0

check_link() {
  local label="$1"
  local p="$2"
  if [ -L "$p" ] && [ -f "$p/SKILL.md" ]; then
    echo "[OK]      $label: $p -> $(readlink "$p")"
  else
    echo "[MISSING] $label: $p"
    ERRORS=$((ERRORS + 1))
  fi
}

echo "=== super-edit Skill Links ==="
check_link "Universal (.agents)" "$REAL_HOME/.agents/skills/super-edit"
check_link "Antigravity/Gemini" "$REAL_HOME/.gemini/config/skills/super-edit"
check_link "Claude Code" "$REAL_HOME/.claude/skills/super-edit"
if [ -d "$REAL_HOME/.codex" ]; then
  check_link "Codex" "$REAL_HOME/.codex/skills/super-edit"
fi
if [ "$HOME" != "$REAL_HOME" ] && [ -d "$HOME/.gemini/config/skills" ]; then
  check_link "Active profile" "$HOME/.gemini/config/skills/super-edit"
fi

echo ""
echo "=== Companions & 7 Edit Presets ==="
for rel in \
  "recommender/SKILL.md" \
  "recommender/catalog.json" \
  "source-profiler/SKILL.md" \
  "edit-presets/INDEX.md" \
  "edit-presets/talking-head-crisp.md" \
  "edit-presets/viral-shorts-hormozi.md" \
  "edit-presets/podcast-multicam.md" \
  "edit-presets/screen-demo-studio.md" \
  "edit-presets/event-recap-montage.md" \
  "edit-presets/ecommerce-ugc-cut.md" \
  "edit-presets/clean-doc-explainer.md" \
  "caption-sub-dub/SKILL.md" \
  "audio-color-mastering/SKILL.md" \
  "capcut-nle-interchange/SKILL.md" \
  "screen-polish-templates/SKILL.md"; do
  if [ -f "$REPO_DIR/skills/super-edit/companions/$rel" ]; then
    echo "[OK]      companions/$rel"
  else
    echo "[MISSING] companions/$rel"
    ERRORS=$((ERRORS + 1))
  fi
done

echo ""
echo "=== Vendored Engines (sources.lock.json) ==="
if [ -f "$REPO_DIR/sources.lock.json" ]; then
  node -e '
    const fs = require("fs");
    const path = require("path");
    const root = process.argv[1];
    const lock = JSON.parse(fs.readFileSync(path.join(root, "sources.lock.json"), "utf8"));
    for (const [name, info] of Object.entries(lock.engines || {})) {
      const entry = path.join(root, "skills/super-edit/engines", name, info.entrySkill);
      const ok = fs.existsSync(entry);
      const rev = info.sha ? info.sha.slice(0, 10) : (info.version || "?");
      console.log(`${ok ? "[OK]     " : "[MISSING]"} ${name.padEnd(22)} rev=${rev} files=${info.fileCount}`);
      if (!ok) process.exitCode = 1;
    }
  ' "$REPO_DIR" || ERRORS=$((ERRORS + 1))
else
  echo "[MISSING] sources.lock.json"
  ERRORS=$((ERRORS + 1))
fi

echo ""
echo "=== Probe & Recommender Self-Tests ==="
if node "$REPO_DIR/scripts/probe-source.mjs" --self-test; then
  :
else
  ERRORS=$((ERRORS + 1))
fi

if node "$REPO_DIR/scripts/recommend.mjs" --self-test; then
  :
else
  ERRORS=$((ERRORS + 1))
fi

echo ""
echo "=== Local Video Editing Runtimes ==="
check_cmd() {
  local level="$1"
  local cmd="$2"
  local note="$3"
  if command -v "$cmd" >/dev/null 2>&1; then
    echo "[OK]      $cmd ($(command -v "$cmd"))"
  else
    echo "[$level] $cmd missing ($note)"
  fi
}

check_cmd "WARN   " node "sync, probe & recommender"
check_cmd "WARN   " python3 "CapCut draft builders & scene/caption CLIs"
check_cmd "WARN   " ffmpeg "video/audio probing, filtering, loudness & render"
check_cmd "WARN   " ffprobe "media telemetry extraction"
check_cmd "INFO   " auto-editor "automated silence/motion/audio jump cuts"
check_cmd "INFO   " scenedetect "shot boundary detection & clip splitting"
check_cmd "INFO   " ffmpeg-normalize "two-pass EBU R128 loudness (-14/-16 LUFS)"
check_cmd "INFO   " whisper-cli "local GGML word/segment speech transcription"
check_cmd "INFO   " yt-dlp "reference download & test clip ingestion"
check_cmd "INFO   " uv "Python CLI tool isolation & installs"

if [ "$ERRORS" -gt 0 ]; then
  echo ""
  echo "Doctor finished with $ERRORS error(s)."
  exit 1
fi
echo ""
echo "Doctor finished cleanly."
