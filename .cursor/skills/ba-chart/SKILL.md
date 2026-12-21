---
name: ba-chart
description: Design musical, ergonomic, beat-synced rhythm charts that pass Beat-Anything's 6 verification gates.
---

# Beat-Anything Chart Choreography Guide (`ba-chart`)

1. **Grid Alignment (`sync` gate)**: >= 90% of notes must sit within `38ms` of a librosa beat, 1/2-beat, 1/4-beat, or detected onset.
2. **Ergonomics (`playability` gate)**:
   - Same-lane minimum gap >= `120ms` (no impossible overlaps or hold collisions).
   - Balanced 4-lane usage: every lane receives `12%–40%` of notes (prevents 1-button dominant strategies).
   - Dynamic energy ramp: `drop` section NPS must exceed calm sections (`intro`/`bridge`/`verse`) by at least `1.15x`.
3. **Musicality**: Use recognizable 4-lane phrases (stairs, zigzags, mirrors), reserve hold notes for melodic sustains, and trigger symmetric double-taps (`lane` + `3 - lane`) on drop downbeats.
4. **Cues**: Add 4–6 timed English/Chinese poetic captions (`cues: [{ t, text, zh }]`) synced to key section transitions and drops.
