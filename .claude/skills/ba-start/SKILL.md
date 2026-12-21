---
name: ba-start
description: Turn any MP3/WAV song into a verified, playable 3D neon rhythm world in Beat-Anything.
---

# Beat-Anything Guided Workflow (`ba-start`)

Follow this 6-step studio pipeline whenever a user asks to turn a song into a playable 3D rhythm world:

1. **Analyze (`ba init`)**: Run `node harness/cli/ba.mjs init <track-id> <audio.mp3> --title "<Title>"` to extract exact BPM, beat grid, 3-band energy, musical sections, and drops via `librosa`.
2. **Art Direction (`manifest.json`)**: Read `tracks/<id>/analysis.json` (BPM, key, section energies, drops). Define a vivid visual theme, bilingual title/tagline (`title`, `titleZh`, `tagline`, `taglineZh`), and 6-color high-contrast neon palette in `manifest.json`.
3. **3D World Creation (`theme.js`)**: Follow `modes/guided/skills/ba-theme/SKILL.md` to craft a unique procedural Three.js 3D world in `tracks/<id>/theme.js`.
4. **Musical Choreography (`chart.json`)**: Ensure `normal` and `hyper` difficulties align strictly to real beats/onsets, breathe on intro/bridge, and surge with symmetric patterns & chords on drops. Add timed atmospheric cues (`cues: [{ t, text, zh }]`) synced to section transitions!
5. **6-Gate Verification (`ba verify`)**: Run `node harness/cli/ba.mjs verify <track-id>`. Inspect `tracks/<id>/qa/verification.json` and the generated screenshots (`qa/shot-verse.png`, `qa/shot-drop.png`). Iterate until all 6 gates (`sync`, `playability`, `groundTruth`, `controls`, `visuals`, `mastery`) PASS.
6. **Publish (`ba publish`)**: Rebuild `registry.json` and preview in BeatHub (`node harness/cli/ba.mjs hub`).
