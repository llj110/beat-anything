# Beat-Anything Harness

`harness/` implements the deterministic audio pipeline, headless game SDK, multi-agent orchestrator, 8-gate verification suite, and RL environment API.

## Layout

| Path | Responsibility |
| --- | --- |
| `harness/py/analyze_audio.py` | Extracts exact BPM, downbeats, 3-band energy curves, structural sections, and drops using Librosa + FFmpeg. |
| `harness/core/sdk/BeatSDK.js` | Pure headless WebAudio + FFT clock, beat/drop/section event bus, difficulty & intensity curve helpers, Personal Best storage, and `window.__BA_GAME__` contract. |
| `harness/core/sdk/BeatAudioFX.js` | Procedural WebAudio synthesis (`playDrum`, `playSlash`, `playWhoosh`, `playChime`, `playChip`, `playDamage`). |
| `harness/pipeline/AgentRunner.mjs` | Portable multi-agent CLI runner supporting `codex`, `claude`, and `gemini` (`--agent auto`). |
| `harness/pipeline/StudioPipeline.mjs` | 5-stage stateful pipeline (`analyze` → `blueprint` → `build` → `verify + critic` → `polish`) and `iterate` flow. |
| `harness/evaluation/verify-v2.mjs` | 8-gate verification on isolated Playwright `chrome-headless-shell` with 4-frame screenshots and `preview.gif`. |
| `harness/agent-api/` | Unified JS (`BeatEnv.mjs`) and Python (`beat_env.py`) Gym-style RL environments and baselines (`arena.mjs`). |
| `harness/cli/ba.mjs` | CLI entrypoint (`doctor`, `create`, `iterate`, `verify`, `critic`, `arena`, `publish`, `hub`). |
