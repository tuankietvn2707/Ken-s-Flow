import React from 'react';
import { ClassSession } from '../../types';
import {
  Clock,
  Send,
  Paperclip,
  Mic,
  Download,
  RotateCcw,
  Check,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { downloadBase64File, formatFileSize } from '../../lib/utils';
import { downloadUnifiedFile } from '../../lib/fileReader';
import RichTextEditor from '../ui/RichTextEditor';
import { auth, db } from '../../firebase';
import { normalizeHomeworkText } from './homeworkQuizUtils';
import { getAudioPlaybackSrc } from '../../utils/audioUtils';

interface HomeworkSubmissionViewerProps {
  selectedClass: ClassSession;
  submitting: boolean;
  downloadingFileId: string | null;
  setDownloadingFileId: React.Dispatch<React.SetStateAction<string | null>>;
  downloadProgress: number;
  setDownloadProgress: React.Dispatch<React.SetStateAction<number>>;
  essayGrades: { [qId: string]: { isCorrect: boolean; isCorrectPlus?: boolean; comment?: string } };
  onUpdateEssayGrade: (qId: string, isCorrect: boolean, isCorrectPlus?: boolean, questionComment?: string) => void;
  onForceSubmit: (cls: ClassSession) => void;
  onReturnSubmission: (cls: ClassSession) => void;
}

export const HomeworkSubmissionViewer: React.FC<HomeworkSubmissionViewerProps> = ({
  selectedClass,
  submitting,
  downloadingFileId,
  setDownloadingFileId,
  downloadProgress,
  setDownloadProgress,
  essayGrades,
  onUpdateEssayGrade,
  onForceSubmit,
  onReturnSubmission,
}) => {
  return (
    <div>
      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Bài nộp của học sinh:</h4>

      {/* Display standard file submission */}
      {selectedClass.homeworkFile && (
        selectedClass.studentSubmission ? (
          selectedClass.studentSubmission.isDraft ? (
            <div className="space-y-4">
              <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-2.5">
                  <p className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                    Học sinh đang lưu bản nháp (Chưa nộp chính thức)
                  </p>
                  <button
                    type="button"
                    onClick={() => onForceSubmit(selectedClass)}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border-none"
                  >
                    <Send className="w-3.5 h-3.5" /> Bắt buộc nộp bài
                  </button>
                </div>

                {selectedClass.studentSubmission.text && (
                  <div className="bg-white rounded-xl p-3 border border-amber-100 space-y-1">
                    <p className="text-[10px] font-black text-slate-400">Nội dung câu trả lời nháp:</p>
                    <div className="text-sm font-medium text-slate-600 leading-relaxed">
                      {(() => {
                        const htmlStr = String(selectedClass.studentSubmission.text);
                        const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                        if (hasHTML) {
                          return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                        }
                        return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                      })()}
                    </div>
                  </div>
                )}

                {selectedClass.studentSubmission.file && (
                  <div className="bg-white rounded-xl p-3 border border-amber-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-amber-600" />
                      <div>
                        <p className="text-xs font-bold text-slate-700">{selectedClass.studentSubmission.file.name}</p>
                        <p className="text-[9px] font-semibold text-slate-400">{formatFileSize(selectedClass.studentSubmission.file.size, selectedClass.studentSubmission.file.data)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedClass.studentSubmission?.file) {
                          const uid = auth.currentUser?.uid;
                          if (uid) void downloadUnifiedFile(db,uid,selectedClass.id,selectedClass.studentSubmission.file,'studentChunks')
                            .then(result => { if (!result.success) toast.error(result.error?.message || 'Không tải được tệp.'); });
                        }
                      }}
                      className="px-2.5 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold border border-amber-100 hover:bg-amber-100/50 cursor-pointer border-solid"
                    >
                      Tải file nháp
                    </button>
                  </div>
                )}

                {selectedClass.studentSubmission.audio && (
                  <div className="bg-white rounded-xl p-3 border border-amber-100 space-y-2">
                    <div className="flex items-center gap-2">
                      <Mic className="w-4 h-4 text-amber-600" />
                      <p className="text-xs font-bold text-slate-700">File ghi âm lời giải đính kèm (Nháp)</p>
                    </div>
                    <audio src={selectedClass.studentSubmission.audio.data} controls className="w-full h-8" />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {selectedClass.studentSubmission.text && (
                <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 space-y-1">
                  <p className="text-xs font-bold text-slate-400">Câu trả lời / Trình bày bài làm:</p>
                  <div className="text-sm font-medium text-slate-700 leading-relaxed">
                    {(() => {
                      const htmlStr = String(selectedClass.studentSubmission.text);
                      const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                      if (hasHTML) {
                        return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                      }
                      return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                    })()}
                  </div>
                </div>
              )}

              {selectedClass.studentSubmission.file && (
                <div className="bg-emerald-50/30 rounded-2xl p-4 border border-emerald-100/60 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                      <Paperclip className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{selectedClass.studentSubmission.file.name}</p>
                      <p className="text-[10px] font-semibold text-slate-400/90 mt-0.5">
                        Dung lượng: {formatFileSize(selectedClass.studentSubmission.file.size, selectedClass.studentSubmission.file.data)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingFileId !== null}
                    onClick={async () => {
                      if (selectedClass.studentSubmission?.file) {
                        const tutorId = auth.currentUser?.uid;
                        if (!tutorId) {
                          toast.error('Không tìm thấy thông tin gia sư.');
                          return;
                        }
                        setDownloadingFileId('student_file');
                        setDownloadProgress(0);
                        const toastId = toast.loading('Đang chuẩn bị tải tệp về: 0%');

                        try {
                          const result = await downloadUnifiedFile(
                            db,
                            tutorId,
                            selectedClass.id,
                            selectedClass.studentSubmission.file,
                            'studentChunks',
                            (percent) => {
                              setDownloadProgress(percent);
                              toast.loading(`Đang tải tệp về: ${percent}%`, { id: toastId });
                            }
                          );

                          toast.dismiss(toastId);
                          if (result.success) {
                            if (result.warning) {
                              toast.success('Tải bài nộp thành công!');
                              console.warn('[UnifiedFileReader]', result.warning);
                            } else {
                              toast.success('Tải bài nộp thành công!');
                            }
                          } else {
                            toast.error(result.error?.message || 'Lỗi khi tải bài nộp.');
                          }
                        } catch (error) {
                          console.error("Error downloading student submission via UnifiedFileReader:", error);
                          toast.dismiss(toastId);
                          toast.error('Lỗi khi tải bài nộp.');
                        } finally {
                          setTimeout(() => {
                            setDownloadingFileId(null);
                            setDownloadProgress(0);
                          }, 500);
                        }
                      }
                    }}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer relative overflow-hidden ${
                      downloadingFileId === 'student_file'
                        ? 'text-emerald-800 bg-emerald-100 border border-emerald-200 pointer-events-none'
                        : 'text-emerald-700 bg-white border border-emerald-100 hover:bg-emerald-50/50'
                    }`}
                  >
                    {downloadingFileId === 'student_file' && (
                      <div className="absolute inset-y-0 left-0 bg-emerald-200/50 transition-all duration-200" style={{ width: `${downloadProgress}%` }} />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      {downloadingFileId === 'student_file' ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin shrink-0" />
                          Đang tải ({downloadProgress}%)
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" /> Tải bài nộp
                        </>
                      )}
                    </span>
                  </button>
                </div>
              )}

              {selectedClass.studentSubmission.audio && (
                <div className="bg-emerald-50/30 rounded-2xl p-4 border border-emerald-100/60 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 shadow-sm">
                      <Mic className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">File ghi âm lời giải của học sinh</p>
                      <p className="text-[10px] font-semibold text-slate-400/90 mt-0.5">
                        Dung lượng: {formatFileSize(selectedClass.studentSubmission.audio.size, selectedClass.studentSubmission.audio.data)}
                      </p>
                    </div>
                  </div>
                  <audio src={selectedClass.studentSubmission.audio.data} controls className="w-full h-8" />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4">
                <div className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Đã nộp lúc {new Date(selectedClass.studentSubmission.submittedAt || '').toLocaleString('vi-VN')}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => onReturnSubmission(selectedClass)}
                  className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors border border-amber-200 shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Trả lại bài làm
                </button>
              </div>
            </div>
          )
        ) : (
          <div className="bg-slate-50/30 border border-slate-100 rounded-2xl p-8 text-center text-slate-400">
            <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold">Học sinh chưa gửi bài làm cho bài tập này.</p>
          </div>
        )
      )}

      {/* Display multiple-choice submission feedback */}
      {selectedClass.homeworkQuiz && selectedClass.homeworkQuiz.length > 0 && (
        selectedClass.studentQuizSubmission ? (
          selectedClass.studentQuizSubmission.isDraft ? (
            <div className="space-y-4">
              <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-2.5">
                  <p className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                    Học sinh đang lưu bản nháp trắc nghiệm trực tuyến
                  </p>
                  <button
                    type="button"
                    onClick={() => onForceSubmit(selectedClass)}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border-none"
                  >
                    <Send className="w-3.5 h-3.5" /> Bắt buộc nộp bài
                  </button>
                </div>
                <p className="text-xs font-medium text-amber-900/80">
                  Đã lưu {Object.keys(selectedClass.studentQuizSubmission.answers || {}).length} câu trả lời nháp. Bạn có thể xem trước nội dung nháp bên dưới và yêu cầu nộp bài nếu cần.
                </p>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {selectedClass.homeworkQuiz.map((q, qIndex) => {
                  const qType = q.type || 'multiple-choice';
                  const studentAnswer = selectedClass.studentQuizSubmission?.answers?.[q.id];
                  const hasAnswered = studentAnswer !== undefined && studentAnswer !== '';

                  return (
                    <div key={q.id} className="p-3 rounded-xl border border-slate-100 bg-white text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="font-bold text-slate-800">
                          Câu {qIndex + 1}: {q.questionText}
                        </p>
                        {hasAnswered ? (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Đã chọn nháp</span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">Chưa chọn</span>
                        )}
                      </div>
                      {qType === 'multiple-choice' ? (
                        <div className="grid grid-cols-2 gap-2">
                          {(q.options || []).map((opt, oIndex) => {
                            const label = String.fromCharCode(65 + oIndex);
                            const isSelected = studentAnswer === oIndex;
                            return (
                              <div key={oIndex} className={`px-2 py-1 rounded border ${isSelected ? 'border-amber-400 bg-amber-50/30 font-bold text-amber-950' : 'border-slate-100 text-slate-500'} flex items-center gap-1.5`}>
                                <span className={`w-4 h-4 flex items-center justify-center text-[9px] font-black rounded ${isSelected ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                  {label}
                                </span>
                                <span className="truncate">{opt}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') ? (
                        <div className="p-2 rounded-lg bg-amber-50/20 border border-amber-100 font-bold text-amber-950">
                          Đáp án nháp: "{studentAnswer || ''}"
                        </div>
                      ) : qType === 'audio' ? (
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-600">
                          {studentAnswer ? (
                            <audio src={String(studentAnswer)} controls className="w-full h-8" />
                          ) : (
                            <span className="italic text-slate-400">(Chưa có file ghi âm nháp)</span>
                          )}
                        </div>
                      ) : (
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-600 whitespace-pre-wrap font-medium">
                          {studentAnswer || '(Chưa điền câu trả lời)'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-emerald-50/20 border border-emerald-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Đã hoàn thành bài làm trực tuyến!
                  </p>
                  <div className="space-y-1 mt-1">
                    <p className="text-xs font-semibold text-emerald-600/80">
                      Kết quả tự động (Trắc nghiệm & Điền từ): <span className="font-extrabold text-base text-emerald-700 bg-emerald-100/50 px-1.5 py-0.5 rounded">{selectedClass.studentQuizSubmission.score}</span>
                    </p>
                    {selectedClass.homeworkQuiz.some(q => q.type === 'essay' || q.type === 'audio') && (
                      <p className="text-[11px] font-bold text-sky-700 flex items-center gap-1 bg-sky-50 border border-sky-100 px-2 py-1 rounded-lg w-fit mt-1.5 shadow-sm">
                        <AlertCircle className="w-3.5 h-3.5 text-sky-500" />
                        Có câu hỏi tự luận hoặc ghi âm cần bạn chấm điểm trực tiếp ở phía dưới.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="text-[10px] font-bold text-slate-400">
                    Nộp lúc: {new Date(selectedClass.studentQuizSubmission.submittedAt).toLocaleString('vi-VN')}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => onReturnSubmission(selectedClass)}
                    className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors border border-amber-200 shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Trả lại bài làm
                  </button>
                </div>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {selectedClass.homeworkQuiz.map((q, qIndex) => {
                  const qType = q.type || 'multiple-choice';
                  const studentAnswer = selectedClass.studentQuizSubmission?.answers?.[q.id];

                  if (qType === 'multiple-choice') {
                    const isCorrect = studentAnswer === q.correctOptionIndex;
                    return (
                      <div key={q.id} className={`p-3 rounded-xl border text-xs ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                        <p className="font-bold text-slate-800">
                          Câu {qIndex + 1}: {q.questionText}
                        </p>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          {(q.options || []).map((opt, oIndex) => {
                            const label = String.fromCharCode(65 + oIndex);
                            const isSelected = studentAnswer === oIndex;
                            const isCorrectOpt = q.correctOptionIndex === oIndex;

                            let optStyle = 'border-slate-100 bg-white text-slate-700';
                            if (isSelected) {
                              optStyle = isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold' : 'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                            } else if (isCorrectOpt) {
                              optStyle = 'border-emerald-400 bg-emerald-50/50 text-emerald-800 font-semibold';
                            }

                            return (
                              <div key={oIndex} className={`px-2 py-1 rounded border ${optStyle} flex items-center gap-1.5`}>
                                <span className={`w-4 h-4 flex items-center justify-center text-[9px] font-black rounded ${
                                  isSelected
                                    ? (isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')
                                    : (isCorrectOpt ? 'bg-emerald-500/80 text-white' : 'bg-slate-200 text-slate-500')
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
                  } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
                    const isCorrect = normalizeHomeworkText(String(studentAnswer || '')) === normalizeHomeworkText(String(q.correctText || ''));
                    const typeLabel = qType === 'ordering' ? 'Sắp xếp câu' : (qType === 'listen-fill' ? 'Nghe & Chép' : 'Điền từ');
                    return (
                      <div key={q.id} className={`p-3 rounded-xl border text-xs ${isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'}`}>
                        <p className="font-bold text-slate-800 mb-1.5">
                          Câu {qIndex + 1} ({typeLabel}): {q.questionText}
                        </p>
                        {qType === 'listen-fill' && q.audioData && !q.audioData.startsWith('tts_vault:') && (
                          <div className="mb-2">
                            <audio src={getAudioPlaybackSrc(q.audioData)} controls className="w-full h-8" />
                          </div>
                        )}
                        <div className="space-y-1 text-[11px]">
                          <div className={`p-2 rounded-lg border ${isCorrect ? 'bg-emerald-500/5 border-emerald-100 text-emerald-950 font-bold' : 'bg-rose-500/5 border-rose-100 text-rose-950 font-bold'}`}>
                            Học sinh trả lời: "{studentAnswer || ''}" {isCorrect ? '✓' : '✗'}
                          </div>
                          {!isCorrect && (
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold">
                              Đáp án đúng: "{q.correctText || ''}"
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
                      <div key={q.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/10 text-xs space-y-2">
                        <p className="font-bold text-slate-800">
                          Câu {qIndex + 1} (Điền khuyết):
                        </p>
                        <div className="text-xs font-semibold text-slate-700 leading-loose whitespace-pre-wrap bg-white border border-slate-100 p-3 rounded-xl">
                          {parts.map((part, partIdx) => {
                            const match = part.match(/^\[(\d+)\]$/);
                            if (match) {
                              const blankNum = parseInt(match[1]);
                              const blankIdx = blankNum - 1;
                              const studentWord = answersObj[blankIdx] || '';
                              const correctWord = correctAnswers[blankIdx] || '';
                              const isCorrect = normalizeHomeworkText(studentWord) === normalizeHomeworkText(correctWord);

                              return (
                                <span key={partIdx} className={`inline-block mx-1 my-0.5 px-2 py-0.5 rounded border transition-all align-middle font-bold ${
                                  isCorrect
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border-rose-200'
                                }`}>
                                  <span className="text-[9px] text-slate-400 mr-1">[{blankNum}]</span>
                                  {studentWord || '...'}
                                  {isCorrect ? (
                                    <span className="ml-1 text-emerald-600">✓</span>
                                  ) : (
                                    <span className="ml-1 text-rose-600">✗ (Đúng: {correctWord})</span>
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
                    const gradeInfo = essayGrades[q.id];
                    const hasStatus = gradeInfo !== undefined;
                    const isCorrect = gradeInfo?.isCorrect;
                    const isCorrectPlus = gradeInfo?.isCorrectPlus;
                    const essayComment = gradeInfo?.comment || '';

                    return (
                      <div key={q.id} className={`p-4 rounded-2xl border transition-all duration-300 ${
                        hasStatus
                          ? (isCorrect
                              ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200 shadow-xs' : 'bg-emerald-50/10 border-emerald-200 shadow-xs')
                              : 'bg-rose-50/10 border-rose-200 shadow-xs')
                          : 'bg-sky-50/5 border-sky-100'
                      } space-y-3`}>
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-500 text-xs uppercase tracking-wider">
                              Câu {qIndex + 1} (Ghi âm Speaking Part 2):
                            </span>

                            {hasStatus ? (
                              isCorrect ? (
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${isCorrectPlus ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {isCorrectPlus ? 'Đúng + ⚠' : 'Đúng ✓'}
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                  Sai ✗
                                </span>
                              )
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                                Chưa chấm
                              </span>
                            )}
                          </div>

                          <div className="font-bold text-slate-800 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                            {q.questionText}
                          </div>
                        </div>

                        <div className="p-3 bg-white rounded-xl border border-slate-100 text-slate-700 text-xs sm:text-sm flex flex-col gap-3 shadow-xs">
                          <div className="flex flex-col gap-1.5">
                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-wider">Bản ghi âm bài nói của học sinh:</p>
                            {studentAnswer ? (
                              <audio src={String(studentAnswer)} controls className="w-full h-8" />
                            ) : (
                              <span className="text-slate-400 italic">Học sinh chưa ghi âm câu trả lời.</span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                          <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest self-center">
                            Chấm điểm câu này:
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, true, false)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && isCorrect && !isCorrectPlus
                                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" /> Đúng
                            </button>

                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, true, true)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && isCorrect && isCorrectPlus
                                  ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" /> Đúng +
                            </button>

                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, false, false)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && !isCorrect
                                  ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                              }`}
                            >
                              <X className="w-3.5 h-3.5" /> Sai & Thêm nhận xét
                            </button>
                          </div>
                        </div>

                        {hasStatus && (!isCorrect || isCorrectPlus) && (
                          <motion.div
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-1.5 pt-1"
                          >
                            <label className={`text-[10px] font-black uppercase tracking-wider ${isCorrectPlus ? 'text-amber-500' : 'text-slate-400'}`}>
                              Nhận xét / Gợi ý sửa lỗi câu này:
                            </label>
                            <RichTextEditor
                              fontCompact
                              placeholder={isCorrectPlus ? "Ví dụ: Đúng nhưng phát âm chưa chuẩn..." : "Ví dụ: Sai phát âm từ khóa, ngắt nghỉ chưa tự nhiên..."}
                              value={essayComment}
                              onChange={val => onUpdateEssayGrade(q.id, isCorrect, !!isCorrectPlus, val)}
                              className={`w-full ${isCorrectPlus ? 'border-amber-200' : 'border-rose-200'}`}
                              minHeight="60px"
                            />
                          </motion.div>
                        )}
                      </div>
                    );
                  } else {
                    const gradeInfo = essayGrades[q.id];
                    const hasStatus = gradeInfo !== undefined;
                    const isCorrect = gradeInfo?.isCorrect;
                    const isCorrectPlus = gradeInfo?.isCorrectPlus;
                    const essayComment = gradeInfo?.comment || '';

                    return (
                      <div key={q.id} className={`p-4 rounded-2xl border transition-all duration-300 ${
                        hasStatus
                          ? (isCorrect
                              ? (isCorrectPlus ? 'bg-amber-50/10 border-amber-200 shadow-xs' : 'bg-emerald-50/10 border-emerald-200 shadow-xs')
                              : 'bg-rose-50/10 border-rose-200 shadow-xs')
                          : 'bg-sky-50/5 border-sky-100'
                      } space-y-3`}>
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-500 text-xs uppercase tracking-wider">
                              Câu {qIndex + 1} (Tự luận):
                            </span>

                            {hasStatus ? (
                              isCorrect ? (
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${isCorrectPlus ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {isCorrectPlus ? 'Đúng + ⚠' : 'Đúng ✓'}
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                  Sai ✗
                                </span>
                              )
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                                Chưa chấm
                              </span>
                            )}
                          </div>

                          <div className="font-bold text-slate-800 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                            {q.questionText}
                          </div>
                        </div>

                        <div className="p-3 bg-white rounded-xl border border-slate-100 text-slate-700 text-xs sm:text-sm leading-relaxed font-semibold shadow-xs">
                          {(() => {
                            if (!studentAnswer) return <span className="text-slate-400 italic">Học sinh chưa điền câu trả lời.</span>;
                            const htmlStr = String(studentAnswer);
                            const hasHTML = /<[a-z][\s\S]*>/i.test(htmlStr) || htmlStr.includes('&nbsp;') || htmlStr.includes('<br>');
                            if (hasHTML) {
                              return <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />;
                            }
                            return <div className="whitespace-pre-wrap">{htmlStr}</div>;
                          })()}
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                          <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest self-center">
                            Chấm điểm câu này:
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, true, false)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && isCorrect && !isCorrectPlus
                                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" /> Đúng
                            </button>

                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, true, true)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && isCorrect && isCorrectPlus
                                  ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" /> Đúng +
                            </button>

                            <button
                              type="button"
                              onClick={() => onUpdateEssayGrade(q.id, false, false)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border-none ${
                                hasStatus && !isCorrect
                                  ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/20'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                              }`}
                            >
                              <X className="w-3.5 h-3.5" /> Sai & Thêm nhận xét
                            </button>
                          </div>
                        </div>

                        {hasStatus && (!isCorrect || isCorrectPlus) && (
                          <motion.div
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-1.5 pt-1"
                          >
                            <label className={`text-[10px] font-black uppercase tracking-wider ${isCorrectPlus ? 'text-amber-500' : 'text-slate-400'}`}>
                              Nhận xét / Gợi ý sửa lỗi câu này:
                            </label>
                            <RichTextEditor
                              fontCompact
                              placeholder={isCorrectPlus ? "Ví dụ: Đúng nhưng sai nhỏ lỗi mạo từ..." : "Ví dụ: Sai thì, thiếu mạo từ, hoặc câu chưa chuẩn cú pháp..."}
                              value={essayComment}
                              onChange={val => onUpdateEssayGrade(q.id, isCorrect, !!isCorrectPlus, val)}
                              className={`w-full ${isCorrectPlus ? 'border-amber-200' : 'border-rose-200'}`}
                              minHeight="60px"
                            />
                          </motion.div>
                        )}
                      </div>
                    );
                  }
                })}
              </div>
            </div>
          )
        ) : (
          <div className="bg-slate-50/30 border border-slate-100 rounded-2xl p-8 text-center text-slate-400">
            <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold">Học sinh chưa nộp bài trắc nghiệm này.</p>
          </div>
        )
      )}
    </div>
  );
};
