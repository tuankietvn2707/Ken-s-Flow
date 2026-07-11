import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Mic, Square } from 'lucide-react';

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
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(savedAudioBase64 || null);
  const [error, setError] = useState<string>('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (savedAudioBase64) {
      setAudioUrl(savedAudioBase64);
    } else if (!isRecording) {
      setAudioUrl(null);
    }
  }, [savedAudioBase64, isRecording]);

  const startRecording = async () => {
    setError('');
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          onAudioSave(base64Data);
        };

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Lỗi khi truy cập microphone:', err);
      setError('Không thể truy cập microphone. Vui lòng cấp quyền sử dụng microphone trong trình duyệt.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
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
    if (onClearAudio) {
      onClearAudio();
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return (
    <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-3 shadow-xs">
      {error && (
        <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-xl">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-100 p-3 rounded-xl">
        <div className="flex items-center gap-2.5">
          <div className={`p-2.5 rounded-xl ${isRecording ? 'bg-rose-500 animate-pulse text-white' : 'bg-slate-100 text-slate-500'}`}>
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Ghi âm câu trả lời</p>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
              {isRecording ? 'Đang ghi âm...' : audioUrl ? 'Đã lưu bản ghi' : 'Sẵn sàng ghi âm'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isRecording && (
            <span className="text-sm font-black text-rose-500 font-mono tracking-wider mr-2">
              {formatTime(recordingTime)}
            </span>
          )}

          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="px-3.5 py-1.5 text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" /> Ghi âm mới
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="px-3.5 py-1.5 text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> Dừng lại
            </button>
          )}

          {audioUrl && !isRecording && (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg transition-all cursor-pointer border border-slate-200"
            >
              Xóa bản ghi
            </button>
          )}
        </div>
      </div>

      {audioUrl && (
        <div className="bg-sky-50/40 border border-sky-100/60 p-2.5 rounded-xl flex items-center justify-between gap-3">
          <div className="flex-1">
            <audio src={audioUrl} controls className="w-full h-8 custom-audio-player" />
          </div>
          <span className="text-[10px] font-black text-sky-600 uppercase tracking-wide bg-sky-50 px-2 py-1 rounded-md">Bản ghi của bạn</span>
        </div>
      )}
    </div>
  );
};
