---
name: ba-qa-review
description: Independent 8-gate QA verification, anti-dominance playtesting, no-text inspection, and multi-round polish workflow.
---

# Beat-Anything QA, Blind Review & Polish Loop (`ba-qa-review`)

Every track/game must earn delivery through **measured browser evidence**, never guesswork:

## The 8 Automated Gates (`ba verify <id>`)
1. **`sync`**: >= 90% of chart events aligned within 38ms of real `librosa` beat/onset grid.
2. **`playability`**: Zero same-lane overlaps, fair NPS bounds, balanced lanes, Drop density > calm density.
3. **`groundTruth`**: Counterfactual quarter-beat timeline shift degrades alignment by >= 50%.
4. **`controls`**: Real Chromium run with 0 console/page/HTTP errors, full Start -> Play -> Pause -> Resume -> Restart + real keyboard input test.
5. **`antiDominance`**: Idle-player test (`autoPlay=false`, zero inputs for 3.5s) MUST register misses/shield loss or fail to match Auto-Play (prevents passive screensavers that win by doing nothing).
6. **`visuals` & `notext`**: Verifies active WebGL frame delta, captures `qa/shot-start.png`, `qa/shot-verse.png`, `qa/shot-drop.png`, `qa/shot-notext.png` (HUD text hidden), and packs animated `qa/preview.gif`.
7. **`visualJudge`**: Automated visual quality audit (non-black frame coverage, contrast, colorfulness, distinct Verse vs Drop visual transformation) + optional Codex multimodal critic writing `qa/review.json`.
8. **`mastery`**: Bit-exact deterministic replay + Tabular Q-Learning RL Agent outperforms Random by >= +40% on unseen final 40% of the track.

## Multi-Round Polish (`ba iterate <id> "<owner's exact words>"`)
- Preserve the owner's exact words verbatim in `requirements.json` (`revisions[]`).
- Pass the latest screenshots (`qa/shot-verse.png`, `qa/shot-drop.png`, `qa/shot-notext.png`) and `qa/verification.json` to the agent when polishing.
- Re-run `ba verify <id>` after every edit round and bump `buildId`.
