# Contributing to Beat-Anything v2

We welcome new **art-directed showcase games**, **editorial Style Packs**, **Coding Agent adapters**, and **RL Arena baselines**!

## 1. Submitting a New Showcase Game
1. Run our 5-stage Harness on a royalty-free / CC0 / CC BY 4.0 track (please respect copyright!):
   ```bash
   node harness/cli/ba.mjs create "path/to/track.mp3" --style <pack-or-auto>
   ```
2. Verify all 8 automated gates pass (`8/8 PASS` + VLM Critic approval + `preview.gif`):
   ```bash
   node harness/cli/ba.mjs verify <track-id>
   node harness/cli/ba.mjs publish
   ```
3. Ensure `tracks/<track-id>/manifest.json` includes proper music attribution & license, and open a PR with your `shot-title.png` & `shot-drop.png`!

## 2. Creating a New Editorial Style Pack
Add a JSON spec to `modes/style-packs/<pack-id>.json` following the schema of existing packs (palette, typography, renderer, `artRules`, and `forbidden`), then run `npm run publish` to update `style-packs.json`.

## 3. Adding a New Coding Agent CLI Adapter
Extend `AGENT_DEFS` and `runAgentPrompt()` in `harness/pipeline/AgentRunner.mjs` and verify with `npm run doctor`.
