// Синтезатор на Web Audio API: барабаны, бас, аккорды, лид, «бла»-голоса и эффекты.
// Никаких внешних файлов: весь звук собирается из осцилляторов и шума.

const AUDIO_KEY = 'shaurma-beat-audio-v1';
const freqOf = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const CHORD_TIMBRES = {
  funk: { oscs: [{ wave: 'sawtooth', detune: -5, gain: 0.3 }, { wave: 'sawtooth', detune: 6, gain: 0.26 }], cutoff: 1500, q: 1.8, attack: 0.006, release: 0.06, gainMul: 0.82, drive: 0, wet: 0.1 },
  rock: { oscs: [{ wave: 'sawtooth', detune: -8, gain: 0.28 }, { wave: 'square', detune: 8, gain: 0.16 }], cutoff: 1180, q: 1.2, attack: 0.006, release: 0.08, gainMul: 0.72, drive: 0.16, wet: 0.07 },
  disco: { oscs: [{ wave: 'sawtooth', detune: -6, gain: 0.28 }, { wave: 'square', detune: 6, gain: 0.22 }], cutoff: 2000, q: 2, attack: 0.006, release: 0.08, gainMul: 0.72, drive: 0.18, wet: 0.14 },
  house: { oscs: [{ wave: 'square', detune: -5, gain: 0.24 }, { wave: 'sawtooth', detune: 5, gain: 0.26 }], cutoff: 1800, q: 3, attack: 0.008, release: 0.1, gainMul: 0.68, drive: 0.14, wet: 0.18 },
  jazz: { oscs: [{ wave: 'triangle', detune: -4, gain: 0.36 }, { wave: 'sawtooth', detune: 4, gain: 0.15 }], cutoff: 1650, q: 1.4, attack: 0.014, release: 0.12, gainMul: 0.74, drive: 0.05, wet: 0.12 },
  synthwave: { oscs: [{ wave: 'sawtooth', detune: -7, gain: 0.3 }, { wave: 'sawtooth', detune: 7, gain: 0.26 }], cutoff: 1700, q: 2.2, attack: 0.007, release: 0.1, gainMul: 0.72, drive: 0.18, wet: 0.2 },
  epic: { oscs: [{ wave: 'sawtooth', detune: -8, gain: 0.28 }, { wave: 'square', detune: 8, gain: 0.16 }], cutoff: 2300, q: 1.8, attack: 0.006, release: 0.12, gainMul: 0.72, drive: 0.28, wet: 0.16 },
  accordion: { oscs: [{ wave: 'sawtooth', detune: -6, gain: 0.28 }, { wave: 'square', detune: 5, gain: 0.2 }], cutoff: 2100, q: 1.2, attack: 0.02, release: 0.09, gainMul: 0.66, drive: 0.08, wet: 0.09 },
  space: { oscs: [{ wave: 'square', detune: -5, gain: 0.26 }, { wave: 'sawtooth', detune: 6, gain: 0.26 }], cutoff: 1900, q: 4, attack: 0.006, release: 0.11, gainMul: 0.66, drive: 0.12, wet: 0.16 },
  boss: { oscs: [{ wave: 'sawtooth', detune: -7, gain: 0.3 }, { wave: 'sawtooth', detune: 8, gain: 0.28 }], cutoff: 2050, q: 2, attack: 0.005, release: 0.08, gainMul: 0.78, drive: 0.62, wet: 0.1 },
};

const VOICE_TONES = {
  cat: { f1: 720, f2: 1520, q1: 4, q2: 5, lows: 0.38, glide: 0.06, sub: 0.12, wet: 0.14 },
  hero: { f1: 560, f2: 1120, q1: 5, q2: 6, lows: 0.4, glide: 0.04, sub: 0.08, wet: 0.1 },
  tolya: { f1: 480, f2: 980, q1: 4, q2: 5, lows: 0.48, glide: 0.04, sub: 0.2, wet: 0.08 },
  zina: { f1: 800, f2: 1850, q1: 5, q2: 6, lows: 0.36, glide: 0.05, sub: 0.08, wet: 0.12 },
  alien: { f1: 880, f2: 2200, q1: 5, q2: 7, lows: 0.3, glide: 0.1, sub: 0.16, wet: 0.2, oct: 0.16 },
  boss: { f1: 640, f2: 1380, q1: 4, q2: 5, lows: 0.42, glide: 0.07, sub: 0.2, wet: 0.12 },
  parrot: { f1: 1000, f2: 2600, q1: 5, q2: 7, lows: 0.26, glide: 0.12, sub: 0.05, wet: 0.16, oct: 0.16 },
  robot: { f1: 620, f2: 1240, q1: 8, q2: 10, lows: 0.3, glide: 0.02, sub: 0.18, wet: 0.1 },
  jazz: { f1: 420, f2: 860, q1: 3, q2: 4, lows: 0.52, glide: 0.05, sub: 0.22, wet: 0.1 },
  pop: { f1: 900, f2: 2000, q1: 5, q2: 6, lows: 0.34, glide: 0.06, sub: 0.08, wet: 0.15 },
  reggae: { f1: 500, f2: 1050, q1: 6, q2: 7, lows: 0.46, glide: 0.08, sub: 0.24, wet: 0.16 },
  opera: { f1: 600, f2: 1500, q1: 3.5, q2: 4.5, lows: 0.5, glide: 0.04, sub: 0.16, wet: 0.18 },
  host: { f1: 520, f2: 1150, q1: 4, q2: 5, lows: 0.48, glide: 0.05, sub: 0.2, wet: 0.12 },
  baton: { f1: 460, f2: 950, q1: 3.5, q2: 4.5, lows: 0.5, glide: 0.05, sub: 0.22, wet: 0.12 },
  klasha: { f1: 760, f2: 1700, q1: 5, q2: 6, lows: 0.4, glide: 0.07, sub: 0.12, wet: 0.18 },
  cheddar: { f1: 380, f2: 820, q1: 5, q2: 6, lows: 0.56, glide: 0.04, sub: 0.26, wet: 0.1 },
  mayak: { f1: 430, f2: 900, q1: 4, q2: 5, lows: 0.52, glide: 0.05, sub: 0.24, wet: 0.16 },
  banya: { f1: 560, f2: 1180, q1: 6, q2: 7, lows: 0.44, glide: 0.03, sub: 0.22, wet: 0.08 },
  fonar: { f1: 840, f2: 1900, q1: 4.5, q2: 5.5, lows: 0.36, glide: 0.08, sub: 0.1, wet: 0.2 },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.bus = null;
    this.delayInput = null;
    this.playing = false;
    this.timer = null;
    this.events = [];
    this.idx = 0;
    this.zeroTime = 0;
    this.beatSec = 0.5;
    this.synthCfg = {};
    this.curveCache = new Map();
    this.volume = 0.9;
    this.muted = false;
    this.offsetMs = 0;
    this.intentionalPause = false;
    this.onStateChange = null;
    this.lastError = null;
    this._settingsLoaded = false;
    this._loadSettings();
  }

  /* ---------- громкость и mute (сохраняются между визитами) ---------- */
  _loadSettings() {
    if (this._settingsLoaded) return;
    this._settingsLoaded = true;
    try {
      const raw = localStorage.getItem(AUDIO_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.volume === 'number' && Number.isFinite(data.volume)) this.volume = clamp(data.volume, 0, 1);
      this.muted = !!data.muted;
      if (typeof data.offsetMs === 'number' && Number.isFinite(data.offsetMs)) this.offsetMs = clamp(data.offsetMs, -150, 150);
      if (this.volume <= 0.001) { this.volume = 0.9; this.muted = true; }
    } catch (err) { /* играбельно и без сохранения */ }
  }

  _saveSettings() {
    try { localStorage.setItem(AUDIO_KEY, JSON.stringify({ volume: this.volume, muted: this.muted, offsetMs: this.offsetMs })); } catch (err) { /* ignore */ }
  }

  _targetGain() {
    return this.muted ? 0 : this.volume;
  }

  _applyGain(immediate = false) {
    if (!this.ctx || !this.master) return;
    const g = this._targetGain();
    const now = this.ctx.currentTime;
    try {
      this.master.gain.cancelScheduledValues(now);
      if (immediate) this.master.gain.setValueAtTime(g, now);
      else this.master.gain.setTargetAtTime(g, now, 0.015);
    } catch (err) {
      this.master.gain.value = g;
    }
  }

  setVolume(value) {
    const v = clamp(Number(value) || 0, 0, 1);
    this.volume = v;
    if (v > 0.001) this.muted = false;
    else this.muted = true;
    this._applyGain();
    this._saveSettings();
    return this.volume;
  }

  setMuted(value) {
    this.muted = !!value;
    if (!this.muted && this.volume <= 0.001) this.volume = 0.9;
    this._applyGain();
    this._saveSettings();
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  // Калибровка: на сколько миллисекунд звук приходит позже, чем рисуются ноты.
  setOffsetMs(value) {
    const v = clamp(Math.round((Number(value) || 0) / 5) * 5, -150, 150);
    this.offsetMs = v;
    this._saveSettings();
    return this.offsetMs;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Браузер не поддерживает Web Audio API');
    const ctx = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;
    ctx.onstatechange = () => {
      if (typeof this.onStateChange === 'function') {
        try { this.onStateChange(ctx.state); } catch (err) { /* ignore */ }
      }
    };

    const master = ctx.createGain();
    master.gain.value = this._targetGain();
    // Компрессор выравнивает громкость, make-up усиливает, лимитер не даёт клиппинга.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -17;
    comp.knee.value = 16;
    comp.ratio.value = 3.6;
    comp.attack.value = 0.003;
    comp.release.value = 0.16;
    const makeup = ctx.createGain();
    makeup.gain.value = 1.45;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;
    master.connect(comp);
    comp.connect(makeup);
    makeup.connect(limiter);
    limiter.connect(ctx.destination);
    this.master = master;
    this.comp = comp;
    this.makeup = makeup;
    this.limiter = limiter;

    // Буфер белого шума для барабанов и эффектов.
    const len = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 1234567;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 2147483648 - 1) * 0.9;
    }
    this.noiseBuffer = buffer;
  }

  // Тихий короткий буфер «прогревает» звук в Safari/iOS: без источника внутри жеста
  // контекст может остаться running, но молчать.
  prime() {
    if (!this.ctx) return;
    try {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.03));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.master);
      src.start(0);
    } catch (err) { /* ignore */ }
  }

  // Возвращает true, только если контекст реально запущен (state === 'running').
  async unlock() {
    try {
      this.ensure();
    } catch (err) {
      this.lastError = err;
      return false;
    }
    const ctx = this.ctx;
    this._applyGain(true);
    if (ctx.state === 'running') return true;
    // prime() и resume() вызываются синхронно в обработчике жеста.
    this.prime();
    try {
      const p = ctx.resume();
      if (p && typeof p.then === 'function') {
        await Promise.race([
          p.catch((err) => { this.lastError = err; }),
          new Promise((resolve) => setTimeout(resolve, 900)),
        ]);
      }
    } catch (err) { this.lastError = err; }
    return ctx.state === 'running';
  }

  async pause() {
    this.intentionalPause = true;
    if (this.ctx && this.ctx.state === 'running') {
      try { await this.ctx.suspend(); } catch (err) { /* ignore */ }
    }
  }

  async resume() {
    this.intentionalPause = false;
    if (!this.ctx) return false;
    if (this.ctx.state === 'running') return true;
    const ok = await this.unlock();
    return ok;
  }

  // Небольшой клик интерфейса (меню, диалоги).
  uiTick(freq = 720, gain = 0.05) {
    if (!this.ctx || !this.master) return;
    if (this.ctx.state === 'suspended') { try { this.ctx.resume().catch(() => {}); } catch (err) { /* ignore */ } }
    const t = this.ctx.currentTime + 0.005;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.05);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.1);
  }

  // ---------------- шина песни ----------------
  startSong(compiled) {
    this.ensure();
    this.stopSong();
    const ctx = this.ctx;
    const song = compiled.song;
    const synth = song.synth;
    this.synthCfg = synth;
    this.beatSec = compiled.beatSec;
    this.events = compiled.events;
    this.idx = 0;

    const bus = ctx.createGain();
    // Песня может задать свою общую громкость (trim), чтобы не бить по ушам.
    bus.gain.value = clamp(synth.trim ?? 1.0, 0.2, 1.3);
    bus.connect(this.master);
    this._applyGain(true);
    this.bus = bus;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = synth.delayTime || 0.25;
    const feedback = ctx.createGain();
    feedback.gain.value = synth.delayFeedback ?? 0.2;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 1;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(delayOut);
    delayOut.connect(bus);
    const delayInput = ctx.createGain();
    delayInput.gain.value = 1;
    delayInput.connect(delay);
    this.delayInput = delayInput;

    // Нулевая точка: через 0.12 с начинается отсчёт «3, 2, 1, в бой».
    this.zeroTime = ctx.currentTime + 0.12 + compiled.countInBeats * compiled.beatSec;
    this.playing = true;
    this.tick();
    this.timer = setInterval(() => this.tick(), 25);
  }

  stopSong() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.playing = false;
    this.events = [];
    this.idx = 0;
    const oldBus = this.bus;
    this.bus = null;
    this.delayInput = null;
    if (oldBus && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setTargetAtTime(0.0001, now, 0.025);
      } catch (err) { /* ignore */ }
      setTimeout(() => { try { oldBus.disconnect(); } catch (err) { /* ignore */ } }, 220);
    }
  }

  getSongTimeMs() {
    if (!this.ctx || !this.zeroTime) return -Infinity;
    return (this.ctx.currentTime - this.zeroTime) * 1000;
  }

  tick() {
    if (!this.playing || !this.ctx) return;
    const horizon = this.ctx.currentTime + 0.3;
    while (this.idx < this.events.length) {
      const ev = this.events[this.idx];
      const when = this.zeroTime + ev.beat * this.beatSec;
      if (when > horizon) break;
      this.scheduleEvent(ev, Math.max(when, this.ctx.currentTime + 0.002));
      this.idx++;
    }
  }

  scheduleEvent(ev, t) {
    switch (ev.type) {
      case 'click': this._click(t, ev); break;
      case 'kick': this._kick(t, ev.gain); break;
      case 'snare': this._snare(t, ev.gain, ev.fill); break;
      case 'clap': this._clap(t, ev.gain); break;
      case 'hatClosed': this._hat(t, ev.gain, false); break;
      case 'hatOpen': this._hat(t, ev.gain, true); break;
      case 'crash': this._crash(t, ev.gain); break;
      case 'bass': this._bass(t, ev); break;
      case 'chord': this._chord(t, ev, false); break;
      case 'pad': this._chord(t, ev, true); break;
      case 'pluck': this._pluck(t, ev); break;
      case 'voice': this._voice(t, ev); break;
      case 'meow': this._meow(t, ev.gain); break;
      case 'clang': this._clang(t, ev.gain); break;
      case 'zap': this._zap(t, ev.gain); break;
      default: break;
    }
  }

  // Голос «бла» на успешное нажатие игрока.
  voiceHit(midi, tone, gain = 0.2, durSec = 0.2) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.bus) return;
    this._voice(this.ctx.currentTime + 0.004, { midi, tone, gain: gain * 1.15, durSec, guide: false, hit: true });
  }

  // Толпа кричит: короткая волна «у-а-а!» на хорошем попадании/комбо.
  crowdShout(kind = 'good') {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.004;
    const out = ctx.createGain();
    out.gain.value = 1;
    if (this.bus) out.connect(this.bus); else out.connect(this.master);
    const base = kind === 'perfect' ? 920 : 760;
    const noise = this._noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(base * 0.7, t);
    bp.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.12);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    const peak = kind === 'perfect' ? 0.22 : 0.16;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    noise.connect(bp); bp.connect(g); g.connect(out);
    noise.start(t); noise.stop(t + 0.32);
    // Второй голос-обертона для плотности.
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * 0.5, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.1);
    o.frequency.exponentialRampToValueAtTime(base * 0.6, t + 0.26);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(0.12, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og); og.connect(out);
    o.start(t); o.stop(t + 0.32);
  }

  // Звук промаха: короткий низкий «бум-фух», слышен даже без активной шины песни.
  missSound() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.004;
    const out = ctx.createGain();
    out.gain.value = 1;
    if (this.bus) out.connect(this.bus); else out.connect(this.master);

    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(95, t + 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 850;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(lp); lp.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.28);

    const noise = this._noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 420;
    hp.Q.value = 0.9;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    noise.connect(hp); hp.connect(ng); ng.connect(out);
    noise.start(t); noise.stop(t + 0.14);
  }

  // ---------------- маршрутизация ----------------
  _out(node, wet = 0) {
    if (!this.bus) return;
    node.connect(this.bus);
    if (wet > 0 && this.delayInput) {
      const send = this.ctx.createGain();
      send.gain.value = clamp(wet, 0, 1);
      node.connect(send);
      send.connect(this.delayInput);
    }
  }

  _noise() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    return src;
  }

  _driveCurve(amount) {
    const key = amount.toFixed(2);
    if (this.curveCache.has(key)) return this.curveCache.get(key);
    const n = 1024;
    const curve = new Float32Array(n);
    const k = 1 + amount * 18;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    this.curveCache.set(key, curve);
    return curve;
  }

  // ---------------- барабаны и отсчёт ----------------
  _click(t, ev) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = ev.accent ? 1320 : 880;
    o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24 * ev.gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g);
    this._out(g, 0);
    o.start(t);
    o.stop(t + 0.08);
  }

  _kick(t, gain = 1) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(165, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95 * gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g);
    this._out(g, 0);
    o.start(t);
    o.stop(t + 0.34);

    const tick = this._noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.16 * gain, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    tick.connect(hp); hp.connect(tg); this._out(tg, 0);
    tick.start(t); tick.stop(t + 0.04);
  }

  _snare(t, gain = 1, fill = false) {
    const ctx = this.ctx;
    const noise = this._noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = fill ? 2200 : 1500;
    const ng = ctx.createGain();
    const peak = (fill ? 0.3 : 0.36) * gain;
    const decay = fill ? 0.08 : 0.17;
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(peak, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.001, t + decay);
    noise.connect(hp); hp.connect(ng); this._out(ng, 0.05);
    noise.start(t); noise.stop(t + decay + 0.03);

    if (!fill) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(115, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22 * gain, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g); this._out(g, 0);
      o.start(t); o.stop(t + 0.16);
    }
  }

  _clap(t, gain = 1) {
    const ctx = this.ctx;
    const noise = this._noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1300;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    const peak = 0.26 * gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(peak * 0.22, t + 0.03);
    g.gain.linearRampToValueAtTime(peak * 0.85, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    noise.connect(bp); bp.connect(g); this._out(g, 0.08);
    noise.start(t); noise.stop(t + 0.22);
  }

  _hat(t, gain = 1, open = false) {
    const ctx = this.ctx;
    const noise = this._noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 6500 : 7600;
    const g = ctx.createGain();
    const peak = (open ? 0.085 : 0.11) * gain;
    const decay = open ? 0.15 : 0.04;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    noise.connect(hp); hp.connect(g); this._out(g, 0);
    noise.start(t); noise.stop(t + decay + 0.02);
  }

  _crash(t, gain = 1) {
    const ctx = this.ctx;
    const noise = this._noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.17 * gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    noise.connect(hp); hp.connect(g); this._out(g, 0.1);
    noise.start(t); noise.stop(t + 1.15);
  }

  // ---------------- бас, аккорды, плюк ----------------
  _bass(t, ev) {
    const ctx = this.ctx;
    const cfg = this.synthCfg;
    const freq = freqOf(ev.midi);
    const dur = Math.max(0.08, ev.durSec);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = cfg.bassQ || 4;
    const cut = (cfg.bassCutoff || 800) * (ev.bright ? 1.8 : 1);
    filter.frequency.setValueAtTime(Math.min(cut * 2.2, 5200), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, cut * 0.55), t + 0.16);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(ev.gain * 0.9, t + 0.008);
    env.gain.setValueAtTime(ev.gain * 0.9, t + Math.max(0.012, dur * 0.65));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    filter.connect(env);
    this._out(env, 0);

    const addOsc = (wave, mul, gain, detune = 0) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = wave;
      o.frequency.value = freq * mul;
      o.detune.value = detune;
      g.gain.value = gain;
      o.connect(g); g.connect(filter);
      o.start(t); o.stop(t + dur + 0.1);
    };
    addOsc(cfg.bassWave || 'sawtooth', 1, 0.55);
    if ((cfg.bassSub || 0) > 0) addOsc('sine', 1, cfg.bassSub);
    if (ev.bright) addOsc('square', 2, 0.16, 4);
  }

  _chord(t, ev, pad = false) {
    const ctx = this.ctx;
    const c = CHORD_TIMBRES[ev.timbre] || CHORD_TIMBRES.funk;
    const dur = Math.max(0.06, ev.durSec);
    const atk = pad ? 0.2 : c.attack;
    const rel = pad ? 0.32 : c.release;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = c.q;
    const baseCut = c.cutoff * (pad ? 0.62 : 1);
    filter.frequency.setValueAtTime(Math.min(baseCut * (pad ? 0.9 : 2.0), 7000), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, baseCut * (pad ? 0.75 : 0.62)), t + Math.min(pad ? 0.6 : 0.22, dur + atk));

    let last = filter;
    if (c.drive > 0) {
      const ws = ctx.createWaveShaper();
      ws.curve = this._driveCurve(c.drive);
      ws.oversample = '2x';
      filter.connect(ws);
      last = ws;
    }

    const env = ctx.createGain();
    const peak = ev.gain * c.gainMul * (pad ? 0.55 : 1);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + atk);
    const holdEnd = Math.max(t + atk + 0.01, t + dur);
    env.gain.setValueAtTime(peak, holdEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, holdEnd + rel);
    last.connect(env);
    this._out(env, c.wet);

    const stopAt = holdEnd + rel + 0.06;
    for (const note of ev.notes) {
      const f = freqOf(note);
      for (const spec of c.oscs) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = spec.wave;
        o.frequency.value = f;
        o.detune.value = spec.detune;
        g.gain.value = spec.gain;
        o.connect(g); g.connect(filter);
        o.start(t); o.stop(stopAt);
      }
    }
  }

  _pluck(t, ev) {
    const ctx = this.ctx;
    const f = freqOf(ev.midi);
    const dur = ev.durSec || 0.15;
    const isSpace = this.synthCfg.chordTimbre === 'space';
    const o1 = ctx.createOscillator();
    o1.type = isSpace ? 'square' : 'triangle';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.value = f * 2.003;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;
    const filter = ctx.createBiquadFilter();
    filter.type = isSpace ? 'bandpass' : 'lowpass';
    filter.frequency.value = isSpace ? Math.min(f * 2.2, 4200) : 3400;
    filter.Q.value = isSpace ? 2.2 : 1;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(ev.gain, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur * 2.4 + 0.05);
    o1.connect(filter);
    o2.connect(g2); g2.connect(filter);
    filter.connect(env);
    this._out(env, 0.3);
    o1.start(t); o2.start(t);
    o1.stop(t + dur * 2.4 + 0.08); o2.stop(t + dur * 2.4 + 0.08);
  }

  // ---------------- голос «бла» ----------------
  _voice(t, ev) {
    const ctx = this.ctx;
    const base = VOICE_TONES[ev.tone] || VOICE_TONES.hero;
    const c = ev.guide ? { ...base, q1: Math.min(base.q1, 2.5), q2: Math.min(base.q2, 2.5), wet: 0.04 } : base;
    const f = freqOf(ev.midi);
    const dur = Math.max(0.12, ev.durSec + (ev.hit ? 0.025 : 0));
    const peak = ev.gain * (ev.hit ? 1.12 : 1);

    const src = ctx.createGain();
    src.gain.value = 1;

    const addSaw = (detune, gain) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * (1 + c.glide * 0.9), t);
      o.frequency.exponentialRampToValueAtTime(f * 0.996, t + 0.055);
      o.frequency.linearRampToValueAtTime(f, t + 0.11);
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g); g.connect(src);
      o.start(t); o.stop(t + dur + 0.1);
    };
    addSaw(-5, 0.6);
    addSaw(7, 0.38);
    if (c.sub > 0) {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(f * 0.5, t);
      const sg = ctx.createGain();
      sg.gain.value = c.sub;
      sub.connect(sg); sg.connect(src);
      sub.start(t); sub.stop(t + dur + 0.1);
    }
    if (c.oct > 0) {
      const oct = ctx.createOscillator();
      oct.type = 'sine';
      oct.frequency.setValueAtTime(f * 2, t);
      oct.frequency.exponentialRampToValueAtTime(f * 2.05, t + 0.1);
      const og = ctx.createGain();
      og.gain.value = c.oct;
      oct.connect(og); og.connect(src);
      oct.start(t); oct.stop(t + dur + 0.1);
    }

    const make = ctx.createGain();
    make.gain.value = 1.5;
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass'; bp1.frequency.value = c.f1; bp1.Q.value = c.q1;
    const g1 = ctx.createGain(); g1.gain.value = c.lows;
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass'; bp2.frequency.value = c.f2; bp2.Q.value = c.q2;
    const g2 = ctx.createGain(); g2.gain.value = 0.95;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = clamp(c.f2 * 1.9, 1200, 5200); lp.Q.value = 0.7;
    const g3 = ctx.createGain(); g3.gain.value = 0.28;
    src.connect(bp1); bp1.connect(g1); g1.connect(make);
    src.connect(bp2); bp2.connect(g2); g2.connect(make);
    src.connect(lp); lp.connect(g3); g3.connect(make);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.014);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.62), t + 0.075);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
    make.connect(env);
    this._out(env, c.wet);
  }

  // ---------------- специальные эффекты ----------------
  _meow(t, gain = 1) {
    const ctx = this.ctx;
    const isBoss = this.synthCfg.chordTimbre === 'boss';
    const base = isBoss ? 410 : 560;
    const dur = isBoss ? 0.46 : 0.4;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * 0.8, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.11);
    o.frequency.exponentialRampToValueAtTime(base * 1.32, t + 0.2);
    o.frequency.exponentialRampToValueAtTime(base * 0.72, t + dur);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(base * 1.6, t);
    o2.frequency.exponentialRampToValueAtTime(base * 2.6, t + 0.11);
    o2.frequency.exponentialRampToValueAtTime(base * 1.4, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = isBoss ? 1000 : 1250; bp.Q.value = 2.2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 3200;
    const env = ctx.createGain();
    const peak = 0.2 * gain;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.035);
    env.gain.setValueAtTime(peak, t + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(bp);
    o2.connect(g2); g2.connect(bp);
    bp.connect(lp); lp.connect(env);
    this._out(env, 0.24);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  }

  _clang(t, gain = 1) {
    const ctx = this.ctx;
    const parts = [523, 787, 1174, 1650];
    parts.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 === 0 ? 'triangle' : 'square';
      o.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      const peak = 0.04 * gain / (1 + i * 0.3);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 + i * 0.06);
      o.connect(g); this._out(g, 0.2);
      o.start(t); o.stop(t + 0.7 + i * 0.06);
    });
    const noise = this._noise();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08 * gain, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    noise.connect(hp); hp.connect(ng); this._out(ng, 0.08);
    noise.start(t); noise.stop(t + 0.1);
  }

  _zap(t, gain = 1) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(2300, t);
    o.frequency.exponentialRampToValueAtTime(180, t + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.1 * gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); this._out(g, 0.3);
    o.start(t); o.stop(t + 0.28);
  }
}
