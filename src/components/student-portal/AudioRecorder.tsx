import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertCircle, 
  Mic, 
  Square, 
  Pause, 
  Play, 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  Sparkles, 
  Loader2, 
  Activity, 
  FileAudio, 
  Download, 
  Info,
  MicOff,
  ChevronRight,
  Sliders,
  AudioLines
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AudioRecorderProps {
  onAudioSave: (base64Data: string) => void;
  savedAudioBase64?: string;
  onClearAudio?: () => void;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onAudioSave,
  savedAudioBase64,
  onClearAudio,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  
  // Custom audio player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [audioSizeKb, setAudioSizeKb] = useState<number>(0);
  const [dbLevel, setDbLevel] = useState<number>(0); // Decibel level indicator

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  
  // Visualizer / Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Refs for tracking active state inside requestAnimationFrame loop safely
  const isRecordingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const playbackAnalyserRef = useRef<AnalyserNode | null>(null);
  const playbackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Hidden audio element ref for custom player
  const customAudioRef = useRef<HTMLAudioElement | null>(null);

  // Parse size from saved Base64
  useEffect(() => {
    if (savedAudioBase64) {
      setAudioUrl(savedAudioBase64);
      const cleanBase64 = savedAudioBase64.split(',')[1] || savedAudioBase64;
      const sizeInBytes = Math.round((cleanBase64.length * 3) / 4);
      setAudioSizeKb(Math.round(sizeInBytes / 1024));
    } else if (!isRecording) {
      setAudioUrl(null);
      setAudioSizeKb(0);
    }
  }, [savedAudioBase64, isRecording]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Audio Graph for Playback Analysis
  const setupPlaybackAnalysis = () => {
    if (!customAudioRef.current) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }
      
      const audioCtx = audioContextRef.current;
      
      // Resume context if suspended
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      // Check if source already exists to avoid duplicate bindings
      if (!playbackSourceRef.current) {
        const source = audioCtx.createMediaElementSource(customAudioRef.current);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        
        playbackSourceRef.current = source;
        playbackAnalyserRef.current = analyser;
      }
    } catch (e) {
      console.warn('Could not initialize playback visualizer (Safari/cross-origin constraints):', e);
    }
  };

  // Dual Real-time Visualizer (Record & Playback Waveforms)
  const runVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    let phase = 0;

    const draw = () => {
      // Loop
      animationFrameRef.current = requestAnimationFrame(draw);

      const width = canvas.width;
      const height = canvas.height;
      canvasCtx.clearRect(0, 0, width, height);

      const activeAnalyser = isRecordingRef.current ? analyserRef.current : playbackAnalyserRef.current;
      const bufferLength = activeAnalyser ? activeAnalyser.frequencyBinCount : 128;
      const dataArray = new Uint8Array(bufferLength);

      let maxVal = 0;
      if (activeAnalyser) {
        activeAnalyser.getByteFrequencyData(dataArray);
        for (let i = 0; i < bufferLength; i++) {
          if (dataArray[i] > maxVal) maxVal = dataArray[i];
        }
      }

      // Update decibel / dynamic signal strength level
      if (isRecordingRef.current && !isPausedRef.current) {
        const normalizedDb = Math.min(100, Math.round((maxVal / 255) * 100));
        setDbLevel(normalizedDb);
      } else {
        setDbLevel(0);
      }

      // 1. Draw glowing fluid sine waves (representing real-time voice amplitude)
      const currentAmp = activeAnalyser 
        ? (isRecordingRef.current && isPausedRef.current ? 0.02 : Math.max(0.05, maxVal / 255))
        : (isPlayingRef.current ? Math.max(0.05, Math.random() * 0.4) : 0.02);

      phase += 0.08;

      // Draw three layers of fluid colored transparent waves
      const waveColors = [
        'rgba(99, 102, 241, 0.15)',  // Indigo layer
        'rgba(6, 182, 212, 0.25)',   // Cyan layer
        'rgba(139, 92, 246, 0.4)'    // Violet focus layer
      ];

      for (let w = 0; w < 3; w++) {
        canvasCtx.beginPath();
        canvasCtx.lineWidth = w === 2 ? 3 : 1.5;
        canvasCtx.strokeStyle = waveColors[w];

        const amplitude = currentAmp * height * 0.45;
        const offset = w * Math.PI / 3;

        for (let x = 0; x < width; x++) {
          const angle = (x / width) * Math.PI * 4 + phase + offset;
          const y = height / 2 + Math.sin(angle) * amplitude * Math.sin((x / width) * Math.PI);
          if (x === 0) {
            canvasCtx.moveTo(x, y);
          } else {
            canvasCtx.lineTo(x, y);
          }
        }
        canvasCtx.stroke();
      }

      // 2. Draw equalizing audio bar spectrogram in background
      const barWidth = 3;
      const barGap = 4;
      const barCount = Math.floor(width / (barWidth + barGap));

      for (let i = 0; i < barCount; i++) {
        const dataIdx = Math.floor((i / barCount) * bufferLength);
        const rawPercent = activeAnalyser ? dataArray[dataIdx] / 255 : 0;
        
        // Add artificial pleasant bounce if playing without a live analyser
        const percent = activeAnalyser 
          ? (isRecordingRef.current && isPausedRef.current ? 0 : rawPercent) 
          : (isPlayingRef.current ? 0.1 + Math.sin(i * 0.2 + phase * 1.5) * 0.12 + Math.cos(i * 0.05 + phase) * 0.08 : 0);

        const barHeight = Math.max(4, percent * height * 0.75);
        const x = i * (barWidth + barGap);
        const y = (height - barHeight) / 2;

        // Custom linear gradient for bars based on intensity
        const gradient = canvasCtx.createLinearGradient(0, y, 0, y + barHeight);
        if (isRecordingRef.current) {
          gradient.addColorStop(0, '#f43f5e'); // Rose-500 peak
          gradient.addColorStop(0.5, '#ec4899'); // Pink-500 mid
          gradient.addColorStop(1, '#a78bfa'); // Violet-400 bottom
        } else {
          gradient.addColorStop(0, '#06b6d4'); // Cyan-500 peak
          gradient.addColorStop(0.5, '#3b82f6'); // Blue-500 mid
          gradient.addColorStop(1, '#6366f1'); // Indigo-500 bottom
        }

        canvasCtx.fillStyle = gradient;
        canvasCtx.beginPath();
        if (canvasCtx.roundRect) {
          canvasCtx.roundRect(x, y, barWidth, barHeight, 1.5);
          canvasCtx.fill();
        } else {
          canvasCtx.fillRect(x, y, barWidth, barHeight);
        }
      }
    };

    draw();
  };

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }
      
      const audioCtx = audioContextRef.current;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      // Trigger standard visualizer loop
      if (!animationFrameRef.current) {
        runVisualizer();
      }
    } catch (e) {
      console.error('Error starting audio visualizer:', e);
    }
  };

  const stopVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    analyserRef.current = null;
  };

  const startRecording = async () => {
    setError('');
    audioChunksRef.current = [];
    setIsPaused(false);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else {
          mimeType = '';
        }
      }

      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const recordedBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        const url = URL.createObjectURL(recordedBlob);
        setAudioUrl(url);
        setAudioSizeKb(Math.round(recordedBlob.size / 1024));

        const reader = new FileReader();
        reader.readAsDataURL(recordedBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          onAudioSave(base64Data);
        };

        stream.getTracks().forEach(track => track.stop());
        stopVisualizer();
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingTime(0);
      
      setTimeout(() => {
        startVisualizer(stream);
      }, 100);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone access error:', err);
      setError('TutorFlow không thể truy cập microphone. Vui lòng kiểm tra lại quyền truy cập thiết bị hoặc cổng kết nối tai nghe của bạn.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleClear = () => {
    setAudioUrl(null);
    setError('');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioSizeKb(0);
    setDbLevel(0);
    if (onClearAudio) {
      onClearAudio();
    }
  };

  const togglePlay = () => {
    if (customAudioRef.current) {
      setupPlaybackAnalysis();
      if (isPlaying) {
        customAudioRef.current.pause();
        setIsPlaying(false);
      } else {
        // Trigger active visualizer loop for playback
        if (!animationFrameRef.current) {
          setTimeout(() => {
            runVisualizer();
          }, 50);
        }
        customAudioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(err => {
          console.error("Audio playback error:", err);
        });
      }
    }
  };

  const handleTimeUpdate = () => {
    if (customAudioRef.current) {
      setCurrentTime(customAudioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (customAudioRef.current) {
      setDuration(customAudioRef.current.duration || 0);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (customAudioRef.current) {
      customAudioRef.current.currentTime = 0;
    }
    stopVisualizer();
  };

  const handleTimelineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);
    setCurrentTime(targetTime);
    if (customAudioRef.current) {
      customAudioRef.current.currentTime = targetTime;
    }
  };

  const changePlaybackSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2, 0.8];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    const nextSpeed = speeds[nextIdx];
    setPlaybackSpeed(nextSpeed);
    if (customAudioRef.current) {
      customAudioRef.current.playbackRate = nextSpeed;
    }
  };

  const toggleMute = () => {
    if (customAudioRef.current) {
      const nextMute = !isMuted;
      customAudioRef.current.muted = nextMute;
      setIsMuted(nextMute);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (customAudioRef.current) {
      customAudioRef.current.volume = val;
      customAudioRef.current.muted = val === 0;
    }
  };

  const triggerDownload = () => {
    if (audioUrl) {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `TutorFlow_VoiceHomework_${new Date().getTime()}.webm`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopVisualizer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-2xl relative overflow-hidden transition-all duration-300">
      
      {/* Dynamic colorful mesh orb behind visualizer */}
      <div className={`absolute top-0 right-0 w-[200px] h-[200px] rounded-full filter blur-[80px] pointer-events-none -z-10 transition-all duration-1000 ${
        isRecording 
          ? isPaused 
            ? 'bg-amber-500/10' 
            : 'bg-rose-500/20' 
          : isPlaying 
            ? 'bg-cyan-500/20' 
            : 'bg-indigo-500/10'
      }`} />

      {error && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-start gap-3 p-4 bg-rose-950/50 border border-rose-900/50 text-rose-200 text-xs font-bold rounded-2xl leading-relaxed shadow-lg"
        >
          <MicOff className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="text-left space-y-1">
            <p className="font-extrabold text-sm text-rose-300">Cần cấp quyền microphone</p>
            <p className="text-rose-200/80 font-medium">{error}</p>
          </div>
        </motion.div>
      )}

      {/* Mode 1: No audio recorded, active record interface */}
      {!audioUrl && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 border border-slate-800/80 p-5 rounded-2xl shadow-inner relative">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className={`relative p-4 rounded-2xl transition-all duration-500 ${
                isRecording 
                  ? isPaused 
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-rose-500 text-white shadow-xl shadow-rose-900/50 scale-105' 
                  : 'bg-slate-800 text-slate-400 border border-slate-700/60'
              }`}>
                <Mic className={`w-7 h-7 ${isRecording && !isPaused ? 'animate-bounce' : ''}`} />
                {isRecording && !isPaused && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-slate-900 animate-ping" />
                )}
              </div>
              
              <div className="text-left">
                <h4 className="text-sm font-black text-slate-200 tracking-tight flex flex-wrap items-center gap-2">
                  Thu âm bài nói & phát âm
                  {isRecording && (
                    <span className={`px-2 py-0.5 text-[9px] font-black rounded-md uppercase tracking-wider ${
                      isPaused 
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                        : 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                    }`}>
                      {isPaused ? 'Đang dừng' : 'Đang thu'}
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-slate-400 font-bold mt-1.5 leading-relaxed">
                  {isRecording 
                    ? isPaused 
                      ? 'Ghi âm đang tạm dừng. Nhấp "Tiếp tục" để tiếp tục phần bài đọc của bạn.' 
                      : 'Đang ghi âm giọng nói chất lượng cao... Hãy phát âm thật to, rõ chữ!'
                    : 'Nhấn nút bên dưới để cấp quyền và thực hiện bài tập giao tiếp tiếng Anh.'}
                </p>
              </div>
            </div>

            {/* Timer Counter */}
            {isRecording && (
              <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="px-4 py-2 bg-rose-950/40 border border-rose-900/50 rounded-xl font-mono text-base font-black text-rose-400 flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-rose-500 animate-ping'}`} />
                  {formatTime(recordingTime)}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Dynamic Audio Visualizer Canvas */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[120px]">
            <canvas 
              ref={canvasRef} 
              width={600} 
              height={100} 
              className="w-full h-full opacity-95 block rounded-xl"
            />
            
            {/* Decibel Signal Strength Meter overlay */}
            {isRecording && !isPaused && (
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-slate-900/80 px-2 py-1 rounded-md border border-slate-800">
                <span className="text-[9px] font-mono font-black text-slate-400">SIGNAL METER</span>
                <div className="flex gap-0.5 h-2.5 items-end">
                  {[...Array(6)].map((_, idx) => {
                    const active = dbLevel > (idx * 16);
                    return (
                      <div 
                        key={idx} 
                        className={`w-1 rounded-xs transition-all duration-150 ${
                          active 
                            ? idx >= 4 
                              ? 'bg-rose-500 h-2.5' 
                              : idx >= 3 
                                ? 'bg-amber-400 h-2' 
                                : 'bg-emerald-400 h-1.5'
                            : 'bg-slate-800 h-1'
                        }`} 
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-40 bg-slate-900/50 px-2 py-0.5 rounded-md">
              <AudioLines className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[8px] font-mono font-black text-indigo-400 tracking-wider">HIFI VOICE ENGINE</span>
            </div>
          </div>

          {/* Record Control Action Triggers */}
          <div className="flex justify-center pt-2">
            <AnimatePresence mode="wait">
              {!isRecording ? (
                <motion.button
                  key="start-record-trigger"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={startRecording}
                  className="px-8 py-4 text-sm font-black bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-600 hover:shadow-xl hover:shadow-indigo-500/20 text-white rounded-2xl transition-all flex items-center gap-3 cursor-pointer group"
                >
                  <div className="p-1 bg-white/20 rounded-lg group-hover:rotate-12 transition-all">
                    <Mic className="w-5 h-5 text-white" />
                  </div>
                  BẮT ĐẦU GHI ÂM MỚI
                </motion.button>
              ) : (
                <motion.div 
                  key="active-record-trigger"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  {!isPaused ? (
                    <button
                      type="button"
                      onClick={pauseRecording}
                      className="px-6 py-3.5 text-xs font-black bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-lg hover:shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Pause className="w-4 h-4 fill-white" /> TẠM DỪNG
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resumeRecording}
                      className="px-6 py-3.5 text-xs font-black bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl shadow-lg hover:shadow-emerald-500/20 transition-all flex items-center gap-2 cursor-pointer animate-bounce"
                    >
                      <Play className="w-4 h-4 fill-white" /> TIẾP TỤC
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-8 py-3.5 text-xs font-black bg-rose-500 hover:bg-rose-600 text-white rounded-2xl shadow-lg hover:shadow-rose-500/20 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white" /> HOÀN THÀNH
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Mode 2: Audio recorded, high-tech playback state */}
      {audioUrl && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4"
        >
          {/* Header File Info */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-950 border border-indigo-900 text-indigo-400 rounded-2xl">
                <FileAudio className="w-6 h-6 animate-pulse" />
              </div>
              <div className="text-left">
                <h5 className="text-sm font-black text-slate-100">Bản ghi âm bài trả lời của học sinh</h5>
                <p className="text-[11px] text-slate-400 font-bold mt-1">
                  Dung lượng: <span className="text-slate-200">{audioSizeKb > 0 ? `${audioSizeKb} KB` : 'Đang tải'}</span> | Đã tối ưu hóa tín hiệu âm thanh
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerDownload}
                className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:text-white text-slate-400 rounded-xl transition-all"
                title="Tải tệp âm thanh về thiết bị"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2.5 text-xs font-black bg-rose-950/80 hover:bg-rose-900 border border-rose-900/50 text-rose-300 hover:text-white rounded-xl transition-all flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> THU ÂM LẠI
              </button>
            </div>
          </div>

          <audio 
            ref={customAudioRef}
            src={audioUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleAudioEnded}
            className="hidden"
          />

          {/* Premium playback visualization waveform */}
          <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[90px]">
            <canvas 
              ref={canvasRef} 
              width={600} 
              height={70} 
              className="w-full h-full opacity-90 block rounded-xl"
            />
            
            {/* Visual playback seeker overlay */}
            <div className="absolute top-2 left-3 bg-slate-900/85 border border-slate-800 px-2 py-0.5 rounded text-[9px] font-mono font-black text-cyan-400 tracking-wider">
              {isPlaying ? 'ACTIVE ANALYZER' : 'PLAYBACK PAUSED'}
            </div>
          </div>

          {/* Player controls */}
          <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-850">
            {/* Big round play trigger button */}
            <button
              type="button"
              onClick={togglePlay}
              className={`p-4 rounded-full text-white transition-all duration-300 shadow-xl shrink-0 cursor-pointer ${
                isPlaying 
                  ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-900/30' 
                  : 'bg-cyan-500 hover:bg-cyan-600 shadow-cyan-900/30 hover:scale-105'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-white" />
              ) : (
                <Play className="w-6 h-6 fill-white translate-x-0.5" />
              )}
            </button>

            {/* Timings and track slider */}
            <div className="flex-1 w-full space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono font-black text-slate-400">
                <span className="text-cyan-400">{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
              
              {/* Timeline seek input */}
              <div className="relative group flex items-center">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleTimelineChange}
                  className="w-full h-2 bg-slate-800 accent-cyan-400 hover:accent-cyan-300 rounded-lg appearance-none cursor-pointer focus:outline-none transition-all duration-150"
                  style={{
                    background: `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${(currentTime / (duration || 1)) * 100}%, #1e293b ${(currentTime / (duration || 1)) * 100}%, #1e293b 100%)`
                  }}
                />
              </div>
            </div>

            {/* Quick Speed controls and Mute options */}
            <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto pt-3 md:pt-0 border-t border-slate-800/60 md:border-t-0 shrink-0">
              
              {/* Playback speed switcher */}
              <button
                type="button"
                onClick={changePlaybackSpeed}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 select-none cursor-pointer border border-slate-700/50"
                title="Thay đổi tốc độ nghe lại"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-pulse" />
                <span>{playbackSpeed}x</span>
              </button>

              {/* Volume block */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg transition-all"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4.5 h-4.5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4.5 h-4.5 text-slate-300" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1 bg-slate-800 accent-slate-300 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Guide & tips */}
      <div className="flex items-start gap-2 text-[10px] text-slate-400 font-semibold leading-relaxed border-t border-slate-800/60 pt-4">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span className="text-left">
          Lời khuyên: Để cải thiện phát âm tốt nhất, học sinh nên thu âm ở không gian yên tĩnh. Sau khi thu, hãy sử dụng tính năng chỉnh tốc độ (<span className="text-amber-400 font-bold">1.25x / 1.5x</span>) để nghe kĩ ngữ điệu và phát âm cuối (Ending sounds) của bản ghi.
        </span>
      </div>

    </div>
  );
};
