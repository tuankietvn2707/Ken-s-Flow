import React from 'react';
import { motion } from 'motion/react';
import { 
  FileText, Calendar, Download, Send, ChevronDown, Star, Check, Mic, 
  X, AlertTriangle, Upload, Clock, Paperclip 
} from 'lucide-react';
import { ClassSession } from '../../types';
import { AudioRecorder } from './AudioRecorder';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';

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
  handleFileChange: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  expandedHomeworkIds: Record<string, boolean>;
  setExpandedHomeworkIds: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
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
  handleFileChange,
  fileInputRef,
  expandedHomeworkIds,
  setExpandedHomeworkIds,
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {homeworkSessions.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-sky-50 shadow-lg shadow-sky-800/5">
          <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa có bài tập nào</h3>
          <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
            Tuyệt vời! Hiện tại bạn không có bài tập về nhà nào cần hoàn thành.
          </p>
        </div>
      ) : (
        paginatedHomework.map(cls => {
          const isSelectedForSubmit = selectedHomeworkId === cls.id;
          const status = getHomeworkStatusText(cls);
          const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
          const hasFile = !!cls.homeworkFile;
          const hasFeedback = !!cls.teacherFeedback;
          const isExpanded = expandedHomeworkIds[cls.id] !== undefined
            ? expandedHomeworkIds[cls.id]
            : !hasFeedback;
          
          return (
            <div key={cls.id} id={`homework-card-${cls.id}`} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              {/* Header of homework card */}
              <div 
                onClick={() => {
                  setExpandedHomeworkIds(prev => ({
                    ...prev,
                    [cls.id]: !isExpanded
                  }));
                }}
                className="p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6 cursor-pointer hover:bg-slate-50/40 transition-colors select-none group"
              >
                <div className="text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider ${status.color}`}>
                      {status.text}
                    </span>
                    {hasFeedback && (
                      <span className="px-2 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded border border-amber-100 flex items-center gap-1">
                        {isExpanded ? 'Đang mở rộng' : 'Đã chấm • Click để xem chi tiết ⬇'}
                      </span>
                    )}
                  </div>
                  <h4 className="font-extrabold text-xl text-slate-800 mt-3 flex items-center gap-2 flex-wrap text-left">
                    {cls.type === 'exam_solve' && <span className="text-[10px] bg-sky-100 text-sky-600 px-2 py-0.5 rounded uppercase tracking-widest font-black shrink-0">Exam Solve</span>}
                    {hasQuiz && hasFile ? '📝📎' : hasQuiz ? '📝' : '📎'} {cls.topic}
                  </h4>
                  <p className="text-sm font-bold text-slate-400 flex items-center gap-1.5 mt-2">
                    <Calendar className="w-4 h-4" />
                    Học ngày: {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {cls.homeworkFile && (
                    <button
                      type="button"
                      disabled={downloadingFileId !== null}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadHomework(cls);
                      }}
                      className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border relative overflow-hidden ${
                        downloadingFileId === cls.id 
                          ? 'text-sky-700 bg-sky-100 border-sky-200 pointer-events-none' 
                          : 'text-sky-600 bg-sky-50 hover:bg-sky-100/65 border-sky-100'
                      }`}
                    >
                      {downloadingFileId === cls.id && (
                        <div className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                      )}
                      <span className="relative flex items-center gap-1.5">
                        {downloadingFileId === cls.id ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-sky-700 border-t-transparent rounded-full animate-spin shrink-0" />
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
                      className="px-5 py-2.5 text-sm font-bold text-white bg-teal-500 hover:bg-teal-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Send className="w-4 h-4" />
                      {cls.studentQuizSubmission?.isDraft ? 'Tiếp tục làm bài' : 'Làm bài Online'}
                    </button>
                  )}

                  {hasFile && (!cls.studentSubmission || cls.studentSubmission.isDraft) && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectHomeworkForSubmission(cls, 'file');
                      }}
                      className="px-5 py-2.5 text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Send className="w-4 h-4" />
                      {cls.studentSubmission?.isDraft ? 'Tiếp tục làm/nộp bài' : 'Nộp bài tự luận/file'}
                    </button>
                  )}

                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0">
                    <ChevronDown className={`w-5 h-5 transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                  </div>
                </div>
              </div>

              {/* Content / Submission Detail / Feedback */}
              <div className={`p-8 bg-slate-50/20 space-y-6 ${isExpanded ? 'block' : 'hidden'}`}>
                {/* Teacher Feedback if graded */}
                {cls.teacherFeedback && (
                  <div className="bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-6 space-y-4 text-left">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-black text-emerald-800 uppercase tracking-wider flex items-center gap-2">
                        <Star className="w-5 h-5 text-emerald-600 fill-emerald-500" />
                        Đánh giá của giáo viên
                      </h5>
                      {cls.teacherFeedback.grade && (
                        <span className="px-4 py-1.5 bg-white border border-emerald-200 text-base font-black rounded-xl text-emerald-800">
                          Điểm: {cls.teacherFeedback.grade}
                        </span>
                      )}
                    </div>
                    
                    {cls.teacherFeedback.comment && (
                      <div className="text-base font-medium text-slate-700 pl-2 leading-relaxed text-left">
                        {(() => {
                          const htmlStr = cls.teacherFeedback.comment;
                          const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                          if (hasHTML) {
                            return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                          }
                          return <div className="whitespace-pre-wrap">"{htmlStr}"</div>;
                        })()}
                      </div>
                    )}
                    
                    <div className="text-xs font-bold text-emerald-600/80 pl-2">
                      Nhận xét lúc {new Date(cls.teacherFeedback.feedbackAt || '').toLocaleString('vi-VN')}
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
                        const qType = ['multiple-choice', 'fill-blank', 'cloze', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
                        const studentAnswer = cls.studentQuizSubmission?.answers?.[q.id];
                        
                        if (qType === 'multiple-choice') {
                          const isCorrect = studentAnswer === q.correctOptionIndex;
                          return (
                            <div key={q.id} className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'} text-left`}>
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                <span>{q.questionText}</span>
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
                            </div>
                          );
                        } else if (qType === 'fill-blank') {
                          const isCorrect = String(studentAnswer || '').trim().toLowerCase() === String(q.correctText || '').trim().toLowerCase();
                          return (
                            <div key={q.id} className={`p-4 rounded-xl border text-left ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                                <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                                <span>{q.questionText}</span>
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
                              <div className="flex items-center justify-between gap-2 flex-wrap text-left">
                                <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                  <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Ghi âm nói):</span>
                                  <span>{q.questionText}</span>
                                </p>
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
                              <div className="flex items-center justify-between gap-2 flex-wrap text-left">
                                <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                  <span className="text-slate-400 font-extrabold">Câu {qIndex + 1} (Tự luận):</span>
                                  <span>{q.questionText}</span>
                                </p>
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
                {isSelectedForSubmit && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-white/80 backdrop-blur-xl border border-sky-100 rounded-2xl p-5 space-y-4 shadow-sm text-left"
                  >
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                        <Send className="w-4 h-4 text-sky-500" />
                        {activeHomeworkFormType === 'quiz' ? 'Làm bài thi Trắc nghiệm' : 'Trình bày bài làm của bạn'}
                      </h5>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedHomeworkId(null);
                          setActiveHomeworkFormType(null);
                        }}
                        className="w-7 h-7 bg-slate-50 border border-slate-100 text-slate-400 hover:text-slate-600 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {activeHomeworkFormType === 'quiz' ? (
                      /* Multiple-choice quiz answering form */
                      <div className="space-y-4 text-left">
                        {cls.homeworkQuiz!.map((q, qIndex) => {
                          const rawType = q.type || 'multiple-choice';
                          const currentType = ['multiple-choice', 'fill-blank', 'cloze', 'essay', 'audio'].includes(rawType) ? rawType : 'multiple-choice';
                          const selectedOpt = quizAnswers[q.id];
                          const currentTextValue = quizAnswers[q.id] || '';
                          return (
                            <div key={q.id} className="border border-slate-100 bg-slate-50/20 p-4 rounded-xl space-y-3 text-left">
                              <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                                <span className="text-sky-500 font-extrabold">Câu {qIndex + 1}:</span>
                                <span>{q.questionText}</span>
                              </p>

                              {currentType === 'multiple-choice' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {(q.options || ['', '', '', '']).map((opt, oIndex) => {
                                    const label = String.fromCharCode(65 + oIndex);
                                    const isActive = selectedOpt === oIndex;
                                    return (
                                      <button
                                        key={oIndex}
                                        type="button"
                                        onClick={() => {
                                          setQuizAnswers(prev => ({ ...prev, [q.id]: oIndex }));
                                        }}
                                        className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 transition-all cursor-pointer text-left ${
                                          isActive
                                            ? 'border-sky-500 bg-sky-50 text-sky-950 font-bold shadow-sm'
                                            : 'border-slate-100 bg-white text-slate-700 hover:border-slate-200 hover:bg-slate-50/50'
                                        }`}
                                      >
                                        <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-black rounded-md shrink-0 ${
                                          isActive ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                          {label}
                                        </span>
                                        <span className="truncate">{opt}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {currentType === 'fill-blank' && (
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    placeholder="Nhập câu trả lời của bạn..."
                                    value={String(currentTextValue)}
                                    onChange={(e) => {
                                      const text = e.target.value;
                                      setQuizAnswers(prev => ({ ...prev, [q.id]: text }));
                                    }}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all bg-white font-medium text-left"
                                  />
                                </div>
                              )}

                              {currentType === 'cloze' && (
                                <div className="space-y-3 text-left">
                                  {/* Cloze Text Parser */}
                                  <div className="text-sm font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-slate-50 border border-slate-100 p-4 rounded-xl text-left">
                                    {(() => {
                                      const text = q.questionText || '';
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
                                            <span key={partIdx} className="inline-block mx-1.5 my-1 align-middle">
                                              <select
                                                value={selectedWord}
                                                onChange={(e) => {
                                                  const word = e.target.value;
                                                  const newObj = { ...answersObj, [blankIdx]: word };
                                                  setQuizAnswers(prev => ({ ...prev, [q.id]: JSON.stringify(newObj) }));
                                                }}
                                                className={`h-8 px-2 rounded-lg border text-xs font-black focus:outline-none transition-all cursor-pointer ${
                                                  selectedWord
                                                    ? 'border-sky-300 bg-sky-50 text-sky-950 font-extrabold'
                                                    : 'border-slate-300 bg-white text-slate-400 font-bold'
                                                }`}
                                              >
                                                <option value="">Chọn từ [{blankNum}]...</option>
                                                {(q.options || []).map((word, wIdx) => (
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
                                  <div className="space-y-1.5 mt-2 text-left">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hộp từ vựng gợi ý (Word Bank)</div>
                                    <div className="flex flex-wrap gap-1.5 p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                                      {(q.options || []).length === 0 ? (
                                        <span className="text-xs text-slate-400 font-semibold italic">Không có từ gợi ý trong hộp</span>
                                      ) : (
                                        (q.options || []).map((word, wIdx) => {
                                          let answersObj: { [key: string]: string } = {};
                                          try {
                                            answersObj = JSON.parse(String(currentTextValue || '{}'));
                                          } catch (e) {}
                                          const isUsed = Object.values(answersObj).includes(word);
                                          
                                          return (
                                            <span 
                                              key={wIdx} 
                                              className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
                                                isUsed 
                                                  ? 'bg-slate-50 text-slate-300 border-slate-100 line-through' 
                                                  : 'bg-sky-50/70 text-sky-600 border-sky-100/60 font-extrabold'
                                              }`}
                                            >
                                              {word}
                                            </span>
                                          );
                                        })
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {currentType === 'essay' && (
                                <div className="space-y-1">
                                  <RichTextEditor
                                    value={String(currentTextValue)}
                                    onChange={(val) => {
                                      setQuizAnswers(prev => ({ ...prev, [q.id]: val }));
                                    }}
                                    placeholder="Nhập bài làm tự luận chi tiết của bạn tại đây... (Hỗ trợ xuống dòng, định dạng in đậm, nghiêng, chọn phông chữ và kích thước)"
                                    minHeight="140px"
                                  />
                                </div>
                              )}

                              {currentType === 'audio' && (
                                <div className="space-y-1">
                                  <AudioRecorder
                                    onAudioSave={(base64Data) => {
                                      setQuizAnswers(prev => ({ ...prev, [q.id]: base64Data }));
                                    }}
                                    savedAudioBase64={String(currentTextValue)}
                                    onClearAudio={() => {
                                      setQuizAnswers(prev => ({ ...prev, [q.id]: '' }));
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {fileError && (
                          <p className="text-xs font-bold text-rose-500 flex items-center gap-1 text-left">
                            <AlertTriangle className="w-3.5 h-3.5" /> {fileError}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2.5 pt-2 flex-wrap text-left">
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
                              onClick={() => handleSubmitQuiz(cls, true)}
                              disabled={submittingAnswer}
                              className="rounded-xl px-4 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              Lưu nháp tạm thời
                            </button>
                            <Button
                              onClick={() => handleSubmitQuiz(cls, false)}
                              disabled={submittingAnswer}
                              className="rounded-xl px-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {submittingAnswer ? 'Đang nộp...' : 'Nộp bài chính thức'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Traditional file & textarea homework submission */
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
                            Ghi âm lời giải trực tiếp (Tùy chọn)
                          </label>
                          <AudioRecorder
                            onAudioSave={(base64Data) => {
                              setAnswerAudio({
                                name: `ghi_am_${Date.now()}.webm`,
                                size: Math.round(base64Data.length * 0.75),
                                data: base64Data
                              });
                            }}
                            savedAudioBase64={answerAudio?.data || ''}
                            onClearAudio={() => {
                              setAnswerAudio(null);
                            }}
                          />
                        </div>

                        {/* Upload Section */}
                        <div className="space-y-2 text-left">
                          <label className="text-xs font-extrabold text-slate-500 flex items-center gap-1.5">
                            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                            Tệp đính kèm lời giải (Word, PDF, ảnh, zip... Max 50MB)
                          </label>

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
                                    <span className="text-[10px] font-bold text-slate-400 text-left">
                                      {(answerFile.size / 1024).toFixed(1)} KB • Sẵn sàng nộp bài
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setAnswerFile(null)}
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
                    )}
                  </motion.div>
                )}
              </div>
            </div>
          );
        })
      )}
    </motion.div>
  );
};
