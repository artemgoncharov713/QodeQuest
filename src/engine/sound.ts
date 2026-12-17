class SoundFX {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(next: boolean) {
    this.enabled = next;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, durationSec: number, type: OscillatorType, gainPeak = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public step() {
    this.playTone(340, 0.06, 'sine', 0.035);
  }

  public turn() {
    this.playTone(420, 0.05, 'triangle', 0.03);
  }

  public collect() {
    this.playTone(587.33, 0.1, 'sine', 0.06, 0);
    this.playTone(880, 0.14, 'sine', 0.06, 0.06);
  }

  public error() {
    this.playTone(190, 0.14, 'sawtooth', 0.04, 0);
    this.playTone(145, 0.18, 'sawtooth', 0.04, 0.1);
  }

  public victory() {
    this.playTone(523.25, 0.12, 'triangle', 0.06, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.06, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.07, 0.18);
  }
}

export const soundFX = new SoundFX();
