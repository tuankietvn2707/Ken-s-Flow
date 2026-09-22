// Christmas Web Audio Synthesizer & Music Player
// Ultra-lightweight: Synthesizes rich, polyphonic cozy music boxes using Web Audio API (0 kB network download!)
// Features multi-voice harmony, warm mechanical tine pluck synthesis, and spatial acoustic reverberation.
// Or plays custom audio uploaded by user.

export type BuiltInTrackId = 'jingle-bells' | 'we-wish-you' | 'silent-night';

export interface NoteVoice {
  p: string;         // Pitch, e.g. "C4", "E4", "G3", "F#4", "REST"
  d?: number;        // Individual note ring duration in beats
  v?: number;        // Velocity / volume (0.1 to 1.0)
  type?: 'melody' | 'harmony' | 'bass' | 'sparkle';
}

export interface ScoreStep {
  d: number;         // Step duration in beats before next event
  notes: (string | NoteVoice)[]; // Pitches or voices struck simultaneously
}

// Frequency map for standard musical notes (C2 to G6 including accidentals)
const NOTE_FREQS: Record<string, number> = {
  // Octave 2 & 3 (Bass register)
  'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00, 'B2': 123.47,
  'C3': 130.81, 'C#3': 138.59, 'Db3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'Eb3': 155.56,
  'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'Gb3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'Ab3': 207.65,
  'A3': 220.00, 'A#3': 233.08, 'Bb3': 233.08, 'B3': 246.94,

  // Octave 4 (Mid register & lower melody)
  'C4': 261.63, 'C#4': 277.18, 'Db4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'Eb4': 311.13,
  'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'Gb4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'Ab4': 415.30,
  'A4': 440.00, 'A#4': 466.16, 'Bb4': 466.16, 'B4': 493.88,

  // Octave 5 (High chime & primary melody)
  'C5': 523.25, 'C#5': 554.37, 'Db5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'Eb5': 622.25,
  'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'Gb5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'Ab5': 830.61,
  'A5': 880.00, 'A#5': 932.33, 'Bb5': 932.33, 'B5': 987.77,

  // Octave 6 (Sparkling celesta harmonics)
  'C6': 1046.50, 'D6': 1174.66, 'E6': 1318.51, 'G6': 1567.98,
  'REST': 0
};

// ============================================================================
// 1. JINGLE BELLS (Full Polyphonic Arrangement: Verse + Chorus + Bridge)
// ============================================================================
const JINGLE_BELLS_SCORE: ScoreStep[] = [
  // --- VERSE: "Dashing through the snow, in a one-horse open sleigh" ---
  { d: 1, notes: ['D4', { p: 'G3', v: 0.45 }] },
  { d: 1, notes: ['B4'] },
  { d: 1, notes: ['A4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['G4'] },
  { d: 2, notes: ['D4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['D4'] },
  { d: 1, notes: ['D4', { p: 'D4', v: 0.35 }] },

  { d: 1, notes: ['D4', { p: 'G3', v: 0.45 }] },
  { d: 1, notes: ['B4'] },
  { d: 1, notes: ['A4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['G4'] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'G3', v: 0.35 }] },
  { d: 1, notes: ['E4'] },

  // --- "O'er the fields we go, laughing all the way" ---
  { d: 1, notes: ['E4', { p: 'C3', v: 0.45 }] },
  { d: 1, notes: ['C5'] },
  { d: 1, notes: ['B4', { p: 'E4', v: 0.35 }] },
  { d: 1, notes: ['A4'] },
  { d: 3, notes: ['F#4', { p: 'D3', v: 0.55 }, { p: 'A3', v: 0.35 }] },
  { d: 1, notes: ['D5'] },

  { d: 1, notes: ['D5', { p: 'D3', v: 0.45 }] },
  { d: 1, notes: ['C5'] },
  { d: 1, notes: ['A4', { p: 'F#4', v: 0.35 }] },
  { d: 1, notes: ['F#4'] },
  { d: 3, notes: ['G4', { p: 'G3', v: 0.55 }, { p: 'B3', v: 0.4 }] },
  { d: 1, notes: ['D4'] },

  // --- "Bells on bobtail ring, making spirits bright" ---
  { d: 1, notes: ['D4', { p: 'G3', v: 0.45 }] },
  { d: 1, notes: ['B4'] },
  { d: 1, notes: ['A4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['G4'] },
  { d: 2, notes: ['D4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['D4'] },
  { d: 1, notes: ['D4'] },

  { d: 1, notes: ['D4', { p: 'G3', v: 0.45 }] },
  { d: 1, notes: ['B4'] },
  { d: 1, notes: ['A4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['G4'] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'G3', v: 0.35 }] },
  { d: 1, notes: ['E4'] },

  // --- "What fun it is to ride and sing a sleighing song tonight!" ---
  { d: 1, notes: ['E4', { p: 'C3', v: 0.45 }] },
  { d: 1, notes: ['C5'] },
  { d: 1, notes: ['B4'] },
  { d: 1, notes: ['A4'] },
  { d: 1, notes: ['D5', { p: 'D3', v: 0.5 }] },
  { d: 1, notes: ['D5'] },
  { d: 1, notes: ['D5'] },
  { d: 0.5, notes: ['E5'] },
  { d: 0.5, notes: ['D5'] },
  { d: 1, notes: ['C5', { p: 'F#4', v: 0.35 }] },
  { d: 1, notes: ['A4'] },
  { d: 2, notes: ['G4', { p: 'G3', v: 0.55 }, { p: 'B3', v: 0.4 }] },
  { d: 2, notes: ['D5', { p: 'G3', v: 0.35 }] },

  // --- CHORUS PART 1: "Jingle bells, jingle bells, jingle all the way" ---
  { d: 1, notes: ['E4', { p: 'C3', v: 0.55 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 2, notes: ['E4', { p: 'C4', v: 0.4 }] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.55 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 2, notes: ['E4', { p: 'C4', v: 0.4 }] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.5 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 1.5, notes: ['C4', { p: 'G3', v: 0.4 }] },
  { d: 0.5, notes: ['D4'] },
  { d: 3.5, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'G3', v: 0.4 }, { p: 'C4', v: 0.3 }] },
  { d: 0.5, notes: [{ p: 'G4', v: 0.3 }] },

  // --- "Oh what fun it is to ride in a one-horse open sleigh" ---
  { d: 1, notes: ['F4', { p: 'F3', v: 0.55 }] },
  { d: 1, notes: ['F4', { p: 'A3', v: 0.35 }] },
  { d: 1.5, notes: ['F4', { p: 'C4', v: 0.4 }] },
  { d: 0.5, notes: ['F4'] },
  { d: 1, notes: ['F4', { p: 'F3', v: 0.45 }] },
  { d: 1, notes: ['E4', { p: 'C4', v: 0.35 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 0.5, notes: ['E4'] },
  { d: 0.5, notes: ['E4'] },

  { d: 1, notes: ['E4', { p: 'G3', v: 0.45 }] },
  { d: 1, notes: ['D4', { p: 'B3', v: 0.35 }] },
  { d: 1, notes: ['D4', { p: 'G3', v: 0.4 }] },
  { d: 1, notes: ['E4'] },
  { d: 2, notes: ['D4', { p: 'G3', v: 0.5 }, { p: 'B3', v: 0.35 }] },
  { d: 2, notes: ['G4', { p: 'D3', v: 0.45 }] },

  // --- CHORUS PART 2: "Jingle bells, jingle bells, jingle all the way" ---
  { d: 1, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'C5', v: 0.3 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 2, notes: ['E4', { p: 'C4', v: 0.4 }] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'C5', v: 0.3 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 2, notes: ['E4', { p: 'C4', v: 0.4 }] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.5 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 1.5, notes: ['C4', { p: 'G3', v: 0.4 }] },
  { d: 0.5, notes: ['D4'] },
  { d: 3.5, notes: ['E4', { p: 'C3', v: 0.55 }, { p: 'G3', v: 0.4 }] },
  { d: 0.5, notes: [{ p: 'G4', v: 0.3 }] },

  // --- "Oh what fun it is to ride in a one-horse open sleigh!" (Grand Resolution) ---
  { d: 1, notes: ['F4', { p: 'F3', v: 0.55 }] },
  { d: 1, notes: ['F4', { p: 'A3', v: 0.35 }] },
  { d: 1.5, notes: ['F4', { p: 'C4', v: 0.4 }] },
  { d: 0.5, notes: ['F4'] },
  { d: 1, notes: ['F4', { p: 'F3', v: 0.45 }] },
  { d: 1, notes: ['E4', { p: 'C4', v: 0.35 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },
  { d: 0.5, notes: ['E4'] },
  { d: 0.5, notes: ['E4'] },

  { d: 1, notes: ['G4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['G4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['F4', { p: 'B3', v: 0.35 }] },
  { d: 1, notes: ['D4', { p: 'G3', v: 0.4 }] },
  { d: 3, notes: ['C4', { p: 'C3', v: 0.6 }, { p: 'G3', v: 0.45 }, { p: 'E4', v: 0.4 }, { p: 'C5', v: 0.5 }] },
  { d: 2, notes: ['REST'] }
];

// ============================================================================
// 2. WE WISH YOU A MERRY CHRISTMAS (Polyphonic 3/4 Waltz Arrangement)
// ============================================================================
const WE_WISH_YOU_SCORE: ScoreStep[] = [
  // --- STANZA 1: "We wish you a Merry Christmas" ---
  { d: 1, notes: ['D4'] },
  { d: 1, notes: ['G4', { p: 'G3', v: 0.5 }] },
  { d: 0.5, notes: ['G4', { p: 'B3', v: 0.3 }] },
  { d: 0.5, notes: ['A4'] },
  { d: 0.5, notes: ['G4', { p: 'D4', v: 0.3 }] },
  { d: 0.5, notes: ['F#4'] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.55 }] },
  { d: 1, notes: ['C4', { p: 'G3', v: 0.35 }] },
  { d: 1, notes: ['E4', { p: 'C4', v: 0.35 }] },

  { d: 1, notes: ['A4', { p: 'A3', v: 0.5 }] },
  { d: 0.5, notes: ['A4', { p: 'C#4', v: 0.3 }] },
  { d: 0.5, notes: ['B4'] },
  { d: 0.5, notes: ['A4', { p: 'E4', v: 0.3 }] },
  { d: 0.5, notes: ['G4'] },

  { d: 1, notes: ['F#4', { p: 'D3', v: 0.55 }] },
  { d: 1, notes: ['D4', { p: 'A3', v: 0.35 }] },
  { d: 1, notes: ['D4', { p: 'F#4', v: 0.35 }] },

  { d: 1, notes: ['B4', { p: 'G3', v: 0.5 }] },
  { d: 0.5, notes: ['B4', { p: 'D4', v: 0.3 }] },
  { d: 0.5, notes: ['C5'] },
  { d: 0.5, notes: ['B4', { p: 'G4', v: 0.3 }] },
  { d: 0.5, notes: ['A4'] },

  { d: 1, notes: ['G4', { p: 'E3', v: 0.5 }] },
  { d: 1, notes: ['E4', { p: 'B3', v: 0.35 }] },
  { d: 0.5, notes: ['D4', { p: 'G3', v: 0.35 }] },
  { d: 0.5, notes: ['D4'] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.5 }] },
  { d: 1, notes: ['A4', { p: 'D3', v: 0.45 }] },
  { d: 1, notes: ['F#4', { p: 'C4', v: 0.35 }] },
  { d: 2, notes: ['G4', { p: 'G3', v: 0.6 }, { p: 'B3', v: 0.4 }, { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['D4', { p: 'G3', v: 0.35 }] },

  // --- STANZA 2: "Good tidings we bring to you and your kin" ---
  { d: 1, notes: ['G4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['G4', { p: 'B3', v: 0.35 }] },
  { d: 1, notes: ['G4', { p: 'D4', v: 0.35 }] },

  { d: 2, notes: ['F#4', { p: 'D3', v: 0.5 }, { p: 'A3', v: 0.35 }] },
  { d: 1, notes: ['F#4'] },

  { d: 1, notes: ['G4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['F#4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['E4'] },

  { d: 2, notes: ['D4', { p: 'B3', v: 0.45 }, { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['A4', { p: 'D3', v: 0.4 }] },

  // --- "Good tidings for Christmas and a Happy New Year" ---
  { d: 1, notes: ['B4', { p: 'G3', v: 0.5 }] },
  { d: 1, notes: ['A4', { p: 'D4', v: 0.35 }] },
  { d: 1, notes: ['G4'] },

  { d: 1.5, notes: ['D5', { p: 'B3', v: 0.45 }, { p: 'G3', v: 0.5 }] },
  { d: 0.5, notes: ['D4'] },
  { d: 1, notes: ['D4', { p: 'F#4', v: 0.3 }] },

  { d: 1, notes: ['E4', { p: 'C3', v: 0.5 }] },
  { d: 1, notes: ['A4', { p: 'D3', v: 0.45 }] },
  { d: 1, notes: ['F#4', { p: 'C4', v: 0.35 }] },

  { d: 2.5, notes: ['G4', { p: 'G3', v: 0.6 }, { p: 'B3', v: 0.45 }, { p: 'D4', v: 0.35 }, { p: 'G4', v: 0.4 }] },
  { d: 1.5, notes: ['REST'] }
];

// ============================================================================
// 3. SILENT NIGHT (Đêm Thánh Vô Cùng - Extended Seraphic Lullaby Arrangement)
// ============================================================================
const SILENT_NIGHT_SCORE: ScoreStep[] = [
  // --- VERSE 1: "Silent night, holy night" ---
  { d: 1.5, notes: ['G4', { p: 'C3', v: 0.55 }] },
  { d: 0.5, notes: ['A4', { p: 'G3', v: 0.3 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.5 }, { p: 'G3', v: 0.35 }, { p: 'C4', v: 0.3 }] },

  { d: 1.5, notes: ['G4', { p: 'C3', v: 0.55 }] },
  { d: 0.5, notes: ['A4', { p: 'G3', v: 0.3 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.5 }, { p: 'G3', v: 0.35 }, { p: 'C4', v: 0.3 }] },

  // --- "All is calm, all is bright" ---
  { d: 2, notes: ['D5', { p: 'G3', v: 0.55 }] },
  { d: 1, notes: ['D5', { p: 'F4', v: 0.35 }] },
  { d: 3, notes: ['B4', { p: 'G3', v: 0.5 }, { p: 'D4', v: 0.35 }] },

  { d: 2, notes: ['C5', { p: 'C3', v: 0.55 }] },
  { d: 1, notes: ['C5', { p: 'E4', v: 0.35 }] },
  { d: 3, notes: ['G4', { p: 'C3', v: 0.5 }, { p: 'G3', v: 0.35 }, { p: 'E4', v: 0.3 }] },

  // --- "Round yon Virgin Mother and Child" ---
  { d: 2, notes: ['A4', { p: 'F3', v: 0.55 }] },
  { d: 1, notes: ['A4', { p: 'C4', v: 0.35 }] },
  { d: 1.5, notes: ['C5', { p: 'F4', v: 0.4 }] },
  { d: 0.5, notes: ['B4'] },
  { d: 1, notes: ['A4'] },

  { d: 1.5, notes: ['G4', { p: 'C3', v: 0.55 }] },
  { d: 0.5, notes: ['A4', { p: 'G3', v: 0.3 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.5 }, { p: 'G3', v: 0.35 }] },

  // --- "Holy Infant so tender and mild" ---
  { d: 2, notes: ['A4', { p: 'F3', v: 0.55 }] },
  { d: 1, notes: ['A4', { p: 'C4', v: 0.35 }] },
  { d: 1.5, notes: ['C5', { p: 'F4', v: 0.4 }] },
  { d: 0.5, notes: ['B4'] },
  { d: 1, notes: ['A4'] },

  { d: 1.5, notes: ['G4', { p: 'C3', v: 0.55 }] },
  { d: 0.5, notes: ['A4', { p: 'G3', v: 0.3 }] },
  { d: 1, notes: ['G4', { p: 'E4', v: 0.35 }] },
  { d: 3, notes: ['E4', { p: 'C3', v: 0.5 }, { p: 'G3', v: 0.35 }] },

  // --- "Sleep in heavenly peace" ---
  { d: 2, notes: ['D5', { p: 'G3', v: 0.55 }] },
  { d: 1, notes: ['D5', { p: 'B3', v: 0.35 }] },
  { d: 1.5, notes: ['F5', { p: 'D4', v: 0.4 }] },
  { d: 0.5, notes: ['D5'] },
  { d: 1, notes: ['B4', { p: 'G3', v: 0.35 }] },

  { d: 3, notes: ['C5', { p: 'C3', v: 0.55 }, { p: 'G3', v: 0.35 }] },
  { d: 3, notes: ['E5', { p: 'C4', v: 0.45 }, { p: 'G4', v: 0.35 }] },

  // --- "Sleep in heavenly peace..." (Tranquil Cadence) ---
  { d: 1.5, notes: ['C5', { p: 'C3', v: 0.55 }] },
  { d: 0.5, notes: ['G4', { p: 'E3', v: 0.35 }] },
  { d: 1, notes: ['E4', { p: 'G3', v: 0.35 }] },

  { d: 1.5, notes: ['G4', { p: 'G3', v: 0.45 }] },
  { d: 0.5, notes: ['F4'] },
  { d: 1, notes: ['D4', { p: 'B3', v: 0.35 }] },

  { d: 4, notes: ['C4', { p: 'C3', v: 0.6 }, { p: 'G3', v: 0.45 }, { p: 'E4', v: 0.4 }, { p: 'C5', v: 0.5 }] },
  { d: 2, notes: ['REST'] }
];

class ChristmasMusicService {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private currentTrack: BuiltInTrackId | 'custom' = 'jingle-bells';
  private volume: number = 0.35;
  private customAudio: HTMLAudioElement | null = null;
  private sequenceTimer: any = null;
  private noteIndex: number = 0;
  private masterGainNode: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private warmFilter: BiquadFilterNode | null = null;
  private onStateChangeListeners: Set<(playing: boolean) => void> = new Set();
  private userInteracted: boolean = false;

  constructor() {
    // Unlock AudioContext on the first gesture if autoplay was restricted by browser
    const unlockAudio = () => {
      this.userInteracted = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.customAudio && this.isPlaying && this.customAudio.paused) {
        this.customAudio.play().catch(() => {});
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('click', unlockAudio, { once: true, passive: true });
      window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
      window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
    }
  }

  private initAudioContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }

    if (this.ctx && !this.masterGainNode) {
      // 1. Master Gain
      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);

      // 2. Warm low-pass acoustic filter (eliminates harsh high frequencies, giving cozy music box warmth)
      this.warmFilter = this.ctx.createBiquadFilter();
      this.warmFilter.type = 'lowpass';
      this.warmFilter.frequency.setValueAtTime(3200, this.ctx.currentTime);
      this.warmFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

      // 3. Ambient delay reflection network (creates soft winter room reverberation)
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.setValueAtTime(0.18, this.ctx.currentTime);

      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.setValueAtTime(0.22, this.ctx.currentTime);

      // Connect delay loop
      this.masterGainNode.connect(this.delayNode);
      this.delayNode.connect(this.delayGain);
      this.delayGain.connect(this.delayNode); // feedback
      this.delayGain.connect(this.warmFilter);

      // Direct signal connect
      this.masterGainNode.connect(this.warmFilter);
      this.warmFilter.connect(this.ctx.destination);
    }
  }

  public subscribe(listener: (playing: boolean) => void): () => void {
    this.onStateChangeListeners.add(listener);
    return () => this.onStateChangeListeners.delete(listener);
  }

  private notify() {
    this.onStateChangeListeners.forEach(fn => {
      try { fn(this.isPlaying); } catch (e) {}
    });
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getCurrentTrack(): string {
    return this.currentTrack;
  }

  public play(track: BuiltInTrackId | 'custom' = 'jingle-bells', customDataUrl?: string) {
    this.stop();
    this.currentTrack = track;
    this.isPlaying = true;
    this.notify();

    if (track === 'custom' && customDataUrl) {
      this.playCustomAudio(customDataUrl);
      return;
    }

    // Play synthetic music box
    this.initAudioContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.noteIndex = 0;
    this.playNextScoreStep();
  }

  private playCustomAudio(url: string) {
    try {
      if (!this.customAudio) {
        this.customAudio = new Audio();
        this.customAudio.loop = true;
      }
      this.customAudio.src = url;
      this.customAudio.volume = this.volume;
      const playPromise = this.customAudio.play();
      if (playPromise) {
        playPromise.catch(err => {
          console.warn('Autoplay prevented on custom audio until user interaction', err);
        });
      }
    } catch (e) {
      console.error('Error playing custom audio:', e);
    }
  }

  private playNextScoreStep() {
    if (!this.isPlaying || !this.ctx || this.currentTrack === 'custom') return;

    let score: ScoreStep[];
    let tempoBpm = 144; // Default brisk tempo

    if (this.currentTrack === 'silent-night') {
      score = SILENT_NIGHT_SCORE;
      tempoBpm = 76; // Gentle lullaby
    } else if (this.currentTrack === 'we-wish-you') {
      score = WE_WISH_YOU_SCORE;
      tempoBpm = 132; // Cheerful 3/4 waltz
    } else {
      score = JINGLE_BELLS_SCORE;
      tempoBpm = 144;
    }

    if (this.noteIndex >= score.length) {
      this.noteIndex = 0; // Seamless continuous loop
    }

    const currentStep = score[this.noteIndex];
    const beatDurationSec = 60 / tempoBpm;
    const stepDurationSec = currentStep.d * beatDurationSec;

    // Trigger all notes in this step simultaneously (melody, harmony, bass)
    currentStep.notes.forEach(note => {
      let pitch: string;
      let durationBeats: number = currentStep.d;
      let velocity: number = 0.8;

      if (typeof note === 'string') {
        pitch = note;
      } else {
        pitch = note.p;
        if (note.d) durationBeats = note.d;
        if (note.v !== undefined) velocity = note.v;
      }

      if (pitch !== 'REST' && NOTE_FREQS[pitch]) {
        const noteDurationSec = durationBeats * beatDurationSec;
        this.renderMusicBoxChime(NOTE_FREQS[pitch], noteDurationSec, velocity);
      }
    });

    this.noteIndex++;
    this.sequenceTimer = setTimeout(() => {
      this.playNextScoreStep();
    }, stepDurationSec * 1000);
  }

  // Pure Web Audio: Synthesizes a delicate crystalline music box chime with mechanical pluck click
  private renderMusicBoxChime(frequency: number, duration: number, velocity: number = 0.8) {
    if (!this.ctx || !this.masterGainNode) return;

    try {
      const now = this.ctx.currentTime;
      const effectiveDuration = Math.max(duration * 1.35, 0.7);

      // 1. Tine Pluck Transient (micro metallic pluck of steel comb tooth)
      const pluckOsc = this.ctx.createOscillator();
      pluckOsc.type = 'triangle';
      pluckOsc.frequency.setValueAtTime(frequency * 4.2, now);
      pluckOsc.frequency.exponentialRampToValueAtTime(frequency * 0.8, now + 0.012);

      const pluckGain = this.ctx.createGain();
      pluckGain.gain.setValueAtTime(0.18 * velocity, now);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

      pluckOsc.connect(pluckGain);

      // 2. Primary Fundamental Tone (Pure Bell Sine)
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(frequency, now);

      // 3. Second Warm Harmonic (Octave with gentle acoustic body)
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(frequency * 2.0, now);

      // 4. Crystalline Shimmer (Celesta Overtones)
      const osc3 = this.ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(frequency * 3.015, now);

      // Envelope shaping: Instant chime attack followed by rich musical decay
      const voiceGain = this.ctx.createGain();
      const peakGain = Math.min(1.0, 0.75 * velocity);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
      voiceGain.gain.exponentialRampToValueAtTime(peakGain * 0.35, now + 0.15);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + effectiveDuration);

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.24, now);
      osc2.connect(osc2Gain);
      osc2Gain.connect(voiceGain);

      const osc3Gain = this.ctx.createGain();
      osc3Gain.gain.setValueAtTime(0.1, now);
      osc3.connect(osc3Gain);
      osc3Gain.connect(voiceGain);

      osc1.connect(voiceGain);
      pluckGain.connect(voiceGain);
      voiceGain.connect(this.masterGainNode);

      pluckOsc.start(now);
      osc1.start(now);
      osc2.start(now);
      osc3.start(now);

      pluckOsc.stop(now + 0.02);
      osc1.stop(now + effectiveDuration);
      osc2.stop(now + effectiveDuration);
      osc3.stop(now + effectiveDuration);
    } catch (e) {
      // Ignore background audio interruptions
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.sequenceTimer) {
      clearTimeout(this.sequenceTimer);
      this.sequenceTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
    }
    this.notify();
  }

  public toggle(track: BuiltInTrackId | 'custom' = 'jingle-bells', customDataUrl?: string) {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play(track, customDataUrl);
    }
  }
}

export const christmasMusic = new ChristmasMusicService();
