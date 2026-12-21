#!/usr/bin/env bash
set -euo pipefail

# Beat-Anything cross-agent skill installer (Codex, Claude Code, Gemini CLI, Cursor, Antigravity)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TARGET="${1:-$REPO_ROOT}"

for dir in ".codex/skills" ".claude/skills" ".gemini/skills" ".cursor/skills" ".agents/skills"; do
  mkdir -p "$TARGET/$dir"
  for skill in ba-start ba-theme ba-chart ba-game ba-director ba-game-feel ba-qa-review; do
    if [ -d "$REPO_ROOT/modes/guided/skills/$skill" ]; then
      rm -rf "$TARGET/$dir/$skill"
      cp -R "$REPO_ROOT/modes/guided/skills/$skill" "$TARGET/$dir/$skill"
    fi
  done
  rm -rf "$TARGET/$dir/ba-native-game"
  mkdir -p "$TARGET/$dir/ba-native-game"
  cp "$REPO_ROOT/modes/native/SKILL.md" "$TARGET/$dir/ba-native-game/SKILL.md"
done

echo "[Beat-Anything] Installed 8 studio skills into $TARGET for Codex, Claude Code, Gemini CLI, Cursor, and Antigravity."
