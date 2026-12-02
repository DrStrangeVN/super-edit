#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SKILL_SRC="$REPO_DIR/skills/super-edit"

ARCHIVE_DUPES=0
for arg in "$@"; do
  case "$arg" in
    --archive-dupes) ARCHIVE_DUPES=1 ;;
    -h|--help)
      echo "Usage: install.sh [--archive-dupes]"
      exit 0
      ;;
    *)
      echo "Unknown flag: $arg" >&2
      exit 1
      ;;
  esac
done

if command -v python3 >/dev/null 2>&1; then
  REAL_HOME="$(python3 -c 'import pwd,os; print(pwd.getpwuid(os.getuid()).pw_dir)')"
else
  REAL_HOME="$HOME"
fi

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$REAL_HOME/.agents/.skills-backup-super-edit-$STAMP"
BACKUP_CREATED=0

ensure_backup_dir() {
  if [ "$BACKUP_CREATED" -eq 0 ]; then
    mkdir -p "$BACKUP_DIR"
    BACKUP_CREATED=1
  fi
}

archive_old_if_requested() {
  local dir="$1"
  local tag="$2"
  [ "$ARCHIVE_DUPES" -eq 1 ] || return 0
  [ -d "$dir" ] || return 0

  local names=("ffmpeg-skill" "openshorts" "herk-edit-kit" "fablecut" "take-one" "video-editor-skills" "auto-editor" "seecut")
  for name in "${names[@]}"; do
    local p="$dir/$name"
    if [ -L "$p" ]; then
      echo "Removing symlink: $p -> $(readlink "$p")"
      rm -f "$p"
    elif [ -e "$p" ]; then
      ensure_backup_dir
      echo "Archiving existing skill: $p -> $BACKUP_DIR/${tag}__${name}"
      mv "$p" "$BACKUP_DIR/${tag}__${name}"
    fi
  done
}

link_skill() {
  local target_dir="$1"
  local source_path="$2"
  mkdir -p "$target_dir"
  local link_path="$target_dir/super-edit"
  if [ -e "$link_path" ] && [ ! -L "$link_path" ]; then
    ensure_backup_dir
    mv "$link_path" "$BACKUP_DIR/existing__super-edit"
  fi
  ln -sfn "$source_path" "$link_path"
  echo "Linked $link_path -> $source_path"
}

echo "REAL_HOME=$REAL_HOME"
echo "REPO_DIR=$REPO_DIR"

if [ ! -f "$SKILL_SRC/SKILL.md" ]; then
  echo "Missing $SKILL_SRC/SKILL.md" >&2
  exit 1
fi

archive_old_if_requested "$REAL_HOME/.agents/skills" "agents"
archive_old_if_requested "$REAL_HOME/.gemini/config/skills" "gemini"
archive_old_if_requested "$REAL_HOME/.claude/skills" "claude"
archive_old_if_requested "$REAL_HOME/.codex/skills" "codex"

UNIVERSAL_LINK="$REAL_HOME/.agents/skills/super-edit"
link_skill "$REAL_HOME/.agents/skills" "$SKILL_SRC"
link_skill "$REAL_HOME/.gemini/config/skills" "$UNIVERSAL_LINK"
link_skill "$REAL_HOME/.claude/skills" "$UNIVERSAL_LINK"
if [ -d "$REAL_HOME/.codex" ]; then
  link_skill "$REAL_HOME/.codex/skills" "$UNIVERSAL_LINK"
fi
if [ "$HOME" != "$REAL_HOME" ]; then
  if [ -d "$HOME/.gemini/config/skills" ]; then
    if [ "$(cd "$HOME/.gemini/config/skills" && pwd -P)" != "$(cd "$REAL_HOME/.gemini/config/skills" && pwd -P)" ]; then
      link_skill "$HOME/.gemini/config/skills" "$UNIVERSAL_LINK"
    fi
  fi
  if [ -d "$HOME/.agents/skills" ]; then
    if [ "$(cd "$HOME/.agents/skills" && pwd -P)" != "$(cd "$REAL_HOME/.agents/skills" && pwd -P)" ]; then
      link_skill "$HOME/.agents/skills" "$UNIVERSAL_LINK"
    fi
  fi
fi

BIN_DIR="$REAL_HOME/.local/bin"
mkdir -p "$BIN_DIR"
rm -f "$BIN_DIR/super-edit-doctor" "$BIN_DIR/super-edit-update" "$BIN_DIR/super-edit-sync" "$BIN_DIR/super-edit-recommend" "$BIN_DIR/super-edit-probe"

cat > "$BIN_DIR/super-edit-doctor" <<EOF
#!/usr/bin/env bash
exec bash "$REPO_DIR/scripts/doctor.sh" "\$@"
EOF

cat > "$BIN_DIR/super-edit-update" <<EOF
#!/usr/bin/env bash
exec bash "$REPO_DIR/scripts/update.sh" "\$@"
EOF

cat > "$BIN_DIR/super-edit-sync" <<EOF
#!/usr/bin/env bash
exec node "$REPO_DIR/scripts/sync.mjs" "\$@"
EOF

cat > "$BIN_DIR/super-edit-recommend" <<EOF
#!/usr/bin/env bash
exec node "$REPO_DIR/scripts/recommend.mjs" "\$@"
EOF

cat > "$BIN_DIR/super-edit-probe" <<EOF
#!/usr/bin/env bash
exec node "$REPO_DIR/scripts/probe-source.mjs" "\$@"
EOF

chmod +x \
  "$BIN_DIR/super-edit-doctor" \
  "$BIN_DIR/super-edit-update" \
  "$BIN_DIR/super-edit-sync" \
  "$BIN_DIR/super-edit-recommend" \
  "$BIN_DIR/super-edit-probe"

if [ "$HOME" != "$REAL_HOME" ] && [ -d "$HOME/.local/bin" ]; then
  if [ "$(cd "$HOME/.local/bin" && pwd -P)" != "$(cd "$BIN_DIR" && pwd -P)" ]; then
    ln -sfn "$BIN_DIR/super-edit-doctor" "$HOME/.local/bin/super-edit-doctor"
    ln -sfn "$BIN_DIR/super-edit-update" "$HOME/.local/bin/super-edit-update"
    ln -sfn "$BIN_DIR/super-edit-sync" "$HOME/.local/bin/super-edit-sync"
    ln -sfn "$BIN_DIR/super-edit-recommend" "$HOME/.local/bin/super-edit-recommend"
    ln -sfn "$BIN_DIR/super-edit-probe" "$HOME/.local/bin/super-edit-probe"
  fi
fi

echo ""
if [ "$BACKUP_CREATED" -eq 1 ]; then
  echo "Archived duplicate skills in: $BACKUP_DIR"
fi
bash "$REPO_DIR/scripts/doctor.sh"
