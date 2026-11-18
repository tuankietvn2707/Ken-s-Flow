import React from 'react';
import {
  Mic, Square, Pause, Play, RotateCcw, Activity, FileAudio, Download, AudioLines,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatAudioTime } from './audioRecorderUtils';

interface AudioRecordStageProps {
  isRecording: boolean;
  isPaused: boolean;
  recordingTime: number;
  dbLevel: number;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onStartRecording: () => void;
  onPauseRecording: () => void;
  onResumeRecording: () => void;
  onStopRecording: () => void;
}

export const AudioRecordStageView: React.FC<AudioRecordStageProps> = ({
  isRecording,
  isPaused,
  recordingTime,
  dbLevel,
  canvasRef,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
}) => (
  <div className="space-y-5">
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 border border-slate-100 p-5 rounded-2xl relative">
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <div
          className={`relative p-4 rounded-2xl transition-all duration-500 ${
            isRecording
              ? isPaused
                ? 'bg-amber-100 text-amber-600 border border-amber-200'
                : 'bg-rose-500 text-white shadow-lg shadow-rose-200 scale-105'
              : 'bg-slate-100 text-slate-500 border border-slate-200/50'
          }`}
        >
          <Mic className={`w-7 h-7 ${isRecording && !isPaused ? 'animate-bounce' : ''}`} />
          {isRecording && !isPaused && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-white animate-ping" />
          )}
        </div>

        <div className="text-left">
          <h4 className="text-sm font-black text-slate-800 tracking-tight flex flex-wrap items-center gap-2">
            Thu âm bài nói & phát âm
            {isRecording && (
              <span
                className={`px-2 py-0.5 text-[9px] font-black rounded-md uppercase tracking-wider ${
                  isPaused
                    ? 'bg-amber-100 text-amber-700 border border-amber-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-100 animate-pulse'
                }`}
              >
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

      <div className="flex items-center gap-2 shrink-0">
        {isRecording && (
          <div className="px-3.5 py-1.5 bg-rose-50 border border-rose-100 rounded-xl font-mono text-xs font-black text-rose-600 flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-rose-500 animate-ping'}`} />
            {formatAudioTime(recordingTime)}
          </div>
        )}
      </div>
    </div>

    <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[120px]">
      <canvas ref={canvasRef} width={600} height={100} className="w-full h-full opacity-95 block rounded-xl" />

      {isRecording && !isPaused && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/95 shadow-sm px-2.5 py-1 rounded-md border border-slate-100">
          <span className="text-[9px] font-mono font-black text-slate-500">SIGNAL METER</span>
          <div className="flex gap-0.5 h-2.5 items-end">
            {[...Array(6)].map((_, idx) => {
              const active = dbLevel > idx * 16;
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
            onClick={onStartRecording}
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
                onClick={onPauseRecording}
                className="px-6 py-3.5 text-xs font-black bg-amber-500 hover:bg-amber-600 hover:shadow-md hover:shadow-amber-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer"
              >
                <Pause className="w-4 h-4 fill-white" /> TẠM DỪNG
              </button>
            ) : (
              <button
                type="button"
                onClick={onResumeRecording}
                className="px-6 py-3.5 text-xs font-black bg-emerald-500 hover:bg-emerald-600 hover:shadow-md hover:shadow-emerald-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer animate-bounce"
              >
                <Play className="w-4 h-4 fill-white" /> TIẾP TỤC
              </button>
            )}

            <button
              type="button"
              onClick={onStopRecording}
              className="px-8 py-3.5 text-xs font-black bg-rose-500 hover:bg-rose-600 hover:shadow-md hover:shadow-rose-500/10 text-white rounded-2xl transition-all flex items-center gap-2 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white" /> HOÀN THÀNH
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </div>
);

export const AudioCountdownView: React.FC<{ countdownValue: number; onSkip: () => void }> = ({
  countdownValue,
  onSkip,
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.98 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6"
  >
    <div className="relative w-32 h-32 flex items-center justify-center">
      <div className="absolute inset-0 bg-indigo-50 rounded-full animate-pulse" />
      <div className="absolute inset-4 bg-indigo-100/50 rounded-full animate-ping opacity-75" />
      <svg className="absolute w-full h-full transform -rotate-90">
        <circle cx="64" cy="64" r="56" stroke="#e2e8f0" strokeWidth="4" fill="transparent" />
        <motion.circle
          cx="64"
          cy="64"
          r="56"
          stroke="#4f46e5"
          strokeWidth="6"
          fill="transparent"
          strokeDasharray={351.8}
          animate={{ strokeDashoffset: [351.8, 0] }}
          transition={{ duration: 5, ease: 'linear' }}
        />
      </svg>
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

    <button
      type="button"
      onClick={onSkip}
      className="px-5 py-2.5 text-xs font-black text-indigo-600 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer shadow-2xs"
    >
      Bỏ qua đếm ngược & Thu âm ngay ⚡
    </button>
  </motion.div>
);

export const AudioProcessingView: React.FC<{ processingStep: number }> = ({ processingStep }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.98 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6"
  >
    <div className="relative w-24 h-24 flex items-center justify-center">
      <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-25" />
      <div className="absolute inset-2 bg-indigo-50 rounded-full animate-pulse" />
      <div className="absolute inset-0 border-4 border-slate-100 rounded-full" />
      <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      <Activity className="w-8 h-8 text-indigo-600 animate-pulse relative z-10" />
    </div>

    <div className="space-y-2 max-w-sm">
      <h4 className="text-base font-black text-slate-800 tracking-tight">Đang tối ưu hóa âm thanh...</h4>
      <p className="text-xs text-slate-500 font-bold leading-relaxed">
        Vui lòng giữ tab này mở. Hệ thống bộ lọc đang làm việc để mang lại âm thanh tốt nhất.
      </p>
    </div>

    <div className="w-full max-w-xs space-y-3 pt-2">
      <div className="w-full h-1.5 bg-slate-100 border rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 transition-all duration-500 rounded-full"
          style={{ width: `${(processingStep / 3) * 100}%` }}
        />
      </div>

      <div className="flex justify-between items-center text-[10px] font-black tracking-wider uppercase text-slate-400">
        <span className={processingStep >= 1 ? 'text-indigo-600' : ''}>1. Mã hóa</span>
        <span className={processingStep >= 2 ? 'text-indigo-600' : ''}>2. Khử nhiễu</span>
        <span className={processingStep >= 3 ? 'text-indigo-600' : ''}>3. Hoàn thiện</span>
      </div>
    </div>

    <AnimatePresence mode="wait">
      <motion.p
        key={processingStep}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -5 }}
        className="text-xs font-extrabold text-indigo-600/95 bg-indigo-50 border border-indigo-100/50 px-4 py-2 rounded-xl min-h-[36px] flex items-center justify-center"
      >
        {processingStep === 1 && '⚡ Đang giải nén và mã hóa âm thanh chất lượng cao...'}
        {processingStep === 2 && '🎙️ Đang áp dụng bộ lọc giảm tạp âm HIFI Studio...'}
        {processingStep === 3 && '✨ Đang chuẩn hóa tần số giọng nói và hoàn tất bài làm...'}
      </motion.p>
    </AnimatePresence>
  </motion.div>
);

interface AudioPlaybackViewProps {
  audioUrl: string;
  audioSizeKb: number;
  isPlaying: boolean;
  currentTime: number;
  effectiveDuration: number;
  customAudioRef: React.RefObject<HTMLAudioElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onDownload: () => void;
  onClear: () => void;
  onTogglePlay: () => void;
  onTimeUpdate: () => void;
  onLoadedMetadata: () => void;
  onEnded: () => void;
  onTimelineChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const AudioPlaybackView: React.FC<AudioPlaybackViewProps> = ({
  audioUrl,
  audioSizeKb,
  isPlaying,
  currentTime,
  effectiveDuration,
  customAudioRef,
  canvasRef,
  onDownload,
  onClear,
  onTogglePlay,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
  onTimelineChange,
}) => (
  <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-2xl">
          <FileAudio className="w-6 h-6 animate-pulse" />
        </div>
        <div className="text-left">
          <h5 className="text-sm font-black text-slate-800">Bản ghi âm bài trả lời của học sinh</h5>
          <p className="text-[11px] text-slate-500 font-bold mt-1">
            Dung lượng:{' '}
            <span className="text-slate-700">{audioSizeKb > 0 ? `${audioSizeKb} KB` : 'Đang tải'}</span> | Đã kích hoạt
            bộ lọc âm thanh Studio
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDownload}
          className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition-all"
          title="Tải tệp âm thanh về thiết bị"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onClear}
          className="px-4 py-2.5 text-xs font-black bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> THU ÂM LẠI
        </button>
      </div>
    </div>

    <audio
      ref={customAudioRef}
      src={audioUrl}
      onTimeUpdate={onTimeUpdate}
      onLoadedMetadata={onLoadedMetadata}
      onEnded={onEnded}
      className="hidden"
    />

    <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden h-[90px]">
      <canvas ref={canvasRef} width={600} height={70} className="w-full h-full opacity-90 block rounded-xl" />

      <div className="absolute top-2 left-3 bg-white/90 shadow-sm border border-slate-150 px-2 py-0.5 rounded text-[9px] font-mono font-black text-cyan-600 tracking-wider">
        {isPlaying ? 'ACTIVE ANALYZER' : 'PLAYBACK PAUSED'}
      </div>
    </div>

    <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60">
      <button
        type="button"
        onClick={onTogglePlay}
        className={`p-4 rounded-full text-white transition-all duration-300 shadow-md shrink-0 cursor-pointer ${
          isPlaying ? 'bg-rose-500 hover:bg-rose-600' : 'bg-cyan-500 hover:bg-cyan-600 hover:scale-105'
        }`}
      >
        {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white translate-x-0.5" />}
      </button>

      <div className="flex-1 w-full space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono font-black text-slate-500">
          <span className="text-cyan-600">{formatAudioTime(currentTime)}</span>
          <span>{formatAudioTime(effectiveDuration)}</span>
        </div>

        <div className="relative group flex items-center">
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.01}
            value={currentTime}
            onChange={onTimelineChange}
            className="w-full h-2 bg-slate-200 accent-cyan-500 hover:accent-cyan-400 rounded-lg appearance-none cursor-pointer focus:outline-none transition-all duration-150"
            style={{
              background: `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${
                (currentTime / (effectiveDuration || 1)) * 100
              }%, #e2e8f0 ${(currentTime / (effectiveDuration || 1)) * 100}%, #e2e8f0 100%)`,
            }}
          />
        </div>
      </div>
    </div>
  </motion.div>
);
