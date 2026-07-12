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
  Check, 
  Loader2, 
  Activity, 
  FileAudio, 
  Download, 
  Info,
  Maximize2,
  ChevronRight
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

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  
  // Visualizer / Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isRecordingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);

  // Hidden audio element ref for custom player
  const customAudioRef = useRef<HTMLAudioElement | null>(null);

  // Parse size from saved Base64
  useEffect(() => {
    if (savedAudioBase64) {
      setAudioUrl(savedAudioBase64);
      // Calculate exact file size from base64 string
      const cleanBase64 = savedAudioBase64.split(',')[1] || savedAudioBase64;
      const sizeInBytes = Math.round((cleanBase64.length * 3) / 4);
      setAudioSizeKb(Math.round(sizeInBytes / 1024));
    } else if (!isRecording) {
      setAudioUrl(null);
      setAudioSizeKb(0);
    }
  }, [savedAudioBase64, isRecording]);

  // Audio recording state synchronized to refs for the requestAnimationFrame loop
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Draw real-time mic visualizer
  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const canvas = canvasRef.current;
      if (!canvas) return;

      const canvasCtx = canvas.getContext('2d');
      if (!canvasCtx) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        if (!isRecordingRef.current) return;
        animationFrameRef.current = requestAnimationFrame(draw);

        const width = canvas.width;
        const height = canvas.height;
        canvasCtx.clearRect(0, 0, width, height);

        if (isPausedRef.current) {
          // Draw quiet resting line
          canvasCtx.lineWidth = 3;
          canvasCtx.strokeStyle = '#cbd5e1'; // slate-300
          canvasCtx.beginPath();
          canvasCtx.moveTo(0, height / 2);
          canvasCtx.lineTo(width, height / 2);
          canvasCtx.stroke();
          
          // Draw static bars
          const barWidth = 4;
          const barGap = 3;
          const barCount = Math.floor(width / (barWidth + barGap));
          canvasCtx.fillStyle = '#f1f5f9'; // slate-100
          for (let i = 0; i < barCount; i++) {
            const barHeight = 4 + Math.sin(i * 0.15) * 4;
            const x = i * (barWidth + barGap);
            const y = (height - barHeight) / 2;
            canvasCtx.fillRect(x, y, barWidth, barHeight);
          }
          return;
        }

        // Get time domain data to draw a continuous fluid wave
        analyser.getByteTimeDomainData(dataArray);

        // Drawing sleek custom styling
        // 1. Draw glowing background shadow frequency bars
        const barWidth = 3;
        const barGap = 4;
        const barCount = Math.floor(width / (barWidth + barGap));
        
        analyser.getByteFrequencyData(dataArray);
        for (let i = 0; i < barCount; i++) {
          const dataIdx = Math.floor((i / barCount) * bufferLength);
          const percent = dataArray[dataIdx] / 255;
          const barHeight = Math.max(6, percent * height * 0.85);
          const x = i * (barWidth + barGap);
          const y = (height - barHeight) / 2;

          // Soft pastel neon violet to blue gradient for recording bars
          const barGrad = canvasCtx.createLinearGradient(0, y, 0, y + barHeight);
          barGrad.addColorStop(0, '#a78bfa'); // violet-400
          barGrad.addColorStop(1, '#6366f1'); // indigo-500
          
          canvasCtx.fillStyle = barGrad;
          canvasCtx.beginPath();
          if (canvasCtx.roundRect) {
            canvasCtx.roundRect(x, y, barWidth, barHeight, 2);
            canvasCtx.fill();
          } else {
            canvasCtx.fillRect(x, y, barWidth, barHeight);
          }
        }
      };

      draw();
    } catch (e) {
      console.error('Error starting audio visualizer:', e);
    }
  };

  const stopVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const startRecording = async () => {
    setError('');
    audioChunksRef.current = [];
    setIsPaused(false);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Determine optimal mimeType supported by browser
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else {
          mimeType = ''; // fallback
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

      mediaRecorder.start(250); // Slice size for real-time saving
      setIsRecording(true);
      setRecordingTime(0);
      
      // Start real-time audio visualization
      setTimeout(() => {
        startVisualizer(stream);
      }, 100);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Lỗi khi truy cập microphone:', err);
      setError('Không thể truy cập microphone. Vui lòng cấp quyền sử dụng microphone trong cài đặt trình duyệt để ghi âm.');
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
    if (onClearAudio) {
      onClearAudio();
    }
  };

  // Custom player operations
  const togglePlay = () => {
    if (customAudioRef.current) {
      if (isPlaying) {
        customAudioRef.current.pause();
        setIsPlaying(false);
      } else {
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
      link.download = `Audio_Homework_${new Date().getTime()}.webm`;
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
    <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden transition-all duration-300">
      
      {/* Absolute high-tech ambient elements */}
      {isRecording && !isPaused && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-pink-500 to-red-500 bg-[length:200%_auto] animate-[progress-shimmer-anim_1.5s_linear_infinite]" />
      )}

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold rounded-2xl leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5 animate-bounce" />
          <span>{error}</span>
        </motion.div>
      )}

      {/* Main recording mode pane */}
      {!audioUrl && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-xs transition-all duration-300">
            <div className="flex items-center gap-3.5">
              <div className={`relative p-3 rounded-2xl transition-all duration-300 ${
                isRecording 
                  ? isPaused 
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-rose-500 text-white shadow-md shadow-rose-200 animate-pulse' 
                  : 'bg-slate-100 text-slate-500'
              }`}>
                <Mic className="w-6 h-6" />
                {isRecording && !isPaused && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white animate-ping" />
                )}
              </div>
              <div className="text-left">
                <h4 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                  Ghi âm bài làm tiếng Anh
                  {isRecording && (
                    <span className="px-1.5 py-0.5 bg-rose-50 text-[9px] font-bold text-rose-600 rounded-md uppercase animate-pulse">
                      {isPaused ? 'Đang dừng' : 'Đang thu âm'}
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-slate-400 font-bold mt-1">
                  {isRecording 
                    ? isPaused 
                      ? 'Ghi âm đang tạm dừng. Nhấp "Tiếp tục" để ghi âm tiếp.' 
                      : 'Đang ghi âm giọng nói của bạn... Hãy nói rõ ràng!'
                    : 'Nhấn nút "Ghi âm mới" và bắt đầu đọc to bài làm của bạn.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isRecording && (
                <div className="px-3.5 py-1.5 bg-slate-50 border border-slate-100 rounded-xl font-mono text-sm font-black text-rose-600 flex items-center gap-1.5 mr-2">
                  <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-rose-500 animate-ping'}`} />
                  {formatTime(recordingTime)}
                </div>
              )}

              <AnimatePresence mode="wait">
                {!isRecording ? (
                  <motion.button
                    key="start-btn"
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    type="button"
                    onClick={startRecording}
                    className="px-4 py-2.5 text-xs font-bold bg-sky-500 hover:bg-sky-600 hover:shadow-md hover:shadow-sky-100 text-white rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" /> Bắt đầu ghi âm
                  </motion.button>
                ) : (
                  <div className="flex items-center gap-1.5" key="active-controls">
                    {/* Pause / Resume Button */}
                    {!isPaused ? (
                      <button
                        type="button"
                        onClick={pauseRecording}
                        className="p-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow-xs transition-all flex items-center justify-center cursor-pointer"
                        title="Tạm dừng ghi âm"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={resumeRecording}
                        className="p-2.5 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-xs transition-all flex items-center justify-center cursor-pointer animate-bounce"
                        title="Tiếp tục ghi âm"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}

                    {/* Stop and Save Button */}
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-4 py-2.5 text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      title="Dừng và lưu bản ghi"
                    >
                      <Square className="w-4 h-4 fill-white" /> Hoàn thành
                    </button>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Real-time wave visualizer container */}
          {isRecording && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: '70px', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-slate-950 rounded-2xl p-3 flex items-center justify-center relative overflow-hidden border border-slate-850"
            >
              <canvas 
                ref={canvasRef} 
                width={500} 
                height={60} 
                className="w-full h-full max-h-[50px] opacity-90 block"
              />
              <div className="absolute bottom-1 right-2 flex items-center gap-1 opacity-40">
                <Activity className="w-3 h-3 text-violet-400" />
                <span className="text-[8px] font-mono font-black text-violet-400 tracking-wider">LIVE VISUALIZER</span>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Advanced Custom Audio Player Pane */}
      {audioUrl && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200/80 rounded-2xl p-4 md:p-5 shadow-xs space-y-4"
        >
          {/* Audio Metadata Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                <FileAudio className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h5 className="text-xs font-black text-slate-800">Bản ghi câu trả lời của học sinh</h5>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                  {audioSizeKb > 0 ? `${audioSizeKb} KB` : 'Đang xử lý'} | Audio WebM (Chất lượng cao)
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={triggerDownload}
                className="p-2 hover:bg-slate-50 text-slate-500 hover:text-slate-800 rounded-xl transition-all"
                title="Tải bản ghi về máy"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-1.5 text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 rounded-xl transition-all flex items-center gap-1 cursor-pointer border border-rose-100"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Ghi âm lại
              </button>
            </div>
          </div>

          {/* Custom hidden audio controller */}
          <audio 
            ref={customAudioRef}
            src={audioUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleAudioEnded}
            className="hidden"
          />

          {/* Premium custom interface */}
          <div className="flex flex-col md:flex-row items-center gap-4">
            
            {/* Play / Pause large round button */}
            <button
              type="button"
              onClick={togglePlay}
              className={`p-4 rounded-full text-white transition-all duration-300 shadow-md ${
                isPlaying 
                  ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-100' 
                  : 'bg-sky-500 hover:bg-sky-600 shadow-sky-100 hover:scale-105'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-white" />
              ) : (
                <Play className="w-6 h-6 fill-white translate-x-0.5" />
              )}
            </button>

            {/* Controls area: Timeline slider + Time text */}
            <div className="flex-1 w-full space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono font-black text-slate-400">
                <span>{formatTime(currentTime)}</span>
                <span className="flex items-center gap-1">
                  {isPlaying && (
                    <span className="flex items-center gap-0.5 mr-1">
                      <span className="w-1 h-3 bg-sky-400 rounded-full animate-[progress-shimmer-anim_0.6s_ease-in-out_infinite] h-1.5" />
                      <span className="w-1 h-3 bg-sky-400 rounded-full animate-[progress-shimmer-anim_0.6s_ease-in-out_0.2s_infinite] h-3" />
                      <span className="w-1 h-3 bg-sky-400 rounded-full animate-[progress-shimmer-anim_0.6s_ease-in-out_0.4s_infinite] h-2" />
                    </span>
                  )}
                  {formatTime(duration)}
                </span>
              </div>
              
              {/* Premium timeline slider track */}
              <div className="relative group flex items-center">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleTimelineChange}
                  className="w-full h-2 bg-slate-100 accent-sky-500 hover:accent-sky-600 rounded-lg appearance-none cursor-pointer focus:outline-none transition-all duration-150"
                  style={{
                    background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentTime / (duration || 1)) * 100}%, #f1f5f9 ${(currentTime / (duration || 1)) * 100}%, #f1f5f9 100%)`
                  }}
                />
              </div>
            </div>

            {/* Settings & Speed Selector */}
            <div className="flex items-center justify-between md:justify-end gap-3.5 w-full md:w-auto shrink-0 pt-2 md:pt-0 border-t border-slate-50 md:border-t-0">
              
              {/* Speed Multiplier Button */}
              <button
                type="button"
                onClick={changePlaybackSpeed}
                className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-150 rounded-xl text-xs font-black text-slate-600 hover:text-slate-800 transition-all flex items-center gap-1 select-none cursor-pointer"
                title="Tốc độ phát âm"
              >
                <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400 animate-pulse" />
                <span>{playbackSpeed}x</span>
              </button>

              {/* Volume Controller block */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-slate-600" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-16 h-1 bg-slate-100 accent-slate-600 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

          </div>
        </motion.div>
      )}

      {/* Aesthetic help info */}
      <div className="flex items-start gap-1.5 text-[10px] text-slate-400 font-semibold leading-normal">
        <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
        <span className="text-left">
          Mẹo: Học sinh nên chọn nơi yên tĩnh, nói to rõ ràng vào microphone, điều chỉnh tốc độ phát âm (<span className="text-slate-500 font-bold">1.25x</span> hoặc <span className="text-slate-500 font-bold">1.5x</span>) khi nghe lại bài để tăng phản xạ nói tiếng Anh chuẩn.
        </span>
      </div>

    </div>
  );
};
