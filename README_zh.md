<div align="center">

[English](README.md) · 简体中文

<img src="assets/readme/logo.svg" width="88" height="88" alt="Beat-Anything">

<h1>Beat-Anything</h1>

<p><a href="#快速开始"><img src="assets/readme/quick-cmd.svg" width="420" alt="npm run setup && npm run hub"></a></p>

<p><strong>扔进任意一首歌，直出一款专属浏览器音乐游戏。</strong></p>

<p><sub>一曲一世界，闻声即成游</sub></p>

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[试玩亮点](#听见律动玩进世界) · [BeatHub](#beathub) · [工作原理](#工作原理) · [快速开始](#快速开始) · [RL 竞技场](#rl-竞技场)

</div>

## 听见律动，玩进世界

每一首歌都长出专属的玩法、美术与难度曲线，而不是换皮的四轨下落。

- **真实波形卡点** — 直接从原曲提取精准 BPM、小节重拍、能量曲线与高潮 Drop。
- **原创核心机制** — 几何弹幕切痕、落日滑沙、宣纸剑斗、像素地宫、蓝晒圆规轨道等。
- **耐玩且有深度** — 4 阶段递进曲线、3 档难度选择、`×8` 风险倍率与本地最高分评级。
- **8 门禁自动验收** — 隔离无头浏览器实测节拍同步、挂机反退化、无文字可读性与视觉评审。

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/anvil-monolith/qa/preview.gif" width="100%" alt="巨碑为砧"><br>
<b>摇滚 → 巨碑为砧</b><br>
踩拍砸下熔金锭<strong>亲手锻造脚下铁轨</strong>，在高潮劈开黑曜石巨碑。
</td>
<td width="33%" valign="top">
<img src="tracks/origami-crane/qa/preview.gif" width="100%" alt="千羽鹤"><br>
<b>东方 → 千羽鹤</b><br>
振翅穿过金环，<strong>收翼俯冲劈开墨云</strong>，在飞檐与日蚀间御风前行。
</td>
<td width="33%" valign="top">
<img src="tracks/dusk-glider/qa/preview.gif" width="100%" alt="踏云逐风"><br>
<b>合成器流行 → 踏云逐风</b><br>
后空翻卷紧长巾，<strong>空中展巾化帆滑翔</strong>，踩拱门滑轨并俯冲碎柱。
</td>
</tr>
</table>

## 八套视觉世界

[`modes/style-packs/`](modes/style-packs/) 内置 8 套统一而克制的美术体系：

<table>
<tr>
<td>◼️ <strong>包豪斯动态几何</strong> — 炭黑矢量与锐利切割</td>
<td>🌅 <strong>落日剪影视差</strong> — 暮色极光多层沙丘</td>
</tr>
<tr>
<td>🖌️ <strong>宣纸水墨朱印</strong> — 飞白笔触与朱红印章</td>
<td>🕯️ <strong>琥珀暗夜像素</strong> — 火把石砖像素地宫</td>
</tr>
<tr>
<td>📐 <strong>蓝晒工程图纸</strong> — 精密白线与黄铜机械</td>
<td>🪟 <strong>彩绘玻璃与黄铜</strong> — 穹顶光束与宝石花窗</td>
</tr>
<tr>
<td>🎞️ <strong>孔版印刷潮玩</strong> — 暖纸底三色网点印刷</td>
<td>🪨 <strong>黑曜石与熔金</strong> — 粗野玄武岩与灼热裂纹</td>
</tr>
</table>

## BeatHub

在 [**BeatHub**](beathub/README.md) 浏览全部 **20 款首发独立单品**，支持悬停 GIF 预览、风格筛选、8 门禁报告与一键提意见精修。

<img src="assets/readme/cover-wall.webp" width="100%" alt="Beat-Anything 20 款首发单品">

<details>
<summary>展开查看全部 20 款首发单品</summary>

| # | 作品 | 风格包 | 核心玩法 | 门禁 |
| ---: | --- | --- | --- | :---: |
| 1 | **巨碑为砧**（Anvil Monolith） | `obsidian-monolith` | 黑曜石重金属锻锤滑轨与举盾格挡 | 8/8 |
| 2 | **千羽鹤**（Senbazuru） | `sumi-ukiyo` | 宣纸折纸鹤御风飞行与俯冲回弹 | 8/8 |
| 3 | **一刀两拍**（Double Cut） | `bauhaus-kinetic` | 踩拍擦弹留青痕切开后续弹幕与震荡波 | 8/8 |
| 4 | **踏云逐风**（Cloud Dancer） | `monument-silhouette` | 落日沙丘滑沙、拱门滑轨与空中俯冲 | 8/8 |
| 5 | **黄铜子午线**（The Brass Meridian） | `blueprint-draft` | 蓝晒圆规卫星轨道与钉星扫雷 | 8/8 |
| 6 | **孤盾成阵**（Aegis of the Last Rank） | `obsidian-monolith` | 黑曜石巨像盾阵格挡与雷矛破甲 | 8/8 |
| 7 | **裂界黑涡**（Vortex Breaker） | `obsidian-monolith` | 黑洞轨道破核与极性弹反双炮 | 8/8 |
| 8 | **衔尾蛇**（Ouroboros） | `blueprint-draft` | 蓝晒回路蛇与几何面积闭合倍率 | 8/8 |
| 9 | **墨未干**（Before the Ink Dries） | `sumi-ukiyo` | 宣纸三向湿墨连斩与羽箭弹反 | 8/8 |
| 10 | **发条地宫**（Clockwork Crypt） | `amber-noir-pixel` | 9×7 逐拍地宫、相位突刺与炸弹甲虫连爆 | 8/8 |
| 11 | **玫瑰窗里的钟**（The Bell in the Rose） | `botanical-stained-glass` | 彩绘玻璃巨钟摆与棱镜回声弹反 | 8/8 |
| 12 | **涟漪·灯鲤引潮**（Ripples） | `botanical-stained-glass` | 水下灯鲤声呐绽莲与尾波聚水母 | 8/8 |
| 13 | **月光特快**（Moonlight Express） | `blueprint-draft` | 爵士摇摆铁路道岔与脱钩货车截停 | 8/8 |
| 14 | **数字柠檬汽水**（Digital Lemonade） | `risograph-pop` | 天台轮滑、广告牌喷墨与电线滑轨 | 8/8 |
| 15 | **长索系日**（A Sun on the Line） | `monument-silhouette` | 落日沙海帆舟与巨型沙虫鱼叉追逐 | 8/8 |
| 16 | **交刃登塔**（Scissor Rise） | `bauhaus-kinetic` | 垂直瞬移交刃与回斩剪刀陷阱 | 8/8 |
| 17 | **放克急件**（Funk Dispatch） | `risograph-pop` | 黑胶搓碟、重拍压印与号角三工位 | 8/8 |
| 18 | **棱镜连撞**（Prism Carom） | `bauhaus-kinetic` | 环轨激光台球与角袋光路倒放 | 8/8 |
| 19 | **铜勺炼金铺**（Bit Quest） | `amber-noir-pixel` | 逐拍像素炼金与药瓶斜抛入锅 | 8/8 |
| 20 | **迪斯科披萨屋**（Disco Pizzeria） | `risograph-pop` | 黑胶烤炉抛饼与唱臂叉双饼连出 | 7/8 |

</details>

## 工作原理

Beat-Anything 编排你本机的 Coding Agent（**Codex** / **Claude Code** / **Gemini CLI**）完成 5 阶段闭环：

1. **音频分析** — 确定性提取 BPM、重拍、三频能量、段落与 Drop。
2. **蓝图设计** — 结合 Style Pack 设计原创机制与 4 阶段难度曲线。
3. **独立构建** — 基于无头 `BeatSDK` 与程序拟音生成独立 HTML5 单品。
4. **8 门禁验收** — 无头浏览器实测同步、反退化、无文字可读性、视觉盲审与 RL 泛化。
5. **自动精修** — 根据评审意见自动修订，或随时按你的反馈原地迭代。

详细架构与门禁说明见 [`harness/README.md`](harness/README.md)。

## 快速开始

需要 **Node.js 18+**、**Python 3.9+**（`librosa`、`ffmpeg`）以及至少一款本地 Coding Agent CLI（`codex` / `claude` / `gemini`）。

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
npm run hub
```

打开 **http://127.0.0.1:4173/beathub/** 即可试玩全部 20 款游戏，或拖入本地 MP3 生成新作。

命令行用法：

```bash
node harness/cli/ba.mjs create "你的歌.mp3" --style sumi-ukiyo
node harness/cli/ba.mjs iterate pulse-geometry "缩短冲刺冷却并丰富高潮弹幕"
```

> **在线静态部署**：开箱支持 **GitHub Pages**（内置 `.github/workflows/pages.yml`）、**Vercel**（`vercel.json`）或 **Cloudflare Pages**，零后端即可公网畅玩全部 20 款单品。

## RL 竞技场

每首曲目均暴露确定性的 JS（`harness/agent-api/js/BeatEnv.mjs`）与 Python（`harness/agent-api/python/beat_env.py`）Gym 强化学习环境：Q-Learning 在前 60% 训练并在未见后 40% 乐段泛化打歌（平均相对随机策略提升 **`+91.9%`**）。

```bash
node harness/cli/ba.mjs arena pulse-geometry
```

## 贡献与开源许可

- **贡献与安全**：[`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CHANGELOG.md`](CHANGELOG.md)
- **开源致谢**：基于 [Librosa](https://librosa.org/)、[Playwright](https://playwright.dev/)、[FFmpeg](https://ffmpeg.org/) 与 [Three.js](https://threejs.org/) 构建；演示音频源自 Kevin MacLeod ([incompetech.com](https://incompetech.com)，CC BY 4.0)，详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
- **开源协议**：[`MIT`](LICENSE)

## Star History

<a href="https://www.star-history.com/#llj110/beat-anything&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
 </picture>
</a>
