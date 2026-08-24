import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Sparkles, 
  CloudUpload, 
  CheckCircle2, 
  Loader2,
  HardDrive,
  Cpu,
  Layers
} from 'lucide-react';
import { ProcessingStage, FileProcessingProgress } from './pdfHelper';

export interface FileProcessingIndicatorProps {
  progress?: FileProcessingProgress | null;
  stage?: ProcessingStage | 'caching';
  stageLabel?: string;
  detail?: string;
  statusText?: string;
  percent?: number;
  fileName?: string;
  mode?: 'full' | 'compact' | 'card' | 'inline';
  className?: string;
}

interface StepDefinition {
  key: ProcessingStage | 'caching';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const STAGES: StepDefinition[] = [
  {
    key: 'reading',
    label: 'Đọc & Giải mã tệp',
    shortLabel: 'Đọc tệp',
    icon: FileText,
    description: 'Nạp cấu trúc tài liệu PDF & bộ ký tự'
  },
  {
    key: 'compressing',
    label: 'Nén & Tối ưu hóa',
    shortLabel: 'Nén & Tối ưu',
    icon: Sparkles,
    description: 'Render độ nét cao, nén ảnh & trích xuất OCR'
  },
  {
    key: 'uploading',
    label: 'Đồng bộ & Tải lên',
    shortLabel: 'Tải lên',
    icon: CloudUpload,
    description: 'Đồng bộ trang sách & đa phương tiện'
  },
  {
    key: 'finalizing',
    label: 'Hoàn tất & Lưu',
    shortLabel: 'Hoàn tất',
    icon: CheckCircle2,
    description: 'Sắp xếp mục lục & chuẩn bị sách 3D'
  }
];

export const FileProcessingIndicator: React.FC<FileProcessingIndicatorProps> = ({
  progress,
  stage: manualStage,
  stageLabel: manualStageLabel,
  detail: manualDetail,
  statusText: manualStatusText,
  percent: manualPercent,
  fileName,
  mode = 'full',
  className = ''
}) => {
  // Determine effective values from progress or manual props
  const activeStage = progress?.stage || manualStage || 'compressing';
  const percent = typeof progress?.percent === 'number' 
    ? Math.max(0, Math.min(100, Math.round(progress.percent)))
    : typeof manualPercent === 'number' 
      ? Math.max(0, Math.min(100, Math.round(manualPercent)))
      : 50;

  const currentStepIndex = STAGES.findIndex(s => {
    if (activeStage === 'caching' || activeStage === 'analyzing') {
      return s.key === 'reading' || s.key === 'compressing';
    }
    return s.key === activeStage;
  });

  const effectiveStepIndex = currentStepIndex >= 0 ? currentStepIndex : 1;

  const stageDefinition = STAGES[effectiveStepIndex] || STAGES[1];
  const stageTitle = progress?.stageLabel || manualStageLabel || stageDefinition.label;
  const detailText = progress?.detail || manualDetail || progress?.statusText || manualStatusText || stageDefinition.description;

  // COMPACT / INLINE MODE
  if (mode === 'inline' || mode === 'compact') {
    return (
      <div className={`flex items-center gap-3 bg-slate-900/90 text-white px-3.5 py-2 rounded-2xl backdrop-blur-md shadow-lg border border-slate-700/50 ${className}`}>
        <div className="relative flex items-center justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <stageDefinition.icon className="w-3 h-3 text-sky-400 absolute" />
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-black">
            <span className="text-sky-400 uppercase tracking-wider text-[10px]">
              [{stageTitle}]
            </span>
            <span className="text-slate-200 truncate">{percent}%</span>
          </div>
          <span className="text-[10px] text-slate-400 truncate max-w-[200px]">{detailText}</span>
        </div>
      </div>
    );
  }

  // FULL / CARD MODE
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className={`w-full max-w-xl mx-auto rounded-2xl sm:rounded-3xl bg-slate-900 text-white p-4 sm:p-5 shadow-2xl border border-slate-800/80 overflow-hidden relative ${className}`}
    >
      {/* Subtle Background Glow */}
      <div className="absolute -right-16 -top-16 w-48 h-48 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER: ACTIVE STATE BADGE & PERCENTAGE */}
      <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Animated pulsing icon container */}
          <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/40 text-sky-400 shadow-inner shrink-0">
            {percent >= 100 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
                <stageDefinition.icon className="w-3 h-3 text-sky-300 absolute" />
              </>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-sky-400/15 border border-sky-400/30 text-sky-300 font-black text-[10px] tracking-wider uppercase">
                {stageTitle}
              </span>
              {fileName && (
                <span className="text-[11px] text-slate-400 truncate max-w-[150px] sm:max-w-[200px]" title={fileName}>
                  {fileName}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-[13px] font-bold text-slate-200 truncate mt-0.5">
              {detailText}
            </p>
          </div>
        </div>

        {/* Big percentage metric */}
        <div className="text-right shrink-0">
          <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-teal-300">
            {percent}%
          </span>
        </div>
      </div>

      {/* SMOOTH ANIMATED PROGRESS BAR */}
      <div className="relative z-10 w-full bg-slate-800/90 rounded-full h-2.5 overflow-hidden mb-4 p-0.5 border border-slate-700/50 shadow-inner">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400 shadow-sm relative overflow-hidden"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          {/* Light Shimmer Effect */}
          <div className="absolute inset-0 bg-white/20 -skew-x-12 animate-pulse" />
        </motion.div>
      </div>

      {/* HORIZONTAL STEP PIPELINE INDICATOR (READING -> COMPRESSING -> UPLOADING -> FINALIZING) */}
      <div className="relative z-10 grid grid-cols-4 gap-1.5 sm:gap-2 pt-1 border-t border-slate-800/90">
        {STAGES.map((step, idx) => {
          const isDone = idx < effectiveStepIndex || percent >= 100;
          const isCurrent = idx === effectiveStepIndex && percent < 100;
          const isUpcoming = idx > effectiveStepIndex && percent < 100;
          const StepIcon = step.icon;

          return (
            <div
              key={step.key}
              className={`flex flex-col items-center justify-center p-2 rounded-xl text-center transition-all duration-200 ${
                isDone
                  ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300'
                  : isCurrent
                    ? 'bg-sky-950/60 border border-sky-400/50 text-sky-300 shadow-md shadow-sky-950/40 ring-1 ring-sky-400/30'
                    : 'bg-slate-800/40 border border-slate-800/60 text-slate-500 opacity-60'
              }`}
            >
              <div className="flex items-center justify-center mb-1">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : isCurrent ? (
                  <div className="relative flex items-center justify-center">
                    <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping absolute" />
                    <StepIcon className="w-3.5 h-3.5 text-sky-300 relative z-10" />
                  </div>
                ) : (
                  <StepIcon className="w-3.5 h-3.5 text-slate-500" />
                )}
              </div>
              <span className={`text-[10px] sm:text-[11px] font-bold leading-tight line-clamp-1 ${
                isDone ? 'text-emerald-300' : isCurrent ? 'text-sky-200' : 'text-slate-500'
              }`}>
                {step.shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
