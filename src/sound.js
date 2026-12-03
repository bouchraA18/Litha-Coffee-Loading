/**
 * Lightweight zero-dependency Web Audio API sound engine for Litha Coffee Loader.
 * Disabled by default (`sound: false`). Synthesizes a gentle espresso extraction
 * hiss while pouring and a warm two-note ready chime on completion.
 */
export class CoffeeSoundEngine {
  constructor() {
    this._ctx = null;
    this._pourNodes = null;
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this._ctx) {
      this._ctx = new AudioCtx();
    }
    if (this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
    return this._ctx;
  }

  /**
   * Start subtle filtered-noise espresso extraction sound.
   */
  startPouring() {
    if (this._pourNodes) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 0.35);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this._pourNodes = { source, gain };
    } catch {
      // Ignore autoplay or Web Audio restrictions gracefully
    }
  }

  /**
   * Stop the pouring ambiance smoothly.
   */
  stopPouring() {
    if (!this._pourNodes || !this._ctx) return;
    try {
      const { source, gain } = this._pourNodes;
      const now = this._ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      source.stop(now + 0.2);
    } catch {
      // Ignore already-stopped node
    }
    this._pourNodes = null;
  }

  /**
   * Play a gentle warm two-note chime when the coffee is ready.
   */
  playReadyChime() {
    this.stopPouring();
    const ctx = this._ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [587.33, 880.0]; // D5 -> A5 warm interval
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;

        const t0 = now + idx * 0.14;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.07, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.6);
      });
    } catch {
      // Ignore Web Audio restrictions gracefully
    }
  }

  dispose() {
    this.stopPouring();
    if (this._ctx && typeof this._ctx.close === 'function') {
      this._ctx.close().catch(() => {});
    }
    this._ctx = null;
  }
}
