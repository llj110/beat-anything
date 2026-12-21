# BeatHub

BeatHub (`beathub/`) is the gallery showcase, 5-stage creation studio, QA report viewer, and RL Arena dashboard for Beat-Anything.

## Modes

- **Local Studio Mode (`npm run hub`)**: Serves `/beathub/` alongside live API endpoints (`/api/agents`, `/api/style-packs`, `/api/library`, `/api/studio/create`, `/api/studio/iterate`, `/api/studio/jobs`, `/api/track/:id/qa`) so you can generate new standalone games or iterate on existing ones directly from the browser.
- **Static Showcase Mode (Vercel / Cloudflare Pages)**: Automatically detects when `/api/agents` is unavailable and falls back to static `registry.json`, `style-packs.json`, and `tracks/<id>/*.json` files so all 20 games, Style Pack filters, GIF previews, and 8-gate QA inspectors work with zero backend.
