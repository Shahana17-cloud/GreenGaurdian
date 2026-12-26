/**
 * Web Audio API based Emergency Siren & Audio Cue Synthesizer
 * Fully client-side, zero external assets, works offline on Android mobile browsers & Capacitor.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sirenOscillator: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenModulator: OscillatorNode | null = null;
  private isSirenActive = false;

  private initContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Start high-penetration oscillating emergency alert siren
   */
  public startSiren(volume = 0.85): void {
    if (this.isSirenActive) return;

    try {
      const ctx = this.initContext();
      this.isSirenActive = true;

      // Carrier wave
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Siren tone modulation
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, ctx.currentTime);

      // Modulator cycles between 650Hz and 1200Hz at ~1.8Hz rate
      mod.type = 'sine';
      mod.frequency.setValueAtTime(1.8, ctx.currentTime);
      modGain.gain.setValueAtTime(350, ctx.currentTime);

      mod.connect(osc.frequency);

      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.min(volume, 1.0), ctx.currentTime + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);

      mod.start();
      osc.start();

      this.sirenOscillator = osc;
      this.sirenGain = gain;
      this.sirenModulator = mod;
    } catch (e) {
      console.warn('Unable to start emergency siren:', e);
    }
  }

  /**
   * Stop the siren smoothly
   */
  public stopSiren(): void {
    if (!this.isSirenActive) return;
    this.isSirenActive = false;

    try {
      if (this.sirenGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.sirenGain.gain.cancelScheduledValues(now);
        this.sirenGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        setTimeout(() => {
          try {
            this.sirenOscillator?.stop();
            this.sirenModulator?.stop();
            this.sirenOscillator?.disconnect();
            this.sirenModulator?.disconnect();
            this.sirenGain?.disconnect();
          } catch {
            // Ignore teardown errors
          }
          this.sirenOscillator = null;
          this.sirenModulator = null;
          this.sirenGain = null;
        }, 220);
      }
    } catch {
      this.sirenOscillator = null;
      this.sirenModulator = null;
      this.sirenGain = null;
    }
  }

  /**
   * Play single alert beep (e.g. for countdown or button confirm)
   */
  public playBeep(freq = 880, durationMs = 150, type: OscillatorType = 'sine'): void {
    try {
      const ctx = this.initContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch (e) {
      console.warn('Failed to play beep cue:', e);
    }
  }

  public get isPlaying(): boolean {
    return this.isSirenActive;
  }
}

export const soundEngine = new SoundEngine();
