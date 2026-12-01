'use strict';
/* Sunpatch Garden — WebAudio synth sound effects. No audio files: every sound
   is a tiny oscillator / noise burst built at play time. M toggles mute. */

const Sound = {
  ctx: null,
  muted: false,
  unlocked: false,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.unlocked = true;
    return true;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  /* One short tone: freq slides to freqEnd over `dur` seconds. */
  tone(freq, freqEnd, dur, type, vol, delay) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd && freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  /* A soft filtered-noise patter, used for watering. */
  patter(dur, vol) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  },

  plant() { this.tone(180, 90, 0.12, 'triangle', 0.16); this.tone(320, 240, 0.08, 'sine', 0.06, 0.02); },
  water() { this.patter(0.35, 0.10); this.tone(700, 320, 0.3, 'sine', 0.05); },
  harvest() {
    this.tone(523, 523, 0.09, 'triangle', 0.14);
    this.tone(659, 659, 0.09, 'triangle', 0.14, 0.07);
    this.tone(784, 784, 0.16, 'triangle', 0.16, 0.14);
  },
  coin() { this.tone(988, 988, 0.07, 'square', 0.05); this.tone(1319, 1319, 0.12, 'square', 0.05, 0.06); },
  buy() { this.tone(440, 660, 0.1, 'triangle', 0.12); },
  error() { this.tone(160, 110, 0.16, 'sawtooth', 0.07); },
  day() {
    this.tone(392, 392, 0.12, 'sine', 0.12);
    this.tone(523, 523, 0.12, 'sine', 0.12, 0.1);
    this.tone(659, 659, 0.22, 'sine', 0.12, 0.2);
  },
  rain() { this.patter(0.6, 0.05); },
  sprout() { this.tone(300, 620, 0.18, 'sine', 0.09); },
  gameover() {
    this.tone(523, 523, 0.15, 'triangle', 0.13);
    this.tone(392, 392, 0.15, 'triangle', 0.13, 0.14);
    this.tone(330, 330, 0.3, 'triangle', 0.13, 0.28);
  },
};
