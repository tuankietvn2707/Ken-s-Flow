import {isTimed,modes} from '../../../lib/assessment';
import { HomeworkDetail } from '../HomeworkDetail';
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText, Calendar, Download, Send, ChevronDown, Star, Check, Mic, Clock, Award, BookOpen, RotateCcw,
} from 'lucide-react';
import { ClassSession } from '../../../types';
import { Button } from '../../ui/Button';
import { getHomeworkStatusText, hasRichHtmlMarkup } from './homeworkStatusUtils';
import { HomeworkQuizReviewList } from './HomeworkQuizReviewList';
import { HomeworkSubmissionForm } from './HomeworkSubmissionForm';

interface HomeworkCardProps {
  cls: ClassSession;
  idx: number;
  selectedHomeworkId: string | null;
  setSelectedHomeworkId: (id: string | null) => void;
  activeHomeworkFormType: 'file' | 'quiz' | null;
  setActiveHomeworkFormType: (type: 'file' | 'quiz' | null) => void;
  answerText: string;
  setAnswerText: (text: string) => void;
  answerFile: { name: string; type: string; size: number; data: string } | null;
  setAnswerFile: (file: { name: string; type: string; size: number; data: string } | null) => void;
  answerAudio: { name: string; size: number; data: string } | null;
  setAnswerAudio: (audio: { name: string; size: number; data: string } | null) => void;
  isDragging: boolean;
  setIsDragging: (drag: boolean) => void;
  fileError: string;
  setFileError: (err: string) => void;
  submittingAnswer: boolean;
  uploadProgress: number | null;
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error';
  downloadingFileId: string | null;
  downloadProgress: number;
  handleDownloadHomework: (cls: ClassSession) => void;
  handleSelectHomeworkForSubmission: (cls: ClassSession, type: 'file' | 'quiz') => void;
  handleSubmitAnswer: (cls: ClassSession, isDraft: boolean) => void;
  handleWithdrawSubmission: (cls: ClassSession, type: 'file' | 'quiz') => void;
  handleFileChange: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const HomeworkCard: React.FC<HomeworkCardProps> = ({
  cls,
  idx,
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
  fileError,
  setFileError,
  submittingAnswer,
  uploadProgress,
  autoSaveStatus,
  downloadingFileId,
  downloadProgress,
  handleDownloadHomework,
  handleSelectHomeworkForSubmission,
  handleSubmitAnswer,
  handleWithdrawSubmission,
  handleFileChange,
  fileInputRef,
  isExpanded,
  onToggleExpand,
}) => {
  const isSelectedForSubmit = selectedHomeworkId === cls.id;
  const status = getHomeworkStatusText(cls);
  const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
  const hasFile = !!cls.homeworkFile;
  const hasFeedback = !!cls.teacherFeedback;

  const quizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
  const fileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;

  const quizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
  const fileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

  let isDone = false;
  if (hasQuiz && hasFile) isDone = quizSubmitted && fileSubmitted;
  else if (hasQuiz) isDone = quizSubmitted;
  else if (hasFile) isDone = fileSubmitted;

  let isDraft = false;
  if (hasQuiz && hasFile) isDraft = quizDraft || fileDraft;
  else if (hasQuiz) isDraft = quizDraft;
  else if (hasFile) isDraft = fileDraft;

  const isActive = !quizSubmitted && !fileSubmitted && !isDraft;

  return (
    <div id={`homework-card-${cls.id}`} className="relative group/item text-left">
      <div
        className={`relative flex flex-col w-full rounded-[28px] overflow-hidden border-2 transition-all duration-200 text-left bg-white ${
          isDone
            ? 'border-slate-200/90 border-l-8 border-l-emerald-500 shadow-[0_6px_0_0_#cbd5e1] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#cbd5e1]'
            : isDraft
            ? 'border-slate-200/90 border-l-8 border-l-amber-500 shadow-[0_6px_0_0_#fde68a] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#fde68a]'
            : 'border-slate-200/95 border-l-8 border-l-sky-500 shadow-[0_6px_0_0_#cbd5e1] hover:translate-y-[1px] hover:shadow-[0_5px_0_0_#cbd5e1]'
        }`}
      >
        <div
          onClick={onToggleExpand}
          className="p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 cursor-pointer select-none group"
        >
          <div className="flex items-start gap-4 flex-1 min-w-0 text-left">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 relative shadow-sm transition-colors duration-200 ${
                isDone
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                  : isDraft
                  ? 'border-amber-200 bg-amber-50 text-amber-600'
                  : 'border-sky-200 bg-sky-50 text-sky-600'
              }`}
            >
              {isDone ? (
                <Award className="w-7 h-7 stroke-[2]" />
              ) : isDraft ? (
                <Clock className="w-7 h-7 stroke-[2] animate-pulse" />
              ) : (
                <BookOpen className="w-7 h-7 stroke-[2]" />
              )}

              <div
                className={`absolute -bottom-1.5 px-2 py-0.5 rounded-md text-[8px] font-black uppercase text-white shadow-xs leading-none border ${
                  isDone
                    ? 'bg-emerald-500 border-emerald-600'
                    : isDraft
                    ? 'bg-amber-500 border-amber-600'
                    : 'bg-sky-500 border-sky-600'
                }`}
              >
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
                    {isExpanded ? 'Đang mở rộng' : 'Xem phản hồi ⬇'}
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
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200"
                    style={{ width: `${downloadProgress}%` }}
                  />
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

            {hasQuiz &&
              (!cls.studentQuizSubmission || cls.studentQuizSubmission.isDraft) &&
              (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectHomeworkForSubmission(cls, 'quiz');
                  }}
                  className="px-5 py-2.5 text-sm font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer border-2 bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-[0_3px_0_0_#0f766e] active:translate-y-[2px] active:shadow-none"
                >
                  <Send className="w-4 h-4" />
                  {cls.studentQuizSubmission?.isDraft ? 'Tiếp tục làm bài' : modes[cls.assessment?.mode||'practice']}
                </button>
              )}

            {hasQuiz && quizSubmitted && !isTimed(cls) && !cls.studentQuizSubmission?.isForceSubmitted && (!hasFeedback||cls.teacherFeedback?.isAutoGraded) && (!isSelectedForSubmit || activeHomeworkFormType !== 'quiz') && (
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

            {hasFile &&
              (!cls.studentSubmission || cls.studentSubmission.isDraft) &&
              (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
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

            {hasFile && fileSubmitted && !cls.studentSubmission?.isForceSubmitted && (!hasFeedback||cls.teacherFeedback?.isAutoGraded) && (!isSelectedForSubmit || activeHomeworkFormType !== 'file') && (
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
              <ChevronDown
                className={`w-4.5 h-4.5 transform transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              />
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
                        {hasRichHtmlMarkup(cls.teacherFeedback.comment) ? (
                          <div
                            className="rich-text-content"
                            dangerouslySetInnerHTML={{ __html: cls.teacherFeedback.comment }}
                          />
                        ) : (
                          <div className="whitespace-pre-wrap">"{cls.teacherFeedback.comment}"</div>
                        )}
                      </div>
                    )}

                    <div className="text-xs font-bold text-emerald-600/80 pl-2">
                      Nhận xét lúc {new Date(cls.teacherFeedback.feedbackAt || '').toLocaleString('vi-VN')}
                    </div>
                  </div>
                )}

                {cls.studentSubmission && !cls.studentSubmission.isDraft && !isSelectedForSubmit && (
                  <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-4 space-y-3 shadow-sm text-left">
                    <h5 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-sky-500" />
                      Bài làm của bạn đã nộp
                    </h5>

                    {cls.studentSubmission.text && (
                      <div className="text-sm font-medium text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed text-left">
                        {hasRichHtmlMarkup(cls.studentSubmission.text) ? (
                          <div
                            className="rich-text-content"
                            dangerouslySetInnerHTML={{ __html: cls.studentSubmission.text }}
                          />
                        ) : (
                          <div className="whitespace-pre-wrap">{cls.studentSubmission.text}</div>
                        )}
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
                        <HomeworkDetail cls={cls} kind="file">
                          {full => <audio src={full.studentSubmission?.audio?.data} controls className="w-full h-8" />}
                        </HomeworkDetail>
                      </div>
                    )}

                    <div className="text-[10px] font-bold text-slate-400">
                      Nộp lúc {new Date(cls.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                    </div>
                  </div>
                )}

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
                        <HomeworkDetail cls={cls} kind="file">
                          {full => <audio src={full.studentSubmission?.audio?.data} controls className="w-full h-8" />}
                        </HomeworkDetail>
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

                {quizSubmitted && (
                  <HomeworkDetail cls={cls} kind="quiz">
                    {full => <HomeworkQuizReviewList cls={full} />}
                  </HomeworkDetail>
                )}

                {hasQuiz && cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft && !isSelectedForSubmit && (
                  <div className="border border-amber-200 rounded-2xl bg-amber-50/25 p-5 space-y-4 shadow-xs text-left">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-3 flex-wrap gap-2 text-left">
                      <h5 className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600" />
                        Bản nháp · {modes[cls.assessment?.mode||"practice"]}
                      </h5>
                      <span className="text-[10px] font-bold text-amber-500">
                        Lưu nháp lúc {new Date(cls.studentQuizSubmission.submittedAt || '').toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-amber-700/80 leading-relaxed text-left">
                      {isTimed(cls)?'Đồng hồ vẫn chạy khi bạn rời trang.':'Bạn đã lưu tạm câu trả lời.'} Bài làm của bạn chưa được
                      gửi chính thức đến giáo viên.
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

                {isSelectedForSubmit && activeHomeworkFormType === 'file' && (
                  <HomeworkSubmissionForm
                    cls={cls}
                    setSelectedHomeworkId={setSelectedHomeworkId}
                    setActiveHomeworkFormType={setActiveHomeworkFormType}
                    answerText={answerText}
                    setAnswerText={setAnswerText}
                    answerFile={answerFile}
                    setAnswerFile={setAnswerFile}
                    answerAudio={answerAudio}
                    setAnswerAudio={setAnswerAudio}
                    isDragging={isDragging}
                    setIsDragging={setIsDragging}
                    fileError={fileError}
                    setFileError={setFileError}
                    submittingAnswer={submittingAnswer}
                    uploadProgress={uploadProgress}
                    autoSaveStatus={autoSaveStatus}
                    handleSubmitAnswer={handleSubmitAnswer}
                    handleFileChange={handleFileChange}
                    fileInputRef={fileInputRef}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
