import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Check, ChevronLeft, ChevronRight, Sparkles, Award, Play, 
  HelpCircle, Volume2, Mic, CheckCircle2, Clock, AlertTriangle, 
  Send, ListPlus, Flame, Smile, GraduationCap
} from 'lucide-react';
import { ClassSession } from '../../types';
import { AudioRecorder } from './AudioRecorder';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';

interface DuolingoQuizProps {
  cls: ClassSession;
  quizAnswers: { [questionId: string]: any };
  setQuizAnswers: React.Dispatch<React.SetStateAction<{ [questionId: string]: any }>>;
  handleSubmitQuiz: (cls: ClassSession, isDraft: boolean) => void;
  submittingAnswer: boolean;
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  fileError: string;
  setFileError: (err: string) => void;
  onClose: () => void;
}

// Synthesis audio engine for Duolingo-style motivational game sounds
const playSynthSound = (type: 'correct' | 'wrong' | 'complete' | 'click' | 'popup') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.04);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === 'popup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.08); // A5
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'correct') {
      // Play a delightful musical major arpeggio (C5 -> E5 -> G5 -> C6)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'wrong') {
      // Low warning buzz sound
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.25);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'complete') {
      // Bright major chord victory sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
      
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      gain2.gain.setValueAtTime(0.08, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.9);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(783.99, now + 0.16); // G5
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      gain3.gain.setValueAtTime(0.08, now + 0.16);
      gain3.gain.exponentialRampToValueAtTime(0.01, now + 1.0);
      osc3.start(now + 0.16);
      osc3.stop(now + 1.0);
    }
  } catch (e) {
    console.warn("Synth audio play failed:", e);
  }
};

const MOTIVATIONAL_MESSAGES = [
  "Cố lên bạn ơi! Bạn đang làm rất tốt đấy! 🦉",
  "Luyện tập mỗi ngày giúp bộ não học từ vựng nhanh hơn gấp 10 lần! 🔥",
  "Wow! Tư duy rất nhạy bén! Tiếp tục giữ vững phong độ nhé! 🌟",
  "Đừng sợ sai! Sai sót giúp chúng ta phát triển phản xạ hoàn hảo! 💪",
  "Mỗi câu hỏi là một bước tiến đến sự tinh thông! Tiến lên nào! 🚀",
  "Bạn thông minh tuyệt vời! Gần chạm mốc hoàn thành rồi! 🏆",
  "Hãy hít một hơi thật sâu và tiếp tục bứt phá giới hạn nhé! 🧘"
];

export const DuolingoQuiz: React.FC<DuolingoQuizProps> = ({
  cls,
  quizAnswers,
  setQuizAnswers,
  handleSubmitQuiz,
  submittingAnswer,
  autoSaveStatus,
  fileError,
  setFileError,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [showScoreCard, setShowScoreCard] = useState(false);
  const [currentMascotMessage, setCurrentMascotMessage] = useState(MOTIVATIONAL_MESSAGES[0]);

  // Shuffled questions generated ONCE on mount and stable for this session
  const shuffledQuestions = useMemo(() => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) return [];
    return [...cls.homeworkQuiz].sort(() => Math.random() - 0.5);
  }, [cls.id]);

  const totalQuestions = shuffledQuestions.length;
  const currentQuestion = shuffledQuestions[currentIndex];

  // Rotate mascot message when question changes
  useEffect(() => {
    if (currentIndex > 0) {
      const idx = currentIndex % MOTIVATIONAL_MESSAGES.length;
      setCurrentMascotMessage(MOTIVATIONAL_MESSAGES[idx]);
      playSynthSound('popup');
    }
  }, [currentIndex]);

  if (totalQuestions === 0) {
    return (
      <div className="text-center p-8">
        <p className="text-slate-500 font-bold">Không tìm thấy câu hỏi trắc nghiệm nào.</p>
      </div>
    );
  }

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setDirection('forward');
      playSynthSound('click');
      setCurrentIndex(prev => prev + 1);
    } else {
      // Last question! Show preview/finish confirmation state
      playSynthSound('complete');
      setShowScoreCard(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setDirection('backward');
      playSynthSound('click');
      setCurrentIndex(prev => prev - 1);
    }
  };

  const currentType = useMemo(() => {
    if (!currentQuestion) return 'multiple-choice';
    const rawType = currentQuestion.type || 'multiple-choice';
    return ['multiple-choice', 'fill-blank', 'cloze', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
  }, [currentQuestion]);

  const selectedOpt = quizAnswers[currentQuestion?.id];
  const currentTextValue = quizAnswers[currentQuestion?.id] || '';

  // Calculate completeness progress
  const answeredCount = shuffledQuestions.filter(q => {
    const qType = q.type || 'multiple-choice';
    if (qType === 'multiple-choice') {
      return quizAnswers[q.id] !== undefined && quizAnswers[q.id] !== -1;
    } else if (qType === 'cloze') {
      const val = quizAnswers[q.id];
      try {
        const obj = JSON.parse(String(val || '{}'));
        return Object.keys(obj).length > 0;
      } catch (e) {
        return false;
      }
    } else {
      return quizAnswers[q.id] !== undefined && String(quizAnswers[q.id]).trim() !== '';
    }
  }).length;

  const progressPercentage = Math.round((currentIndex / totalQuestions) * 100);

  // Slide transition variants for motion
  const slideVariants = {
    enter: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? 300 : -300,
      opacity: 0,
      scale: 0.95
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 25
      }
    },
    exit: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? -300 : 300,
      opacity: 0,
      scale: 0.95,
      transition: {
        duration: 0.2
      }
    })
  };

  return (
    <div className="fixed inset-0 bg-[#fbfcfd] z-50 overflow-y-auto flex flex-col justify-between font-sans select-none">
      
      {/* 1. DUOLINGO STYLE TOP BAR */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-50 py-4 px-6 md:px-12 flex items-center justify-between gap-6 max-w-5xl mx-auto w-full">
        {/* Close button */}
        <button
          type="button"
          onClick={() => {
            playSynthSound('click');
            onClose();
          }}
          className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition-all cursor-pointer"
          title="Thoát bài tập"
        >
          <X className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Dynamic Progress Bar */}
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
            {currentIndex + 1} / {totalQuestions}
          </span>
        </div>

        {/* answered streak stats */}
        <div className="flex items-center gap-1.5 bg-amber-50 text-amber-600 px-3 py-1 rounded-full border border-amber-200/80">
          <Flame className="w-5 h-5 text-amber-500 fill-amber-500 animate-pulse" />
          <span className="font-black text-xs">{answeredCount} / {totalQuestions}</span>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8 flex flex-col justify-center items-center">
        <AnimatePresence custom={direction} mode="wait">
          {!showScoreCard ? (
            <motion.div
              key={currentQuestion.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="w-full space-y-6 text-left"
            >
              
              {/* MASCOT/BUBBLE INSPIRATIONAL TIPS */}
              <div className="flex items-start gap-4 bg-emerald-50/50 border border-emerald-100/60 p-4 rounded-3xl">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center shadow-md text-white shrink-0">
                  <GraduationCap className="w-6 h-6 stroke-[2]" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-black text-emerald-800 uppercase tracking-widest mb-0.5">Lời khuyên phản xạ</p>
                  <p className="text-xs font-bold text-slate-600 leading-relaxed">
                    {currentMascotMessage}
                  </p>
                </div>
              </div>

              {/* QUESTION CARD TITLE CONTAINER */}
              <div className="space-y-3">
                <span className="px-3.5 py-1.5 bg-sky-100 text-sky-700 text-xs font-black uppercase tracking-wider rounded-xl border border-sky-200 inline-block">
                  {currentType === 'multiple-choice' && 'Trắc nghiệm phản xạ 🎯'}
                  {currentType === 'fill-blank' && 'Điền từ tự luận ✍️'}
                  {currentType === 'cloze' && 'Điền khuyết văn bản 📝'}
                  {currentType === 'essay' && 'Trình bày tự luận 📖'}
                  {currentType === 'audio' && 'Ghi âm phát âm 🎙️'}
                </span>

                <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-snug">
                  {currentQuestion.questionText}
                </h2>
              </div>

              {/* INTERACTIVE INPUTS AREA BASED ON QUESTION TYPE */}
              <div className="mt-8 bg-white border border-slate-200 shadow-xs rounded-[32px] p-6 md:p-8">
                {currentType === 'multiple-choice' && (
                  <div className="grid grid-cols-1 gap-3.5">
                    {(currentQuestion.options || ['', '', '', '']).map((opt: string, oIndex: number) => {
                      const label = String.fromCharCode(65 + oIndex);
                      const isActive = selectedOpt === oIndex;
                      
                      return (
                        <motion.button
                          key={oIndex}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.985 }}
                          type="button"
                          onClick={() => {
                            playSynthSound('click');
                            setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: oIndex }));
                          }}
                          className={`w-full p-5 rounded-2xl border-2 text-left flex items-center gap-4 transition-all cursor-pointer relative overflow-hidden group ${
                            isActive
                              ? 'border-sky-500 bg-sky-50 shadow-md shadow-sky-500/5'
                              : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all border ${
                            isActive 
                              ? 'bg-sky-500 text-white border-sky-600 shadow-sm' 
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}>
                            {label}
                          </div>
                          
                          <span className={`text-base font-extrabold ${isActive ? 'text-sky-950' : 'text-slate-700'}`}>
                            {opt}
                          </span>

                          {isActive && (
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-sky-500 text-white rounded-full flex items-center justify-center shadow-xs">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {currentType === 'fill-blank' && (
                  <div className="space-y-4">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Nhập câu trả lời của bạn</p>
                    <input
                      type="text"
                      placeholder="Gõ đáp án chính xác tại đây..."
                      value={String(currentTextValue)}
                      onChange={(e) => {
                        const text = e.target.value;
                        setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: text }));
                      }}
                      className="w-full px-6 py-4.5 rounded-2xl border-2 border-slate-200 text-lg font-extrabold focus:outline-none focus:ring-4 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white text-slate-800"
                    />
                  </div>
                )}

                {currentType === 'cloze' && (
                  <div className="space-y-6">
                    <div className="text-base font-extrabold text-slate-700 leading-loose whitespace-pre-wrap bg-slate-50/50 border border-slate-200 p-6 rounded-2xl">
                      {(() => {
                        const text = currentQuestion.questionText || '';
                        const parts = text.split(/(\[\d+\])/g);
                        let answersObj: { [key: string]: string } = {};
                        try {
                          answersObj = JSON.parse(String(currentTextValue || '{}'));
                        } catch (e) {}

                        return parts.map((part, partIdx) => {
                          const match = part.match(/^\[(\d+)\]$/);
                          if (match) {
                            const blankNum = parseInt(match[1]);
                            const blankIdx = blankNum - 1;
                            const selectedWord = answersObj[blankIdx] || '';
                            
                            return (
                              <span key={partIdx} className="inline-block mx-2 my-1 align-middle">
                                <select
                                  value={selectedWord}
                                  onChange={(e) => {
                                    playSynthSound('click');
                                    const word = e.target.value;
                                    const newObj = { ...answersObj, [blankIdx]: word };
                                    setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: JSON.stringify(newObj) }));
                                  }}
                                  className={`h-10 px-3 rounded-xl border-2 text-sm font-black focus:outline-none transition-all cursor-pointer ${
                                    selectedWord
                                      ? 'border-sky-400 bg-sky-50 text-sky-950'
                                      : 'border-slate-200 bg-white text-slate-400'
                                  }`}
                                >
                                  <option value="">Chọn từ [{blankNum}]...</option>
                                  {(currentQuestion.options || []).map((word: string, wIdx: number) => (
                                    <option key={wIdx} value={word}>
                                      {word}
                                    </option>
                                  ))}
                                </select>
                              </span>
                            );
                          }
                          return <span key={partIdx}>{part}</span>;
                        });
                      })()}
                    </div>

                    {/* Word Bank Display */}
                    <div className="space-y-3">
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng gợi ý (Word Bank)</p>
                      <div className="flex flex-wrap gap-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        {(currentQuestion.options || []).length === 0 ? (
                          <span className="text-xs text-slate-400 font-bold italic">Không có từ gợi ý trong hộp</span>
                        ) : (
                          (currentQuestion.options || []).map((word: string, wIdx: number) => {
                            let answersObj: { [key: string]: string } = {};
                            try {
                              answersObj = JSON.parse(String(currentTextValue || '{}'));
                            } catch (e) {}
                            const isUsed = Object.values(answersObj).includes(word);
                            
                            return (
                              <motion.span 
                                key={wIdx} 
                                whileHover={!isUsed ? { scale: 1.05 } : {}}
                                className={`px-4 py-2 text-sm font-black rounded-xl border-2 transition-all ${
                                  isUsed 
                                    ? 'bg-slate-100 text-slate-300 border-slate-200 line-through' 
                                    : 'bg-white text-sky-600 border-sky-100 shadow-xs cursor-pointer'
                                }`}
                              >
                                {word}
                              </motion.span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {currentType === 'essay' && (
                  <div className="space-y-4">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Viết nội dung tự luận</p>
                    <RichTextEditor
                      value={String(currentTextValue)}
                      onChange={(val) => {
                        setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }));
                      }}
                      placeholder="Trình bày bài viết của bạn tại đây... (Hỗ trợ định dạng in đậm, nghiêng, kích thước)"
                      minHeight="200px"
                    />
                  </div>
                )}

                {currentType === 'audio' && (
                  <div className="space-y-4">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Thu âm bài phát âm trực tiếp</p>
                    <AudioRecorder
                      onAudioSave={(base64Data) => {
                        setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: base64Data }));
                      }}
                      savedAudioBase64={String(currentTextValue)}
                      onClearAudio={() => {
                        setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: '' }));
                      }}
                    />
                  </div>
                )}
              </div>

            </motion.div>
          ) : (
            /* DYNAMIC PRE-SUBMISSION CONFIRMATION / SUMMARY CARD */
            <motion.div
              key="score-card"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full bg-white border border-slate-200 rounded-[36px] p-8 md:p-12 text-center space-y-6 shadow-xl shadow-slate-100 max-w-xl mx-auto"
            >
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-[28px] flex items-center justify-center mx-auto shadow-md">
                <Award className="w-10 h-10 stroke-[2.5] animate-bounce" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">Hoàn thành bài học rồi!</h3>
                <p className="text-slate-500 font-bold max-w-sm mx-auto leading-relaxed text-sm">
                  Chúc mừng bạn! Bạn đã chinh phục toàn bộ các câu hỏi trong bài tập lần này với tinh thần bứt phá cực kỳ xuất sắc.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl grid grid-cols-2 gap-4">
                <div className="border-r border-slate-200/80">
                  <span className="text-2xl font-black text-slate-800 font-mono">{totalQuestions}</span>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Tổng câu hỏi</p>
                </div>
                <div>
                  <span className="text-2xl font-black text-emerald-600 font-mono">{answeredCount}</span>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Đã hoàn thành</p>
                </div>
              </div>

              {fileError && (
                <p className="text-xs font-bold text-rose-500 flex items-center gap-1 bg-rose-50 p-3 rounded-xl border border-rose-100 text-left">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {fileError}
                </p>
              )}

              <div className="flex flex-col gap-3 pt-4">
                <Button
                  onClick={() => handleSubmitQuiz(cls, false)}
                  disabled={submittingAnswer}
                  className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm uppercase tracking-wider rounded-2xl transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {submittingAnswer ? 'Đang gửi bài lên mây...' : 'Nộp bài chính thức'}
                </Button>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playSynthSound('click');
                      setShowScoreCard(false);
                    }}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider rounded-xl transition-all border-none cursor-pointer"
                  >
                    Xem lại câu hỏi
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSubmitQuiz(cls, true)}
                    disabled={submittingAnswer}
                    className="flex-1 py-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                  >
                    Lưu nháp tạm
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. DUOLINGO STYLE FOOTER CONTROLS */}
      {!showScoreCard && (
        <footer className="bg-white border-t border-slate-200/80 py-6 px-6 md:px-12 max-w-5xl mx-auto w-full sticky bottom-0 z-40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={handlePrev}
              className={`px-5 py-3 rounded-2xl font-black text-sm border-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                currentIndex === 0 
                  ? 'border-slate-100 text-slate-300 pointer-events-none' 
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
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
              className="hidden sm:flex px-4 py-3 rounded-2xl text-xs font-black bg-amber-50 border-2 border-amber-200 text-amber-700 hover:bg-amber-100 transition-all items-center gap-1 cursor-pointer"
              title="Lưu nháp câu trả lời đã điền"
            >
              <Clock className="w-4 h-4 text-amber-600" />
              LƯU NHÁP TẠM
            </button>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="px-8 py-3.5 rounded-2xl font-black text-sm bg-sky-500 hover:bg-sky-600 text-white hover:shadow-md hover:shadow-sky-500/15 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {currentIndex === totalQuestions - 1 ? 'KIỂM TRA & HOÀN THÀNH' : 'TIẾP TỤC'}
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </footer>
      )}
    </div>
  );
};
