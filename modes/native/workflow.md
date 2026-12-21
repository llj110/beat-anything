# Beat-Anything Native Mode Workflow

In **Native Mode**, the Coding Agent receives an audio file and optional 1-sentence mood prompt, then autonomously executes:

1. `node harness/cli/ba.mjs init <id> <audio>` — deterministic `librosa` extraction (`analysis.json`) + initial musical chart (`chart.json`).
2. Design a bespoke visual concept and color palette in `tracks/<id>/manifest.json`.
3. Author a custom procedural Three.js world in `tracks/<id>/theme.js` with section-aware lighting, beat-reactive monuments, and drop climaxes.
4. Refine `tracks/<id>/chart.json` cues and dynamics.
5. Run `node harness/cli/ba.mjs verify <id>` — fix any failing gate (`sync`, `playability`, `groundTruth`, `controls`, `visuals`, `mastery`) until 6/6 PASS.
6. Run `node harness/cli/ba.mjs publish` to add the verified world to BeatHub.
