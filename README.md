<div align="center">

English · [简体中文](README_zh.md)

<img src="assets/readme/logo.svg" width="88" height="88" alt="Beat-Anything">

<h1>Beat-Anything</h1>

<p><a href="#quick-start"><img src="assets/readme/quick-cmd.svg" width="420" alt="npm run setup && npm run hub"></a></p>

<p><strong>Drop any song. Play a bespoke browser game.</strong></p>

<p><sub>一曲一世界，闻声即成游</sub></p>

[![Live Demo](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-e85d3f?style=flat)](https://llj110.github.io/beat-anything/)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[**▶ Live Demo**](https://llj110.github.io/beat-anything/) · [Play](#play-by-feeling) · [BeatHub](#beathub) · [How It Works](#how-it-works) · [Quick Start](#quick-start) · [RL Arena](#rl-arena)

</div>

## Live Multi-Agent Competitive Arena (60fps Physics + Multi-LLM)

Beyond solo rhythm games, **Beat-Anything v3.0** includes a real-time 60fps **Multi-Agent Esports & Hard Benchmark Studio** (`beathub/spectate.html`) where anyone can watch **AI vs AI** battles, jump in as **Human P1**, or plug in **real DeepSeek / OpenAI GPT / Google Gemini / OpenRouter Claude API keys** to pit live LLMs head-to-head:

- **🛢️ Beat Tank Wars (1v1 & 4-Model Battle Royale)** — destructible brick fortresses, metallic steel **1-bounce ricochet bank shots**, stealth bushes, beat-synced laser/spread/shield crates, and a shrinking storm circle.
- **⚽ Beat Striker Soccer (1v1 & 2v2)** — real 2D ball physics, striker/keeper roles, dash tackles, wall rebounds, and Drop overdrive shots.
- **🏰 Impossible 10-Room Gauntlet** — brutal trap dungeon (alternating beat lasers, patrolling saw-drones, key-door puzzles, 3 lives). Even top tactical AI clears only **`2.0 / 10` rooms (`0%` full clear)** — zero trivial `100%` saturation.

```bash
node harness/cli/ba.mjs arena-bench   # 160 real-time Tank/Soccer matches + 50 Gauntlet runs
```

## Play by Feeling (23 Solo Worlds)

Every song generates its own game genre, visual world, and difficulty curve—never a reskinned lane highway.

- **Real audio timing** — Librosa on CLI + pure in-browser **WebAudio BYOS** (drop any local MP3 on the live site to play all 23 games with zero install).
- **2D + Three.js 3D worlds** — 20 painterly 2D games plus 3 flagship WebGL 3D experiences (prism tunnels, bioluminescent coral reefs, orbital citadels).
- **Built for feel** — 4-phase escalation, 3 difficulty tiers, Fever overdrive, risk multipliers up to `×8`, global **Audio Offset Calibration (`±250ms`)**, plus **Touch & Gamepad** support.
- **Full studio toolchain** — **Native + Guided** creation modes, 5 modular Studio Skills, `ba mod` rule remixing, `ba export` standalone bundles, and 8-gate automated verification.

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/warp-corridor/qa/preview.gif" width="100%" alt="Warp Corridor 3D"><br>
<b>Synthwave → Warp Corridor (3D)</b><br>
Bank a 3D prism jet through a <strong>hexagonal WebGL warp tunnel</strong>, phase-dash barriers, and ignite Hyper-Fever.
</td>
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
</tr>
</table>

## Nine Visual Worlds

Generated games draw from 9 cohesive style systems in [`modes/style-packs/`](modes/style-packs/) and 5 modular skills in [`modes/skills/`](modes/skills/):

<table>
<tr>
<td>🌀 <strong>Spatial Prism 3D</strong> — Three.js WebGL tunnels &amp; banking</td>
<td>◼️ <strong>Bauhaus Kinetic</strong> — charcoal vector &amp; sharp cuts</td>
<td>🌅 <strong>Monument Silhouette</strong> — dusk-to-aurora parallax</td>
</tr>
<tr>
<td>🖌️ <strong>Sumi-e Ukiyo</strong> — rice-paper ink &amp; vermilion seal</td>
<td>🕯️ <strong>Amber Noir Pixel</strong> — torchlit stone grid</td>
<td>📐 <strong>Cyanotype Blueprint</strong> — white-line architectural draft</td>
</tr>
<tr>
<td>🪟 <strong>Stained Glass &amp; Brass</strong> — cathedral light &amp; 3D reefs</td>
<td>🎞️ <strong>Risograph Zine</strong> — three-ink halftone paper print</td>
<td>🪨 <strong>Obsidian Monolith</strong> — brutalist basalt &amp; 3D citadels</td>
</tr>
</table>

## BeatHub

Explore all **23 standalone launch games** (20 bespoke 2D + 3 flagship Three.js 3D) in [**BeatHub**](beathub/README.md) with **instant in-browser BYOS MP3 remixing**, global **Audio Offset Calibration**, live GIF previews, QA reports, and **Live RL Spectator**.

<img src="assets/readme/cover-wall.webp" width="100%" alt="Beat-Anything Standalone Games">

<details>
<summary>View all 23 standalone games (23/23 verified 8/8)</summary>

| # | Game | Style Pack | Core Mechanic | Gates |
| ---: | --- | --- | --- | :---: |
| 1 | **Warp Corridor** (`跃迁回廊 · 3D`) | `neon-spatial-3d` | Three.js 3D prism warp tunnel, 4-sector banking &amp; Hyper-Fever | 8/8 |
| 2 | **Coral Abyss 3D** (`深海珊瑚圣殿 · 3D`) | `botanical-stained-glass` | Three.js 3D bioluminescent reef glider &amp; sonar mine shatter | 8/8 |
| 3 | **Monolith Orbit 3D** (`黑曜星环 · 3D`) | `obsidian-monolith` | Three.js 3D orbital citadel shield &amp; solar eclipse parry | 8/8 |
| 4 | **Anvil Monolith** (`巨碑为砧`) | `obsidian-monolith` | Tectonic rail-forge &amp; molten shield brace | 8/8 |
| 5 | **Senbazuru** (`千羽鹤`) | `sumi-ukiyo` | Origami crane wind flight &amp; fold-dive rebound | 8/8 |
| 6 | **Double Cut** (`一刀两拍`) | `bauhaus-kinetic` | Beat-dash graze cuts &amp; Overdrive shockwave | 8/8 |
| 7 | **Cloud Dancer** (`踏云逐风`) | `monument-silhouette` | Dune sandboarding, arch grinds &amp; dive-slam | 8/8 |
| 8 | **The Brass Meridian** (`黄铜子午线`) | `blueprint-draft` | Compass orbital slingshot &amp; satellite tether | 8/8 |
| 9 | **Aegis of the Last Rank** (`孤盾成阵`) | `obsidian-monolith` | Shield phalanx stomps &amp; lightning spear siege | 8/8 |
| 10 | **Vortex Breaker** (`裂界黑涡`) | `obsidian-monolith` | Singularity core breaker &amp; polarity turrets | 8/8 |
| 11 | **Ouroboros** (`衔尾蛇`) | `blueprint-draft` | On-beat blueprint serpent &amp; loop-closure clamp | 8/8 |
| 12 | **Before the Ink Dries** (`墨未干`) | `sumi-ukiyo` | 3-direction wet-ink sword duel &amp; arrow deflect | 8/8 |
| 13 | **Clockwork Crypt** (`发条地宫`) | `amber-noir-pixel` | 9×7 on-beat dungeon, phase-lunge &amp; bomb chains | 8/8 |
| 14 | **The Bell in the Rose** (`玫瑰窗里的钟`) | `botanical-stained-glass` | Stained-glass pendulum &amp; prism echo parry | 8/8 |
| 15 | **Ripples** (`涟漪·灯鲤引潮`) | `botanical-stained-glass` | Deep-sea lantern Koi &amp; sonar reef bloom | 8/8 |
| 16 | **Moonlight Express** (`月光特快`) | `blueprint-draft` | Swing-jazz railway switchboard &amp; freight catch | 8/8 |
| 17 | **Digital Lemonade** (`数字柠檬汽水`) | `risograph-pop` | Rooftop skater, billboard spray &amp; wire grind | 8/8 |
| 18 | **A Sun on the Line** (`长索系日`) | `monument-silhouette` | Desert wind-skiff &amp; Sand Leviathan harpoon | 8/8 |
| 19 | **Scissor Rise** (`交刃登塔`) | `bauhaus-kinetic` | Vertical wall-runner &amp; blink-slash scissor trap | 8/8 |
| 20 | **Funk Dispatch** (`放克急件`) | `risograph-pop` | Vinyl scratch, bass stamp &amp; brass horn console | 8/8 |
| 21 | **Prism Carom** (`棱镜连撞`) | `bauhaus-kinetic` | Orbital laser billiards &amp; reverse-echo pockets | 8/8 |
| 22 | **Bit Quest** (`铜勺炼金铺`) | `amber-noir-pixel` | On-beat pixel alchemy &amp; cauldron bank-toss | 8/8 |
| 23 | **Disco Pizzeria** (`迪斯科披萨屋`) | `risograph-pop` | Vinyl-oven dough toss &amp; double-pie juggle | 8/8 |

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
node harness/cli/ba.mjs create "path/to/song.mp3" --style neon-spatial-3d   # Native 1-shot
node harness/cli/ba.mjs create "path/to/song.mp3" --mode guided             # Step-by-step checkpoint
node harness/cli/ba.mjs mod warp-corridor "1.25x mirror overdrive" --fast   # Fork & mod any game
node harness/cli/ba.mjs export warp-corridor --format bundle                # itch.io / offline export
```

> **Static Demo:** Works out of the box on **GitHub Pages** (`.github/workflows/pages.yml` included), **Vercel** (`vercel.json`), or **Cloudflare Pages** — including **zero-install BYOS MP3 remixing** in the browser.

## Competitive BeatBench & RL Arena

Single-player rhythm timing saturates quickly (`100%` for lookup bots). **BeatBench** adds **4 playable 1v1 competitive rhythm-strategy arenas** (`Tempo Clash`, `Polyrhythm Siege`, `Stealth Jam`, `Eclipse Auction`) with **Garbage Waves, Counter-Parries, Feint Guard-Breaks, Fog of War, and Sudden Death** — playable **Human vs Boss AI** or **AI vs AI** live in BeatHub, with a non-saturating **Bradley-Terry Elo Leaderboard** across 6 agent archetypes (960 matches):

| Rank | Agent | Elo | Win Rate | Style |
| :---: | --- | ---: | ---: | --- |
| 1 | **Q-Learning RL** | `1333` | `70.6%` | Multi-opponent trained RL (beats Greedy-Tap `84.4%`, never trivially `100%`) |
| 2 | **Aggro-Rush** | `1253` | `58.4%` | Garbage-pressure rushdown |
| 3 | **Expectimax-Adaptive** | `1215` | `52.2%` | Online opponent-modeling + payoff search (`75%` vs Aggro) |
| 4 | **Turtle-Parry** | `1191` | `48.3%` | Timed counter-parry specialist (`73.4%` vs Expectimax) |
| 5 | **Greedy-Tap** | `1179` | `46.4%` | Naive solo-rhythm bot (punished by adversarial play) |
| 6 | **Random** | `1030` | `24.1%` | Uniform legal action baseline |

```bash
node harness/cli/ba.mjs bench                                              # 960-match 6-agent Elo tournament
python harness/agent-api/python/beat_duel_env.py --arena tempo-clash       # Python Multi-Agent Duel Env
python harness/agent-api/python/train_baselines.py tracks/warp-corridor/chart.json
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
