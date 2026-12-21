# Studio Skill: Rhythm Chart & Mechanics Design

- Sync >=85% of gameplay events strictly to real `analysis.beats` / `analysis.onsets` timestamps.
- Enforce progressive escalation across 4 song phases (`sdk.getIntensityPhase()`): Phase 1 teaches core verb; Phase 2 adds secondary archetype; Phase 3 introduces syncopation/Hold streams; Phase 4 peaks on Drops.
- Support 3 difficulty tiers (`Standard 1.0x`, `Master 1.5x`, `Overclock 2.0x`) scaling speed and judgment windows via `sdk.getDifficultyScale()`.
- Include risk-reward multiplier (`x1 -> x8`) and optional Fever Burst (`sdk.chargeFever()` / `sdk.triggerFever()`).
- Anti-dominance: idle or single-key mashing must fail (`health < 85`, `misses >= 3`).
