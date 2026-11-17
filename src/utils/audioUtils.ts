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
    // Keep up to 100 recent entries to stay well within localStorage size limits
    const entries = Array.from(audioCache.entries()).slice(-100);
    entries.forEach(([k, v]) => {
      obj[k] = v;
    });
    localStorage.setItem('gemini_tts_cache_v2', JSON.stringify(obj));
  } catch (e) {
    console.warn('Could not save TTS cache to localStorage:', e);
  }
};

let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

// Track currently playing audio to allow cancellation
let currentGlobalAudio: HTMLAudioElement | null = null;

export const cancelCurrentAudio = () => {
  if (currentGlobalAudio) {
    currentGlobalAudio.pause();
    currentGlobalAudio.currentTime = 0;
    currentGlobalAudio = null;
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

  let effectiveText = text || '';
  let effectiveAudioData = audioData;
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

  const handleAudioEvents = (audio: HTMLAudioElement) => {
    currentGlobalAudio = audio;
    let animationFrameId: number;
    let analyser: AnalyserNode | null = null;
    let source: MediaElementAudioSourceNode | null = null;

    if (onPlayStateChange || onAudioData) {
      audio.onplay = () => {
        if (onPlayStateChange) onPlayStateChange(true);
        if (onAudioData) {
          try {
            const ctx = getAudioContext();
            analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            // CrossOrigin must be set before source creation if it was external, 
            // but for base64 data URIs it's not needed.
            source = ctx.createMediaElementSource(audio);
            source.connect(analyser);
            analyser.connect(ctx.destination);
            
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            
            const draw = () => {
              if (analyser && audio.currentTime > 0 && !audio.paused) {
                analyser.getByteFrequencyData(dataArray);
                onAudioData(dataArray);
              }
              animationFrameId = requestAnimationFrame(draw);
            };
            draw();
          } catch (e) {
            console.warn('AudioContext failed:', e);
          }
        }
      };
      
      const cleanup = () => {
        if (onPlayStateChange) onPlayStateChange(false);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (source) {
          try { source.disconnect(); } catch (e) {}
        }
        if (analyser) {
          try { analyser.disconnect(); } catch (e) {}
        }
      };

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.onpause = cleanup;
    }
  };

  // 1. Play directly from provided audioData if present
  if (effectiveAudioData) {
    try {
      if (normalizedKey) {
        audioCache.set(normalizedKey, effectiveAudioData);
        saveCache();
      }
      const audioUrl = effectiveAudioData.startsWith('data:') || effectiveAudioData.startsWith('http') ? effectiveAudioData : `data:audio/wav;base64,${effectiveAudioData}`;
      const audio = new Audio();
      handleAudioEvents(audio);
      audio.src = audioUrl;
      audio.playbackRate = rate;
      await audio.play();
      return effectiveAudioData;
    } catch (err) {
      console.warn('Failed to play provided audioData:', err);
    }
  }

  // 2. Play from local cache if available
  if (normalizedKey && audioCache.has(normalizedKey)) {
    try {
      const cachedData = audioCache.get(normalizedKey)!;
      const audioUrl = cachedData.startsWith('data:') || cachedData.startsWith('http') ? cachedData : `data:audio/wav;base64,${cachedData}`;
      const audio = new Audio();
      handleAudioEvents(audio);
      audio.src = audioUrl;
      audio.playbackRate = rate;
      await audio.play();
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
      body: JSON.stringify({ text: effectiveText, gender: nextGender, rate })
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.audioData) {
        // Save to cache
        if (normalizedKey) {
          audioCache.set(normalizedKey, data.audioData);
          saveCache();
        }

        const audioUrl = `data:audio/wav;base64,${data.audioData}`;
        const audio = new Audio();
        handleAudioEvents(audio);
        audio.src = audioUrl;
        audio.playbackRate = rate;
        await audio.play();
        return data.audioData;
      }
    }
  } catch (error) {
    console.warn('Gemini TTS playback fallback to WebSpeech:', error);
  }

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
      const gbVoices = voices.filter(v => v.lang === 'en-GB' || v.lang === 'en_GB');
      
      if (gbVoices.length > 0) {
        const goodVoices = gbVoices.filter(v => v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('UK'));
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
