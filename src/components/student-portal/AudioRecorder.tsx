import React, { useState, useEffect, useRef } from 'react';
import { MicOff } from 'lucide-react';
import { motion } from 'motion/react';
import { createRecorderWithFallback, drawAudioVisualizerFrame } from './audio/audioRecorderUtils';
import {
  AudioCountdownView,
  AudioPlaybackView,
  AudioProcessingView,
  AudioRecordStageView,
} from './audio/AudioRecorderViews';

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

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [recordedDuration, setRecordedDuration] = useState<number>(0);
  const [audioSizeKb, setAudioSizeKb] = useState<number>(0);
  const [dbLevel, setDbLevel] = useState<number>(0);

  const [useDsp, setUseDsp] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(1);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownValue, setCountdownValue] = useState(5);

  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isApple =
      /iPad|iPhone|iPod|Macintosh/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isApple) {
      setUseDsp(false);
    }
  }, []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isRecordingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const playbackAnalyserRef = useRef<AnalyserNode | null>(null);
  const playbackSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const playbackGainRef = useRef<GainNode | null>(null);
  const playbackHighPassRef = useRef<BiquadFilterNode | null>(null);
  const playbackPeakingRef = useRef<BiquadFilterNode | null>(null);
  const playbackCompressorRef = useRef<DynamicsCompressorNode | null>(null);

  const customAudioRef = useRef<HTMLAudioElement | null>(null);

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

  const setupPlaybackAnalysis = () => {
    if (!customAudioRef.current) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }
      const audioCtx = audioContextRef.current;
      if (audioCtx.state === 'suspended') audioCtx.resume();

      if (!playbackSourceRef.current) {
        const source = audioCtx.createMediaElementSource(customAudioRef.current);

        const highPass = audioCtx.createBiquadFilter();
        highPass.type = 'highpass';
        highPass.frequency.setValueAtTime(useDsp ? 180 : 10, audioCtx.currentTime);
        playbackHighPassRef.current = highPass;

        const peaking = audioCtx.createBiquadFilter();
        peaking.type = 'peaking';
        peaking.frequency.setValueAtTime(2400, audioCtx.currentTime);
        peaking.Q.setValueAtTime(1.2, audioCtx.currentTime);
        peaking.gain.setValueAtTime(useDsp ? 3.5 : 0.0, audioCtx.currentTime);
        playbackPeakingRef.current = peaking;

        const compressor = audioCtx.createDynamicsCompressor();
        if (useDsp) {
          compressor.threshold.setValueAtTime(-28, audioCtx.currentTime);
          compressor.knee.setValueAtTime(18, audioCtx.currentTime);
          compressor.ratio.setValueAtTime(3.5, audioCtx.currentTime);
          compressor.attack.setValueAtTime(0.008, audioCtx.currentTime);
          compressor.release.setValueAtTime(0.14, audioCtx.currentTime);
        } else {
          compressor.threshold.setValueAtTime(0, audioCtx.currentTime);
          compressor.knee.setValueAtTime(40, audioCtx.currentTime);
          compressor.ratio.setValueAtTime(1, audioCtx.currentTime);
          compressor.attack.setValueAtTime(0.01, audioCtx.currentTime);
          compressor.release.setValueAtTime(0.1, audioCtx.currentTime);
        }
        playbackCompressorRef.current = compressor;

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(useDsp ? 1.5 : 1.0, audioCtx.currentTime);
        playbackGainRef.current = gainNode;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        playbackAnalyserRef.current = analyser;

        source.connect(highPass);
        highPass.connect(peaking);
        peaking.connect(compressor);
        compressor.connect(gainNode);
        gainNode.connect(analyser);
        analyser.connect(audioCtx.destination);

        playbackSourceRef.current = source;
      }
    } catch (e) {
      console.warn('Could not initialize playback visualizer:', e);
    }
  };

  useEffect(() => {
    if (!audioContextRef.current) return;
    const audioCtx = audioContextRef.current;
    const now = audioCtx.currentTime;
    try {
      playbackGainRef.current?.gain.setTargetAtTime(useDsp ? 1.5 : 1.0, now, 0.05);
      playbackHighPassRef.current?.frequency.setTargetAtTime(useDsp ? 180 : 10, now, 0.05);
      playbackPeakingRef.current?.gain.setTargetAtTime(useDsp ? 3.5 : 0.0, now, 0.05);
      if (playbackCompressorRef.current) {
        playbackCompressorRef.current.threshold.setTargetAtTime(useDsp ? -28 : 0, now, 0.05);
        playbackCompressorRef.current.knee.setTargetAtTime(useDsp ? 18 : 40, now, 0.05);
        playbackCompressorRef.current.ratio.setTargetAtTime(useDsp ? 3.5 : 1, now, 0.05);
        playbackCompressorRef.current.attack.setTargetAtTime(useDsp ? 0.008 : 0.01, now, 0.05);
        playbackCompressorRef.current.release.setTargetAtTime(useDsp ? 0.14 : 0.1, now, 0.05);
      }
    } catch (err) {
      console.warn('Failed to dynamically adjust playback DSP nodes:', err);
    }
  }, [useDsp]);

  const runVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    let phase = 0;
    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      phase += 0.08;
      const activeAnalyser = isRecordingRef.current ? analyserRef.current : playbackAnalyserRef.current;
      const normalizedDb = drawAudioVisualizerFrame({
        canvasCtx,
        width: canvas.width,
        height: canvas.height,
        phase,
        isRecording: isRecordingRef.current,
        isPaused: isPausedRef.current,
        isPlaying: isPlayingRef.current,
        activeAnalyser,
      });
      setDbLevel(normalizedDb);
    };
    draw();
  };

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }
      const audioCtx = audioContextRef.current;
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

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
    setRecordedDuration(0);
    setRecordingTime(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000,
        },
      });
      localStreamRef.current = stream;

      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/ogg')) mimeType = 'audio/ogg';
        else if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
        else mimeType = '';
      }

      startVisualizer(stream);

      const { mediaRecorder, actualMimeType } = createRecorderWithFallback(stream, mimeType);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const recordedBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || actualMimeType || 'audio/webm',
        });
        const url = URL.createObjectURL(recordedBlob);

        let currentStep = 1;
        const interval = setInterval(() => {
          currentStep += 1;
          if (currentStep <= 3) {
            setProcessingStep(currentStep);
          } else {
            clearInterval(interval);
            setIsProcessing(false);
            setProcessingStep(0);

            const reader = new FileReader();
            reader.onloadend = () => {
              const base64data = reader.result as string;
              setAudioUrl(url);
              setAudioSizeKb(Math.round(recordedBlob.size / 1024));
              onAudioSave(base64data);
            };
            reader.readAsDataURL(recordedBlob);
          }
        }, 1200);

        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((track) => track.stop());
          localStreamRef.current = null;
        }
        stopVisualizer();
      };

      setIsCountingDown(true);
      setCountdownValue(5);

      let count = 5;
      countdownIntervalRef.current = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdownValue(count);
        } else {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          setIsCountingDown(false);
          mediaRecorder.start(250);
          setIsRecording(true);
          timerRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
        }
      }, 1000);
    } catch (err) {
      console.error('Microphone access error:', err);
      setError(
        'TutorFlow không thể truy cập microphone. Vui lòng kiểm tra lại quyền truy cập thiết bị hoặc cổng kết nối tai nghe của bạn.'
      );
    }
  };

  const skipCountdown = () => {
    if (isCountingDown && mediaRecorderRef.current) {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      setIsCountingDown(false);
      mediaRecorderRef.current.start(250);
      setIsRecording(true);
      timerRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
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
      timerRef.current = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setIsProcessing(true);
      setProcessingStep(1);
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      setRecordedDuration(recordingTime > 0 ? recordingTime : 1);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleClear = () => {
    setAudioUrl(null);
    setError('');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setRecordedDuration(0);
    setAudioSizeKb(0);
    setDbLevel(0);
    setIsCountingDown(false);
    setCountdownValue(5);
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    playbackSourceRef.current = null;
    playbackAnalyserRef.current = null;
    playbackGainRef.current = null;
    playbackHighPassRef.current = null;
    playbackPeakingRef.current = null;
    playbackCompressorRef.current = null;

    if (onClearAudio) onClearAudio();
  };

  const togglePlay = () => {
    if (!customAudioRef.current) return;
    setupPlaybackAnalysis();
    if (isPlaying) {
      customAudioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (!animationFrameRef.current) {
        setTimeout(runVisualizer, 50);
      }
      customAudioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.error('Audio playback error:', err));
    }
  };

  const triggerDownload = () => {
    if (!audioUrl) return;
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `TutorFlow_VoiceHomework_${Date.now()}.webm`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const effectiveDuration =
    duration && isFinite(duration) && duration > 0 ? duration : recordedDuration > 0 ? recordedDuration : 5;

  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      stopVisualizer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-xs relative overflow-hidden transition-all duration-300">
      <div
        className={`absolute top-0 right-0 w-[220px] h-[220px] rounded-full filter blur-[80px] pointer-events-none -z-10 transition-all duration-1000 ${
          isRecording
            ? isPaused
              ? 'bg-amber-100/30'
              : 'bg-rose-100/30'
            : isPlaying
            ? 'bg-cyan-100/30'
            : 'bg-indigo-100/30'
        }`}
      />

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-start gap-3 p-4 bg-rose-50 border border-rose-100 text-rose-800 text-xs font-bold rounded-2xl leading-relaxed animate-pulse"
        >
          <MicOff className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="text-left space-y-1">
            <p className="font-extrabold text-sm text-rose-800">Cần cấp quyền microphone</p>
            <p className="text-rose-700/90 font-medium">{error}</p>
          </div>
        </motion.div>
      )}

      {!audioUrl && !isProcessing && !isCountingDown && (
        <AudioRecordStageView
          isRecording={isRecording}
          isPaused={isPaused}
          recordingTime={recordingTime}
          dbLevel={dbLevel}
          canvasRef={canvasRef}
          onStartRecording={startRecording}
          onPauseRecording={pauseRecording}
          onResumeRecording={resumeRecording}
          onStopRecording={stopRecording}
        />
      )}

      {isCountingDown && <AudioCountdownView countdownValue={countdownValue} onSkip={skipCountdown} />}

      {isProcessing && <AudioProcessingView processingStep={processingStep} />}

      {audioUrl && !isProcessing && (
        <AudioPlaybackView
          audioUrl={audioUrl}
          audioSizeKb={audioSizeKb}
          isPlaying={isPlaying}
          currentTime={currentTime}
          effectiveDuration={effectiveDuration}
          customAudioRef={customAudioRef}
          canvasRef={canvasRef}
          onDownload={triggerDownload}
          onClear={handleClear}
          onTogglePlay={togglePlay}
          onTimeUpdate={() => customAudioRef.current && setCurrentTime(customAudioRef.current.currentTime)}
          onLoadedMetadata={() => {
            const d = customAudioRef.current?.duration;
            if (d && isFinite(d) && d > 0) setDuration(d);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
            if (customAudioRef.current) customAudioRef.current.currentTime = 0;
            stopVisualizer();
          }}
          onTimelineChange={(e) => {
            const targetTime = parseFloat(e.target.value);
            setCurrentTime(targetTime);
            if (customAudioRef.current) customAudioRef.current.currentTime = targetTime;
          }}
        />
      )}
    </div>
  );
};
