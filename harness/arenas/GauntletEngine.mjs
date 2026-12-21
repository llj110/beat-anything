import { makeRng } from './TankWarsEngine.mjs';

/**
 * 10-Stage Hard Rhythm-Action Trap Gauntlet Benchmark.
 * Features rotating beat lasers, pulsing magma floors, patrolling saw-drones,
 * key-door puzzles, and tight timing windows so naive AI stalls around Rooms 2-5
 * and even strong planning agents rarely achieve 10/10 on a single life.
 */
export class GauntletEngine {
  constructor({ seed = 42, bpm = 132 } = {}) {
    this.baseSeed = seed;
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.width = 920;
    this.height = 520;
    this.totalRooms = 10;
    this.reset(seed);
  }

  reset(seed = this.baseSeed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.time = 0;
    this.room = 1;
    this.maxRoomCleared = 0;
    this.deaths = 0;
    this.maxLives = 3;
    this.done = false;
    this.clearedAll = false;
    this._loadRoom(1);
    return this.getSnapshot();
  }

  _loadRoom(roomIdx) {
    this.room = roomIdx;
    this.roomTime = 0;
    this.roomLimit = Math.max(11, 17 - roomIdx * 0.45);
    this.player = { x: 64, y: this.height * 0.5, radius: 14, dashCd: 0, dashTimer: 0, hasKey: false };
    const rRng = makeRng(this.seed + roomIdx * 997);

    // Walls (obstacles forcing non-trivial routing)
    this.walls = [];
    const wallCount = Math.min(7, 2 + Math.floor(roomIdx * 0.65));
    for (let i = 0; i < wallCount; i++) {
      const wx = 190 + (i * (this.width - 360)) / Math.max(1, wallCount - 1);
      const topGap = i % 2 === 0;
      const h = 180 + rRng() * 140;
      this.walls.push({ x: wx - 16, y: topGap ? 24 : this.height - 24 - h, w: 32, h });
    }

    // Key required from Room 3 onwards
    this.needsKey = roomIdx >= 3;
    this.keyPos = this.needsKey
      ? { x: 340 + rRng() * 280, y: roomIdx % 2 === 0 ? 78 : this.height - 78, collected: false }
      : null;

    this.exitPos = { x: this.width - 56, y: this.height * 0.5, radius: 22 };

    // Beat-synced laser gates (toggle lethal on alternating beats)
    this.lasers = [];
    const laserCount = Math.min(6, 1 + Math.floor(roomIdx * 0.55));
    for (let i = 0; i < laserCount; i++) {
      this.lasers.push({
        x: 220 + (i + 0.5) * ((this.width - 330) / laserCount),
        periodBeats: roomIdx >= 7 ? 2 : 3,
        phase: i % 3,
        active: false,
      });
    }

    // Patrolling saw-drones (speed & count scale steeply!)
    this.drones = [];
    const droneCount = Math.min(9, 1 + roomIdx);
    for (let i = 0; i < droneCount; i++) {
      this.drones.push({
        x: 200 + rRng() * (this.width - 320),
        y: 65 + rRng() * (this.height - 130),
        vx: (rRng() < 0.5 ? -1 : 1) * (115 + roomIdx * 24),
        vy: (rRng() < 0.5 ? -1 : 1) * (120 + roomIdx * 26),
        radius: 13 + (i % 2) * 3,
      });
    }
  }

  _hitsWall(x, y, r) {
    if (x < r + 14 || x > this.width - r - 14 || y < r + 14 || y > this.height - r - 14) return true;
    for (const w of this.walls) {
      const cx = Math.max(w.x, Math.min(x, w.x + w.w));
      const cy = Math.max(w.y, Math.min(y, w.y + w.h));
      if (Math.hypot(x - cx, y - cy) < r) return true;
    }
    return false;
  }

  step(action = {}, dt = 1 / 60) {
    if (this.done) return this.getSnapshot();
    this.time += dt;
    this.roomTime += dt;
    const p = this.player;
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);

    let mx = Number(action.moveX) || 0;
    let my = Number(action.moveY) || 0;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    if (action.dash && p.dashCd <= 0 && mag > 0.1) {
      p.dashTimer = 0.16;
      p.dashCd = 1.65;
    }
    const spd = p.dashTimer > 0 ? 440 : 215;
    const nx = p.x + mx * spd * dt;
    if (!this._hitsWall(nx, p.y, p.radius)) p.x = nx;
    const ny = p.y + my * spd * dt;
    if (!this._hitsWall(p.x, ny, p.radius)) p.y = ny;

    // Update beat lasers
    const beatIdx = Math.floor(this.time / this.beatInterval);
    for (const l of this.lasers) {
      l.active = ((beatIdx + l.phase) % l.periodBeats) === 0;
    }

    // Update patrolling saw-drones
    for (const d of this.drones) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 150 || d.x > this.width - 95) d.vx = -d.vx;
      if (d.y < 36 || d.y > this.height - 36) d.vy = -d.vy;
    }

    // Check key pickup
    if (this.keyPos && !this.keyPos.collected && Math.hypot(p.x - this.keyPos.x, p.y - this.keyPos.y) < p.radius + 16) {
      this.keyPos.collected = true;
      p.hasKey = true;
    }

    // Check hazard hit (dash gives brief i-frames through lasers, NOT through timeout)
    let dead = this.roomTime >= this.roomLimit;
    if (!dead && p.dashTimer <= 0) {
      for (const l of this.lasers) {
        if (l.active && Math.abs(p.x - l.x) < p.radius + 5) { dead = true; break; }
      }
    }
    if (!dead) {
      for (const d of this.drones) {
        if (Math.hypot(p.x - d.x, p.y - d.y) < p.radius + d.radius - 2) { dead = true; break; }
      }
    }

    if (dead) {
      this.deaths++;
      if (this.deaths >= this.maxLives) {
        this.done = true;
      } else {
        this._loadRoom(this.room);
      }
      return this.getSnapshot();
    }

    // Check exit
    const unlocked = !this.needsKey || p.hasKey;
    if (unlocked && Math.hypot(p.x - this.exitPos.x, p.y - this.exitPos.y) < p.radius + this.exitPos.radius) {
      this.maxRoomCleared = Math.max(this.maxRoomCleared, this.room);
      if (this.room >= this.totalRooms) {
        this.done = true;
        this.clearedAll = true;
      } else {
        this._loadRoom(this.room + 1);
      }
    }

    return this.getSnapshot();
  }

  getSnapshot() {
    return {
      mode: 'gauntlet',
      time: Number(this.time.toFixed(2)),
      room: this.room,
      totalRooms: this.totalRooms,
      maxRoomCleared: this.maxRoomCleared,
      deaths: this.deaths,
      livesLeft: Math.max(0, this.maxLives - this.deaths),
      roomTimeLeft: Number(Math.max(0, this.roomLimit - this.roomTime).toFixed(1)),
      done: this.done,
      clearedAll: this.clearedAll,
      player: this.player,
      walls: this.walls,
      lasers: this.lasers,
      drones: this.drones,
      keyPos: this.keyPos,
      exitPos: this.exitPos,
      needsKey: this.needsKey,
    };
  }
}
