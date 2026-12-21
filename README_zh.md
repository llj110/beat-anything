# Beat-Anything

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Games](https://img.shields.io/badge/首发单品-20_款即开即玩-e85d3f.svg)](#20-款原创首发单品)
[![Style Packs](https://img.shields.io/badge/美术风格包-8_套-38c97a.svg)](#目录结构)
[![Agents](https://img.shields.io/badge/支持_Agent-Codex_%7C_Claude_Code_%7C_Gemini_CLI-1e4dd8.svg)](#快速开始)

> **扔进任意一首歌，直出一款独立可玩的音乐游戏。**

[English README](./README.md)

![Beat-Anything — 20 款原创独立音乐游戏展厅](./assets/showcase-20-mosaic.png)

---

## 简介

**Beat-Anything** 是一个开源多阶段 Agent 制作流水线，可将任意 MP3/WAV 自动转化为完全独立的 HTML5 浏览器音乐游戏。

```text
MP3 / WAV
  ├─ 1. 音频分析      (Librosa)    提取真实 BPM、小节重拍、三频能量曲线、段落与 Drop
  ├─ 2. 蓝图与规格    (Agent)      原创机制设计、Style Pack 调色与工艺、3+ 互锁操作、4 阶段递进
  ├─ 3. 独立单品构建  (Agent)      基于 BeatSDK + BeatAudioFX 输出独立 game/index.html
  ├─ 4. 8 门禁与盲审  (Playwright) 自动试玩、挂机反退化、无文字可读性、多模态视觉评审、RL 竞技场
  └─ 5. 精修与发布    (Agent)      按评审意见自动迭代、生成 preview.gif 并上架 BeatHub
```

原生支持本地 **OpenAI Codex CLI**、**Claude Code CLI** 与 **Gemini CLI**。

---

## 20 款原创首发单品

每款单品均内置 **3 档难度（`STANDARD 1.0×` / `MASTER 1.5×` / `OVERCLOCK 2.0×`）**、**4 阶段难度曲线**、**风险收益倍率（`×1 → ×8`）**、**本地最高分与 `S+/S/A/B/C` 评级结算**。

| # | 作品 | 美术风格包 | 核心玩法 | 评分 | 门禁 |
|---:|---|---|---|---|---|
| 1 | **巨碑为砧（Anvil Monolith）** | `obsidian-monolith` | 黑曜石重金属锻锤滑轨——砸金锭锻造铁轨、举盾扛红墙、侧倾过断桥 | **8.2/10** | 8/8 ✓ |
| 2 | **千羽鹤（Senbazuru）** | `sumi-ukiyo` | 宣纸折纸鹤飞行——穿金环、收翼俯冲劈墨云蓄势回弹、展翼樱风爆发 | **8.2/10** | 8/8 ✓ |
| 3 | **一刀两拍（Double Cut）** | `bauhaus-kinetic` | 自由移动几何弹幕生存——踩拍擦弹留青痕切开下一拍弹幕 + 震荡波碎弹 | **8.0/10** | 8/8 ✓ |
| 4 | **踏云逐风（Cloud Dancer）** | `monument-silhouette` | 落日沙丘滑沙——空翻展巾滑翔、空中下砸碎黑曜石柱、拱门滑轨与风环 | **8.0/10** | 8/8 ✓ |
| 5 | **黄铜子午线（The Brass Meridian）** | `blueprint-draft` | 蓝晒圆规卫星轨道——踩拍换轨、钉卫星扫雷或双星连线、释放圆规脉冲 | **8.0/10** | 8/8 ✓ |
| 6 | **孤盾成阵（Aegis of the Last Rank）** | `obsidian-monolith` | 黑曜石巨像攻防——完美格挡叠盾影队列、腾跃巨石、投雷矛破弱点 | **8.0/10** | 8/8 ✓ |
| 7 | **裂界黑涡（Vortex Breaker）** | `obsidian-monolith` | 黑洞轨道破核——穿双层反向岩甲击碎奇点、极性弹反留炮双射 | **8.0/10** | 8/8 ✓ |
| 8 | **衔尾蛇·最后一笔（Ouroboros）** | `blueprint-draft` | 蓝晒回路蛇——踩拍围住红色故障点、抓尾夹合线闭合触发几何面积倍率 | **8.0/10** | 8/8 ✓ |
| 9 | **墨未干（Before the Ink Dries）** | `sumi-ukiyo` | 宣纸水墨三向剑斗——交叠按键三向连成一笔、弹反羽箭反杀、重甲两拍破甲 | **7.8/10** | 8/8 ✓ |
| 10 | **发条地宫·第十三响（Clockwork Crypt）** | `amber-noir-pixel` | 逐拍 9×7 像素地宫——绕旋转钟壳破 12 齿、跨 2 格相位突刺、炸弹甲虫连爆 | **7.8/10** | 8/8 ✓ |
| 11 | **玫瑰窗里的钟（The Bell in the Rose）** | `botanical-stained-glass` | 彩绘玻璃巨钟摆——留棱镜回声守双叶、破甲石像鬼、圣歌鸣钟全场光束 | **7.8/10** | 8/8 ✓ |
| 12 | **涟漪·灯鲤引潮（Ripples）** | `botanical-stained-glass` | 水下彩绘玻璃灯鲤——脉冲声呐绽金莲、尾波聚水母换 ×8 珊瑚盛放 | **7.8/10** | 8/8 ✓ |
| 13 | **月光特快·零点扳道房（Moonlight Express）** | `blueprint-draft` | 爵士摇摆铁路道岔——踩拍扳道放行金客车，下一拍回扳截住脱钩红货车 | **7.8/10** | 8/8 ✓ |
| 14 | **数字柠檬汽水（Digital Lemonade）** | `risograph-pop` | 孔版印刷天台轮滑——上墙喷涂网点涂鸦、带湿墨下切电线滑轨冲倍率 | **7.8/10** | 8/8 ✓ |
| 15 | **长索系日（A Sun on the Line）** | `monument-silhouette` | 落日沙海帆舟追逐——乘风越拱桥、落锚钻低渠、金叉借巨兽拉力腾空 | **7.8/10** | 8/8 ✓ |
| 16 | **义体忍者·交刃登塔（Scissor Rise）** | `bauhaus-kinetic` | 包豪斯垂直登塔——两墙瞬移交刃斩无人机、弹反狙击光束、回斩设剪刀陷阱 | **7.8/10** | 8/8 ✓ |
| 17 | **放克急件·B 面印刷社（Funk Dispatch）** | `risograph-pop` | 复古印刷唱盘三工位——搓碟取墨、压印蓄气、号角声波轰击黑胶幽灵 | **7.6/10** | 8/8 ✓ |
| 18 | **棱镜连撞（Prism Carom）** | `bauhaus-kinetic` | 环轨激光台球——绕场反弹珊瑚光束撞棱镜进角袋，后续拍点倒放光路 | **7.6/10** | 8/8 ✓ |
| 19 | **比特奇旅·铜勺炼金铺（Bit Quest）** | `amber-noir-pixel` | 逐拍像素炼金——绕台取药、斜抛药瓶入锅、驱赶偷药哥布林 | **7.6/10** | 8/8 ✓ |
| 20 | **迪斯科披萨屋·转速四十五（Disco Pizzeria）** | `risograph-pop` | 黑胶烤炉披萨杂耍——抛面团、空中拍配料、暂架唱臂叉挑战双饼连出 | **7.2/10** | 7/8 |

---

## 快速开始

### 1. 一键安装
需要 Node.js `>= 18`、Python 3（`librosa`、`ffmpeg`）以及任意一款本地 Coding Agent CLI（**Codex** / **Claude Code** / **Gemini CLI**）：

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
```

### 2. 启动 BeatHub 展厅与 5 阶段工作室
```bash
npm run hub
```
打开 **http://127.0.0.1:4173/beathub/** 即可畅玩全部 20 款单品、审查 8 门禁与评审报告、原地提意见精修或上传本地 MP3 生成新游戏。

### 3. 命令行工具
```bash
npm run doctor
node harness/cli/ba.mjs create "你的歌.mp3" --style sumi-ukiyo --agent auto
node harness/cli/ba.mjs iterate pulse-geometry "缩短冲刺冷却并丰富高潮弹幕组合"
npm run verify
npm run publish
node harness/cli/ba.mjs arena pulse-geometry
```

---

## 目录结构

- `harness/py/analyze_audio.py` — Librosa 节拍、三频能量、段落与 Drop 提取。
- `harness/core/sdk/BeatSDK.js` — 无头音频与节拍运行时、难度/阶段曲线、本地最高分与验收契约。
- `harness/core/sdk/BeatAudioFX.js` — WebAudio 程序拟音合成工具。
- `modes/style-packs/*.json` — 8 套视觉风格包。
- `harness/pipeline/AgentRunner.mjs` & `StudioPipeline.mjs` — 多 Agent 5 阶段流水线与原地迭代流程。
- `harness/evaluation/verify-v2.mjs` — 基于隔离 `chrome-headless-shell` 的 8 维自动验收。
- `harness/agent-api/` — JS / Python 强化学习环境与基线。
- `beathub/` — 展厅、5 阶段工作台、门禁检查器与 RL 竞技场。

---

## 静态部署

仓库内置 `index.html` 与 `vercel.json`，可直接导入 **Vercel** 或 **Cloudflare Pages**（无需构建命令，输出目录 `.`）。公网访问自动切换静态展厅模式，全部 20 款游戏、风格筛选、GIF 与 8 门禁报告开箱可用。

---

## 贡献、开源致谢与许可

- 欢迎贡献新单品、Style Pack 或 Agent 适配器，详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。
- **开源依赖致谢**：音频分析、自动化验证与渲染能力基于 [Librosa](https://librosa.org/)、[Playwright](https://playwright.dev/)、[FFmpeg](https://ffmpeg.org/) 与 [Three.js](https://threejs.org/) 等开源项目构建。
- **代码许可**：[MIT License](./LICENSE)。
- **音乐署名**：演示与示例曲目源自 **Kevin MacLeod** ([incompetech.com](https://incompetech.com))，遵循 **Creative Commons: By Attribution 4.0** 协议（`music_library/CREDITS.txt`）。
