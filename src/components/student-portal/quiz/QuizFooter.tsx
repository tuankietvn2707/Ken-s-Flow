import React from 'react';
import { ChevronLeft, ChevronRight, Check, Clock } from 'lucide-react';
import { ClassSession } from '../../../types';
import { soundEffects } from '../../../utils/soundEffects';

interface Props {
  currentIndex: number;
  totalQuestions: number;
  checkedState: 'idle' | 'selected' | 'checked';
  currentType: string;
  submittingAnswer: boolean;
  isChecking?: boolean;
  handlePrev: () => void;
  handleNext: () => void;
  checkCurrentAnswer: () => void;
  handleSubmitQuiz: (cls: ClassSession, isDraft: boolean) => void;
  cls: ClassSession;
}

export const QuizFooter: React.FC<Props> = ({
  currentIndex,
  totalQuestions,
  checkedState,
  currentType,
  submittingAnswer,
  isChecking = false,
  handlePrev,
  handleNext,
  checkCurrentAnswer,
  handleSubmitQuiz,
  cls
}) => {
  const playSynthSound = (t: 'click') => {
    if (t === 'click') {
      soundEffects.playClick();
    }
  };

  return (
    <footer className="bg-white border-t border-slate-200/80 py-4 sm:py-6 px-4 sm:px-6 md:px-12 max-w-5xl mx-auto w-full flex items-center justify-between gap-4">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={handlePrev}
          className={`px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl font-black text-[13px] sm:text-sm border-2 transition-all flex items-center justify-center whitespace-nowrap gap-1 cursor-pointer ${
            currentIndex === 0
              ? 'bg-slate-50 border-slate-200 text-slate-300 pointer-events-none'
              : 'border-slate-200 border-b-slate-300 text-slate-600 hover:bg-slate-50 active:translate-y-0.5 active:border-b-2'
          }`}
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          QUAY LẠI
        </button>
        <button
          type="button"
          onClick={() => {
            playSynthSound('click');
            handleSubmitQuiz(cls, true);
          }}
          disabled={submittingAnswer}
          className="hidden sm:flex px-4 py-3 rounded-2xl text-xs font-black bg-amber-50 border-2 border-b-4 border-amber-200 border-b-amber-300 text-amber-700 hover:bg-amber-100 transition-all items-center justify-center whitespace-nowrap gap-1 cursor-pointer active:translate-y-0.5 active:border-b-2"
          title="Lưu nháp câu trả lời đã điền"
        >
          <Clock className="w-4 h-4 text-amber-600" />
          LƯU NHÁP TẠM
        </button>
      </div>

      {checkedState === 'selected' ? (
        <button
          type="button"
          disabled={isChecking}
          onClick={checkCurrentAnswer}
          className="px-5 sm:px-10 py-3.5 sm:py-4 rounded-2xl font-black text-[13px] sm:text-sm bg-emerald-500 hover:bg-emerald-600 disabled:opacity-70 disabled:cursor-wait border-2 border-emerald-600 border-b-4 border-b-emerald-700 hover:shadow-md text-white transition-all flex items-center justify-center whitespace-nowrap gap-1.5 cursor-pointer active:border-b-2 active:translate-y-1"
        >
          {isChecking
            ? 'ĐANG KIỂM TRA...'
            : currentType === 'essay' || currentType === 'audio'
            ? 'LƯU ĐÁP ÁN'
            : 'KIỂM TRA ĐÁP ÁN'}
          <Check className="w-4 h-4 stroke-[2.5]" />
        </button>
      ) : (
        <button
          type="button"
          disabled={currentIndex === totalQuestions - 1}
          onClick={handleNext}
          className="px-4 sm:px-8 py-3.5 rounded-2xl font-black text-[13px] sm:text-sm bg-slate-100 border-2 border-b-4 border-slate-200 border-b-slate-300 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all flex items-center justify-center whitespace-nowrap gap-1.5 cursor-pointer active:translate-y-0.5 active:border-b-2"
        >
          BỎ QUA / TIẾP TỤC
          <ChevronRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      )}
    </footer>
  );
};
