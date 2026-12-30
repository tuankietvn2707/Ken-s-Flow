import type {Assessment} from '../../types';
import {defaultAssessment,modes} from '../../lib/assessment';
import React from 'react';
import { ClassSession, QuizQuestion } from '../../types';
import {
  Calendar,
  AlertCircle,
  FileText,
  Send,
  Download,
  Pencil,
  Trash2,
  X,
  Archive,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatFileSize, calculateQuizSize } from '../../lib/utils';
import { downloadUnifiedFile } from '../../lib/fileReader';
import { Button } from '../ui/Button';
import RichTextEditor from '../ui/RichTextEditor';
import { auth, db } from '../../firebase';
import { soundEffects } from '../../utils/soundEffects';
import { exportHomeworkPackage } from '../../utils/homeworkArchiveUtils';
import { HomeworkQuizBuilder } from './HomeworkQuizBuilder';
import { HomeworkSubmissionViewer } from './HomeworkSubmissionViewer';

interface HomeworkDetailPanelProps {
  selectedClass: ClassSession | undefined;
  studentName: string;
  isEditing: boolean;
  setIsEditing: (v: boolean) => void;
  showDeleteConfirm: boolean;
  setShowDeleteConfirm: (v: boolean) => void;
  editTopic: string;
  setEditTopic: (v: string) => void;
  editFileError: string;
  assessment?:Assessment;
  setAssessment?:React.Dispatch<React.SetStateAction<Assessment>>;
  quizQuestions: QuizQuestion[];
  setQuizQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
  quizGenFile: { name: string; data: string; type: string } | null;
  setQuizGenFile: React.Dispatch<React.SetStateAction<{ name: string; data: string; type: string } | null>>;
  quizGenFileInputRef: React.RefObject<HTMLInputElement | null>;
  quizQuestionCount: number;
  setQuizQuestionCount: React.Dispatch<React.SetStateAction<number>>;
  quizSourceText: string;
  setQuizSourceText: React.Dispatch<React.SetStateAction<string>>;
  isGeneratingQuiz: boolean;
  onGenerateQuiz: () => void;
  submitting: boolean;
  downloadingFileId: string | null;
  setDownloadingFileId: React.Dispatch<React.SetStateAction<string | null>>;
  downloadProgress: number;
  setDownloadProgress: React.Dispatch<React.SetStateAction<number>>;
  essayGrades: { [qId: string]: { isCorrect: boolean; isCorrectPlus?: boolean; rubric?:number[]; comment?: string } };
  onUpdateEssayGrade: (qId: string, isCorrect: boolean, isCorrectPlus?: boolean, questionComment?: string,rubric?:number[]) => void;
  onForceSubmit: (cls: ClassSession) => Promise<void>;
  onReturnSubmission: (cls: ClassSession) => Promise<void>;
  onStartEdit: () => void;
  onSaveEdit: () => Promise<void>;
  onDeleteHomework: () => Promise<void>;
  onArchiveClass: (cls: ClassSession) => Promise<void>;
  comment: string;
  setComment: (v: string) => void;
  grade: string;
  setGrade: (v: string) => void;
  onSaveFeedback: (cls: ClassSession) => Promise<void>;
}

export const HomeworkDetailPanel: React.FC<HomeworkDetailPanelProps> = ({
  selectedClass,
  studentName,
  isEditing,
  setIsEditing,
  showDeleteConfirm,
  setShowDeleteConfirm,
  editTopic,
  setEditTopic,
  editFileError,
  assessment=defaultAssessment(),setAssessment,
  quizQuestions,
  setQuizQuestions,
  quizGenFile,
  setQuizGenFile,
  quizGenFileInputRef,
  quizQuestionCount,
  setQuizQuestionCount,
  quizSourceText,
  setQuizSourceText,
  isGeneratingQuiz,
  onGenerateQuiz,
  submitting,
  downloadingFileId,
  setDownloadingFileId,
  downloadProgress,
  setDownloadProgress,
  essayGrades,
  onUpdateEssayGrade,
  onForceSubmit,
  onReturnSubmission,
  onStartEdit,
  onSaveEdit,
  onDeleteHomework,
  onArchiveClass,
  comment,
  setComment,
  grade,
  setGrade,
  onSaveFeedback,
}) => {
  if (!selectedClass) {
    return (
      <div className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-12 text-center text-slate-400 relative overflow-hidden">
        <div className="bg-noise rounded-[32px]" />
        <div className="relative z-10">
          <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa chọn bài tập</h3>
          <p className="text-sm font-medium text-slate-400 max-w-sm mx-auto">
            Hãy chọn một bài tập từ danh sách bên trái để xem câu trả lời và chấm điểm cho học sinh.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      key={selectedClass.id}
      className="bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-[32px] p-5 sm:p-6 space-y-6 relative overflow-hidden"
    >
      <div className="bg-noise rounded-[32px]" />
      <div className="relative z-10 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-100 pb-5">
          <div>
            <span className="text-xs font-black text-sky-600 uppercase tracking-widest">Chi tiết bài tập</span>
            <h3 className="text-xl font-extrabold text-slate-800 mt-0.5">{studentName}</h3>
            <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              Buổi học: {new Date(selectedClass.date).toLocaleDateString('vi-VN')} Chủ đề: "{selectedClass.topic}"
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {selectedClass.homeworkFile && (
              <button
                type="button"
                disabled={downloadingFileId !== null}
                onClick={async () => {
                  if (!selectedClass.homeworkFile) return;
                  const tutorId = auth.currentUser?.uid;
                  if (!tutorId) {
                    toast.error('Không tìm thấy thông tin gia sư.');
                    return;
                  }
                  setDownloadingFileId('homework_file');
                  setDownloadProgress(0);
                  const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');

                  try {
                    const result = await downloadUnifiedFile(
                      db,
                      tutorId,
                      selectedClass.id,
                      selectedClass.homeworkFile,
                      'chunks',
                      (percent) => {
                        setDownloadProgress(percent);
                        toast.loading(`Đang tải tệp về: ${percent}%`, { id: toastId });
                      }
                    );

                    toast.dismiss(toastId);
                    if (result.success) {
                      toast.success('Tải tệp xuống thành công!');
                      if (result.warning) console.warn('[UnifiedFileReader]', result.warning);
                    } else {
                      toast.error(result.error?.message || 'Lỗi khi tải tệp.');
                    }
                  } catch (error) {
                    console.error('Error downloading file via UnifiedFileReader:', error);
                    toast.dismiss(toastId);
                    toast.error('Lỗi khi tải tệp.');
                  } finally {
                    setTimeout(() => {
                      setDownloadingFileId(null);
                      setDownloadProgress(0);
                    }, 500);
                  }
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer relative overflow-hidden ${
                  downloadingFileId === 'homework_file'
                    ? 'text-sky-800 bg-sky-100 border border-sky-200 pointer-events-none'
                    : 'text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100'
                }`}
              >
                {downloadingFileId === 'homework_file' && (
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-200/50 transition-all duration-200"
                    style={{ width: `${downloadProgress}%` }}
                  />
                )}
                <span className="relative flex items-center gap-1.5">
                  {downloadingFileId === 'homework_file' ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-sky-700 border-t-transparent rounded-full animate-spin shrink-0" />
                      Đang tải ({downloadProgress}%)
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" /> Đề bài gốc
                    </>
                  )}
                </span>
              </button>
            )}

            {!isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => exportHomeworkPackage(selectedClass, studentName)}
                  className="px-3.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/65 border border-sky-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Xuất file bài tập (.json) để lưu trữ hoặc dùng lại"
                >
                  <Download className="w-3.5 h-3.5" /> Xuất file (.json)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    soundEffects.playClick();
                    await onArchiveClass(selectedClass);
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100/65 border border-amber-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Chuyển bài tập này vào Kho lưu trữ"
                >
                  <Archive className="w-3.5 h-3.5" /> Lưu trữ
                </button>
                <button
                  type="button"
                  onClick={onStartEdit}
                  className="px-3.5 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100/65 border border-amber-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Sửa
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-3.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100/65 border border-rose-100 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Xoá
                </button>
              </>
            )}
          </div>
        </div>

        {showDeleteConfirm && (
          <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-rose-900">Xác nhận xoá bài tập này?</p>
                <p className="text-xs font-medium text-rose-700">
                  Thao tác này sẽ xoá đề bài và các bài nộp liên quan của học sinh.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={onDeleteHomework}
                disabled={submitting}
                className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-all flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> {submitting ? 'Đang xoá...' : 'Xoá ngay'}
              </button>
            </div>
          </div>
        )}

        {isEditing ? (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Chỉnh sửa bài tập</h4>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Chủ đề bài học (Tên bài tập)</label>
                <input
                  type="text"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all"
                  placeholder="Nhập tên bài tập hoặc chủ đề..."
                />
              </div>

              <HomeworkQuizBuilder assessment={assessment} setAssessment={setAssessment}
                quizQuestions={quizQuestions}
                setQuizQuestions={setQuizQuestions}
                quizGenFile={quizGenFile}
                setQuizGenFile={setQuizGenFile}
                quizGenFileInputRef={quizGenFileInputRef}
                quizQuestionCount={quizQuestionCount}
                setQuizQuestionCount={setQuizQuestionCount}
                quizSourceText={quizSourceText}
                setQuizSourceText={setQuizSourceText}
                isGeneratingQuiz={isGeneratingQuiz}
                onGenerateQuiz={onGenerateQuiz}
                topicValue={editTopic}
                maxScrollHeight="max-h-[450px]"
              />

              {editFileError && (
                <p className="text-xs font-bold text-rose-500 mt-1 flex items-center gap-1 animate-pulse">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {editFileError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer border-none bg-transparent"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={onSaveEdit}
                disabled={submitting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 transition-all flex items-center gap-1 cursor-pointer border-none"
              >
                {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {selectedClass.homeworkFile && (
              <div>
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Đề bài đã giao:</h4>
                <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700">{selectedClass.homeworkFile.name}</span>
                      <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                        Dung lượng: {formatFileSize(selectedClass.homeworkFile.size, selectedClass.homeworkFile.data)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedClass.homeworkQuiz && selectedClass.homeworkQuiz.length > 0 && (
              <div>
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                  {modes[selectedClass.assessment?.mode||"practice"]} ({selectedClass.homeworkQuiz.length} câu -{' '}
                  {formatFileSize(calculateQuizSize(selectedClass.homeworkQuiz))}):
                </h4>
                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                  {selectedClass.homeworkQuiz.map((q, qIndex) => {
                    const qType = q.type || 'multiple-choice';
                    return (
                      <div key={q.id} className="bg-slate-50/50 rounded-xl p-3 border border-slate-100 space-y-1">
                        <p className="text-xs font-bold text-slate-700">
                          Câu {qIndex + 1}: {q.questionText}
                        </p>

                        {qType === 'multiple-choice' && (
                          <div className="grid grid-cols-2 gap-2 mt-1">
                            {(q.options || []).map((opt, oIndex) => (
                              <div
                                key={oIndex}
                                className={`text-[10px] px-2 py-1 rounded border ${
                                  q.correctOptionIndex === oIndex
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'
                                    : 'bg-white text-slate-500 border-slate-100'
                                }`}
                              >
                                {String.fromCharCode(65 + oIndex)}. {opt} {q.correctOptionIndex === oIndex && '✓'}
                              </div>
                            ))}
                          </div>
                        )}

                        {(qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') && (
                          <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded w-fit font-bold mt-1">
                            Đáp án chính xác: "{q.correctText || ''}"
                          </div>
                        )}

                        {qType === 'cloze' && (
                          <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded w-fit font-bold mt-1">
                            Đáp án điền khuyết:{' '}
                            {(q.clozeAnswers || []).map((ans, idx) => `[${idx + 1}] ${ans}`).join(', ')}
                          </div>
                        )}

                        {qType === 'essay' && (
                          <div className="text-[10px] text-sky-800 bg-sky-50 border border-sky-100 px-2 py-1 rounded w-fit font-bold mt-1">
                            Câu hỏi tự luận (Học sinh trả lời bằng văn bản)
                          </div>
                        )}

                        {qType === 'audio' && (
                          <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-100 px-2 py-1 rounded w-fit font-bold mt-1">
                            Câu hỏi ghi âm nói (Học sinh thu âm trực tiếp)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <HomeworkSubmissionViewer
              selectedClass={selectedClass}
              submitting={submitting}
              downloadingFileId={downloadingFileId}
              setDownloadingFileId={setDownloadingFileId}
              downloadProgress={downloadProgress}
              setDownloadProgress={setDownloadProgress}
              essayGrades={essayGrades}
              onUpdateEssayGrade={onUpdateEssayGrade}
              onForceSubmit={onForceSubmit}
              onReturnSubmission={onReturnSubmission}
            />

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">
                Đánh giá & Phản hồi của Giáo viên:
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">
                    Nhận xét chi tiết (Hỗ trợ xuống dòng, in đậm, nghiêng, cỡ chữ,...)
                  </label>
                  <RichTextEditor
                    value={comment}
                    onChange={setComment}
                    placeholder="Viết nhận xét, hướng dẫn hoặc lời khuyên cho học sinh..."
                    minHeight="110px"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Điểm / Đánh giá</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: 9/10, A+"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-400 transition-all text-center"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  onClick={() => onSaveFeedback(selectedClass)}
                  disabled={submitting}
                  className="rounded-xl px-5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  {selectedClass.teacherFeedback ? 'Cập nhật đánh giá' : 'Gửi đánh giá cho học sinh'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
