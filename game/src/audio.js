// Lumen Harvest — every sound is synthesized in code with the Web Audio
// API. No audio files are shipped, so the game loads nothing over the
// network and nothing but its own code makes a noise.
window.Lumen = window.Lumen || {};

Lumen.SoundSynth = class SoundSynth {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  // The context is created on the first user gesture, never before: browsers
  // refuse audio that starts without one.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return true;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      return true;
    } catch (err) {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.32;
  }

  // One short oscillator note, optionally sliding to another pitch.
  tone(freq, dur, type, vol, slideTo, delay) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.context.currentTime + (delay || 0);
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.5, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  // A catch blips higher the longer the combo runs.
  catchOrb(combo) {
    const step = Math.min(combo, 16);
    const base = 440 * Math.pow(2, step / 12);
    this.tone(base, 0.09, 'sine', 0.5);
    this.tone(base * 2, 0.07, 'triangle', 0.18);
  }

  goldOrb(combo) {
    const base = 660 * Math.pow(2, Math.min(combo, 16) / 12);
    this.tone(base, 0.1, 'sine', 0.5);
    this.tone(base * 1.5, 0.12, 'sine', 0.35, null, 0.05);
    this.tone(base * 2, 0.14, 'triangle', 0.2, null, 0.1);
  }

  // A missed orb is a soft low thud, not a punishment sting.
  miss() {
    this.tone(180, 0.16, 'sine', 0.25, 90);
  }

  // A shard hit drops hard.
  hit() {
    this.tone(220, 0.28, 'sawtooth', 0.5, 55);
    this.tone(110, 0.3, 'square', 0.22, 40);
  }

  shieldBreak() {
    this.tone(880, 0.12, 'triangle', 0.4, 440);
    this.tone(1320, 0.18, 'sine', 0.25, 660, 0.06);
  }

  powerup() {
    this.tone(523, 0.1, 'sine', 0.45);
    this.tone(659, 0.1, 'sine', 0.45, null, 0.08);
    this.tone(784, 0.18, 'sine', 0.45, null, 0.16);
  }

  wave() {
    this.tone(330, 0.22, 'triangle', 0.35, 660);
  }

  surge() {
    this.tone(196, 0.16, 'sawtooth', 0.35, 392);
    this.tone(392, 0.2, 'sawtooth', 0.3, 784, 0.1);
  }

  start() {
    this.tone(392, 0.09, 'triangle', 0.4);
    this.tone(523, 0.09, 'triangle', 0.4, null, 0.08);
    this.tone(659, 0.16, 'triangle', 0.4, null, 0.16);
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => this.tone(freq, 0.34, 'triangle', 0.4, null, i * 0.17));
  }
};
