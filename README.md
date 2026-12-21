<div align="center">

English · [简体中文](README_zh.md)

<img src="assets/readme/logo.svg" width="92" height="92" alt="Beat-Anything logo">

<h1>Beat-Anything: Drop Any Song. Play a Bespoke World.</h1>

<p><a href="#quick-start"><img src="assets/readme/quick-cmd.svg" width="460" alt="npm run setup && npm run hub"></a></p>

<p><strong>Turn any MP3 or WAV into an original, beat-synced HTML5 rhythm game—with AI coding agents.</strong></p>

<p><strong>「一曲一世界，闻声即成游」</strong></p>

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[![20 Playable Games](https://img.shields.io/badge/BeatHub-20_Launch_Games-E85D3F?style=flat&logo=googlechrome&logoColor=white)](#beathub-20-original-standalone-games)
[![8 Style Packs](https://img.shields.io/badge/Style_Packs-8_Visual_Systems-0F766E?style=flat&logo=palette&logoColor=white)](#visual-style-packs)
[![Multi-Agent](https://img.shields.io/badge/Agents-Codex_%7C_Claude_Code_%7C_Gemini_CLI-57534E?style=flat&logo=gnubash&logoColor=white)](#make-your-own-game)
[![RL Arena](https://img.shields.io/badge/RL_Arena-JS_%26_Python_Gym-1E4DD8?style=flat&logo=openai&logoColor=white)](#agent-native-rl-arena)

[Play by Feeling](#play-by-feeling) · [Style Packs](#visual-style-packs) · [20 Launch Games](#beathub-20-original-standalone-games) · [How It Works](#how-beat-anything-works) · [Make Your Own](#make-your-own-game) · [RL Arena](#agent-native-rl-arena) · [Quick Start](#quick-start)

</div>

---

## Play by Feeling

**Every song becomes its own mechanical genre, visual craft, and difficulty curve—never a reskinned lane template.**

- 🎵 **Real waveform precision:** Librosa extracts exact BPM, downbeats, 3-band energy curves, sections, and musical drops before a single line of game code is written.
- 🎨 **Cohesive art direction:** 8 curated visual Style Packs enforce restrained palettes, bespoke typography, and procedural WebAudio Foley sound design.
- ⚡ **Progressive mastery:** Every game ships with 3 interlocking mechanics, 4-phase intensity escalation, 3 difficulty tiers (`Standard 1.0×` / `Master 1.5×` / `Overclock 2.0×`), risk multipliers (`×1 → ×8`), and Personal Best grading (`S+`–`C`).
- 🛡️ **Automated 8-gate verification:** Every build is headless-tested for beat alignment, counterfactual musical grounding, 3-second idle stakes, no-text visual clarity, multimodal review, and RL generalization.

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/anvil-monolith/qa/preview.gif" width="100%" alt="Anvil Monolith gameplay"><br>
<b>Rock → Anvil Monolith</b><br>
Slam molten ingots to <strong>forge your own rail</strong>, brace crimson shockwalls, and split the monolith on the Drop.
</td>
<td width="33%" valign="top">
<img src="tracks/origami-crane/qa/preview.gif" width="100%" alt="Senbazuru gameplay"><br>
<b>Eastern → Senbazuru</b><br>
Flap through golden hoops and <strong>fold-dive through ink clouds</strong> to store rebound height across temple eaves.
</td>
<td width="33%" valign="top">
<img src="tracks/pulse-geometry/qa/preview.gif" width="100%" alt="Double Cut gameplay"><br>
<b>EDM → Double Cut</b><br>
Graze live coral waves on beat to <strong>stamp a cyan cut</strong> that punches an escape gap through the next volley.
</td>
</tr>
<tr>
<td width="33%" valign="top">
<img src="tracks/dusk-glider/qa/preview.gif" width="100%" alt="Cloud Dancer gameplay"><br>
<b>Synthpop → Cloud Dancer</b><br>
Backflip to wind your crimson scarf, <strong>unfurl it as a sail</strong>, grind sandstone arches, and dive-slam obsidian pillars.
</td>
<td width="33%" valign="top">
<img src="tracks/orbital-relay/qa/preview.gif" width="100%" alt="The Brass Meridian gameplay"><br>
<b>Sci-Fi → The Brass Meridian</b><br>
Swing a blueprint drafting compass to <strong>pin golden satellites</strong>, sweep redline mines, and fire Compass EMPs.
</td>
<td width="33%" valign="top">
<img src="tracks/funk-dispatch/qa/preview.gif" width="100%" alt="Funk Dispatch gameplay"><br>
<b>Funk → Funk Dispatch</b><br>
Scratch skipping needles for ink, <strong>stamp bass beats</strong> for brass horn pressure, and ignite 3-panel comic Fever.
</td>
</tr>
</table>

---

## Visual Style Packs

Eight distinct visual systems in [`modes/style-packs/`](modes/style-packs/) keep every generated game visually intentional across dark, light, vector, pixel, ink, stained-glass, blueprint, and risograph aesthetics.

<table>
<tr>
<td width="25%" align="center" valign="top">
<img src="tracks/pulse-geometry/qa/shot-drop.png" width="100%" alt="Bauhaus Kinetic"><br>
<b>Bauhaus Kinetic</b><br>
<sub><code>bauhaus-kinetic</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/dusk-glider/qa/shot-drop.png" width="100%" alt="Monument Silhouette"><br>
<b>Monument Silhouette</b><br>
<sub><code>monument-silhouette</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/ink-blade/qa/shot-drop.png" width="100%" alt="Sumi-e Ukiyo"><br>
<b>Sumi-e Ukiyo</b><br>
<sub><code>sumi-ukiyo</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/clockwork-crypt/qa/shot-drop.png" width="100%" alt="Amber Noir Pixel"><br>
<b>Amber Noir Pixel</b><br>
<sub><code>amber-noir-pixel</code></sub>
</td>
</tr>
<tr>
<td width="25%" align="center" valign="top">
<img src="tracks/orbital-relay/qa/shot-drop.png" width="100%" alt="Blueprint Draft"><br>
<b>Cyanotype Blueprint</b><br>
<sub><code>blueprint-draft</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/cathedral-bell/qa/shot-drop.png" width="100%" alt="Botanical Stained Glass"><br>
<b>Stained Glass &amp; Brass</b><br>
<sub><code>botanical-stained-glass</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/lemonade-skate/qa/shot-drop.png" width="100%" alt="Risograph Pop"><br>
<b>Risograph Indie Zine</b><br>
<sub><code>risograph-pop</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/vortex-breaker/qa/shot-drop.png" width="100%" alt="Obsidian Monolith"><br>
<b>Obsidian &amp; Molten Gold</b><br>
<sub><code>obsidian-monolith</code></sub>
</td>
</tr>
</table>

---

## BeatHub: 20 Original Standalone Games

Browse all 20 launch games in [**BeatHub**](beathub/README.md) with live GIF hover previews, Style Pack filters, 8-gate + 4-screenshot QA inspectors, one-click feedback iteration, and RL Arena benchmarks.

<p align="center">
<img src="assets/readme/cover-wall.png" width="100%" alt="Beat-Anything 20 Launch Games Cover Wall">
</p>

<details>
<summary><b>Browse all 20 launch games, genres, verification scores &amp; gates</b></summary>

| # | Game | Style Pack | Core Mechanic | Score | Gates |
| ---: | --- | --- | --- | :---: | :---: |
| 1 | **Anvil Monolith (`巨碑为砧`)** | `obsidian-monolith` | Tectonic rail-forge — slam molten ingots to lay track, brace crimson barriers, bank chasms | 8.2/10 | 8/8 ✓ |
| 2 | **Senbazuru (`千羽鹤`)** | `sumi-ukiyo` | Origami crane flight — flap through golden hoops, fold-dive ink clouds for rebound height, unleash sakura gusts | 8.2/10 | 8/8 ✓ |
| 3 | **Double Cut (`一刀两拍`)** | `bauhaus-kinetic` | Free-movement bullet-hell — beat-dash grazes stamp cyan cuts that punch gaps through the next wave + Overdrive Shockwave | 8.0/10 | 8/8 ✓ |
| 4 | **Cloud Dancer (`踏云逐风`)** | `monument-silhouette` | Sunset sandboarding — backflip scarf-glide, mid-air Dive-Slam obsidian smash, arch grinds &amp; aurora wind rings | 8.0/10 | 8/8 ✓ |
| 5 | **The Brass Meridian (`黄铜子午线`)** | `blueprint-draft` | Compass orbital slingshot — snap-shift concentric rings, pin satellites to sweep mines, fire Compass EMP | 8.0/10 | 8/8 ✓ |
| 6 | **Aegis of the Last Rank (`孤盾成阵`)** | `obsidian-monolith` | Boss shield siege — build a shield phalanx on seismic stomps, vault boulders, hurl lightning spears | 8.0/10 | 8/8 ✓ |
| 7 | **Vortex Breaker (`裂界黑涡`)** | `obsidian-monolith` | Singularity core breaker — fire molten shards through counter-rotating armor, flip polarity to leave twin turrets | 8.0/10 | 8/8 ✓ |
| 8 | **Ouroboros: The Missing Line (`衔尾蛇`)** | `blueprint-draft` | Blueprint loop-closure serpent — steer on beat to encircle redline faults &amp; snap the moving clamp for area multipliers | 8.0/10 | 8/8 ✓ |
| 9 | **Before the Ink Dries (`墨未干`)** | `sumi-ukiyo` | Rice-paper sword duel — overlap 3 directional cuts into one wet brushstroke, arrow deflect-back, 2-beat armored clashes | 7.8/10 | 8/8 ✓ |
| 10 | **Clockwork Crypt (`发条地宫·第十三响`)** | `amber-noir-pixel` | Turn-on-beat 9×7 pixel dungeon — orbit a rotating boss breach, 2-tile Phase-Lunge over traps, Bomb Beetle 3×3 chains | 7.8/10 | 8/8 ✓ |
| 11 | **The Bell in the Rose (`玫瑰窗里的钟`)** | `botanical-stained-glass` | Stained-glass pendulum parry — swing a chained brass bell leaving prism echoes to guard dual leaves + Choir Bell Overdrive | 7.8/10 | 8/8 ✓ |
| 12 | **Ripples: The Lantern Koi (`涟漪·灯鲤引潮`)** | `botanical-stained-glass` | Deep-sea stained-glass Koi — pulse lantern sonar ripples, gather jellyfish tendrils in your wake for ×8 Reef Bloom | 7.8/10 | 8/8 ✓ |
| 13 | **Moonlight Express (`月光特快`)** | `blueprint-draft` | Swing-jazz railway switchboard — flip track levers on beat to route brass expresses and reverse-catch decoupled freight | 7.8/10 | 8/8 ✓ |
| 14 | **Digital Lemonade (`数字柠檬汽水`)** | `risograph-pop` | Risograph rooftop skater — wall-ride halftone billboards to spray wet ink, drop-grind wires to cash multiplier chains | 7.8/10 | 8/8 ✓ |
| 15 | **A Sun on the Line (`长索系日`)** | `monument-silhouette` | Desert wind-skiff chase — tack sails over arches, anchor under aqueducts, harpoon a pursuing Sand Leviathan for lift | 7.8/10 | 8/8 ✓ |
| 16 | **Scissor Rise (`义体忍者·交刃登塔`)** | `bauhaus-kinetic` | Vertical wall-runner — blink-slash between monolith shafts, deflect sniper beams, scissor-trap drones on return cuts | 7.8/10 | 8/8 ✓ |
| 17 | **Funk Dispatch (`放克急件`)** | `risograph-pop` | Print-shop vinyl console — scratch needles for ink, stamp bass beats for horn pressure, trigger comic Fever | 7.6/10 | 8/8 ✓ |
| 18 | **Prism Carom (`棱镜连撞`)** | `bauhaus-kinetic` | Orbital beam billiards — bank coral lasers off rotating prisms into corner pockets that replay shots in reverse | 7.6/10 | 8/8 ✓ |
| 19 | **Bit Quest: The Copper Ladle (`铜勺炼金铺`)** | `amber-noir-pixel` | On-beat pixel alchemy — hop reagent pedestals, bank-toss vials into the cauldron, fend off goblin thieves | 7.6/10 | 8/8 ✓ |
| 20 | **Disco Pizzeria (`迪斯科披萨屋`)** | `risograph-pop` | Vinyl-oven pizza juggler — toss halftone dough, slap toppings mid-air, park a pie on the fork tonearm for double orders | 7.2/10 | 7/8 |

</details>

---

## How Beat-Anything Works

Beat-Anything runs a deterministic 5-stage creation and verification loop ([`harness/README.md`](harness/README.md)):

1. **Analyze (`analyze_audio.py`)**  
   Librosa + FFmpeg extract real BPM, downbeat-aligned beats, 3-band energy curves, structural sections, and drops into `analysis.json`.
2. **Blueprint (`blueprint.json`)**  
   The agent selects or applies a Style Pack, invents an original mechanic with 3+ interlocking verbs and a 4-phase progression curve, and passes deterministic spec validation.
3. **Build (`game/index.html` + `game/main.js`)**  
   The agent builds a self-contained HTML5 game on top of pure headless [`BeatSDK`](harness/core/sdk/BeatSDK.js) and procedural Foley [`BeatAudioFX`](harness/core/sdk/BeatAudioFX.js).
4. **Verify & Critique (`verify-v2.mjs`)**  
   Isolated Playwright `chrome-headless-shell` runs all 8 verification gates, captures 4 live frames (`title`, `verse`, `drop`, `notext`) + `preview.gif`, and invokes an independent multimodal critic.
5. **Auto-Polish & Iterate (`ba iterate`)**  
   Any failing gate or critique triggers an automatic revision pass with screenshot evidence; after publishing, owners can refine any game at any time via Web Studio or CLI.

<details>
<summary><b>The 8 Automated Verification Gates</b></summary>

| # | Gate | What It Verifies |
| ---: | --- | --- |
| 1 | `blueprint` | Complete `design/blueprint.json` spec, valid Style Pack, non-clone core mechanic |
| 2 | `sync` | Mathematical alignment of game events against measured Librosa beat timestamps |
| 3 | `groundTruth` | Counterfactual shifted-grid check proving real alignment drops when beat timing is offset |
| 4 | `controls` | Zero console/page errors, working start / pause / resume / restart lifecycle &amp; `autoPlay` hits |
| 5 | `antiDominance` | 3.0-second idle playtest proving standing still suffers real misses or health loss |
| 6 | `visuals` | Active frame motion delta, Verse-to-Drop transformation, `body.ba-notext` render &amp; `preview.gif` |
| 7 | `visualJudge` | Composited pixel luminance/contrast metrics + 5-axis independent multimodal critic (`qa/critic.json`) |
| 8 | `mastery` | Deterministic replay + RL Q-Learning generalization from first 60% to unseen final 40% |

</details>

---

## Make Your Own Game

Bring your own local coding agent subscription (**OpenAI Codex CLI**, **Claude Code CLI**, or **Gemini CLI**).

### Option A — 5-Stage Web Studio (BeatHub)
Run `npm run hub`, open `http://127.0.0.1:4173/beathub/`, drop any local MP3/WAV, pick one of the 8 Style Packs (or `Auto-Match`), choose your local Coding Agent, and click **Launch 5-Stage Studio Build**.

### Option B — CLI (`ba`)
```bash
# Check Python/Librosa, FFmpeg, Playwright, installed agents, and Style Packs
npm run doctor

# Generate a brand-new standalone game from any audio file
node harness/cli/ba.mjs create "path/to/song.mp3" --style sumi-ukiyo --agent auto

# Refine an existing game with natural-language feedback
node harness/cli/ba.mjs iterate pulse-geometry "Tighten dash cooldown and expand drop wave patterns"

# Verify all games across 8 gates and publish registry.json + style-packs.json
npm run verify
npm run publish
```

---

## Agent-Native RL Arena

Every track exposes a deterministic **JavaScript** (`harness/agent-api/js/BeatEnv.mjs`) and **Python** (`harness/agent-api/python/beat_env.py`) Gym-style environment. Tabular Q-Learning trains on the opening 60% of a track and generalizes to the unseen final 40% (`+91.9%` average accuracy gain over random play across the 20 launch games).

```bash
node harness/cli/ba.mjs arena pulse-geometry
```

```python
from harness.agent_api.python.beat_env import BeatEnv

env = BeatEnv("tracks/pulse-geometry/chart.json")
obs = env.reset()
done = False
while not done:
    obs, reward, done, info = env.step(action=0)
```

---

## Quick Start

### Local Setup (Play + Create New Games)
Requires **Node.js `>= 18`**, **Python `>= 3.9`** (`librosa`, `numpy`, `scipy`), **FFmpeg**, and at least one local Coding Agent CLI (`codex`, `claude`, or `gemini`):

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
npm run hub
```

Open **http://127.0.0.1:4173/beathub/**.

> `npm run setup` installs Node dependencies, downloads the isolated Playwright `chrome-headless-shell` (leaving your personal browser untouched), verifies Python `librosa`, and installs the studio skills from [`modes/`](modes/) for Codex, Claude Code, Gemini CLI, Cursor, and Antigravity.

### Static Online Deployment (Play All 20 Games with Zero Backend)
Import this repository directly into **Vercel** (`vercel.json` included) or **Cloudflare Pages** (no build command, output directory `.`). BeatHub automatically enters Static Showcase Mode with all 20 games, Style Pack filters, GIF previews, and 8-gate QA inspectors working out of the box.

---

## Project Layout

```text
beat-anything/
├── beathub/          # Showcase gallery, 5-stage Web Studio, QA inspector & RL Arena UI
├── harness/          # Librosa analysis, BeatSDK, BeatAudioFX, multi-agent pipeline, 8-gate verifier & RL API
├── modes/            # 8 visual Style Packs & canonical studio skills
├── tracks/           # 20 verified standalone games (audio, analysis, blueprint, game/, qa/)
├── music_library/    # 3 CC BY 4.0 starter tracks + full attribution ledger
├── scripts/          # One-command setup.sh & cross-agent skill installer install.sh
├── registry.json     # Published showcase manifest
└── style-packs.json  # Static Style Pack index for zero-backend deployments
```

---

## Changelog

<details>
<summary><b>v2.0.0 — 2026-12-22 (Initial Open-Source Release)</b></summary>

- Launched the 5-stage multi-agent Harness (`codex` / `claude` / `gemini`), pure headless `BeatSDK` + `BeatAudioFX`, 8 visual Style Packs, 8-gate Playwright verification + multimodal critic, RL Arena, and 20 original standalone games. See [`CHANGELOG.md`](CHANGELOG.md).

</details>

## Contributing & Security

- Contributions (new verified games, Style Packs, agent adapters, or RL baselines) are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md).
- For private vulnerability reports, see [`SECURITY.md`](SECURITY.md).

## Acknowledgements & License

- **License**: Released under the [`MIT` License](LICENSE).
- **Open-Source Dependencies & Audio Credits**: Built with [Librosa](https://librosa.org/), [Playwright](https://playwright.dev/), [FFmpeg](https://ffmpeg.org/), and [Three.js](https://threejs.org/), with CC BY 4.0 demo audio by **Kevin MacLeod** ([incompetech.com](https://incompetech.com)). Full terms in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Star History

<a href="https://www.star-history.com/#llj110/beat-anything&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
 </picture>
</a>
