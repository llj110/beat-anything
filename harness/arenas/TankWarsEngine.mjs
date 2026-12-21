export const TILE_EMPTY = 0;
export const TILE_BRICK = 1;
export const TILE_STEEL = 2;
export const TILE_BUSH = 3;

export function makeRng(seed = 42) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAPS = [
  [
    '####################',
    '#....B........B....#',
    '#.##.##..SS..##.##.#',
    '#.#..B........B..#.#',
    '#...S..##..##..S...#',
    '#.B...#..BB..#...B.#',
    '#..##....SS....##..#',
    '#.B...#..BB..#...B.#',
    '#...S..##..##..S...#',
    '#.#..B........B..#.#',
    '#.##.##..SS..##.##.#',
    '#....B........B....#',
    '####################',
  ],
  [
    '####################',
    '#.....#..BB..#.....#',
    '#.SS..#......#..SS.#',
    '#.....B..##..B.....#',
    '#..##...S..S...##..#',
    '#.B..#........#..B.#',
    '#....#..BBBB..#....#',
    '#.B..#........#..B.#',
    '#..##...S..S...##..#',
    '#.....B..##..B.....#',
    '#.SS..#......#..SS.#',
    '#.....#..BB..#.....#',
    '####################',
  ],
];

export const TANK_PRESETS = [
  { id: 'gpt', name: 'GPT-5', color: '#10b981', accent: '#6ee7b7', x: 1.5, y: 1.5, angle: 0.4 },
  { id: 'deepseek', name: 'DeepSeek', color: '#3b82f6', accent: '#93c5fd', x: 18.5, y: 11.5, angle: Math.PI + 0.4 },
  { id: 'gemini', name: 'Gemini', color: '#f59e0b', accent: '#fde68a', x: 18.5, y: 1.5, angle: Math.PI - 0.4 },
  { id: 'claude', name: 'Claude', color: '#ef4444', accent: '#fca5a5', x: 1.5, y: 11.5, angle: -0.4 },
];

export class TankWarsEngine {
  constructor({ players = 2, seed = 42, mapIndex = 0, durationSec = 70, bpm = 128 } = {}) {
    this.playerCount = players === 4 ? 4 : 2;
    this.baseSeed = seed;
    this.mapIndex = mapIndex % MAPS.length;
    this.durationSec = durationSec;
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.tileSize = 48;
    this.cols = 20;
    this.rows = 13;
    this.width = this.cols * this.tileSize;
    this.height = this.rows * this.tileSize;
    this.reset(seed);
  }

  reset(seed = this.baseSeed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.time = 0;
    this.beatCount = 0;
    this.nextBeatTime = this.beatInterval;
    this.done = false;
    this.winnerIdx = -1;
    this.stormRadius = Math.hypot(this.width, this.height) * 0.62;
    this.bullets = [];
    this.powerups = [];
    this.explosions = [];
    this.killFeed = [];

    const raw = MAPS[this.mapIndex];
    this.grid = [];
    this.brickHp = [];
    for (let r = 0; r < this.rows; r++) {
      const row = [];
      const hpRow = [];
      for (let c = 0; c < this.cols; c++) {
        const ch = raw[r][c];
        if (ch === '#') {
          const border = r === 0 || r === this.rows - 1 || c === 0 || c === this.cols - 1;
          row.push(border ? TILE_STEEL : TILE_BRICK);
          hpRow.push(border ? 999 : 2);
        } else if (ch === 'S') {
          row.push(TILE_STEEL);
          hpRow.push(999);
        } else if (ch === 'B') {
          row.push(TILE_BUSH);
          hpRow.push(0);
        } else {
          row.push(TILE_EMPTY);
          hpRow.push(0);
        }
      }
      this.grid.push(row);
      this.brickHp.push(hpRow);
    }

    this.tanks = [];
    for (let i = 0; i < this.playerCount; i++) {
      const p = TANK_PRESETS[i];
      this.tanks.push({
        idx: i,
        id: p.id,
        name: p.name,
        color: p.color,
        accent: p.accent,
        x: p.x * this.tileSize,
        y: p.y * this.tileSize,
        vx: 0,
        vy: 0,
        bodyAngle: p.angle,
        turretAngle: p.angle,
        radius: 17,
        hp: 100,
        maxHp: 100,
        shield: 0,
        alive: true,
        reload: 0,
        dashCd: 0,
        dashTimer: 0,
        weapon: 'standard', // standard | spread | laser
        weaponAmmo: 0,
        kills: 0,
        damageDealt: 0,
        shotsFired: 0,
        shotsHit: 0,
        ricochetHits: 0,
        note: '',
      });
    }
    this._spawnPowerup();
    return this.getSnapshot();
  }

  _tileAt(x, y) {
    const c = Math.floor(x / this.tileSize);
    const r = Math.floor(y / this.tileSize);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return TILE_STEEL;
    return this.grid[r][c];
  }

  isSolid(x, y) {
    const t = this._tileAt(x, y);
    return t === TILE_BRICK || t === TILE_STEEL;
  }

  hasLineOfSight(x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(4, Math.ceil(dist / 14));
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      if (this.isSolid(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f)) return false;
    }
    return true;
  }

  _spawnPowerup() {
    if (this.powerups.length >= 3) return;
    const kinds = ['spread', 'laser', 'shield', 'heal'];
    for (let tries = 0; tries < 25; tries++) {
      const c = 3 + Math.floor(this.rng() * (this.cols - 6));
      const r = 2 + Math.floor(this.rng() * (this.rows - 4));
      if (this.grid[r][c] === TILE_EMPTY) {
        const x = (c + 0.5) * this.tileSize;
        const y = (r + 0.5) * this.tileSize;
        if (this.powerups.every((p) => Math.hypot(p.x - x, p.y - y) > 90)) {
          this.powerups.push({
            x,
            y,
            kind: kinds[Math.floor(this.rng() * kinds.length)],
            pulse: 0,
          });
          return;
        }
      }
    }
  }

  _moveCircle(entity, dx, dy) {
    const r = entity.radius;
    const tryX = entity.x + dx;
    const blockedX =
      this.isSolid(tryX - r, entity.y - r * 0.72) ||
      this.isSolid(tryX + r, entity.y - r * 0.72) ||
      this.isSolid(tryX - r, entity.y + r * 0.72) ||
      this.isSolid(tryX + r, entity.y + r * 0.72);
    if (!blockedX) entity.x = tryX;

    const tryY = entity.y + dy;
    const blockedY =
      this.isSolid(entity.x - r * 0.72, tryY - r) ||
      this.isSolid(entity.x + r * 0.72, tryY - r) ||
      this.isSolid(entity.x - r * 0.72, tryY + r) ||
      this.isSolid(entity.x + r * 0.72, tryY + r);
    if (!blockedY) entity.y = tryY;
  }

  /** actions: array of { moveX, moveY, aimAngle, fire, dash, note } per tank */
  step(actions, dt = 1 / 60) {
    if (this.done) return this.getSnapshot();
    this.time += dt;

    let beatTriggered = false;
    if (this.time >= this.nextBeatTime) {
      this.nextBeatTime += this.beatInterval;
      this.beatCount++;
      beatTriggered = true;
      if (this.beatCount % 12 === 0) this._spawnPowerup();
    }

    // Shrinking beat-storm after 32s to prevent stalemate camping
    if (this.time > 32) {
      const targetR = Math.max(115, Math.hypot(this.width, this.height) * 0.55 - (this.time - 32) * 11.5);
      this.stormRadius = targetR;
    }

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const nearBeat = Math.abs(this.nextBeatTime - this.time) < 0.1 || Math.abs(this.time - (this.nextBeatTime - this.beatInterval)) < 0.1;

    for (let i = 0; i < this.tanks.length; i++) {
      const tk = this.tanks[i];
      if (!tk.alive) continue;
      const act = actions[i] || {};
      if (act.note) tk.note = String(act.note).slice(0, 44);
      tk.reload = Math.max(0, tk.reload - dt);
      tk.dashCd = Math.max(0, tk.dashCd - dt);
      tk.dashTimer = Math.max(0, tk.dashTimer - dt);

      let mx = Number(act.moveX) || 0;
      let my = Number(act.moveY) || 0;
      const mag = Math.hypot(mx, my);
      if (mag > 1) { mx /= mag; my /= mag; }

      if (act.dash && tk.dashCd <= 0 && mag > 0.15) {
        tk.dashTimer = 0.18;
        tk.dashCd = 2.6;
      }
      const speed = tk.dashTimer > 0 ? 375 : 158;
      const oldX = tk.x, oldY = tk.y;
      this._moveCircle(tk, mx * speed * dt, my * speed * dt);
      tk.vx = (tk.x - oldX) / Math.max(0.001, dt);
      tk.vy = (tk.y - oldY) / Math.max(0.001, dt);
      if (mag > 0.15) tk.bodyAngle = Math.atan2(my, mx);
      if (Number.isFinite(act.aimAngle)) tk.turretAngle = act.aimAngle;

      // Tank-tank separation
      for (let j = i + 1; j < this.tanks.length; j++) {
        const o = this.tanks[j];
        if (!o.alive) continue;
        const dx = o.x - tk.x;
        const dy = o.y - tk.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const minD = tk.radius + o.radius + 2;
        if (d < minD) {
          const push = (minD - d) * 0.5;
          this._moveCircle(tk, -(dx / d) * push, -(dy / d) * push);
          this._moveCircle(o, (dx / d) * push, (dy / d) * push);
        }
      }

      // Powerup pickup
      for (let p = this.powerups.length - 1; p >= 0; p--) {
        const pu = this.powerups[p];
        if (Math.hypot(pu.x - tk.x, pu.y - tk.y) < tk.radius + 16) {
          if (pu.kind === 'heal') tk.hp = Math.min(tk.maxHp, tk.hp + 34);
          else if (pu.kind === 'shield') tk.shield = Math.min(50, tk.shield + 40);
          else { tk.weapon = pu.kind; tk.weaponAmmo = pu.kind === 'laser' ? 3 : 4; }
          this.powerups.splice(p, 1);
        }
      }

      // Storm damage outside circle
      if (Math.hypot(tk.x - cx, tk.y - cy) > this.stormRadius) {
        tk.hp = Math.max(0, tk.hp - 12 * dt);
        if (tk.hp <= 0) {
          tk.alive = false;
          this.explosions.push({ x: tk.x, y: tk.y, r: 46, life: 0.65, color: tk.color });
          this.killFeed.unshift({ t: this.time, text: `${tk.name} eliminated by Storm` });
        }
      }

      // Fire weapon
      if (act.fire && tk.reload <= 0) {
        const beatBonus = nearBeat ? 1.2 : 1.0;
        const muzzleX = tk.x + Math.cos(tk.turretAngle) * (tk.radius + 7);
        const muzzleY = tk.y + Math.sin(tk.turretAngle) * (tk.radius + 7);
        if (tk.weapon === 'spread' && tk.weaponAmmo > 0) {
          for (const off of [-0.22, 0, 0.22]) {
            this._spawnBullet(tk, muzzleX, muzzleY, tk.turretAngle + off, 430, 14 * beatBonus, 1);
          }
          tk.weaponAmmo--;
          if (tk.weaponAmmo <= 0) tk.weapon = 'standard';
          tk.reload = 0.56;
        } else if (tk.weapon === 'laser' && tk.weaponAmmo > 0) {
          this._spawnBullet(tk, muzzleX, muzzleY, tk.turretAngle, 690, 26 * beatBonus, 2, true);
          tk.weaponAmmo--;
          if (tk.weaponAmmo <= 0) tk.weapon = 'standard';
          tk.reload = 0.62;
        } else {
          this._spawnBullet(tk, muzzleX, muzzleY, tk.turretAngle, 460, 18 * beatBonus, 2);
          tk.reload = 0.48;
        }
        tk.shotsFired++;
      }
    }

    // Update bullets with real wall bounce & brick destruction
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.life <= 0) { this.bullets.splice(i, 1); continue; }

      const nx = b.x + b.vx * dt;
      const ny = b.y + b.vy * dt;
      const hitX = this.isSolid(nx, b.y);
      const hitY = this.isSolid(b.x, ny);

      if (hitX || hitY) {
        const c = Math.floor((hitX ? nx : b.x) / this.tileSize);
        const r = Math.floor((hitY ? ny : b.y) / this.tileSize);
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols && this.grid[r][c] === TILE_BRICK) {
          this.brickHp[r][c]--;
          if (this.brickHp[r][c] <= 0) {
            this.grid[r][c] = TILE_EMPTY;
            this.explosions.push({ x: (c + 0.5) * this.tileSize, y: (r + 0.5) * this.tileSize, r: 26, life: 0.35, color: '#f59e0b' });
          }
          this.bullets.splice(i, 1);
          continue;
        }
        if (b.bounces > 0) {
          if (hitX) b.vx = -b.vx;
          if (hitY) b.vy = -b.vy;
          b.bounces--;
          b.bounced = true;
          this.explosions.push({ x: b.x, y: b.y, r: 12, life: 0.2, color: '#fde68a' });
        } else {
          this.bullets.splice(i, 1);
          continue;
        }
      } else {
        b.x = nx;
        b.y = ny;
      }

      // Check tank hit
      let hitTank = false;
      for (const tk of this.tanks) {
        if (!tk.alive) continue;
        if (tk.idx === b.owner && !b.bounced) continue;
        if (Math.hypot(tk.x - b.x, tk.y - b.y) < tk.radius + (b.isLaser ? 7 : 5)) {
          const dmg = Math.round(b.dmg * (b.bounced ? 1.35 : 1.0));
          const absorbed = Math.min(tk.shield, dmg);
          tk.shield -= absorbed;
          const rem = dmg - absorbed;
          tk.hp = Math.max(0, tk.hp - rem);
          const owner = this.tanks[b.owner];
          if (owner && owner.idx !== tk.idx) {
            owner.damageDealt += dmg;
            owner.shotsHit++;
            if (b.bounced) owner.ricochetHits++;
          }
          this.explosions.push({ x: b.x, y: b.y, r: b.bounced ? 30 : 20, life: 0.32, color: b.color });
          if (tk.hp <= 0) {
            tk.alive = false;
            if (owner && owner.idx !== tk.idx) owner.kills++;
            this.explosions.push({ x: tk.x, y: tk.y, r: 52, life: 0.7, color: tk.color });
            this.killFeed.unshift({ t: this.time, text: `${owner?.name || 'Shell'} KO ${tk.name}${b.bounced ? ' [RICOCHET!]' : ''}` });
          }
          hitTank = true;
          break;
        }
      }
      if (hitTank) this.bullets.splice(i, 1);
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].life -= dt;
      if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
    }
    for (const p of this.powerups) p.pulse += dt * 4;

    const alive = this.tanks.filter((t) => t.alive);
    if (alive.length <= 1 || this.time >= this.durationSec) {
      this.done = true;
      if (alive.length === 1) {
        this.winnerIdx = alive[0].idx;
      } else {
        const ranked = this.tanks.slice().sort((a, b) => (b.alive - a.alive) || (b.kills - a.kills) || (b.hp - a.hp) || (b.damageDealt - a.damageDealt));
        this.winnerIdx = ranked[0].idx;
      }
    }

    return { beatTriggered, ...this.getSnapshot() };
  }

  _spawnBullet(owner, x, y, angle, speed, dmg, bounces, isLaser = false) {
    this.bullets.push({
      owner: owner.idx,
      color: isLaser ? '#fde68a' : owner.accent,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      dmg,
      bounces,
      bounced: false,
      isLaser,
      life: 2.8,
    });
  }

  getSnapshot() {
    return {
      mode: 'tanks',
      time: Number(this.time.toFixed(2)),
      duration: this.durationSec,
      done: this.done,
      winnerIdx: this.winnerIdx,
      stormRadius: this.stormRadius,
      tanks: this.tanks,
      bullets: this.bullets,
      powerups: this.powerups,
      explosions: this.explosions,
      killFeed: this.killFeed.slice(0, 5),
    };
  }
}
