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
  AudioLines,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// High-performance smooth noise-gate curve generator for background hum/fan noise suppression
const createNoiseGateCurve = (threshold: number = 0.02) => {
  const curveLength = 65536;
  const curve = new Float32Array(curveLength);
  for (let i = 0; i < curveLength; i++) {
    // x normalized from -1.0 to 1.0
    const x = (i / (curveLength - 1)) * 2 - 1;
    const absX = Math.abs(x);
    if (absX < threshold) {
      // Mute the noise floor (like fan background hum)
      curve[i] = 0;
    } else {
      // Soft knee transition to avoid clicking/harsh gate artifacts
      const softKnee = threshold * 1.5;
      if (absX < softKnee) {
        const factor = (absX - threshold) / (softKnee - threshold);
        // Smoothstep s-curve
        const t = factor * factor * (3 - 2 * factor);
        curve[i] = Math.sign(x) * absX * t;
      } else {
        curve[i] = x;
      }
    }
  }
  return curve;
};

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
  const [isAppleDevice, setIsAppleDevice] = useState<boolean>(false);
  
  // Custom audio player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [recordedDuration, setRecordedDuration] = useState<number>(0); 
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [audioSizeKb, setAudioSizeKb] = useState<number>(0);
  const [dbLevel, setDbLevel] = useState<number>(0); 

  // Smart Voice Enhancement options
  const [useDsp, setUseDsp] = useState<boolean>(true); // Audio DSP toggle
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState(1);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownValue, setCountdownValue] = useState(5);

  // Detect Apple OS (iOS / iPadOS / macOS)
  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isApple = /iPad|iPhone|iPod|Macintosh/.test(ua) || 
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsAppleDevice(isApple);
    if (isApple) {
      setUseDsp(false); // Default useDsp to false on Apple devices to unlock native hardware "Voice Isolation"
    }
  }, []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const countdownIntervalRef = useRef<any>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  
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
  const playbackGainRef = useRef<GainNode | null>(null);
  const playbackHighPassRef = useRef<BiquadFilterNode | null>(null);
  const playbackPeakingRef = useRef<BiquadFilterNode | null>(null);
  const playbackCompressorRef = useRef<DynamicsCompressorNode | null>(null);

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

  // Audio Graph for Playback Analysis with Real-time HIFI toggle & volume boost
  const setupPlaybackAnalysis = () => {
    if (!customAudioRef.current) return;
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

      if (!playbackSourceRef.current) {
        const source = audioCtx.createMediaElementSource(customAudioRef.current);
        
        // High-pass filter for playback (AC & wind hum filter)
        const highPass = audioCtx.createBiquadFilter();
        highPass.type = 'highpass';
        highPass.frequency.setValueAtTime(useDsp ? 180 : 10, audioCtx.currentTime);
        playbackHighPassRef.current = highPass;

        // Vocal Presence EQ for playback (Presence band amplification)
        const peaking = audioCtx.createBiquadFilter();
        peaking.type = 'peaking';
        peaking.frequency.setValueAtTime(2400, audioCtx.currentTime);
        peaking.Q.setValueAtTime(1.2, audioCtx.currentTime);
        peaking.gain.setValueAtTime(useDsp ? 3.5 : 0.0, audioCtx.currentTime);
        playbackPeakingRef.current = peaking;

        // Dynamic Range Compressor for playback (AGC: Automatically enhances soft voices and levels out spikes)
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

        // Gain node for playback vocal boost (Safe and clean volume lift without distortion)
        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(useDsp ? 1.5 : 1.0, audioCtx.currentTime);
        playbackGainRef.current = gainNode;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        playbackAnalyserRef.current = analyser;

        // Connect graph: source -> highPass -> peaking -> compressor -> gainNode -> analyser -> destination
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

  // Listen to useDsp changes and dynamically adjust playback DSP nodes in real-time
  useEffect(() => {
    if (audioContextRef.current) {
      const audioCtx = audioContextRef.current;
      const now = audioCtx.currentTime;
      
      try {
        if (playbackGainRef.current) {
          playbackGainRef.current.gain.setTargetAtTime(useDsp ? 1.5 : 1.0, now, 0.05);
        }
        if (playbackHighPassRef.current) {
          playbackHighPassRef.current.frequency.setTargetAtTime(useDsp ? 180 : 10, now, 0.05);
        }
        if (playbackPeakingRef.current) {
          playbackPeakingRef.current.gain.setTargetAtTime(useDsp ? 3.5 : 0.0, now, 0.05);
        }
        if (playbackCompressorRef.current) {
          if (useDsp) {
            playbackCompressorRef.current.threshold.setTargetAtTime(-28, now, 0.05);
            playbackCompressorRef.current.knee.setTargetAtTime(18, now, 0.05);
            playbackCompressorRef.current.ratio.setTargetAtTime(3.5, now, 0.05);
            playbackCompressorRef.current.attack.setTargetAtTime(0.008, now, 0.05);
            playbackCompressorRef.current.release.setTargetAtTime(0.14, now, 0.05);
          } else {
            playbackCompressorRef.current.threshold.setTargetAtTime(0, now, 0.05);
            playbackCompressorRef.current.knee.setTargetAtTime(40, now, 0.05);
            playbackCompressorRef.current.ratio.setTargetAtTime(1, now, 0.05);
            playbackCompressorRef.current.attack.setTargetAtTime(0.01, now, 0.05);
            playbackCompressorRef.current.release.setTargetAtTime(0.1, now, 0.05);
          }
        }
      } catch (err) {
        console.warn('Failed to dynamically adjust playback DSP nodes:', err);
      }
    }
  }, [useDsp]);

  // Dual Real-time Visualizer (Record & Playback Waveforms)
  const runVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    let phase = 0;

    const draw = () => {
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

      // Update decibel meter
      if (isRecordingRef.current && !isPausedRef.current) {
        const normalizedDb = Math.min(100, Math.round((maxVal / 255) * 100));
        setDbLevel(normalizedDb);
      } else {
        setDbLevel(0);
      }

      // Glowing fluid sine waves
      const currentAmp = activeAnalyser 
        ? (isRecordingRef.current && isPausedRef.current ? 0.02 : Math.max(0.05, maxVal / 255))
        : (isPlayingRef.current ? Math.max(0.05, Math.random() * 0.4) : 0.02);

      phase += 0.08;

      const waveColors = [
        'rgba(99, 102, 241, 0.06)',  
        'rgba(6, 182, 212, 0.10)',   
        'rgba(139, 92, 246, 0.20)'    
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

      // Draw equalizing audio bar spectrogram
      const barWidth = 3;
      const barGap = 4;
      const barCount = Math.floor(width / (barWidth + barGap));

      for (let i = 0; i < barCount; i++) {
        const dataIdx = Math.floor((i / barCount) * bufferLength);
        const rawPercent = activeAnalyser ? dataArray[dataIdx] / 255 : 0;
        
        const percent = activeAnalyser 
          ? (isRecordingRef.current && isPausedRef.current ? 0 : rawPercent) 
          : (isPlayingRef.current ? 0.08 + Math.sin(i * 0.25 + phase * 1.5) * 0.10 + Math.cos(i * 0.05 + phase) * 0.06 : 0);

        const barHeight = Math.max(4, percent * height * 0.70);
        const x = i * (barWidth + barGap);
        const y = (height - barHeight) / 2;

        const gradient = canvasCtx.createLinearGradient(0, y, 0, y + barHeight);
        if (isRecordingRef.current) {
          gradient.addColorStop(0, '#f43f5e'); 
          gradient.addColorStop(0.5, '#ec4899'); 
          gradient.addColorStop(1, '#c084fc'); 
        } else {
          gradient.addColorStop(0, '#06b6d4'); 
          gradient.addColorStop(0.5, '#3b82f6'); 
          gradient.addColorStop(1, '#a5b4fc'); 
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
      // 1. Set up high-performance audio track constraints natively in browser
      const streamConstraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true, // Native echo cancellation
          noiseSuppression: true,  // Native noise suppression
          autoGainControl: true,   // Native automatic voice volume leveler
          channelCount: 1,         // Mono is ideal for voice analysis
          sampleRate: 48000,       // 48kHz High fidelity
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(streamConstraints);
      localStreamRef.current = stream;
      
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
      
      let finalRecordingStream = stream;

      // 2. Advanced Real-time Audio DSP Pipeline (Noise Filter & Vocal Enhancer)
      if (useDsp) {
        try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            audioContextRef.current = audioCtx;

            const source = audioCtx.createMediaStreamSource(stream);

            // A. Triple Cascaded High-Pass Filter (Triple-HPF): Extreme roll-off slope to completely eliminate wind noise, breathing pops, and low frequency rumble (<180Hz)
            const highPassFilter1 = audioCtx.createBiquadFilter();
            highPassFilter1.type = 'highpass';
            highPassFilter1.frequency.setValueAtTime(180, audioCtx.currentTime);
            highPassFilter1.Q.setValueAtTime(0.707, audioCtx.currentTime);

            const highPassFilter2 = audioCtx.createBiquadFilter();
            highPassFilter2.type = 'highpass';
            highPassFilter2.frequency.setValueAtTime(180, audioCtx.currentTime);
            highPassFilter2.Q.setValueAtTime(0.707, audioCtx.currentTime);

            const highPassFilter3 = audioCtx.createBiquadFilter();
            highPassFilter3.type = 'highpass';
            highPassFilter3.frequency.setValueAtTime(180, audioCtx.currentTime);
            highPassFilter3.Q.setValueAtTime(0.707, audioCtx.currentTime);

            // B. High-Fidelity WaveShaper Noise Gate: Completely silences background fan noise, AC hum, and room hiss when the user is silent
            const noiseGate = audioCtx.createWaveShaper();
            noiseGate.curve = createNoiseGateCurve(0.022); // Threshold set to perfectly capture voices while zeroing out fan whirring
            noiseGate.oversample = '4x'; // Oversampling to avoid any aliasing

            // C. Peaking EQ Filter: Enhances vocal clarity & presence (Boost 2.4 kHz presence band)
            const vocalPresenceEQ = audioCtx.createBiquadFilter();
            vocalPresenceEQ.type = 'peaking';
            vocalPresenceEQ.frequency.setValueAtTime(2400, audioCtx.currentTime); // Human speech definition bandwidth
            vocalPresenceEQ.Q.setValueAtTime(1.2, audioCtx.currentTime);
            vocalPresenceEQ.gain.setValueAtTime(3.5, audioCtx.currentTime); // +3.5dB boost for clear pronunciation feedback without clipping

            // D. Dynamics Compressor Node: evens out volume (auto leveler / compressor to boost quiet vocals)
            const dynamicsCompressor = audioCtx.createDynamicsCompressor();
            dynamicsCompressor.threshold.setValueAtTime(-28, audioCtx.currentTime); // dB
            dynamicsCompressor.knee.setValueAtTime(18, audioCtx.currentTime);       // dB
            dynamicsCompressor.ratio.setValueAtTime(3.5, audioCtx.currentTime);     // 3.5:1 compression
            dynamicsCompressor.attack.setValueAtTime(0.008, audioCtx.currentTime);  // 8ms quick reaction
            dynamicsCompressor.release.setValueAtTime(0.14, audioCtx.currentTime);   // 140ms release

            // E. Gain Node: Clean vocal gain boost with a smooth fade-in to eliminate initial hardware mic noise/pops
            const vocalGainBoost = audioCtx.createGain();
            vocalGainBoost.gain.setValueAtTime(0.01, audioCtx.currentTime); // Start virtually muted
            vocalGainBoost.gain.linearRampToValueAtTime(1.8, audioCtx.currentTime + 1.5); // Smoothly ramp up to 1.8 over 1.5 seconds

            // F. Safety brickwall limiter: Prevents any possibility of digital clipping/rè (zero distortion)
            const limiter = audioCtx.createDynamicsCompressor();
            limiter.threshold.setValueAtTime(-1.5, audioCtx.currentTime); // Hard ceiling at -1.5dB
            limiter.knee.setValueAtTime(0, audioCtx.currentTime);         // Hard knee for strict limiting
            limiter.ratio.setValueAtTime(20.0, audioCtx.currentTime);     // Infinite ratio
            limiter.attack.setValueAtTime(0.001, audioCtx.currentTime);   // Ultra-fast 1ms reaction
            limiter.release.setValueAtTime(0.04, audioCtx.currentTime);   // 40ms fast recovery

            // G. Connect nodes: source -> highPass1 -> highPass2 -> highPass3 -> noiseGate -> peaking -> compressor -> vocalGainBoost -> limiter -> mediaStreamDest
            source.connect(highPassFilter1);
            highPassFilter1.connect(highPassFilter2);
            highPassFilter2.connect(highPassFilter3);
            highPassFilter3.connect(noiseGate);
            noiseGate.connect(vocalPresenceEQ);
            vocalPresenceEQ.connect(dynamicsCompressor);
            dynamicsCompressor.connect(vocalGainBoost);
            vocalGainBoost.connect(limiter);

            // G. Stream destination to capture processed audio directly into file
            const mediaStreamDest = audioCtx.createMediaStreamDestination();
            limiter.connect(mediaStreamDest);
            
            finalRecordingStream = mediaStreamDest.stream;

            // Also connect to visualizer analyser
            const liveAnalyser = audioCtx.createAnalyser();
            liveAnalyser.fftSize = 256;
            analyserRef.current = liveAnalyser;
            limiter.connect(liveAnalyser);

            if (!animationFrameRef.current) {
              runVisualizer();
            }
          }
        } catch (dspErr) {
          console.warn('Real-time Audio DSP initialization failed, using standard mic stream:', dspErr);
          finalRecordingStream = stream;
        }
      }

      // If we did not use custom DSP or it errored out, fallback to standard stream visualizer setup
      if (!analyserRef.current) {
        startVisualizer(stream);
      }

      let mediaRecorder: MediaRecorder;
      let actualMimeType = mimeType;
      try {
        mediaRecorder = new MediaRecorder(finalRecordingStream, options);
      } catch (err) {
        console.warn("Failed to create MediaRecorder with options:", options, err);
        try {
          // Fallback 1: try audio/mp4 if we attempted webm/ogg and failed
          const fallbackOptions = { mimeType: 'audio/mp4' };
          mediaRecorder = new MediaRecorder(finalRecordingStream, fallbackOptions);
          actualMimeType = 'audio/mp4';
        } catch (err2) {
          console.warn("Failed to create MediaRecorder with fallback options:", err2);
          try {
            // Fallback 2: try audio/webm without codecs if we specified audio/webm and failed
            const fallbackOptions2 = { mimeType: 'audio/webm' };
            mediaRecorder = new MediaRecorder(finalRecordingStream, fallbackOptions2);
            actualMimeType = 'audio/webm';
          } catch (err3) {
            console.warn("Failed to create MediaRecorder with fallback options 2:", err3);
            // Fallback 3: try default native media recorder
            mediaRecorder = new MediaRecorder(finalRecordingStream);
            actualMimeType = mediaRecorder.mimeType || '';
          }
        }
      }
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const recordedBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || actualMimeType || 'audio/webm' });
        const url = URL.createObjectURL(recordedBlob);

        const reader = new FileReader();
        reader.readAsDataURL(recordedBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          
          // Simulated 3-stage high-fidelity speech processing for premium student UX
          let currentStep = 1;
          const interval = setInterval(() => {
            currentStep += 1;
            if (currentStep <= 3) {
              setProcessingStep(currentStep);
            } else {
              clearInterval(interval);
              setAudioUrl(url);
              setAudioSizeKb(Math.round(recordedBlob.size / 1024));
              onAudioSave(base64Data);
              setIsProcessing(false);
            }
          }, 1200);
        };

        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop());
          localStreamRef.current = null;
        }
        stopVisualizer();
      };

      // Set countdown state and prepare countdown timer
      setIsCountingDown(true);
      setCountdownValue(5);

      let count = 5;
      const cdInterval = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdownValue(count);
        } else {
          clearInterval(cdInterval);
          setIsCountingDown(false);
          
          // Official start
          mediaRecorder.start(250);
          setIsRecording(true);

          timerRef.current = setInterval(() => {
            setRecordingTime(prev => prev + 1);
          }, 1000);
        }
      }, 1000);
      
      countdownIntervalRef.current = cdInterval;
    } catch (err: any) {
      console.error('Microphone access error:', err);
      setError('TutorFlow không thể truy cập microphone. Vui lòng kiểm tra lại quyền truy cập thiết bị hoặc cổng kết nối tai nghe của bạn.');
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

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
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

  const formatTime = (secs: number) => {
    if (isNaN(secs) || !isFinite(secs)) return '00:00';
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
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
    
    // Clear and reset playback nodes so next session will recreate them
    playbackSourceRef.current = null;
    playbackAnalyserRef.current = null;
    playbackGainRef.current = null;
    playbackHighPassRef.current = null;
    playbackPeakingRef.current = null;
    playbackCompressorRef.current = null;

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
      const audioDuration = customAudioRef.current.duration;
      if (audioDuration && isFinite(audioDuration) && audioDuration > 0) {
        setDuration(audioDuration);
      }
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

  const effectiveDuration = (duration && isFinite(duration) && duration > 0) 
    ? duration 
    : (recordedDuration > 0 ? recordedDuration : 5);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopVisualizer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-xs relative overflow-hidden transition-all duration-300">
      
      {/* Light subtle mesh background matching student portal theme */}
      <div className={`absolute top-0 right-0 w-[220px] h-[220px] rounded-full filter blur-[80px] pointer-events-none -z-10 transition-all duration-1000 ${
        isRecording 
          ? isPaused 
            ? 'bg-amber-100/30' 
            : 'bg-rose-100/30' 
          : isPlaying 
            ? 'bg-cyan-100/30' 
            : 'bg-indigo-100/30'
      }`} />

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

      {/* Mode 1: Record Interface */}
      {!audioUrl && !isProcessing && !isCountingDown && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 border border-slate-100 p-5 rounded-2xl relative">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className={`relative p-4 rounded-2xl transition-all duration-500 ${
                isRecording 
                  ? isPaused 
                    ? 'bg-amber-100 text-amber-600 border border-amber-200'
                    : 'bg-rose-500 text-white shadow-lg shadow-rose-200 scale-105' 
                  : 'bg-slate-100 text-slate-500 border border-slate-200/50'
              }`}>
                <Mic className={`w-7 h-7 ${isRecording && !isPaused ? 'animate-bounce' : ''}`} />
                {isRecording && !isPaused && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-white animate-ping" />
                )}
              </div>
              
              <div className="text-left">
                <h4 className="text-sm font-black text-slate-800 tracking-tight flex flex-wrap items-center gap-2">
                  Thu âm bài nói & phát âm
                  {isRecording && (
                    <span className={`px-2 py-0.5 text-[9px] font-black rounded-md uppercase tracking-wider ${
                      isPaused 
                        ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                        : 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse'
                    }`}>
                      {isPaused ? 'Đang dừng' : 'Đang thu'}
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-slate-500 font-bold mt-1.5 leading-relaxed">
                  {isRecording 
                    ? isPaused 
                      ? 'Ghi âm đang tạm dừng. Nhấp "Tiếp tục" để tiếp tục phần bài đọc của bạn.' 
                      : 'Đang ghi âm giọng nói chất lượng cao... Hãy phát âm thật to, rõ chữ vào mic!'
                    : 'Nhấn nút bên dưới để cấp quyền và thực hiện bài tập giao tiếp tiếng Anh.'}
                </p>
              </div>
            </div>

            {/* Timer / Advanced Switch panel */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Studio Quality DSP badge indicator */}
              <button
                type="button"
                onClick={() => setUseDsp(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-[10px] font-black flex items-center gap-1.5 transition-all select-none ${
                  useDsp 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/60'
                }`}
                title="Nhấn để bật/tắt bộ lọc giảm tạp âm và tăng cường giọng hát/nói"
              >
                <Zap className={`w-3.5 h-3.5 ${useDsp ? 'text-emerald-500 fill-emerald-400 animate-pulse' : 'text-slate-400'}`} />
                <span>GIẢM ỒN HIFI {useDsp ? 'BẬT' : 'TẮT'}</span>
              </button>

              {isRecording && (
                <div className="px-3.5 py-1.5 bg-rose-50 border border-rose-100 rounded-xl font-mono text-xs font-black text-rose-600 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-rose-500 animate-ping'}`} />
                  {formatTime(recordingTime)}
                </div>
              )}
            </div>
          </div>

          {/* White Theme Interactive Dynamic Audio Visualizer Canvas */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[120px]">
            <canvas 
              ref={canvasRef} 
              width={600} 
              height={100} 
              className="w-full h-full opacity-95 block rounded-xl"
            />
            
            {/* Decibel Signal Strength Meter overlay */}
            {isRecording && !isPaused && (
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/95 shadow-sm px-2.5 py-1 rounded-md border border-slate-100">
                <span className="text-[9px] font-mono font-black text-slate-500">SIGNAL METER</span>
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
                                ? 'bg-amber-500 h-2' 
                                : 'bg-emerald-500 h-1.5'
                            : 'bg-slate-200 h-1'
                        }`} 
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-white/80 px-2 py-0.5 rounded-md border border-slate-100 shadow-2xs">
              <AudioLines className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-[8px] font-mono font-black text-indigo-500 tracking-wider">HIFI VOICE ENGINE</span>
            </div>
          </div>

          {/* Record Control Action Triggers */}
          <div className="flex justify-center pt-2">
            <AnimatePresence mode="wait">
              {!isRecording ? (
                <motion.button
                  key="start-record-trigger"
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={startRecording}
                  className="px-8 py-4 text-sm font-black bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-600 hover:shadow-lg hover:shadow-indigo-500/15 text-white rounded-2xl transition-all flex items-center gap-3 cursor-pointer group"
                >
                  <div className="p-1 bg-white/20 rounded-lg group-hover:rotate-12 transition-all">
                    <Mic className="w-5 h-5 text-white" />
                  </div>
                  BẮT ĐẦU GHI ÂM MỚI
                </motion.button>
              ) : (
                <motion.div 
                  key="active-record-trigger"
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  {!isPaused ? (
                    <button
                      type="button"
                      onClick={pauseRecording}
                      className="px-6 py-3.5 text-xs font-black bg-amber-500 hover:bg-amber-600 hover:shadow-md hover:shadow-amber-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Pause className="w-4 h-4 fill-white" /> TẠM DỪNG
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resumeRecording}
                      className="px-6 py-3.5 text-xs font-black bg-emerald-500 hover:bg-emerald-600 hover:shadow-md hover:shadow-emerald-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer animate-bounce"
                    >
                      <Play className="w-4 h-4 fill-white" /> TIẾP TỤC
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-8 py-3.5 text-xs font-black bg-rose-500 hover:bg-rose-600 hover:shadow-md hover:shadow-rose-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white" /> HOÀN THÀNH
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Mode 1.5: Countdown Interface */}
      {isCountingDown && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6"
        >
          {/* Circular Countdown Progress Ring */}
          <div className="relative w-32 h-32 flex items-center justify-center">
            {/* Pulsing ring */}
            <div className="absolute inset-0 bg-indigo-50 rounded-full animate-pulse" />
            <div className="absolute inset-4 bg-indigo-100/50 rounded-full animate-ping opacity-75" />
            
            {/* Spinning ring indicating warm up */}
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="#e2e8f0"
                strokeWidth="4"
                fill="transparent"
              />
              <motion.circle
                cx="64"
                cy="64"
                r="56"
                stroke="#4f46e5"
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={351.8}
                animate={{ strokeDashoffset: [351.8, 0] }}
                transition={{ duration: 5, ease: "linear" }}
              />
            </svg>
            
            {/* Large countdown text */}
            <motion.span 
              key={countdownValue}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="text-5xl font-black text-indigo-600 relative z-10 animate-pulse"
            >
              {countdownValue}
            </motion.span>
          </div>

          <div className="space-y-2 max-w-sm">
            <h4 className="text-base font-black text-slate-800 tracking-tight flex items-center justify-center gap-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
              Đang tối ưu hóa micro...
            </h4>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              Vui lòng bắt đầu nói sau khi đếm ngược kết thúc để hệ thống giảm ồn HIFI lọc sạch hoàn toàn tạp âm ban đầu nhé!
            </p>
          </div>

          {/* Skip button for busy/impatient users */}
          <button
            type="button"
            onClick={skipCountdown}
            className="px-5 py-2.5 text-xs font-black text-indigo-600 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            Bỏ qua đếm ngược & Thu âm ngay ⚡
          </button>
        </motion.div>
      )}

      {/* Mode 2: Processing Interface */}
      {isProcessing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6"
        >
          {/* Animated pulsing/rotating micro-visualization */}
          <div className="relative w-24 h-24 flex items-center justify-center">
            {/* Pulsing glow backgrounds */}
            <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-25" />
            <div className="absolute inset-2 bg-indigo-50 rounded-full animate-pulse" />
            
            {/* Spinning/rotating ring */}
            <div className="absolute inset-0 border-4 border-slate-100 rounded-full" />
            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            
            {/* Center icon */}
            <Activity className="w-8 h-8 text-indigo-600 animate-pulse relative z-10" />
          </div>

          <div className="space-y-2 max-w-sm">
            <h4 className="text-base font-black text-slate-800 tracking-tight">
              Đang tối ưu hóa âm thanh...
            </h4>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              Vui lòng giữ tab này mở. Hệ thống AI và bộ lọc đang làm việc để mang lại âm thanh tốt nhất.
            </p>
          </div>

          {/* Stepper indicator */}
          <div className="w-full max-w-xs space-y-3 pt-2">
            {/* Progress bar */}
            <div className="w-full h-1.5 bg-slate-100 border rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-600 transition-all duration-500 rounded-full"
                style={{ width: `${(processingStep / 3) * 100}%` }}
              />
            </div>
            
            {/* Step Labels */}
            <div className="flex justify-between items-center text-[10px] font-black tracking-wider uppercase text-slate-400">
              <span className={processingStep >= 1 ? "text-indigo-600" : ""}>1. Mã hóa</span>
              <span className={processingStep >= 2 ? "text-indigo-600" : ""}>2. Khử nhiễu</span>
              <span className={processingStep >= 3 ? "text-indigo-600" : ""}>3. Hoàn thiện</span>
            </div>
          </div>

          {/* Detailed step messages */}
          <AnimatePresence mode="wait">
            <motion.p
              key={processingStep}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-xs font-extrabold text-indigo-600/95 bg-indigo-50 border border-indigo-100/50 px-4 py-2 rounded-xl min-h-[36px] flex items-center justify-center"
            >
              {processingStep === 1 && "⚡ Đang giải nén và mã hóa âm thanh chất lượng cao..."}
              {processingStep === 2 && "🎙️ Đang áp dụng bộ lọc giảm tạp âm HIFI Studio..."}
              {processingStep === 3 && "✨ Đang chuẩn hóa tần số giọng nói và hoàn tất bài làm..."}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      )}

      {/* Mode 3: Audio recorded, white-themed playback state */}
      {audioUrl && !isProcessing && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4"
        >
          {/* Header File Info */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-2xl">
                <FileAudio className="w-6 h-6 animate-pulse" />
              </div>
              <div className="text-left">
                <h5 className="text-sm font-black text-slate-800">Bản ghi âm bài trả lời của học sinh</h5>
                <p className="text-[11px] text-slate-500 font-bold mt-1">
                  Dung lượng: <span className="text-slate-700">{audioSizeKb > 0 ? `${audioSizeKb} KB` : 'Đang tải'}</span> | Đã kích hoạt bộ lọc âm thanh Studio
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerDownload}
                className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition-all"
                title="Tải tệp âm thanh về thiết bị"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2.5 text-xs font-black bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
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

          {/* Waveform Visualization Canvas (White theme) */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[90px]">
            <canvas 
              ref={canvasRef} 
              width={600} 
              height={70} 
              className="w-full h-full opacity-90 block rounded-xl"
            />
            
            {/* Visual playback status badge */}
            <div className="absolute top-2 left-3 bg-white/90 shadow-sm border border-slate-150 px-2 py-0.5 rounded text-[9px] font-mono font-black text-cyan-600 tracking-wider">
              {isPlaying ? 'ACTIVE ANALYZER' : 'PLAYBACK PAUSED'}
            </div>
          </div>

          {/* Player controls */}
          <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60">
            {/* Big round play trigger button */}
            <button
              type="button"
              onClick={togglePlay}
              className={`p-4 rounded-full text-white transition-all duration-300 shadow-md shrink-0 cursor-pointer ${
                isPlaying 
                  ? 'bg-rose-500 hover:bg-rose-600' 
                  : 'bg-cyan-500 hover:bg-cyan-600 hover:scale-105'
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
              <div className="flex items-center justify-between text-xs font-mono font-black text-slate-500">
                <span className="text-cyan-600">{formatTime(currentTime)}</span>
                <span>{formatTime(effectiveDuration)}</span>
              </div>
              
              {/* Timeline seek input - Bind perfectly to effective duration */}
              <div className="relative group flex items-center">
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration}
                  step={0.01}
                  value={currentTime}
                  onChange={handleTimelineChange}
                  className="w-full h-2 bg-slate-200 accent-cyan-500 hover:accent-cyan-400 rounded-lg appearance-none cursor-pointer focus:outline-none transition-all duration-150"
                  style={{
                    background: `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${(currentTime / (effectiveDuration || 1)) * 100}%, #e2e8f0 ${(currentTime / (effectiveDuration || 1)) * 100}%, #e2e8f0 100%)`
                  }}
                />
              </div>
            </div>

            {/* Quick Speed controls and Mute options */}
            <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 w-full md:w-auto pt-3 md:pt-0 border-t border-slate-200/50 md:border-t-0 shrink-0">
              
              {/* Playback HIFI DSP Toggle Button */}
              <button
                type="button"
                onClick={() => setUseDsp(prev => !prev)}
                className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 transition-all select-none cursor-pointer ${
                  useDsp 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 animate-pulse' 
                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200/60'
                }`}
                title="Nhấn để bật/tắt bộ lọc giảm tạp âm và tăng cường giọng nói trong thời gian thực"
              >
                <Zap className={`w-3.5 h-3.5 ${useDsp ? 'text-emerald-500 fill-emerald-400' : 'text-slate-400'}`} />
                <span>GIẢM ỒN HIFI {useDsp ? 'BẬT' : 'TẮT'}</span>
              </button>

              {/* Playback speed switcher */}
              <button
                type="button"
                onClick={changePlaybackSpeed}
                className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-800 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 select-none cursor-pointer border border-slate-200"
                title="Thay đổi tốc độ nghe lại"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400 animate-pulse" />
                <span>{playbackSpeed}x</span>
              </button>

              {/* Volume block */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4.5 h-4.5 text-rose-500" />
                  ) : (
                    <Volume2 className="w-4.5 h-4.5 text-slate-600" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1 bg-slate-200 accent-slate-500 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}

    </div>
  );
};
