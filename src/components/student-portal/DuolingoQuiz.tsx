import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { 
  X, Check, ChevronLeft, ChevronRight, Sparkles, Award, Play, 
  HelpCircle, Volume2, Mic, CheckCircle2, Clock, AlertTriangle, 
  Send, ListPlus, Flame, Smile, GraduationCap, Trophy
} from 'lucide-react';
import { ClassSession } from '../../types';
import { MultipleChoiceQuestion } from './quiz/MultipleChoiceQuestion';
import { FillBlankQuestion } from './quiz/FillBlankQuestion';
import { ClozeQuestion } from './quiz/ClozeQuestion';
import { OrderingQuestion } from './quiz/OrderingQuestion';
import { EssayQuestion } from './quiz/EssayQuestion';
import { AudioQuestion } from './quiz/AudioQuestion';
import { QuizFooter } from './quiz/QuizFooter';

import { QuizHeader } from './quiz/QuizHeader';


import { AudioRecorder } from './AudioRecorder';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';
import { soundEffects } from '../../utils/soundEffects';
import { playTextToSpeech } from '../../utils/audioUtils';

const normalizeString = (str: string) => str.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, "").replace(/\s+/g, " ").trim();

const shuffleArray = <T,>(arr: T[]): T[] => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const checkFillBlankCorrect = (studentAns: string | number | undefined, correctAns: string | undefined): boolean => {
  const normS = normalizeString(String(studentAns || ''));
  const normC = normalizeString(String(correctAns || ''));
  if (normS === normC && normC.length > 0) return true;
  if (normC.length > 0 && normS.includes(normC)) {
     const regex = new RegExp(`(^|\\s)${normC}(\\s|$)`, 'i');
     return regex.test(normS);
  }
  return false;
};

type MascotSpecies = 'owl' | 'dolphin' | 'parrot';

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

// Synthesis audio engine delegating to customizable soundEffects manager
const playSynthSound = (type: 'correct' | 'wrong' | 'complete' | 'click' | 'popup') => {
  if (type === 'correct') {
    soundEffects.playCorrect();
  } else if (type === 'wrong') {
    soundEffects.playWrong();
  } else if (type === 'complete') {
    soundEffects.playQuizComplete();
  } else if (type === 'click') {
    soundEffects.playClick();
  } else if (type === 'popup') {
    soundEffects.playTab();
  }
};

const MOTIVATIONAL_MESSAGES = [
  "Cố lên bạn ơi! Bạn đang làm rất tốt đấy! 🦉",
  "Luyện tập mỗi ngày giúp bộ não học từ vựng nhanh hơn gấp 10 lần! 🔥",
  "Wow! Tư duy rất nhạy bén! Tiếp tục giữ vững phong độ nhé! 🌟",
  "Đừng sợ sai! Sai sót giúp chúng ta phát triển phản xạ hoàn hảo! 💪",
  "Mỗi câu hỏi là một bước tiến đến sự tinh thông! Tiến lên nào! 🚀",
  "Bạn thông minh tuyệt vời! Gần chạm mốc hoàn thành rồi! 🏆",
  "Hãy hít một hơi thật sâu và tiếp tục bứt phá giới hạn nhé! 🧘",
  "Bạn đang đi đúng hướng rồi đó, hãy tin tưởng vào bản thân nhé! 💖",
  "Kiên trì chính là chiếc chìa khóa vạn năng dẫn tới thành công! 🔑",
  "Mỗi bước đi nhỏ hôm nay sẽ tạo nên một hành trình vĩ đại ngày mai! 🌌",
  "Tuyệt vời chưa kìa! Điểm số đang vẫy gọi bạn phía trước đó! 💫",
  "Không có gì có thể làm khó được sự tập trung phi thường của bạn! 🎯",
  "Não bộ của bạn đang phát ra những tia sáng trí tuệ rực rỡ đấy! ⚡",
  "Bạn đang biến những thử thách khó khăn thành cơ hội tỏa sáng! ✨",
  "Chăm chỉ hôm nay, gặt hái quả ngọt ngày mai! Tiếp tục tiến lên nào! 🌾",
  "Thần thái tự tin và sự nhẫn nại chính là siêu năng lực của bạn! 🦸",
  "Bạn học hỏi cực kỳ nhanh! Cứ đà này bạn sẽ sớm vô địch học đường! 🥇",
  "Chỉ một vài câu nữa thôi là bạn đã chinh phục được đỉnh núi này rồi! 🏔️",
  "Các thầy cô và bạn bè tại TutorFlow luôn tự hào về nỗ lực tuyệt vời của bạn! 🏫",
  "Phản xạ của bạn nhạy như chớp vậy! Quá đỉnh luôn bạn ơi! ⚡",
  "Mỗi câu trả lời đúng hay sai đều giúp bạn tích lũy thêm 100 điểm kinh nghiệm! 🎮",
  "Hãy mỉm cười và giữ vững ngọn lửa đam mê trong tim nhé! 🥰",
  "Tuyệt đỉnh cú mèo! Sự kiên nhẫn của bạn đúng là không có đối thủ! 🦉",
  "Cá heo nhảy múa chúc mừng bước tiến vượt bậc của bạn hôm nay! 🐬",
  "Chú vẹt sắc màu đang reo hò cổ vũ cho tinh thần học tập của bạn đó! 🦜",
  "Hãy tin vào quá trình tự học nhé! Bạn đang giỏi lên từng giây! 📈",
  "Không có khó khăn nào có thể cản bước bạn, bạn quả là một chiến binh học tập cừ khôi! ⚔️",
  "Hãy nhớ rằng: 'Thiên tài chỉ có 1% năng khiếu bẩm sinh, 99% còn lại là nhờ nỗ lực'! Bạn chính là minh chứng! 💡",
  "Mỗi khi bạn vượt qua một câu hỏi, thế giới lại có thêm một người thông thái! 🌍",
  "Tuyệt vời ông mặt trời! Hãy tỏa sáng rực rỡ như ánh bình minh hôm nay nhé! ☀️",
  "TutorFlow đồng hành cùng sự bứt phá vượt bậc của bạn! Cố lên nào! 🚀"
];

const PRAISE_MESSAGES = [
  "Xuất sắc quá bạn ơi! 🌟",
  "Chính xác tuyệt vời! 🎉",
  "Quá siêu đẳng! 🏆",
  "Bộ não thiên tài là đây! 🧠⚡",
  "Không thể tin được, quá chuẩn! ✨",
  "Tuyệt đỉnh cú mèo! 🦉",
  "Đúng rồi! Bạn giỏi quá! 💖",
  "Trí tuệ vượt bậc! 🚀",
  "Thật không thể cản phá! 🔥",
  "Đáp án hoàn hảo! 💎"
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
  const [selectedBlankIndex, setSelectedBlankIndex] = useState<number | null>(null);

  // Reset selectedBlankIndex when question changes
  useEffect(() => {
    setSelectedBlankIndex(null);
  }, [currentIndex]);

  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [showScoreCard, setShowScoreCard] = useState(() => {
    if (cls.studentQuizSubmission?.isDraft && cls.studentQuizSubmission.answers && cls.homeworkQuiz) {
      const draftAnswers = cls.studentQuizSubmission.answers;
      let correctCount = 0;
      cls.homeworkQuiz.forEach(q => {
        const qType = q.type || 'multiple-choice';
        const studentAns = draftAnswers[q.id];
        if (studentAns === undefined || studentAns === null || studentAns === '') return;
        
        let correct = false;
        if (qType === 'multiple-choice') {
          correct = studentAns === q.correctOptionIndex;
        } else if (qType === 'fill-blank') {
          correct = checkFillBlankCorrect(studentAns, q.correctText);
        } else if (qType === 'ordering') {
          correct = normalizeString(String(studentAns)) === normalizeString(String(q.correctText || ''));
        } else if (qType === 'cloze') {
          try {
            const obj = JSON.parse(String(studentAns || '{}'));
            correct = true;
            for (let i = 0; i < (q.clozeAnswers || []).length; i++) {
              if ((obj[i] || '').trim().toLowerCase() !== (q.clozeAnswers[i] || '').trim().toLowerCase()) {
                correct = false; break;
              }
            }
          } catch (e) { correct = false; }
        } else {
          if (String(studentAns).trim() !== '') correct = true;
        }
        if (correct) correctCount++;
      });
      if (correctCount === cls.homeworkQuiz.length && cls.homeworkQuiz.length > 0) return true;
    }
    return false;
  });
  const [currentMascotMessage, setCurrentMascotMessage] = useState(MOTIVATIONAL_MESSAGES[0]);
  const [mascotState, setMascotState] = useState<'idle' | 'excited' | 'thinking' | 'victory'>('idle');
  const [mascotSpecies, setMascotSpecies] = useState<MascotSpecies>(() => {
    return (localStorage.getItem('TF_MASCOT_SPECIES') as MascotSpecies) || 'owl';
  });

  // Duolingo step-by-step check states
  const [checkedState, setCheckedState] = useState<'idle' | 'selected' | 'checked'>('idle');
  const [isAnswerCorrect, setIsAnswerCorrect] = useState<boolean>(true);
  const [wrongDetails, setWrongDetails] = useState<string>('');
  const [currentPraise, setCurrentPraise] = useState<string>('');

  // 5-Question Encouraging Break Modal States
  const [questionsAnsweredInSession, setQuestionsAnsweredInSession] = useState<number>(0);
  const [showBreakModal, setShowBreakModal] = useState<boolean>(false);
  const [breakCountdown, setBreakCountdown] = useState<number>(3);
  const [breakMilestone, setBreakMilestone] = useState<number>(5);
  const [breakQuote, setBreakQuote] = useState<string>('');

  // Shuffled questions generated ONCE on mount and stable for this session
  const { initialShuffledQuestions, initialCorrectIds } = useMemo(() => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) return { initialShuffledQuestions: [], initialCorrectIds: [] };
    
    // Check if returning to a draft
    if (cls.studentQuizSubmission?.isDraft && cls.studentQuizSubmission.answers) {
      const draftAnswers = cls.studentQuizSubmission.answers;
      const correctIds: string[] = [];
      const uncorrectQuestions = cls.homeworkQuiz.filter(q => {
        const qType = q.type || 'multiple-choice';
        const studentAns = draftAnswers[q.id];
        
        if (studentAns === undefined || studentAns === null || studentAns === '') return true;
        
        let correct = false;
        if (qType === 'multiple-choice') {
          correct = studentAns === q.correctOptionIndex;
        } else if (qType === 'fill-blank') {
          correct = checkFillBlankCorrect(studentAns, q.correctText);
        } else if (qType === 'ordering') {
          correct = normalizeString(String(studentAns)) === normalizeString(String(q.correctText || ''));
        } else if (qType === 'cloze') {
          try {
            const obj = JSON.parse(String(studentAns || '{}'));
            correct = true;
            for (let i = 0; i < (q.clozeAnswers || []).length; i++) {
              if ((obj[i] || '').trim().toLowerCase() !== (q.clozeAnswers[i] || '').trim().toLowerCase()) {
                correct = false;
                break;
              }
            }
          } catch (e) {
            correct = false;
          }
        } else {
          if (String(studentAns).trim() !== '') {
            correct = true;
          }
        }
        
        if (correct) {
          correctIds.push(q.id);
        }
        
        return !correct;
      });

      return {
        initialShuffledQuestions: uncorrectQuestions.length > 0 ? shuffleArray(uncorrectQuestions) : shuffleArray([...cls.homeworkQuiz]),
        initialCorrectIds: correctIds
      };
    }
    
    return {
      initialShuffledQuestions: shuffleArray([...cls.homeworkQuiz]),
      initialCorrectIds: []
    };
  }, [cls.id, cls.studentQuizSubmission]);

  // Active list of questions being answered (gets reduced to incorrect ones during review rounds)
  const [activeQuestions, setActiveQuestions] = useState<any[]>(initialShuffledQuestions);

  // Keep track of which question IDs have been answered correctly at any point
  const [correctQuestionIds, setCorrectQuestionIds] = useState<string[]>(initialCorrectIds);
  // Keep track of which question IDs were answered incorrectly in the CURRENT round
  const [incorrectQuestionIds, setIncorrectQuestionIds] = useState<string[]>([]);
  const [reviewRoundActive, setReviewRoundActive] = useState<boolean>(false);
  const [roundNumber, setRoundNumber] = useState<number>(1);

  // Track incorrect attempts on the first try to compute accurate auto-graded score
  const [firstAttemptWrongIds, setFirstAttemptWrongIds] = useState<string[]>([]);
  // Track active question being edited in scorecard
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  // Numeric ticker state for the correct scorecard answers
  const [animatedCorrectCount, setAnimatedCorrectCount] = useState<number>(0);

  // Auto-graded questions memo
  const autoGradedQuestions = useMemo(() => {
    return (cls.homeworkQuiz || []).filter(q => ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'listen-fill'].includes(q.type || 'multiple-choice'));
  }, [cls.homeworkQuiz]);

  // Subjective questions (Pending / Chờ chấm) memo
  const subjectiveQuestions = useMemo(() => {
    return (cls.homeworkQuiz || []).filter(q => ['essay', 'audio'].includes(q.type || ''));
  }, [cls.homeworkQuiz]);

  // Score count of auto-graded correct answers on first try
  const firstAttemptCorrectAutoGradedCount = useMemo(() => {
    return autoGradedQuestions.filter(q => !firstAttemptWrongIds.includes(q.id)).length;
  }, [autoGradedQuestions, firstAttemptWrongIds]);

  // Sync if class session changes
  useEffect(() => {
    setActiveQuestions(initialShuffledQuestions);
    setCorrectQuestionIds(initialCorrectIds);
    setIncorrectQuestionIds([]);
    setReviewRoundActive(false);
    setRoundNumber(1);
    
    // Auto-navigate to first unanswered question if returning to a draft homework
    if (initialShuffledQuestions && initialShuffledQuestions.length > 0) {
      const firstUnanswered = initialShuffledQuestions.findIndex(q => {
        if (!q) return false;
        const qType = q.type || 'multiple-choice';
        if (qType === 'multiple-choice') {
          return quizAnswers[q.id] === undefined || quizAnswers[q.id] === -1;
        } else if (qType === 'cloze') {
          const val = quizAnswers[q.id];
          try {
            const obj = JSON.parse(String(val || '{}'));
            return Object.keys(obj).length === 0;
          } catch (e) {
            return true;
          }
        } else {
          return quizAnswers[q.id] === undefined || String(quizAnswers[q.id]).trim() === '' || String(quizAnswers[q.id]) === '-1';
        }
      });
      if (firstUnanswered !== -1) {
        setCurrentIndex(firstUnanswered);
      } else {
        setCurrentIndex(0);
      }
    } else {
      setCurrentIndex(0);
    }

    setFirstAttemptWrongIds([]);
    setEditingQuestionId(null);
    setAnimatedCorrectCount(0);
  }, [cls.id]);

  const isQuestionAnswered = (q: any) => {
    if (!q) return false;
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
      return quizAnswers[q.id] !== undefined && String(quizAnswers[q.id]).trim() !== '' && String(quizAnswers[q.id]) !== '-1';
    }
  };

  // Reset checkedState and correct status when question changes
  useEffect(() => {
    setCheckedState('idle');
    setIsAnswerCorrect(true);
    setWrongDetails('');
  }, [currentIndex, activeQuestions]);

  // Auto detect selection or reset state when question changes or answer is modified
  useEffect(() => {
    if (checkedState !== 'checked') {
      const answered = isQuestionAnswered(currentQuestion);
      setCheckedState(answered ? 'selected' : 'idle');
    }
  }, [currentIndex, activeQuestions, quizAnswers, checkedState]);

  const getEmojiForOption = (text: string) => {
    const lowercase = text.toLowerCase().trim();
    // Nouns & Objects
    if (lowercase.includes('bác sĩ') || lowercase.includes('doctor') || lowercase.includes('y tế')) return '🧑‍⚕️';
    if (lowercase.includes('tiếng anh') || lowercase.includes('english')) return '🇬🇧';
    if (lowercase.includes('giáo viên') || lowercase.includes('teacher')) return '👩‍🏫';
    if (lowercase.includes('nhà') || lowercase.includes('house') || lowercase.includes('home')) return '🏠';
    if (lowercase.includes('học sinh') || lowercase.includes('student')) return '🎒';
    if (lowercase.includes('táo') || lowercase.includes('apple')) return '🍎';
    if (lowercase.includes('sách') || lowercase.includes('book')) return '📚';
    if (lowercase.includes('bút') || lowercase.includes('pen')) return '✏️';
    if (lowercase.includes('máy tính') || lowercase.includes('computer')) return '💻';
    if (lowercase.includes('điện thoại') || lowercase.includes('phone')) return '📱';
    if (lowercase.includes('chó') || lowercase.includes('dog')) return '🐶';
    if (lowercase.includes('mèo') || lowercase.includes('cat')) return '🐱';
    if (lowercase.includes('xe') || lowercase.includes('car')) return '🚗';
    if (lowercase.includes('nước') || lowercase.includes('water')) return '💧';
    if (lowercase.includes('cơm') || lowercase.includes('rice')) return '🍚';
    if (lowercase.includes('sữa') || lowercase.includes('milk')) return '🥛';
    if (lowercase.includes('tiền') || lowercase.includes('money')) return '💵';
    if (lowercase.includes('thời gian') || lowercase.includes('time')) return '⏱️';
    
    // Verbs / Grammar
    if (['work', 'works', 'working', 'to work'].includes(lowercase) || lowercase.includes('làm việc')) return '💼';
    if (['play', 'plays', 'playing', 'to play'].includes(lowercase) || lowercase.includes('chơi')) return '🎮';
    if (['eat', 'eats', 'eating', 'to eat'].includes(lowercase) || lowercase.includes('ăn')) return '🍔';
    if (['go', 'goes', 'going', 'to go'].includes(lowercase) || lowercase.includes('đi')) return '🚶';
    if (['do', 'does', 'doing', 'to do'].includes(lowercase) || lowercase.includes('làm')) return '✅';
    if (['have', 'has', 'having', 'to have'].includes(lowercase) || lowercase.includes('có')) return '🤲';
    if (['is', 'am', 'are', 'was', 'were', 'be', 'been', 'being'].includes(lowercase)) return '✨';
    if (['look', 'looks', 'looking', 'to look', 'see', 'sees', 'seeing', 'to see'].includes(lowercase) || lowercase.includes('nhìn')) return '👀';
    if (['listen', 'listens', 'listening', 'to listen', 'hear'].includes(lowercase) || lowercase.includes('nghe')) return '👂';
    if (['speak', 'speaks', 'speaking', 'to speak', 'say', 'tell'].includes(lowercase) || lowercase.includes('nói')) return '🗣️';
    if (['run', 'runs', 'running', 'to run'].includes(lowercase) || lowercase.includes('chạy')) return '🏃';
    if (['sleep', 'sleeps', 'sleeping', 'to sleep'].includes(lowercase) || lowercase.includes('ngủ')) return '😴';
    if (['study', 'studies', 'studying', 'to study', 'learn'].includes(lowercase) || lowercase.includes('học')) return '📖';
    if (['buy', 'buys', 'buying', 'to buy'].includes(lowercase) || lowercase.includes('mua')) return '🛍️';
    if (['love', 'loves', 'loving', 'to love', 'like'].includes(lowercase) || lowercase.includes('yêu')) return '❤️';
    if (['think', 'thinks', 'thinking', 'to think'].includes(lowercase) || lowercase.includes('nghĩ')) return '🤔';

    // Adjectives / Adverbs
    if (lowercase.includes('tốt') || lowercase.includes('good') || lowercase.includes('well')) return '👍';
    if (lowercase.includes('xấu') || lowercase.includes('bad')) return '👎';
    if (lowercase.includes('vui') || lowercase.includes('happy')) return '😊';
    if (lowercase.includes('buồn') || lowercase.includes('sad')) return '😢';
    if (lowercase.includes('đẹp') || lowercase.includes('beautiful')) return '🌸';
    if (lowercase.includes('nhanh') || lowercase.includes('fast')) return '⚡';
    if (lowercase.includes('chậm') || lowercase.includes('slow')) return '🐢';
    
    // Default fallback based on word length to give some variety
    const hash = lowercase.length % 5;
    const fallbacks = ['🎯', '✨', '💡', '🧩', '🚀'];
    return fallbacks[hash];
  };

  const totalQuestions = activeQuestions.length;
  const currentQuestion = activeQuestions[currentIndex] || activeQuestions[0] || null;
  const [isPlaying, setIsPlaying] = useState(false);
  const visualizerRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Reset visualizer when playing stops
  useEffect(() => {
    if (!isPlaying && visualizerRefs.current) {
      visualizerRefs.current.forEach(el => {
        if (el) el.style.height = '20%';
      });
    }
  }, [isPlaying]);

  const handleAudioData = (data: Uint8Array) => {
    if (!visualizerRefs.current) return;
    for (let i = 0; i < 12; i++) {
      const el = visualizerRefs.current[i];
      if (el) {
        // Use bins 1-12 to avoid very low frequency rumbling
        const val = data[i + 1] || 0;
        const height = 20 + (val / 255) * 80;
        el.style.height = `${height}%`;
      }
    }
  };

  // Auto-play audio when opening a listen-fill or audio question
  useEffect(() => {
    if (currentQuestion && (currentQuestion.type === 'listen-fill')) {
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
  }, [currentIndex, currentQuestion?.id]);

  const checkCurrentAnswer = () => {
    if (!currentQuestion) return;
    let correct = true;
    let details = '';

    if (currentType === 'multiple-choice') {
      const selected = quizAnswers[currentQuestion.id];
      const correctIdx = currentQuestion.correctOptionIndex;
      correct = selected === correctIdx;
      if (!correct && correctIdx !== undefined && currentQuestion.options) {
        details = `Đáp án đúng là: ${String.fromCharCode(65 + correctIdx)}. ${currentQuestion.options[correctIdx]}`;
      }
    } else if (currentType === 'fill-blank') {
      const studentAns = String(quizAnswers[currentQuestion.id] || '').trim();
      const correctAns = String(currentQuestion.correctText || '').trim();
      correct = checkFillBlankCorrect(studentAns, correctAns);
      if (!correct) {
        details = `Đáp án đúng là: "${correctAns}"`;
        if (correctAns.length > 0 && normalizeString(studentAns).length > 0 && !normalizeString(studentAns).includes(normalizeString(correctAns))) {
            const regexMatch = new RegExp(`(^|\\s)${normalizeString(correctAns)}(\\s|$)`, 'i').test(normalizeString(studentAns));
            // add additional context to details here if needed, but keeping simple for now
        }
      }
    } else if (currentType === 'ordering' || currentType === 'listen-fill') {
      const studentAns = String(quizAnswers[currentQuestion.id] || '').trim();
      const correctAns = String(currentQuestion.correctText || '').trim();
      correct = normalizeString(studentAns) === normalizeString(correctAns);
      if (!correct) {
        details = `Đáp án đúng là: "${correctAns}"`;
      }
    } else if (currentType === 'cloze') {
      let answersObj: { [key: string]: string } = {};
      try {
        answersObj = JSON.parse(String(quizAnswers[currentQuestion.id] || '{}'));
      } catch (e) {}
      const correctAnswers = currentQuestion.clozeAnswers || [];
      for (let i = 0; i < correctAnswers.length; i++) {
        const studentWord = (answersObj[i] || '').trim().toLowerCase();
        const correctWord = (correctAnswers[i] || '').trim().toLowerCase();
        if (studentWord !== correctWord) {
          correct = false;
          break;
        }
      }
      if (!correct) {
        details = `Đáp án đúng theo thứ tự là: ${correctAnswers.map((w, i) => `[${i+1}] ${w}`).join(', ')}`;
      }
    } else {
      // essay or audio: always treated as recorded/correct
      correct = true;
      details = 'Bài làm tự luận của bạn đã được ghi nhận thành công!';
    }

    const isFirstAttempt = !correctQuestionIds.includes(currentQuestion.id) && !firstAttemptWrongIds.includes(currentQuestion.id);

    setIsAnswerCorrect(correct);
    setWrongDetails(details);
    setCheckedState('checked');

    if (correct) {
      playSynthSound('correct');
      setMascotState('excited');

      const randomPraise = ['essay', 'audio'].includes(currentType)
        ? 'Ghi nhận bài làm thành công! ✨'
        : PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)];
      setCurrentPraise(randomPraise);

      // Track correctly answered questions
      setCorrectQuestionIds(prev => {
        if (!prev.includes(currentQuestion.id)) {
          return [...prev, currentQuestion.id];
        }
        return prev;
      });
    } else {
      playSynthSound('wrong');
      setMascotState('thinking');

      if (isFirstAttempt && ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'listen-fill'].includes(currentType)) {
        setFirstAttemptWrongIds(prev => [...prev, currentQuestion.id]);
      }

      // Track incorrect question IDs to repeat them at the end of the round
      setIncorrectQuestionIds(prev => {
        if (!prev.includes(currentQuestion.id)) {
          return [...prev, currentQuestion.id];
        }
        return prev;
      });
    }
  };

  // Randomize mascot and message when question changes
  useEffect(() => {
    if (!currentQuestion) return;
    // Randomize mascot companion
    const speciesList: MascotSpecies[] = ['owl', 'dolphin', 'parrot'];
    const randomSpecies = speciesList[Math.floor(Math.random() * speciesList.length)];
    setMascotSpecies(randomSpecies);

    // Randomize motivational message
    const randomIdx = Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length);
    setCurrentMascotMessage(MOTIVATIONAL_MESSAGES[randomIdx]);

    playSynthSound('popup');
    setMascotState('thinking');
    const timer = setTimeout(() => {
      setMascotState('idle');
    }, 1500);
    return () => clearTimeout(timer);
  }, [currentIndex, activeQuestions]);

  // Set mascot to victory mode when success scorecard shows
  useEffect(() => {
    if (showScoreCard) {
      setMascotState('victory');
    }
  }, [showScoreCard]);

  // Climbing number ticker animation effect for auto-graded questions on scorecard mount
  useEffect(() => {
    if (showScoreCard) {
      setAnimatedCorrectCount(0);
      const target = firstAttemptCorrectAutoGradedCount;
      if (target === 0) {
        setAnimatedCorrectCount(0);
        return;
      }
      let current = 0;
      const duration = 1200; // ms
      const stepTime = Math.max(Math.floor(duration / target), 40);
      const timer = setInterval(() => {
        current += 1;
        setAnimatedCorrectCount(current);
        // Play a satisfying click ticker sound
        playSynthSound('click');
        if (current >= target) {
          clearInterval(timer);
        }
      }, stepTime);
      return () => clearInterval(timer);
    }
  }, [showScoreCard, firstAttemptCorrectAutoGradedCount]);

  if (totalQuestions === 0) {
    return (
      <div className="text-center p-8">
        <p className="text-slate-500 font-bold">Không tìm thấy câu hỏi trắc nghiệm nào.</p>
      </div>
    );
  }

  const handleNext = () => {
    // Clear wrong answer from state before moving on so they start fresh next time
    if (currentQuestion && !isAnswerCorrect && ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'listen-fill'].includes(currentType)) {
      setQuizAnswers(prev => {
        const next = { ...prev };
        delete next[currentQuestion.id];
        return next;
      });
    }

    if (currentIndex < totalQuestions - 1) {
      setDirection('forward');
      playSynthSound('click');
      setCurrentIndex(prev => prev + 1);
    } else {
      // End of current round! Check if we have remaining questions queued up to repeat.
      const remainingQuestions = (cls.homeworkQuiz || []).filter(q => !correctQuestionIds.includes(q.id));

      if (remainingQuestions.length > 0) {
        playSynthSound('popup');
        toast.info(
          <div className="flex flex-col gap-1 text-left">
            <span className="font-extrabold text-slate-900 text-sm">💡 Bắt đầu vòng ôn tập!</span>
            <span className="text-xs text-slate-600 font-bold">Ôn tập lại {remainingQuestions.length} câu chưa chính xác nhé!</span>
          </div>,
          { duration: 4500 }
        );

        setActiveQuestions(shuffleArray(remainingQuestions));
        setIncorrectQuestionIds([]); // Reset queue for this next round
        setReviewRoundActive(true);
        setRoundNumber(prev => prev + 1);
        setCurrentIndex(0);
        setDirection('forward');
      } else {
        // All correct! Score card victory.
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
      const randomMsg = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
      setBreakQuote(randomMsg);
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
      setBreakCountdown(prev => {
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
      setCurrentIndex(prev => prev - 1);
    }
  };

  const currentType = useMemo(() => {
    if (!currentQuestion) return 'multiple-choice';
    const rawType = currentQuestion.type || 'multiple-choice';
    return ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'essay', 'audio', 'listen-fill'].includes(rawType) ? rawType : 'multiple-choice';
  }, [currentQuestion]);

  const selectedOpt = quizAnswers[currentQuestion?.id];
  const currentTextValue = String(quizAnswers[currentQuestion?.id]) === '-1' ? '' : (quizAnswers[currentQuestion?.id] || '');

  // Calculate completeness progress
  const answeredCount = correctQuestionIds.length;
  const totalUniqueQuestions = cls.homeworkQuiz?.length || 1;
  const progressPercentage = showScoreCard || answeredCount >= totalUniqueQuestions 
    ? 100 
    : Math.min(100, Math.round((answeredCount / totalUniqueQuestions) * 100));
  const remainingCount = Math.max(0, totalUniqueQuestions - answeredCount);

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
      <QuizHeader
        onClose={onClose}
        progressPercentage={progressPercentage}
        answeredCount={answeredCount}
        totalUniqueQuestions={totalUniqueQuestions}
        remainingCount={remainingCount}
      />

      {/* 2. MAIN WORKSPACE */}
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
              
               {/* COMPACT FLOATING ASSISTANT TIPS */}
              <div className="relative overflow-hidden bg-gradient-to-r from-emerald-50/70 to-teal-50/50 border border-emerald-100/60 p-5 rounded-3xl w-full flex items-start gap-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-600 shadow-sm">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div className="text-left flex-1">
                  <p className="text-xs font-black text-emerald-800 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                    Trợ lý phản xạ
                  </p>
                  <p className="text-sm font-semibold text-slate-600 leading-relaxed">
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
                  {currentType === 'ordering' && 'Sắp xếp câu tiếng Anh 🧩'}
                  {currentType === 'listen-fill' && 'Nghe & Chép chính tả 🎧'}
                  {currentType === 'essay' && 'Trình bày tự luận 📖'}
                  {currentType === 'audio' && 'Ghi âm phát âm 🎙️'}
                </span>

                {currentType === 'audio' ? (
                  <div className="mt-3 bg-gradient-to-br from-sky-50/80 via-blue-50/40 to-indigo-50/30 border-2 border-sky-200/90 rounded-2xl p-5 md:p-6 shadow-xs text-left">
                    <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-sky-200/60 text-sky-800 font-extrabold text-xs md:text-sm uppercase tracking-wider">
                      <Mic className="w-4 h-4 text-sky-600 animate-pulse" />
                      <span>Đề Bài Speaking Part 2 (Cue Card)</span>
                    </div>
                    <div className="text-base md:text-lg font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {currentQuestion.questionText}
                    </div>
                  </div>
                ) : (
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-snug whitespace-pre-wrap">
                    {currentType === 'ordering' ? 'Dịch và sắp xếp các từ thành câu đúng:' : currentType === 'listen-fill' ? 'Lắng nghe và chép lại câu tiếng Anh chính xác:' : currentQuestion.questionText}
                  </h2>
                )}
              </div>

              
              {/* INTERACTIVE INPUTS AREA BASED ON QUESTION TYPE */}
              <div className="mt-8 bg-white border border-slate-200 shadow-xs rounded-[32px] p-6 md:p-8">
                {currentType === 'multiple-choice' && (
                  <MultipleChoiceQuestion
                    question={currentQuestion}
                    selectedOpt={selectedOpt}
                    checkedState={checkedState}
                    onOptionSelect={(oIndex) => {
                      playSynthSound('click');
                      setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: oIndex }));
                      setCheckedState('selected');
                      setMascotState('excited');
                      setTimeout(() => setMascotState('idle'), 1200);
                    }}
                  />
                )}
                
                {currentType === 'fill-blank' && (
                  <FillBlankQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'cloze' && (
                  <ClozeQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                    selectedBlankIndex={selectedBlankIndex}
                    setSelectedBlankIndex={setSelectedBlankIndex}
                  />
                )}

                {(currentType === 'ordering' || currentType === 'listen-fill') && (
                  <OrderingQuestion
                    question={currentQuestion}
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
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
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}

                {currentType === 'audio' && (
                  <AudioQuestion
                    value={String(currentTextValue || '')}
                    onChange={(val) => setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: val }))}
                  />
                )}
              </div>

            </motion.div>
          ) : (
             /* DYNAMIC PRE-SUBMISSION CONFIRMATION / SUMMARY CARD */
            <motion.div
              key="score-card"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full bg-white border border-slate-200 rounded-[36px] p-6 sm:p-10 text-center space-y-6 shadow-xl shadow-slate-100 max-w-2xl mx-auto"
            >
               <div className="relative flex flex-col items-center justify-center gap-1 py-4">
                {/* Sparkling star particles surrounding the trophy */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <motion.div
                    animate={{ scale: [0.8, 1.25, 0.8], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="absolute -top-1 left-1/3 text-amber-400"
                  >
                    <Sparkles className="w-6 h-6 fill-amber-300" />
                  </motion.div>
                  <motion.div
                    animate={{ scale: [1.2, 0.7, 1.2], opacity: [0.3, 0.9, 0.3] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut", delay: 0.5 }}
                    className="absolute top-1 right-1/3 text-yellow-400"
                  >
                    <Sparkles className="w-5 h-5 fill-yellow-200" />
                  </motion.div>
                  <motion.div
                    animate={{ scale: [0.9, 1.3, 0.9], opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut", delay: 0.8 }}
                    className="absolute -bottom-1 left-1/4 text-emerald-400"
                  >
                    <Sparkles className="w-5 h-5 fill-emerald-200" />
                  </motion.div>
                  <motion.div
                    animate={{ scale: [1.1, 0.8, 1.1], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut", delay: 1.2 }}
                    className="absolute bottom-1 right-1/4 text-sky-400"
                  >
                    <Sparkles className="w-5 h-5 fill-sky-200" />
                  </motion.div>
                </div>

                {/* Static Trophy with repeating Mirror/Glass Sheen Sweep effect */}
                <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-amber-100 via-amber-50 to-yellow-100 border-4 border-amber-300/80 flex items-center justify-center text-amber-500 shadow-xl shadow-amber-200/50 overflow-hidden">
                  {/* Repeating Glass Mirror Sweep Line */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent -skew-x-25 pointer-events-none"
                    initial={{ x: '-150%' }}
                    animate={{ x: ['-150%', '150%'] }}
                    transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut", repeatDelay: 0.8 }}
                  />

                  <Trophy className="w-14 h-14 stroke-[2.2] relative z-10 text-amber-500 drop-shadow-sm" />
                </div>
              </div>

              <div className="space-y-3">
                {/* Running Animated Gradient Title */}
                <motion.h3 
                  className="text-2xl sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-emerald-600 via-sky-600 via-indigo-600 via-amber-500 to-emerald-600 bg-[length:200%_100%] bg-clip-text text-transparent tracking-tight leading-tight pb-1"
                  animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                >
                  Chúc Mừng Bạn Đã Hoàn Thành Bài Tập! 🎉
                </motion.h3>
                <p className="text-slate-600 font-bold max-w-md mx-auto leading-relaxed text-sm md:text-base">
                  Bạn đã hoàn thành xuất sắc tất cả các câu hỏi! Hãy kiểm tra lại kết quả bên dưới trước khi bấm nộp bài chính thức nhé.
                </p>
              </div>

              {/* Ticking score counter display for auto-graded questions */}
              <div className="bg-gradient-to-br from-indigo-50/80 to-sky-50/80 border-2 border-indigo-100 p-8 rounded-3xl text-center space-y-4 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-sky-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <h4 className="text-sm font-black text-indigo-900 uppercase tracking-widest relative z-10">
                  Kết quả Trắc nghiệm tự động ⚡
                </h4>
                <div className="flex justify-center items-baseline gap-3 relative z-10">
                  <motion.span 
                    className="text-6xl md:text-7xl font-black text-indigo-600 font-mono drop-shadow-sm"
                    animate={{ scale: [1.1, 1] }}
                    transition={{ duration: 0.2 }}
                  >
                    {animatedCorrectCount}
                  </motion.span>
                  <span className="text-2xl md:text-3xl text-slate-400 font-bold font-mono">/ {autoGradedQuestions.length} câu đúng</span>
                </div>
                <p className="text-xs md:text-sm font-bold text-indigo-700/80 relative z-10 max-w-sm mx-auto">
                  {animatedCorrectCount === autoGradedQuestions.length && autoGradedQuestions.length > 0
                    ? 'Tuyệt đỉnh phản xạ! Bạn đạt điểm số tuyệt đối trắc nghiệm rồi! 👑🔥' 
                    : 'Bộ não của bạn đã nỗ lực vô cùng xuất sắc! Hãy tiếp tục phát huy nhé!'}
                </p>
              </div>

              {/* Subjective/Essay questions list (Mục chờ chấm) */}
              {subjectiveQuestions.length > 0 && (
                <div className="space-y-5 pt-8 border-t-2 border-slate-100 text-left">
                  <div className="flex flex-row items-start justify-between gap-3 w-full">
                    <div className="flex items-start gap-2 flex-1">
                      <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse shadow-sm shadow-amber-200 shrink-0 mt-1" />
                      <h4 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wide">
                        MỤC CHỜ CHẤM (Tự luận & Ghi âm) ⏳
                      </h4>
                    </div>
                    <span className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg shadow-xs shrink-0 whitespace-nowrap">
                      {subjectiveQuestions.length} câu
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-500">
                    Bạn có thể trực tiếp xem lại, chỉnh sửa nội dung bài viết tự luận hoặc thu âm lại trước khi nộp bài chính thức.
                  </p>
                  
                  <div className="space-y-4 mt-2">
                    {subjectiveQuestions.map((q) => {
                      const isEditing = editingQuestionId === q.id;
                      const answer = quizAnswers[q.id] || '';
                      
                      return (
                        <div key={q.id} className="text-left bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 transition-all hover:border-sky-300 hover:shadow-md shadow-sm">
                          <div className="space-y-3 w-full">
                            <div className="flex items-start sm:items-center justify-between gap-3 w-full">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 sm:px-3 py-1 rounded-xl uppercase tracking-wider whitespace-nowrap">
                                  {q.type === 'audio' ? (
                                    <>
                                      <Mic className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                      <span>Ghi âm phát âm</span>
                                    </>
                                  ) : (
                                    <span>Điền từ tự luận ✍️</span>
                                  )}
                                </span>
                              </div>
                              
                              {!isEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSynthSound('click');
                                    setEditingQuestionId(q.id);
                                  }}
                                  className="text-xs font-black text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  Xem & Chỉnh sửa
                                </button>
                              )}
                            </div>

                            <div className="w-full">
                              <h5 className="font-extrabold text-slate-800 text-sm md:text-base leading-relaxed break-words w-full whitespace-pre-wrap">
                                {q.questionText}
                              </h5>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="space-y-3 pt-2 border-t border-slate-200/60">
                              {q.type === 'essay' ? (
                                <RichTextEditor
                                  value={answer}
                                  onChange={(val) => {
                                    setQuizAnswers(prev => ({ ...prev, [q.id]: val }));
                                  }}
                                  placeholder="Nhập nội dung tự luận thay thế..."
                                  minHeight="140px"
                                />
                              ) : (
                                <AudioRecorder
                                  onAudioSave={(base64Data) => {
                                    setQuizAnswers(prev => ({ ...prev, [q.id]: base64Data }));
                                  }}
                                  savedAudioBase64={String(answer)}
                                  onClearAudio={() => {
                                    setQuizAnswers(prev => ({ ...prev, [q.id]: '' }));
                                  }}
                                />
                              )}
                              
                              <div className="flex gap-2 justify-end pt-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSynthSound('click');
                                    setEditingQuestionId(null);
                                  }}
                                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs rounded-xl cursor-pointer transition-all border-none"
                                >
                                  Quay lại
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSynthSound('correct');
                                    setEditingQuestionId(null);
                                    toast.success('Đã cập nhật bài làm của bạn! ✨', { duration: 2500 });
                                  }}
                                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl cursor-pointer transition-all shadow-xs"
                                >
                                  Lưu thay đổi
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed font-semibold">
                              {q.type === 'essay' ? (
                                answer ? (
                                  <div 
                                    className="prose prose-slate max-w-none text-slate-700 line-clamp-2"
                                    dangerouslySetInnerHTML={{ __html: answer }}
                                  />
                                ) : (
                                  <span className="text-slate-400 italic">Chưa nhập câu trả lời</span>
                                )
                              ) : (
                                answer ? (
                                  <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl space-y-2 mt-1">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-full bg-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                                        <Volume2 className="w-3.5 h-3.5" />
                                      </div>
                                      <span className="text-[11px] font-black text-slate-600 uppercase tracking-wide">
                                        File âm thanh đã ghi
                                      </span>
                                    </div>
                                    <audio src={answer} controls className="w-full h-10 rounded-xl focus:outline-none" />
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic">Chưa thu âm câu trả lời</span>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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
        <div className="sticky bottom-0 left-0 right-0 z-40">
          <AnimatePresence>
            {checkedState === 'checked' && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className={`py-4 sm:py-6 px-4 sm:px-6 md:px-12 border-t-4 flex flex-col gap-4 ${
                  isAnswerCorrect 
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900' 
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full">
                  <div className="flex items-start sm:items-center gap-3 w-full flex-1 min-w-0">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                      isAnswerCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }`}>
                      {isAnswerCorrect ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
                    </div>
                    <div className="flex-1 w-full min-w-0 text-left">
                      <h4 className="text-lg font-black leading-tight">
                        {(currentType === 'essay' || currentType === 'audio') 
                          ? (currentType === 'audio' ? 'Đã lưu bản ghi âm! 🎙️' : 'Đã lưu bài viết! 📝')
                          : (isAnswerCorrect ? (currentPraise || 'Chính xác tuyệt vời! 🎉') : 'Chưa chính xác! 😢')
                        }
                      </h4>
                      <p className="text-sm font-bold opacity-80 mt-1">
                        {(currentType === 'essay' || currentType === 'audio')
                          ? 'Bài làm tự luận này của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm.'
                          : (isAnswerCorrect ? 'Bộ não của bạn đang học tập siêu tốc đấy! 🔥' : wrongDetails)
                        }
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckedState('idle');
                      proceedNextWithBreakCheck();
                    }}
                    className={`hidden sm:block px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                      isAnswerCorrect 
                        ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:border-b-0 active:translate-y-1' 
                        : 'bg-rose-500 hover:bg-rose-600 border-rose-700 active:border-b-0 active:translate-y-1'
                    }`}
                  >
                    {currentIndex === totalQuestions - 1 ? 'Hoàn thành bài học' : 'Tiếp tục thôi'}
                  </button>
                </div>
                
                {currentQuestion.explanation && (
                  <div className={`mt-1 sm:mt-0 text-[13.5px] p-4 rounded-xl border leading-relaxed w-full ${
                    isAnswerCorrect 
                      ? 'text-emerald-900 bg-emerald-50/80 border-emerald-200' 
                      : 'text-rose-900 bg-rose-50/80 border-rose-200'
                  }`}>
                    <span className="font-black mr-1 uppercase tracking-wider text-[11px] opacity-80 block mb-1 text-left">GIẢI THÍCH CHI TIẾT:</span> 
                    <span className="font-medium text-justify block" dangerouslySetInnerHTML={{ 
                      __html: currentQuestion.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                    }} />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCheckedState('idle');
                    proceedNextWithBreakCheck();
                  }}
                  className={`sm:hidden block w-full px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    isAnswerCorrect 
                      ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:border-b-0 active:translate-y-1' 
                      : 'bg-rose-500 hover:bg-rose-600 border-rose-700 active:border-b-0 active:translate-y-1'
                  }`}
                >
                  {currentIndex === totalQuestions - 1 ? 'Hoàn thành bài học' : 'Tiếp tục thôi'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {checkedState !== 'checked' && (
            <QuizFooter
              currentIndex={currentIndex}
              totalQuestions={totalQuestions}
              checkedState={checkedState}
              currentType={currentType}
              submittingAnswer={submittingAnswer}
              handlePrev={handlePrev}
              handleNext={proceedNextWithBreakCheck}
              checkCurrentAnswer={checkCurrentAnswer}
              handleSubmitQuiz={handleSubmitQuiz}
              cls={cls}
            />
          )}
        </div>
      )}

      {/* 4. ENCOURAGING BREAK MODAL (Mỗi 5 câu hỏi xuất hiện 3s với Animation Độc Đáo) */}
      <AnimatePresence>
        {showBreakModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[10000] flex items-center justify-center p-4 overflow-hidden"
            onClick={handleSkipBreak}
          >
            {/* Animated Background Particle Burst */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{
                    opacity: 0,
                    x: "50vw",
                    y: "50vh",
                    scale: 0.2,
                    rotate: 0,
                  }}
                  animate={{
                    opacity: [0, 1, 0.8, 0],
                    x: `${15 + (i * 7) % 70}vw`,
                    y: `${10 + ((i * 13) % 80)}vh`,
                    scale: [0.3, 1.2, 0.8],
                    rotate: [0, 180 + i * 30],
                  }}
                  transition={{
                    duration: 2.8 + (i % 3) * 0.4,
                    repeat: Infinity,
                    repeatType: "reverse",
                    ease: "easeOut",
                    delay: i * 0.12,
                  }}
                  className="absolute text-2xl sm:text-3xl select-none filter drop-shadow-md"
                >
                  {['✨', '🎉', '🌟', '💎', '🚀', '⭐', '🎈', '🏆', '🔥', '💫', '🎯', '✨'][i]}
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ scale: 0.75, y: 40, opacity: 0, rotateX: 15 }}
              animate={{ scale: 1, y: 0, opacity: 1, rotateX: 0 }}
              exit={{ scale: 0.8, y: -30, opacity: 0, filter: "blur(10px)" }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-950 text-white rounded-[36px] max-w-lg w-full p-7 sm:p-10 text-center relative border-4 border-amber-400 shadow-[0_0_80px_rgba(251,191,36,0.35)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Glowing animated border shimmer beam */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-[100%] bg-[marching-ants] opacity-30 pointer-events-none rounded-full bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.4)_0,transparent_70%)]"
              />

              {/* Background Glow Orbs */}
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-12 -left-12 w-52 h-52 bg-amber-500/30 rounded-full blur-3xl pointer-events-none"
              />
              <motion.div
                animate={{ scale: [1.2, 1, 1.2], opacity: [0.3, 0.5, 0.3] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-12 -right-12 w-52 h-52 bg-sky-500/30 rounded-full blur-3xl pointer-events-none"
              />

              {/* Main Content Container */}
              <div className="relative z-10 flex flex-col items-center justify-center">
                
                {/* Rotating Halo + Badge */}
                <div className="relative mb-4 flex items-center justify-center">
                  {/* Rotating Conic Light Rays */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(251,191,36,0.6)_360deg)] filter blur-md pointer-events-none"
                  />

                  {/* Pulsing Outer Ring */}
                  <motion.div
                    animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.5, 0.9, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-amber-300/60 pointer-events-none"
                  />

                  {/* Center Emblem */}
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 p-1 shadow-2xl shadow-amber-500/50 flex items-center justify-center border-4 border-amber-200 z-10 relative"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="w-full h-full rounded-full bg-amber-500 flex items-center justify-center text-4xl sm:text-5xl select-none"
                    >
                      {breakMilestone >= 20 ? '👑' : breakMilestone >= 15 ? '🔥' : breakMilestone >= 10 ? '🏆' : '🚀'}
                    </motion.div>
                  </motion.div>
                </div>

                {/* Milestone Badge Pill */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                >
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black uppercase tracking-widest mb-3 shadow-md backdrop-blur-sm">
                    <Sparkles className="w-4 h-4 fill-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
                    Cột mốc {breakMilestone} câu hoàn thành!
                  </span>
                </motion.div>

                {/* Animated Heading */}
                <motion.h3
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.25 }}
                  className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 tracking-tight leading-tight mb-2 filter drop-shadow-sm"
                >
                  XUẤT SẮC BỨT PHÁ! 🎉
                </motion.h3>

                {/* Message Body */}
                <motion.p
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="text-sm sm:text-base text-slate-200 font-bold max-w-sm mx-auto leading-relaxed mb-4"
                >
                  Bạn đã vừa hoàn thành xuất sắc <span className="text-amber-300 font-black text-lg underline decoration-amber-400/60 underline-offset-4">{breakMilestone} câu hỏi</span>! Hít thở 3 giây để thư giãn mắt và não bộ nào! 🧘✨
                </motion.p>

                {/* Inspirational Praise Quote with Shimmer Effect */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                  className="w-full bg-gradient-to-r from-white/10 via-amber-400/10 to-white/10 backdrop-blur-md border border-amber-300/30 p-4 rounded-2xl text-xs sm:text-sm text-amber-100 font-semibold italic mb-5 shadow-inner leading-relaxed relative overflow-hidden"
                >
                  <motion.div
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 1 }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12 pointer-events-none"
                  />
                  "{breakQuote}"
                </motion.div>

                {/* Countdown timer progress bar */}
                <motion.div
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.4 }}
                  className="w-full space-y-2 mb-6"
                >
                  <div className="flex justify-between items-center text-xs font-black text-slate-300 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                      Tự động tiếp tục sau:
                    </span>
                    <span className="text-amber-300 font-mono text-base font-black px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/30">
                      {breakCountdown}s
                    </span>
                  </div>
                  <div className="w-full bg-slate-800/90 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-600 shadow-inner">
                    <motion.div
                      className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 h-full rounded-full shadow-md"
                      initial={{ width: '100%' }}
                      animate={{ width: `${(breakCountdown / 3) * 100}%` }}
                      transition={{ duration: 1, ease: 'linear' }}
                    />
                  </div>
                </motion.div>

                {/* Continue button */}
                <motion.button
                  type="button"
                  onClick={handleSkipBreak}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97, y: 1 }}
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.45, duration: 0.4 }}
                  className="w-full py-4 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-amber-500/30 border-2 border-amber-200 border-b-4 border-b-amber-600 active:border-b-2 transition-all cursor-pointer flex items-center justify-center gap-2 group"
                >
                  <span>TIẾP TỤC NGAY</span>
                  <ChevronRight className="w-5 h-5 stroke-[3] group-hover:translate-x-1 transition-transform" />
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
