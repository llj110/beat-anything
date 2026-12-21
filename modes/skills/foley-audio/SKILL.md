# Studio Skill: Procedural Foley & Interactive Audio

- Attach `BeatAudioFX` (`sdk.fx`) to WebAudio context for zero-latency tactile feedback on every hit, parry, hold tick, miss, and drop transition.
- Map combo tiers to rising pentatonic/harmonic intervals (`hit`, `perfect`, `heavy`, `miss`, `drop`) so streaks feel musically rewarding without clashing with the song key.
- Keep Foley gain balanced below the master music bus (`0.15 - 0.35`) so the soundtrack remains dominant.
- Always respect `sdk.getAudioOffsetMs()` via `sdk.songTime` so Bluetooth headphone players stay locked to the groove.
