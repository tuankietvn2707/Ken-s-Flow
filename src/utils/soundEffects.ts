import { haptics } from './haptics';

export type SoundEventKey = 'click' | 'success' | 'quizComplete' | 'correct' | 'wrong' | 'delete' | 'tab';

export interface SoundConfig {
  enabled: boolean;
  volume: number; // 0 to 1
  customSounds: Partial<Record<SoundEventKey, string>>; // eventKey -> base64 or audio URL
}

const STORAGE_KEY = 'tutorflow_sound_config_v1';

class SoundEffectsManager {
  private config: SoundConfig = {
    enabled: true,
    volume: 0.8,
    customSounds: {},
  };
  private ctx: AudioContext | null = null;
  private audioCache: Map<string, HTMLAudioElement> = new Map();

  constructor() {
    this.loadConfig();
  }

  private loadConfig() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = {
          enabled: parsed.enabled ?? true,
          volume: typeof parsed.volume === 'number' ? parsed.volume : 0.8,
          customSounds: parsed.customSounds || {},
        };
      } else {
        // Fallback check legacy key
        const legacyEnabled = localStorage.getItem('sound_enabled');
        if (legacyEnabled !== null) {
          this.config.enabled = legacyEnabled !== 'false';
        }
      }
    } catch (e) {
      console.warn('LocalStorage not available for sound settings', e);
    }
  }

  public saveConfig(newConfig: Partial<SoundConfig>) {
    this.config = {
      ...this.config,
      ...newConfig,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
    } catch (e) {
      console.error('Failed to save sound config', e);
    }
    // Clear audio cache to force re-creation with new data URLs
    this.audioCache.clear();
  }

  public getConfig(): SoundConfig {
    return { ...this.config };
  }

  public isEnabled(): boolean {
    return this.config.enabled;
  }

  public setEnabled(enabled: boolean) {
    this.saveConfig({ enabled });
  }

  public setVolume(volume: number) {
    this.saveConfig({ volume: Math.max(0, Math.min(1, volume)) });
  }

  public setCustomSound(eventKey: SoundEventKey, dataUrl: string | null) {
    const updated = { ...this.config.customSounds };
    if (dataUrl) {
      updated[eventKey] = dataUrl;
    } else {
      delete updated[eventKey];
    }
    this.saveConfig({ customSounds: updated });
  }

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private playCustomAudio(dataUrl: string): boolean {
    try {
      let audio = this.audioCache.get(dataUrl);
      if (!audio) {
        audio = new Audio(dataUrl);
        this.audioCache.set(dataUrl, audio);
      } else {
        audio.currentTime = 0;
      }
      audio.volume = this.config.volume;
      audio.play().catch((err) => {
        console.warn('Custom audio play blocked or failed:', err);
      });
      return true;
    } catch (e) {
      console.error('Error playing custom audio:', e);
      return false;
    }
  }

  public previewAudioDataUrl(dataUrl: string, volume: number = this.config.volume) {
    try {
      const audio = new Audio(dataUrl);
      audio.volume = volume;
      audio.play().catch((err) => console.warn('Preview audio failed:', err));
      return audio;
    } catch (e) {
      console.error('Failed to preview audio', e);
      return null;
    }
  }

  // --- SOUND EFFECTS PLAYERS ---

  public playClick() {
    haptics.impactLight();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['click'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08);

      const vol = 0.05 * this.config.volume;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {
      // Ignore
    }
  }

  public playTab() {
    haptics.selectionChanged();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['tab'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(840, ctx.currentTime + 0.09);

      const vol = 0.04 * this.config.volume;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch (e) {
      // Ignore
    }
  }

  public playOpen() {
    this.playTab();
  }

  public playSuccess() {
    haptics.notificationSuccess();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['success'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const vol = 0.05 * this.config.volume;

      // Note 1
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(523.25, now); // C5
      gain1.gain.setValueAtTime(vol, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.start(now);
      osc1.stop(now + 0.15);

      // Note 2
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5
      gain2.gain.setValueAtTime(vol, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.25);

      // Note 3
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(783.99, now + 0.16); // G5
      gain3.gain.setValueAtTime(vol, now + 0.16);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc3.start(now + 0.16);
      osc3.stop(now + 0.35);
    } catch (e) {
      // Ignore
    }
  }

  public playCorrect() {
    haptics.notificationSuccess();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['correct'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const vol = 0.06 * this.config.volume;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      gain1.gain.setValueAtTime(vol, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.start(now);
      osc1.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.1); // A5
      gain2.gain.setValueAtTime(vol, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.3);
    } catch (e) {
      // Ignore
    }
  }

  public playWrong() {
    haptics.notificationError();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['wrong'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const vol = 0.06 * this.config.volume;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.25);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      // Ignore
    }
  }

  public playError() {
    this.playWrong();
  }

  public playQuizComplete() {
    haptics.notificationSuccess();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['quizComplete'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const vol = 0.07 * this.config.volume;

      // Fanfare sequence: C5 -> E5 -> G5 -> C6
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
        const noteTime = now + idx * 0.12;
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(vol, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.3);

        osc.start(noteTime);
        osc.stop(noteTime + 0.3);
      });
    } catch (e) {
      // Ignore
    }
  }

  public playDelete() {
    haptics.notificationWarning();
    if (!this.config.enabled) return;

    const custom = this.config.customSounds['delete'];
    if (custom && this.playCustomAudio(custom)) return;

    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const vol = 0.06 * this.config.volume;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.linearRampToValueAtTime(200, now + 0.2);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      // Ignore
    }
  }
}

export const soundEffects = new SoundEffectsManager();
