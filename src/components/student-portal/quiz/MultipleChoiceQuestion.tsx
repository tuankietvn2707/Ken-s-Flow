import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { QuizQuestion } from '../../../types';

interface Props {
  question: QuizQuestion;
  selectedOpt: number | null;
  checkedState: 'idle' | 'selected' | 'checked';
  onOptionSelect: (oIndex: number) => void;
}

export const MultipleChoiceQuestion: React.FC<Props> = ({
  question,
  selectedOpt,
  checkedState,
  onOptionSelect
}) => {
  const getEmojiForOption = (text: string) => {
    const t = text.toLowerCase();
    if (t.includes('mèo') || t.includes('cat')) return '🐱';
    if (t.includes('chó') || t.includes('dog')) return '🐶';
    if (t.includes('sách') || t.includes('book')) return '📚';
    if (t.includes('nhà') || t.includes('house')) return '🏠';
    if (t.includes('xe') || t.includes('car')) return '🚗';
    if (t.includes('táo') || t.includes('apple')) return '🍎';
    if (t.includes('nước') || t.includes('water')) return '💧';
    if (t.includes('bút') || t.includes('pen')) return '🖊️';
    if (t.includes('bàn') || t.includes('table')) return '🪑';
    return '💡';
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      {(question.options || ['', '', '', '']).map((opt: string, oIndex: number) => {
        const label = String.fromCharCode(65 + oIndex);
        const isActive = selectedOpt === oIndex;
        const emoji = getEmojiForOption(opt);
        const isChecked = checkedState === 'checked';
        const isCorrect = question.correctOptionIndex === oIndex;

        let cardBorder = 'border-slate-200 border-b-8 hover:border-sky-300 bg-white hover:bg-sky-50/20';
        if (isActive) {
          cardBorder = 'border-sky-500 border-b-8 bg-sky-50 ring-4 ring-sky-300/40 shadow-[0_0_30px_rgba(56,189,248,0.5)]';
        }
        if (isChecked) {
          if (isActive && isCorrect) {
            cardBorder = 'border-emerald-500 border-b-8 bg-emerald-50 text-emerald-900 ring-4 ring-emerald-300/40 shadow-[0_0_30px_rgba(52,211,153,0.5)]';
          } else if (isActive && !isCorrect) {
            cardBorder = 'border-rose-500 border-b-8 bg-rose-50 text-rose-900 ring-4 ring-rose-300/40 shadow-[0_0_30px_rgba(251,113,133,0.5)]';
          } else if (isCorrect) {
            cardBorder = 'border-emerald-400 border-b-8 bg-emerald-50/40 opacity-80';
          } else {
            cardBorder = 'border-slate-100 border-b-8 bg-slate-50 text-slate-400 opacity-50';
          }
        }

        return (
          <motion.button
            key={oIndex}
            whileHover={!isChecked ? { scale: 1.02, y: -2 } : {}}
            whileTap={!isChecked ? { scale: 0.98, y: 2 } : {}}
            disabled={isChecked}
            type="button"
            onClick={() => onOptionSelect(oIndex)}
            className={`w-full p-6 sm:p-8 rounded-[28px] border-2 text-center flex flex-col items-center justify-center gap-4 transition-all cursor-pointer relative overflow-hidden group min-h-[180px] ${cardBorder}`}
          >
            <div className={`absolute top-4 left-4 w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all border-2 ${isActive ? 'bg-sky-100 text-sky-700 border-sky-200' : 'bg-slate-50 text-slate-400 border-slate-200 group-hover:border-sky-200 group-hover:text-sky-500'}`}>
              {label}
            </div>
            <div className="text-5xl sm:text-6xl my-2 select-none filter drop-shadow-sm group-hover:scale-110 transition-transform z-10 relative">
              {emoji}
            </div>
            
            <span className={`text-base sm:text-xl md:text-2xl font-black tracking-tight leading-snug block z-10 relative px-2 ${isActive ? (isChecked ? (isCorrect ? 'text-emerald-950' : 'text-rose-950') : 'text-sky-950') : 'text-slate-700 group-hover:text-sky-900'}`}>
              {opt}
            </span>
            {isActive && (
              <div className={`absolute right-4 top-4 w-7 h-7 text-white rounded-full flex items-center justify-center shadow-sm ${isChecked ? (isCorrect ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-sky-500'}`}>
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
};
