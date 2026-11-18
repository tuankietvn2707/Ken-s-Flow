export const formatAudioTime = (secs: number): string => {
  if (isNaN(secs) || !isFinite(secs)) return '00:00';
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export interface VisualizerDrawParams {
  canvasCtx: CanvasRenderingContext2D;
  width: number;
  height: number;
  phase: number;
  isRecording: boolean;
  isPaused: boolean;
  isPlaying: boolean;
  activeAnalyser: AnalyserNode | null;
}

export const drawAudioVisualizerFrame = ({
  canvasCtx,
  width,
  height,
  phase,
  isRecording,
  isPaused,
  isPlaying,
  activeAnalyser,
}: VisualizerDrawParams): number => {
  canvasCtx.clearRect(0, 0, width, height);

  const bufferLength = activeAnalyser ? activeAnalyser.frequencyBinCount : 128;
  const dataArray = new Uint8Array(bufferLength);

  let maxVal = 0;
  if (activeAnalyser) {
    activeAnalyser.getByteFrequencyData(dataArray);
    for (let i = 0; i < bufferLength; i++) {
      if (dataArray[i] > maxVal) maxVal = dataArray[i];
    }
  }

  const normalizedDb =
    isRecording && !isPaused ? Math.min(100, Math.round((maxVal / 255) * 100)) : 0;

  const currentAmp = activeAnalyser
    ? isRecording && isPaused
      ? 0.02
      : Math.max(0.05, maxVal / 255)
    : isPlaying
    ? Math.max(0.05, Math.random() * 0.4)
    : 0.02;

  const waveColors = [
    'rgba(99, 102, 241, 0.06)',
    'rgba(6, 182, 212, 0.10)',
    'rgba(139, 92, 246, 0.20)',
  ];

  for (let w = 0; w < 3; w++) {
    canvasCtx.beginPath();
    canvasCtx.lineWidth = w === 2 ? 3 : 1.5;
    canvasCtx.strokeStyle = waveColors[w];

    const amplitude = currentAmp * height * 0.45;
    const offset = (w * Math.PI) / 3;

    for (let x = 0; x < width; x++) {
      const angle = (x / width) * Math.PI * 4 + phase + offset;
      const y = height / 2 + Math.sin(angle) * amplitude * Math.sin((x / width) * Math.PI);
      if (x === 0) canvasCtx.moveTo(x, y);
      else canvasCtx.lineTo(x, y);
    }
    canvasCtx.stroke();
  }

  const barWidth = 3;
  const barGap = 4;
  const barCount = Math.floor(width / (barWidth + barGap));

  for (let i = 0; i < barCount; i++) {
    const dataIdx = Math.floor((i / barCount) * bufferLength);
    const rawPercent = activeAnalyser ? dataArray[dataIdx] / 255 : 0;

    const percent = activeAnalyser
      ? isRecording && isPaused
        ? 0
        : rawPercent
      : isPlaying
      ? 0.08 + Math.sin(i * 0.25 + phase * 1.5) * 0.1 + Math.cos(i * 0.05 + phase) * 0.06
      : 0;

    const barHeight = Math.max(4, percent * height * 0.7);
    const x = i * (barWidth + barGap);
    const y = (height - barHeight) / 2;

    const gradient = canvasCtx.createLinearGradient(0, y, 0, y + barHeight);
    if (isRecording) {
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

  return normalizedDb;
};

export const createRecorderWithFallback = (
  stream: MediaStream,
  preferredMimeType: string
): { mediaRecorder: MediaRecorder; actualMimeType: string } => {
  const options = preferredMimeType
    ? { mimeType: preferredMimeType, audioBitsPerSecond: 16000 }
    : { audioBitsPerSecond: 16000 };

  try {
    return {
      mediaRecorder: new MediaRecorder(stream, options),
      actualMimeType: preferredMimeType,
    };
  } catch (err) {
    console.warn('Failed to create MediaRecorder with options:', options, err);
    try {
      return {
        mediaRecorder: new MediaRecorder(stream, { mimeType: 'audio/mp4' }),
        actualMimeType: 'audio/mp4',
      };
    } catch {
      try {
        return {
          mediaRecorder: new MediaRecorder(stream, { mimeType: 'audio/webm' }),
          actualMimeType: 'audio/webm',
        };
      } catch {
        const fallback = new MediaRecorder(stream);
        return {
          mediaRecorder: fallback,
          actualMimeType: fallback.mimeType || '',
        };
      }
    }
  }
};
