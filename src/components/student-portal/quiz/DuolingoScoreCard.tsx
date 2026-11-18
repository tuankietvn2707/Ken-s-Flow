import React from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { AlertTriangle, Mic, Send, Sparkles, Trophy, Volume2 } from 'lucide-react';
import { ClassSession } from '../../../types';
import { AudioRecorder } from '../AudioRecorder';
import { Button } from '../../ui/Button';
import RichTextEditor from '../../ui/RichTextEditor';
import { playSynthSound } from './duolingoQuizUtils';

interface DuolingoScoreCardProps {
  cls: ClassSession;
  animatedCorrectCount: number;
  autoGradedCount: number;
  subjectiveQuestions: any[];
  quizAnswers: { [questionId: string]: any };
  setQuizAnswers: React.Dispatch<React.SetStateAction<{ [questionId: string]: any }>>;
  editingQuestionId: string | null;
  setEditingQuestionId: (id: string | null) => void;
  fileError: string;
  submittingAnswer: boolean;
  onReviewQuestions: () => void;
  handleSubmitQuiz: (cls: ClassSession, isDraft: boolean) => void;
}

export const DuolingoScoreCard: React.FC<DuolingoScoreCardProps> = ({
  cls,
  animatedCorrectCount,
  autoGradedCount,
  subjectiveQuestions,
  quizAnswers,
  setQuizAnswers,
  editingQuestionId,
  setEditingQuestionId,
  fileError,
  submittingAnswer,
  onReviewQuestions,
  handleSubmitQuiz,
}) => {
  return (
    <motion.div
      key="score-card"
      initial={{ opacity: 0, scale: 0.95, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="w-full bg-white border border-slate-200 rounded-[36px] p-6 sm:p-10 text-center space-y-6 shadow-xl shadow-slate-100 max-w-2xl mx-auto"
    >
      <div className="relative flex flex-col items-center justify-center gap-1 py-4">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div
            animate={{ scale: [0.8, 1.25, 0.8], opacity: [0.4, 1, 0.4] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            className="absolute -top-1 left-1/3 text-amber-400"
          >
            <Sparkles className="w-6 h-6 fill-amber-300" />
          </motion.div>
          <motion.div
            animate={{ scale: [1.2, 0.7, 1.2], opacity: [0.3, 0.9, 0.3] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut', delay: 0.5 }}
            className="absolute top-1 right-1/3 text-yellow-400"
          >
            <Sparkles className="w-5 h-5 fill-yellow-200" />
          </motion.div>
          <motion.div
            animate={{ scale: [0.9, 1.3, 0.9], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut', delay: 0.8 }}
            className="absolute -bottom-1 left-1/4 text-emerald-400"
          >
            <Sparkles className="w-5 h-5 fill-emerald-200" />
          </motion.div>
          <motion.div
            animate={{ scale: [1.1, 0.8, 1.1], opacity: [0.4, 1, 0.4] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut', delay: 1.2 }}
            className="absolute bottom-1 right-1/4 text-sky-400"
          >
            <Sparkles className="w-5 h-5 fill-sky-200" />
          </motion.div>
        </div>

        <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-amber-100 via-amber-50 to-yellow-100 border-4 border-amber-300/80 flex items-center justify-center text-amber-500 shadow-xl shadow-amber-200/50 overflow-hidden">
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent -skew-x-25 pointer-events-none"
            initial={{ x: '-150%' }}
            animate={{ x: ['-150%', '150%'] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut', repeatDelay: 0.8 }}
          />
          <Trophy className="w-14 h-14 stroke-[2.2] relative z-10 text-amber-500 drop-shadow-sm" />
        </div>
      </div>

      <div className="space-y-3">
        <motion.h3
          className="text-2xl sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-emerald-600 via-sky-600 via-indigo-600 via-amber-500 to-emerald-600 bg-[length:200%_100%] bg-clip-text text-transparent tracking-tight leading-tight pb-1"
          animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
          transition={{ repeat: Infinity, duration: 4, ease: 'linear' }}
        >
          Chúc Mừng Bạn Đã Hoàn Thành Bài Tập! 🎉
        </motion.h3>
        <p className="text-slate-600 font-bold max-w-md mx-auto leading-relaxed text-sm md:text-base">
          Bạn đã hoàn thành xuất sắc tất cả các câu hỏi! Hãy kiểm tra lại kết quả bên dưới trước khi bấm nộp bài chính
          thức nhé.
        </p>
      </div>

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
          <span className="text-2xl md:text-3xl text-slate-400 font-bold font-mono">/ {autoGradedCount} câu đúng</span>
        </div>
        <p className="text-xs md:text-sm font-bold text-indigo-700/80 relative z-10 max-w-sm mx-auto">
          {animatedCorrectCount === autoGradedCount && autoGradedCount > 0
            ? 'Tuyệt đỉnh phản xạ! Bạn đạt điểm số tuyệt đối trắc nghiệm rồi! 👑🔥'
            : 'Bộ não của bạn đã nỗ lực vô cùng xuất sắc! Hãy tiếp tục phát huy nhé!'}
        </p>
      </div>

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
            Bạn có thể trực tiếp xem lại, chỉnh sửa nội dung bài viết tự luận hoặc thu âm lại trước khi nộp bài chính
            thức.
          </p>

          <div className="space-y-4 mt-2">
            {subjectiveQuestions.map((q) => {
              const isEditing = editingQuestionId === q.id;
              const answer = quizAnswers[q.id] || '';

              return (
                <div
                  key={q.id}
                  className="text-left bg-white border-2 border-slate-200 p-5 rounded-2xl space-y-4 transition-all hover:border-sky-300 hover:shadow-md shadow-sm"
                >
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
                          onChange={(val) => setQuizAnswers((prev) => ({ ...prev, [q.id]: val }))}
                          placeholder="Nhập nội dung tự luận thay thế..."
                          minHeight="140px"
                        />
                      ) : (
                        <AudioRecorder
                          onAudioSave={(base64Data) => setQuizAnswers((prev) => ({ ...prev, [q.id]: base64Data }))}
                          savedAudioBase64={String(answer)}
                          onClearAudio={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: '' }))}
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
                      ) : answer ? (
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
              onReviewQuestions();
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
  );
};
