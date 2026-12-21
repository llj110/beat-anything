# Beat-Anything Guided Mode (Interactive 6-Checkpoint Pipeline)

Use Guided Mode when a creator wants step-by-step approval rather than one-shot generation.

## Checkpoints
1. **Audio & Structure Review** (`--stage analyze`): Inspect BPM, key, downbeats, section boundaries (`intro / verse / build / drop / outro`), and drop timestamps in `tracks/<id>/analysis.json`.
2. **Style Pack & Blueprint Approval** (`--stage blueprint`): Select one of the 9 Style Packs (or define a custom palette), write `design/blueprint.json`, and approve the core loop, 3+ threat archetypes, 4-phase progression, and Drop transformation.
3. **Playable Greybox Slice** (`--stage build`): Build `game/index.html` + `game/main.js` on headless `BeatSDK` (`../../../harness/core/sdk/BeatSDK.js`) with clean hitboxes, 3 difficulty tiers, Hold/Fever depth, and `window.__BA_GAME__`.
4. **Art & Foley Elevation**: Apply Style Pack shaders/lighting/particles, procedural Foley via `BeatAudioFX`, and No-Text diegetic telegraphing (`body.ba-notext`).
5. **8-Gate Automated Verification & VLM Critic** (`ba verify <id>` + `ba critic <id>`): Inspect 4 real Chromium screenshots, `preview.gif`, counterfactual groundTruth, and RL mastery.
6. **Iterate, Mod & Export**: Polish via `ba iterate <id> "..."`, create variants via `ba mod <id> "..."`, or package for itch.io / offline play via `ba export <id>`.
