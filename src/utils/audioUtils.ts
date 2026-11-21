let lastGender = 'Female';

// Local storage backed audio cache to avoid re-generating TTS audio for repeated sentences
const audioCache = new Map<string, string>();

try {
  const stored = localStorage.getItem('gemini_tts_cache_v2');
  if (stored) {
    const parsed = JSON.parse(stored);
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string') audioCache.set(k, v);
    });
  }
} catch (e) {
  console.warn('Could not load TTS cache from localStorage:', e);
}

const saveCache = () => {
  try {
    const obj: Record<string, string> = {};
    // Keep up to 60 recent entries to stay well within localStorage size limits
    const entries = Array.from(audioCache.entries()).slice(-60);
    entries.forEach(([k, v]) => {
      obj[k] = v;
    });
    localStorage.setItem('gemini_tts_cache_v2', JSON.stringify(obj));
  } catch (e) {
    console.warn('Could not save TTS cache to localStorage:', e);
  }
};

export function detectAudioMimeType(base64OrDataUrl: string): string {
  if (!base64OrDataUrl) return 'audio/wav';
  const dataPrefixMatch = base64OrDataUrl.match(/^data:([^;]+);base64,/i);
  if (dataPrefixMatch) {
    return dataPrefixMatch[1];
  }
  const clean = base64OrDataUrl.trim();
  if (clean.startsWith('UklGR')) return 'audio/wav';
  if (clean.startsWith('SUQz') || clean.startsWith('//') || clean.startsWith('/+')) return 'audio/mpeg';
  if (clean.startsWith('T2dn')) return 'audio/ogg';
  if (clean.startsWith('GkXf')) return 'audio/webm';
  return 'audio/wav';
}

export function getAudioPlaybackSrc(audioData: string): string {
  if (!audioData) return '';
  if (audioData.startsWith('data:') || audioData.startsWith('http') || audioData.startsWith('blob:')) {
    return audioData;
  }
  const mimeType = detectAudioMimeType(audioData);
  return `data:${mimeType};base64,${audioData}`;
}

function createPlaybackUrl(audioData: string): { url: string; isObjectUrl: boolean } {
  if (audioData.startsWith('http') || audioData.startsWith('blob:')) {
    return { url: audioData, isObjectUrl: false };
  }
  try {
    const mimeType = detectAudioMimeType(audioData);
    const commaIdx = audioData.indexOf(',');
    const rawBase64 = commaIdx >= 0 ? audioData.slice(commaIdx + 1) : audioData;
    const binaryStr = atob(rawBase64.replace(/\s+/g, ''));
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return { url: URL.createObjectURL(blob), isObjectUrl: true };
  } catch {
    return { url: getAudioPlaybackSrc(audioData), isObjectUrl: false };
  }
}

/**
 * Repairs legacy double-WAV-header audio strings if cached locally or stored in older assignments.
 */
function sanitizeDoubleWavBase64(audioData: string): string {
  if (!audioData || audioData.startsWith('http') || audioData.startsWith('blob:')) {
    return audioData;
  }
  try {
    const dataPrefixMatch = audioData.match(/^(data:[^;]+;base64,)/i);
    const prefix = dataPrefixMatch ? dataPrefixMatch[1] : '';
    const rawB64 = prefix ? audioData.slice(prefix.length) : audioData;
    // "RIFF" + 40 bytes + "RIFF" => double WAV header (UklGR at offset 0 and RIFF at byte 44)
    if (rawB64.length > 120 && rawB64.startsWith('UklGR')) {
      const headBytes = atob(rawB64.slice(0, 80));
      if (
        headBytes.length >= 56 &&
        headBytes.slice(0, 4) === 'RIFF' &&
        headBytes.slice(8, 12) === 'WAVE' &&
        headBytes.slice(44, 48) === 'RIFF' &&
        headBytes.slice(52, 56) === 'WAVE'
      ) {
        const fullBin = atob(rawB64);
        const strippedBin = fullBin.slice(44);
        const repairedB64 = btoa(strippedBin);
        return prefix ? `${prefix}${repairedB64}` : repairedB64;
      }
    }
  } catch {}
  return audioData;
}

let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
};

// Track currently playing audio and cleanup hook to allow clean cancellation
let currentGlobalAudio: HTMLAudioElement | null = null;
let currentCleanupHook: (() => void) | null = null;
let activePlayRequestId = 0;

export const cancelCurrentAudio = () => {
  activePlayRequestId += 1;
  if (currentGlobalAudio) {
    try {
      currentGlobalAudio.pause();
      currentGlobalAudio.currentTime = 0;
      currentGlobalAudio.removeAttribute('src');
      currentGlobalAudio.load();
    } catch {}
    currentGlobalAudio = null;
  }
  if (currentCleanupHook) {
    try {
      currentCleanupHook();
    } catch {}
    currentCleanupHook = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const playTextToSpeech = async (
  text: string,
  rate: number = 1.0,
  audioData?: string,
  onPlayStateChange?: (isPlaying: boolean) => void,
  onAudioData?: (dataArray: Uint8Array) => void
): Promise<string | undefined> => {
  cancelCurrentAudio();
  const requestId = activePlayRequestId;

  let effectiveText = text || '';
  let effectiveAudioData = audioData ? sanitizeDoubleWavBase64(audioData) : undefined;
  if (effectiveAudioData && effectiveAudioData.startsWith('tts_vault:')) {
    // Token được mã hóa AES-256-GCM chỉ máy chủ `/api/tts` mới giải mã được
    effectiveText = effectiveAudioData;
    effectiveAudioData = undefined;
  } else if (effectiveAudioData && effectiveAudioData.startsWith('tts_prompt:')) {
    try {
      const encoded = effectiveAudioData.slice('tts_prompt:'.length);
      effectiveText = decodeURIComponent(atob(encoded));
      effectiveAudioData = undefined;
    } catch {
      effectiveAudioData = undefined;
    }
  }

  if (!effectiveText && !effectiveAudioData) return;

  const normalizedKey = (effectiveText || '').trim().toLowerCase();

  const playResolvedAudio = async (rawAudio: string): Promise<boolean> => {
    if (requestId !== activePlayRequestId) return false;
    const cleanAudio = sanitizeDoubleWavBase64(rawAudio);
    const { url, isObjectUrl } = createPlaybackUrl(cleanAudio);
    const audio = new Audio();
    audio.preload = 'auto';
    currentGlobalAudio = audio;

    let animationFrameId = 0;
    let analyser: AnalyserNode | null = null;
    let source: MediaElementAudioSourceNode | null = null;
    let isCleaned = false;

    const cleanup = () => {
      if (isCleaned) return;
      isCleaned = true;
      if (onPlayStateChange) onPlayStateChange(false);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (source) {
        try {
          source.disconnect();
        } catch {}
        source = null;
      }
      if (analyser) {
        try {
          analyser.disconnect();
        } catch {}
        analyser = null;
      }
      if (isObjectUrl) {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      }
      if (currentCleanupHook === cleanup) {
        currentCleanupHook = null;
      }
    };

    currentCleanupHook = cleanup;

    if (onPlayStateChange || onAudioData) {
      audio.onplay = () => {
        if (onPlayStateChange) onPlayStateChange(true);
        if (onAudioData && !source) {
          try {
            const ctx = getAudioContext();
            if (ctx.state === 'suspended') {
              ctx.resume().catch(() => {});
            }
            analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source = ctx.createMediaElementSource(audio);
            source.connect(analyser);
            analyser.connect(ctx.destination);

            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const draw = () => {
              if (isCleaned) return;
              if (analyser && audio.currentTime > 0 && !audio.paused) {
                analyser.getByteFrequencyData(dataArray);
                onAudioData(dataArray);
              }
              animationFrameId = requestAnimationFrame(draw);
            };
            draw();
          } catch (e) {
            console.warn('AudioContext visualizer skipped:', e);
          }
        }
      };

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.onpause = cleanup;
    } else {
      audio.onended = cleanup;
      audio.onerror = cleanup;
    }

    audio.src = url;
    audio.playbackRate = rate;

    if (onAudioData) {
      try {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
      } catch {}
    }

    if (requestId !== activePlayRequestId) {
      cleanup();
      return false;
    }

    await audio.play();
    return true;
  };

  // 1. Play directly from provided audioData if present
  if (effectiveAudioData) {
    try {
      if (normalizedKey) {
        audioCache.set(normalizedKey, effectiveAudioData);
        saveCache();
      }
      await playResolvedAudio(effectiveAudioData);
      return effectiveAudioData;
    } catch (err) {
      console.warn('Failed to play provided audioData:', err);
    }
  }

  // 2. Play from local cache if available
  if (normalizedKey && audioCache.has(normalizedKey)) {
    try {
      const cachedData = sanitizeDoubleWavBase64(audioCache.get(normalizedKey)!);
      audioCache.set(normalizedKey, cachedData);
      await playResolvedAudio(cachedData);
      return cachedData;
    } catch (err) {
      console.warn('Failed to play cached audio, fetching fresh one:', err);
    }
  }

  // 3. Fetch from Gemini TTS backend API
  try {
    const nextGender = lastGender === 'Female' ? 'Male' : 'Female';
    lastGender = nextGender;

    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: effectiveText, gender: nextGender, rate }),
    });

    if (requestId !== activePlayRequestId) return;

    if (response.ok) {
      const data = await response.json();
      if (data.audioData) {
        const cleanAudio = sanitizeDoubleWavBase64(data.audioData);
        if (normalizedKey) {
          audioCache.set(normalizedKey, cleanAudio);
          saveCache();
        }
        await playResolvedAudio(cleanAudio);
        return cleanAudio;
      }
    }
  } catch (error) {
    console.warn('Gemini TTS playback fallback to WebSpeech:', error);
  }

  if (requestId !== activePlayRequestId) return;

  // 4. Fallback to Web Speech API if API fails
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(effectiveText);
    utterance.lang = 'en-GB';
    utterance.rate = rate;

    if (onPlayStateChange) {
      utterance.onstart = () => onPlayStateChange(true);
      utterance.onend = () => onPlayStateChange(false);
      utterance.onerror = () => onPlayStateChange(false);
    }

    const setVoiceAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      const gbVoices = voices.filter((v) => v.lang === 'en-GB' || v.lang === 'en_GB');

      if (gbVoices.length > 0) {
        const goodVoices = gbVoices.filter(
          (v) => v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('UK')
        );
        const targetVoices = goodVoices.length > 0 ? goodVoices : gbVoices;
        utterance.voice = targetVoices[Math.floor(Math.random() * targetVoices.length)];
      }
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        setVoiceAndSpeak();
        window.speechSynthesis.onvoiceschanged = null;
      };
    } else {
      setVoiceAndSpeak();
    }
  }
};
