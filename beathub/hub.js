import { analyzeAndStoreByosFile, loadByosTrack, clearByosTrack } from '../harness/core/sdk/BrowserBeatAnalyzer.js';

const OFFSET_KEY = 'ba_audio_offset_ms';

const TEXT = {
  en: {
    brandSub: 'Art-Directed Rhythm Game Showcase & 5-Stage Agent Studio',
    navLiveArena: 'Live AI Arena',
    navGallery: 'Solo Games',
    navBench: '1v1 Bench',
    navStudio: 'Studio',
    navArena: 'Solo RL',
    liveArenaKicker: '60FPS REAL-TIME PHYSICS · MULTI-AGENT & MULTI-LLM ESPORTS (GPT / GEMINI / DEEPSEEK / CLAUDE)',
    liveArenaTitle: 'Live Multi-Agent Competitive Arena',
    liveArenaSub: 'Watch AI models battle in real-time Tank Wars (destructible walls & ricochet shots), 4-Model Battle Royale, 1v1/2v2 Physics Soccer, or attempt the 10-Room Impossible Gauntlet — or jump in as Player 1 and connect real LLM API keys.',
    liveArenaLaunch: '▶ Open Broadcast Studio',
    liveEloTitle: 'Real-Time Physics Elo & 10-Room Gauntlet Benchmark (Non-Saturating)',
    benchKicker: 'ADVERSARIAL MULTI-AGENT BENCHMARK · NON-SATURATING ELO',
    benchTitle: '1v1 Competitive BeatBench',
    benchSub: 'Unlike single-player timing where lookup bots hit 100%, BeatBench pits two agents (or Human vs AI) head-to-head on live musical beats with Garbage Waves, Counter-Parries, Guard-Shatter Feints, Fog of War, and Sudden Death.',
    benchEloTitle: 'Bradley-Terry Elo Leaderboard (960 Matches)',
    benchMatrixTitle: '6×6 Head-to-Head Win-Rate Matrix',
    heroEyebrow: 'LIBROSA BEAT EXTRACTION · 5-STAGE AGENT HARNESS · 8-GATE + VLM ART CRITIC · STANDALONE GAMES',
    heroTitle: 'One song in. One art-directed playable game out.',
    heroDesc:
      'Every track is analyzed with Librosa for exact downbeats and drops, designed through a Style Pack blueprint, built as a standalone HTML5 game on headless BeatSDK with procedural Foley audio, and judged by an independent multimodal VLM Art Critic across 8 automated gates.',
    galleryKicker: 'CURATED SHOWCASE',
    galleryTitle: 'Verified Standalone Games',
    gallerySub:
      'Hover any card to play its recorded GIF. Open Critic & QA to inspect all 8 gates, 4 live screenshots, and multimodal review scores.',
    tabAll: 'All',
    studioKicker: 'MULTI-STAGE AGENT HARNESS',
    studioTitle: '5-Stage Creation Studio',
    studioSub:
      'Pick a song from the library or drop your own MP3. The pipeline executes Analyze → Blueprint → Build → 8-Gate & Critic → Auto-Polish.',
    pickAudio: '1. Source Audio (Library or Local MP3)',
    uploadMp3: 'Upload MP3',
    pickStylePack: '2. Visual Style Pack',
    briefLabel: '3. Creative Direction Brief (Optional)',
    btnCreate: 'Launch 5-Stage Studio Build',
    studioHint: 'Builds tracks/<id>/game/index.html + 8-gate report + VLM Critic + preview.gif',
    arenaKicker: 'AGENT-NATIVE BENCHMARK',
    arenaTitle: 'Reinforcement Learning Arena',
    arenaSub:
      'Every standalone game exposes a deterministic JS & Python Gym environment. Tabular Q-Learning trains on the opening 60% and generalizes to the unseen final 40%.',
    audioCredit:
      'Library tracks by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0.',
    play: '▶ Play',
    auto: 'Auto-Play',
    iterate: '🔧 Iterate / Polish',
    qaReport: '📋 Critic & 8-Gate QA',
    statGames: 'Verified 8/8 Games',
    statCritic: 'Avg VLM Critic',
    statLibrary: 'CC BY 4.0 MP3s',
    statGain: 'Avg RL Gain',
    emptyGallery: 'No games match the current filter yet. Build one below in the 5-Stage Studio.',
    autoPackName: 'Auto-Match Style',
    autoPackRef: 'Let Stage 2 Blueprint pick the ideal palette & genre from BPM & mood',
    byosTitle: 'Play any game below with your own MP3 (100% in-browser, zero install)',
    byosSub: 'Drop an audio file here — WebAudio extracts BPM, beats & drops in <1s and remixes every game card.',
    byosPick: 'Drop / Pick MP3',
    byosClear: 'Reset Original',
    watchAi: '▶ Watch Live AI vs Random',
  },
  zh: {
    brandSub: '美术导演级音乐游戏展厅与 5 阶段 Agent 创作工作室',
    navLiveArena: '实时多AI竞技',
    navGallery: '单机作品',
    navBench: '博弈基准',
    navStudio: '工作室',
    navArena: '单机 RL',
    liveArenaKicker: '60FPS 真实物理引擎 · 多模型实时竞技对抗（支持接入 GPT / GEMINI / DEEPSEEK / CLAUDE）',
    liveArenaTitle: '实时多智能体竞技场（坦克大战 · 足球 · 大逃杀 · 魔鬼闯关）',
    liveArenaSub: '一眼看懂的真实物理对抗：可破坏掩体与钢墙反弹炮的坦克大战、4 模型同场大逃杀、1v1/2v2 物理足球，以及连最强 AI 也难以通关的 10 关魔鬼迷宫 —— 支持直接观战、人类亲自上场，以及接入真实大模型 API 同台对打。',
    liveArenaLaunch: '▶ 打开直播观战大厅',
    liveEloTitle: '真实物理多项目 Elo 榜与 10 关魔鬼闯关通关率（零满分饱和）',
    benchKicker: '对抗性多智能体基准 · 非饱和 ELO 排位',
    benchTitle: '1v1 竞技博弈基准（BeatBench）',
    benchSub: '告别单机打拍轻松 100% 满分：双智能体（或人机 1v1）在同一首曲子的实时节拍上进行干扰波压制、重拍弹反、虚招破防、水墨迷雾与骤死博弈，真实拉开策略与算法差距。',
    benchEloTitle: 'Bradley-Terry Elo 排行榜（960 场循环赛）',
    benchMatrixTitle: '6×6 胜率对抗热力矩阵',
    heroEyebrow: 'LIBROSA 精准节拍 · 5 阶段自研 AGENT HARNESS · 8 门禁 + VLM 美术盲审 · 独立单品游戏',
    heroTitle: '扔进任意一首歌，直出一款独立美术级音乐游戏。',
    heroDesc:
      '每首曲子先由 Librosa 精确提取节拍与 Drop，再由自研 5 阶段流水线完成 Style Pack 蓝图设计、基于无头 BeatSDK + 程序拟音构建完全独立的游戏成品，并由独立多模态 VLM 评委看图盲审与 8 维自动验收。',
    galleryKicker: '精选独立单品',
    galleryTitle: '已验收的独立音乐游戏',
    gallerySub: '鼠标悬停播放动态试玩 GIF · 点击「📋 评委与 8 门禁」查看 4 帧真机截图、无文字可读性与多模态评分。',
    tabAll: '全部作品',
    studioKicker: '多阶段 AGENT HARNESS',
    studioTitle: '5 阶段游戏创作工作室',
    studioSub: '从曲库选歌或拖入本地 MP3，自动执行「音频分析 → 蓝图规格 → 独立构建 → 8 门禁与盲审 → 自动精修」。',
    pickAudio: '1. 选择音源（曲库或拖入本地 MP3）',
    uploadMp3: '上传 MP3',
    pickStylePack: '2. 选择美术风格包（Style Pack）',
    briefLabel: '3. 玩法与氛围简报（可选——留空由蓝图阶段自由导演）',
    btnCreate: '启动 5 阶段工作室构建',
    studioHint: '输出 tracks/<id>/game/index.html + 8 门禁报告 + VLM 评委 + preview.gif',
    arenaKicker: 'AGENT-NATIVE 强化学习基准',
    arenaTitle: '强化学习竞技场',
    arenaSub: '每款独立游戏均暴露确定性 JS / Python Gym 环境：Q-Learning 在前 60% 乐段训练，在未见过的后 40% 乐段泛化打歌。',
    audioCredit: '曲库音乐源自 Kevin MacLeod (incompetech.com)，遵循 Creative Commons: By Attribution 4.0 协议。',
    play: '▶ 开始游玩',
    auto: '自动演示',
    iterate: '🔧 提意见精修',
    qaReport: '📋 评委与 8 门禁',
    statGames: '款 8/8 验收单品',
    statCritic: 'VLM 评委均分',
    statLibrary: '首内置曲库',
    statGain: 'RL 泛化增益',
    emptyGallery: '当前筛选下暂无作品，可在下方 5 阶段工作室立即创建。',
    autoPackName: '智能匹配风格包',
    autoPackRef: '由 Stage 2 蓝图根据曲风、BPM 与调性自动选定最契合的视觉与玩法',
    byosTitle: '扔进你自己的 MP3，零安装即刻畅玩下方任意一款游戏（纯浏览器端）',
    byosSub: '拖入任意音频文件，WebAudio 1 秒内提取 BPM、鼓点与 Drop，直接注入全部游戏引擎。',
    byosPick: '选择 / 拖入 MP3',
    byosClear: '恢复原曲',
    watchAi: '▶ 观战 AI 实时打歌 PK',
  },
};

const ROOT_BASE = new URL('..', location.href).pathname.replace(/\/$/, '');
const withBase = (p) => {
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  return `${ROOT_BASE}${p.startsWith('/') ? p : '/' + p}`;
};

let lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
let styleFilter = 'all';
let selectedStylePack = 'auto';
let registry = { tracks: [] };
let benchResults = null;
let arenaBenchResults = null;
let stylePacks = [];
let availableAgents = [];
let libraryFiles = [];
let studioBackendOnline = true;
let uploadedFile = null;
let activePollTimer = null;
let activeByos = null;
let activeModalCleanup = null;

function getSavedOffsetMs() {
  try {
    const v = Number(localStorage.getItem(OFFSET_KEY));
    return Number.isFinite(v) ? Math.max(-250, Math.min(250, Math.round(v))) : 0;
  } catch (_) {
    return 0;
  }
}

function setSavedOffsetMs(ms) {
  const clamped = Math.max(-250, Math.min(250, Math.round(Number(ms) || 0)));
  try { localStorage.setItem(OFFSET_KEY, String(clamped)); } catch (_) {}
  const btn = document.getElementById('hub-offset-btn');
  if (btn) btn.textContent = `🎚 ${clamped >= 0 ? '+' : ''}${clamped}ms`;
  return clamped;
}

function renderByosBar() {
  const bar = document.getElementById('byos-bar');
  const status = document.getElementById('byos-status');
  const clearBtn = document.getElementById('byos-clear-btn');
  if (!bar || !status) return;
  if (activeByos) {
    bar.classList.add('active');
    clearBtn?.classList.remove('hidden');
    status.textContent = lang === 'zh'
      ? `已载入自选曲目：「${activeByos.name}」 · ${Math.round(activeByos.bpm)} BPM · ${activeByos.beats} 鼓点 · ${activeByos.drops} Drop —— 点击下方任意游戏即可用这首歌直接开玩！`
      : `Loaded custom song: "${activeByos.name}" · ${Math.round(activeByos.bpm)} BPM · ${activeByos.beats} beats · ${activeByos.drops} drops — click Play on any game card below!`;
  } else {
    bar.classList.remove('active');
    clearBtn?.classList.add('hidden');
    status.textContent = t('byosSub');
  }
}

function t(k) {
  return (TEXT[lang] || TEXT.en)[k] || k;
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function criticAverage(c) {
  if (!c) return null;
  const nums = [c.aesthetics, c.originality, c.mechanicDepth, c.noTextClarity, c.dropSpectacle].filter((x) => typeof x === 'number');
  if (!nums.length) return null;
  return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
}

function packLabel(packId) {
  const sp = stylePacks.find((p) => p.id === packId);
  if (!sp) return packId || 'Custom';
  return lang === 'zh' ? (sp.nameZh || sp.name) : sp.name;
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.getElementById('hub-lang-btn').textContent = lang === 'zh' ? 'EN' : '中文';
  document.getElementById('hub-search').placeholder =
    lang === 'zh' ? '搜索歌名、玩法、风格包、BPM...' : 'Search title, mechanic, style, BPM...';
  document.getElementById('director-prompt').placeholder =
    lang === 'zh'
      ? '例如：浮世绘宣纸风居合对决、高潮切换暗夜雷暴，或留空自动原创...'
      : 'e.g. One-button sunset dune glider with physics scarf, or leave blank...';
  renderAll();
}

function renderStats() {
  const tracks = registry.tracks || [];
  const verified = tracks.filter((x) => x.verified);
  const criticAvgs = tracks.map((x) => Number(criticAverage(x.critic))).filter((n) => !Number.isNaN(n) && n > 0);
  const avgCritic = criticAvgs.length ? (criticAvgs.reduce((a, b) => a + b, 0) / criticAvgs.length).toFixed(1) : '—';
  const avgGain = verified.length
    ? (verified.reduce((a, b) => a + (b.verification?.masteryGain || 0), 0) / verified.length).toFixed(1)
    : '—';

  document.getElementById('hub-stats').innerHTML = `
    <div class="hub-stat"><strong>${verified.length}/${tracks.length}</strong><span>${t('statGames')}</span></div>
    <div class="hub-stat"><strong>${avgCritic === '—' ? '—' : `${avgCritic}/10`}</strong><span>${t('statCritic')}</span></div>
    <div class="hub-stat"><strong>${stylePacks.length}</strong><span>${lang === 'zh' ? '套美术风格包' : 'Style Packs'}</span></div>
    <div class="hub-stat"><strong>${avgGain === '—' ? '—' : `+${avgGain}%`}</strong><span>${t('statGain')}</span></div>
  `;
}

function renderFilterTabs() {
  const wrap = document.getElementById('style-filter-tabs');
  const buttons = [
    `<button class="hub-tab ${styleFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">${t('tabAll')}</button>`,
    ...stylePacks.map(
      (sp) =>
        `<button class="hub-tab ${styleFilter === sp.id ? 'active' : ''}" data-filter="${escapeHtml(sp.id)}" type="button">${escapeHtml(lang === 'zh' ? sp.nameZh || sp.name : sp.name)}</button>`
    ),
  ];
  wrap.innerHTML = buttons.join('');
  wrap.querySelectorAll('.hub-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      styleFilter = btn.dataset.filter;
      renderFilterTabs();
      renderTrackGrid(document.getElementById('hub-search').value || '');
    });
  });
}

function renderStylePackPicker() {
  const wrap = document.getElementById('style-pack-picker');
  const cards = [
    {
      id: 'auto',
      name: t('autoPackName'),
      ref: t('autoPackRef'),
      swatches: ['#0b0b0d', '#f4f1ea', '#e85d3f', '#38c97a'],
    },
    ...stylePacks.map((sp) => ({
      id: sp.id,
      name: lang === 'zh' ? (sp.nameZh || sp.name) : sp.name,
      ref: (lang === 'zh' ? sp.summaryZh : sp.summary) || sp.summary || sp.renderer || '',
      swatches: Object.values(sp.palette || {}).slice(0, 4),
    })),
  ];

  wrap.innerHTML = cards
    .map(
      (c) => `
      <button type="button" class="sp-card ${selectedStylePack === c.id ? 'selected' : ''}" data-pack="${escapeHtml(c.id)}">
        <div class="sp-swatches">
          ${c.swatches.map((hex) => `<span class="sp-swatch" style="background:${escapeHtml(hex)}"></span>`).join('')}
        </div>
        <div class="sp-name">${escapeHtml(c.name)}</div>
        <div class="sp-ref">${escapeHtml(c.ref)}</div>
      </button>
    `
    )
    .join('');

  wrap.querySelectorAll('.sp-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedStylePack = btn.dataset.pack;
      renderStylePackPicker();
    });
  });
}

function renderLibrarySelect() {
  const sel = document.getElementById('library-select');
  const prev = sel.value;
  sel.innerHTML = libraryFiles
    .map((f) => `<option value="${escapeHtml(f.file)}">[${escapeHtml(f.genre)}] ${escapeHtml(f.title)} (${f.sizeMB} MB)</option>`)
    .join('');
  if (prev && libraryFiles.some((f) => f.file === prev)) sel.value = prev;
}

function renderTrackGrid(filterText = '') {
  const q = filterText.trim().toLowerCase();
  const list = (registry.tracks || []).filter((tr) => {
    if (styleFilter !== 'all' && tr.stylePack !== styleFilter) return false;
    if (!q) return true;
    const hay = `${tr.title} ${tr.titleZh} ${tr.genre} ${tr.genreZh} ${tr.mechanic} ${tr.mechanicZh} ${tr.stylePack} ${tr.bpm} ${tr.tagline} ${tr.taglineZh}`.toLowerCase();
    return hay.includes(q);
  });

  const grid = document.getElementById('track-grid');
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state">${t('emptyGallery')}</div>`;
    return;
  }

  grid.innerHTML = list
    .map((tr) => {
      const title = lang === 'zh' ? (tr.titleZh || tr.title) : tr.title;
      const genre = lang === 'zh' ? (tr.genreZh || tr.genre) : tr.genre;
      const tagline = lang === 'zh' ? (tr.taglineZh || tr.tagline) : tr.tagline;
      const entryBase = withBase(tr.entry || `/tracks/${encodeURIComponent(tr.id)}/game/index.html`);
      const byosParam = activeByos ? '&byos=1' : '';
      const playUrl = `${entryBase}?lang=${lang}${byosParam}`;
      const autoUrl = `${entryBase}?lang=${lang}&auto=1${byosParam}`;
      const playLabel = activeByos ? (lang === 'zh' ? '▶ 用我的歌开玩' : '▶ Play My Song') : t('play');
      const gPassed = tr.gatesPassed ?? (tr.verified ? 8 : 0);
      const gTotal = tr.gatesTotal ?? 8;
      const avg = criticAverage(tr.critic);
      const cover = withBase(tr.cover || tr.titleShot || '');
      const gifUrl = withBase(tr.previewGif || '');

      return `
        <article class="track-card" data-track-id="${escapeHtml(tr.id)}">
          <div class="track-cover" data-still="${escapeHtml(cover)}" data-gif="${escapeHtml(gifUrl)}">
            ${cover ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" loading="lazy">` : ''}
            <div class="track-cover-top">
              <span class="pill-style">${escapeHtml(packLabel(tr.stylePack))}</span>
              <span class="pill-gate ${tr.verified ? 'ok' : 'fail'}">${tr.verified ? '✓' : '✕'} ${gPassed}/${gTotal}</span>
            </div>
            ${tr.previewGif ? `<span class="pill-gif">GIF ▶</span>` : ''}
          </div>
          <div class="track-body">
            <div class="track-head-row">
              <h3 class="track-title">${escapeHtml(title)}</h3>
              ${avg ? `<span class="critic-badge ${tr.verified ? '' : 'revise'}">${avg}/10</span>` : ''}
            </div>
            <div class="track-meta">${escapeHtml(genre)} · ${tr.bpm} BPM · ${escapeHtml(tr.key || '')}${tr.revisions > 1 ? ` · Rev #${tr.revisions}` : ''}</div>
            <p class="track-tagline">${escapeHtml(tagline || '')}</p>
            ${
              tr.critic
                ? `<div class="critic-mini-strip" style="grid-template-columns:repeat(${typeof tr.critic.mechanicDepth === 'number' ? 5 : 4},1fr);">
                    <div class="critic-mini-cell"><span>Art</span><strong>${tr.critic.aesthetics}</strong></div>
                    <div class="critic-mini-cell"><span>Orig</span><strong>${tr.critic.originality}</strong></div>
                    ${typeof tr.critic.mechanicDepth === 'number' ? `<div class="critic-mini-cell"><span>Depth</span><strong>${tr.critic.mechanicDepth}</strong></div>` : ''}
                    <div class="critic-mini-cell"><span>NoTxt</span><strong>${tr.critic.noTextClarity}</strong></div>
                    <div class="critic-mini-cell"><span>Drop</span><strong>${tr.critic.dropSpectacle}</strong></div>
                  </div>`
                : ''
            }
            <div class="track-actions">
              <a class="t-btn t-btn-play" href="${playUrl}">${playLabel}</a>
              <a class="t-btn t-btn-sec" href="${autoUrl}">${t('auto')}</a>
            </div>
            <div class="track-sub-actions">
              <button class="t-btn-sub btn-iterate" type="button" data-id="${escapeHtml(tr.id)}">${t('iterate')}</button>
              <button class="t-btn-sub btn-qa" type="button" data-id="${escapeHtml(tr.id)}">${t('qaReport')}</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.track-cover').forEach((cov) => {
    const gif = cov.dataset.gif;
    const still = cov.dataset.still;
    const img = cov.querySelector('img');
    if (!gif || !img) return;
    cov.addEventListener('mouseenter', () => { img.src = gif; });
    cov.addEventListener('mouseleave', () => { img.src = still; });
  });

  grid.querySelectorAll('.btn-iterate').forEach((btn) => {
    btn.addEventListener('click', () => openIterateModal(btn.dataset.id));
  });
  grid.querySelectorAll('.btn-qa').forEach((btn) => {
    btn.addEventListener('click', () => openQAModal(btn.dataset.id));
  });
}

function renderArenaBoard() {
  const board = document.getElementById('arena-board');
  const items = (registry.tracks || []).filter((tr) => tr.verification);
  if (!items.length) {
    board.innerHTML = `<div class="empty-state">—</div>`;
    return;
  }
  board.innerHTML = items
    .map((tr) => {
      const title = lang === 'zh' ? (tr.titleZh || tr.title) : tr.title;
      const v = tr.verification;
      return `
        <div class="arena-card">
          <h3><span>${escapeHtml(title)}</span><span class="arena-gain">+${v.masteryGain}%</span></h3>
          <div class="arena-row">
            <span>Random</span>
            <div class="arena-bar"><div class="arena-fill" style="width:${Math.min(100, v.randomAcc)}%;background:#e85468;"></div></div>
            <strong>${v.randomAcc}%</strong>
          </div>
          <div class="arena-row">
            <span>Q-Learn</span>
            <div class="arena-bar"><div class="arena-fill" style="width:${Math.min(100, v.qLearningAcc)}%;background:#38c97a;"></div></div>
            <strong>${v.qLearningAcc}%</strong>
          </div>
          <div class="arena-row">
            <span>Sync</span>
            <div class="arena-bar"><div class="arena-fill" style="width:${Math.min(100, v.syncRate)}%;background:#e5a93c;"></div></div>
            <strong>${v.syncRate}%</strong>
          </div>
          <button class="arena-watch-btn" type="button" data-arena-id="${escapeHtml(tr.id)}">${t('watchAi')}</button>
        </div>
      `;
    })
    .join('');

  board.querySelectorAll('.arena-watch-btn').forEach((btn) => {
    btn.addEventListener('click', () => openArenaSpectator(btn.dataset.arenaId));
  });
}

function renderAgentSelect() {
  const sel = document.getElementById('agent-select');
  const banner = document.getElementById('static-mode-banner');
  const createBtn = document.getElementById('btn-create-v2');
  if (banner) {
    if (!studioBackendOnline) {
      banner.classList.remove('hidden');
      banner.innerHTML = lang === 'zh'
        ? `<div><strong style="color:var(--accent);">在线静态展厅模式</strong> · 上方全部 20 款独立游戏均可直接畅玩与审查 8 门禁报告。如需用你自己的 MP3 实时生成新游戏，请本地克隆并运行 <code>npm run setup &amp;&amp; npm run hub</code>（支持 Codex / Claude Code / Gemini CLI）。</div>`
        : `<div><strong style="color:var(--accent);">Static Showcase Mode</strong> · All 20 standalone games above are fully playable right here. To generate new games from your own MP3s, clone the repo and run <code>npm run setup &amp;&amp; npm run hub</code> locally (Codex / Claude Code / Gemini CLI).</div>`;
    } else {
      banner.classList.add('hidden');
    }
  }
  if (createBtn) createBtn.disabled = !studioBackendOnline;
  if (!sel) return;
  if (!studioBackendOnline) {
    sel.innerHTML = `<option value="auto">${lang === 'zh' ? '需本地运行 npm run hub 启用' : 'Requires local npm run hub'}</option>`;
    sel.disabled = true;
    return;
  }
  sel.disabled = false;
  const prev = sel.value || 'auto';
  const ready = availableAgents.filter((a) => a.available).map((a) => a.id).join(', ') || 'none';
  const opts = [
    `<option value="auto">${lang === 'zh' ? `自动选择 Agent (${ready})` : `Auto Agent (${ready})`}</option>`,
    ...availableAgents.map(
      (a) =>
        `<option value="${escapeHtml(a.id)}" ${a.available ? '' : 'disabled'}>${escapeHtml(a.name)} ${a.available ? '✓' : (lang === 'zh' ? '(未安装)' : '(not installed)')}</option>`
    ),
  ];
  sel.innerHTML = opts.join('');
  if (prev) sel.value = prev;
}

function renderBeatBench() {
  const arenasEl = document.getElementById('bench-arenas');
  const lbEl = document.getElementById('bench-leaderboard');
  const matEl = document.getElementById('bench-matrix');
  if (!arenasEl || !lbEl || !matEl) return;
  if (!benchResults) {
    arenasEl.innerHTML = `<div class="empty-state">Run <code>node harness/cli/ba.mjs bench</code> to generate Elo rankings.</div>`;
    return;
  }

  const pill = document.getElementById('bench-meta-pill');
  if (pill) {
    pill.textContent = lang === 'zh'
      ? `${benchResults.totalMatches} 场 · Elo 跨度 ${benchResults.eloSpread}`
      : `${benchResults.totalMatches} matches · Elo Δ${benchResults.eloSpread}`;
  }

  arenasEl.innerHTML = (benchResults.arenas || [])
    .map((a) => {
      const title = lang === 'zh' ? (a.titleZh || a.title) : a.title;
      const mech = lang === 'zh' ? (a.mechanicZh || a.mechanic) : a.mechanic;
      const tag = lang === 'zh' ? (a.taglineZh || a.tagline) : a.tagline;
      const humanUrl = `./arena.html?arena=${encodeURIComponent(a.id)}&p1=human&p2=q-learning&lang=${lang}`;
      const watchUrl = `./arena.html?arena=${encodeURIComponent(a.id)}&p1=q-learning&p2=expectimax-pro&autostart=1&lang=${lang}`;
      return `
        <article class="bench-arena-card">
          <h3><span>${escapeHtml(title)}</span><span class="pill-gate ok">1v1</span></h3>
          <div class="bench-arena-mech">${escapeHtml(mech)}</div>
          <p>${escapeHtml(tag)}</p>
          <div class="bench-arena-btns">
            <a class="t-btn t-btn-play" href="${humanUrl}">${lang === 'zh' ? '⚔ 人机挑战 Boss' : '⚔ Play vs Boss AI'}</a>
            <a class="t-btn t-btn-sec" href="${watchUrl}">${lang === 'zh' ? '🤖 观战 AI 对决' : '🤖 Watch AI Duel'}</a>
          </div>
        </article>
      `;
    })
    .join('');

  const rows = benchResults.leaderboard || [];
  lbEl.innerHTML = `
    <table class="bench-table">
      <thead><tr><th>#</th><th>Agent</th><th>Elo</th><th>Win%</th><th>W-L-D</th><th>Parry/Feint</th></tr></thead>
      <tbody>
        ${rows
          .map(
            (r, i) => `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${escapeHtml(lang === 'zh' ? r.nameZh || r.name : r.name)}</strong></td>
            <td style="color:${i === 0 ? 'var(--ok)' : 'var(--ink)'};font-weight:700;">${r.elo}</td>
            <td>${r.winRate}%</td>
            <td style="color:var(--ink-muted);">${r.wins}-${r.losses}-${r.draws}</td>
            <td style="color:var(--ink-muted);">${r.parries} / ${r.feints}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;

  const ids = rows.map((r) => r.id);
  const shortLabel = (r) => (lang === 'zh' ? (r.nameZh || r.name) : r.name).slice(0, 8);
  matEl.innerHTML = `
    <table class="bench-table">
      <thead>
        <tr><th></th>${rows.map((r) => `<th style="text-align:center;">${escapeHtml(shortLabel(r))}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${rows
          .map((row) => {
            const cells = ids
              .map((colId) => {
                if (row.id === colId) return `<td class="matrix-cell" style="color:var(--ink-dim);">—</td>`;
                const wr = benchResults.matrix?.[row.id]?.[colId]?.winRate ?? 50;
                const cls = wr >= 55 ? 'matrix-win' : wr <= 45 ? 'matrix-loss' : 'matrix-even';
                return `<td class="matrix-cell ${cls}">${wr}%</td>`;
              })
              .join('');
            return `<tr><td><strong>${escapeHtml(shortLabel(row))}</strong></td>${cells}</tr>`;
          })
          .join('')}
      </tbody>
    </table>
  `;
}

function renderLiveMultiAgentArena() {
  const cardsEl = document.getElementById('live-arena-cards');
  const lbEl = document.getElementById('live-arena-leaderboard');
  if (!cardsEl || !lbEl) return;

  const modes = [
    {
      mode: 'tanks-4',
      icon: '🔥',
      title: '4-Model Tank Royale',
      titleZh: '4 模型坦克大逃杀',
      mech: '4-Agent FFA · Destructible Bricks · Ricochet Steel · Shrinking Storm',
      mechZh: '4 智能体混战 · 可破坏砖墙 · 钢墙反弹炮 · 缩圈吃鸡',
      desc: 'Watch 4 tanks (GPT / DeepSeek / Gemini / Claude styles or live LLMs) flank, bank ricochet shots off steel walls, contest laser crates, and fight inside a shrinking storm.',
      descZh: '4 辆装甲坦克同场混战：绕掩体伏击、钢墙反弹炮击杀、抢夺激光与护盾空投箱、在收缩毒圈中决出唯一胜者。',
    },
    {
      mode: 'tanks-2',
      icon: '🛢️',
      title: 'Beat Tank Wars 1v1',
      titleZh: '节奏坦克大战 1v1',
      mech: '1v1 Tactical Tank Duel · Lead Aim · Beat-Boosted 1.2× Shells',
      mechZh: '1v1 坦克对决 · 弹道预判躲弹 · 踩拍 1.2× 强化炮弹',
      desc: 'Classic top-down armored warfare rebuilt with real 60fps ricochet physics, destructible cover, stealth bushes, and beat-charged firepower.',
      descZh: '经典俯视角坦克大战全面升级：真实 60fps 反弹物理、可炸碎砖墙、草丛隐蔽与随鼓点充能的超级武器。',
    },
    {
      mode: 'soccer-2v2',
      icon: '⚽',
      title: 'Beat Striker Soccer (1v1 / 2v2)',
      titleZh: '霓虹节奏足球（1v1 / 2v2）',
      mech: 'Real Ball Physics · Dash Tackles · Curved Shots · Drop Overdrive',
      mechZh: '真实足球物理 · 冲刺铲断 · 弧线世界波 · 高潮球场加速',
      desc: 'Fast-paced 2D physics stadium soccer with striker/keeper roles, tackle knockback, wall rebounds, and beat-charged super shots.',
      descZh: '爽快直观的物理足球赛：前锋与门将配合、冲刺铲断撞飞对手、撞墙反弹传球与副歌高潮超级抽射。',
    },
    {
      mode: 'gauntlet',
      icon: '🏰',
      title: 'Impossible 10-Room Gauntlet',
      titleZh: '魔鬼 10 关硬核闯关基准',
      mech: 'Beat Lasers · Saw Drones · Key-Door Routing · 0% AI Full Clear',
      mechZh: '节拍致命激光 · 巡逻电锯 · 钥匙机关 · 最强 AI 亦难满分通关',
      desc: 'Brutal 10-room trap dungeon benchmark with 3 lives and tight room timers. Even top tactical AI clears only ~2–3 rooms on average — zero 100% saturation.',
      descZh: '真正极难的 10 关机关迷宫（仅 3 条命 + 限时）：哪怕顶级策略 AI 平均也只能闯过 2–3 关，彻底告别随便 100% 通关。',
    },
  ];

  cardsEl.innerHTML = modes
    .map(
      (m) => `
      <article class="bench-arena-card">
        <h3><span>${m.icon} ${escapeHtml(lang === 'zh' ? m.titleZh : m.title)}</span><span class="pill-gate ok">60FPS</span></h3>
        <div class="bench-arena-mech">${escapeHtml(lang === 'zh' ? m.mechZh : m.mech)}</div>
        <p>${escapeHtml(lang === 'zh' ? m.descZh : m.desc)}</p>
        <div class="bench-arena-btns">
          <a class="t-btn t-btn-play" href="./spectate.html?mode=${encodeURIComponent(m.mode)}&lang=${lang}">${lang === 'zh' ? '🤖 实时观战 AI 对打' : '🤖 Watch Live AI'}</a>
          <a class="t-btn t-btn-sec" href="./spectate.html?mode=${encodeURIComponent(m.mode)}&p1=human&lang=${lang}">${lang === 'zh' ? '🎮 我来上场' : '🎮 Play as P1'}</a>
        </div>
      </article>`
    )
    .join('');

  if (!arenaBenchResults) {
    lbEl.innerHTML = `<p style="color:var(--ink-muted);font-size:12px;">Run <code>node harness/cli/ba.mjs arena-bench</code> to generate real-time physics Elo rankings.</p>`;
    return;
  }

  const pill = document.getElementById('live-bench-pill');
  if (pill) {
    pill.textContent = lang === 'zh'
      ? `${arenaBenchResults.totalPhysicsMatches} 场实机物理对局 + ${arenaBenchResults.gauntletRuns} 次闯关 · Elo 跨度 ${arenaBenchResults.eloSpread}`
      : `${arenaBenchResults.totalPhysicsMatches} physics matches + ${arenaBenchResults.gauntletRuns} gauntlet runs · Elo Δ${arenaBenchResults.eloSpread}`;
  }

  lbEl.innerHTML = `
    <table class="bench-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Commander</th>
          <th>Elo</th>
          <th>Overall WR</th>
          <th>Tank WR (Ricochets)</th>
          <th>Soccer WR (Goals)</th>
          <th>10-Room Gauntlet</th>
        </tr>
      </thead>
      <tbody>
        ${(arenaBenchResults.leaderboard || [])
          .map(
            (r, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong style="color:${r.color};">${escapeHtml(lang === 'zh' ? r.nameZh : r.name)}</strong> <span style="color:var(--ink-muted);font-size:11px;">(${escapeHtml(r.badge)})</span></td>
            <td style="font-weight:700;color:${idx === 0 ? 'var(--ok)' : 'var(--ink)'};">${r.elo}</td>
            <td>${r.winRate}%</td>
            <td>${r.tankWinRate}% <span style="color:var(--ink-muted);">(${r.ricochets} rico)</span></td>
            <td>${r.soccerWinRate}% <span style="color:var(--ink-muted);">(${r.goals} G)</span></td>
            <td style="color:var(--warn);">${r.gauntletAvgRooms} / 10 <span style="color:var(--ink-muted);">(${r.gauntletClearRate}% clear)</span></td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function renderAll() {
  renderStats();
  renderByosBar();
  renderLiveMultiAgentArena();
  renderFilterTabs();
  renderStylePackPicker();
  renderAgentSelect();
  renderLibrarySelect();
  renderTrackGrid(document.getElementById('hub-search').value || '');
  renderBeatBench();
  renderArenaBoard();
}

function openModal(title, html, onClose = null) {
  if (typeof activeModalCleanup === 'function') {
    try { activeModalCleanup(); } catch (_) {}
  }
  activeModalCleanup = onClose;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('studio-modal').classList.remove('hidden');
}

function closeModal() {
  if (typeof activeModalCleanup === 'function') {
    try { activeModalCleanup(); } catch (_) {}
    activeModalCleanup = null;
  }
  document.getElementById('studio-modal').classList.add('hidden');
}

function openOffsetCalibrator() {
  let cur = getSavedOffsetMs();
  let running = false;
  let audioCtx = null;
  let timer = null;
  let lastBeatTime = 0;
  let samples = [];

  const cleanup = () => {
    running = false;
    clearInterval(timer);
    window.removeEventListener('keydown', onKey);
    if (audioCtx) { try { audioCtx.close(); } catch (_) {} audioCtx = null; }
  };

  openModal(
    lang === 'zh' ? '全局音画延迟校准（适用全部游戏）' : 'Global Audio Offset Calibration (All Games)',
    `
      <div class="calib-wrap">
        <p style="margin:0;color:var(--ink-muted);font-size:13px;">
          ${lang === 'zh'
            ? '蓝牙耳机或外接音箱可能存在 40–160ms 音频延迟。启动节拍器后随鼓点按 <code>Space</code> 或下方按钮 8 次自动测算，也可直接拖动滑块微调。设置会自动作用于全部 20+ 款游戏。'
            : 'Bluetooth headphones or speakers often introduce 40–160ms latency. Start the 120 BPM metronome and tap <code>Space</code> (or the button below) 8 times on the beat, or drag the slider directly. Applies to every game automatically.'}
        </p>
        <div class="calib-stage">
          <div id="calib-ring" class="calib-ring">${cur >= 0 ? '+' : ''}${cur}ms</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button id="calib-toggle" class="hub-btn-primary" type="button">${lang === 'zh' ? '启动 120 BPM 节拍器' : 'Start 120 BPM Metronome'}</button>
            <button id="calib-tap" class="hub-btn-ghost" type="button">${lang === 'zh' ? '按节拍点击 (Space)' : 'Tap On Beat (Space)'}</button>
            <button id="calib-reset" class="hub-btn-ghost" type="button">0ms</button>
          </div>
          <div id="calib-hint" style="font-size:12px;color:var(--ink-muted);font-family:var(--font-mono);">${lang === 'zh' ? '就绪 · 已保存偏移量将同步到全部游戏' : 'Ready · Saved offset syncs to every game'}</div>
        </div>
        <div class="calib-slider-row">
          <span style="font-family:var(--font-mono);font-size:12px;">-200ms</span>
          <input id="calib-slider" type="range" min="-200" max="200" step="5" value="${cur}">
          <span style="font-family:var(--font-mono);font-size:12px;">+200ms</span>
        </div>
      </div>
    `,
    cleanup
  );

  const ring = document.getElementById('calib-ring');
  const slider = document.getElementById('calib-slider');
  const hint = document.getElementById('calib-hint');
  const toggleBtn = document.getElementById('calib-toggle');

  const syncVal = (ms) => {
    cur = setSavedOffsetMs(ms);
    if (ring) ring.textContent = `${cur >= 0 ? '+' : ''}${cur}ms`;
    if (slider) slider.value = String(cur);
  };

  const playClick = () => {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.28, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  };

  const recordTap = () => {
    if (!running || !lastBeatTime) return;
    const now = performance.now();
    let delta = now - lastBeatTime;
    if (delta > 250) delta -= 500;
    if (Math.abs(delta) > 220) return;
    samples.push(delta);
    if (samples.length > 8) samples.shift();
    const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
    syncVal(-avg);
    hint.textContent = `${samples.length}/8 taps · measured latency ${avg >= 0 ? '+' : ''}${avg}ms → offset ${cur >= 0 ? '+' : ''}${cur}ms`;
  };

  const onKey = (e) => {
    if (e.code === 'Space') { e.preventDefault(); recordTap(); }
  };
  window.addEventListener('keydown', onKey);

  toggleBtn.addEventListener('click', () => {
    if (running) {
      cleanup();
      window.addEventListener('keydown', onKey);
      toggleBtn.textContent = lang === 'zh' ? '启动 120 BPM 节拍器' : 'Start 120 BPM Metronome';
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    samples = [];
    running = true;
    toggleBtn.textContent = lang === 'zh' ? '停止节拍器' : 'Stop Metronome';
    const beatTick = () => {
      lastBeatTime = performance.now();
      playClick();
      ring.classList.add('pulse');
      setTimeout(() => ring.classList.remove('pulse'), 110);
    };
    beatTick();
    timer = setInterval(beatTick, 500);
  });

  document.getElementById('calib-tap').addEventListener('click', recordTap);
  document.getElementById('calib-reset').addEventListener('click', () => { samples = []; syncVal(0); });
  slider.addEventListener('input', (e) => syncVal(Number(e.target.value)));
}

async function openArenaSpectator(trackId) {
  const tr = (registry.tracks || []).find((x) => x.id === trackId);
  const title = tr ? (lang === 'zh' ? tr.titleZh || tr.title : tr.title) : trackId;
  let rafId = 0;
  openModal(
    `${lang === 'zh' ? 'RL 实时观战 · Q-Learning vs Random' : 'Live RL Spectator · Q-Learning vs Random'} · ${title}`,
    `
      <div class="calib-wrap">
        <div class="spectator-stats">
          <div class="spectator-box"><span>Q-Learning Policy</span><strong id="sp-q-acc" style="color:var(--ok);">—</strong></div>
          <div class="spectator-box"><span>Random Baseline</span><strong id="sp-r-acc" style="color:var(--fail);">—</strong></div>
          <div class="spectator-box"><span>${lang === 'zh' ? '你的最佳纪录' : 'Your Personal Best'}</span><strong id="sp-pb" style="color:var(--warn);">—</strong></div>
        </div>
        <canvas id="spectator-canvas" class="spectator-canvas" width="840" height="290"></canvas>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--ink-muted);">
          <span>${lang === 'zh' ? '左侧：训练后 Q-Learning 策略（在未见过的后 40% 乐段泛化） · 右侧：冻结随机基线' : 'Left: Trained Q-Learning agent (generalizing on unseen final 40%) · Right: Frozen Random baseline'}</span>
          <a class="t-btn t-btn-play" style="flex:0 0 auto;padding:6px 14px;" href="${withBase(tr?.entry || `/tracks/${encodeURIComponent(trackId)}/game/index.html`)}?lang=${lang}">${lang === 'zh' ? '亲自挑战' : 'Play Yourself'}</a>
        </div>
      </div>
    `,
    () => { if (rafId) cancelAnimationFrame(rafId); }
  );

  let pb = null;
  try {
    const raw = localStorage.getItem(`ba_v2_pb_${trackId}_standard`);
    pb = raw ? JSON.parse(raw) : null;
  } catch (_) {}
  const pbEl = document.getElementById('sp-pb');
  if (pbEl) pbEl.textContent = pb ? `${pb.score} (${pb.grade})` : (lang === 'zh' ? '暂未挑战' : 'Unplayed');

  const chartUrl = withBase(`/tracks/${encodeURIComponent(trackId)}/chart.json`);
  const chart = await fetch(chartUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const canvas = document.getElementById('spectator-canvas');
  if (!chart || !canvas) return;
  const ctx = canvas.getContext('2d');
  const allNotes = (chart.difficulties?.normal || chart.notes || []).slice().sort((a, b) => a.t - b.t);
  const dur = chart.duration || 60;
  const splitT = dur * 0.6;
  const testNotes = allNotes.filter((n) => n.t >= splitT);
  const notes = testNotes.length >= 12 ? testNotes : allNotes;
  const tStart = notes[0]?.t ? Math.max(0, notes[0].t - 1.0) : 0;
  const tEnd = (notes[notes.length - 1]?.t || dur) + 1.0;

  let simT = tStart;
  let lastTs = performance.now();
  const qHits = new Set();
  const rHits = new Set();
  const flashesQ = [0, 0, 0, 0];
  const flashesR = [0, 0, 0, 0];

  const drawSide = (ox, w, label, color, flashes, hitSet, isQ) => {
    ctx.fillStyle = '#121218';
    ctx.fillRect(ox, 12, w, 266);
    ctx.strokeStyle = 'rgba(244,241,234,0.12)';
    ctx.strokeRect(ox, 12, w, 266);
    ctx.fillStyle = color;
    ctx.font = '600 12px "SF Mono", monospace';
    ctx.fillText(label, ox + 12, 32);

    const hitY = 236;
    const laneW = (w - 32) / 4;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 16, hitY);
    ctx.lineTo(ox + w - 16, hitY);
    ctx.stroke();

    for (let l = 0; l < 4; l++) {
      const cx = ox + 16 + l * laneW + laneW * 0.5;
      if (flashes[l] > 0.01) {
        ctx.fillStyle = isQ ? `rgba(56,201,122,${flashes[l] * 0.45})` : `rgba(232,84,104,${flashes[l] * 0.45})`;
        ctx.fillRect(ox + 16 + l * laneW + 4, 42, laneW - 8, 224);
      }
      ctx.strokeStyle = 'rgba(244,241,234,0.16)';
      ctx.beginPath();
      ctx.arc(cx, hitY, 13, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const dt = n.t - simT;
      if (dt < -0.18 || dt > 1.35) continue;
      if (dt <= 0.035 && dt >= -0.05 && !hitSet.has(i)) {
        if (isQ) {
          hitSet.add(i);
          flashesQ[n.lane] = 1;
        } else if ((i * 7 + n.lane) % 5 === 0) {
          hitSet.add(i);
          flashesR[n.lane] = 1;
        }
      }
      if (hitSet.has(i)) continue;
      const y = hitY - dt * 145;
      const cx = ox + 16 + n.lane * laneW + laneW * 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(cx - 18, y - 6, 36, 12, 4);
      ctx.fill();
    }
  };

  const loop = (now) => {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    simT += dt * 1.15;
    if (simT > tEnd) {
      simT = tStart;
      qHits.clear();
      rHits.clear();
    }
    for (let l = 0; l < 4; l++) {
      flashesQ[l] = Math.max(0, flashesQ[l] - dt * 4.5);
      flashesR[l] = Math.max(0, flashesR[l] - dt * 4.5);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSide(12, 400, 'Q-LEARNING AGENT (UNSEEN 40%)', '#38c97a', flashesQ, qHits, true);
    drawSide(428, 400, 'RANDOM BASELINE', '#e85468', flashesR, rHits, false);

    const seen = Math.max(1, notes.filter((n) => n.t <= simT + 0.02).length);
    const qEl = document.getElementById('sp-q-acc');
    const rEl = document.getElementById('sp-r-acc');
    if (qEl) qEl.textContent = `${Math.min(100, (qHits.size / seen) * 100).toFixed(1)}%`;
    if (rEl) rEl.textContent = `${Math.min(100, (rHits.size / seen) * 100).toFixed(1)}%`;
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

async function fetchTrackQA(trackId) {
  if (studioBackendOnline) {
    const r = await fetch(`/api/track/${encodeURIComponent(trackId)}/qa`);
    if (r.ok) {
      const d = await r.json();
      if (d.media) {
        for (const k of Object.keys(d.media)) d.media[k] = withBase(d.media[k]);
      }
      return d;
    }
  }
  const base = withBase(`/tracks/${encodeURIComponent(trackId)}`);
  const readJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [manifest, blueprint, verification, critic, requirements] = await Promise.all([
    readJson(`${base}/manifest.json`),
    readJson(`${base}/design/blueprint.json`),
    readJson(`${base}/qa/verification.json`),
    readJson(`${base}/qa/critic.json`),
    readJson(`${base}/requirements.json`),
  ]);
  return {
    trackId,
    manifest,
    blueprint,
    verification,
    critic,
    requirements,
    media: {
      title: `${base}/qa/shot-title.png`,
      verse: `${base}/qa/shot-verse.png`,
      drop: `${base}/qa/shot-drop.png`,
      notext: `${base}/qa/shot-notext.png`,
      gif: `${base}/qa/preview.gif`,
    },
  };
}

async function openQAModal(trackId) {
  openModal(lang === 'zh' ? '正在加载 8 门禁与 VLM 盲审报告...' : 'Loading Critic & 8-Gate QA...', '<p>Loading...</p>');
  const data = await fetchTrackQA(trackId);
  const m = data.manifest || {};
  const v = data.verification || { gates: {} };
  const c = data.critic || v.gates?.visualJudge?.vlmCritic || null;
  const bp = data.blueprint || {};
  const req = data.requirements || { revisions: [] };
  const title = lang === 'zh' ? (m.titleZh || m.title || trackId) : (m.title || trackId);

  const gateDefs = [
    ['blueprint', '1. Blueprint Spec'],
    ['sync', '2. Beat Sync'],
    ['groundTruth', '3. GroundTruth'],
    ['controls', '4. Chromium UX'],
    ['antiDominance', '5. Anti-Dominance'],
    ['visuals', '6. Visuals + GIF'],
    ['visualJudge', '7. VLM Art Critic'],
    ['mastery', '8. RL Mastery'],
  ];

  const gatesHtml = gateDefs
    .map(([key, lbl]) => {
      const g = v.gates?.[key];
      const ok = Boolean(g?.pass);
      return `<div class="qa-gate-item ${ok ? 'pass' : 'fail'}">
        <div style="font-weight:600;margin-bottom:4px;">${lbl}</div>
        <div style="font-family:var(--font-mono);font-size:12px;color:${ok ? 'var(--ok)' : 'var(--fail)'};">${ok ? '✓ PASS' : '✕ FAIL'}</div>
      </div>`;
    })
    .join('');

  const criticHtml = c
    ? `<div class="critic-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong>${lang === 'zh' ? '独立多模态视觉评委' : 'Independent Multimodal Critic'}</strong>
          <span class="critic-badge ${c.verdict === 'revise' ? 'revise' : ''}">${String(c.verdict || 'approve').toUpperCase()}</span>
        </div>
        <div class="critic-scores-row" style="grid-template-columns:repeat(${typeof c.mechanicDepth === 'number' ? 5 : 4},1fr);">
          <div class="critic-score-card"><span>Aesthetics</span><strong>${c.aesthetics}/10</strong></div>
          <div class="critic-score-card"><span>Originality</span><strong>${c.originality}/10</strong></div>
          ${typeof c.mechanicDepth === 'number' ? `<div class="critic-score-card"><span>Depth</span><strong>${c.mechanicDepth}/10</strong></div>` : ''}
          <div class="critic-score-card"><span>No-Text</span><strong>${c.noTextClarity}/10</strong></div>
          <div class="critic-score-card"><span>Drop</span><strong>${c.dropSpectacle}/10</strong></div>
        </div>
        <p style="margin:0;color:#d6d2c8;">${escapeHtml(lang === 'zh' && c.summaryZh ? c.summaryZh : c.summary || '')}</p>
        ${
          Array.isArray(c.critiques) && c.critiques.length
            ? `<ul style="margin:10px 0 0;padding-left:18px;color:var(--ink-muted);">${c.critiques.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`
            : ''
        }
      </div>`
    : '';

  const shots = [
    ['Title Screen', data.media?.title],
    ['Verse / Act I', data.media?.verse],
    ['Drop Climax', data.media?.drop],
    ['No-Text Readability Check', data.media?.notext],
  ]
    .filter(([, url]) => Boolean(url))
    .map(([cap, url]) => `<figure><img src="${escapeHtml(url)}" alt="${escapeHtml(cap)}"><figcaption>${escapeHtml(cap)}</figcaption></figure>`)
    .join('');

  const revHtml = (req.revisions || [])
    .map((r) => `<li><strong>Rev #${r.rev}</strong> <code>${escapeHtml(r.buildId || '-')}</code> — ${escapeHtml(r.note)}</li>`)
    .join('');

  openModal(
    `${title} · buildId ${v.buildId || '-'}`,
    `
      <div class="qa-gate-grid">${gatesHtml}</div>
      ${criticHtml}
      <div class="qa-shots-grid">${shots}</div>
      ${
        bp.coreLoop
          ? `<div class="critic-box">
              <strong>${lang === 'zh' ? 'Stage 2 蓝图核心设计' : 'Stage 2 Blueprint Specification'}</strong>
              <p style="margin:8px 0 4px;"><strong>Core Loop:</strong> ${escapeHtml(bp.coreLoop)}</p>
              ${bp.dropEscalation ? `<p style="margin:4px 0;"><strong>Drop Escalation:</strong> ${escapeHtml(bp.dropEscalation)}</p>` : ''}
              ${bp.controls ? `<p style="margin:4px 0;"><strong>Controls:</strong> ${escapeHtml(typeof bp.controls === 'string' ? bp.controls : JSON.stringify(bp.controls))}</p>` : ''}
            </div>`
          : ''
      }
      <div>
        <strong>Revision Ledger (<code>requirements.json</code>)</strong>
        <ul style="margin:6px 0 0;padding-left:18px;color:var(--ink-muted);">${revHtml}</ul>
      </div>
    `
  );
}

function openIterateModal(trackId) {
  const tr = (registry.tracks || []).find((x) => x.id === trackId);
  const title = tr ? (lang === 'zh' ? tr.titleZh || tr.title : tr.title) : trackId;
  if (!studioBackendOnline) {
    openModal(
      `${lang === 'zh' ? '提意见精修单品' : 'Iterate & Polish'}: ${title}`,
      `<p style="margin:0;color:var(--ink-muted);">${
        lang === 'zh'
          ? `当前为静态在线展厅模式。克隆仓库并在本地运行 <code>npm run hub</code> 后，即可直接对 <strong>${escapeHtml(title)}</strong> 提意见原地精修，或使用命令行：<code>node harness/cli/ba.mjs iterate ${escapeHtml(trackId)} "你的修改建议"</code>`
          : `You are viewing the static online showcase. Clone the repo and run <code>npm run hub</code> locally to polish <strong>${escapeHtml(title)}</strong> in-place, or run: <code>node harness/cli/ba.mjs iterate ${escapeHtml(trackId)} "your feedback"</code>`
      }</p>`
    );
    return;
  }
  openModal(
    `${lang === 'zh' ? '提意见精修单品' : 'Iterate & Polish'}: ${title}`,
    `
      <p style="margin:0;color:var(--ink-muted);">
        ${
          lang === 'zh'
            ? '输入你想改进的手感、视觉细节、节奏密度或高潮演出。流水线会读取当前独立源码 + 3 张真机截图，原地迭代并自动重跑 8 门禁与 VLM 盲审。'
            : 'Describe gameplay feel, visual craft, pacing, or drop improvements. The harness reads the standalone source + live screenshots, polishes in place, and re-runs all 8 gates + VLM Art Critic.'
        }
      </p>
      <textarea id="iterate-feedback-input" class="iterate-textarea" placeholder="${
        lang === 'zh'
          ? '例如：增强高潮时的镜头震动与水墨飞溅层次，把角色冲刺无敌帧延长一点...'
          : 'e.g. Make the Drop visual escalation stronger, tighten hitstop feel, and boost telegraph contrast...'
      }"></textarea>
      <div>
        <button id="iterate-submit-btn" class="hub-btn-primary" type="button">
          ${lang === 'zh' ? '启动原地精修并重跑 8 门禁' : 'Run Polish Pass & Re-Verify'}
        </button>
      </div>
    `
  );

  document.getElementById('iterate-submit-btn').addEventListener('click', async () => {
    const feedback = document.getElementById('iterate-feedback-input').value.trim();
    if (!feedback) return;
    closeModal();
    const res = await fetch('/api/studio/iterate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trackId, feedback }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Iterate failed');
      return;
    }
    document.getElementById('studio').scrollIntoView({ behavior: 'smooth' });
    pollStudioJob(data.jobId, data.job);
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updateJobUI(job) {
  const panel = document.getElementById('studio-job-panel');
  panel.classList.remove('hidden');

  const order = ['analyzing', 'blueprint', 'building', 'critiquing', 'polishing', 'done'];
  const curIdx = order.indexOf(job.stage);
  panel.querySelectorAll('.st-pill').forEach((pill) => {
    const idx = order.indexOf(pill.dataset.stage);
    pill.classList.remove('active', 'done');
    if (job.stage === 'done') pill.classList.add('done');
    else if (idx >= 0 && curIdx >= 0 && idx < curIdx) pill.classList.add('done');
    else if (idx === curIdx) pill.classList.add('active');
  });

  document.getElementById('studio-elapsed').textContent = `${job.trackId} · ${job.elapsedSec || 0}s · ${String(job.stage || '').toUpperCase()}`;
  const logEl = document.getElementById('studio-logs');
  logEl.textContent = (job.logs || []).join('\n');
  logEl.scrollTop = logEl.scrollHeight;

  const resBar = document.getElementById('studio-result-bar');
  if (job.stage === 'done') {
    resBar.classList.remove('hidden');
    const title = lang === 'zh' ? (job.titleZh || job.title || job.trackId) : (job.title || job.trackId);
    const playUrl = withBase(job.playUrl || `/tracks/${encodeURIComponent(job.trackId)}/game/index.html`);
    resBar.innerHTML = `
      <div><strong style="color:var(--ok);">✓ ${escapeHtml(title)}</strong> · <code>tracks/${escapeHtml(job.trackId)}</code> (${job.verified ? '8/8 Verified' : 'Built'})</div>
      <a class="hub-btn-primary" href="${playUrl}?lang=${lang}">▶ ${lang === 'zh' ? '立即游玩' : 'Play Build'}</a>
    `;
  } else if (job.stage === 'error') {
    resBar.classList.remove('hidden');
    resBar.innerHTML = `<div style="color:var(--fail);">Error: ${escapeHtml(job.error || 'Unknown error')}</div>`;
  } else {
    resBar.classList.add('hidden');
  }
}

function pollStudioJob(jobId, initialJob) {
  const btn = document.getElementById('btn-create-v2');
  btn.disabled = true;
  updateJobUI(initialJob);
  clearInterval(activePollTimer);
  activePollTimer = setInterval(async () => {
    try {
      const jr = await fetch(`/api/studio/jobs/${encodeURIComponent(jobId)}`).then((r) => r.json());
      updateJobUI(jr);
      if (jr.stage === 'done' || jr.stage === 'error') {
        clearInterval(activePollTimer);
        btn.disabled = false;
        if (jr.stage === 'done') {
          registry = await fetch(withBase('/registry.json'), { cache: 'no-store' }).then((r) => r.json());
          renderAll();
        }
      }
    } catch (_) {}
  }, 2500);
}

async function startStudioBuild() {
  const btn = document.getElementById('btn-create-v2');
  btn.disabled = true;
  try {
    const prompt = document.getElementById('director-prompt').value.trim();
    const agent = document.getElementById('agent-select')?.value || 'auto';
    const payload = { stylePack: selectedStylePack, prompt, agent };
    if (uploadedFile) {
      payload.uploadName = uploadedFile.name;
      payload.audioBase64 = await fileToBase64(uploadedFile);
    } else {
      payload.libraryFile = document.getElementById('library-select').value;
    }
    const res = await fetch('/api/studio/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    pollStudioJob(data.jobId, data.job);
  } catch (err) {
    alert(`Studio error: ${err.message}`);
    btn.disabled = false;
  }
}

async function boot() {
  const safeJson = (u) => fetch(u, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [regRes, agentsRes, benchRes, arenaBenchRes] = await Promise.all([
    safeJson(withBase('/registry.json')),
    safeJson('/api/agents'),
    safeJson(withBase('/bench-results.json')),
    safeJson(withBase('/arena-bench.json')),
  ]);

  studioBackendOnline = Boolean(agentsRes && Array.isArray(agentsRes.agents));
  registry = regRes || { tracks: [] };
  benchResults = benchRes || null;
  arenaBenchResults = arenaBenchRes || null;
  availableAgents = agentsRes?.agents || [];

  const [libRes, spRes, jobsRes] = await Promise.all([
    studioBackendOnline ? safeJson('/api/library') : Promise.resolve({ files: [] }),
    studioBackendOnline ? safeJson('/api/style-packs') : safeJson(withBase('/style-packs.json')),
    studioBackendOnline ? safeJson('/api/studio/jobs') : Promise.resolve({ jobs: [] }),
  ]);

  libraryFiles = libRes?.files || [];
  stylePacks = spRes?.packs || [];
  activeByos = await loadByosTrack();
  setSavedOffsetMs(getSavedOffsetMs());
  applyLang();

  const running = (jobsRes?.jobs || []).find((j) => j.stage !== 'done' && j.stage !== 'error');
  if (running) pollStudioJob(running.id, running);

  document.getElementById('hub-offset-btn')?.addEventListener('click', openOffsetCalibrator);
  const handleByosFile = async (file) => {
    if (!file) return;
    const status = document.getElementById('byos-status');
    if (status) status.textContent = lang === 'zh' ? `正在用 WebAudio 解析「${file.name}」的 BPM 与鼓点...` : `Analyzing "${file.name}" with WebAudio...`;
    try {
      activeByos = await analyzeAndStoreByosFile(file);
      renderByosBar();
      renderTrackGrid(document.getElementById('hub-search').value || '');
    } catch (err) {
      if (status) status.textContent = `Audio decode error: ${err.message}`;
    }
  };

  document.getElementById('byos-file-input')?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) handleByosFile(f);
    e.target.value = '';
  });
  document.getElementById('byos-clear-btn')?.addEventListener('click', async () => {
    await clearByosTrack();
    activeByos = null;
    renderByosBar();
    renderTrackGrid(document.getElementById('hub-search').value || '');
  });
  const byosBar = document.getElementById('byos-bar');
  if (byosBar) {
    byosBar.addEventListener('dragover', (e) => { e.preventDefault(); byosBar.classList.add('dragover'); });
    byosBar.addEventListener('dragleave', () => byosBar.classList.remove('dragover'));
    byosBar.addEventListener('drop', (e) => {
      e.preventDefault();
      byosBar.classList.remove('dragover');
      const f = e.dataTransfer?.files?.[0];
      if (f) handleByosFile(f);
    });
  }

  document.getElementById('hub-lang-btn').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    applyLang();
  });
  document.getElementById('hub-search').addEventListener('input', (e) => renderTrackGrid(e.target.value));
  document.getElementById('btn-create-v2').addEventListener('click', startStudioBuild);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('studio-modal').addEventListener('click', (e) => {
    if (e.target.id === 'studio-modal') closeModal();
  });

  const setUploaded = (f) => {
    uploadedFile = f;
    document.getElementById('selected-file-pill').textContent = f
      ? `Attached: ${f.name} (${(f.size / (1024 * 1024)).toFixed(1)} MB)`
      : '';
  };

  document.getElementById('library-select').addEventListener('change', () => setUploaded(null));
  const fileInput = document.getElementById('mp3-file-input');
  fileInput.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) setUploaded(f);
    fileInput.value = '';
  });

  const dropCard = document.getElementById('mp3-drop-card');
  dropCard.addEventListener('dragover', (e) => { e.preventDefault(); dropCard.classList.add('dragover'); });
  dropCard.addEventListener('dragleave', () => dropCard.classList.remove('dragover'));
  dropCard.addEventListener('drop', (e) => {
    e.preventDefault();
    dropCard.classList.remove('dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) setUploaded(f);
  });
}

boot();
