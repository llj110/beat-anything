<div align="center">

[English](README.md) · 简体中文

<img src="assets/readme/logo.svg" width="88" height="88" alt="Beat-Anything">

<h1>Beat-Anything</h1>

<p><a href="#快速开始"><img src="assets/readme/quick-cmd.svg" width="420" alt="npm run setup && npm run hub"></a></p>

<p><strong>扔进任意一首歌，直出一款专属浏览器音乐游戏。</strong></p>

<p><sub>一曲一世界，闻声即成游</sub></p>

[![在线试玩](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9-GitHub%20Pages-e85d3f?style=flat)](https://llj110.github.io/beat-anything/)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat&logo=nodedotjs&logoColor=white)](package.json)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=flat&logo=python&logoColor=white)](requirements.txt)
[![CI](https://img.shields.io/github/actions/workflow/status/llj110/beat-anything/ci.yml?style=flat&logo=githubactions&logoColor=white&label=CI)](https://github.com/llj110/beat-anything/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow?style=flat)](LICENSE)

[**▶ 在线试玩**](https://llj110.github.io/beat-anything/) · [试玩亮点](#听见律动玩进世界) · [BeatHub](#beathub) · [工作原理](#工作原理) · [快速开始](#快速开始) · [RL 竞技场](#rl-竞技场)

</div>

## 实时多智能体竞技场（60fps 真实物理 + 多大模型对打）

除了 23 款单机音游，**Beat-Anything v3.0** 内置了 **60fps 实时多智能体竞技观战大厅**（`beathub/spectate.html`）：一眼看懂的经典竞技玩法，既可直接观战 **AI 对打**、**人类亲自上场**，也能填入自己的 **DeepSeek / OpenAI GPT / Google Gemini / OpenRouter Claude API Key** 让真实大模型同台竞技：

- **🛢️ 节奏坦克大战（1v1 & 4 模型大逃杀）** — 可破坏砖墙掩体、**钢墙反弹炮**、草丛伏击、激光/三连发/护盾空投箱与不断收缩的毒圈。
- **⚽ 霓虹节奏足球（1v1 & 2v2）** — 真实二维足球物理、前锋/门将分工、冲刺铲断、撞墙反弹传球与高潮超级射门。
- **🏰 魔鬼 10 关硬核闯关基准** — 节拍致命激光、高速巡逻电锯、钥匙机关与 3 命限时。哪怕最强策略 AI 平均也只能通过 **`2.0 / 10` 关（`0%` 全通）**，绝不存在随便 100% 满分。

```bash
node harness/cli/ba.mjs arena-bench   # 运行 160 场实时物理坦克/足球赛 + 50 次魔鬼闯关基准
```

## 听见律动，玩进世界（23 款单机作品）

每一首歌都长出专属的玩法、美术与难度曲线，而不是换皮的四轨下落。

- **双轨真实卡点** — 命令行由 Librosa 精准提取，网页端内置 **纯前端 WebAudio BYOS**：零安装拖入你自己的 MP3 即可直接游玩全部 23 款游戏。
- **2D + Three.js 3D 世界** — 20 款风格化 2D 单品 + 3 款 Three.js WebGL 3D 旗舰新作（跃迁棱镜隧道、深海发光珊瑚、黑曜石星环）。
- **商业级手感基座** — 4 阶段递进曲线、3 档难度、Fever 爆气、全局 **音画延迟校准（±250ms）** 以及 **手机触屏 & 游戏手柄** 全兼容。
- **完整工作室工具链** — **Native + Guided 双模式**、5 套模块化 Studio Skills、`ba mod` 一键二创魔改、`ba export` 独立打包与 8 门禁自动验收。

<table>
<tr>
<td width="33%" valign="top">
<img src="tracks/warp-corridor/qa/preview.gif" width="100%" alt="跃迁回廊 3D"><br>
<b>合成波 → 跃迁回廊（3D）</b><br>
在 <strong>Three.js 六边形棱镜隧道</strong> 中四象限侧倾穿环、相位破障并点火超频爆气。
</td>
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
</tr>
</table>

## 九套视觉世界

[`modes/style-packs/`](modes/style-packs/) 内置 9 套统一而克制的美术体系，搭配 [`modes/skills/`](modes/skills/) 5 套模块化工作室技能：

<table>
<tr>
<td>🌀 <strong>三维棱镜空间 3D</strong> — Three.js 体积隧道与动感侧倾</td>
<td>◼️ <strong>包豪斯动态几何</strong> — 炭黑矢量与锐利切割</td>
<td>🌅 <strong>落日剪影视差</strong> — 暮色极光多层沙丘</td>
</tr>
<tr>
<td>🖌️ <strong>宣纸水墨朱印</strong> — 飞白笔触与朱红印章</td>
<td>🕯️ <strong>琥珀暗夜像素</strong> — 火把石砖像素地宫</td>
<td>📐 <strong>蓝晒工程图纸</strong> — 精密白线与黄铜机械</td>
</tr>
<tr>
<td>🪟 <strong>彩绘玻璃与黄铜</strong> — 穹顶光束与 3D 珊瑚</td>
<td>🎞️ <strong>孔版印刷潮玩</strong> — 暖纸底三色网点印刷</td>
<td>🪨 <strong>黑曜石与熔金</strong> — 粗野玄武岩与 3D 星环</td>
</tr>
</table>

## BeatHub

在 [**BeatHub**](beathub/README.md) 浏览全部 **23 款独立单品**（20 款 2D + 3 款 Three.js 3D），支持 **浏览器端零安装拖入自己的 MP3 即刻开玩（BYOS）**、全局蓝牙延迟校准、8 门禁报告与 **AI 实时打歌观战**。

<img src="assets/readme/cover-wall.webp" width="100%" alt="Beat-Anything 独立单品合集">

<details>
<summary>展开查看全部 23 款独立单品（23/23 全部通过 8/8 门禁）</summary>

| # | 作品 | 风格包 | 核心玩法 | 门禁 |
| ---: | --- | --- | --- | :---: |
| 1 | **跃迁回廊 · 3D**（Warp Corridor） | `neon-spatial-3d` | Three.js 3D 六边形棱镜隧道四象限侧倾与超频爆气 | 8/8 |
| 2 | **深海珊瑚圣殿 · 3D**（Coral Abyss 3D） | `botanical-stained-glass` | Three.js 3D 发光魔鬼鱼洋流滑翔与声呐破雷 | 8/8 |
| 3 | **黑曜星环 · 3D**（Monolith Orbit 3D） | `obsidian-monolith` | Three.js 3D 黑曜石星环防御盾与熔金日食弹反 | 8/8 |
| 4 | **巨碑为砧**（Anvil Monolith） | `obsidian-monolith` | 黑曜石重金属锻锤滑轨与举盾格挡 | 8/8 |
| 5 | **千羽鹤**（Senbazuru） | `sumi-ukiyo` | 宣纸折纸鹤御风飞行与俯冲回弹 | 8/8 |
| 6 | **一刀两拍**（Double Cut） | `bauhaus-kinetic` | 踩拍擦弹留青痕切开后续弹幕与震荡波 | 8/8 |
| 7 | **踏云逐风**（Cloud Dancer） | `monument-silhouette` | 落日沙丘滑沙、拱门滑轨与空中俯冲 | 8/8 |
| 8 | **黄铜子午线**（The Brass Meridian） | `blueprint-draft` | 蓝晒圆规卫星轨道与钉星扫雷 | 8/8 |
| 9 | **孤盾成阵**（Aegis of the Last Rank） | `obsidian-monolith` | 黑曜石巨像盾阵格挡与雷矛破甲 | 8/8 |
| 10 | **裂界黑涡**（Vortex Breaker） | `obsidian-monolith` | 黑洞轨道破核与极性弹反双炮 | 8/8 |
| 11 | **衔尾蛇**（Ouroboros） | `blueprint-draft` | 蓝晒回路蛇与几何面积闭合倍率 | 8/8 |
| 12 | **墨未干**（Before the Ink Dries） | `sumi-ukiyo` | 宣纸三向湿墨连斩与羽箭弹反 | 8/8 |
| 13 | **发条地宫**（Clockwork Crypt） | `amber-noir-pixel` | 9×7 逐拍地宫、相位突刺与炸弹甲虫连爆 | 8/8 |
| 14 | **玫瑰窗里的钟**（The Bell in the Rose） | `botanical-stained-glass` | 彩绘玻璃巨钟摆与棱镜回声弹反 | 8/8 |
| 15 | **涟漪·灯鲤引潮**（Ripples） | `botanical-stained-glass` | 水下灯鲤声呐绽莲与尾波聚水母 | 8/8 |
| 16 | **月光特快**（Moonlight Express） | `blueprint-draft` | 爵士摇摆铁路道岔与脱钩货车截停 | 8/8 |
| 17 | **数字柠檬汽水**（Digital Lemonade） | `risograph-pop` | 天台轮滑、广告牌喷墨与电线滑轨 | 8/8 |
| 18 | **长索系日**（A Sun on the Line） | `monument-silhouette` | 落日沙海帆舟与巨型沙虫鱼叉追逐 | 8/8 |
| 19 | **交刃登塔**（Scissor Rise） | `bauhaus-kinetic` | 垂直瞬移交刃与回斩剪刀陷阱 | 8/8 |
| 20 | **放克急件**（Funk Dispatch） | `risograph-pop` | 黑胶搓碟、重拍压印与号角三工位 | 8/8 |
| 21 | **棱镜连撞**（Prism Carom） | `bauhaus-kinetic` | 环轨激光台球与角袋光路倒放 | 8/8 |
| 22 | **铜勺炼金铺**（Bit Quest） | `amber-noir-pixel` | 逐拍像素炼金与药瓶斜抛入锅 | 8/8 |
| 23 | **迪斯科披萨屋**（Disco Pizzeria） | `risograph-pop` | 黑胶烤炉抛饼与唱臂叉双饼连出 | 8/8 |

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
node harness/cli/ba.mjs create "你的歌.mp3" --style neon-spatial-3d         # Native 一键生成
node harness/cli/ba.mjs create "你的歌.mp3" --mode guided                   # Guided 分步审批
node harness/cli/ba.mjs mod warp-corridor "1.25x 镜像超频版" --fast         # 基于任意单品一键二创
node harness/cli/ba.mjs export warp-corridor --format bundle                # 导出 itch.io / 离线包
```

> **在线静态部署**：开箱支持 **GitHub Pages**（内置 `.github/workflows/pages.yml`）、**Vercel**（`vercel.json`）或 **Cloudflare Pages**，零后端即可公网畅玩全部 23 款单品，并支持浏览器端直接拖入本地 MP3 实时游玩。

## 1v1 竞技基准（BeatBench）与 RL 竞技场

单纯的单机踩拍容易让查表/贪心策略轻松刷到 `100%` 满分。**BeatBench** 新增 **4 个可玩的 1v1 竞技节奏博弈擂台**（`节拍博弈擂台`、`复节奏攻城战`、`迷雾截拍对决`、`日食能量争夺`），引入 **干扰波叠压、重拍弹反、虚招破防、水墨迷雾与日食骤死**，既支持 **人类 vs AI Boss 亲自对抗**，也支持 **AI vs AI 实时观战** 与 **960 场非饱和 Bradley-Terry Elo 排位**：

| 排名 | 智能体 | Elo | 胜率 | 风格特征 |
| :---: | --- | ---: | ---: | --- |
| 1 | **Q-Learning RL** | `1333` | `70.6%` | 多对手强化学习训练（对单机贪心胜率 `84.4%`，绝非虚高 `100%`） |
| 2 | **Aggro-Rush** | `1253` | `58.4%` | 高频干扰波强攻压制 |
| 3 | **Expectimax-Adaptive** | `1215` | `52.2%` | 在线对手建模 + 期望收益博弈搜索（对强攻胜率 `75%`） |
| 4 | **Turtle-Parry** | `1191` | `48.3%` | 反击铁壁（对博弈搜索胜率 `73.4%`） |
| 5 | **Greedy-Tap** | `1179` | `46.4%` | 单机贪心打拍（在真实 1v1 对抗中明显吃瘪） |
| 6 | **Random** | `1030` | `24.1%` | 随机合法动作基线 |

```bash
node harness/cli/ba.mjs bench                                              # 跑完 960 场 6 智能体 Elo 循环赛
python harness/agent-api/python/beat_duel_env.py --arena tempo-clash       # Python 双智能体对抗环境
python harness/agent-api/python/train_baselines.py tracks/warp-corridor/chart.json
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
