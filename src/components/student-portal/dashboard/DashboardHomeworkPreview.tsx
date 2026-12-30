import {modes,isTimed} from '../../../lib/assessment';
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar, BookOpen, FileText, Clock, ArrowRight, Sparkles,
  Target, CheckCircle2, ChevronDown, ChevronUp, Download, Send, Play,
} from 'lucide-react';
import { ClassSession } from '../../../types';
import { HomeworkDetail } from '../HomeworkDetail';
import { quizLabel } from '../../../lib/portalHomework';
import { getHomeworkStatusText } from '../homework/homeworkStatusUtils';

interface DashboardHomeworkPreviewProps {
  partial?: boolean;
  isNationalDayTheme: boolean;
  pendingHomeworkCount: number;
  formattedDeadline: string;
  totalSessionsCount: number;
  homeworkSessions: ClassSession[];
  expandedQuizClassIds: Record<string, boolean>;
  setExpandedQuizClassIds: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setActivePortalTab: (tab: 'home' | 'booking' | 'history' | 'homework' | 'profile') => void;
  setCurrentPage: (page: number) => void;
  onDownloadHomework: (cls: ClassSession) => void;
  onStartHomework?: (cls: ClassSession, type: 'file' | 'quiz') => void;
}

const TYPE_LABEL_MAP: Record<string, string> = {
  'multiple-choice': 'Trắc nghiệm',
  'fill-blank': 'Điền từ',
  ordering: 'Sắp xếp câu',
  cloze: 'Đoạn văn điền từ',
  essay: 'Tự luận',
  audio: 'Ghi âm phát âm',
  'listen-fill': 'Nghe & Chép chính tả',
};

export const DashboardHomeworkPreview: React.FC<DashboardHomeworkPreviewProps> = ({
  partial = false,
  isNationalDayTheme,
  pendingHomeworkCount,
  formattedDeadline,
  totalSessionsCount,
  homeworkSessions,
  expandedQuizClassIds,
  setExpandedQuizClassIds,
  setActivePortalTab,
  setCurrentPage,
  onDownloadHomework,
  onStartHomework,
}) => {
  const [visible, setVisible] = React.useState(5);
  return (
  <>
    <div className="portal-homework grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4 mt-4 sm:mt-6">
      <div
        onClick={() => {
          setActivePortalTab('homework');
          setCurrentPage(1);
        }}
        className={`rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 sm:gap-4 group relative overflow-hidden ${
          isNationalDayTheme
            ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/80 border-[#ffc107]/60 border-b-[#ffc107] text-white hover:brightness-105 active:translate-y-1 active:border-b-2'
            : 'bg-white border-slate-200 border-b-slate-300 hover:border-indigo-300 hover:border-b-indigo-500 hover:shadow-md active:translate-y-1 active:border-b-2'
        }`}
      >
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div
            className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105 shrink-0 ${
              isNationalDayTheme
                ? 'bg-[#ffff00]/20 border-[#ffc107]/50 text-[#ffff00]'
                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
            }`}
          >
            <Target className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.2]" />
          </div>

          {pendingHomeworkCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-xs animate-bounce">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              <span>{pendingHomeworkCount} bài cần làm</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{partial ? 'Không có bài chờ trong phần đã tải' : 'Hoàn tất 100%'}</span>
            </span>
          )}
        </div>

        <div className="space-y-1 sm:space-y-1.5">
          <h4
            className={`text-sm sm:text-lg font-black tracking-tight transition-colors ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900 group-hover:text-indigo-600'
            }`}
          >
            Bài Tập Về Nhà
          </h4>
          <p
            className={`text-[11px] sm:text-xs font-medium leading-relaxed line-clamp-2 ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-500'
            }`}
          >
            {pendingHomeworkCount > 0
              ? 'Rèn luyện và củng cố kiến thức đã học qua các bài tập và quiz trắc nghiệm.'
              : partial ? 'Tải thêm buổi học để xem các bài tập cũ.' : 'Tuyệt vời! Bạn không còn bài tập nào còn nợ. Tiếp tục phát huy nhé!'}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold ${
              isNationalDayTheme
                ? 'bg-red-900/60 text-amber-200 border border-[#ffc107]/40'
                : pendingHomeworkCount > 0
                ? 'bg-rose-50 text-rose-700 border border-rose-100'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">{formattedDeadline}</span>
          </span>

          <span
            className={`text-[11px] sm:text-xs font-black flex items-center gap-1 group-hover:gap-2 transition-all ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-indigo-600'
            }`}
          >
            Làm bài <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </div>
      </div>

      <div
        onClick={() => {
          setActivePortalTab('history');
          setCurrentPage(1);
        }}
        className={`rounded-[20px] sm:rounded-[28px] p-3.5 sm:p-6 border-2 border-b-[5px] sm:border-b-[6px] shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 sm:gap-4 group relative overflow-hidden ${
          isNationalDayTheme
            ? 'bg-gradient-to-br from-red-950/90 via-red-900/80 to-amber-950/80 border-[#ffc107]/60 border-b-[#ffc107] text-white hover:brightness-105 active:translate-y-1 active:border-b-2'
            : 'bg-white border-slate-200 border-b-slate-300 hover:border-sky-300 hover:border-b-sky-500 hover:shadow-md active:translate-y-1 active:border-b-2'
        }`}
      >
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div
            className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105 shrink-0 ${
              isNationalDayTheme
                ? 'bg-[#ffff00]/20 border-[#ffc107]/50 text-[#ffff00]'
                : 'bg-sky-50 border-sky-100 text-sky-600'
            }`}
          >
            <BookOpen className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.2]" />
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
              isNationalDayTheme
                ? 'bg-red-900 text-amber-200 border border-[#ffc107]/40'
                : 'bg-sky-50 text-sky-700 border border-sky-200'
            }`}
          >
            <span>🚀 Đồng hành bền bỉ</span>
          </span>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <h4
            className={`text-sm sm:text-lg font-black tracking-tight transition-colors ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900 group-hover:text-sky-600'
            }`}
          >
            Hành Trình Học Tập
          </h4>

          <div className="flex items-baseline gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
            <span
              className={`text-2xl sm:text-3xl font-black tracking-tight font-display ${
                isNationalDayTheme ? 'text-white' : 'text-slate-900'
              }`}
            >
              {totalSessionsCount}
            </span>
            <span
              className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-wider ${
                isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-500'
              }`}
            >
              {partial ? 'buổi đã tải' : 'buổi học'}
            </span>
          </div>

          <p
            className={`text-[11px] sm:text-xs font-medium leading-relaxed pt-0.5 line-clamp-2 ${
              isNationalDayTheme ? 'text-amber-100/90' : 'text-slate-500'
            }`}
          >
            Ghi dấu từng cột mốc nỗ lực, nhận xét chi tiết và tiến bộ qua từng buổi học.
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">Nhật ký học</span>

          <span
            className={`text-[11px] sm:text-xs font-black flex items-center gap-1 group-hover:gap-2 transition-all ${
              isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-600'
            }`}
          >
            Xem ngay <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </div>
      </div>
    </div>

    <div className="space-y-4 mt-6">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-xl border shadow-xs ${
              isNationalDayTheme
                ? 'bg-red-900/80 border-[#ffc107]/50 text-[#ffff00]'
                : 'bg-indigo-50 border-indigo-100 text-indigo-600'
            }`}
          >
            <Target className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3
              className={`text-base sm:text-lg font-black tracking-tight ${
                isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-900'
              }`}
            >
              Nhiệm Vụ & Câu Hỏi Bài Tập
            </h3>
            <p className={`text-xs font-medium ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-500'}`}>
              Xem trực tiếp câu hỏi bài tập, đề bài và làm bài trực tuyến ngay tại đây
            </p>
          </div>
        </div>

        {pendingHomeworkCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-xs animate-bounce">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            <span>{pendingHomeworkCount} bài cần làm</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{partial ? 'Không có bài chờ trong phần đã tải' : 'Hoàn tất 100%'}</span>
          </span>
        )}
      </div>

      {homeworkSessions.length === 0 ? (
        <div
          className={`rounded-3xl p-6 sm:p-8 text-center border-2 border-dashed ${
            isNationalDayTheme
              ? 'bg-red-950/40 border-red-800/60 text-amber-100'
              : 'bg-slate-50/70 border-slate-200 text-slate-600'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <CheckCircle2 className="w-7 h-7 stroke-[2.2]" />
          </div>
          <h4 className="text-base font-black text-slate-800 mb-1">{partial ? 'Chưa có bài trong các buổi đã tải' : 'Không có bài tập nào còn tồn đọng'}</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {partial ? 'Tải thêm buổi học để xem bài tập cũ.' : 'Giáo viên sẽ cập nhật bài tập mới tại đây.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {homeworkSessions.slice(0, visible).map((cls) => {
            const status = getHomeworkStatusText(cls);
            const hasQuiz = !!cls.homeworkQuiz && cls.homeworkQuiz.length > 0;
            const hasFile = !!cls.homeworkFile;
            const hasTextHomework = !!cls.homework && cls.homework.trim().length > 0;
            const isQuestionsExpanded = expandedQuizClassIds[cls.id] || false;

            const isQuizSubmitted = !!cls.studentQuizSubmission && !cls.studentQuizSubmission.isDraft;
            const isFileSubmitted = !!cls.studentSubmission && !cls.studentSubmission.isDraft;
            const isQuizDraft = !!cls.studentQuizSubmission && cls.studentQuizSubmission.isDraft;
            const isFileDraft = !!cls.studentSubmission && cls.studentSubmission.isDraft;

            let isAllDone = false;
            if (hasQuiz && hasFile) isAllDone = isQuizSubmitted && isFileSubmitted;
            else if (hasQuiz) isAllDone = isQuizSubmitted;
            else if (hasFile) isAllDone = isFileSubmitted;

            return (
              <div
                key={cls.id}
                className={`rounded-[28px] overflow-hidden border-2 transition-all duration-200 ${
                  isAllDone
                    ? 'bg-white border-slate-200 border-l-8 border-l-emerald-500 shadow-sm'
                    : isQuizDraft || isFileDraft
                    ? 'bg-white border-slate-200 border-l-8 border-l-amber-500 shadow-sm'
                    : 'bg-white border-slate-200 border-l-8 border-l-sky-500 shadow-sm'
                }`}
              >
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider ${status.color}`}
                        >
                          {status.text}
                        </span>
                        <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(cls.date).toLocaleDateString('vi-VN')} {cls.time ? `• ${cls.time}` : ''}
                        </span>
                        {cls.type === 'exam_solve' && (
                          <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-md uppercase tracking-wider font-black">
                            Khảo Sát
                          </span>
                        )}
                      </div>

                      <h4 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                        {hasQuiz && hasFile ? '📚📁' : hasQuiz ? '📚' : '📁'} {cls.topic}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {hasQuiz && (!isQuizSubmitted || isQuizDraft) && (
                        <button
                          type="button"
                          onClick={() => onStartHomework?.(cls, 'quiz')}
                          className="px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border-2 bg-teal-500 hover:bg-teal-600 text-white border-teal-600 shadow-[0_2px_0_0_#0f766e] active:translate-y-0.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isQuizDraft ? 'Tiếp tục làm bài' : modes[cls.assessment?.mode||'practice']}</span>
                        </button>
                      )}

                      {hasFile && (!isFileSubmitted || isFileDraft) && (
                        <button
                          type="button"
                          onClick={() => {
                            onStartHomework?.(cls, 'file');
                            setActivePortalTab('homework');
                          }}
                          className="px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border-2 bg-sky-500 hover:bg-sky-600 text-white border-sky-600 shadow-[0_2px_0_0_#0369a1] active:translate-y-0.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isFileDraft ? 'Tiếp tục nộp bài' : 'Nộp bài file'}</span>
                        </button>
                      )}

                      {isAllDone && (
                        <span className="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Đã hoàn thành</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {hasTextHomework && (
                    <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs sm:text-sm text-slate-700 space-y-1">
                      <div className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                        <span>Nội dung dặn dò / Đề bài từ giáo viên:</span>
                      </div>
                      <div className="pl-1 whitespace-pre-wrap leading-relaxed font-medium">{cls.homework}</div>
                    </div>
                  )}

                  {hasFile && cls.homeworkFile && (
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-sky-50/60 border border-sky-100 gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 bg-sky-100 text-sky-600 rounded-xl shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{cls.homeworkFile.name}</p>
                          <p className="text-[10px] font-medium text-slate-400">
                            {(cls.homeworkFile.size / 1024).toFixed(1)} KB • File đề bài đính kèm
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDownloadHomework(cls)}
                        className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white hover:bg-sky-100 text-sky-700 border border-sky-200 shadow-2xs flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải đề</span>
                      </button>
                    </div>
                  )}

                  {hasQuiz && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                            <span>{quizLabel(cls)}</span>
                          </span>
                          {cls.studentQuizSubmission?.score && (
                            <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
                              Điểm: {cls.studentQuizSubmission.score}
                            </span>
                          )}
                        </div>

                        {!isTimed(cls)&&!isQuizSubmitted&&<button
                          type="button"
                          onClick={() =>
                            setExpandedQuizClassIds((prev) => ({
                              ...prev,
                              [cls.id]: !isQuestionsExpanded,
                            }))
                          }
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors cursor-pointer py-1"
                        >
                          <span>
                            {isQuestionsExpanded ? 'Thu gọn danh sách câu hỏi' : 'Xem chi tiết các câu hỏi'}
                          </span>
                          {isQuestionsExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>}
                      </div>

                      <AnimatePresence initial={false}>
                        {!isTimed(cls)&&!isQuizSubmitted&&isQuestionsExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.25, ease: 'easeInOut' }}
                            className="overflow-hidden space-y-3 pt-2"
                          >
                            <HomeworkDetail cls={cls} kind="questions">
                            {full => full.homeworkQuiz!.map((q, qIdx) => {
                              const qType = q.type || 'multiple-choice';
                              const typeLabel = TYPE_LABEL_MAP[qType] || 'Câu hỏi';

                              return (
                                <div
                                  key={q.id || qIdx}
                                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 text-left space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2">
                                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black">
                                        {qIdx + 1}
                                      </span>
                                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                        {typeLabel}
                                      </span>
                                    </div>
                                  </div>

                                  <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">
                                    {q.questionText}
                                  </p>

                                  {qType === 'multiple-choice' && Array.isArray(q.options) && q.options.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                      {q.options.map((opt, optIdx) => (
                                        <div
                                          key={optIdx}
                                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/70 text-xs font-semibold text-slate-700"
                                        >
                                          <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-black shrink-0">
                                            {String.fromCharCode(65 + optIdx)}
                                          </span>
                                          <span className="truncate">{opt}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {qType === 'ordering' && q.correctText && (
                                    <p className="text-[11px] text-slate-500 italic bg-white p-2 rounded-xl border border-slate-100">
                                      💡 Sắp xếp các từ theo đúng ngữ pháp tiếng Anh
                                    </p>
                                  )}

                                  {qType === 'fill-blank' && (
                                    <p className="text-[11px] text-slate-500 italic bg-white p-2 rounded-xl border border-slate-100">
                                      ✏️ Điền từ thích hợp vào chỗ trống trong câu
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                            </HomeworkDetail>

                            <div className="p-3 bg-gradient-to-r from-teal-50 to-indigo-50 border border-teal-200/70 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
                              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-teal-600" />
                                Giao diện làm bài sinh động phong cách Duolingo, âm thanh phản hồi và tự động chấm điểm!
                              </span>

                              <button
                                type="button"
                                onClick={() => onStartHomework?.(cls, 'quiz')}
                                className="px-5 py-2.5 text-xs font-black rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md active:scale-95 transition-all flex items-center gap-2 cursor-pointer ml-auto"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{isQuizDraft ? 'Tiếp tục làm bài quiz ngay' : 'Bắt đầu làm bài Online'}</span>
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {visible < homeworkSessions.length && (
            <button type="button" onClick={() => setVisible(n => n + 5)}
              className="w-full rounded-xl py-3 font-bold text-sm text-sky-700 bg-sky-50 hover:bg-sky-100">
              Xem thêm bài tập ({homeworkSessions.length - visible} bài còn lại)
            </button>
          )}
        </div>
      )}
    </div>
  </>
  );
};
