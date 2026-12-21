#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

echo "◈ Beat-Anything v2 One-Command Setup"
echo "------------------------------------"

echo "[1/4] Installing Node dependencies..."
npm install

echo "[2/4] Ensuring isolated Playwright headless browser..."
npx playwright install chromium-headless-shell || true

echo "[3/4] Checking Python + librosa..."
if ! node -e "import('./harness/pipeline/AgentRunner.mjs').then(m => process.exit(m.findPythonWithLibrosa() ? 0 : 1))"; then
  echo "  -> librosa not found yet; installing Python audio deps from requirements.txt..."
  python3 -m pip install -r requirements.txt
else
  echo "  -> Python + librosa already available."
fi

echo "[4/4] Syncing Studio Skills for Codex / Claude Code / Gemini CLI / Cursor / Antigravity..."
bash scripts/install.sh "$REPO_ROOT"

echo ""
node harness/cli/ba.mjs doctor
echo ""
echo "✓ Setup complete! Start the gallery & 5-stage studio with:"
echo "  npm run hub"
