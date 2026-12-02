// Velocity Verge: synthesized sound, WebAudio only, no audio files.
// Engine hum follows speed, plus skid, chimes, thuds and a fanfare.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.skidGain = null;
    this.enabled = true;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      // Engine: two detuned saws through a lowpass.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'square';
      this.engineOsc2.frequency.value = 28;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      this.engineOsc2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.engineOsc2.start();
      // Skid: looped noise through a bandpass.
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 0.8;
      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0;
      noise.connect(bp);
      bp.connect(this.skidGain);
      this.skidGain.connect(this.ctx.destination);
      noise.start();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  setEngine(speed01, drifting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const f = 52 + speed01 * 175;
    this.engineOsc.frequency.setTargetAtTime(f, t, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(f * 0.5, t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.05 + speed01 * 0.075, t, 0.1);
    this.skidGain.gain.setTargetAtTime(drifting ? 0.10 : 0, t, 0.08);
  }

  silence() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, t, 0.1);
    this.skidGain.gain.setTargetAtTime(0, t, 0.1);
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator();
      o.type = type || 'sine';
      o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch {
      // Sound is garnish; never break the game.
    }
  }

  countBeep(final) {
    this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.16);
  }

  chime() {
    this.tone(660, 0.12, 'sine', 0.2);
    this.tone(990, 0.2, 'sine', 0.2, 0.09);
  }

  thud() {
    this.tone(90, 0.22, 'triangle', 0.3);
    this.tone(55, 0.3, 'sine', 0.25, 0.02);
  }

  fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.32, 'triangle', 0.2, i * 0.13));
  }

  // Short two-note jingle when a new best lap is set.
  lapJingle() {
    this.tone(784, 0.14, 'sine', 0.2);
    this.tone(1175, 0.24, 'sine', 0.2, 0.12);
  }
}
