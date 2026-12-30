import { TimedQuiz } from './quiz/TimedQuiz';
import {answered,attempt,checked,isTimed,questionError,updateAttempt} from '../../lib/assessment';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Sparkles, Mic } from 'lucide-react';
import { ClassSession } from '../../types';
import { MultipleChoiceQuestion } from './quiz/MultipleChoiceQuestion';
import { FillBlankQuestion } from './quiz/FillBlankQuestion';
import { ClozeQuestion } from './quiz/ClozeQuestion';
import { OrderingQuestion } from './quiz/OrderingQuestion';
import { EssayQuestion } from './quiz/EssayQuestion';
import { AudioQuestion } from './quiz/AudioQuestion';
import { QuizFooter } from './quiz/QuizFooter';
import { QuizHeader } from './quiz/QuizHeader';
import { playTextToSpeech, cancelCurrentAudio } from '../../utils/audioUtils';
import {
  isStudentQuestionAnswerCorrect,
  checkSingleQuestionViaServer,
  ProtectedQuizQuestion,
  ServerSingleQuestionCheckResult,
} from '../../utils/quizSecurityUtils';
import {
  MOTIVATIONAL_MESSAGES,
  PRAISE_MESSAGES,
  playSynthSound,
  shuffleArray,
} from './quiz/duolingoQuizUtils';
import { DuolingoScoreCard } from './quiz/DuolingoScoreCard';
import { DuolingoBreakModal } from './quiz/DuolingoBreakModal';
import { DuolingoCheckedBanner } from './quiz/DuolingoCheckedBanner';

export interface DuolingoQuizProps {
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

export const DuolingoQuiz: React.FC<DuolingoQuizProps> = props =>
  isTimed(props.cls) ? <TimedQuiz {...props}/> : <PracticeQuiz {...props}/>;

const PracticeQuiz: React.FC<DuolingoQuizProps> = ({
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
  const [selectedBlankIndex, setSelectedBlankIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');

  useEffect(() => {
    setSelectedBlankIndex(null);
  }, [currentIndex]);

  const data = useMemo(() => attempt(quizAnswers), [quizAnswers]);
  const wasSolved = (q: ProtectedQuizQuestion) => {
    return (
      data.issues?.includes(q.id) ||
      (!!data.history?.[q.id]?.solved &&
        (!!q.serverVaultToken || isStudentQuestionAnswerCorrect(q, quizAnswers[q.id])))
    );
  };
  const [showScoreCard, setShowScoreCard] = useState(
    () => !!cls.homeworkQuiz?.length && cls.homeworkQuiz.every(wasSolved)
  );

  const [currentMascotMessage, setCurrentMascotMessage] = useState(MOTIVATIONAL_MESSAGES[0]);
  const [isChecked, setIsChecked] = useState<boolean>(false);
  const [isCheckingAnswer, setIsCheckingAnswer] = useState<boolean>(false);
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean>(true);
  const [wrongDetails, setWrongDetails] = useState<string>('');
  const [currentPraise, setCurrentPraise] = useState<string>('');
  const [verifiedRevealMap, setVerifiedRevealMap] = useState<Record<string, ServerSingleQuestionCheckResult>>({});

  const [questionsAnsweredInSession, setQuestionsAnsweredInSession] = useState<number>(0);
  const [showBreakModal, setShowBreakModal] = useState<boolean>(false);
  const [breakCountdown, setBreakCountdown] = useState<number>(3);
  const [breakMilestone, setBreakMilestone] = useState<number>(5);
  const [breakQuote, setBreakQuote] = useState<string>('');

  const { initialShuffledQuestions, initialCorrectIds } = useMemo(() => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) {
      return { initialShuffledQuestions: [], initialCorrectIds: [] };
    }
    if (cls.studentQuizSubmission?.isDraft && cls.studentQuizSubmission.answers) {
      const correctIds: string[] = [];
      const uncorrectQuestions = cls.homeworkQuiz.filter((q) => {
        const correct = wasSolved(q);
        if (correct) correctIds.push(q.id);
        return !correct;
      });

      return {
        initialShuffledQuestions:
          uncorrectQuestions.length > 0 ? shuffleArray(uncorrectQuestions) : shuffleArray([...cls.homeworkQuiz]),
        initialCorrectIds: correctIds,
      };
    }

    return {
      initialShuffledQuestions: shuffleArray([...cls.homeworkQuiz]),
      initialCorrectIds: [],
    };
  }, [cls.id, cls.studentQuizSubmission]);

  const [activeQuestions, setActiveQuestions] = useState<ProtectedQuizQuestion[]>(initialShuffledQuestions);
  const [correctQuestionIds, setCorrectQuestionIds] = useState<string[]>(initialCorrectIds);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const subjectiveQuestions = useMemo(
    () => (cls.homeworkQuiz || []).filter((q) => ['essay', 'audio'].includes(q.type || '')),
    [cls.homeworkQuiz]
  );

  useEffect(() => {
    setActiveQuestions(initialShuffledQuestions);
    setCorrectQuestionIds(initialCorrectIds);

    if (initialShuffledQuestions && initialShuffledQuestions.length > 0) {
      const firstUnanswered = initialShuffledQuestions.findIndex((q) => !answered(q, quizAnswers[q.id]));
      setCurrentIndex(firstUnanswered !== -1 ? firstUnanswered : 0);
    } else {
      setCurrentIndex(0);
    }


    setEditingQuestionId(null);

  }, [cls.id]);

  const totalQuestions = activeQuestions.length;
  const currentQuestion = activeQuestions[currentIndex] || activeQuestions[0] || null;
  const [isPlaying, setIsPlaying] = useState(false);
  const visualizerRefs = useRef<(HTMLDivElement | null)[]>([]);

  const isQuestionAnswered = (q: ProtectedQuizQuestion) => !!q && answered(q, quizAnswers[q.id]);
  const duplicate = cls.homeworkQuiz?.some((q) => q !== currentQuestion && q.id === currentQuestion?.id);
  const invalid = duplicate
    ? 'Hai câu dùng chung mã.'
    : currentQuestion && !currentQuestion.serverVaultToken
      ? questionError(currentQuestion)
      : '';

  useEffect(() => {
    setIsChecked(false);
    setIsCheckingAnswer(false);
    setIsAnswerCorrect(true);
    setWrongDetails('');
  }, [currentIndex, activeQuestions]);

  const checkedState: 'idle' | 'selected' | 'checked' = useMemo(() => {
    if (isChecked) return 'checked';
    return isQuestionAnswered(currentQuestion) ? 'selected' : 'idle';
  }, [isChecked, currentQuestion, quizAnswers]);

  useEffect(() => {
    if (!isPlaying && visualizerRefs.current) {
      visualizerRefs.current.forEach((el) => {
        if (el) el.style.height = '20%';
      });
    }
  }, [isPlaying]);

  const handleAudioData = (data: Uint8Array) => {
    if (!visualizerRefs.current) return;
    for (let i = 0; i < 12; i++) {
      const el = visualizerRefs.current[i];
      if (el) el.style.height = `${20 + ((data[i + 1] || 0) / 255) * 80}%`;
    }
  };

  useEffect(() => {
    if (currentQuestion && currentQuestion.type === 'listen-fill') {
      const textToPlay = currentQuestion.correctText || currentQuestion.questionText || '';
      if (textToPlay) {
        setIsPlaying(true);
        playTextToSpeech(
          textToPlay,
          1.0,
          currentQuestion.audioData,
          (playing) => setIsPlaying(playing),
          handleAudioData
        );
      }
    }
    return () => {
      cancelCurrentAudio();
    };
  }, [currentIndex, currentQuestion?.id]);

  const currentType = useMemo(() => {
    if (!currentQuestion) return 'multiple-choice';
    const rawType = currentQuestion.type || 'multiple-choice';
    return ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'essay', 'audio', 'listen-fill'].includes(rawType)
      ? rawType
      : 'multiple-choice';
  }, [currentQuestion]);

  const checkCurrentAnswer = async () => {
    if (!currentQuestion || isCheckingAnswer || invalid) return;
    const protectedQ = currentQuestion as ProtectedQuizQuestion;
    const studentAns = quizAnswers[currentQuestion.id];

    const hasPlaintextLocally =
      ['essay', 'audio'].includes(currentType) ||
      typeof protectedQ.correctOptionIndex === 'number' ||
      Boolean(protectedQ.correctText) ||
      (Array.isArray(protectedQ.clozeAnswers) && protectedQ.clozeAnswers.length > 0);

    let checkRes: ServerSingleQuestionCheckResult;
    if (hasPlaintextLocally || !protectedQ.serverVaultToken) {
      const localCorrect = isStudentQuestionAnswerCorrect(protectedQ, studentAns);
      let details = '';
      if (!localCorrect) {
        if (currentType === 'multiple-choice' && typeof protectedQ.correctOptionIndex === 'number') {
          const idx = protectedQ.correctOptionIndex;
          const optText = protectedQ.options?.[idx];
          if (optText !== undefined) {
            details = `Đáp án đúng là: ${String.fromCharCode(65 + idx)}. ${optText}`;
          }
        } else if (currentType === 'cloze' && Array.isArray(protectedQ.clozeAnswers)) {
          details = `Đáp án đúng theo thứ tự là: ${protectedQ.clozeAnswers
            .map((w, i) => `[${i + 1}] ${w}`)
            .join(', ')}`;
        } else if (protectedQ.correctText) {
          details = `Đáp án đúng là: "${protectedQ.correctText}"`;
        }
      }
      checkRes = {
        isCorrect: localCorrect,
        details: details || (localCorrect ? 'Chính xác tuyệt vời!' : 'Câu trả lời chưa chính xác, hãy kiểm tra lại nhé!'),
        explanation: protectedQ.explanation,
        correctOptionIndex: protectedQ.correctOptionIndex,
        correctText: protectedQ.correctText,
        clozeAnswers: protectedQ.clozeAnswers,
      };
    } else {
      setIsCheckingAnswer(true);
      try {
        setFileError('');
        checkRes = await checkSingleQuestionViaServer(protectedQ, studentAns);
      } catch {
        setFileError('Chưa kiểm tra được đáp án. Hãy kiểm tra mạng và thử lại.');
        return;
      } finally {
        setIsCheckingAnswer(false);
      }
    }

    const correct = checkRes.isCorrect;

    setVerifiedRevealMap((prev) => ({ ...prev, [currentQuestion.id]: checkRes }));
    setQuizAnswers((prev) =>
      checked(prev, { ...currentQuestion, clozeAnswers: checkRes.clozeAnswers }, correct)
    );
    setIsAnswerCorrect(correct);
    setWrongDetails(checkRes.details || '');
    setIsChecked(true);

    if (correct) {
      playSynthSound('correct');
      const randomPraise = ['essay', 'audio'].includes(currentType)
        ? 'Ghi nhận bài làm thành công! ✨'
        : PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)];
      setCurrentPraise(randomPraise);
      setCorrectQuestionIds((prev) => (prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]));
    } else {
      playSynthSound('wrong');
      setCorrectQuestionIds((prev) => prev.filter((id) => id !== currentQuestion.id));
    }
  };

  useEffect(() => {
    if (!currentQuestion) return;
    setCurrentMascotMessage(MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)]);
  }, [currentIndex, activeQuestions]);

  if (totalQuestions === 0) {
    return (
      <div className="text-center p-8">
        <p className="text-slate-500 font-bold">Không tìm thấy câu hỏi trắc nghiệm nào.</p>
      </div>
    );
  }

  const handleNext = (skipped?: string) => {
    if (
      currentQuestion &&
      !isAnswerCorrect &&
      ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'listen-fill'].includes(currentType)
    ) {
      setQuizAnswers((prev) => {
        const next = { ...prev };
        delete next[currentQuestion.id];
        return next;
      });
    }

    if (currentIndex < totalQuestions - 1) {
      setDirection('forward');
      playSynthSound('click');
      setCurrentIndex((prev) => prev + 1);
    } else {
      const remainingQuestions = (cls.homeworkQuiz || []).filter(
        (q) => q.id !== skipped && !correctQuestionIds.includes(q.id)
      );
      if (remainingQuestions.length > 0) {
        playSynthSound('popup');
        toast.info(
          <div className="flex flex-col gap-1 text-left">
            <span className="font-extrabold text-slate-900 text-sm">💡 Bắt đầu vòng ôn tập!</span>
            <span className="text-xs text-slate-600 font-bold">
              Ôn tập lại {remainingQuestions.length} câu chưa chính xác nhé!
            </span>
          </div>,
          { duration: 4500 }
        );
        setActiveQuestions(shuffleArray(remainingQuestions));
        setCurrentIndex(0);
        setDirection('forward');
      } else {
        playSynthSound('complete');
        setShowScoreCard(true);
      }
    }
  };

  const proceedNextWithBreakCheck = () => {
    const nextCount = questionsAnsweredInSession + 1;
    setQuestionsAnsweredInSession(nextCount);

    if (nextCount > 0 && nextCount % 5 === 0) {
      setBreakMilestone(nextCount);
      setBreakQuote(MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)]);
      setBreakCountdown(3);
      setShowBreakModal(true);
      playSynthSound('complete');
    } else {
      handleNext();
    }
  };

  useEffect(() => {
    if (!showBreakModal) return;
    const timer = setInterval(() => {
      setBreakCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setShowBreakModal(false);
          handleNext();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showBreakModal]);

  const handleSkipBreak = () => {
    setShowBreakModal(false);
    handleNext();
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setDirection('backward');
      playSynthSound('click');
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const selectedOpt = quizAnswers[currentQuestion?.id];
  const currentTextValue =
    String(quizAnswers[currentQuestion?.id]) === '-1' ? '' : quizAnswers[currentQuestion?.id] || '';

  const answeredCount = cls.homeworkQuiz?.filter((q) => correctQuestionIds.includes(q.id)).length || 0;
  const totalUniqueQuestions = cls.homeworkQuiz?.length || 1;
  const progressPercentage =
    showScoreCard || answeredCount >= totalUniqueQuestions
      ? 100
      : Math.min(100, Math.round((answeredCount / totalUniqueQuestions) * 100));
  const remainingCount = Math.max(0, totalUniqueQuestions - answeredCount);

  const slideVariants = {
    enter: (dir: 'forward' | 'backward') => ({ x: dir === 'forward' ? 40 : -40, opacity: 0 }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.14, ease: 'easeOut' as const },
    },
    exit: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? -40 : 40,
      opacity: 0,
      transition: { duration: 0.1, ease: 'easeIn' as const },
    }),
  };

  return (
    <div className="fixed inset-0 bg-[#fbfcfd] z-50 overflow-y-auto flex flex-col justify-between font-sans select-none">
      <QuizHeader
        onClose={() => { if (!submittingAnswer) onClose(); }}
        progressPercentage={progressPercentage}
        answeredCount={answeredCount}
        totalUniqueQuestions={totalUniqueQuestions}
        remainingCount={remainingCount}
      />

      <div role="status" className="text-center text-xs py-1 text-slate-600">
        {fileError && !showScoreCard && <p className="text-rose-700">{fileError}</p>}
        {autoSaveStatus === 'saving' && 'Đang lưu nháp…'}
        {autoSaveStatus === 'saved' && 'Đã lưu nháp'}
        {autoSaveStatus === 'error' && <span className="text-rose-700">Chưa lưu được bài. Hãy giữ trang này và thử lại.</span>}
      </div>
      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8 flex flex-col justify-start items-center gap-6">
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
              <div className="relative overflow-hidden bg-gradient-to-r from-emerald-50/70 to-teal-50/50 border border-emerald-100/60 p-5 rounded-3xl w-full flex items-start gap-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-600 shadow-sm">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div className="text-left flex-1">
                  <p className="text-xs font-black text-emerald-800 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                    Trợ lý phản xạ
                  </p>
                  <p className="text-sm font-semibold text-slate-600 leading-relaxed">{currentMascotMessage}</p>
                </div>
              </div>

              <div className="space-y-3">
                <span className="px-3.5 py-1.5 bg-sky-100 text-sky-700 text-xs font-black uppercase tracking-wider rounded-xl border border-sky-200 inline-block">
                  {currentType === 'multiple-choice' && 'Trắc nghiệm phản xạ 🎯'}
                  {currentType === 'fill-blank' && 'Điền từ tự luận ✍️'}
                  {currentType === 'cloze' && 'Điền khuyết văn bản 📝'}
                  {currentType === 'ordering' && 'Sắp xếp câu tiếng Anh 🧩'}
                  {currentType === 'listen-fill' && 'Nghe & Chép chính tả 🎧'}
                  {currentType === 'essay' && 'Trình bày tự luận 📖'}
                  {currentType === 'audio' && 'Ghi âm phát âm 🎙️'}
                </span>

                {currentType === 'audio' ? (
                  <div className="mt-3 bg-gradient-to-br from-sky-50/80 via-blue-50/40 to-indigo-50/30 border-2 border-sky-200/90 rounded-2xl p-5 md:p-6 shadow-xs text-left">
                    <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-sky-200/60 text-sky-800 font-extrabold text-xs md:text-sm uppercase tracking-wider">
                      <Mic className="w-4 h-4 text-sky-600 animate-pulse" />
                      <span>Đề bài nói</span>
                    </div>
                    <div className="text-base md:text-lg font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {currentQuestion.questionText}
                    </div>
                  </div>
                ) : (
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-snug whitespace-pre-wrap">
                    {currentType === 'ordering'
                      ? 'Dịch và sắp xếp các từ thành câu đúng:'
                      : currentType === 'listen-fill'
                      ? 'Lắng nghe và chép lại câu tiếng Anh chính xác:'
                      : currentQuestion.questionText}
                  </h2>
                )}
              </div>

              {invalid&&<div role="alert" className="my-3 rounded-xl bg-amber-50 p-4 text-amber-900">
                <p>Đề cần giáo viên kiểm tra · {invalid}</p>
                <button className="mt-2 rounded-xl bg-amber-800 p-3 font-bold text-white" onClick={()=>{
                  const id=currentQuestion.id;
                  setQuizAnswers(prev=>updateAttempt(prev,{issues:[...new Set([...(attempt(prev).issues||[]),id])]}));
                  setCorrectQuestionIds(prev=>[...new Set([...prev,id])]);
                  handleNext(id);
                }}>Báo lỗi khi nộp và bỏ qua câu này</button></div>}
              {!invalid&&<div inert={isChecked||isCheckingAnswer} className="mt-8 bg-white border border-slate-200 shadow-xs rounded-[32px] p-6 md:p-8">
                {currentType === 'multiple-choice' && (
                  <MultipleChoiceQuestion
                    question={currentQuestion}
                    selectedOpt={selectedOpt}
                    checkedState={checkedState}
                    verifiedCorrectOptionIndex={verifiedRevealMap[currentQuestion.id]?.correctOptionIndex}
                    onOptionSelect={(oIndex) => {
                      playSynthSound('click');
                      setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: oIndex }));
                      setIsChecked(false);
                    }}
                  />
                )}

                {currentType === 'fill-blank' && (
                  <FillBlankQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'cloze' && (
                  <ClozeQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                    selectedBlankIndex={selectedBlankIndex}
                    setSelectedBlankIndex={setSelectedBlankIndex}
                  />
                )}

                {(currentType === 'ordering' || currentType === 'listen-fill') && (
                  <OrderingQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                    type={currentType as any}
                    isPlaying={isPlaying}
                    setIsPlaying={setIsPlaying}
                    playAudio={(rate, onStateChange, onData) => {
                      playTextToSpeech(
                        currentQuestion.correctText || '',
                        rate,
                        currentQuestion.audioData,
                        onStateChange,
                        onData
                      );
                    }}
                    visualizerRefs={visualizerRefs}
                  />
                )}

                {currentType === 'essay' && (
                  <EssayQuestion
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'audio' && (
                  <AudioQuestion
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}
              </div>}
            </motion.div>
          ) : (
            <DuolingoScoreCard
              cls={cls}
              subjectiveQuestions={subjectiveQuestions.filter(q=>!data.issues?.includes(q.id))}
              quizAnswers={quizAnswers}
              setQuizAnswers={setQuizAnswers}
              editingQuestionId={editingQuestionId}
              setEditingQuestionId={setEditingQuestionId}
              fileError={fileError}
              submittingAnswer={submittingAnswer}
              onReviewQuestions={() => {
                setActiveQuestions([...(cls.homeworkQuiz||[])]);
                setCurrentIndex(0);
                setShowScoreCard(false);
              }}
              handleSubmitQuiz={handleSubmitQuiz}
            />
          )}
        </AnimatePresence>
      </main>

      {!showScoreCard && (
        <div className="sticky bottom-0 left-0 right-0 z-40">
          <DuolingoCheckedBanner
            visible={checkedState === 'checked'}
            isAnswerCorrect={isAnswerCorrect}
            currentType={currentType}
            currentPraise={currentPraise}
            wrongDetails={wrongDetails}
            explanation={currentQuestion.explanation || verifiedRevealMap[currentQuestion.id]?.explanation}
            isLastQuestion={currentIndex === totalQuestions - 1}
            onContinue={() => {
              setIsChecked(false);
              proceedNextWithBreakCheck();
            }}
          />

          {checkedState !== 'checked' && (
            <QuizFooter
              currentIndex={currentIndex}
              totalQuestions={totalQuestions}
              checkedState={checkedState}
              currentType={currentType}
              submittingAnswer={submittingAnswer}
              isChecking={isCheckingAnswer}
              handlePrev={handlePrev}
              handleNext={proceedNextWithBreakCheck}
              checkCurrentAnswer={checkCurrentAnswer}
              handleSubmitQuiz={handleSubmitQuiz}
              cls={cls}
            />
          )}
        </div>
      )}

      <DuolingoBreakModal
        isOpen={showBreakModal}
        breakMilestone={breakMilestone}
        breakQuote={breakQuote}
        breakCountdown={breakCountdown}
        onSkipBreak={handleSkipBreak}
      />
    </div>
  );
};
