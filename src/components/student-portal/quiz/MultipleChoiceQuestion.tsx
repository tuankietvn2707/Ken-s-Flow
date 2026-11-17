import React from 'react';
import { motion } from 'motion/react';
import { Check, Lightbulb } from 'lucide-react';
import { QuizQuestion } from '../../../types';
import { isMultipleChoiceOptionCorrect, ProtectedQuizQuestion } from '../../../utils/quizSecurityUtils';

interface Props {
  question: QuizQuestion;
  selectedOpt: number | null;
  checkedState: 'idle' | 'selected' | 'checked';
  verifiedCorrectOptionIndex?: number;
  onOptionSelect: (oIndex: number) => void;
}

export const MultipleChoiceQuestion: React.FC<Props> = ({
  question,
  selectedOpt,
  checkedState,
  verifiedCorrectOptionIndex,
  onOptionSelect
}) => {
  const options = question.options || ['', '', '', ''];
  const hasLongOptions = options.some(opt => opt && opt.length > 25);

  const getEmojiForOption = (text: string) => {
    const t = text.toLowerCase().trim();
    if (t.includes('mèo') || t.includes('cat')) return '🐱';
    if (t.includes('chó') || t.includes('dog')) return '🐶';
    if (t.includes('sách') || t.includes('book')) return '📚';
    if (t.includes('nhà') || t.includes('house')) return '🏠';
    if (t.includes('xe') || t.includes('car')) return '🚗';
    if (t.includes('táo') || t.includes('apple')) return '🍎';
    if (t.includes('nước') || t.includes('water')) return '💧';
    if (t.includes('bút') || t.includes('pen')) return '🖊️';
    if (t.includes('bàn') || t.includes('table')) return '🪑';
    return null; // Return null to render clean lightbulb icon if no emoji match
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      {options.map((opt: string, oIndex: number) => {
        const label = String.fromCharCode(65 + oIndex);
        const isActive = selectedOpt === oIndex;
        const emoji = getEmojiForOption(opt);
        const isChecked = checkedState === 'checked';
        const isCorrect = isMultipleChoiceOptionCorrect(
          question as ProtectedQuizQuestion,
          oIndex,
          verifiedCorrectOptionIndex
        );

        let cardBorder = 'border-slate-200 border-b-[6px] hover:border-sky-400 bg-white hover:bg-sky-50/30 text-slate-800';
        if (isActive) {
          cardBorder = 'border-sky-500 border-b-[8px] bg-sky-50/90 text-sky-950 ring-4 ring-sky-300/50 shadow-[0_8px_25px_rgba(56,189,248,0.35)]';
        }
        if (isChecked) {
          if (isActive && isCorrect) {
            cardBorder = 'border-emerald-500 border-b-[8px] bg-emerald-50 text-emerald-950 ring-4 ring-emerald-300/50 shadow-[0_8px_25px_rgba(52,211,153,0.35)]';
          } else if (isActive && !isCorrect) {
            cardBorder = 'border-rose-500 border-b-[8px] bg-rose-50 text-rose-950 ring-4 ring-rose-300/50 shadow-[0_8px_25px_rgba(251,113,133,0.35)]';
          } else if (isCorrect) {
            cardBorder = 'border-emerald-500 border-b-[6px] bg-emerald-50/70 text-emerald-900 border-dashed';
          } else {
            cardBorder = 'border-slate-100 border-b-[4px] bg-slate-50 text-slate-400 opacity-50';
          }
        }

        return (
          <motion.button
            key={oIndex}
            whileHover={!isChecked ? { scale: 1.015, y: -2 } : {}}
            whileTap={!isChecked ? { scale: 0.98, y: 2 } : {}}
            disabled={isChecked}
            type="button"
            onClick={() => onOptionSelect(oIndex)}
            className={`w-full p-3.5 sm:p-6 rounded-[22px] sm:rounded-[26px] border-2 text-center flex flex-col items-center justify-center gap-2 sm:gap-3 transition-all cursor-pointer relative overflow-hidden group min-h-[130px] sm:min-h-[160px] ${cardBorder}`}
          >
            {/* Option Letter Badge */}
            <div className={`absolute top-2.5 left-2.5 sm:top-4 sm:left-4 w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl flex items-center justify-center font-black text-xs sm:text-sm transition-all border-2 ${
              isActive 
                ? (isChecked ? (isCorrect ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-rose-500 text-white border-rose-600') : 'bg-sky-500 text-white border-sky-600')
                : 'bg-slate-100 text-slate-500 border-slate-200 group-hover:border-sky-300 group-hover:text-sky-600 group-hover:bg-sky-100'
            }`}>
              {label}
            </div>

            {/* Checkmark Indicator */}
            {isActive && (
              <div className={`absolute right-2.5 top-2.5 sm:right-4 sm:top-4 w-7 h-7 sm:w-8 sm:h-8 text-white rounded-full flex items-center justify-center shadow-md ${
                isChecked ? (isCorrect ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-sky-500'
              }`}>
                <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
              </div>
            )}

            {/* Graphic / Emoji / Icon Area */}
            <div className="my-0.5 sm:my-1 select-none flex items-center justify-center z-10 relative">
              {emoji ? (
                <span className="text-3xl sm:text-5xl filter drop-shadow-xs group-hover:scale-110 transition-transform">
                  {emoji}
                </span>
              ) : (
                <div className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 transition-transform group-hover:scale-105 ${
                  isActive 
                    ? 'bg-amber-100 text-amber-600 border-amber-300' 
                    : 'bg-amber-50/80 text-amber-500 border-amber-200/60'
                }`}>
                  <Lightbulb className="w-5 h-5 sm:w-8 sm:h-8 stroke-[2]" />
                </div>
              )}
            </div>

            {/* Option Text */}
            <span className={`text-sm sm:text-lg md:text-xl font-black tracking-tight leading-snug block z-10 relative px-1 sm:px-3 ${
              isActive 
                ? (isChecked ? (isCorrect ? 'text-emerald-950' : 'text-rose-950') : 'text-sky-950') 
                : 'text-slate-800 group-hover:text-sky-900'
            }`}>
              {opt}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

