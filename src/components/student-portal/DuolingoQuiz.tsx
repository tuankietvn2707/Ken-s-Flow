import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { 
  X, Check, ChevronLeft, ChevronRight, Sparkles, Award, Play, 
  HelpCircle, Volume2, Mic, CheckCircle2, Clock, AlertTriangle, 
  Send, ListPlus, Flame, Smile, GraduationCap, Trophy
} from 'lucide-react';
import { ClassSession } from '../../types';
import { AudioRecorder } from './AudioRecorder';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';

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

// Synthesis audio engine for Duolingo-style motivational game sounds
const playSynthSound = (type: 'correct' | 'wrong' | 'complete' | 'click' | 'popup') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'popup') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.08);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'correct') {
      // Sparkling Duolingo-style arpeggio (C5 -> E5 -> G5 -> C6)
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.08, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.35);
      });
    } else if (type === 'wrong') {
      // Soft warning buzzer chords
      const freqs = [180, 175];
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq - 40, now + 0.25);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    } else if (type === 'complete') {
      // Victory arpeggiated chord
      const victoryNotes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      victoryNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.07, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.6);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.6);
      });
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
  const [showScoreCard, setShowScoreCard] = useState(false);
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

  // Shuffled questions generated ONCE on mount and stable for this session
  const initialShuffledQuestions = useMemo(() => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) return [];
    return [...cls.homeworkQuiz].sort(() => Math.random() - 0.5);
  }, [cls.id]);

  // Active list of questions being answered (gets reduced to incorrect ones during review rounds)
  const [activeQuestions, setActiveQuestions] = useState<any[]>(() => {
    if (!cls.homeworkQuiz || cls.homeworkQuiz.length === 0) return [];
    return [...cls.homeworkQuiz].sort(() => Math.random() - 0.5);
  });

  // Keep track of which question IDs have been answered correctly at any point
  const [correctQuestionIds, setCorrectQuestionIds] = useState<string[]>([]);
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
    return (cls.homeworkQuiz || []).filter(q => ['multiple-choice', 'fill-blank', 'cloze', 'ordering'].includes(q.type || 'multiple-choice'));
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
    setCorrectQuestionIds([]);
    setIncorrectQuestionIds([]);
    setReviewRoundActive(false);
    setRoundNumber(1);
    setCurrentIndex(0);
    setFirstAttemptWrongIds([]);
    setEditingQuestionId(null);
    setAnimatedCorrectCount(0);
  }, [initialShuffledQuestions]);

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
      return quizAnswers[q.id] !== undefined && String(quizAnswers[q.id]).trim() !== '';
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

  // Define OptionParticles component above getEmojiForOption
  const OptionParticles = ({ active }: { active: boolean }) => {
    if (!active) return null;
    return (
      <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
        {[...Array(12)].map((_, i) => {
          const angle = (i * 30) * (Math.PI / 180);
          const radius = 50 + Math.random() * 40;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          
          return (
            <motion.div
              key={i}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{ x, y, scale: [0, 1.5, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={`absolute w-3 h-3 rounded-full ${i % 3 === 0 ? 'bg-sky-400' : i % 3 === 1 ? 'bg-emerald-400' : 'bg-amber-400'}`}
              style={{ boxShadow: '0 0 10px currentColor' }}
            />
          );
        })}
      </div>
    );
  };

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
      correct = studentAns.toLowerCase() === correctAns.toLowerCase();
      if (!correct) {
        details = `Đáp án đúng là: "${correctAns}"`;
      }
    } else if (currentType === 'ordering') {
      const studentAns = String(quizAnswers[currentQuestion.id] || '').trim();
      const correctAns = String(currentQuestion.correctText || '').trim();
      // Normalize both: strip punctuation and extra spaces, convert to lowercase
      const normalize = (str: string) => str.toLowerCase()
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      correct = normalize(studentAns) === normalize(correctAns);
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

      if (isFirstAttempt && ['multiple-choice', 'fill-blank', 'cloze', 'ordering'].includes(currentType)) {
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
    if (currentIndex < totalQuestions - 1) {
      setDirection('forward');
      playSynthSound('click');
      setCurrentIndex(prev => prev + 1);
    } else {
      // End of current round! Check if we have incorrect questions queued up to repeat.
      if (incorrectQuestionIds.length > 0) {
        playSynthSound('popup');
        toast.info(
          <div className="flex flex-col gap-1 text-left">
            <span className="font-extrabold text-slate-900 text-sm">💡 Bắt đầu vòng ôn tập!</span>
            <span className="text-xs text-slate-600 font-bold">Ôn tập lại {incorrectQuestionIds.length} câu trả lời chưa đúng nhé!</span>
          </div>,
          { duration: 4500 }
        );

        // Filter original questions to find the incorrect ones
        const incorrectQuestions = (cls.homeworkQuiz || []).filter(q => incorrectQuestionIds.includes(q.id));

        setActiveQuestions(incorrectQuestions);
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
    return ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
  }, [currentQuestion]);

  const selectedOpt = quizAnswers[currentQuestion?.id];
  const currentTextValue = quizAnswers[currentQuestion?.id] || '';

  // Calculate completeness progress
  const answeredCount = correctQuestionIds.length;
  const totalUniqueQuestions = cls.homeworkQuiz?.length || 1;
  const progressPercentage = Math.min(100, Math.round((correctQuestionIds.length / totalUniqueQuestions) * 100));
  const remainingCount = Math.max(0, totalUniqueQuestions - correctQuestionIds.length);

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
              {currentIndex + 1} / {totalQuestions}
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
                  {currentType === 'essay' && 'Trình bày tự luận 📖'}
                  {currentType === 'audio' && 'Ghi âm phát âm 🎙️'}
                </span>

                <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-snug">
                  {currentType === 'ordering' ? 'Dịch và sắp xếp các từ thành câu đúng:' : currentQuestion.questionText}
                </h2>
              </div>

              {/* INTERACTIVE INPUTS AREA BASED ON QUESTION TYPE */}
              <div className="mt-8 bg-white border border-slate-200 shadow-xs rounded-[32px] p-6 md:p-8">
                {currentType === 'multiple-choice' && (
                  <div className="grid grid-cols-2 gap-4">
                    {(currentQuestion.options || ['', '', '', '']).map((opt: string, oIndex: number) => {
                      const label = String.fromCharCode(65 + oIndex);
                      const isActive = selectedOpt === oIndex;
                      const emoji = getEmojiForOption(opt);
                      const isChecked = checkedState === 'checked';
                      const isCorrect = currentQuestion.correctOptionIndex === oIndex;

                      // Duolingo colors after checking
                      let cardBorder = 'border-slate-200 border-b-6 hover:border-slate-300 bg-white';
                      if (isActive) {
                        cardBorder = 'border-sky-500 border-b-6 bg-sky-50/50 shadow-md';
                      }
                      if (isChecked) {
                        if (isActive && isCorrect) {
                          cardBorder = 'border-emerald-500 border-b-6 bg-emerald-50/40 text-emerald-900';
                        } else if (isActive && !isCorrect) {
                          cardBorder = 'border-rose-500 border-b-6 bg-rose-50/40 text-rose-900';
                        } else if (isCorrect) {
                          cardBorder = 'border-emerald-500 border-b-6 bg-emerald-50/20';
                        } else {
                          cardBorder = 'border-slate-100 border-b-6 bg-slate-50/20 text-slate-300 opacity-60';
                        }
                      }

                      return (
                        <motion.button
                          key={oIndex}
                          whileHover={!isChecked ? { scale: 1.02, y: -2 } : {}}
                          whileTap={!isChecked ? { scale: 0.98, y: 1 } : {}}
                          disabled={isChecked}
                          type="button"
                          onClick={() => {
                            playSynthSound('click');
                            setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: oIndex }));
                            setCheckedState('selected');
                            setMascotState('excited');
                            setTimeout(() => setMascotState('idle'), 1200);
                          }}
                          className={`w-full p-6 rounded-3xl border-2 text-center flex flex-col items-center justify-between gap-3 transition-all cursor-pointer relative overflow-hidden group min-h-[170px] ${cardBorder}`}
                        >
                          <div className="absolute top-3 left-3 w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs transition-all border bg-slate-100 text-slate-500 border-slate-200">
                            {label}
                          </div>

                          <OptionParticles active={isActive} />

                          <div className="text-5xl my-2 select-none filter drop-shadow-sm group-hover:scale-110 transition-transform z-10 relative">
                            {emoji}
                          </div>
                          
                          <span className={`text-sm sm:text-base font-black tracking-tight leading-tight block ${isActive ? 'text-sky-950' : 'text-slate-700'}`}>
                            {opt}
                          </span>

                          {isActive && (
                            <div className="absolute right-3 top-3 w-5 h-5 bg-sky-500 text-white rounded-full flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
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
                    <div className="text-base font-extrabold text-slate-700 leading-loose whitespace-pre-wrap bg-slate-50/50 border border-slate-200 p-6 rounded-2xl shadow-sm">
                      {(() => {
                        const text = currentQuestion.questionText || '';
                        const parts = text.split(/(\[\d+\])/g);
                        let answersObj: { [key: string]: string } = {};
                        try {
                          answersObj = JSON.parse(String(currentTextValue || '{}'));
                        } catch (e) {}

                        // Find first empty blank to auto-highlight if none is selected
                        const correctAnswers = currentQuestion.clozeAnswers || [];
                        let activeIdx = selectedBlankIndex;
                        if (activeIdx === null) {
                          for (let i = 0; i < correctAnswers.length; i++) {
                            if (!answersObj[i]) {
                              activeIdx = i;
                              break;
                            }
                          }
                          if (activeIdx === null) activeIdx = 0; // fallback to first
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
                                    // If already filled, click to CLEAR it (put word back in bank)
                                    const newObj = { ...answersObj };
                                    delete newObj[blankIdx];
                                    setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: JSON.stringify(newObj) }));
                                    setSelectedBlankIndex(blankIdx);
                                  } else {
                                    // Just select this blank as active target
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

                    {/* Word Bank Display */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng gợi ý (Word Bank)</p>
                        <span className="text-[10px] bg-sky-100 text-sky-800 font-extrabold px-2.5 py-0.5 rounded-full">Chạm từ để điền</span>
                      </div>
                      <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[80px]">
                        {(currentQuestion.options || []).length === 0 ? (
                          <span className="text-xs m-auto text-slate-400 font-bold italic">Không có từ gợi ý trong hộp</span>
                        ) : (
                          (() => {
                            let answersObj: { [key: string]: string } = {};
                            try {
                              answersObj = JSON.parse(String(currentTextValue || '{}'));
                            } catch (e) {}

                            return (currentQuestion.options || []).map((word: string, wIdx: number) => {
                              const isUsed = Object.values(answersObj).includes(word);
                              
                              return (
                                <motion.button 
                                  key={wIdx} 
                                  type="button"
                                  onClick={() => {
                                    if (isUsed) return;
                                    playSynthSound('click');

                                    const correctAnswers = currentQuestion.clozeAnswers || [];
                                    let blankToFill: number | null = selectedBlankIndex;
                                    
                                    if (blankToFill === null || answersObj[blankToFill]) {
                                      let found = null;
                                      for (let i = 0; i < correctAnswers.length; i++) {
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
                                    setQuizAnswers(prev => ({ ...prev, [currentQuestion.id]: JSON.stringify(newObj) }));

                                    let nextEmptyIdx: number | null = null;
                                    for (let i = 0; i < correctAnswers.length; i++) {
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
                )}

                {currentType === 'ordering' && (
                  <div className="space-y-6">
                    {/* Vietnamese Prompt */}
                    <div className="bg-sky-50 border border-sky-100 p-5 rounded-2xl flex items-start gap-3.5 shadow-xs">
                      <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                        <Volume2 className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-sky-800 uppercase tracking-widest mb-1">Dịch câu này sang tiếng Anh</p>
                        <p className="text-lg font-extrabold text-slate-800 leading-tight">{currentQuestion.questionText}</p>
                      </div>
                    </div>

                    {/* Student Selection Destination Box */}
                    <div className="space-y-2">
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Câu trả lời của bạn</p>
                      <div className="min-h-[70px] w-full p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white flex flex-wrap gap-2 items-center">
                        {(() => {
                          const selectedWords = currentTextValue ? String(currentTextValue).split(' ').filter(Boolean) : [];
                          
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
                                setQuizAnswers(prev => ({ 
                                  ...prev, 
                                  [currentQuestion.id]: nextWords.join(' ') 
                                }));
                              }}
                              initial={{ scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              whileHover={{ scale: 1.05 }}
                              className="px-3.5 py-1.5 bg-sky-500 text-white text-sm font-black rounded-xl shadow-xs border border-sky-500 hover:bg-sky-600 transition-colors cursor-pointer"
                            >
                              {word}
                            </motion.button>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* Scrambled Word Bank Box */}
                    <div className="space-y-3">
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hộp từ vựng xáo trộn</p>
                      <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 rounded-2xl border border-slate-200 min-h-[90px] justify-center items-center">
                        {(() => {
                          const options = currentQuestion.options || [];
                          const selectedWords = currentTextValue ? String(currentTextValue).split(' ').filter(Boolean) : [];
                          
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
                                  setQuizAnswers(prev => ({ 
                                    ...prev, 
                                    [currentQuestion.id]: nextWords.join(' ') 
                                  }));
                                }}
                                whileHover={!isUsed ? { scale: 1.05, y: -2 } : {}}
                                whileTap={!isUsed ? { scale: 0.95 } : {}}
                                className={`px-4.5 py-2.5 text-sm font-black rounded-2xl border-2 transition-all ${
                                  isUsed
                                    ? 'bg-slate-200/50 border-slate-200 text-transparent select-none pointer-events-none opacity-20'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:shadow-md cursor-pointer shadow-xs'
                                }`}
                              >
                                {word}
                              </motion.button>
                            );
                          });
                        })()}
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
              className="w-full bg-white border border-slate-200 rounded-[36px] p-6 sm:p-10 text-center space-y-6 shadow-xl shadow-slate-100 max-w-2xl mx-auto"
            >
               <div className="flex flex-col items-center justify-center gap-1 py-4">
                <div className="relative w-24 h-24 rounded-full bg-amber-50 border-4 border-amber-400/20 flex items-center justify-center text-amber-500 shadow-lg shadow-amber-100 animate-bounce">
                  <Trophy className="w-12 h-12 stroke-[2]" />
                  <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[10px] font-black">
                    ★
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">Cổng Học Viên Hoàn Tất! 🎉</h3>
                <p className="text-slate-500 font-bold max-w-md mx-auto leading-relaxed text-sm">
                  Chúc mừng bạn đã hoàn thành bài tập lần này một cách xuất sắc! Hãy xem lại kết quả chi tiết bên dưới nhé.
                </p>
              </div>

              {/* Ticking score counter display for auto-graded questions */}
              <div className="bg-gradient-to-br from-indigo-50 to-sky-50 border border-indigo-100/60 p-5 rounded-3xl text-center space-y-3 shadow-inner">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                  Kết quả Trắc nghiệm tự động ⚡
                </h4>
                <div className="flex justify-center items-baseline gap-2">
                  <motion.span 
                    className="text-5xl font-black text-indigo-600 font-mono"
                    animate={{ scale: [1.1, 1] }}
                    transition={{ duration: 0.2 }}
                  >
                    {animatedCorrectCount}
                  </motion.span>
                  <span className="text-xl text-slate-400 font-bold font-mono">/ {autoGradedQuestions.length} câu đúng</span>
                </div>
                <p className="text-[11px] font-bold text-indigo-700/80">
                  {animatedCorrectCount === autoGradedQuestions.length && autoGradedQuestions.length > 0
                    ? 'Tuyệt đỉnh phản xạ! Bạn đạt điểm số tuyệt đối trắc nghiệm rồi! 👑🔥' 
                    : 'Bộ não của bạn đã nỗ lực vô cùng xuất sắc! Hãy tiếp tục phát huy nhé!'}
                </p>
              </div>

              {/* Subjective/Essay questions list (Mục chờ chấm) */}
              {subjectiveQuestions.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-slate-100 text-left">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                        MỤC CHỜ CHẤM (Tự luận & Ghi âm) ⏳
                      </h4>
                    </div>
                    <span className="text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                      {subjectiveQuestions.length} câu
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-400">
                    Bạn có thể trực tiếp xem lại, chỉnh sửa nội dung bài viết tự luận hoặc thu âm lại trước khi nộp bài chính thức.
                  </p>
                  
                  <div className="space-y-3">
                    {subjectiveQuestions.map((q) => {
                      const isEditing = editingQuestionId === q.id;
                      const answer = quizAnswers[q.id] || '';
                      
                      return (
                        <div key={q.id} className="text-left bg-slate-50 border border-slate-200/60 p-4 rounded-2xl space-y-3 transition-all hover:bg-slate-50/80">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                {q.type === 'audio' ? 'Ghi âm phát âm 🎙️' : 'Điền từ tự luận ✍️'}
                              </span>
                              <h5 className="font-extrabold text-slate-800 text-sm mt-1.5">{q.questionText}</h5>
                            </div>
                            
                            {!isEditing && (
                              <button
                                type="button"
                                onClick={() => {
                                  playSynthSound('click');
                                  setEditingQuestionId(q.id);
                                }}
                                className="text-xs font-black text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0"
                              >
                                Xem & Chỉnh sửa
                              </button>
                            )}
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
                                  <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-slate-200/50">
                                    <div className="w-8 h-8 rounded-full bg-sky-50 flex items-center justify-center text-sky-600">
                                      <Play className="w-4 h-4 stroke-[2.5]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[9px] font-black text-slate-400 uppercase">File âm thanh đã ghi</p>
                                      <audio src={answer} controls className="h-8 w-full max-w-xs mt-1" />
                                    </div>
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
                className={`py-6 px-6 md:px-12 border-t-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                  isAnswerCorrect 
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900' 
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                    isAnswerCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                  }`}>
                    {isAnswerCorrect ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
                  </div>
                  <div>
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
                    handleNext();
                  }}
                  className={`px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer ${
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
            <footer className="bg-white border-t border-slate-200/80 py-6 px-6 md:px-12 max-w-5xl mx-auto w-full flex items-center justify-between gap-4">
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

              {checkedState === 'selected' ? (
                <button
                  type="button"
                  onClick={checkCurrentAnswer}
                  className="px-10 py-4 rounded-2xl font-black text-sm bg-emerald-500 hover:bg-emerald-600 border-b-4 border-emerald-700 hover:shadow-md text-white transition-all flex items-center gap-1.5 cursor-pointer active:border-b-0 active:translate-y-1"
                >
                  {currentType === 'essay' || currentType === 'audio' ? 'LƯU ĐÁP ÁN' : 'KIỂM TRA ĐÁP ÁN'}
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={currentIndex === totalQuestions - 1}
                  onClick={handleNext}
                  className="px-8 py-3.5 rounded-2xl font-black text-sm bg-slate-100 border-2 border-slate-200 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  BỎ QUA / TIẾP TỤC
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </footer>
          )}
        </div>
      )}
    </div>
  );
};
