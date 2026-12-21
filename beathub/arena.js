import { ACTION_META, ARENAS, BeatDuelEnv } from '../harness/bench/DuelEngine.mjs';
import { createAgentRoster } from '../harness/bench/Agents.mjs';
import { BeatAudioFX } from '../harness/core/sdk/BeatAudioFX.js';

const ROOT_BASE = new URL('..', location.href).pathname.replace(/\/$/, '');
const withBase = (p) => `${ROOT_BASE}${p.startsWith('/') ? p : '/' + p}`;
const qs = new URLSearchParams(location.search);

let lang = qs.get('lang') === 'zh' || (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
let arenaId = qs.get('arena') || 'tempo-clash';
let p1Choice = qs.get('p1') || 'human';
let p2Choice = qs.get('p2') || 'q-learning';

const $ = (id) => document.getElementById(id);
const canvas = $('duel-canvas');
const ctx = canvas.getContext('2d');

let trainedQ = new Map();
let benchData = null;
let analysis = null;
let audioCtx = null;
let audioBuffer = null;
let audioSrc = null;
let fx = new BeatAudioFX(null);

let env = null;
let agent1 = null;
let agent2 = null;
let running = false;
let matchStartTs = 0;
let queuedAction = 0;
let queuedQuality = 1.0;
let lastBeatIdx = -1;
let clashEffects = [];
let shake = 0;

function loadTrainedQ(data) {
  const m = new Map();
  if (data?.qTableSnapshot) {
    for (const [k, arr] of Object.entries(data.qTableSnapshot)) {
      m.set(k, new Float32Array(arr));
    }
  }
  return m;
}

function makeAgent(id) {
  if (id === 'human') return null;
  const roster = createAgentRoster(trainedQ);
  return roster.find((a) => a.id === id) || roster[0];
}

function populateControls() {
  const aSel = $('arena-select');
  aSel.innerHTML = ARENAS.map((a) => `<option value="${a.id}">${lang === 'zh' ? a.titleZh : a.title}</option>`).join('');
  aSel.value = arenaId;

  const roster = createAgentRoster(trainedQ);
  const p1Opts = [
    `<option value="human">${lang === 'zh' ? '人类玩家 (键盘/点击)' : 'Human Player (Keyboard/Click)'}</option>`,
    ...roster.map((a) => `<option value="${a.id}">${lang === 'zh' ? a.nameZh : a.name} (${a.tier})</option>`),
  ];
  const p2Opts = roster.map((a) => `<option value="${a.id}">${lang === 'zh' ? a.nameZh : a.name} (${a.tier})</option>`);
  $('p1-select').innerHTML = p1Opts.join('');
  $('p2-select').innerHTML = p2Opts.join('');
  $('p1-select').value = p1Choice;
  $('p2-select').value = p2Choice;

  const arena = ARENAS.find((a) => a.id === arenaId) || ARENAS[0];
  $('arena-title').textContent = `${lang === 'zh' ? arena.titleZh : arena.title} · 1v1 BeatBench`;
  $('arena-sub').textContent = lang === 'zh' ? arena.taglineZh : arena.tagline;
  $('start-duel-btn').textContent = lang === 'zh' ? '▶ 开始 1v1 对决' : '▶ Start 1v1 Match';
  $('match-hint').textContent = lang === 'zh'
    ? '踩在节拍线上按键获 1.2× 精准加成 · 干扰克连击 · 弹反克干扰/大招 · 虚招克弹反'
    : 'Press on the beat line for 1.2× timing · Jam > Strike · Parry > Jam/Burst · Feint > Parry';
  renderActionDeck();
}

function renderActionDeck() {
  const deck = $('action-deck');
  const legal = env ? env.getLegalActions(0) : [0, 1, 2, 3, 4];
  const isHuman = p1Choice === 'human';
  const descEn = ['+20 EN · Clear 1 Jam', '30 EN · +2 Jam · Interrupt', '15 EN · Reflect Jam/Burst', '25 EN · Shatter Parry', '+42 EN · +Risk · Exposed', '65 EN · Lethal Finisher'];
  const descZh = ['+20能量 · 消1层干扰', '30能量 · 叠2层干扰 · 打断', '15能量 · 弹反干扰/大招', '25能量 · 击碎弹反破防', '+42能量 · 叠倍率 · 易伤', '65能量 · 高潮终结技'];

  deck.innerHTML = Object.entries(ACTION_META)
    .map(([idxStr, m]) => {
      const idx = Number(idxStr);
      const disabled = !isHuman || !legal.includes(idx);
      return `
        <button class="act-btn ${queuedAction === idx && isHuman ? 'queued' : ''}" data-act="${idx}" type="button" ${disabled ? 'disabled' : ''}>
          <span class="act-key">${m.key}</span>
          <span class="act-name" style="color:${m.color};">${lang === 'zh' ? m.labelZh : m.label}</span>
          <span class="act-meta">${lang === 'zh' ? descZh[idx] : descEn[idx]}</span>
        </button>
      `;
    })
    .join('');

  deck.querySelectorAll('.act-btn').forEach((btn) => {
    btn.addEventListener('click', () => queueHumanAction(Number(btn.dataset.act)));
  });
}

function getBeatPhase() {
  if (!env || !running) return 0;
  const elapsed = (performance.now() - matchStartTs) / 1000;
  const cur = env.getCurrentBeat();
  const prevT = env.turn > 0 ? env.timeline[env.turn - 1].t : 0;
  const span = Math.max(0.28, cur.t - prevT);
  return Math.max(0, Math.min(1, (elapsed - prevT) / span));
}

function queueHumanAction(actIdx) {
  if (p1Choice !== 'human' || !env || !running) return;
  if (!env.getLegalActions(0).includes(actIdx)) return;
  queuedAction = actIdx;
  const ph = getBeatPhase();
  const dist = Math.min(Math.abs(1 - ph), ph);
  queuedQuality = dist <= 0.18 ? 1.22 : dist <= 0.34 ? 1.05 : 0.88;
  fx.playChime?.(actIdx, 0.14);
  renderActionDeck();
}

function updateHud() {
  if (!env) return;
  const [f0, f1] = env.fighters;
  const roster = createAgentRoster(trainedQ);
  const labelOf = (id) => {
    if (id === 'human') return lang === 'zh' ? '人类玩家 (P1)' : 'Human (P1)';
    const a = roster.find((x) => x.id === id);
    return a ? (lang === 'zh' ? a.nameZh : a.name) : id;
  };
  $('p1-name').textContent = labelOf(p1Choice);
  $('p2-name').textContent = labelOf(p2Choice);
  $('p1-hp-txt').textContent = `${f0.hp} / ${f0.maxHp} HP · ${f0.energy} EN`;
  $('p2-hp-txt').textContent = `${f1.hp} / ${f1.maxHp} HP · ${f1.energy} EN`;
  $('p1-hp').style.width = `${(f0.hp / f0.maxHp) * 100}%`;
  $('p2-hp').style.width = `${(f1.hp / f1.maxHp) * 100}%`;
  $('p1-en').style.width = `${f0.energy}%`;
  $('p2-en').style.width = `${f1.energy}%`;

  const beat = env.getCurrentBeat();
  $('vs-pill').textContent = env.done
    ? (env.winner === 0 ? (lang === 'zh' ? 'P1 胜出' : 'P1 WINS') : env.winner === 1 ? (lang === 'zh' ? 'P2 胜出' : 'P2 WINS') : 'DRAW')
    : `BEAT ${env.turn}/${env.arena.maxBeats}${beat.isDrop ? ' · DROP' : ''}${env.turn >= env.arena.suddenDeathBeat ? ' · SUDDEN DEATH' : ''}`;

  const badges = (f) => `
    <span class="badge">COMBO ${f.combo}</span>
    <span class="badge">RISK ×${f.riskMult.toFixed(1)}</span>
    <span class="badge">JAM ${f.pressure}</span>
    ${f.parryCooldown > 0 ? `<span class="badge" style="color:#f0c24b;">PARRY CD ${f.parryCooldown}</span>` : ''}
    ${f.guardBroken > 0 ? `<span class="badge" style="color:#ff4f6d;">GUARD BROKEN</span>` : ''}
  `;
  $('p1-badges').innerHTML = badges(f0);
  $('p2-badges').innerHTML = badges(f1);
  renderActionDeck();
}

function appendLog(line) {
  const el = $('duel-log');
  el.innerHTML = `${line}<br>${el.innerHTML}`;
}

function stopAudio() {
  if (audioSrc) { try { audioSrc.stop(); audioSrc.disconnect(); } catch (_) {} audioSrc = null; }
}

async function loadArenaAssets(id) {
  const arena = ARENAS.find((a) => a.id === id) || ARENAS[0];
  analysis = await fetch(withBase(`/tracks/${arena.trackId}/analysis.json`)).then((r) => r.json());
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AC();
    fx.attach(audioCtx);
    const buf = await fetch(withBase(`/tracks/${arena.trackId}/audio.mp3`)).then((r) => r.arrayBuffer());
    audioBuffer = await audioCtx.decodeAudioData(buf);
  } catch (_) {
    audioBuffer = null;
  }
}

async function startMatch() {
  stopAudio();
  arenaId = $('arena-select').value;
  p1Choice = $('p1-select').value;
  p2Choice = $('p2-select').value;
  populateControls();
  await loadArenaAssets(arenaId);

  const seed = Math.floor(Date.now() % 100000);
  env = new BeatDuelEnv(arenaId, analysis, { seed });
  agent1 = makeAgent(p1Choice);
  agent2 = makeAgent(p2Choice);
  if (agent1) agent1.reset(seed + 11);
  if (agent2) agent2.reset(seed + 29);
  env.reset(seed);

  queuedAction = 0;
  queuedQuality = 1.0;
  lastBeatIdx = -1;
  clashEffects = [];
  $('duel-log').innerHTML = '';

  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (audioCtx && audioBuffer) {
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(audioCtx.destination);
      src.start(0, 0);
      audioSrc = src;
    } catch (_) {}
  }

  matchStartTs = performance.now();
  running = true;
  updateHud();
  appendLog(`[START] ${arenaId} · seed=${seed}`);
}

function resolveTurn() {
  if (!env || env.done) return;
  const [obs0, obs1] = env.getObservations();
  const a0 = agent1 ? agent1.act(obs0) : queuedAction;
  const a1 = agent2 ? agent2.act(obs1) : 0;
  const q0 = agent1 ? 1.0 : queuedQuality;
  const res = env.step(a0, a1, [q0, 1.0]);
  if (agent1) agent1.observeResult(res.event, 0);
  if (agent2) agent2.observeResult(res.event, 1);

  queuedAction = 0;
  queuedQuality = 0.96;

  const ev = res.event;
  const m0 = ACTION_META[ev.actions[0]];
  const m1 = ACTION_META[ev.actions[1]];
  if (ev.dmgTo[0] > 16 || ev.dmgTo[1] > 16) {
    shake = 10;
    fx.playDrop?.(0.24);
  } else {
    fx.playHit?.(0.18, ev.beat.isDrop ? 1.3 : 1.0);
  }

  clashEffects.push({
    life: 1.0,
    a0: m0,
    a1: m1,
    dmg0: ev.dmgTo[0],
    dmg1: ev.dmgTo[1],
    t0: ev.tags[0].join(' '),
    t1: ev.tags[1].join(' '),
  });

  appendLog(
    `Beat ${String(ev.turn).padStart(2, '0')} ${ev.beat.isDrop ? '[DROP] ' : ''}| P1 <span style="color:${m0.color}">${m0.label}</span> (-${ev.dmgTo[0]} HP ${ev.tags[0].join('/')}) vs P2 <span style="color:${m1.color}">${m1.label}</span> (-${ev.dmgTo[1]} HP ${ev.tags[1].join('/')})`
  );

  if (res.done) {
    running = false;
    stopAudio();
    const sum = env.getSummary();
    appendLog(`<strong>=== MATCH COMPLETE: ${sum.winner === 0 ? 'P1 VICTORY' : sum.winner === 1 ? 'P2 VICTORY' : 'DRAW'} (HP ${sum.hp[0]} vs ${sum.hp[1]} · Parries ${sum.parries[0]}/${sum.parries[1]} · Feints ${sum.feints[0]}/${sum.feints[1]}) ===</strong>`);
  }
  updateHud();
}

function renderStage(now) {
  requestAnimationFrame(renderStage);
  shake = Math.max(0, shake - 0.5);

  if (running && env && !env.done) {
    const elapsed = (now - matchStartTs) / 1000;
    const nextBeat = env.getCurrentBeat();
    // Pacing floor so very fast songs remain readable for human players (~0.62s min decision beat)
    const targetT = Math.max(nextBeat.t, (env.turn + 1) * (p1Choice === 'human' ? 0.68 : 0.42));
    if (elapsed >= targetT && env.turn !== lastBeatIdx) {
      lastBeatIdx = env.turn;
      resolveTurn();
    }
  }

  const arena = ARENAS.find((a) => a.id === arenaId) || ARENAS[0];
  const W = canvas.width;
  const H = canvas.height;
  ctx.save();
  if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  ctx.fillStyle = arena.palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Beat grid & converging rhythm pulse bar
  const ph = running ? getBeatPhase() : (Math.sin(now * 0.002) * 0.5 + 0.5);
  const beat = env?.getCurrentBeat();
  ctx.strokeStyle = beat?.isDrop ? 'rgba(255,79,109,0.22)' : 'rgba(77,240,255,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 56) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }

  // Center Clash Line & converging Beat Timing Rails
  const cx = W / 2;
  ctx.strokeStyle = beat?.isDrop ? '#ff4f6d' : '#f0c24b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, 24); ctx.lineTo(cx, H - 24); ctx.stroke();

  const offset = (1 - ph) * 340;
  ctx.strokeStyle = 'rgba(240,194,75,0.78)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - offset, 36); ctx.lineTo(cx - offset, H - 36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + offset, 36); ctx.lineTo(cx + offset, H - 36); ctx.stroke();

  // Fighter Avatars (Geometric Silhouettes reactive to HP, Energy & Pressure)
  const drawFighter = (x, color, f, isLeft) => {
    const r = 42 + (f ? f.energy * 0.16 : 6);
    ctx.save();
    ctx.translate(x, H * 0.52);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.fillStyle = `${color}22`;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + now * 0.0008 * (isLeft ? 1 : -1);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pressure jam orbit rings
    if (f && f.pressure > 0) {
      ctx.strokeStyle = '#ff8a3d';
      ctx.lineWidth = 2;
      for (let p = 0; p < f.pressure; p++) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 10 + p * 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  drawFighter(210, arena.palette.p1, env?.fighters[0], true);
  drawFighter(W - 210, arena.palette.p2, env?.fighters[1], false);

  // Clash Effects
  for (let i = clashEffects.length - 1; i >= 0; i--) {
    const c = clashEffects[i];
    c.life -= 0.025;
    if (c.life <= 0) { clashEffects.splice(i, 1); continue; }
    ctx.globalAlpha = c.life;
    ctx.font = '800 22px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = c.a0.color;
    ctx.fillText(`${c.a0.label}`, 340, 110 - (1 - c.life) * 28);
    if (c.t0) { ctx.font = '700 13px ui-monospace, monospace'; ctx.fillText(c.t0, 340, 134 - (1 - c.life) * 28); }
    if (c.dmg1 > 0) { ctx.fillStyle = '#ff4f6d'; ctx.font = '800 26px ui-monospace, monospace'; ctx.fillText(`-${c.dmg1}`, W - 210, 96 - (1 - c.life) * 35); }

    ctx.font = '800 22px ui-monospace, monospace';
    ctx.fillStyle = c.a1.color;
    ctx.fillText(`${c.a1.label}`, W - 340, 110 - (1 - c.life) * 28);
    if (c.t1) { ctx.font = '700 13px ui-monospace, monospace'; ctx.fillText(c.t1, W - 340, 134 - (1 - c.life) * 28); }
    if (c.dmg0 > 0) { ctx.fillStyle = '#4df0ff'; ctx.font = '800 26px ui-monospace, monospace'; ctx.fillText(`-${c.dmg0}`, 210, 96 - (1 - c.life) * 35); }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat || !running || p1Choice !== 'human') return;
  const map = { KeyA: 0, Digit1: 0, KeyS: 1, Digit2: 1, KeyD: 2, Digit3: 2, KeyF: 3, Digit4: 3, KeyW: 4, Digit5: 4, Space: 5, Digit6: 5 };
  if (e.code in map) {
    e.preventDefault();
    queueHumanAction(map[e.code]);
  }
});

$('start-duel-btn').addEventListener('click', startMatch);
$('arena-select').addEventListener('change', (e) => { arenaId = e.target.value; populateControls(); });
$('p1-select').addEventListener('change', (e) => { p1Choice = e.target.value; renderActionDeck(); });
$('p2-select').addEventListener('change', (e) => { p2Choice = e.target.value; });
$('lang-btn').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; populateControls(); updateHud(); });

async function boot() {
  benchData = await fetch(withBase('/bench-results.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  trainedQ = loadTrainedQ(benchData);
  populateControls();
  requestAnimationFrame(renderStage);
  if (qs.get('autostart') === '1') startMatch();
}

boot();
