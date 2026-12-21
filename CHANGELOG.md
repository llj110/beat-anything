# Changelog

## v3.0.0 — 2026-12-22

- **Live Multi-Agent 60fps Real-Time Physics Arenas (`harness/arenas/`, `beathub/spectate.html`)**:
  - **Beat Tank Wars (1v1 & 4-Model Battle Royale)**: Destructible bricks, steel 1-bounce ricochet bank shots, stealth bushes, beat-synced laser/spread/shield/heal crates, shrinking storm circle.
  - **Beat Striker Soccer (1v1 & 2v2)**: Real 2D ball physics, striker/keeper roles, dash tackles, curved beat shots, Drop overdrive.
  - **Impossible 10-Room Gauntlet**: Hard trap-dungeon benchmark with alternating beat lasers, patrolling saw-drones, key-door puzzles, and 3 lives (`0%` AI full-clear saturation).
- **Real Multi-LLM Commander Bridge (`LLMCommander.mjs` + `/api/llm/decide`)**: Connect live **DeepSeek**, **OpenAI GPT**, **Google Gemini**, or **OpenRouter Claude** models via BYOK UI or CLI to command real-time units with live tactical thought callouts, plus 5 zero-key built-in Tactical AI Commanders (`ba arena-bench`).

## v2.2.0 — 2026-12-22

- **Competitive 1v1 BeatBench (`DuelEngine.mjs`, `Agents.mjs`, `Tournament.mjs`)**: Added 4 non-saturating adversarial rhythm-strategy arenas (`tempo-clash`, `polyrhythm-siege`, `stealth-jam`, `eclipse-auction`) featuring Garbage Waves, Counter-Parries, Feint Guard-Breaks, Fog of War, and Sudden Death Overclock.
- **6 Distinct AI Agents + 960-Match Bradley-Terry Elo Tournament (`ba bench`)**: Real competitive skill spread (`1030 → 1333 Elo`, non-transitive Rock-Paper-Scissors cycles, naive solo `Greedy-Tap` drops to `46.4%` while trained `Q-Learning RL` reaches `70.6%` — zero trivial `100%` saturation).
- **Playable 1v1 Arena Client (`beathub/arena.html`) + BeatHub Elo Matrix**: Play **Human vs Boss AI** on live song beats or watch **AI vs AI** live clashes with full Elo Leaderboard and 6×6 Win-Rate Matrix directly inside BeatHub (localhost & GitHub Pages).
- **Python Multi-Agent `BeatDuelEnv` (`harness/agent-api/python/beat_duel_env.py`)**: Gymnasium-compatible 2-player simultaneous rhythm-strategy environment for training and evaluating external RL/search agents.

## v2.1.0 — 2026-12-22

- **Zero-Install Browser BYOS (`BrowserBeatAnalyzer.js`)**: Drop any local MP3/WAV into BeatHub (even on static GitHub Pages) to extract BPM, beats, energy curves, and drops in <1s via WebAudio + IndexedDB and remix all 23 standalone games instantly.
- **3 Flagship Three.js WebGL 3D Games + 9th Style Pack (`neon-spatial-3d`)**: Added `warp-corridor`, `coral-abyss-3d`, and `monolith-orbit-3d` — all passing **8/8 automated gates** on real headless WebGL.
- **BeatSDK v2.1 Upgrades**: Global **Audio Offset Calibration (`±250ms`)** with live 120 BPM tap-calibrator modal in BeatHub, universal **Touch Controls** on mobile/tablet, universal **Gamepad API** bridge, and **Fever Burst** overdrive helpers.
- **Guided Mode, Modular Studio Skills, `ba mod` & `ba export`**: Added `modes/guided/SKILL.md`, 5 specialized skills in `modes/skills/`, `ModEngine.mjs` (`ba mod` for rule/speed remixing), and `Exporter.mjs` (`ba export` for itch.io bundles & standalone offline HTML).
- **Gymnasium Python RL & Live Arena Spectator**: Upgraded `beat_env.py` for `gymnasium.Env`, added 4-algorithm Python benchmark (`train_baselines.py`: Random / Q-Learning / REINFORCE PG / Greedy Oracle), and embedded an interactive **Live AI vs Random Spectator** in BeatHub.

## v2.0.0 — 2026-12-21

- Launched Beat-Anything v2 with 20 standalone art-directed rhythm games across 8 Style Packs, 5-stage multi-agent harness (`codex` / `claude` / `gemini`), 8-gate Playwright verification + VLM Art Critic, BeatHub showcase, GitHub Pages subpath portability, and automated CI test suite.
