import { TankWarsEngine, TILE_BRICK, TILE_STEEL, TILE_BUSH } from '../harness/arenas/TankWarsEngine.mjs';
import { SoccerEngine } from '../harness/arenas/SoccerEngine.mjs';
import { GauntletEngine } from '../harness/arenas/GauntletEngine.mjs';
import {
  COMMANDER_PROFILES,
  decideGauntletAction,
  decideSoccerAction,
  decideTankAction,
} from '../harness/arenas/Commanders.mjs';
import { LLM_PROVIDERS, buildSpatialPrompt, queryLLMCommander } from '../harness/arenas/LLMCommander.mjs';
import { BeatAudioFX } from '../harness/core/sdk/BeatAudioFX.js';

const ROOT_BASE = new URL('..', location.href).pathname.replace(/\/$/, '');
const withBase = (p) => `${ROOT_BASE}${p.startsWith('/') ? p : '/' + p}`;
const qs = new URLSearchParams(location.search);

let lang = qs.get('lang') === 'zh' || (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
let currentMode = qs.get('mode') || 'tanks-4';
let muted = false;
let paused = false;
let running = false;
let hasLocalProxy = false;

const $ = (id) => document.getElementById(id);
const canvas = $('arena-canvas');
const ctx = canvas.getContext('2d');

let engine = null;
let audioCtx = null;
let audioSrc = null;
let fx = new BeatAudioFX(null);
let slotConfigs = ['apex-tactician', 'blitz-striker', 'fortress-sniper', 'chaos-flanker'];
if (qs.get('p1')) slotConfigs[0] = qs.get('p1');
if (qs.get('p2')) slotConfigs[1] = qs.get('p2');

// Optional BYOK live LLM settings per slot
const llmConfigs = [
  { enabled: false, provider: 'openai', model: 'gpt-4o-mini', apiKey: '' },
  { enabled: false, provider: 'deepseek', model: 'deepseek-chat', apiKey: '' },
  { enabled: false, provider: 'gemini', model: 'gemini-2.5-flash', apiKey: '' },
  { enabled: false, provider: 'openrouter', model: 'anthropic/claude-3.5-haiku', apiKey: '' },
];
const llmDirectives = [null, null, null, null];
const llmBusy = [false, false, false, false];
let lastLlmPoll = 0;

// Human input state
const keys = {};
let mouseX = 480;
let mouseY = 312;
let mouseDown = false;

const MODE_LABELS = {
  'tanks-2': { en: 'Tank Wars 1v1', zh: '节奏坦克大战 1v1', track: 'warp-corridor' },
  'tanks-4': { en: '4-Model Tank Royale', zh: '4 模型坦克大逃杀', track: 'monolith-orbit-3d' },
  'soccer-1v1': { en: 'Striker Soccer 1v1', zh: '霓虹节奏足球 1v1', track: 'warp-corridor' },
  'soccer-2v2': { en: 'Team Soccer 2v2', zh: '霓虹节奏足球 2v2', track: 'anvil-monolith' },
  gauntlet: { en: 'Impossible 10-Room Gauntlet', zh: '魔鬼 10 关硬核闯关', track: 'anvil-monolith' },
};

function populateSelectors() {
  const opts = (allowHuman) => {
    const arr = [];
    if (allowHuman) arr.push(`<option value="human">${lang === 'zh' ? '🎮 人类玩家 (WASD+鼠标)' : '🎮 Human Player (WASD+Mouse)'}</option>`);
    for (const p of COMMANDER_PROFILES) {
      arr.push(`<option value="${p.id}">${lang === 'zh' ? p.nameZh : p.name} (${p.badge})</option>`);
    }
    return arr.join('');
  };
  for (let i = 0; i < 4; i++) {
    const sel = $(`slot-${i}`);
    sel.innerHTML = opts(i === 0);
    sel.value = slotConfigs[i];
  }

  const is4 = currentMode === 'tanks-4' || currentMode === 'soccer-2v2';
  const isSolo = currentMode === 'gauntlet';
  $('wrap-slot-1').style.display = isSolo ? 'none' : 'flex';
  $('wrap-slot-2').style.display = is4 ? 'flex' : 'none';
  $('wrap-slot-3').style.display = is4 ? 'flex' : 'none';

  document.querySelectorAll('.mode-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === currentMode);
    const m = MODE_LABELS[b.dataset.mode];
    if (m) {
      const icon = b.textContent.split(' ')[0];
      b.textContent = `${icon} ${lang === 'zh' ? m.zh : m.en}`;
    }
  });

  $('page-title').textContent = lang === 'zh' ? 'Beat-Anything · 实时多智能体竞技场' : 'Beat-Anything · Live Multi-Agent Competitive Arena';
  $('page-sub').textContent = lang === 'zh'
    ? '60fps 真实物理：坦克大战、4 模型大逃杀、霓虹足球与 10 关魔鬼闯关 —— 支持人机对抗、AI 观战及接入真实 GPT / Gemini / DeepSeek。'
    : 'Real-time 60fps Tank Wars, 4-Model Battle Royale, Physics Soccer & 10-Room Hard Gauntlet — Human vs AI, AI vs AI, or live GPT / Gemini / DeepSeek.';
  $('start-btn').textContent = lang === 'zh' ? '▶ 启动实时对决' : '▶ Launch Match';
  $('pause-btn').textContent = paused ? (lang === 'zh' ? '▶ 继续' : '▶ Resume') : (lang === 'zh' ? '⏸ 暂停' : '⏸ Pause');
  $('mute-btn').textContent = muted ? (lang === 'zh' ? '🔇 静音' : '🔇 Muted') : (lang === 'zh' ? '🔊 音乐开' : '🔊 Music On');
  $('roster-title').textContent = lang === 'zh' ? '实时选手状态与战术思考' : 'Live Contenders & AI Telemetry';
  $('feed-title').textContent = lang === 'zh' ? '实时战报' : 'Live Broadcast Feed';
  $('foot-controls').textContent = lang === 'zh'
    ? '人类 P1 操控：WASD/方向键移动 · 鼠标瞄准 · 左键/Space 开火或射门 · Shift 冲刺闪避'
    : 'Human P1 Controls: WASD / Arrows Move · Mouse Aim · Click / Space Fire or Kick · Shift Dash';
}

function renderLLMDrawer() {
  const names = ['P1 (Green / GPT)', 'P2 (Blue / DeepSeek)', 'P3 (Amber / Gemini)', 'P4 (Red / Claude)'];
  $('llm-slots-grid').innerHTML = llmConfigs
    .map(
      (cfg, idx) => `
      <div class="llm-slot">
        <label style="display:flex;justify-content:space-between;align-items:center;font-weight:700;">
          <span>${names[idx]}</span>
          <span><input type="checkbox" class="llm-en" data-i="${idx}" ${cfg.enabled ? 'checked' : ''}> Live LLM</span>
        </label>
        <select class="llm-prov" data-i="${idx}">
          ${Object.values(LLM_PROVIDERS).map((p) => `<option value="${p.id}" ${p.id === cfg.provider ? 'selected' : ''}>${p.label}</option>`).join('')}
        </select>
        <input type="text" class="llm-model" data-i="${idx}" value="${cfg.model}" placeholder="Model name">
        <input type="password" class="llm-key" data-i="${idx}" value="${cfg.apiKey}" placeholder="API Key (sk-...)">
      </div>
    `
    )
    .join('');

  $('llm-slots-grid').querySelectorAll('.llm-en').forEach((el) => {
    el.addEventListener('change', (e) => { llmConfigs[Number(e.target.dataset.i)].enabled = e.target.checked; });
  });
  $('llm-slots-grid').querySelectorAll('.llm-prov').forEach((el) => {
    el.addEventListener('change', (e) => {
      const i = Number(e.target.dataset.i);
      llmConfigs[i].provider = e.target.value;
      llmConfigs[i].model = LLM_PROVIDERS[e.target.value]?.defaultModel || '';
      renderLLMDrawer();
    });
  });
  $('llm-slots-grid').querySelectorAll('.llm-model').forEach((el) => {
    el.addEventListener('input', (e) => { llmConfigs[Number(e.target.dataset.i)].model = e.target.value.trim(); });
  });
  $('llm-slots-grid').querySelectorAll('.llm-key').forEach((el) => {
    el.addEventListener('input', (e) => { llmConfigs[Number(e.target.dataset.i)].apiKey = e.target.value.trim(); });
  });
}

function logFeed(msg) {
  const el = $('broadcast-feed');
  el.innerHTML = `${msg}<br>${el.innerHTML}`;
}

function stopMusic() {
  if (audioSrc) { try { audioSrc.stop(); audioSrc.disconnect(); } catch (_) {} audioSrc = null; }
}

async function playArenaMusic(trackId) {
  stopMusic();
  if (muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AC();
    fx.attach(audioCtx);
    audioCtx.resume().catch(() => {});
    const buf = await fetch(withBase(`/tracks/${trackId}/audio.mp3`)).then((r) => r.arrayBuffer());
    const decoded = await audioCtx.decodeAudioData(buf);
    const src = audioCtx.createBufferSource();
    src.buffer = decoded;
    src.loop = true;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.28;
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(0);
    audioSrc = src;
  } catch (_) {}
}

function startMatch() {
  for (let i = 0; i < 4; i++) slotConfigs[i] = $(`slot-${i}`).value;
  paused = false;
  running = true;
  llmDirectives.fill(null);
  lastLlmPoll = 0;
  $('broadcast-feed').innerHTML = '';

  const seed = Math.floor(Date.now() % 100000);
  const track = MODE_LABELS[currentMode]?.track || 'warp-corridor';
  playArenaMusic(track);

  if (currentMode === 'tanks-2' || currentMode === 'tanks-4') {
    engine = new TankWarsEngine({ players: currentMode === 'tanks-4' ? 4 : 2, seed, mapIndex: seed % 2, durationSec: 75 });
    canvas.width = engine.width;
    canvas.height = engine.height;
    // Label tanks according to selected slots or LLM model
    for (let i = 0; i < engine.tanks.length; i++) {
      if (slotConfigs[i] === 'human') engine.tanks[i].name = 'Human (P1)';
      else if (llmConfigs[i].enabled && llmConfigs[i].apiKey) engine.tanks[i].name = llmConfigs[i].model.split('/').pop();
      else engine.tanks[i].name = COMMANDER_PROFILES.find((p) => p.id === slotConfigs[i])?.name || engine.tanks[i].name;
    }
    logFeed(`[LIVE] ${MODE_LABELS[currentMode].en} started · seed=${seed}`);
  } else if (currentMode === 'soccer-1v1' || currentMode === 'soccer-2v2') {
    engine = new SoccerEngine({ mode: currentMode === 'soccer-2v2' ? '2v2' : '1v1', seed, durationSec: 75 });
    canvas.width = engine.width;
    canvas.height = engine.height;
    for (let i = 0; i < engine.players.length; i++) {
      const cfg = slotConfigs[i];
      if (cfg === 'human') engine.players[i].name = 'Human (P1)';
      else if (llmConfigs[i]?.enabled && llmConfigs[i]?.apiKey) engine.players[i].name = llmConfigs[i].model.split('/').pop();
      else engine.players[i].name = COMMANDER_PROFILES.find((p) => p.id === cfg)?.name || engine.players[i].name;
    }
    logFeed(`[LIVE] ${MODE_LABELS[currentMode].en} kickoff! First to dominate wins.`);
  } else {
    engine = new GauntletEngine({ seed });
    canvas.width = engine.width;
    canvas.height = engine.height;
    logFeed(`[LIVE] 10-Room Impossible Gauntlet started (${slotConfigs[0]}). 3 Lives!`);
  }
  populateSelectors();
}

async function pollLiveLLMs(snap) {
  if (!engine || currentMode === 'gauntlet') return;
  const count = currentMode === 'tanks-4' || currentMode === 'soccer-2v2' ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const cfg = llmConfigs[i];
    if (!cfg.enabled || !cfg.apiKey || slotConfigs[i] === 'human' || llmBusy[i]) continue;
    if (snap.mode === 'tanks' && !snap.tanks[i]?.alive) continue;
    llmBusy[i] = true;
    const prompt = buildSpatialPrompt(snap.mode, snap, i);
    (async () => {
      try {
        let dir = null;
        if (hasLocalProxy) {
          const r = await fetch('/api/llm/decide', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: cfg.provider, model: cfg.model, apiKey: cfg.apiKey, prompt }),
          });
          if (r.ok) dir = (await r.json()).directive;
        } else {
          dir = await queryLLMCommander({ provider: cfg.provider, model: cfg.model, apiKey: cfg.apiKey, prompt });
        }
        if (dir) {
          llmDirectives[i] = dir;
          if (dir.thought) logFeed(`<span style="color:#fde68a;">[${cfg.model.split('/').pop()}]</span> ${dir.thought}`);
        }
      } catch (err) {
        logFeed(`<span style="color:#ef4444;">[LLM P${i + 1}]</span> Fallback to Tactical AI (${err.message})`);
      } finally {
        llmBusy[i] = false;
      }
    })();
  }
}

function getHumanAction(refX, refY) {
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const aimAngle = Math.atan2(mouseY - refY, mouseX - refX);
  const fire = Boolean(mouseDown || keys.Space);
  const dash = Boolean(keys.ShiftLeft || keys.ShiftRight);
  return { moveX: mx, moveY: my, aimAngle, fire, kick: fire, dash, note: 'Human Control' };
}

function drawTanks(snap) {
  const ts = engine.tileSize;
  ctx.fillStyle = '#0c101a';
  ctx.fillRect(0, 0, engine.width, engine.height);

  // Floor grid
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let c = 0; c <= engine.cols; c++) { ctx.beginPath(); ctx.moveTo(c * ts, 0); ctx.lineTo(c * ts, engine.height); ctx.stroke(); }
  for (let r = 0; r <= engine.rows; r++) { ctx.beginPath(); ctx.moveTo(0, r * ts); ctx.lineTo(engine.width, r * ts); ctx.stroke(); }

  // Walls (Bricks & Steel)
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      const t = engine.grid[r][c];
      const x = c * ts, y = r * ts;
      if (t === TILE_STEEL) {
        ctx.fillStyle = '#2a3346';
        ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, ts - 6, ts - 6);
      } else if (t === TILE_BRICK) {
        const damaged = engine.brickHp[r][c] === 1;
        ctx.fillStyle = damaged ? '#7c3626' : '#a84a2f';
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
        ctx.strokeStyle = '#3d1911';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + ts * 0.5); ctx.lineTo(x + ts - 2, y + ts * 0.5);
        ctx.moveTo(x + ts * 0.5, y + 2); ctx.lineTo(x + ts * 0.5, y + ts * 0.5);
        ctx.stroke();
      }
    }
  }

  // Shrinking Storm Circle
  ctx.save();
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(engine.width * 0.5, engine.height * 0.5, engine.stormRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Powerups
  const puColors = { spread: '#f59e0b', laser: '#ec4899', shield: '#38bdf8', heal: '#10b981' };
  for (const pu of snap.powerups) {
    const sc = 1 + Math.sin(pu.pulse) * 0.12;
    ctx.save();
    ctx.translate(pu.x, pu.y);
    ctx.scale(sc, sc);
    ctx.fillStyle = puColors[pu.kind] || '#fff';
    ctx.beginPath();
    ctx.roundRect(-13, -13, 26, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#080a10';
    ctx.font = '800 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(pu.kind.slice(0, 3).toUpperCase(), 0, 3);
    ctx.restore();
  }

  // Tanks
  for (const tk of snap.tanks) {
    if (!tk.alive) continue;
    ctx.save();
    ctx.translate(tk.x, tk.y);
    // Body + treads
    ctx.save();
    ctx.rotate(tk.bodyAngle);
    ctx.fillStyle = '#141822';
    ctx.fillRect(-19, -17, 38, 7);
    ctx.fillRect(-19, 10, 38, 7);
    ctx.fillStyle = tk.color;
    ctx.beginPath();
    ctx.roundRect(-16, -13, 32, 26, 5);
    ctx.fill();
    ctx.restore();

    // Rotating turret + barrel
    ctx.save();
    ctx.rotate(tk.turretAngle);
    ctx.fillStyle = tk.accent;
    ctx.fillRect(4, -3.5, 22, 7);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tk.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (tk.shield > 0) {
      ctx.strokeStyle = 'rgba(56,189,248,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Name & HP bar
    ctx.fillStyle = '#f4f2ec';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tk.name, 0, -28);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-20, -24, 40, 5);
    ctx.fillStyle = tk.color;
    ctx.fillRect(-20, -24, 40 * (tk.hp / tk.maxHp), 5);
    ctx.restore();
  }

  // Stealth Bushes drawn semi-transparent on top
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      if (engine.grid[r][c] === TILE_BUSH) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.32)';
        ctx.beginPath();
        ctx.roundRect(c * ts + 4, r * ts + 4, ts - 8, ts - 8, 12);
        ctx.fill();
      }
    }
  }

  // Bullets
  for (const b of snap.bullets) {
    ctx.fillStyle = b.bounced ? '#fde047' : b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.isLaser ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Explosions
  for (const ex of snap.explosions) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ex.life * 1.4);
    ctx.strokeStyle = ex.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, ex.r * (1.2 - ex.life), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSoccer(snap) {
  const W = engine.width, H = engine.height;
  ctx.fillStyle = snap.overdrive ? '#0d1a26' : '#0b1914';
  ctx.fillRect(0, 0, W, H);

  // Pitch stripes & lines
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let x = 0; x < W; x += 80) if ((x / 80) % 2 === 0) ctx.fillRect(x, 0, 80, H);

  ctx.strokeStyle = snap.overdrive ? 'rgba(245,158,11,0.55)' : 'rgba(16,185,129,0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.beginPath(); ctx.moveTo(W * 0.5, 12); ctx.lineTo(W * 0.5, H - 12); ctx.stroke();
  ctx.beginPath(); ctx.arc(W * 0.5, H * 0.5, 76, 0, Math.PI * 2); ctx.stroke();

  // Goals
  const gy = H * 0.5 - engine.goalHalfH;
  ctx.fillStyle = 'rgba(16,185,129,0.2)';
  ctx.fillRect(0, gy, 16, engine.goalHalfH * 2);
  ctx.fillStyle = 'rgba(59,130,246,0.2)';
  ctx.fillRect(W - 16, gy, 16, engine.goalHalfH * 2);
  ctx.strokeStyle = '#10b981'; ctx.strokeRect(1, gy, 14, engine.goalHalfH * 2);
  ctx.strokeStyle = '#3b82f6'; ctx.strokeRect(W - 15, gy, 14, engine.goalHalfH * 2);

  // Ball trail & ball
  for (let i = 0; i < snap.ball.trail.length; i++) {
    const pt = snap.ball.trail[i];
    ctx.fillStyle = `rgba(253,224,71,${(i / snap.ball.trail.length) * 0.4})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, snap.ball.radius * (0.4 + 0.5 * (i / snap.ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(snap.ball.x, snap.ball.y, snap.ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.stroke();

  // Players
  for (const p of snap.players) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.dashTimer > 0) {
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, p.radius + 7, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 10, Math.sin(p.facing) * 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(p.name, 0, -25);
    ctx.restore();
  }

  for (const pt of snap.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life * 2);
    ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    ctx.globalAlpha = 1;
  }

  if (snap.goalBanner > 0) {
    ctx.fillStyle = 'rgba(8,10,16,0.72)';
    ctx.fillRect(0, H * 0.38, W, 92);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(snap.lastScorer || 'GOAL!', W * 0.5, H * 0.38 + 60);
  }
}

function drawGauntlet(snap) {
  const W = engine.width, H = engine.height;
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(232,93,63,0.4)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // Walls
  ctx.fillStyle = '#292438';
  ctx.strokeStyle = '#625680';
  ctx.lineWidth = 2;
  for (const w of snap.walls) {
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }

  // Beat Lasers
  for (const l of snap.lasers) {
    ctx.strokeStyle = l.active ? '#ef4444' : 'rgba(239,68,68,0.22)';
    ctx.lineWidth = l.active ? 7 : 2;
    ctx.beginPath(); ctx.moveTo(l.x, 14); ctx.lineTo(l.x, H - 14); ctx.stroke();
  }

  // Key
  if (snap.keyPos && !snap.keyPos.collected) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(snap.keyPos.x, snap.keyPos.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#090a0e'; ctx.font = '800 10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('KEY', snap.keyPos.x, snap.keyPos.y + 3);
  }

  // Exit Portal
  const unlocked = !snap.needsKey || snap.player.hasKey;
  ctx.strokeStyle = unlocked ? '#10b981' : '#64748b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(snap.exitPos.x, snap.exitPos.y, snap.exitPos.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = unlocked ? 'rgba(16,185,129,0.25)' : 'rgba(100,116,139,0.18)';
  ctx.fill();

  // Saw-Drones
  for (const d of snap.drones) {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Player
  const p = snap.player;
  ctx.fillStyle = p.dashTimer > 0 ? '#fde047' : '#38bdf8';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}

function updateSidePanel(snap) {
  const panel = $('roster-panel');
  if (snap.mode === 'tanks') {
    $('hud-left').textContent = `${currentMode === 'tanks-4' ? '4-MODEL ROYALE' : 'TANK WARS 1v1'} · BEAT ${engine.beatCount}`;
    $('hud-center').textContent = snap.done ? `🏆 WINNER: ${snap.tanks[snap.winnerIdx]?.name}` : `STORM R=${Math.round(snap.stormRadius)}`;
    $('hud-right').textContent = `${snap.time.toFixed(1)}s / ${snap.duration}s`;
    panel.innerHTML = snap.tanks
      .map(
        (tk) => `
      <div class="roster-row" style="opacity:${tk.alive ? 1 : 0.42}">
        <div class="r-top">
          <strong style="color:${tk.color};">${tk.name} ${tk.alive ? '' : '✕'}</strong>
          <span style="font-family:monospace;font-size:11px;">${Math.round(tk.hp)} HP · K:${tk.kills} · R:${tk.ricochetHits}</span>
        </div>
        <div class="r-bar"><div class="r-fill" style="width:${(tk.hp / tk.maxHp) * 100}%;background:${tk.color};"></div></div>
        <div class="r-thought">${tk.weapon !== 'standard' ? `[${tk.weapon.toUpperCase()}] ` : ''}${tk.note || 'Scanning arena...'}</div>
      </div>`
      )
      .join('');
    if (snap.killFeed.length) {
      const top = snap.killFeed[0];
      if (top && !panel.dataset.lastKill?.includes(top.text)) {
        panel.dataset.lastKill = top.text;
        logFeed(`💥 ${top.text}`);
      }
    }
  } else if (snap.mode === 'soccer') {
    $('hud-left').textContent = `STRIKER SOCCER ${engine.mode.toUpperCase()}${snap.overdrive ? ' · OVERDRIVE' : ''}`;
    $('hud-center').textContent = `TEAM 1  ${snap.score[0]}  :  ${snap.score[1]}  TEAM 2`;
    $('hud-right').textContent = `${snap.time.toFixed(1)}s / ${snap.duration}s`;
    panel.innerHTML = snap.players
      .map(
        (p) => `
      <div class="roster-row">
        <div class="r-top"><strong style="color:${p.color};">${p.name} (T${p.team + 1})</strong><span style="font-family:monospace;font-size:11px;">G:${p.goals} · Boost ${Math.round(p.boost)}%</span></div>
        <div class="r-bar"><div class="r-fill" style="width:${p.boost}%;background:${p.color};"></div></div>
        <div class="r-thought">${p.note || 'Positioning...'}</div>
      </div>`
      )
      .join('');
  } else {
    $('hud-left').textContent = `IMPOSSIBLE GAUNTLET · ROOM ${snap.room} / ${snap.totalRooms}`;
    $('hud-center').textContent = snap.done ? (snap.clearedAll ? '🏆 ALL 10 ROOMS CLEARED!' : `CLEARED ${snap.maxRoomCleared} / 10 ROOMS`) : `LIVES: ${'♥'.repeat(snap.livesLeft)}`;
    $('hud-right').textContent = `ROOM TIMER ${snap.roomTimeLeft}s`;
    panel.innerHTML = `
      <div class="roster-row">
        <div class="r-top"><strong>${slotConfigs[0]}</strong><span>Best: Room ${snap.maxRoomCleared}/10</span></div>
        <div class="r-bar"><div class="r-fill" style="width:${(snap.room / snap.totalRooms) * 100}%;background:#e85d3f;"></div></div>
        <div class="r-thought">${snap.needsKey ? (snap.player.hasKey ? 'KEY ACQUIRED -> EXIT' : 'FIND GOLD KEY FIRST') : 'EVADE LASERS & DRONES'}</div>
      </div>`;
  }
}

let lastTs = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  if (engine && running && !paused) {
    let snap;
    if (currentMode === 'tanks-2' || currentMode === 'tanks-4') {
      const acts = engine.tanks.map((tk, i) =>
        slotConfigs[i] === 'human' ? getHumanAction(tk.x, tk.y) : decideTankAction(engine, i, slotConfigs[i], llmDirectives[i])
      );
      snap = engine.step(acts, dt);
      if (now - lastLlmPoll > 2200) { lastLlmPoll = now; pollLiveLLMs(snap); }
      drawTanks(snap);
    } else if (currentMode === 'soccer-1v1' || currentMode === 'soccer-2v2') {
      const acts = engine.players.map((p, i) =>
        slotConfigs[i] === 'human' ? getHumanAction(p.x, p.y) : decideSoccerAction(engine, i, slotConfigs[i], llmDirectives[i])
      );
      snap = engine.step(acts, dt);
      if (now - lastLlmPoll > 2200) { lastLlmPoll = now; pollLiveLLMs(snap); }
      drawSoccer(snap);
    } else {
      const act = slotConfigs[0] === 'human' ? getHumanAction(engine.player.x, engine.player.y) : decideGauntletAction(engine, slotConfigs[0]);
      snap = engine.step(act, dt);
      drawGauntlet(snap);
    }
    updateSidePanel(snap);
    if (snap.done) {
      running = false;
      stopMusic();
      logFeed(`<strong>=== MATCH FINISHED ===</strong>`);
    }
  }
}

// Event bindings
document.querySelectorAll('.mode-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentMode = btn.dataset.mode;
    populateSelectors();
    startMatch();
  });
});
$('start-btn').addEventListener('click', startMatch);
$('pause-btn').addEventListener('click', () => { paused = !paused; populateSelectors(); });
$('mute-btn').addEventListener('click', () => { muted = !muted; if (muted) stopMusic(); populateSelectors(); });
$('lang-btn').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; populateSelectors(); });
$('llm-toggle-btn').addEventListener('click', () => { $('llm-drawer').classList.toggle('open'); });

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && running && slotConfigs[0] === 'human') e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
  mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
});
canvas.addEventListener('mousedown', () => { mouseDown = true; });
window.addEventListener('mouseup', () => { mouseDown = false; });

async function boot() {
  hasLocalProxy = await fetch('/api/agents').then((r) => r.ok).catch(() => false);
  populateSelectors();
  renderLLMDrawer();
  requestAnimationFrame(loop);
  startMatch();
}

boot();
