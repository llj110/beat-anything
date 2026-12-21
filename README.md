<div align="center">

English · [简体中文](README_zh.md)

<img src="assets/readme/logo.svg" width="88" height="88" alt="Beat-Anything">

<h1>Beat-Anything</h1>

<p><a href="#quick-start"><img src="assets/readme/quick-cmd.svg" width="420" alt="npm run setup && npm run hub"></a></p>

<p><strong>Drop any song. Play a bespoke browser game.</strong></p>

<p><sub>一曲一世界，闻声即成游</sub></p>

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[Play](#play-by-feeling) · [BeatHub](#beathub) · [How It Works](#how-it-works) · [Quick Start](#quick-start) · [RL Arena](#rl-arena)

</div>

## Play by Feeling

Every song generates its own game genre, visual world, and difficulty curve—never a reskinned lane highway.

- **Real audio timing** — extracts true BPM, downbeats, energy curves, and drops directly from the waveform.
- **Original mechanics** — bullet-hell cuts, dune sandboarding, ink duels, pixel dungeons, orbital slingshots, and more.
- **Built to master** — 4-phase progression, 3 difficulty tiers, risk multipliers up to `×8`, and Personal Best grading.
- **Verified before launch** — automated headless checks for beat sync, idle stakes, no-text clarity, and visual craft.

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/anvil-monolith/qa/preview.gif" width="100%" alt="Anvil Monolith"><br>
<b>Rock → Anvil Monolith</b><br>
Slam molten ingots to <strong>forge your own rail</strong> and split the obsidian monolith on the drop.
</td>
<td width="33%" valign="top">
<img src="tracks/origami-crane/qa/preview.gif" width="100%" alt="Senbazuru"><br>
<b>Eastern → Senbazuru</b><br>
Flap through golden hoops and <strong>fold-dive through ink clouds</strong> across misty temple eaves.
</td>
<td width="33%" valign="top">
<img src="tracks/dusk-glider/qa/preview.gif" width="100%" alt="Cloud Dancer"><br>
<b>Synthpop → Cloud Dancer</b><br>
Backflip to wind your scarf, <strong>unfurl it as a sail</strong>, grind sandstone arches, and dive-slam spires.
</td>
</tr>
</table>

## Eight Visual Worlds

Generated games draw from 8 cohesive style systems in [`modes/style-packs/`](modes/style-packs/):

<table>
<tr>
<td>◼️ <strong>Bauhaus Kinetic</strong> — charcoal vector &amp; sharp cuts</td>
<td>🌅 <strong>Monument Silhouette</strong> — dusk-to-aurora parallax</td>
</tr>
<tr>
<td>🖌️ <strong>Sumi-e Ukiyo</strong> — rice-paper ink &amp; vermilion seal</td>
<td>🕯️ <strong>Amber Noir Pixel</strong> — torchlit stone grid</td>
</tr>
<tr>
<td>📐 <strong>Cyanotype Blueprint</strong> — white-line architectural draft</td>
<td>🪟 <strong>Stained Glass &amp; Brass</strong> — leaded cathedral light</td>
</tr>
<tr>
<td>🎞️ <strong>Risograph Zine</strong> — three-ink halftone paper print</td>
<td>🪨 <strong>Obsidian Monolith</strong> — brutalist basalt &amp; molten gold</td>
</tr>
</table>

## BeatHub

Explore all **20 standalone launch games** in [**BeatHub**](beathub/README.md) with live GIF previews, style filters, QA reports, and one-click polish.

<img src="assets/readme/cover-wall.webp" width="100%" alt="Beat-Anything 20 Launch Games">

<details>
<summary>View all 20 launch games</summary>

| # | Game | Style Pack | Core Mechanic | Gates |
| ---: | --- | --- | --- | :---: |
| 1 | **Anvil Monolith** (`巨碑为砧`) | `obsidian-monolith` | Tectonic rail-forge &amp; molten shield brace | 8/8 |
| 2 | **Senbazuru** (`千羽鹤`) | `sumi-ukiyo` | Origami crane wind flight &amp; fold-dive rebound | 8/8 |
| 3 | **Double Cut** (`一刀两拍`) | `bauhaus-kinetic` | Beat-dash graze cuts &amp; Overdrive shockwave | 8/8 |
| 4 | **Cloud Dancer** (`踏云逐风`) | `monument-silhouette` | Dune sandboarding, arch grinds &amp; dive-slam | 8/8 |
| 5 | **The Brass Meridian** (`黄铜子午线`) | `blueprint-draft` | Compass orbital slingshot &amp; satellite tether | 8/8 |
| 6 | **Aegis of the Last Rank** (`孤盾成阵`) | `obsidian-monolith` | Shield phalanx stomps &amp; lightning spear siege | 8/8 |
| 7 | **Vortex Breaker** (`裂界黑涡`) | `obsidian-monolith` | Singularity core breaker &amp; polarity turrets | 8/8 |
| 8 | **Ouroboros** (`衔尾蛇`) | `blueprint-draft` | On-beat blueprint serpent &amp; loop-closure clamp | 8/8 |
| 9 | **Before the Ink Dries** (`墨未干`) | `sumi-ukiyo` | 3-direction wet-ink sword duel &amp; arrow deflect | 8/8 |
| 10 | **Clockwork Crypt** (`发条地宫`) | `amber-noir-pixel` | 9×7 on-beat dungeon, phase-lunge &amp; bomb chains | 8/8 |
| 11 | **The Bell in the Rose** (`玫瑰窗里的钟`) | `botanical-stained-glass` | Stained-glass pendulum &amp; prism echo parry | 8/8 |
| 12 | **Ripples** (`涟漪·灯鲤引潮`) | `botanical-stained-glass` | Deep-sea lantern Koi &amp; sonar reef bloom | 8/8 |
| 13 | **Moonlight Express** (`月光特快`) | `blueprint-draft` | Swing-jazz railway switchboard &amp; freight catch | 8/8 |
| 14 | **Digital Lemonade** (`数字柠檬汽水`) | `risograph-pop` | Rooftop skater, billboard spray &amp; wire grind | 8/8 |
| 15 | **A Sun on the Line** (`长索系日`) | `monument-silhouette` | Desert wind-skiff &amp; Sand Leviathan harpoon | 8/8 |
| 16 | **Scissor Rise** (`交刃登塔`) | `bauhaus-kinetic` | Vertical wall-runner &amp; blink-slash scissor trap | 8/8 |
| 17 | **Funk Dispatch** (`放克急件`) | `risograph-pop` | Vinyl scratch, bass stamp &amp; brass horn console | 8/8 |
| 18 | **Prism Carom** (`棱镜连撞`) | `bauhaus-kinetic` | Orbital laser billiards &amp; reverse-echo pockets | 8/8 |
| 19 | **Bit Quest** (`铜勺炼金铺`) | `amber-noir-pixel` | On-beat pixel alchemy &amp; cauldron bank-toss | 8/8 |
| 20 | **Disco Pizzeria** (`迪斯科披萨屋`) | `risograph-pop` | Vinyl-oven dough toss &amp; double-pie juggle | 7/8 |

</details>

## How It Works

Beat-Anything orchestrates your local coding agent (**Codex**, **Claude Code**, or **Gemini CLI**) through a 5-stage loop:

1. **Analyze** — extract exact BPM, downbeats, energy bands, sections, and drops.
2. **Design** — draft an original game blueprint and visual style specification.
3. **Build** — generate a self-contained HTML5 game on headless `BeatSDK` and procedural Foley audio.
4. **Verify** — run 8 automated gates (beat sync, counterfactual grounding, idle stakes, no-text check, multimodal review, RL mastery).
5. **Refine** — polish automatically from critic notes, or iterate anytime with your own feedback.

See [`harness/README.md`](harness/README.md) for architecture and gate details.

## Quick Start

Requires **Node.js 18+**, **Python 3.9+** (`librosa`, `ffmpeg`), and one local coding agent CLI (`codex`, `claude`, or `gemini`).

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
npm run hub
```

Open **http://127.0.0.1:4173/beathub/** to play all 20 games or drop any MP3 to create your own.

Or run from the CLI:

```bash
node harness/cli/ba.mjs create "path/to/song.mp3" --style sumi-ukiyo
node harness/cli/ba.mjs iterate pulse-geometry "Tighten dash cooldown and expand drop patterns"
```

> **Static Demo:** Works out of the box on **GitHub Pages** (`.github/workflows/pages.yml` included), **Vercel** (`vercel.json`), or **Cloudflare Pages** with zero backend.

## RL Arena

Every track exposes a deterministic JS (`harness/agent-api/js/BeatEnv.mjs`) and Python (`harness/agent-api/python/beat_env.py`) Gym environment. Q-Learning trains on the first 60% and generalizes to the unseen final 40% (`+91.9%` average gain over random play).

```bash
node harness/cli/ba.mjs arena pulse-geometry
```

## Contributing & License

- **Contributing & Security**: [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CHANGELOG.md`](CHANGELOG.md)
- **Open-Source Credits**: Built with [Librosa](https://librosa.org/), [Playwright](https://playwright.dev/), [FFmpeg](https://ffmpeg.org/), and [Three.js](https://threejs.org/). Demo audio by Kevin MacLeod ([incompetech.com](https://incompetech.com), CC BY 4.0). See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- **License**: [`MIT`](LICENSE)

## Star History

<a href="https://www.star-history.com/#llj110/beat-anything&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
 </picture>
</a>
