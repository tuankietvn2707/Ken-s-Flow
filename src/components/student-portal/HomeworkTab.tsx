import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, Calendar, Download, Send, ChevronDown, Star, Check, Mic, 
  X, AlertTriangle, Upload, Clock, Paperclip, Award, BookOpen, Play, RotateCcw
} from 'lucide-react';
import { ClassSession } from '../../types';
import { AudioRecorder } from './AudioRecorder';
import { DuolingoQuiz } from './DuolingoQuiz';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';
import { toast } from 'sonner';

interface HomeworkTabProps {
  homeworkSessions: ClassSession[];
  paginatedHomework: ClassSession[];
  selectedHomeworkId: string | null;
  setSelectedHomeworkId: (id: string | null) => void;
  activeHomeworkFormType: 'file' | 'quiz' | null;
  setActiveHomeworkFormType: (type: 'file' | 'quiz' | null) => void;
  answerText: string;
  setAnswerText: (text: string) => void;
  answerFile: { name: string, type: string, size: number, data: string } | null;
  setAnswerFile: (file: { name: string, type: string, size: number, data: string } | null) => void;
  answerAudio: { name: string, size: number, data: string } | null;
  setAnswerAudio: (audio: { name: string, size: number, data: string } | null) => void;
  isDragging: boolean;
  setIsDragging: (drag: boolean) => void;
  quizAnswers: { [questionId: string]: any };
  setQuizAnswers: React.Dispatch<React.SetStateAction<{ [questionId: string]: any }>>;
  fileError: string;
  setFileError: (err: string) => void;
  submittingAnswer: boolean;
  uploadProgress: number | null;
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  downloadingFileId: string | null;
  downloadProgress: number;
  handleDownloadHomework: (cls: ClassSession) => void;
  handleSelectHomeworkForSubmission: (cls: ClassSession, type: 'file' | 'quiz') => void;
  handleSubmitQuiz: (cls: ClassSession, isDraft: boolean) => void;
  handleSubmitAnswer: (cls: ClassSession, isDraft: boolean) => void;
  handleWithdrawSubmission: (cls: ClassSession, type: 'file' | 'quiz') => void;
  handleFileChange: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  expandedHomeworkIds: Record<string, boolean>;
  setExpandedHomeworkIds: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  isNationalDayTheme?: boolean;
}

export const getHomeworkStatusText = (cls: ClassSession) => {
  const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
  const hasFile = !!cls.homeworkFile;

  const quizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
  const fileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
  
  const quizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
  const fileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

  if (hasQuiz && hasFile) {
    if (quizSubmitted && fileSubmitted) {
      return { text: 'Đã hoàn thành tất cả', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    if (quizDraft || fileDraft) {
      return { text: 'Đang làm nháp', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold' };
    }
    if (quizSubmitted) {
      return { text: 'Đã làm trắc nghiệm (Chưa nộp file)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
    }
    if (fileSubmitted) {
      return { text: 'Đã nộp file (Chưa làm trắc nghiệm)', color: 'text-amber-700 bg-amber-50 border border-amber-100' };
    }
    return { text: 'Chưa làm bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  if (hasQuiz) {
    if (quizDraft) {
      return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
    }
    if (quizSubmitted) {
      return { text: `Đã hoàn thành: ${cls.studentQuizSubmission!.score}`, color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    return { text: 'Chưa làm trắc nghiệm', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  if (hasFile) {
    if (cls.teacherFeedback?.comment || cls.teacherFeedback?.grade) {
      return { text: 'Đã chấm điểm', color: 'text-emerald-700 bg-emerald-50 border border-emerald-100' };
    }
    if (fileDraft) {
      return { text: 'Bản nháp (Chưa nộp)', color: 'text-amber-700 bg-amber-50 border border-amber-100 font-extrabold animate-pulse' };
    }
    if (fileSubmitted) {
      return { text: 'Đã nộp bài làm', color: 'text-sky-700 bg-sky-50 border border-sky-100' };
    }
    return { text: 'Chưa nộp bài', color: 'text-rose-700 bg-rose-50 border border-rose-100' };
  }

  return { text: 'Không có bài tập', color: 'text-slate-500 bg-slate-50 border border-slate-100' };
};

export const HomeworkTab: React.FC<HomeworkTabProps> = ({
  homeworkSessions,
  paginatedHomework,
  selectedHomeworkId,
  setSelectedHomeworkId,
  activeHomeworkFormType,
  setActiveHomeworkFormType,
  answerText,
  setAnswerText,
  answerFile,
  setAnswerFile,
  answerAudio,
  setAnswerAudio,
  isDragging,
  setIsDragging,
  quizAnswers,
  setQuizAnswers,
  fileError,
  setFileError,
  submittingAnswer,
  uploadProgress,
  autoSaveStatus,
  downloadingFileId,
  downloadProgress,
  handleDownloadHomework,
  handleSelectHomeworkForSubmission,
  handleSubmitQuiz,
  handleSubmitAnswer,
  handleWithdrawSubmission,
  handleFileChange,
  fileInputRef,
  expandedHomeworkIds,
  setExpandedHomeworkIds,
  isNationalDayTheme = false,
}) => {
  // Loading transition states
  const [isLoadingScreen, setIsLoadingScreen] = React.useState(false);
  const [loadingTip, setLoadingTip] = React.useState('');
  const [loadingTargetCls, setLoadingTargetCls] = React.useState<ClassSession | null>(null);
  const [loadingTargetType, setLoadingTargetType] = React.useState<'file' | 'quiz'>('quiz');

  const EDUCATIONAL_TIPS = [
    "Học tiếng Anh 15 phút mỗi ngày giúp tăng phản xạ giao tiếp tự nhiên lên gấp 5 lần!",
    "Đừng ngại trả lời sai! Sai sót chính là cách bộ não sửa đổi thông tin tối ưu nhất.",
    "Luyện phát âm qua file ghi âm giúp bạn tự điều chỉnh ngữ điệu chuẩn bản xứ.",
    "Bạn có biết? Hoàn thành bài tập trắc nghiệm Online giúp tích lũy thêm 25 điểm KN đấy!",
    "TutorFlow Platform tối ưu hóa lộ trình cá nhân hóa, giúp bạn học nhanh và nhớ lâu hơn.",
    "Hệ thống tự động lưu nháp liên tục, bạn có thể dừng lại và tiếp tục làm bất cứ lúc nào!"
  ];

  const handleStartWithLoading = (cls: ClassSession, type: 'file' | 'quiz') => {
    // Select a random tip
    const randomTip = EDUCATIONAL_TIPS[Math.floor(Math.random() * EDUCATIONAL_TIPS.length)];
    setLoadingTip(randomTip);
    setLoadingTargetCls(cls);
    setLoadingTargetType(type);
    setIsLoadingScreen(true);

    // Play pleasant popup sound
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      }
    } catch(e) {}

    setTimeout(() => {
      setIsLoadingScreen(false);
      handleSelectHomeworkForSubmission(cls, type);
    }, 1600);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 text-left relative"
    >
      {/* IMMERSIVE LOADING TRANSITION SCREEN */}
      <AnimatePresence>
        {isLoadingScreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white z-[9999] flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <div className="max-w-md space-y-8 flex flex-col items-center">
              {/* Pulsing Animated Book */}
              <div className="relative w-36 h-36 flex items-center justify-center">
                <div className="absolute inset-0 bg-emerald-50 rounded-full animate-ping opacity-25" />
                <div className="absolute inset-2 bg-emerald-100/50 rounded-full animate-pulse" />
                <div className="relative z-10 text-8xl filter drop-shadow-md select-none animate-bounce">
                  📚
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-2xl font-black text-emerald-500 tracking-wider animate-pulse uppercase">
                  ĐANG TẢI BÀI HỌC...
                </h3>
                <p className="text-xs font-black text-slate-400 tracking-widest uppercase">
                  TutorFlow Interactive Learning Path
                </p>
              </div>

              {/* Educational Tip Box */}
              <div className="bg-slate-50 border border-slate-200/60 p-6 rounded-3xl max-w-sm shadow-sm text-left relative overflow-hidden">
                <div className="absolute top-0 left-0 bg-emerald-500 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-br-xl">
                  Mẹo hay cho bạn
                </div>
                <p className="text-sm font-bold text-slate-600 leading-relaxed pt-3">
                  "{loadingTip}"
                </p>
              </div>

              {/* Spinner */}
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {homeworkSessions.length === 0 ? (
        <div className={
          isNationalDayTheme
            ? "bg-gradient-to-br from-red-950/90 via-red-900/90 to-amber-950/90 rounded-3xl p-12 text-center border-2 border-[#ffc107]/60 shadow-xl text-white"
            : "bg-white rounded-3xl p-12 text-center border-2 border-slate-200 shadow-[0_6px_0_0_#cbd5e1]"
        }>
          <FileText className={`w-16 h-16 mx-auto mb-4 ${isNationalDayTheme ? 'text-[#ffff00]/60' : 'text-slate-200'}`} />
          <h3 className={`text-lg font-black mb-1 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-700'}`}>Chưa có bài tập nào</h3>
          <p className={`text-sm font-medium max-w-sm mx-auto ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-400'}`}>
            Tuyệt vời! Hiện tại bạn không có bài tập về nhà nào cần hoàn thành.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* HEADER ROW */}
          <div className={
            isNationalDayTheme
              ? "flex items-center justify-between gap-4 bg-red-950/90 p-3 rounded-2xl border border-[#ffc107]/50 shadow-md text-white flex-wrap"
              : "flex items-center justify-between gap-4 bg-white/80 p-3 rounded-2xl border border-slate-200/60 shadow-xs flex-wrap"
          }>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-md ${
                isNationalDayTheme ? 'bg-red-900 text-[#ffff00] border border-[#ffc107]/40' : 'bg-slate-100 text-slate-400'
              }`}>Hiển thị</span>
              <h3 className={`text-sm font-black ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-800'}`}>Bài tập về nhà</h3>
            </div>
          </div>
          
          <div className="space-y-6">

          {paginatedHomework.map((cls, idx) => {
            const isSelectedForSubmit = selectedHomeworkId === cls.id;
            const status = getHomeworkStatusText(cls);
            const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
            const hasFile = !!cls.homeworkFile;
            const hasFeedback = !!cls.teacherFeedback;
            const isExpanded = expandedHomeworkIds[cls.id] !== undefined
              ? expandedHomeworkIds[cls.id]
              : !hasFeedback;

            const quizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
            const fileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
            
            const quizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
            const fileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

            let isDone = false;
            if (hasQuiz && hasFile) {
              isDone = quizSubmitted && fileSubmitted;
            } else if (hasQuiz) {
              isDone = quizSubmitted;
            } else if (hasFile) {
              isDone = fileSubmitted;
            }

            let isDraft = false;
            if (hasQuiz && hasFile) {
              isDraft = quizDraft || fileDraft;
            } else if (hasQuiz) {
              isDraft = quizDraft;
            } else if (hasFile) {
              isDraft = fileDraft;
            }

            const isActive = !isDone && !isDraft;
            const mascotIdx = idx % 3;
            
            return (
              <div key={cls.id} id={`homework-card-${cls.id}`} className="relative group/item text-left">
                
                {/* UPGRADED PREMIUM LIGHT CARD WITH TACTILE COLORED LEFT ACCENT BORDER */}
                <div className={`relative flex flex-col w-full rounded-[28px] overflow-hidden border-2 transition-all duration-200 text-left bg-white ${
                  isDone 
                    ? 'border-slate-200/90 border-l-8 border-l-emerald-500 shadow-[0_6px_0_0_#cbd5e1] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#cbd5e1]'
                    : isDraft
                      ? 'border-slate-200/90 border-l-8 border-l-amber-500 shadow-[0_6px_0_0_#fde68a] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#fde68a]'
                      : 'border-slate-200/95 border-l-8 border-l-sky-500 shadow-[0_6px_0_0_#cbd5e1] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#cbd5e1]'
                }`}>
                  {/* Card Header Content */}
                  <div 
                    onClick={() => {
                      setExpandedHomeworkIds(prev => ({
                        ...prev,
                        [cls.id]: !isExpanded
                      }));
                    }}
                    className="p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 cursor-pointer select-none group"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0 text-left">
                      
                      {/* Elegant Minimalist Task Badge instead of mascot */}
                      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 relative shadow-sm transition-colors duration-200 ${
                        isDone 
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-600' 
                          : isDraft 
                            ? 'border-amber-200 bg-amber-50 text-amber-600' 
                            : 'border-sky-200 bg-sky-50 text-sky-600'
                      }`}>
                        {isDone ? (
                          <Award className="w-7 h-7 stroke-[2]" />
                        ) : isDraft ? (
                          <Clock className="w-7 h-7 stroke-[2] animate-pulse" />
                        ) : (
                          <BookOpen className="w-7 h-7 stroke-[2]" />
                        )}
                        
                        <div className={`absolute -bottom-1.5 px-2 py-0.5 rounded-md text-[8px] font-black uppercase text-white shadow-xs leading-none border ${
                          isDone ? 'bg-emerald-500 border-emerald-600' : isDraft ? 'bg-amber-500 border-amber-600' : 'bg-sky-500 border-sky-600'
                        }`}>
                          Bài {idx + 1}
                        </div>
                      </div>

                      <div className="text-left flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isActive ? (
                            <span className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-sky-100 text-sky-700 border border-sky-200 shadow-xs animate-pulse">
                              Nhiệm vụ mới! Đang học
                            </span>
                          ) : (
                            <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider ${status.color}`}>
                              {status.text}
                            </span>
                          )}
                          {hasFeedback && (
                            <span className="px-2 py-1 text-[10px] font-black rounded border flex items-center gap-1 bg-amber-50 border-amber-100 text-amber-700">
                              {isExpanded ? 'Đang mở rộng' : 'Đã chấm • Click để xem nhận xét ⬇'}
                            </span>
                          )}
                        </div>
                        <h4 className="font-black text-lg md:text-xl mt-3 flex items-center gap-2 flex-wrap text-left leading-snug text-slate-800">
                          {cls.type === 'exam_solve' && (
                            <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-md uppercase tracking-wider font-black shrink-0">
                              Khảo Sát
                            </span>
                          )}
                          {hasQuiz && hasFile ? '📚📁' : hasQuiz ? '📚' : '📁'} {cls.topic}
                        </h4>
                        <p className="text-xs md:text-sm font-bold flex items-center gap-1.5 mt-2 text-slate-400">
                          <Calendar className="w-4 h-4" />
                          Lớp học ngày: {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Desktop Right Side Action Group */}
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      {cls.homeworkFile && (
                        <button
                          type="button"
                          disabled={downloadingFileId !== null}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadHomework(cls);
                          }}
                          className="px-4 py-2.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border relative overflow-hidden shadow-xs text-sky-600 bg-sky-50 hover:bg-sky-100/65 border-sky-100"
                        >
                          {downloadingFileId === cls.id && (
                            <div className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                          )}
                          <span className="relative flex items-center gap-1.5">
                            {downloadingFileId === cls.id ? (
                              <>
                                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                                Đang tải ({downloadProgress}%)
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                Tải đề bài
                              </>
                            )}
                          </span>
                        </button>
                      )}

                      {hasQuiz && (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectHomeworkForSubmission(cls, 'quiz');
                          }}
                          className="px-5 py-2.5 text-sm font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer border-2 bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-[0_3px_0_0_#0f766e] active:translate-y-[2px] active:shadow-none"
                        >
                          <Send className="w-4 h-4" />
                          {cls.studentQuizSubmission?.isDraft ? 'Tiếp tục làm bài' : 'Làm bài Online'}
                        </button>
                      )}

                      {/* Withdraw button for submitted Quiz */}
                      {hasQuiz && quizSubmitted && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleWithdrawSubmission(cls, 'quiz');
                          }}
                          className="px-4 py-2.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200/90 shadow-xs active:scale-95"
                          title="Rút lại bài làm trắc nghiệm đã nộp để chỉnh sửa và làm lại"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                          <span>Rút bài trắc nghiệm để sửa</span>
                        </button>
                      )}

                      {hasFile && (!cls.studentSubmission || cls.studentSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectHomeworkForSubmission(cls, 'file');
                          }}
                          className="px-5 py-2.5 text-sm font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer border-2 bg-sky-500 hover:bg-sky-600 text-white border-sky-600 shadow-[0_3px_0_0_#0369a1] active:translate-y-[2px] active:shadow-none"
                        >
                          <Send className="w-4 h-4" />
                          {cls.studentSubmission?.isDraft ? 'Tiếp tục làm/nộp bài' : 'Nộp bài tự luận/file'}
                        </button>
                      )}

                      {/* Withdraw button for submitted File/Essay */}
                      {hasFile && fileSubmitted && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleWithdrawSubmission(cls, 'file');
                          }}
                          className="px-4 py-2.5 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200/90 shadow-xs active:scale-95"
                          title="Rút lại bài làm tự luận đã nộp để chỉnh sửa và nộp lại"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                          <span>Rút bài tự luận để sửa</span>
                        </button>
                      )}

                      <div className="p-2 rounded-xl border transition-colors shrink-0 bg-slate-50 border-slate-100 text-slate-400 group-hover:text-slate-600 group-hover:bg-slate-100">
                        <ChevronDown className={`w-4.5 h-4.5 transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="p-8 bg-slate-50/25 border-t border-slate-100 space-y-6">
                          {/* Teacher Feedback or Server Auto-Graded Feedback */}
                {(cls.teacherFeedback || (cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft && (cls.studentQuizSubmission as any).autoComment)) && (
                  <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-6 space-y-4 text-left">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-black text-emerald-800 uppercase tracking-wider flex items-center gap-2">
                        <Star className="w-5 h-5 text-emerald-600 fill-emerald-500" />
                        {cls.teacherFeedback ? 'Đánh giá của giáo viên' : 'Kết quả chấm tự động (Server Verified)'}
                      </h5>
                      {(cls.teacherFeedback?.grade || cls.studentQuizSubmission?.score) && (
                        <span className="px-4 py-1.5 bg-white border border-emerald-200 text-base font-black rounded-xl text-emerald-800">
                          Điểm: {cls.teacherFeedback?.grade || cls.studentQuizSubmission?.score}
                        </span>
                      )}
                    </div>
                    
                    {(cls.teacherFeedback?.comment || (cls.studentQuizSubmission as any)?.autoComment) && (
                      <div className="text-base font-medium text-slate-700 pl-2 leading-relaxed text-left">
                        {(() => {
                          const htmlStr = cls.teacherFeedback?.comment || (cls.studentQuizSubmission as any)?.autoComment || '';
                          const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                          if (hasHTML) {
                            return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                          }
                          return <div className="whitespace-pre-wrap">"{htmlStr}"</div>;
                        })()}
                      </div>
                    )}
                    
                    <div className="text-xs font-bold text-emerald-600/80 pl-2">
                      Nhận xét lúc {new Date(cls.teacherFeedback?.feedbackAt || cls.studentQuizSubmission?.submittedAt || '').toLocaleString('vi-VN')}
                    </div>
                  </div>
                )}

                {/* Your Submitted answers for standard homework */}
                {cls.studentSubmission && !cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                  <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-4 space-y-3 shadow-sm text-left">
                    <h5 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-sky-500" />
                      Bài làm của bạn đã nộp
                    </h5>

                    {cls.studentSubmission.text && (
                      <div className="text-sm font-medium text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed text-left">
                        {(() => {
                          const htmlStr = cls.studentSubmission.text;
                          const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                          if (hasHTML) {
                            return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                          }
                          return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                        })()}
                      </div>
                    )}

                    {cls.studentSubmission.file && (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-sky-500" />
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-md">
                            {cls.studentSubmission.file.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {(cls.studentSubmission.file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    )}

                    {cls.studentSubmission.audio && (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-left">
                        <div className="flex items-center gap-2">
                          <Mic className="w-4 h-4 text-sky-500" />
                          <span className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm</span>
                        </div>
                        <audio src={cls.studentSubmission.audio.data} controls className="w-full h-8" />
                      </div>
                    )}

                    <div className="text-[10px] font-bold text-slate-400">
                      Nộp lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                    </div>
                  </div>
                )}

                {/* Your draft answers for standard homework */}
                {cls.studentSubmission && cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                  <div className="border border-amber-200 rounded-2xl bg-amber-50/25 p-4 space-y-3 shadow-xs text-left">
                    <h5 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Bản nháp câu trả lời đã lưu tạm
                    </h5>

                    {cls.studentSubmission.text && (
                      <div className="text-sm font-medium text-slate-700 whitespace-pre-wrap bg-white/80 p-3.5 rounded-xl border border-amber-100 leading-relaxed text-left">
                        {cls.studentSubmission.text}
                      </div>
                    )}

                    {cls.studentSubmission.file && (
                      <div className="bg-white/80 p-3 rounded-xl border border-amber-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-amber-600" />
                          <span className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-md">
                            {cls.studentSubmission.file.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {(cls.studentSubmission.file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    )}

                    {cls.studentSubmission.audio && (
                      <div className="bg-white/80 p-3 rounded-xl border border-amber-100 space-y-1.5 text-left">
                        <div className="flex items-center gap-2">
                          <Mic className="w-4 h-4 text-amber-600" />
                          <span className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm (Nháp)</span>
                        </div>
                        <audio src={cls.studentSubmission.audio.data} controls className="w-full h-8" />
                      </div>
                    )}

                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div className="text-[10px] font-bold text-amber-600">
                        Lưu tạm lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                      </div>
                      <Button
                        onClick={() => handleSelectHomeworkForSubmission(cls, 'file')}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] rounded-lg cursor-pointer"
                      >
                        Tiếp tục chỉnh sửa & Nộp bài
                      </Button>
                    </div>
                  </div>
                )}

                {/* Display Completed Quiz & Score Details */}
                {hasQuiz && cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft && (
                  <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-5 space-y-4 shadow-sm text-left">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                      <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600" />
                        Kết quả bài làm trắc nghiệm ({cls.studentQuizSubmission.score})
                      </h5>
                      <span className="text-[10px] font-bold text-slate-400">
                        Nộp lúc {new Date(cls.studentQuizSubmission.submittedAt || '').toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <div className="space-y-4">
                      {cls.homeworkQuiz!.map((q, qIndex) => {
                        const rawType = q.type || 'multiple-choice';
                        const qType = ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
                        const studentAnswer = cls.studentQuizSubmission?.answers?.[q.id];
                        
                        if (qType === 'multiple-choice') {
                          const isCorrect = studentAnswer === q.correctOptionIndex;
                          return (
                            <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'} text-left`}>
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                <span className="whitespace-pre-wrap">{q.questionText}</span>
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                                {(q.options || []).map((opt, oIndex) => {
                                  const label = String.fromCharCode(65 + oIndex);
                                  const isSelected = studentAnswer === oIndex;
                                  const isCorrectOpt = q.correctOptionIndex === oIndex;
                                  
                                  let optStyle = 'border-slate-100 bg-slate-50/50 text-slate-700';
                                  if (isSelected) {
                                    optStyle = isCorrect ? 'border-emerald-500 bg-emerald-500/10 text-emerald-950 font-semibold' : 'border-rose-500 bg-rose-500/10 text-rose-950 font-semibold';
                                  } else if (isCorrectOpt) {
                                    optStyle = 'border-emerald-400 bg-emerald-50/30 text-emerald-800 font-semibold';
                                  }

                                  return (
                                    <div key={oIndex} className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${optStyle}`}>
                                      <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-black rounded-md shrink-0 ${
                                        isSelected
                                          ? (isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')
                                          : (isCorrectOpt ? 'bg-emerald-500/80 text-white' : 'bg-slate-200 text-slate-600')
                                      }`}>
                                        {label}
                                      </span>
                                      <span className="truncate">{opt}</span>
                                    </div>
                                  );
                                })}
                              </div>
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        } else if (qType === 'fill-blank') {
                          const isCorrect = String(studentAnswer || '').trim().toLowerCase() === String(q.correctText || '').trim().toLowerCase();
                          return (
                            <div key={q.id} className={`p-4 rounded-xl border text-left ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                <span className="whitespace-pre-wrap">{q.questionText}</span>
                              </p>
                              <div className="space-y-1.5 text-xs font-semibold text-left">
                                <div className={`p-2 rounded-lg border ${isCorrect ? 'bg-emerald-500/5 border-emerald-100 text-emerald-900' : 'bg-rose-500/5 border-rose-100 text-rose-900'}`}>
                                  Câu trả lời của bạn: <span className="font-bold">"{studentAnswer || ''}"</span> {isCorrect ? '✓' : '✗'}
                                </div>
                                {!isCorrect && (
                                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 text-left">
                                    Đáp án chính xác: <span className="font-bold">"{q.correctText || ''}"</span>
                                  </div>
                                )}
                              </div>
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        } else if (qType === 'ordering') {
                          const studentAns = String(studentAnswer || '').trim();
                          const correctAns = String(q.correctText || '').trim();
                          const normalize = (str: string) => str.toLowerCase()
                            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "")
                            .replace(/\s+/g, " ")
                            .trim();
                          const isCorrect = normalize(studentAns) === normalize(correctAns);

                          return (
                            <div key={q.id} className={`p-4 rounded-xl border text-left ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Sắp xếp câu):</span>
                                <span className="whitespace-pre-wrap">{q.questionText}</span>
                              </p>
                              <div className="space-y-1.5 text-xs font-semibold text-left">
                                <div className={`p-2 rounded-lg border ${isCorrect ? 'bg-emerald-500/5 border-emerald-100 text-emerald-900' : 'bg-rose-500/5 border-rose-100 text-rose-900'}`}>
                                  Câu trả lời của bạn: <span className="font-bold">"{studentAns || '(Chưa sắp xếp)'}"</span> {isCorrect ? '✓' : '✗'}
                                </div>
                                {!isCorrect && (
                                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 text-left">
                                    Đáp án chính xác: <span className="font-bold">"{correctAns}"</span>
                                  </div>
                                )}
                              </div>
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        } else if (qType === 'cloze') {
                          let answersObj: { [key: string]: string } = {};
                          try {
                            answersObj = JSON.parse(String(studentAnswer || '{}'));
                          } catch (e) {}

                          const text = q.questionText || '';
                          const parts = text.split(/(\[\d+\])/g);
                          const correctAnswers = q.clozeAnswers || [];

                          return (
                            <div key={q.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/10 space-y-3 text-left">
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Điền khuyết):</span>
                              </p>
                              
                              <div className="text-sm font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-white border border-slate-100 p-4 rounded-xl shadow-sm text-left">
                                {parts.map((part, partIdx) => {
                                  const match = part.match(/^\[(\d+)\]$/);
                                  if (match) {
                                    const blankNum = parseInt(match[1]);
                                    const blankIdx = blankNum - 1;
                                    const studentWord = answersObj[blankIdx] || '';
                                    const correctWord = correctAnswers[blankIdx] || '';
                                    const isCorrect = studentWord.trim().toLowerCase() === correctWord.trim().toLowerCase();

                                    return (
                                      <span key={partIdx} className={`inline-block mx-1.5 my-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all align-middle shadow-sm ${
                                        isCorrect
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : 'bg-rose-50 text-rose-800 border-rose-200'
                                      }`}>
                                        <span className="text-[10px] text-slate-400 mr-1">[{blankNum}]</span>
                                        {studentWord || '...'} 
                                        {isCorrect ? (
                                          <span className="ml-1 text-emerald-600 font-extrabold">✓</span>
                                        ) : (
                                          <span className="ml-1 text-rose-600 font-extrabold">✗ (Đúng: {correctWord})</span>
                                        )}
                                      </span>
                                    );
                                  }
                                  return <span key={partIdx}>{part}</span>;
                                })}
                              </div>
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        } else if (qType === 'audio') {
                          const gradeInfo = cls.studentQuizSubmission?.essayGrades?.[q.id];
                          const hasStatus = gradeInfo !== undefined;
                          const isCorrect = gradeInfo?.isCorrect;
                          const isCorrectPlus = gradeInfo?.isCorrectPlus;
                          const essayComment = gradeInfo?.comment || '';

                          return (
                            <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 text-left ${
                              hasStatus 
                                ? (isCorrect 
                                    ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200' : 'bg-emerald-50/10 border-emerald-100')
                                    : 'bg-rose-50/10 border-rose-100')
                                : 'bg-sky-50/5 border-sky-100'
                            } space-y-2`}>
                              <div className="flex flex-col gap-2 text-left">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                    Câu {qIndex + 1} (Ghi âm Speaking Part 2):
                                  </span>
                                  {hasStatus ? (
                                    isCorrect ? (
                                      isCorrectPlus ? (
                                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">
                                          Đúng + ⚠
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
                                          Đúng ✓
                                        </span>
                                      )
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider">
                                        Sai ✗
                                      </span>
                                    )
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                      Chờ chấm
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-bold text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                                  {q.questionText}
                                </div>
                              </div>
                              <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 flex flex-col gap-2">
                                {studentAnswer ? (
                                  <audio src={String(studentAnswer)} controls className="w-full h-8" />
                                ) : (
                                  <span className="text-slate-400 italic">Chưa ghi âm câu trả lời</span>
                                )}
                              </div>
                              
                              {hasStatus ? (
                                <div className={`mt-2 p-2.5 rounded-lg text-xs leading-relaxed text-left ${
                                  isCorrect 
                                    ? (isCorrectPlus ? 'bg-amber-50 text-amber-800 border border-amber-100' : 'bg-emerald-50 text-emerald-800 border border-emerald-100')
                                    : 'bg-rose-50 text-rose-800 border border-rose-100'
                                }`}>
                                  <span className="font-bold block mb-0.5">Nhận xét của giáo viên:</span>
                                  {essayComment ? (
                                    <div className="rich-text-content font-medium" dangerouslySetInnerHTML={{ __html: essayComment }} />
                                  ) : (
                                    <span className="italic">{isCorrect ? (isCorrectPlus ? 'Câu trả lời đúng, có một vài lưu ý nhỏ cần khắc phục.' : 'Tuyệt vời! Câu trả lời hoàn toàn chính xác.') : 'Chưa chính xác. Cần chú ý sửa lại bài.'}</span>
                                  )}
                                </div>
                              ) : (
                                <div className="mt-2 text-[10px] font-bold text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-1 rounded-md w-fit">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
                                  Đang chờ giáo viên chấm điểm trực tiếp và nhận xét
                                </div>
                              )}
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Gợi ý / Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        } else {
                          // Essay
                          const gradeInfo = cls.studentQuizSubmission?.essayGrades?.[q.id];
                          const hasStatus = gradeInfo !== undefined;
                          const isCorrect = gradeInfo?.isCorrect;
                          const isCorrectPlus = gradeInfo?.isCorrectPlus;
                          const essayComment = gradeInfo?.comment || '';

                          return (
                            <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 text-left ${
                              hasStatus 
                                ? (isCorrect 
                                    ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200' : 'bg-emerald-50/10 border-emerald-100')
                                    : 'bg-rose-50/10 border-rose-100')
                                : 'bg-sky-50/5 border-sky-100'
                            } space-y-2`}>
                              <div className="flex flex-col gap-2 text-left">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                    Câu {qIndex + 1} (Tự luận):
                                  </span>
                                  {hasStatus ? (
                                    isCorrect ? (
                                      isCorrectPlus ? (
                                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">
                                          Đúng + ⚠
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
                                          Đúng ✓
                                        </span>
                                      )
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider">
                                        Sai ✗
                                      </span>
                                    )
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                                      Chờ chấm
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-bold text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                                  {q.questionText}
                                </div>
                              </div>
                              <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 leading-relaxed text-left">
                                {(() => {
                                  const htmlStr = String(studentAnswer || '');
                                  if (!htmlStr) return <span className="text-slate-400 italic">Chưa có câu trả lời</span>;
                                  const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                                  if (hasHTML) {
                                    return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                                  }
                                  return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                                })()}
                              </div>
                              
                              {hasStatus ? (
                                <div className={`mt-2 p-2.5 rounded-lg text-xs leading-relaxed text-left ${
                                  isCorrect 
                                    ? (isCorrectPlus ? 'bg-amber-50 text-amber-800 border border-amber-100' : 'bg-emerald-50 text-emerald-800 border border-emerald-100')
                                    : 'bg-rose-50 text-rose-800 border border-rose-100'
                                }`}>
                                  <span className="font-bold block mb-0.5">Nhận xét của giáo viên:</span>
                                  {essayComment ? (
                                    <div className="rich-text-content font-medium" dangerouslySetInnerHTML={{ __html: essayComment }} />
                                  ) : (
                                    <span className="italic">{isCorrect ? (isCorrectPlus ? 'Câu trả lời đúng, có một vài lưu ý nhỏ cần khắc phục.' : 'Tuyệt vời! Câu trả lời hoàn toàn chính xác.') : 'Chưa chính xác. Cần chú ý sửa lại bài.'}</span>
                                  )}
                                </div>
                              ) : (
                                <div className="mt-2 text-[10px] font-bold text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-1 rounded-md w-fit">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
                                  Đang chờ giáo viên chấm điểm trực tiếp và nhận xét
                                </div>
                              )}
                              {q.explanation && (
                                <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
                                  <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">💡 Gợi ý / Giải thích đáp án:</span>
                                  <div className="font-medium" dangerouslySetInnerHTML={{ 
                                    __html: q.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\n/g, '<br/>') 
                                  }} />
                                </div>
                              )}
                            </div>
                          );
                        }
                      })}
                    </div>
                  </div>
                )}

                {/* Display Quiz Draft & Continue Controls */}
                {hasQuiz && cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft && !isSelectedForSubmit && (
                  <div className="border border-amber-200 rounded-2xl bg-amber-50/25 p-5 space-y-4 shadow-xs text-left">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-3 flex-wrap gap-2 text-left">
                      <h5 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600" />
                        Bản nháp trắc nghiệm đã lưu tạm
                      </h5>
                      <span className="text-[10px] font-bold text-amber-500">
                        Lưu nháp lúc {new Date(cls.studentQuizSubmission.submittedAt || '').toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-amber-700/80 leading-relaxed text-left">
                      Bạn đã chọn đáp án tạm thời cho một số câu hỏi trong bài trắc nghiệm này. Bài làm của bạn chưa được gửi chính thức đến giáo viên.
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => handleSelectHomeworkForSubmission(cls, 'quiz')}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Tiếp tục làm & Nộp bài
                      </button>
                    </div>
                  </div>
                )}

                {/* Interactive submission form */}
                {isSelectedForSubmit && activeHomeworkFormType === 'file' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-white/80 backdrop-blur-xl border border-sky-100 rounded-2xl p-5 space-y-4 shadow-sm text-left"
                  >
                      <div className="flex items-center justify-between">
                        <h5 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                          <Send className="w-4 h-4 text-sky-500" />
                          Trình bày bài làm của bạn
                        </h5>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHomeworkId(null);
                            setActiveHomeworkFormType(null);
                          }}
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg flex items-center justify-center transition-all cursor-pointer gap-1.5 font-bold text-xs"
                          title="Tạm dừng làm bài"
                        >
                          <X className="w-3.5 h-3.5 stroke-[2.5]" />
                          Tạm dừng
                        </button>
                      </div>

                      {/* Traditional file & textarea homework submission */}
                      <div className="space-y-4 text-left">
                        <div className="space-y-1.5 text-left">
                          <label className="text-xs font-bold text-slate-500 block text-left">Lời giải / Câu trả lời</label>
                          <RichTextEditor
                            value={answerText}
                            onChange={setAnswerText}
                            placeholder="Nhập nội dung bài làm hoặc ghi chú lời giải của bạn vào đây... (Hỗ trợ định dạng văn bản)"
                            minHeight="140px"
                          />
                        </div>

                        {/* Audio Recorder Section */}
                        <div className="space-y-1.5 text-left">
                          <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-sky-500" />
                            Ghi âm lời giải trực tiếp (Tối đa ~1-2 phút)
                          </label>
                          <AudioRecorder
                            onAudioSave={(base64Data) => {
                              if (base64Data.length > 650000) {
                                setFileError('Bản ghi âm vượt quá giới hạn an toàn của hệ thống (tối đa ~1-2 phút). Vui lòng thu âm ngắn hơn hoặc dùng văn bản.');
                              } else {
                                setFileError('');
                              }
                              setAnswerAudio({
                                name: `ghi_am_${Date.now()}.webm`,
                                size: Math.round(base64Data.length * 0.75),
                                data: base64Data
                              });
                            }}
                            savedAudioBase64={answerAudio?.data || ''}
                            onClearAudio={() => {
                              setAnswerAudio(null);
                              setFileError('');
                            }}
                          />
                        </div>

                        {/* Upload Section */}
                        <div className="space-y-2 text-left">
                          <label className="text-xs font-extrabold text-slate-500 flex items-center gap-1.5">
                            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                            Tệp đính kèm lời giải
                          </label>

                          {/* Thông báo nâng cấp bảo vệ dữ liệu 2C.2A.1 */}
                          <div className="p-3 bg-amber-50/90 border border-amber-200/90 rounded-2xl text-amber-800 text-xs flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="font-bold text-amber-900">Tính năng tải lên tệp mới đang tạm dừng để nâng cấp bảo vệ dữ liệu</p>
                              <p className="text-[11px] text-amber-700 leading-relaxed">
                                Hệ thống đang nâng cấp cơ chế lưu trữ đa phiên bản (Versioned Storage) an toàn tuyệt đối. Tạm thời không nhận tệp đính kèm mới để tránh ghi đè dữ liệu cũ. Quý học viên vui lòng trình bày lời giải qua ô văn bản hoặc ghi âm trực tiếp. Tệp đã nộp từ trước vẫn được bảo toàn nguyên vẹn.
                              </p>
                            </div>
                          </div>

                          {!answerFile ? (
                            <motion.div
                              onDragOver={(e: React.DragEvent) => {
                                e.preventDefault();
                                setIsDragging(true);
                              }}
                              onDragLeave={() => setIsDragging(false)}
                              onDrop={(e: React.DragEvent) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const file = e.dataTransfer.files?.[0];
                                if (file) handleFileChange(file);
                              }}
                              onClick={() => {
                                if (fileInputRef && fileInputRef.current) {
                                  fileInputRef.current.click();
                                }
                              }}
                              animate={{
                                borderRadius: isDragging ? "30% 70% 70% 30% / 30% 30% 70% 70%" : "16px",
                                scale: isDragging ? 1.03 : 1,
                                borderColor: isDragging ? "#8b5cf6" : "#ddd6fe",
                                backgroundColor: isDragging ? "rgba(139, 92, 246, 0.08)" : "rgba(245, 243, 255, 0.2)",
                              }}
                              transition={{ type: "spring", stiffness: 200, damping: 15 }}
                              className="w-full relative flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-2xl py-8 px-4 text-center cursor-pointer group bg-transparent focus:outline-none overflow-hidden"
                            >
                              <input
                                type="file"
                                onChange={e => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFileChange(file);
                                }}
                                className="hidden"
                                ref={fileInputRef as any}
                                accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.txt,.zip"
                              />
                              {isDragging && (
                                <motion.div 
                                  className="absolute inset-0 bg-sky-400/10 pointer-events-none"
                                  animate={{ scale: [0.9, 1.2], opacity: [0.5, 0] }}
                                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                                />
                              )}
                              <div className={`p-4 rounded-full transition-transform ${isDragging ? "bg-sky-100 scale-110" : "bg-sky-50 group-hover:scale-110"} duration-300`}>
                                <Upload className="w-6 h-6 text-sky-500 shrink-0" />
                              </div>
                              <div className="flex flex-col gap-1 text-center">
                                <span className="text-sm font-bold text-slate-700">
                                  {isDragging ? "Thả tệp của bạn tại đây..." : "Chọn hoặc Kéo thả tệp vào đây"}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-400">
                                  Hỗ trợ tải lên tài liệu và ảnh lời giải của bạn
                                </span>
                              </div>
                            </motion.div>
                          ) : (
                            <div className="space-y-3 text-left">
                              <motion.div 
                                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                className="relative bg-gradient-to-r from-sky-50/50 to-teal-50/50 border border-sky-100 rounded-2xl p-4 flex items-center justify-between gap-3 min-w-0 shadow-sm text-left"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="p-2.5 bg-sky-500 rounded-xl text-white shadow-md shadow-sky-500/20">
                                    <FileText className="w-5 h-5 shrink-0" />
                                  </div>
                                  <div className="flex flex-col min-w-0 text-left">
                                    <span className="text-xs font-black text-slate-800 truncate text-left">{answerFile.name}</span>
                                    <span className="text-[10px] font-bold text-emerald-600 text-left">
                                      {(answerFile.size / 1024).toFixed(1)} KB • Tệp đã nộp (Được bảo toàn nguyên vẹn)
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAnswerFile(null);
                                      toast.info('Đã ẩn tệp khỏi khung soạn thảo. Tệp gốc đã nộp trên hệ thống vẫn được lưu trữ an toàn.');
                                    }}
                                    title="Gỡ khỏi khung nộp bài (tệp cũ đã lưu trên hệ thống vẫn được bảo toàn nguyên vẹn)"
                                    className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-all cursor-pointer border-none bg-transparent"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              </motion.div>
                              
                              {uploadProgress !== null && (
                                <div className="space-y-2 p-3 bg-gradient-to-r from-sky-50/40 to-teal-50/40 rounded-2xl border border-sky-100 shadow-sm mt-3 relative overflow-hidden text-left">
                                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-teal-500 to-sky-400 animate-shimmer" style={{ backgroundSize: "200% 100%" }} />
                                  <div className="flex justify-between items-center text-xs flex-wrap">
                                    <span className="font-extrabold text-sky-700 flex items-center gap-1.5">
                                      <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping text-left"></span>
                                      Đang gửi lời giải mượt mà...
                                    </span>
                                    <span className="font-mono font-black text-sky-500 text-right">{uploadProgress}%</span>
                                  </div>
                                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden relative">
                                    <motion.div 
                                      className="bg-gradient-to-r from-sky-400 to-teal-500 h-full rounded-full"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${uploadProgress}%` }}
                                      transition={{ duration: 0.1 }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {fileError && (
                            <p className="text-xs font-bold text-rose-500 flex items-center gap-1 text-left">
                              <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2.5 pt-2 flex-wrap">
                          {autoSaveStatus !== 'idle' ? (
                            <div className="flex items-center gap-1.5 text-[11px] font-bold">
                              {autoSaveStatus === 'saving' && (
                                <>
                                  <span className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                  <span className="text-amber-600 animate-pulse">Đang tự động lưu nháp...</span>
                                </>
                              )}
                              {autoSaveStatus === 'saved' && (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                  <span className="text-emerald-500">Đã tự động lưu nháp</span>
                                </>
                              )}
                              {autoSaveStatus === 'error' && (
                                <>
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                  <span className="text-rose-500">Lỗi tự động lưu</span>
                                </>
                              )}
                            </div>
                          ) : <div />}
                          <div className="flex justify-end gap-2.5 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleSubmitAnswer(cls, true)}
                              disabled={submittingAnswer}
                              className="rounded-xl px-4 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              Lưu nháp tạm thời
                            </button>
                            <Button
                              onClick={() => handleSubmitAnswer(cls, false)}
                              disabled={submittingAnswer}
                              className="rounded-xl px-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                            >
                              <Send className="w-3.5 h-3.5" />
                              {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                )}
              </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
            </div>
          </div>
        );
      })}
          </div>
        </div>
      )}
    </motion.div>
  );
};
