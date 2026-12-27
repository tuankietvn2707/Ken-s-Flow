import { needsDetail } from '../../lib/portalHomework';
import React from 'react';
import { motion } from 'motion/react';
import { FileText } from 'lucide-react';
import { ClassSession } from '../../types';
import { getHomeworkStatusText } from './homework/homeworkStatusUtils';
import { HomeworkCard } from './homework/HomeworkCard';

export { getHomeworkStatusText };

interface HomeworkTabProps {
  partial?: boolean;
  homeworkSessions: ClassSession[];
  paginatedHomework: ClassSession[];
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

export const HomeworkTab: React.FC<HomeworkTabProps> = ({
  partial = false,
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
  expandedHomeworkIds,
  setExpandedHomeworkIds,
  isNationalDayTheme = false,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 text-left relative"
    >
      {homeworkSessions.length === 0 ? (
        <div
          className={
            isNationalDayTheme
              ? 'bg-gradient-to-br from-red-950/90 via-red-900/90 to-amber-950/90 rounded-3xl p-12 text-center border-2 border-[#ffc107]/60 shadow-xl text-white'
              : 'bg-white rounded-3xl p-12 text-center border-2 border-slate-200 shadow-[0_6px_0_0_#cbd5e1]'
          }
        >
          <FileText className={`w-16 h-16 mx-auto mb-4 ${isNationalDayTheme ? 'text-[#ffff00]/60' : 'text-slate-200'}`} />
          <h3 className={`text-lg font-black mb-1 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-700'}`}>
            {partial ? 'Chưa có bài tập trong các buổi đã tải' : 'Chưa có bài tập nào'}
          </h3>
          <p className={`text-sm font-medium max-w-sm mx-auto ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-400'}`}>
            {partial ? 'Tải thêm buổi cũ để xem các bài trước.' : 'Hiện tại bạn không có bài tập về nhà nào cần hoàn thành.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div
            className={
              isNationalDayTheme
                ? 'flex items-center justify-between gap-4 bg-red-950/90 p-3 rounded-2xl border border-[#ffc107]/50 shadow-md text-white flex-wrap'
                : 'flex items-center justify-between gap-4 bg-white/80 p-3 rounded-2xl border border-slate-200/60 shadow-xs flex-wrap'
            }
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-md ${
                  isNationalDayTheme
                    ? 'bg-red-900 text-[#ffff00] border border-[#ffc107]/40'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                Hiển thị
              </span>
              <h3 className={`text-sm font-black ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-slate-800'}`}>
                Bài tập về nhà
              </h3>
            </div>
          </div>

          <div className="space-y-6">
            {paginatedHomework.map((cls, idx) => {
              const hasFeedback = !!cls.teacherFeedback;
              const isExpanded =
                expandedHomeworkIds[cls.id] !== undefined ? expandedHomeworkIds[cls.id] : !hasFeedback && !needsDetail(cls, 'quiz') && !needsDetail(cls, 'file');

              return (
                <HomeworkCard
                  key={cls.id}
                  cls={cls}
                  idx={idx}
                  selectedHomeworkId={selectedHomeworkId}
                  setSelectedHomeworkId={setSelectedHomeworkId}
                  activeHomeworkFormType={activeHomeworkFormType}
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
                  downloadingFileId={downloadingFileId}
                  downloadProgress={downloadProgress}
                  handleDownloadHomework={handleDownloadHomework}
                  handleSelectHomeworkForSubmission={handleSelectHomeworkForSubmission}
                  handleSubmitAnswer={handleSubmitAnswer}
                  handleWithdrawSubmission={handleWithdrawSubmission}
                  handleFileChange={handleFileChange}
                  fileInputRef={fileInputRef}
                  isExpanded={isExpanded}
                  onToggleExpand={() =>
                    setExpandedHomeworkIds((prev) => ({
                      ...prev,
                      [cls.id]: !isExpanded,
                    }))
                  }
                />
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
};
