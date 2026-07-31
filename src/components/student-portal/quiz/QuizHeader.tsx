import React from 'react';
import { motion } from 'motion/react';
import { X, Check } from 'lucide-react';
import { soundEffects } from '../../../utils/soundEffects';

interface Props {
  onClose: () => void;
  progressPercentage: number;
  answeredCount: number;
  totalUniqueQuestions: number;
  remainingCount: number;
}

export const QuizHeader: React.FC<Props> = ({
  onClose,
  progressPercentage,
  answeredCount,
  totalUniqueQuestions,
  remainingCount
}) => {
  const playSynthSound = (t: 'click') => {
    if (t === 'click') {
      soundEffects.playClick();
    }
  };

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-50 py-4 px-6 md:px-12 flex items-center justify-between gap-6 max-w-5xl mx-auto w-full">
      {/* Close/Pause button */}
      <button
        type="button"
        onClick={() => {
          playSynthSound('click');
          onClose();
        }}
        className="flex items-center gap-2 px-3 py-2 md:px-4 hover:bg-slate-100 rounded-full text-slate-500 hover:text-slate-700 transition-all cursor-pointer font-bold border border-slate-200"
        title="Tạm dừng làm bài"
      >
        <X className="w-5 h-5 stroke-[2.5]" />
        <span className="hidden md:inline">Tạm dừng</span>
      </button>

      {/* Dynamic Progress Bar & Remaining Counter */}
      <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <div className="flex-1 flex items-center gap-3">
          <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden relative shadow-inner">
            <motion.div 
              className="bg-gradient-to-r from-emerald-400 to-green-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ type: 'spring', stiffness: 100, damping: 15 }}
            />
            {/* Spark animation */}
            <div className="absolute top-0 bottom-0 right-0 bg-white/20 w-8 animate-shimmer" />
          </div>
          
          <span className="font-mono text-xs font-black text-slate-400 shrink-0 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200/50">
            {Math.min(answeredCount, totalUniqueQuestions)} / {totalUniqueQuestions}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-rose-50 text-rose-600 px-3 py-1 rounded-full border border-rose-200/50 shadow-xs" title="Số câu chưa hoàn thành">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span className="font-black text-[11px] whitespace-nowrap">
              {remainingCount > 0 ? `Còn ${remainingCount} câu` : 'Hoàn thành! 🎉'}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200/50" title="Số câu đã làm đúng/xong">
            <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />
            <span className="font-black text-[11px] whitespace-nowrap">{answeredCount} Đã làm</span>
          </div>
        </div>
      </div>
    </header>
  );
};
