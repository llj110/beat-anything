# Studio Skill: Game Modding & Rule Variants (`ba mod`)

- Preserve parent provenance in `manifest.json` (`parentTrackId`, `modBrief`, `isMod: true`) and append the mod entry to `requirements.json`.
- Mod targets may alter rule physics, threat speed, mirror/inverted inputs, visual palette/lighting, Fever rules, or Drop escalation while keeping `analysis.json` beat alignment intact.
- Never break `window.__BA_GAME__`, `autoPlay`, `body.ba-notext`, or subpath-relative imports (`../../../harness/core/sdk/BeatSDK.js`).
- Re-verify modded tracks through all 8 automated gates (`ba verify <mod-id>`) before publishing.
