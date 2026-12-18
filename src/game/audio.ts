import type { FormId, SpeakerId } from './types';

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(this.ctx.destination);
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.28, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.4,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.3, filterFreq = 1200, delay = 0): void {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public dialOpen(): void {
    this.tone(360, 780, 0.12, 'triangle', 0.38, 0);
    this.tone(780, 1180, 0.14, 'sine', 0.32, 0.07);
    this.tone(180, 140, 0.08, 'square', 0.14, 0);
  }

  public dialTick(): void {
    this.tone(920, 620, 0.045, 'square', 0.18, 0);
    this.tone(1450, 1200, 0.035, 'sine', 0.14, 0.01);
  }

  public transform(): void {
    // Classic slam -> rising sci-fi power surge -> resonant chord
    this.noise(0.14, 0.45, 700, 0);
    this.tone(220, 65, 0.16, 'sawtooth', 0.42, 0);
    this.tone(280, 1320, 0.48, 'sawtooth', 0.25, 0.08);
    this.tone(420, 1760, 0.52, 'triangle', 0.32, 0.1);
    this.tone(523.25, 523.25, 0.42, 'sine', 0.28, 0.28);
    this.tone(659.25, 659.25, 0.42, 'sine', 0.24, 0.3);
    this.tone(783.99, 1046.5, 0.46, 'triangle', 0.26, 0.32);
  }

  public revert(): void {
    this.tone(740, 180, 0.36, 'sawtooth', 0.24, 0);
    this.tone(520, 120, 0.38, 'triangle', 0.28, 0.05);
  }

  public warningBeep(): void {
    this.tone(880, 880, 0.09, 'square', 0.2, 0);
    this.tone(660, 660, 0.09, 'square', 0.18, 0.13);
  }

  public recharged(): void {
    this.tone(520, 880, 0.12, 'sine', 0.28, 0);
    this.tone(880, 1320, 0.2, 'triangle', 0.3, 0.11);
  }

  public jump(tiny = false): void {
    const base = tiny ? 480 : 210;
    this.tone(base, base * 2.1, 0.14, 'triangle', 0.22);
  }

  public dash(): void {
    this.noise(0.18, 0.28, 1600);
    this.tone(420, 180, 0.15, 'sine', 0.18);
  }

  public attack(form: FormId): void {
    const jitter = 0.93 + Math.random() * 0.14;
    switch (form) {
      case 'heatblast':
        this.noise(0.2, 0.35, 950 * jitter);
        this.tone(520 * jitter, 160, 0.2, 'sawtooth', 0.22);
        break;
      case 'fourarms':
        this.noise(0.18, 0.5, 320 * jitter);
        this.tone(160 * jitter, 48, 0.22, 'sawtooth', 0.42);
        break;
      case 'xlr8':
        this.noise(0.12, 0.3, 2800 * jitter);
        this.tone(1200 * jitter, 380, 0.11, 'triangle', 0.22);
        break;
      case 'diamondhead':
        this.tone(1550 * jitter, 980, 0.14, 'triangle', 0.26);
        this.tone(2200 * jitter, 1600, 0.09, 'sine', 0.2, 0.02);
        break;
      case 'wildmutt':
        this.tone(260 * jitter, 110, 0.2, 'sawtooth', 0.32);
        this.noise(0.16, 0.32, 850);
        break;
      case 'greymatter':
        this.tone(1800 * jitter, 720, 0.1, 'square', 0.18);
        break;
      case 'upgrade':
        this.tone(1100 * jitter, 240, 0.18, 'sawtooth', 0.25);
        this.tone(1600 * jitter, 480, 0.16, 'sine', 0.2);
        break;
      case 'stinkfly':
        this.tone(360 * jitter, 140, 0.16, 'sine', 0.3);
        this.noise(0.14, 0.22, 650);
        break;
      case 'ripjaws':
        this.tone(300 * jitter, 90, 0.14, 'sawtooth', 0.36);
        this.noise(0.12, 0.36, 1100);
        break;
      case 'ghostfreak':
        this.tone(680 * jitter, 290, 0.24, 'sine', 0.26);
        this.tone(1020 * jitter, 440, 0.22, 'triangle', 0.16);
        break;
      default:
        this.tone(540 * jitter, 320, 0.09, 'triangle', 0.18);
    }
  }

  public special(form: FormId): void {
    this.noise(0.38, 0.45, form === 'fourarms' ? 280 : 1250);
    this.tone(form === 'greymatter' ? 1400 : 280, form === 'greymatter' ? 2200 : 62, 0.42, 'sawtooth', 0.35);
    this.tone(620, 1240, 0.35, 'triangle', 0.24, 0.05);
  }

  public hit(heavy = false): void {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.42 : 0.24, heavy ? 420 : 1100);
    this.tone(heavy ? 180 : 320, 65, heavy ? 0.16 : 0.09, 'square', heavy ? 0.28 : 0.16);
  }

  public explosion(big = false): void {
    this.noise(big ? 0.65 : 0.35, big ? 0.6 : 0.42, big ? 260 : 520);
    this.tone(big ? 130 : 190, 34, big ? 0.65 : 0.36, 'sawtooth', big ? 0.45 : 0.32);
  }

  public playerHurt(): void {
    this.tone(240, 95, 0.22, 'sawtooth', 0.34);
    this.noise(0.14, 0.3, 600);
  }

  public pickup(): void {
    this.tone(660, 990, 0.1, 'sine', 0.26, 0);
    this.tone(990, 1320, 0.16, 'triangle', 0.28, 0.08);
  }

  public droneShot(): void {
    this.tone(760, 260, 0.14, 'square', 0.12);
  }

  public voiceBlip(speaker: SpeakerId): void {
    const map: Record<SpeakerId, number> = {
      ben: 480,
      gwen: 590,
      max: 240,
      omnitrix: 880,
      drone: 170,
    };
    const f = map[speaker] * (0.94 + Math.random() * 0.12);
    this.tone(f, f * 1.06, 0.055, speaker === 'drone' ? 'sawtooth' : 'triangle', 0.13);
  }

  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.34, 'triangle', 0.28, i * 0.12);
      this.tone(n * 0.5, n * 0.5, 0.38, 'sine', 0.2, i * 0.12);
    });
  }
}

export const gameAudio = new GameAudio();
