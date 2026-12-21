<div align="center">

[English](README.md) · 简体中文

<img src="assets/readme/logo.svg" width="92" height="92" alt="Beat-Anything logo">

<h1>Beat-Anything：一曲一世界，闻声即成游</h1>

<p><a href="#快速开始"><img src="assets/readme/quick-cmd.svg" width="460" alt="npm run setup && npm run hub"></a></p>

<p><strong>把任意一首 MP3 / WAV，通过多阶段 AI Coding Agent 流水线变成完全独立可玩的 HTML5 节奏游戏。</strong></p>

[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[![20 款可玩单品](https://img.shields.io/badge/BeatHub-20_款首发单品-E85D3F?style=flat&logo=googlechrome&logoColor=white)](#beathub20-款原创独立单品)
[![8 套风格包](https://img.shields.io/badge/Style_Packs-8_套视觉体系-0F766E?style=flat&logo=palette&logoColor=white)](#8-套视觉风格包)
[![多 Agent 支持](https://img.shields.io/badge/Agents-Codex_%7C_Claude_Code_%7C_Gemini_CLI-57534E?style=flat&logo=gnubash&logoColor=white)](#用你自己的歌做游戏)
[![RL 竞技场](https://img.shields.io/badge/RL_Arena-JS_%26_Python_Gym-1E4DD8?style=flat&logo=openai&logoColor=white)](#agent-native-强化学习竞技场)

[玩出音乐的律动](#玩出音乐的律动) · [视觉风格包](#8-套视觉风格包) · [20 款首发单品](#beathub20-款原创独立单品) · [工作原理](#工作原理) · [制作你的游戏](#用你自己的歌做游戏) · [RL 竞技场](#agent-native-强化学习竞技场) · [快速开始](#快速开始)

</div>

---

## 玩出音乐的律动

**每一首歌都长出专属的玩法类型、美术风格与难度曲线，而不是千篇一律的下落轨道换皮。**

- 🎵 **真实波形精准卡点**：在写下第一行游戏代码前，先用 Librosa 确定性提取真实 BPM、小节重拍、三频能量曲线、段落与 Drop。
- 🎨 **克制统一的视觉导演**：内置 8 套视觉 Style Pack 规范配色、排版与程序化 WebAudio 拟音（Foley）。
- ⚡ **深度机制与渐进难度**：每款游戏标配 3+ 互锁动词、4 阶段递进强度、3 档难度（`Standard 1.0×` / `Master 1.5×` / `Overclock 2.0×`）、风险倍率（`×1 → ×8`）及本地最高分与 `S+`–`C` 评级结算。
- 🛡️ **8 维自动化门禁验收**：隔离无头浏览器真机试玩，自动验证节拍对齐、反事实音频真实性、3 秒挂机反退化、无文字可读性、多模态视觉盲审与 RL 泛化表现。

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/anvil-monolith/qa/preview.gif" width="100%" alt="巨碑为砧 实机预览"><br>
<b>摇滚 → 巨碑为砧（Anvil Monolith）</b><br>
踩拍砸下熔金锭<strong>亲手锻造脚下铁轨</strong>，举盾硬扛猩红齿墙，在高潮劈开黑曜石巨碑。
</td>
<td width="33%" valign="top">
<img src="tracks/origami-crane/qa/preview.gif" width="100%" alt="千羽鹤 实机预览"><br>
<b>东方 → 千羽鹤（Senbazuru）</b><br>
振翅穿过金环，<strong>收翼俯冲劈开墨云</strong>蓄下回弹高度，在飞檐与日蚀间御风前行。
</td>
<td width="33%" valign="top">
<img src="tracks/pulse-geometry/qa/preview.gif" width="100%" alt="一刀两拍 实机预览"><br>
<b>电音 → 一刀两拍（Double Cut）</b><br>
踩拍冲刺擦过珊瑚红弹幕，<strong>留下青色切痕</strong>，在下一拍直接为自己切开后续弹幕墙。
</td>
</tr>
<tr>
<td width="33%" valign="top">
<img src="tracks/dusk-glider/qa/preview.gif" width="100%" alt="踏云逐风 实机预览"><br>
<b>合成器流行 → 踏云逐风（Cloud Dancer）</b><br>
后空翻卷紧绯红长巾，<strong>空中展巾化帆滑翔</strong>，踩拱门滑轨并俯冲震碎黑曜石柱。
</td>
<td width="33%" valign="top">
<img src="tracks/orbital-relay/qa/preview.gif" width="100%" alt="黄铜子午线 实机预览"><br>
<b>科幻 → 黄铜子午线（The Brass Meridian）</b><br>
操控蓝晒黄铜圆规换轨，<strong>钉住金色卫星</strong>扫除红线水雷，攒能释放圆规电磁脉冲。
</td>
<td width="33%" valign="top">
<img src="tracks/funk-dispatch/qa/preview.gif" width="100%" alt="放克急件 实机预览"><br>
<b>放克 → 放克急件（Funk Dispatch）</b><br>
搓碟取墨、<strong>重拍压印</strong>蓄积铜管气压，连动三工位引爆三格孔版漫画狂热。
</td>
</tr>
</table>

---

## 8 套视觉风格包

[`modes/style-packs/`](modes/style-packs/) 内置 8 套截然不同的美术体系，覆盖炭黑矢量、落日剪影、宣纸水墨、火把像素、工程蓝晒、彩绘玻璃、孔版印刷与黑曜石巨构。

<table>
<tr>
<td width="25%" align="center" valign="top">
<img src="tracks/pulse-geometry/qa/shot-drop.png" width="100%" alt="包豪斯动态几何"><br>
<b>包豪斯动态几何</b><br>
<sub><code>bauhaus-kinetic</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/dusk-glider/qa/shot-drop.png" width="100%" alt="落日剪影视差"><br>
<b>落日剪影视差</b><br>
<sub><code>monument-silhouette</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/ink-blade/qa/shot-drop.png" width="100%" alt="宣纸水墨朱印"><br>
<b>宣纸水墨朱印</b><br>
<sub><code>sumi-ukiyo</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/clockwork-crypt/qa/shot-drop.png" width="100%" alt="琥珀暗夜像素"><br>
<b>琥珀暗夜像素</b><br>
<sub><code>amber-noir-pixel</code></sub>
</td>
</tr>
<tr>
<td width="25%" align="center" valign="top">
<img src="tracks/orbital-relay/qa/shot-drop.png" width="100%" alt="蓝晒工程图纸"><br>
<b>蓝晒工程图纸</b><br>
<sub><code>blueprint-draft</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/cathedral-bell/qa/shot-drop.png" width="100%" alt="彩绘玻璃与黄铜"><br>
<b>彩绘玻璃与黄铜</b><br>
<sub><code>botanical-stained-glass</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/lemonade-skate/qa/shot-drop.png" width="100%" alt="孔版印刷潮玩"><br>
<b>孔版印刷潮玩</b><br>
<sub><code>risograph-pop</code></sub>
</td>
<td width="25%" align="center" valign="top">
<img src="tracks/vortex-breaker/qa/shot-drop.png" width="100%" alt="黑曜石与熔金"><br>
<b>黑曜石与熔金</b><br>
<sub><code>obsidian-monolith</code></sub>
</td>
</tr>
</table>

---

## BeatHub：20 款原创独立单品

在 [**BeatHub**](beathub/README.md) 中即可直接试玩全部 20 款首发作品，支持悬停动态 GIF 预览、8 套风格包筛选、8 门禁与 4 帧截图审查、自然语言原地迭代以及 RL 竞技场榜单。

<p align="center">
<img src="assets/readme/cover-wall.png" width="100%" alt="Beat-Anything 20 款首发单品封面墙">
</p>

<details>
<summary><b>展开查看全部 20 款首发单品、核心玩法与验收成绩</b></summary>

| # | 作品 | 美术风格包 | 核心玩法 | 评分 | 门禁 |
| ---: | --- | --- | --- | :---: | :---: |
| 1 | **巨碑为砧（Anvil Monolith）** | `obsidian-monolith` | 黑曜石重金属锻锤滑轨——砸金锭锻造铁轨、举盾扛红墙、侧倾过断桥 | 8.2/10 | 8/8 ✓ |
| 2 | **千羽鹤（Senbazuru）** | `sumi-ukiyo` | 宣纸折纸鹤飞行——穿金环、收翼俯冲劈墨云蓄势回弹、展翼樱风爆发 | 8.2/10 | 8/8 ✓ |
| 3 | **一刀两拍（Double Cut）** | `bauhaus-kinetic` | 自由移动几何弹幕生存——踩拍擦弹留青痕切开下一拍弹幕 + 震荡波碎弹 | 8.0/10 | 8/8 ✓ |
| 4 | **踏云逐风（Cloud Dancer）** | `monument-silhouette` | 落日沙丘滑沙——空翻展巾滑翔、空中下砸碎黑曜石柱、拱门滑轨与风环 | 8.0/10 | 8/8 ✓ |
| 5 | **黄铜子午线（The Brass Meridian）** | `blueprint-draft` | 蓝晒圆规卫星轨道——踩拍换轨、钉卫星扫雷或双星连线、释放圆规脉冲 | 8.0/10 | 8/8 ✓ |
| 6 | **孤盾成阵（Aegis of the Last Rank）** | `obsidian-monolith` | 黑曜石巨像攻防——完美格挡叠盾影队列、腾跃巨石、投雷矛破弱点 | 8.0/10 | 8/8 ✓ |
| 7 | **裂界黑涡（Vortex Breaker）** | `obsidian-monolith` | 黑洞轨道破核——穿双层反向岩甲击碎奇点、极性弹反留炮双射 | 8.0/10 | 8/8 ✓ |
| 8 | **衔尾蛇·最后一笔（Ouroboros）** | `blueprint-draft` | 蓝晒回路蛇——踩拍围住红色故障点、抓尾夹合线闭合触发几何面积倍率 | 8.0/10 | 8/8 ✓ |
| 9 | **墨未干（Before the Ink Dries）** | `sumi-ukiyo` | 宣纸水墨三向剑斗——交叠按键三向连成一笔、弹反羽箭反杀、重甲两拍破甲 | 7.8/10 | 8/8 ✓ |
| 10 | **发条地宫·第十三响（Clockwork Crypt）** | `amber-noir-pixel` | 逐拍 9×7 像素地宫——绕旋转钟壳破 12 齿、跨 2 格相位突刺、炸弹甲虫连爆 | 7.8/10 | 8/8 ✓ |
| 11 | **玫瑰窗里的钟（The Bell in the Rose）** | `botanical-stained-glass` | 彩绘玻璃巨钟摆——留棱镜回声守双叶、破甲石像鬼、圣歌鸣钟全场光束 | 7.8/10 | 8/8 ✓ |
| 12 | **涟漪·灯鲤引潮（Ripples）** | `botanical-stained-glass` | 水下彩绘玻璃灯鲤——脉冲声呐绽金莲、尾波聚水母换 ×8 珊瑚盛放 | 7.8/10 | 8/8 ✓ |
| 13 | **月光特快·零点扳道房（Moonlight Express）** | `blueprint-draft` | 爵士摇摆铁路道岔——踩拍扳道放行金客车，下一拍回扳截住脱钩红货车 | 7.8/10 | 8/8 ✓ |
| 14 | **数字柠檬汽水（Digital Lemonade）** | `risograph-pop` | 孔版印刷天台轮滑——上墙喷涂网点涂鸦、带湿墨下切电线滑轨冲倍率 | 7.8/10 | 8/8 ✓ |
| 15 | **长索系日（A Sun on the Line）** | `monument-silhouette` | 落日沙海帆舟追逐——乘风越拱桥、落锚钻低渠、金叉借巨兽拉力腾空 | 7.8/10 | 8/8 ✓ |
| 16 | **义体忍者·交刃登塔（Scissor Rise）** | `bauhaus-kinetic` | 包豪斯垂直登塔——两墙瞬移交刃斩无人机、弹反狙击光束、回斩设剪刀陷阱 | 7.8/10 | 8/8 ✓ |
| 17 | **放克急件·B 面印刷社（Funk Dispatch）** | `risograph-pop` | 复古印刷唱盘三工位——搓碟取墨、压印蓄气、号角声波轰击黑胶幽灵 | 7.6/10 | 8/8 ✓ |
| 18 | **棱镜连撞（Prism Carom）** | `bauhaus-kinetic` | 环轨激光台球——绕场反弹珊瑚光束撞棱镜进角袋，后续拍点倒放光路 | 7.6/10 | 8/8 ✓ |
| 19 | **比特奇旅·铜勺炼金铺（Bit Quest）** | `amber-noir-pixel` | 逐拍像素炼金——绕台取药、斜抛药瓶入锅、驱赶偷药哥布林 | 7.6/10 | 8/8 ✓ |
| 20 | **迪斯科披萨屋·转速四十五（Disco Pizzeria）** | `risograph-pop` | 黑胶烤炉披萨杂耍——抛面团、空中拍配料、暂架唱臂叉挑战双饼连出 | 7.2/10 | 7/8 |

</details>

---

## 工作原理

Beat-Anything 采用确定性的 5 阶段生产与验证闭环（[`harness/README.md`](harness/README.md)）：

1. **音频分析（`analyze_audio.py`）**：用 Librosa + FFmpeg 提取真实 BPM、小节重拍、三频能量、段落与 Drop 写入 `analysis.json`。
2. **蓝图与规格（`blueprint.json`）**：Agent 结合 Style Pack 设计原创核心机制、3+ 互锁动词与 4 阶段递进曲线，并通过确定性规格门禁。
3. **独立构建（`game/index.html` + `game/main.js`）**：基于纯无头 [`BeatSDK`](harness/core/sdk/BeatSDK.js) 与程序拟音 [`BeatAudioFX`](harness/core/sdk/BeatAudioFX.js) 构建完全独立的单品。
4. **8 门禁与多模态盲审（`verify-v2.mjs`）**：使用隔离的 Playwright `chrome-headless-shell` 跑完 8 项自动测试、抓取 4 帧真机截图与 `preview.gif`，并由独立多模态评委盲审打分。
5. **自动精修与人机迭代（`ba iterate`）**：未通过项自动触发带图精修；发布后也可在网页或命令行随时提出意见原地升级。

<details>
<summary><b>8 项自动化验收门禁详情</b></summary>

| # | 门禁 | 检查内容 |
| ---: | --- | --- |
| 1 | `blueprint` | 校验 `design/blueprint.json` 完整性、风格包合规性与原创玩法 |
| 2 | `sync` | 谱面与游戏事件相对 Librosa 实测拍点的数学对齐度 |
| 3 | `groundTruth` | 反事实移位网格检验，证明节拍对齐真实依赖原曲波形 |
| 4 | `controls` | 真机零报错、开始 / 暂停 / 继续 / 重开完整生命周期与自动游玩命中 |
| 5 | `antiDominance` | 3.0 秒完全挂机测试，确认不操作必然产生失误或掉血 |
| 6 | `visuals` | 实时帧变化、主歌到高潮视觉跃迁、隐藏文字模式渲染与 `preview.gif` |
| 7 | `visualJudge` | 合成画面像素对比度 + 5 维独立多模态视觉评审（`qa/critic.json`） |
| 8 | `mastery` | 确定性复现 + 强化学习 Q-Learning 在未见后 40% 乐段的泛化得分 |

</details>

---

## 用你自己的歌做游戏

使用你本机任意已登录的 Coding Agent CLI（**OpenAI Codex CLI** / **Claude Code CLI** / **Gemini CLI**）：

### 方式一：网页 5 阶段创作工作室
运行 `npm run hub` 打开 `http://127.0.0.1:4173/beathub/`，拖入本地 MP3/WAV、选择 8 套 Style Pack 之一与本机 Agent，点击 **Launch 5-Stage Studio Build** 即可实时生成并自动上架。

### 方式二：命令行 `ba`
```bash
npm run doctor
node harness/cli/ba.mjs create "你的歌.mp3" --style sumi-ukiyo --agent auto
node harness/cli/ba.mjs iterate pulse-geometry "缩短冲刺冷却并丰富高潮弹幕组合"
npm run verify
npm run publish
```

---

## Agent-Native 强化学习竞技场

每首曲目均暴露确定性的 **JavaScript**（`harness/agent-api/js/BeatEnv.mjs`）与 **Python**（`harness/agent-api/python/beat_env.py`）Gym 风格强化学习环境。表格型 Q-Learning 在前 60% 乐段训练并在未见后 40% 乐段泛化打歌（20 款首发作品平均相对随机策略提升 **`+91.9%`**）。

```bash
node harness/cli/ba.mjs arena pulse-geometry
```

---

## 快速开始

### 本地运行（畅玩 + 创作新游戏）
环境要求：**Node.js `>= 18`**、**Python `>= 3.9`**（`librosa`、`numpy`、`scipy`）、**FFmpeg**，以及至少一个本地 Coding Agent CLI（`codex` / `claude` / `gemini`）：

```bash
git clone https://github.com/llj110/beat-anything.git
cd beat-anything
npm run setup
npm run hub
```

访问 **http://127.0.0.1:4173/beathub/**。

> `npm run setup` 会自动安装 Node 依赖、拉取隔离版 Playwright `chrome-headless-shell`（不干扰你的个人浏览器）、校验 Python `librosa`，并将 [`modes/`](modes/) 下的工作室技能同步安装到 Codex / Claude Code / Gemini CLI / Cursor / Antigravity。

### 静态公网部署（零后端在线试玩全部 20 款单品）
直接将本仓库导入 **Vercel**（已内置 `vercel.json`）或 **Cloudflare Pages**（无需构建命令，输出目录填 `.`）。BeatHub 会自动切换为静态展厅模式，全部 20 款游戏、风格包筛选、GIF 预览与 8 门禁报告开箱可用。

---

## 目录结构

```text
beat-anything/
├── beathub/          # 展厅前端、5 阶段工作台、8 门禁检查器与 RL 竞技场
├── harness/          # Librosa 分析、BeatSDK、BeatAudioFX、多 Agent 流水线、8 门禁与 RL API
├── modes/            # 8 套视觉 Style Pack 与规范工作室技能
├── tracks/           # 20 款已验收独立单品（音频、分析、蓝图、game/、qa/）
├── music_library/    # 3 首 CC BY 4.0 示例曲目与署名清单
├── scripts/          # 一键安装 setup.sh 与跨 Agent 技能同步 install.sh
├── registry.json     # 展厅单品索引
└── style-packs.json  # 静态托管用风格包索引
```

---

## 贡献、安全、致谢与许可

- **贡献指南**：欢迎提交新的 8 门禁验收单品、Style Pack、Agent 适配器或 RL 基线，详见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。
- **安全反馈**：详见 [`SECURITY.md`](SECURITY.md)。
- **开源致谢**：基于 [Librosa](https://librosa.org/)、[Playwright](https://playwright.dev/)、[FFmpeg](https://ffmpeg.org/) 与 [Three.js](https://threejs.org/) 等开源项目构建；演示音频源自 **Kevin MacLeod** ([incompetech.com](https://incompetech.com))（CC BY 4.0），详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
- **开源协议**：[`MIT` License](LICENSE)。

## Star History

<a href="https://www.star-history.com/#llj110/beat-anything&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=llj110/beat-anything&type=Date" />
 </picture>
</a>
