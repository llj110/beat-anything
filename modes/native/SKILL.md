---
name: ba-native-v2
description: Standalone rhythm game builder powered by BeatSDK and BeatAudioFX.
---

# Beat-Anything Game Builder (`ba-native-v2`)

Build a standalone HTML5 rhythm game inside `tracks/<id>/game/index.html` and `tracks/<id>/game/main.js` using `../../../harness/core/sdk/BeatSDK.js`.

## Requirements
1. **Self-Contained UI**: Own `100vw × 100vh`. Match the chosen Style Pack (`modes/style-packs/*.json`) with minimal corner controls (Auto-Play, Pause, Restart, Back link `href="../../../beathub/"`) and in-world health/progress indicators.
2. **Original Gameplay**: Avoid 4-lane highway templates and converging click-circle QTEs. Music should drive physics, spatial hazards, movement, or combat directly.
3. **Depth & Progression**:
   - At least 3 interlocking player actions/systems and 3+ escalating hazard/enemy archetypes.
   - 4-phase difficulty curve tied to `sdk.getIntensityPhase()` and `analysis.sections`/`analysis.drops`.
   - Title difficulty selector (`STANDARD 1.0×` / `MASTER 1.5×` / `OVERCLOCK 2.0×`) wired to `sdk.setDifficulty(...)`.
   - Risk-reward multiplier (`×1 → ×8`) via `sdk.setRiskMultiplier(...)`, Personal Best via `sdk.saveRunRecord()` / `sdk.getBestRecord()`, and `S+/S/A/B/C` end-of-run summary.
4. **Audio**: Synthesize responsive audio feedback with `sdk.fx` (`playDrum`, `playSlash`, `playWhoosh`, `playChime`, `playChip`, `playDamage`).
5. **No-Text Clarity**: Mark text UI elements with `class="ba-text-hud"` and hide them under `body.ba-notext`.
6. **Stakes & Auto-Play**: Idle play (`autoPlay === false`) must trigger real misses/damage via `sdk.recordMiss(damage)`; `autoPlay === true` must play cleanly and call `sdk.recordSuccess(...)`.
7. **Contract**: Load `../manifest.json` and `../analysis.json`, initialize `new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest })`, include `#ba-start-btn` (also `Space`), `Escape`/`P` pause, and `R` restart.
