import React from 'react';
import { motion } from 'motion/react';
import { QuizQuestion } from '../../../types';
import { soundEffects } from '../../../utils/soundEffects';
import { getClozeBlankCount, ProtectedQuizQuestion } from '../../../utils/quizSecurityUtils';

interface Props {
  question: QuizQuestion;
  value: string;
  onChange: (value: string) => void;
  selectedBlankIndex: number | null;
  setSelectedBlankIndex: (idx: number | null) => void;
}

export const ClozeQuestion: React.FC<Props> = ({
  question,
  value,
  onChange,
  selectedBlankIndex,
  setSelectedBlankIndex
}) => {
  const playSynthSound = (type: 'click') => {
    if (type === 'click') {
      soundEffects.playClick();
    }
  };

  const blankCount = getClozeBlankCount(question as ProtectedQuizQuestion);

  return (
    <div className="space-y-8">
      <div className="text-lg md:text-2xl font-extrabold text-slate-700 leading-loose md:leading-loose whitespace-pre-wrap bg-white border-2 border-slate-100 p-8 md:p-10 rounded-[32px] shadow-sm">
        {(() => {
          const text = question.questionText || '';
          const parts = text.split(/(\[\d+\])/g);
          let answersObj: { [key: string]: string } = {};
          try {
            answersObj = JSON.parse(String(value || '{}'));
          } catch (e) {}

          let activeIdx = selectedBlankIndex;
          
          if (activeIdx === null) {
            for (let i = 0; i < blankCount; i++) {
              if (!answersObj[i]) {
                activeIdx = i;
                break;
              }
            }
            if (activeIdx === null) activeIdx = 0;
          }

          return parts.map((part, partIdx) => {
            const match = part.match(/^\[(\d+)\]$/);
            if (match) {
              const blankNum = parseInt(match[1]);
              const blankIdx = blankNum - 1;
              const selectedWord = answersObj[blankIdx] || '';
              const isActive = activeIdx === blankIdx;
              
              return (
                <button
                  key={partIdx}
                  type="button"
                  onClick={() => {
                    playSynthSound('click');
                    if (selectedWord) {
                      const newObj = { ...answersObj };
                      delete newObj[blankIdx];
                      onChange(JSON.stringify(newObj));
                      setSelectedBlankIndex(blankIdx);
                    } else {
                      setSelectedBlankIndex(blankIdx);
                    }
                  }}
                  className={`inline-flex items-center justify-center min-w-[75px] h-9 mx-1 px-3 py-1 text-sm font-black rounded-xl border-2 transition-all align-middle cursor-pointer ${
                    selectedWord
                      ? 'bg-sky-500 border-sky-500 text-white shadow-md transform hover:scale-[1.03]'
                      : isActive
                        ? 'border-dashed border-sky-500 bg-sky-50 text-sky-600 animate-pulse ring-2 ring-sky-200'
                        : 'border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  {selectedWord || `[${blankNum}]`}
                </button>
              );
            }
            return <span key={partIdx}>{part}</span>;
          });
        })()}
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng gợi ý (Word Bank)</p>
          <span className="text-[10px] bg-sky-100 text-sky-800 font-extrabold px-2.5 py-0.5 rounded-full">Chạm từ để điền</span>
        </div>
        <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[80px]">
          {(question.options || []).length === 0 ? (
            <span className="text-xs m-auto text-slate-400 font-bold italic">Không có từ gợi ý trong hộp</span>
          ) : (
            (() => {
              let answersObj: { [key: string]: string } = {};
              try {
                answersObj = JSON.parse(String(value || '{}'));
              } catch (e) {}

              const usedCounts: Record<string, number> = {};
              Object.values(answersObj).forEach(w => {
                usedCounts[w] = (usedCounts[w] || 0) + 1;
              });

              const wordCountsSoFar: Record<string, number> = {};

              return (question.options || []).map((word: string, wIdx: number) => {
                wordCountsSoFar[word] = (wordCountsSoFar[word] || 0) + 1;
                const isUsed = (usedCounts[word] || 0) >= wordCountsSoFar[word];
                
                return (
                  <motion.button
                    key={wIdx}
                    type="button"
                    onClick={() => {
                      if (isUsed) return;
                      playSynthSound('click');
                      let blankToFill: number | null = selectedBlankIndex;
                      
                      if (blankToFill === null || answersObj[blankToFill]) {
                        let found = null;
                        for (let i = 0; i < blankCount; i++) {
                          if (!answersObj[i]) {
                            found = i;
                            break;
                          }
                        }
                        if (found !== null) {
                          blankToFill = found;
                        } else {
                          blankToFill = blankToFill ?? 0;
                        }
                      }

                      const newObj = { ...answersObj, [blankToFill]: word };
                      onChange(JSON.stringify(newObj));

                      let nextEmptyIdx: number | null = null;
                      for (let i = 0; i < blankCount; i++) {
                        if (!newObj[i]) {
                          nextEmptyIdx = i;
                          break;
                        }
                      }
                      setSelectedBlankIndex(nextEmptyIdx);
                    }}
                    whileHover={!isUsed ? { scale: 1.05, y: -2 } : {}}
                    whileTap={!isUsed ? { scale: 0.95 } : {}}
                    className={`px-4 py-2.5 text-sm font-black rounded-2xl border-2 transition-all ${
                      isUsed
                        ? 'bg-slate-100 text-slate-300 border-slate-200 line-through opacity-40 cursor-not-allowed shadow-none'
                        : 'bg-white text-sky-600 border-sky-100 hover:border-sky-300 hover:shadow-md cursor-pointer shadow-sm'
                    }`}
                  >
                    {word}
                  </motion.button>
                );
              });
            })()
          )}
        </div>
      </div>
    </div>
  );
};
