export class BeatAudioFX {
  constructor(audioCtx) {
    this.ctx = audioCtx;
    this.noiseBuffer = null;
    if (audioCtx) this._initNoiseBuffer();
  }

  attach(audioCtx) {
    this.ctx = audioCtx;
    if (audioCtx && !this.noiseBuffer) this._initNoiseBuffer();
  }

  _initNoiseBuffer() {
    try {
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    } catch (_) {}
  }

  _ready() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  /** Deep resonant Taiko / Bass thump */
  playDrum(pitch = 95, vol = 0.24) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.8, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, pitch * 0.55), t + 0.16);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  /** Crisp Katana / Metallic Slash (filtered noise burst + resonant FM shimmer) */
  playSlash(vol = 0.16) {
    if (!this._ready() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.11);
    filter.Q.value = 3.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.14);

    // Steel ring harmonic
    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1780, t);
    ring.frequency.exponentialRampToValueAtTime(1240, t + 0.09);
    rg.gain.setValueAtTime(vol * 0.35, t);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    ring.connect(rg);
    rg.connect(this.ctx.destination);
    ring.start(t);
    ring.stop(t + 0.11);
  }

  /** Airy Dash / Wind Whoosh */
  playWhoosh(vol = 0.14, dur = 0.16) {
    if (!this._ready() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(450, t);
    filter.frequency.exponentialRampToValueAtTime(2200, t + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(350, t + dur);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  /** Warm pentatonic glass chime / dune pickup */
  playChime(step = 0, vol = 0.12) {
    if (!this._ready()) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const freq = scale[((step % scale.length) + scale.length) % scale.length];
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  /** Crisp 8-bit chiptune step / dungeon hit */
  playChip(freq = 440, dur = 0.075, type = 'square', vol = 0.09) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.setValueAtTime(freq * 1.25, t + dur * 0.45);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  /** Low muted impact when player takes damage or misses */
  playDamage(vol = 0.18) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playHit(vol = 0.22, pitchScale = 1.0) {
    this.playChime(Math.round((pitchScale - 0.8) * 6), Math.min(0.24, vol * 0.7));
    this.playDrum(90 * pitchScale, Math.min(0.26, vol * 0.65));
  }

  playMiss(vol = 0.2) {
    this.playDamage(vol);
  }

  playDrop(vol = 0.28) {
    this.playDrum(58, vol);
    this.playWhoosh(vol * 0.7, 0.28);
  }
}
