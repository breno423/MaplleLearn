export type SoundName =
  | 'hover'
  | 'click'
  | 'selectMode'
  | 'openProfile'
  | 'createRoom'
  | 'joinRoom'
  | 'ready'
  | 'matchStart'
  | 'selectLanguage'
  | 'hint'
  | 'submit'
  | 'roundWin'
  | 'roundNeutral'
  | 'roundTimeout'
  | 'success'
  | 'error';

const STORAGE_KEY = 'maplle_sound_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastHoverAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem(STORAGE_KEY) === 'true';

      const unlock = () => {
        this.ensureContext(true);
      };

      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  private ensureContext(allowCreate = false): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx && allowCreate) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended' && allowCreate) {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    }
    if (!value) {
      this.ensureContext(true);
      this.play('click');
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private tone(
    ctx: AudioContext,
    options: {
      freq: number;
      endFreq?: number;
      type?: OscillatorType;
      startTime?: number;
      duration: number;
      gain: number;
    }
  ) {
    const now = ctx.currentTime + (options.startTime ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(options.freq, now);

    if (options.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        options.endFreq,
        now + options.duration
      );
    }

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(options.gain, now + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + options.duration + 0.02);
  }

  public play(name: SoundName): void {
    if (this.muted) return;

    // No hover antes do primeiro clique, só toca se o AudioContext já estiver ativo
    const isHover = name === 'hover';
    const ctx = this.ensureContext(!isHover);
    if (!ctx || ctx.state !== 'running') return;

    if (isHover) {
      const now = performance.now();
      if (now - this.lastHoverAt < 65) return;
      this.lastHoverAt = now;
    }

    switch (name) {
      case 'hover':
        this.tone(ctx, {
          freq: 740,
          endFreq: 880,
          type: 'sine',
          duration: 0.055,
          gain: 0.028,
        });
        break;

      case 'click':
        this.tone(ctx, {
          freq: 520,
          endFreq: 390,
          type: 'triangle',
          duration: 0.07,
          gain: 0.055,
        });
        break;

      case 'selectMode':
        this.tone(ctx, {
          freq: 587.33, // D5
          type: 'sine',
          duration: 0.14,
          gain: 0.07,
        });
        this.tone(ctx, {
          freq: 880, // A5
          type: 'triangle',
          startTime: 0.06,
          duration: 0.22,
          gain: 0.065,
        });
        break;

      case 'openProfile':
        this.tone(ctx, {
          freq: 440,
          endFreq: 660,
          type: 'sine',
          duration: 0.13,
          gain: 0.05,
        });
        break;

      case 'createRoom':
        // Acorde ascendente suave de abertura de sala
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.tone(ctx, {
            freq,
            type: 'sine',
            startTime: i * 0.055,
            duration: 0.28,
            gain: 0.055,
          });
        });
        break;

      case 'joinRoom':
        [440, 554.37, 659.25].forEach((freq, i) => {
          this.tone(ctx, {
            freq,
            type: 'triangle',
            startTime: i * 0.055,
            duration: 0.24,
            gain: 0.055,
          });
        });
        break;

      case 'ready':
        this.tone(ctx, {
          freq: 659.25,
          type: 'sine',
          duration: 0.12,
          gain: 0.06,
        });
        this.tone(ctx, {
          freq: 880,
          type: 'sine',
          startTime: 0.07,
          duration: 0.18,
          gain: 0.06,
        });
        break;

      case 'matchStart':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.tone(ctx, {
            freq,
            type: 'triangle',
            startTime: i * 0.07,
            duration: 0.34,
            gain: 0.07,
          });
        });
        break;

      case 'selectLanguage':
        this.tone(ctx, {
          freq: 622.25,
          type: 'sine',
          duration: 0.11,
          gain: 0.055,
        });
        this.tone(ctx, {
          freq: 783.99,
          type: 'sine',
          startTime: 0.05,
          duration: 0.16,
          gain: 0.055,
        });
        break;

      case 'hint':
        // Arpejo místico da bola de cristal do Maplle
        [783.99, 987.77, 1174.66, 1567.98].forEach((freq, i) => {
          this.tone(ctx, {
            freq,
            type: 'sine',
            startTime: i * 0.045,
            duration: 0.25,
            gain: 0.045,
          });
        });
        break;

      case 'submit':
        this.tone(ctx, {
          freq: 460,
          endFreq: 760,
          type: 'sine',
          duration: 0.16,
          gain: 0.06,
        });
        break;

      case 'roundWin':
        [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
          this.tone(ctx, {
            freq,
            type: 'triangle',
            startTime: i * 0.065,
            duration: 0.32,
            gain: 0.065,
          });
        });
        break;

      case 'roundNeutral':
        this.tone(ctx, {
          freq: 523.25,
          type: 'sine',
          duration: 0.18,
          gain: 0.055,
        });
        this.tone(ctx, {
          freq: 587.33,
          type: 'sine',
          startTime: 0.09,
          duration: 0.24,
          gain: 0.055,
        });
        break;

      case 'roundTimeout':
        this.tone(ctx, {
          freq: 330,
          endFreq: 246.94,
          type: 'triangle',
          duration: 0.22,
          gain: 0.065,
        });
        this.tone(ctx, {
          freq: 246.94,
          endFreq: 196,
          type: 'triangle',
          startTime: 0.16,
          duration: 0.28,
          gain: 0.065,
        });
        break;

      case 'success':
        this.tone(ctx, {
          freq: 659.25,
          type: 'sine',
          duration: 0.13,
          gain: 0.06,
        });
        this.tone(ctx, {
          freq: 987.77,
          type: 'sine',
          startTime: 0.065,
          duration: 0.22,
          gain: 0.06,
        });
        break;

      case 'error':
        this.tone(ctx, {
          freq: 260,
          endFreq: 210,
          type: 'triangle',
          duration: 0.18,
          gain: 0.06,
        });
        break;
    }
  }
}

export const soundEffects = new SoundEngine();