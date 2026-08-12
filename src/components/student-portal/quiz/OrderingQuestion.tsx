import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { QuizQuestion } from '../../../types';
import { soundEffects } from '../../../utils/soundEffects';

interface Props {
  question: QuizQuestion;
  value: string;
  onChange: (value: string) => void;
  type: 'ordering' | 'listen-fill';
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  playAudio: (rate: number, onStateChange: (state: boolean) => void, onData: (data: Uint8Array) => void) => void;
  visualizerRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
}

export const OrderingQuestion: React.FC<Props> = ({
  question,
  value,
  onChange,
  type,
  isPlaying,
  setIsPlaying,
  playAudio,
  visualizerRefs
}) => {
  const shuffledOptions = React.useMemo(() => {
    let opts = question.options || [];
    if (type === 'ordering' && question.correctText) {
      opts = question.correctText.split(/\s+/)
        .map(w => w.trim().replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?]+|[.,\/#!$%\^&\*;:{}=\-_`~()?]+$/g, ""))
        .filter(Boolean);
      opts.sort(() => Math.random() - 0.5);
    }
    return opts;
  }, [question.id, question.correctText, question.options, type]);

  const playSynthSound = (t: 'click') => {
    if (t === 'click') {
      soundEffects.playClick();
    }
  };

  const handleAudioData = (data: Uint8Array) => {
    if (!visualizerRefs.current) return;
    for (let i = 0; i < 12; i++) {
      const el = visualizerRefs.current[i];
      if (el) {
        const val = data[i + 1] || 0;
        const height = 20 + (val / 255) * 80;
        el.style.height = `${height}%`;
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Vietnamese Prompt or Audio Player */}
      {type === 'ordering' ? (
        <div className="bg-sky-50 border border-sky-100 p-5 rounded-2xl flex items-start gap-3.5 shadow-xs">
          <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-black text-sky-800 uppercase tracking-widest mb-1">Dịch câu này sang tiếng Anh</p>
            <p className="text-lg font-extrabold text-slate-800 leading-tight">{question.questionText}</p>
          </div>
        </div>
      ) : (
        <div className="flex justify-center py-4 md:py-8 max-w-lg mx-auto w-full px-2 md:px-6">
          <div className="w-full relative bg-white border-2 border-slate-200 shadow-sm rounded-3xl p-3 md:p-4">
            <div className="flex items-center justify-between gap-3 relative z-10">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(true);
                  playAudio(1.0, setIsPlaying, handleAudioData);
                }}
                className="w-12 h-12 md:w-14 md:h-14 shrink-0 bg-sky-500 hover:bg-sky-600 text-white rounded-2xl flex items-center justify-center transition-all shadow-sm border-b-4 border-sky-700 active:border-b-0 active:translate-y-1 cursor-pointer"
              >
                <Volume2 className="w-6 h-6 md:w-8 md:h-8" />
              </button>

              <div className="flex-1 h-12 flex items-center justify-center gap-1 overflow-hidden">
                {[...Array(12)].map((_, i) => (
                  <div 
                    key={i}
                    ref={el => { visualizerRefs.current[i] = el; }}
                    className="w-1.5 md:w-2 bg-sky-400 rounded-full transition-all duration-75"
                    style={{ minHeight: '8px', height: '20%' }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(true);
                  playAudio(0.5, setIsPlaying, handleAudioData);
                }}
                className="flex flex-col items-center gap-1 hover:opacity-70 transition-opacity cursor-pointer text-sky-600 shrink-0"
              >
                <Volume2 className="w-5 h-5 md:w-6 md:h-6" />
                <span className="text-[10px] md:text-xs font-black tracking-wider uppercase">Chậm</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Selection Destination Box */}
      <div className="space-y-2">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Câu trả lời của bạn</p>
        
        {type === 'listen-fill' ? (
          <textarea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Gõ lại câu bạn nghe được vào đây..."
            className="w-full min-h-[100px] p-4 text-base md:text-lg font-medium text-slate-900 rounded-2xl border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 outline-none transition-all resize-y bg-white"
          />
        ) : (
          <div className="min-h-[70px] w-full p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex flex-wrap gap-2 items-center">
            {(() => {
              const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
              
              if (selectedWords.length === 0) {
                return <p className="text-slate-400 text-sm font-bold italic m-auto">Chạm các từ bên dưới để ghép thành câu đúng...</p>;
              }
              return selectedWords.map((word, index) => (
                <motion.button
                  key={index}
                  type="button"
                  onClick={() => {
                    playSynthSound('click');
                    const nextWords = [...selectedWords];
                    nextWords.splice(index, 1);
                    onChange(nextWords.join(' '));
                  }}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  className="px-5 py-2.5 md:px-6 md:py-3 bg-sky-500 text-white text-base md:text-lg font-black rounded-2xl shadow-sm border-2 border-sky-600 border-b-4 border-b-sky-700 hover:bg-sky-600 transition-all cursor-pointer active:translate-y-1 active:border-b-2"
                >
                  {word}
                </motion.button>
              ));
            })()}
          </div>
        )}
      </div>

      {/* Scrambled Word Bank Box */}
      {type === 'ordering' && (
      <div className="space-y-3">
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng xáo trộn</p>
        <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[90px] justify-center items-center">
          {(() => {
            const options = shuffledOptions;
            const selectedWords = value ? String(value).split(' ').filter(Boolean) : [];
            
            const usedIndices: number[] = [];
            selectedWords.forEach(word => {
              const idx = options.findIndex((w, i) => w === word && !usedIndices.includes(i));
              if (idx !== -1) {
                usedIndices.push(idx);
              }
            });
            return options.map((word, index) => {
              const isUsed = usedIndices.includes(index);
              return (
                <motion.button
                  key={index}
                  type="button"
                  disabled={isUsed}
                  onClick={() => {
                    playSynthSound('click');
                    const nextWords = [...selectedWords, word];
                    onChange(nextWords.join(' '));
                  }}
                  whileHover={!isUsed ? { scale: 1.05, y: -2 } : {}}
                  whileTap={!isUsed ? { scale: 0.95 } : {}}
                  className={`px-5 py-2.5 md:px-6 md:py-3 text-base md:text-lg font-black rounded-2xl transition-all ${
                    isUsed
                      ? 'bg-slate-200/50 border-slate-200 text-transparent select-none pointer-events-none opacity-20'
                      : 'bg-white text-slate-800 border-2 border-slate-200 border-b-4 border-b-slate-300 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer shadow-xs active:translate-y-1 active:border-b-2'
                  }`}
                >
                  {word}
                </motion.button>
              );
            });
          })()}
        </div>
      </div>
      )}
    </div>
  );
};
