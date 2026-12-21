# Changelog

All notable changes to Beat-Anything are documented in this file.

## [2.0.0] - 2026-12-22

### Added
- **5-Stage Multi-Agent Harness** (`harness/pipeline/StudioPipeline.mjs` & `AgentRunner.mjs`) supporting **OpenAI Codex CLI**, **Claude Code CLI**, and **Gemini CLI** with automatic detection (`--agent auto|codex|claude|gemini`).
- **Headless Runtime & Foley Synth** (`harness/core/sdk/BeatSDK.js` & `BeatAudioFX.js`) with WebAudio + FFT clock, Librosa beat/section/drop events, 3 difficulty tiers (`Standard 1.0×` / `Master 1.5×` / `Overclock 2.0×`), 4-phase intensity curve, risk multiplier (`×1 → ×8`), and `localStorage` Personal Best + grading.
- **8 Visual Style Packs** (`modes/style-packs/*.json`): `amber-noir-pixel`, `bauhaus-kinetic`, `blueprint-draft`, `botanical-stained-glass`, `monument-silhouette`, `obsidian-monolith`, `risograph-pop`, and `sumi-ukiyo`.
- **8-Gate Automated Verification** (`harness/evaluation/verify-v2.mjs`) on isolated Playwright `chrome-headless-shell`: blueprint spec, beat sync, counterfactual ground-truth, live controls, 3s idle anti-dominance, 4-frame + `preview.gif` capture, independent multimodal critic review, and deterministic RL Q-Learning generalization.
- **20 Original Launch Games** across all 8 Style Packs in `tracks/`.
- **BeatHub Gallery & 5-Stage Web Studio** (`beathub/`) supporting both local live generation (`npm run hub`) and zero-backend static hosting (`vercel.json`).
- **Agent-Native RL Arena** (`harness/agent-api/`) with unified JS & Python environments and Random / Reactive / Q-Learning / Oracle baselines.
