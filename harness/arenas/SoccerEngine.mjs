import { makeRng } from './TankWarsEngine.mjs';

export class SoccerEngine {
  constructor({ mode = '1v1', seed = 42, durationSec = 75, bpm = 128 } = {}) {
    this.mode = mode === '2v2' ? '2v2' : '1v1';
    this.teamSize = this.mode === '2v2' ? 2 : 1;
    this.baseSeed = seed;
    this.durationSec = durationSec;
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.width = 960;
    this.height = 580;
    this.goalHalfH = 98;
    this.reset(seed);
  }

  reset(seed = this.baseSeed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.time = 0;
    this.beatCount = 0;
    this.nextBeatTime = this.beatInterval;
    this.done = false;
    this.winnerTeam = -1; // 0 (Left) | 1 (Right) | -1 (Draw)
    this.score = [0, 0];
    this.goalBanner = 0;
    this.lastScorer = '';
    this.particles = [];
    this.overdrive = false;
    this._resetKickoff();
    return this.getSnapshot();
  }

  _resetKickoff() {
    this.ball = {
      x: this.width * 0.5,
      y: this.height * 0.5,
      vx: (this.rng() - 0.5) * 35,
      vy: (this.rng() - 0.5) * 35,
      radius: 14,
      lastTouch: -1,
      trail: [],
    };
    const presets = this.mode === '2v2'
      ? [
          { id: 'gpt', name: 'GPT-5', team: 0, role: 'striker', color: '#10b981', x: 260, y: 210 },
          { id: 'claude', name: 'Claude', team: 0, role: 'keeper', color: '#34d399', x: 150, y: 370 },
          { id: 'deepseek', name: 'DeepSeek', team: 1, role: 'striker', color: '#3b82f6', x: 700, y: 210 },
          { id: 'gemini', name: 'Gemini', team: 1, role: 'keeper', color: '#f59e0b', x: 810, y: 370 },
        ]
      : [
          { id: 'gpt', name: 'GPT-5', team: 0, role: 'striker', color: '#10b981', x: 230, y: this.height * 0.5 },
          { id: 'deepseek', name: 'DeepSeek', team: 1, role: 'striker', color: '#3b82f6', x: 730, y: this.height * 0.5 },
        ];

    this.players = presets.map((p, idx) => ({
      idx,
      ...p,
      vx: 0,
      vy: 0,
      radius: 19,
      boost: 100,
      kickCd: 0,
      dashTimer: 0,
      facing: p.team === 0 ? 0 : Math.PI,
      touches: 0,
      goals: 0,
      note: '',
    }));
  }

  step(actions, dt = 1 / 60) {
    if (this.done) return this.getSnapshot();
    this.time += dt;
    this.goalBanner = Math.max(0, this.goalBanner - dt);
    if (this.time >= this.nextBeatTime) {
      this.nextBeatTime += this.beatInterval;
      this.beatCount++;
      this.overdrive = this.time > 34 && this.time < 56;
    }

    const nearBeat = Math.abs(this.nextBeatTime - this.time) < 0.11;
    const speedScale = this.overdrive ? 1.18 : 1.0;

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const act = actions[i] || {};
      if (act.note) p.note = String(act.note).slice(0, 40);
      p.kickCd = Math.max(0, p.kickCd - dt);
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.boost = Math.min(100, p.boost + 18 * dt);

      let mx = Number(act.moveX) || 0;
      let my = Number(act.moveY) || 0;
      const mag = Math.hypot(mx, my);
      if (mag > 1) { mx /= mag; my /= mag; }

      if (act.dash && p.boost >= 32 && p.dashTimer <= 0 && mag > 0.1) {
        p.boost -= 32;
        p.dashTimer = 0.2;
      }

      const maxSpd = (p.dashTimer > 0 ? 440 : 245) * speedScale;
      p.vx += (mx * maxSpd - p.vx) * Math.min(1, dt * 11);
      p.vy += (my * maxSpd - p.vy) * Math.min(1, dt * 11);
      p.x = Math.max(26, Math.min(this.width - 26, p.x + p.vx * dt));
      p.y = Math.max(26, Math.min(this.height - 26, p.y + p.vy * dt));
      if (mag > 0.15) p.facing = Math.atan2(my, mx);

      // Player-ball collision & beat-charged power kick
      const dx = this.ball.x - p.x;
      const dy = this.ball.y - p.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const minD = p.radius + this.ball.radius;
      if (dist < minD + 8 && act.kick && p.kickCd <= 0) {
        const aimA = Number.isFinite(act.aimAngle) ? act.aimAngle : Math.atan2(dy, dx);
        const power = (nearBeat ? 680 : 560) * speedScale;
        this.ball.vx = Math.cos(aimA) * power + p.vx * 0.25;
        this.ball.vy = Math.sin(aimA) * power + p.vy * 0.25;
        this.ball.lastTouch = p.idx;
        p.kickCd = 0.38;
        p.touches++;
        this._spawnSparks(this.ball.x, this.ball.y, nearBeat ? '#fde68a' : p.color, 10);
      } else if (dist < minD) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minD - dist;
        this.ball.x += nx * overlap;
        this.ball.y += ny * overlap;
        const push = p.dashTimer > 0 ? 460 : 270;
        this.ball.vx = nx * push + p.vx * 0.65;
        this.ball.vy = ny * push + p.vy * 0.65;
        this.ball.lastTouch = p.idx;
        p.touches++;
      }
    }

    // Player-player separation (dash tackle knocks opponent back!)
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const minD = a.radius + b.radius;
        if (d < minD) {
          const nx = dx / d;
          const ny = dy / d;
          const ov = (minD - d) * 0.5;
          a.x -= nx * ov; a.y -= ny * ov;
          b.x += nx * ov; b.y += ny * ov;
          if (a.dashTimer > 0) { b.vx += nx * 240; b.vy += ny * 240; }
          if (b.dashTimer > 0) { a.vx -= nx * 240; a.vy -= ny * 240; }
        }
      }
    }

    // Ball physics
    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= Math.pow(0.42, dt);
    b.vy *= Math.pow(0.42, dt);
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 14) b.trail.shift();

    // Top & bottom wall bounce
    if (b.y < b.radius + 10) { b.y = b.radius + 10; b.vy = Math.abs(b.vy) * 0.86; }
    if (b.y > this.height - b.radius - 10) { b.y = this.height - b.radius - 10; b.vy = -Math.abs(b.vy) * 0.86; }

    // Goal check vs side wall bounce
    const inGoalY = Math.abs(b.y - this.height * 0.5) < this.goalHalfH;
    if (b.x < b.radius + 10) {
      if (inGoalY) {
        this._recordGoal(1);
      } else {
        b.x = b.radius + 10;
        b.vx = Math.abs(b.vx) * 0.86;
      }
    } else if (b.x > this.width - b.radius - 10) {
      if (inGoalY) {
        this._recordGoal(0);
      } else {
        b.x = this.width - b.radius - 10;
        b.vx = -Math.abs(b.vx) * 0.86;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    if (this.time >= this.durationSec && this.score[0] !== this.score[1]) {
      this.done = true;
      this.winnerTeam = this.score[0] > this.score[1] ? 0 : 1;
    } else if (this.time >= this.durationSec + 20) {
      this.done = true;
      this.winnerTeam = this.score[0] > this.score[1] ? 0 : this.score[1] > this.score[0] ? 1 : -1;
    }

    return this.getSnapshot();
  }

  _recordGoal(scoringTeam) {
    this.score[scoringTeam]++;
    const scorer = this.players[this.ball.lastTouch];
    if (scorer && scorer.team === scoringTeam) scorer.goals++;
    this.lastScorer = scorer ? `${scorer.name} GOAL!` : `TEAM ${scoringTeam + 1} GOAL!`;
    this.goalBanner = 1.6;
    this._spawnSparks(this.ball.x, this.ball.y, scoringTeam === 0 ? '#10b981' : '#3b82f6', 24);
    this._resetKickoff();
  }

  _spawnSparks(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 80 + this.rng() * 220;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, life: 0.45 });
    }
  }

  getSnapshot() {
    return {
      mode: 'soccer',
      time: Number(this.time.toFixed(2)),
      duration: this.durationSec,
      done: this.done,
      winnerTeam: this.winnerTeam,
      score: this.score,
      overdrive: this.overdrive,
      goalBanner: this.goalBanner,
      lastScorer: this.lastScorer,
      ball: this.ball,
      players: this.players,
      particles: this.particles,
    };
  }
}
