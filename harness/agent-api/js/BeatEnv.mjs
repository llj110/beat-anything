/**
 * Beat-Anything Deterministic Rhythm Environment (JS Agent API)
 * Mirrors BeatEngine judgement windows for reproducible RL training,
 * policy benchmarking, and automated mastery verification.
 */

export const WINDOWS = {
  PERFECT: 0.052,
  GREAT: 0.098,
  GOOD: 0.148,
  MISS: 0.175,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class BeatEnv {
  constructor(chart, options = {}) {
    this.difficulty = options.difficulty || 'normal';
    const raw = chart.difficulties?.[this.difficulty] || chart.notes || [];
    this.rawNotes = raw.slice().sort((a, b) => a.t - b.t || a.lane - b.lane);
    this.duration = chart.duration || (this.rawNotes.length ? this.rawNotes[this.rawNotes.length - 1].t + 2 : 30);
    this.dt = options.dt || 0.02; // 50 Hz agent control tick
    this.seed = options.seed ?? 42;
    this.startTime = options.startTime ?? 0;
    this.endTime = options.endTime ?? this.duration;
    this.reset(this.seed);
  }

  reset(seed = this.seed) {
    this.rng = mulberry32(seed);
    this.t = this.startTime;
    this.done = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
    this.falsePresses = 0;
    this.notes = this.rawNotes
      .filter((n) => n.t >= this.startTime && n.t <= this.endTime)
      .map((n, i) => ({ id: i, t: Number(n.t), lane: n.lane | 0, duration: Number(n.duration || 0), hit: false, missed: false }));
    return this.observe();
  }

  /**
   * Observation per lane: signed time until nearest unhit note in [-0.2, +1.2]s (or 2.0 if none)
   */
  observe() {
    const laneDt = [2.0, 2.0, 2.0, 2.0];
    for (const n of this.notes) {
      if (n.hit || n.missed) continue;
      const d = n.t - this.t;
      if (d > 1.2) break;
      if (d >= -WINDOWS.MISS && d < laneDt[n.lane]) {
        laneDt[n.lane] = Number(d.toFixed(4));
      }
    }
    return {
      t: Number(this.t.toFixed(4)),
      laneDt,
      combo: this.combo,
      score: this.score,
    };
  }

  /**
   * actionMask: 4-bit integer (bit i = press lane i) or array of 4 booleans/0-1
   */
  step(action) {
    if (this.done) return { obs: this.observe(), reward: 0, done: true, info: this.getMetrics() };

    const presses = Array.isArray(action)
      ? [Boolean(action[0]), Boolean(action[1]), Boolean(action[2]), Boolean(action[3])]
      : [Boolean(action & 1), Boolean(action & 2), Boolean(action & 4), Boolean(action & 8)];

    let reward = 0;

    for (let lane = 0; lane < 4; lane++) {
      if (!presses[lane]) continue;
      let best = null;
      let bestAbs = Infinity;
      for (const n of this.notes) {
        if (n.lane !== lane || n.hit || n.missed) continue;
        const d = n.t - this.t;
        const ad = Math.abs(d);
        if (ad <= WINDOWS.MISS && ad < bestAbs) {
          best = n;
          bestAbs = ad;
        }
        if (d > WINDOWS.MISS) break;
      }

      if (!best) {
        this.falsePresses++;
        reward -= 0.15;
      } else if (bestAbs <= WINDOWS.PERFECT) {
        best.hit = true;
        this.counts.PERFECT++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += 1000;
        reward += 1.0;
      } else if (bestAbs <= WINDOWS.GREAT) {
        best.hit = true;
        this.counts.GREAT++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += 700;
        reward += 0.7;
      } else if (bestAbs <= WINDOWS.GOOD) {
        best.hit = true;
        this.counts.GOOD++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += 400;
        reward += 0.4;
      } else {
        best.missed = true;
        this.counts.MISS++;
        this.combo = 0;
        reward -= 0.8;
      }
    }

    this.t += this.dt;

    for (const n of this.notes) {
      if (n.hit || n.missed) continue;
      if (n.t - this.t < -WINDOWS.MISS) {
        n.missed = true;
        this.counts.MISS++;
        this.combo = 0;
        reward -= 0.8;
      }
    }

    if (this.t >= this.endTime + 0.3) {
      this.done = true;
    }

    return { obs: this.observe(), reward, done: this.done, info: this.getMetrics() };
  }

  getMetrics() {
    const total = this.counts.PERFECT + this.counts.GREAT + this.counts.GOOD + this.counts.MISS;
    const denom = total + 0.5 * this.falsePresses;
    const acc = denom === 0
      ? 100.0
      : ((this.counts.PERFECT + 0.72 * this.counts.GREAT + 0.42 * this.counts.GOOD) / denom) * 100.0;
    return {
      score: this.score,
      accuracy: Number(acc.toFixed(2)),
      maxCombo: this.maxCombo,
      counts: { ...this.counts },
      falsePresses: this.falsePresses,
      totalNotes: this.notes.length,
    };
  }
}
