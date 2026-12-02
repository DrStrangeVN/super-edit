#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

DO_SYNC=0

for arg in "$@"; do
  case "$arg" in
    --sync) DO_SYNC=1 ;;
    -h|--help)
      echo "Usage: super-edit-update [--sync]"
      exit 0
      ;;
    *)
      echo "Unknown flag: $arg" >&2
      exit 1
      ;;
  esac
done

if [ -d "$REPO_DIR/.git" ]; then
  if [ -z "$(git -C "$REPO_DIR" status --porcelain)" ]; then
    if git -C "$REPO_DIR" remote get-url origin >/dev/null 2>&1; then
      echo "Pulling latest super-edit..."
      git -C "$REPO_DIR" pull --ff-only
    fi
  else
    echo "WARN: $REPO_DIR has local changes; skipping git pull"
  fi
fi

if [ "$DO_SYNC" -eq 1 ]; then
  echo "Syncing upstream video editing engines..."
  node "$REPO_DIR/scripts/sync.mjs"
fi

bash "$REPO_DIR/scripts/doctor.sh"
