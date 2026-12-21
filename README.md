# Beat-Anything

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Games](https://img.shields.io/badge/Showcase_Games-20_Playable-e85d3f.svg)](#showcase-20-original-games)
[![Style Packs](https://img.shields.io/badge/Style_Packs-8-38c97a.svg)](#architecture)
[![Agents](https://img.shields.io/badge/Agents-Codex_%7C_Claude_Code_%7C_Gemini_CLI-1e4dd8.svg)](#quick-start)

> **One song in. One playable rhythm game out.**

[中文文档](./README_zh.md)

![Beat-Anything — 20 Original Standalone Rhythm Games](./assets/showcase-20-mosaic.png)

---

## Overview

**Beat-Anything** is an open-source multi-stage agent harness that turns any MP3/WAV into a standalone HTML5 rhythm game.

```text
MP3 / WAV
  ├─ 1. Audio Analysis      (Librosa)    BPM, downbeats, 3-band energy, sections, drops
  ├─ 2. Blueprint & Spec    (Agent)      Original genre, Style Pack palette, 3+ mechanics, 4-phase curve
  ├─ 3. Standalone Build    (Agent)      Self-contained game/index.html on BeatSDK + BeatAudioFX
  ├─ 4. 8-Gate + Critic     (Playwright) Automated playtest, anti-dominance, no-text check, multimodal review, RL arena
  └─ 5. Polish & Publish    (Agent)      Critic-driven revision, preview.gif, BeatHub registry
```

Works locally with **OpenAI Codex CLI**, **Claude Code CLI**, or **Gemini CLI**.

---

## Showcase (20 Original Games)

Every game includes **3 difficulty tiers** (`STANDARD 1.0×` / `MASTER 1.5×` / `OVERCLOCK 2.0×`), **4-phase progression**, **risk-reward multipliers (`×1 → ×8`)**, **Personal Best + `S+/S/A/B/C` grading**, and **8-gate verification**.

| # | Game | Style Pack | Core Mechanic | Score | Gates |
|---:|---|---|---|---|---|
| 1 | **Anvil Monolith (`巨碑为砧`)** | `obsidian-monolith` | Tectonic rail-forge — slam molten ingots to lay track, brace crimson barriers, bank chasms | **8.2/10** | 8/8 ✓ |
| 2 | **Senbazuru (`千羽鹤`)** | `sumi-ukiyo` | Origami crane flight — flap through golden hoops, fold-dive ink clouds for rebound height, unleash sakura gusts | **8.2/10** | 8/8 ✓ |
| 3 | **Double Cut (`一刀两拍`)** | `bauhaus-kinetic` | Free-movement bullet-hell — beat-dash grazes stamp cyan cuts that open gaps through the next wave + Overdrive Shockwave | **8.0/10** | 8/8 ✓ |
| 4 | **Cloud Dancer (`踏云逐风`)** | `monument-silhouette` | Sunset dune sandboarding — backflip scarf-glide, mid-air Dive-Slam obsidian smash, arch grinds & aurora wind rings | **8.0/10** | 8/8 ✓ |
| 5 | **The Brass Meridian (`黄铜子午线`)** | `blueprint-draft` | Compass orbital slingshot — snap-shift concentric rings, pin satellites to sweep mines, fire Compass EMP | **8.0/10** | 8/8 ✓ |
| 6 | **Aegis of the Last Rank (`孤盾成阵`)** | `obsidian-monolith` | Colossus boss siege — build a shield phalanx on seismic stomps, vault boulders, hurl lightning spears | **8.0/10** | 8/8 ✓ |
| 7 | **Vortex Breaker (`裂界黑涡`)** | `obsidian-monolith` | Singularity core breaker — fire molten shards through counter-rotating armor, flip polarity to leave twin turrets | **8.0/10** | 8/8 ✓ |
| 8 | **Ouroboros: The Missing Line (`衔尾蛇`)** | `blueprint-draft` | Blueprint loop-closure serpent — steer on beat to encircle redline faults & snap the moving clamp for area multipliers | **8.0/10** | 8/8 ✓ |
| 9 | **Before the Ink Dries (`墨未干`)** | `sumi-ukiyo` | Rice-paper sword duel — overlap 3 directional cuts into one wet brushstroke, arrow deflect-back, 2-beat armored clashes | **7.8/10** | 8/8 ✓ |
| 10 | **Clockwork Crypt (`发条地宫·第十三响`)** | `amber-noir-pixel` | Turn-on-beat 9×7 pixel dungeon — orbit a rotating boss breach, 2-tile Phase-Lunge over traps, Bomb Beetle 3×3 chains | **7.8/10** | 8/8 ✓ |
| 11 | **The Bell in the Rose (`玫瑰窗里的钟`)** | `botanical-stained-glass` | Stained-glass pendulum parry — swing a chained brass bell leaving prism echoes to guard dual leaves + Choir Bell Overdrive | **7.8/10** | 8/8 ✓ |
| 12 | **Ripples: The Lantern Koi (`涟漪·灯鲤引潮`)** | `botanical-stained-glass` | Deep-sea stained-glass Koi — pulse lantern sonar ripples, gather jellyfish tendrils in your wake for ×8 Reef Bloom | **7.8/10** | 8/8 ✓ |
| 13 | **Moonlight Express (`月光特快`)** | `blueprint-draft` | Swing-jazz railway switchboard — flip track levers on beat to route brass expresses and reverse-catch decoupled freight | **7.8/10** | 8/8 ✓ |
| 14 | **Digital Lemonade (`数字柠檬汽水`)** | `risograph-pop` | Risograph rooftop skater — wall-ride halftone billboards to spray wet ink, drop-grind wires to cash multiplier chains | **7.8/10** | 8/8 ✓ |
| 15 | **A Sun on the Line (`长索系日`)** | `monument-silhouette` | Desert wind-skiff chase — tack sails over arches, anchor under aqueducts, harpoon a pursuing Sand Leviathan for lift | **7.8/10** | 8/8 ✓ |
| 16 | **Scissor Rise (`义体忍者·交刃登塔`)** | `bauhaus-kinetic` | Vertical wall-runner — blink-slash between monolith shafts, deflect sniper beams, scissor-trap drones on return cuts | **7.8/10** | 8/8 ✓ |
| 17 | **Funk Dispatch (`放克急件`)** | `risograph-pop` | Print-shop vinyl console — scratch needles for ink, stamp bass beats for horn pressure, trigger comic Fever | **7.6/10** | 8/8 ✓ |
| 18 | **Prism Carom (`棱镜连撞`)** | `bauhaus-kinetic` | Orbital beam billiards — bank coral lasers off rotating prisms into corner pockets that replay shots in reverse | **7.6/10** | 8/8 ✓ |
| 19 | **Bit Quest: The Copper Ladle (`铜勺炼金铺`)** | `amber-noir-pixel` | On-beat pixel alchemy — hop reagent pedestals, bank-toss vials into the cauldron, fend off goblin thieves | **7.6/10** | 8/8 ✓ |
| 20 | **Disco Pizzeria (`迪斯科披萨屋`)** | `risograph-pop` | Vinyl-oven pizza juggler — toss halftone dough, slap toppings mid-air, park a pie on the fork tonearm for double orders | **7.2/10** | 7/8 |

---

## Quick Start

### 1. Setup
Requires Node.js `>= 18`, Python 3 (`librosa`, `ffmpeg`), and at least one local Coding Agent CLI (**Codex**, **Claude Code**, or **Gemini CLI**):

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
```

### 2. Launch BeatHub & 5-Stage Studio
```bash
npm run hub
```
Open **http://127.0.0.1:4173/beathub/** to play all 20 games, inspect 8-gate & critic reports, polish any game with feedback, or drop an MP3 to generate a new standalone game.

### 3. CLI
```bash
npm run doctor
node harness/cli/ba.mjs create "path/to/song.mp3" --style sumi-ukiyo --agent auto
node harness/cli/ba.mjs iterate pulse-geometry "Tighten dash cooldown and expand drop wave patterns"
npm run verify
npm run publish
node harness/cli/ba.mjs arena pulse-geometry
```

---

## Architecture

- `harness/py/analyze_audio.py` — Librosa BPM, beat, 3-band energy, section, and drop extraction.
- `harness/core/sdk/BeatSDK.js` — Headless WebAudio + FFT clock, beat/drop/section events, difficulty/phase helpers, Personal Best storage, and verification contract.
- `harness/core/sdk/BeatAudioFX.js` — Procedural WebAudio synthesis toolkit.
- `modes/style-packs/*.json` — 8 visual Style Packs (`amber-noir-pixel`, `bauhaus-kinetic`, `blueprint-draft`, `botanical-stained-glass`, `monument-silhouette`, `obsidian-monolith`, `risograph-pop`, `sumi-ukiyo`).
- `harness/pipeline/AgentRunner.mjs` & `StudioPipeline.mjs` — Multi-agent 5-stage pipeline (`codex` / `claude` / `gemini`) and `iterate` workflow.
- `harness/evaluation/verify-v2.mjs` — 8-gate verification using isolated Playwright `chrome-headless-shell`.
- `harness/agent-api/` — JS (`BeatEnv.mjs`) and Python (`beat_env.py`) RL environments and baselines.
- `beathub/` — Showcase gallery, 5-Stage Studio UI, QA Inspector, and RL Arena.

---

## Static Deployment

BeatHub works as a zero-backend static site on **Vercel** (`vercel.json` included) or **Cloudflare Pages** (build command: none, output directory: `.`). All 20 games, Style Pack filters, GIF previews, and 8-gate QA inspectors work directly in the browser.

---

## Contributing, Acknowledgements & License

- Contributions are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md).
- **Open-Source Dependencies**: Built with [Librosa](https://librosa.org/), [Playwright](https://playwright.dev/), [FFmpeg](https://ffmpeg.org/), and [Three.js](https://threejs.org/).
- **Code License**: [MIT License](./LICENSE).
- **Music Attribution**: Demo & starter tracks by **Kevin MacLeod** ([incompetech.com](https://incompetech.com)), licensed under **Creative Commons: By Attribution 4.0** (`music_library/CREDITS.txt`).
