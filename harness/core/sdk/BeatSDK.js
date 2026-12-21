import { BeatAudioFX } from './BeatAudioFX.js';

export class BeatSDK {
  constructor(options = {}) {
    this.audioUrl = options.audioUrl;
    this.audioArrayBuffer = options.audioArrayBuffer || null;
    this.analysis = options.analysis;
    this.manifest = options.manifest || {};
    this.director = options.director || null;
    this.lang = options.lang || (new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en');
    this.autoPlay = options.autoPlay ?? (new URLSearchParams(location.search).get('auto') === '1');
    this.difficulty = options.difficulty || (new URLSearchParams(location.search).get('diff') || 'standard'); // standard | master | overclock
    this.noText = false;

    this.state = 'loading'; // loading | ready | playing | paused | finished | failed
    this.songTime = 0;
    this.duration = this.analysis?.meta?.duration || 75;
    this.bpm = this.analysis?.meta?.bpm || 120;
    this.beatInterval = this.analysis?.meta?.beatInterval || (60 / this.bpm);

    this.audioCtx = null;
    this.audioBuffer = null;
    this.audioSource = null;
    this.analyser = null;
    this.freqData = null;
    this.startCtxTime = 0;
    this.pauseSongTime = 0;
    this.fallbackStart = 0;
    this.useSyntheticClock = false;
    this.fx = new BeatAudioFX(null);

    // Event tracking
    this.nextBeatIdx = 0;
    this.nextDropIdx = 0;
    this.lastSectionLabel = '';
    this.beatPulse = 0;
    this.dropPulse = 0;
    this.frameCount = 0;

    // Telemetry reported by game
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.health = 100;
    this.hits = 0;
    this.misses = 0;
    this.riskMultiplier = 1;
    this.peakMultiplier = 1;

    // Listeners registered by the bespoke game
    this._listeners = {
      beat: [],
      drop: [],
      section: [],
      start: [],
      pause: [],
      resume: [],
      restart: [],
      seek: [],
      noText: [],
    };
  }

  on(event, fn) {
    if (this._listeners[event]) this._listeners[event].push(fn);
    return this;
  }

  _emit(event, payload) {
    for (const fn of this._listeners[event] || []) {
      try { fn(payload); } catch (e) { console.error(`[BeatSDK] ${event} listener error:`, e); }
    }
  }

  async init() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.connect(this.audioCtx.destination);
      this.fx.attach(this.audioCtx);

      let buf = this.audioArrayBuffer;
      if (!buf && this.audioUrl) {
        const res = await fetch(this.audioUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        buf = await res.arrayBuffer();
      }
      if (buf) {
        this.audioBuffer = await this.audioCtx.decodeAudioData(buf.slice(0));
        this.duration = this.audioBuffer.duration;
      } else {
        this.useSyntheticClock = true;
      }
    } catch (err) {
      console.warn('[BeatSDK] Using synthetic clock fallback:', err.message);
      this.useSyntheticClock = true;
    }

    this.state = 'ready';
    this._bindGlobalContract();
    return this;
  }

  async start(fromTime = 0) {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      try { await this.audioCtx.resume(); } catch (_) {}
    }
    this._stopSource();
    if (fromTime === 0) this._resetTelemetry();

    this.songTime = fromTime;
    this.pauseSongTime = fromTime;
    this.fallbackStart = performance.now() / 1000 - fromTime;

    if (!this.useSyntheticClock && this.audioBuffer && this.audioCtx) {
      try {
        const src = this.audioCtx.createBufferSource();
        src.buffer = this.audioBuffer;
        src.connect(this.analyser);
        this.startCtxTime = this.audioCtx.currentTime - fromTime;
        src.start(0, Math.max(0, fromTime));
        this.audioSource = src;
        if (this.audioCtx.state !== 'running') this.useSyntheticClock = true;
      } catch (_) {
        this.useSyntheticClock = true;
      }
    }
    this.state = 'playing';
    this._emit('start', fromTime);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.pauseSongTime = this.songTime;
    this._stopSource();
    this.state = 'paused';
    this._emit('pause');
  }

  async resume() {
    if (this.state !== 'paused') return;
    await this.start(this.pauseSongTime);
    this._emit('resume');
  }

  async restart() {
    this._stopSource();
    this._resetTelemetry();
    this._emit('restart');
    await this.start(0);
  }

  seek(t) {
    const clamped = Math.max(0, Math.min(this.duration - 0.1, Number(t) || 0));
    this.songTime = clamped;
    this.pauseSongTime = clamped;
    this.fallbackStart = performance.now() / 1000 - clamped;
    if (this.state === 'playing') this.start(clamped);

    this.nextBeatIdx = (this.analysis?.beats || []).findIndex((b) => b.t >= clamped);
    if (this.nextBeatIdx < 0) this.nextBeatIdx = (this.analysis?.beats || []).length;
    this.nextDropIdx = (this.analysis?.drops || []).findIndex((d) => d.t >= clamped);
    if (this.nextDropIdx < 0) this.nextDropIdx = (this.analysis?.drops || []).length;
    this._emit('seek', clamped);
  }

  _stopSource() {
    if (this.audioSource) {
      try { this.audioSource.stop(); this.audioSource.disconnect(); } catch (_) {}
      this.audioSource = null;
    }
  }

  _resetTelemetry() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.health = 100;
    this.hits = 0;
    this.misses = 0;
    this.riskMultiplier = 1;
    this.peakMultiplier = 1;
    this.nextBeatIdx = 0;
    this.nextDropIdx = 0;
    this.lastSectionLabel = '';
  }

  setDifficulty(diff = 'standard') {
    const valid = ['standard', 'master', 'overclock'];
    this.difficulty = valid.includes(diff) ? diff : 'standard';
    return this.difficulty;
  }

  getDifficultyScale() {
    if (this.difficulty === 'overclock') return { id: 'overclock', scoreMult: 2.0, speedMult: 1.28, windowScale: 0.78 };
    if (this.difficulty === 'master') return { id: 'master', scoreMult: 1.5, speedMult: 1.14, windowScale: 0.88 };
    return { id: 'standard', scoreMult: 1.0, speedMult: 1.0, windowScale: 1.0 };
  }

  /** Normalized 0..1 song progress + 1..4 intensity tier for progressive difficulty ramps */
  getIntensityPhase() {
    const progress = Math.max(0, Math.min(1, this.songTime / Math.max(1, this.duration)));
    const tier = progress < 0.22 ? 1 : progress < 0.48 ? 2 : progress < 0.78 ? 3 : 4;
    return { progress, tier, scale: 1 + progress * 0.45 };
  }

  setRiskMultiplier(mult = 1) {
    this.riskMultiplier = Math.max(1, Math.min(8, Number(mult) || 1));
    if (this.riskMultiplier > this.peakMultiplier) this.peakMultiplier = this.riskMultiplier;
  }

  _storageKey(diff = this.difficulty) {
    const id = this.manifest?.id || location.pathname.replace(/[^a-z0-9_-]/gi, '_');
    return `ba_v2_pb_${id}_${diff}`;
  }

  getBestRecord(diff = this.difficulty) {
    try {
      const raw = localStorage.getItem(this._storageKey(diff));
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  computeGrade(accuracy = this.getAccuracy(), survived = this.health > 0) {
    if (!survived) return 'C';
    if (accuracy >= 96 && this.peakMultiplier >= 4) return 'S+';
    if (accuracy >= 92) return 'S';
    if (accuracy >= 82) return 'A';
    if (accuracy >= 68) return 'B';
    return 'C';
  }

  saveRunRecord(extra = {}) {
    if (this.autoPlay) return { isNewBest: false, best: this.getBestRecord() };
    const prev = this.getBestRecord();
    const record = {
      score: Math.round(this.score),
      maxCombo: this.maxCombo,
      accuracy: this.getAccuracy(),
      peakMultiplier: this.peakMultiplier,
      difficulty: this.difficulty,
      grade: extra.grade || this.computeGrade(this.getAccuracy(), this.health > 0),
      at: new Date().toISOString(),
      ...extra,
    };
    const isNewBest = !prev || record.score > (prev.score || 0);
    if (isNewBest) {
      try { localStorage.setItem(this._storageKey(), JSON.stringify(record)); } catch (_) {}
    }
    return { isNewBest, best: isNewBest ? record : prev, current: record };
  }

  /** Call once per requestAnimationFrame with dt in seconds */
  tick(dt) {
    this.frameCount++;
    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.8);
    this.dropPulse = Math.max(0, this.dropPulse - dt * 1.4);

    if (this.state === 'playing') {
      if (!this.useSyntheticClock && this.audioCtx && this.audioCtx.state === 'running') {
        this.songTime = this.audioCtx.currentTime - this.startCtxTime;
      } else {
        this.songTime = performance.now() / 1000 - this.fallbackStart;
      }

      if (this.songTime >= this.duration + 0.4) {
        this._stopSource();
        this.state = 'finished';
      } else {
        const beats = this.analysis?.beats || [];
        while (this.nextBeatIdx < beats.length && beats[this.nextBeatIdx].t <= this.songTime) {
          const b = beats[this.nextBeatIdx++];
          this.beatPulse = Math.max(this.beatPulse, 0.7 + 0.3 * (b.strength || 0.5));
          this._emit('beat', b);
        }

        const drops = this.analysis?.drops || [];
        while (this.nextDropIdx < drops.length && drops[this.nextDropIdx].t <= this.songTime) {
          const d = drops[this.nextDropIdx++];
          this.dropPulse = 1.0;
          this._emit('drop', d);
        }

        const sec = this.getCurrentSection();
        if (sec && sec.label !== this.lastSectionLabel) {
          this.lastSectionLabel = sec.label;
          this._emit('section', sec);
        }
      }
    }

    return this.getAudioState();
  }

  getCurrentSection() {
    const secs = this.analysis?.sections || [];
    for (const s of secs) {
      if (this.songTime >= s.start && this.songTime < s.end) return s;
    }
    return secs[secs.length - 1] || { label: 'verse', avgEnergy: 0.5 };
  }

  /** Returns normalized beat phase in [0, 1) and signed distance (sec) to nearest real librosa beat */
  getBeatSyncInfo() {
    const beats = this.analysis?.beats || [];
    if (!beats.length) {
      const ph = (this.songTime % this.beatInterval) / this.beatInterval;
      return { phase: ph, distSec: Math.min(ph, 1 - ph) * this.beatInterval, nearestBeat: null };
    }
    const idx = Math.min(beats.length - 1, Math.max(0, this.nextBeatIdx));
    const prev = beats[Math.max(0, idx - 1)];
    const next = beats[idx];
    const dPrev = Math.abs(this.songTime - prev.t);
    const dNext = Math.abs(next.t - this.songTime);
    const span = Math.max(0.15, next.t - prev.t);
    const phase = Math.max(0, Math.min(0.999, (this.songTime - prev.t) / span));
    return {
      phase,
      distSec: Math.min(dPrev, dNext),
      nearestBeat: dPrev <= dNext ? prev : next,
    };
  }

  getAudioState() {
    let sub = 0, mid = 0, high = 0, rms = 0;
    if (this.analyser && this.freqData && !this.useSyntheticClock && this.state === 'playing') {
      this.analyser.getByteFrequencyData(this.freqData);
      const n = this.freqData.length;
      const sEnd = Math.max(4, Math.floor(n * 0.12));
      const mEnd = Math.floor(n * 0.48);
      let s = 0, m = 0, h = 0;
      for (let i = 0; i < sEnd; i++) s += this.freqData[i];
      for (let i = sEnd; i < mEnd; i++) m += this.freqData[i];
      for (let i = mEnd; i < n; i++) h += this.freqData[i];
      sub = s / (sEnd * 255);
      mid = m / ((mEnd - sEnd) * 255);
      high = h / ((n - mEnd) * 255);
      rms = 0.45 * sub + 0.35 * mid + 0.2 * high;
    } else if (this.analysis?.energyCurve) {
      const ec = this.analysis.energyCurve;
      const idx = Math.min(ec.rms.length - 1, Math.max(0, Math.floor(this.songTime / (ec.dt || 0.1))));
      sub = ec.sub[idx] || 0;
      mid = ec.mid[idx] || 0;
      high = ec.high[idx] || 0;
      rms = ec.rms[idx] || 0;
    }
    return { sub, mid, high, rms, beatPulse: this.beatPulse, dropPulse: this.dropPulse };
  }

  recordSuccess(points = 1000, heal = 2) {
    this.hits++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.health = Math.min(100, this.health + heal);
    const diffMult = this.getDifficultyScale().scoreMult;
    const comboMult = 1 + Math.min(2.0, Math.floor(this.combo / 10) * 0.25);
    const mult = Math.max(comboMult, this.riskMultiplier) * diffMult;
    this.score += Math.round(points * mult);
  }

  recordMiss(damage = 10) {
    this.misses++;
    this.combo = 0;
    this.health = Math.max(0, this.health - damage);
  }

  getAccuracy() {
    const total = this.hits + this.misses;
    return total === 0 ? 100.0 : Number(((this.hits / total) * 100).toFixed(1));
  }

  setNoText(v) {
    this.noText = Boolean(v);
    document.body.classList.toggle('ba-notext', this.noText);
    this._emit('noText', this.noText);
  }

  _bindGlobalContract() {
    const api = {
      getState: () => ({
        state: this.state,
        songTime: Number(this.songTime.toFixed(4)),
        duration: this.duration,
        score: this.score,
        combo: this.combo,
        maxCombo: this.maxCombo,
        health: Number(this.health.toFixed(1)),
        shield: Number(this.health.toFixed(1)),
        hits: this.hits,
        misses: this.misses,
        counts: { PERFECT: this.hits, GREAT: 0, GOOD: 0, MISS: this.misses },
        accuracy: this.getAccuracy(),
        section: this.getCurrentSection()?.label || 'verse',
        autoPlay: this.autoPlay,
        frameCount: this.frameCount,
      }),
      setAutoPlay: (v) => { this.autoPlay = Boolean(v); },
      setNoText: (v) => this.setNoText(v),
      start: (t = 0) => this.start(t),
      pause: () => this.pause(),
      resume: () => this.resume(),
      restart: () => this.restart(),
      seek: (t) => this.seek(t),
    };
    window.__BA_GAME__ = api;
    window.__BEAT_AGENT__ = api;
  }
}
