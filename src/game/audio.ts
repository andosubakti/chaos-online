// 100% procedural Web Audio API sound effects (zero external audio files)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public playAttack(faction: 'iron' | 'terra' | 'astral', heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.93 + Math.random() * 0.14;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (faction === 'iron') {
      osc.type = heavy ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime((heavy ? 240 : 420) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + (heavy ? 0.26 : 0.12));
      gain.gain.setValueAtTime(heavy ? 0.14 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.13));
      osc.start(now);
      osc.stop(now + (heavy ? 0.29 : 0.14));
    } else if (faction === 'terra') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((heavy ? 180 : 300) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + (heavy ? 0.22 : 0.11));
      gain.gain.setValueAtTime(heavy ? 0.15 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.12));
      osc.start(now);
      osc.stop(now + (heavy ? 0.25 : 0.13));
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime((heavy ? 540 : 720) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 160 : 280, now + (heavy ? 0.28 : 0.14));
      gain.gain.setValueAtTime(heavy ? 0.13 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.3 : 0.15));
      osc.start(now);
      osc.stop(now + (heavy ? 0.31 : 0.16));
    }
  }

  public playHit(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 140 : 200, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.18 : 0.09));
    gain.gain.setValueAtTime(heavy ? 0.14 : 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.2 : 0.1));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.21 : 0.11));
  }

  public playMineChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 990, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.07, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.2);
    });
  }

  public playSkillActivate(kind: 'siege' | 'mech' | 'guardian' | 'buff'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'siege' || kind === 'mech') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.linearRampToValueAtTime(260, now + 0.25);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.28);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.33);
    }
  }

  public playUpgradeResult(success: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = success ? [440, 554, 659, 880] : [220, 175, 130];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = success ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      gain.gain.setValueAtTime(0.09, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.24);
    });
  }

  public playWarHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(146.8, now + 0.5);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.86);
  }
}

export const soundEngine = new SoundEngine();
