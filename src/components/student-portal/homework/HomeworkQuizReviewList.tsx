import {AssessmentReport} from '../../homework/AssessmentReport';
import {attempt} from '../../../lib/assessment';
import { isCorrect as correctAnswer, matches } from '../../../lib/assessment';
import React from 'react';
import { Check } from 'lucide-react';
import { ClassSession } from '../../../types';
import { formatExplanationHtml, hasRichHtmlMarkup } from './homeworkStatusUtils';

interface HomeworkQuizReviewListProps {
  cls: ClassSession;
}

const ExplanationBlock: React.FC<{ explanation?: string; title?: string }> = ({
  explanation,
  title = '💡 Giải thích đáp án:',
}) => {
  if (!explanation) return null;
  return (
    <div className="mt-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-100 text-sky-950 text-xs leading-relaxed text-justify w-full">
      <span className="font-bold block mb-1 uppercase text-[10px] tracking-wider text-sky-700">{title}</span>
      <div
        className="font-medium"
        dangerouslySetInnerHTML={{ __html: formatExplanationHtml(explanation) }}
      />
    </div>
  );
};

const SubjectiveGradeFooter: React.FC<{
  gradeInfo?: { isCorrect?: boolean; isCorrectPlus?: boolean; comment?: string };
}> = ({ gradeInfo }) => {
  if (!gradeInfo) {
    return (
      <div className="mt-2 text-[10px] font-bold text-sky-500 flex items-center gap-1 bg-sky-50 px-2 py-1 rounded-md w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
        Đang chờ giáo viên chấm điểm trực tiếp và nhận xét
      </div>
    );
  }

  const isCorrect = gradeInfo.isCorrect;
  const isCorrectPlus = gradeInfo.isCorrectPlus;
  const essayComment = gradeInfo.comment || '';

  return (
    <div
      className={`mt-2 p-2.5 rounded-lg text-xs leading-relaxed text-left ${
        isCorrect
          ? isCorrectPlus
            ? 'bg-amber-50 text-amber-800 border border-amber-100'
            : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
          : 'bg-rose-50 text-rose-800 border border-rose-100'
      }`}
    >
      <span className="font-bold block mb-0.5">Nhận xét của giáo viên:</span>
      {essayComment ? (
        <div className="rich-text-content font-medium" dangerouslySetInnerHTML={{ __html: essayComment }} />
      ) : (
        <span className="italic">
          {isCorrect
            ? isCorrectPlus
              ? 'Câu trả lời đúng, có một vài lưu ý nhỏ cần khắc phục.'
              : 'Tuyệt vời! Câu trả lời hoàn toàn chính xác.'
            : 'Chưa chính xác. Cần chú ý sửa lại bài.'}
        </span>
      )}
    </div>
  );
};

const SubjectiveStatusBadge: React.FC<{
  gradeInfo?: { isCorrect?: boolean; isCorrectPlus?: boolean };
}> = ({ gradeInfo }) => {
  if (!gradeInfo) {
    return (
      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-bold uppercase tracking-wider">
        Chờ chấm
      </span>
    );
  }
  if (gradeInfo.isCorrect) {
    return gradeInfo.isCorrectPlus ? (
      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">
        Đúng + ⚠
      </span>
    ) : (
      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
        Đúng ✓
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider">
      Sai ✗
    </span>
  );
};

export const HomeworkQuizReviewList: React.FC<HomeworkQuizReviewListProps> = ({ cls }) => {
  const submission = cls.studentQuizSubmission;
  if (!cls.homeworkQuiz || !submission || submission.isDraft) return null;

  return (
    <div className="border border-slate-100 rounded-2xl bg-white/80 backdrop-blur-xl p-5 space-y-4 shadow-sm text-left">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
        <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
          <Check className="w-4 h-4 text-emerald-600" />
          Bài làm trực tuyến
        </h5>
        <span className="text-[10px] font-bold text-slate-400">
          Nộp lúc {new Date(submission.submittedAt || '').toLocaleString('vi-VN')}
        </span>
      </div>

      <AssessmentReport cls={cls} answers={submission.answers}/>
      <div className="space-y-4">
        {cls.homeworkQuiz.map((q, qIndex) => {
          if (attempt(submission.answers).issues?.includes(q.id))
            return (
              <p key={q.id}>
                Câu {qIndex + 1} · {q.questionText}
              </p>
            );
          const rawType = q.type || 'multiple-choice';
          const qType = ['multiple-choice', 'fill-blank', 'cloze', 'ordering', 'listen-fill', 'essay', 'audio'].includes(rawType)
            ? rawType
            : 'multiple-choice';
          const studentAnswer = submission.answers?.[q.id];

          if (qType === 'multiple-choice') {
            const isCorrect = correctAnswer(q, studentAnswer);
            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border ${
                  isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'
                } text-left`}
              >
                <p className="text-sm font-bold text-slate-800 flex gap-1.5">
                  <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                  <span className="whitespace-pre-wrap">{q.questionText}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                  {(q.options || []).map((opt, oIndex) => {
                    const label = String.fromCharCode(65 + oIndex);
                    const isSelected = String(studentAnswer) === String(oIndex);
                    const isCorrectOpt = q.correctOptionIndex === oIndex;

                    let optStyle = 'border-slate-100 bg-slate-50/50 text-slate-700';
                    if (isSelected) {
                      optStyle = isCorrect
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-950 font-semibold'
                        : 'border-rose-500 bg-rose-500/10 text-rose-950 font-semibold';
                    } else if (isCorrectOpt) {
                      optStyle = 'border-emerald-400 bg-emerald-50/30 text-emerald-800 font-semibold';
                    }

                    return (
                      <div key={oIndex} className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${optStyle}`}>
                        <span
                          className={`w-5 h-5 flex items-center justify-center text-[10px] font-black rounded-md shrink-0 ${
                            isSelected
                              ? isCorrect
                                ? 'bg-emerald-500 text-white'
                                : 'bg-rose-500 text-white'
                              : isCorrectOpt
                              ? 'bg-emerald-500/80 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {label}
                        </span>
                        <span className="truncate">{opt}</span>
                      </div>
                    );
                  })}
                </div>
                <ExplanationBlock explanation={q.explanation} />
              </div>
            );
          }

          if (qType === 'fill-blank') {
            const isCorrect = correctAnswer(q, studentAnswer);
            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border text-left ${
                  isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'
                }`}
              >
                <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                  <span className="text-slate-400 font-extrabold">Câu {qIndex + 1}:</span>
                  <span className="whitespace-pre-wrap">{q.questionText}</span>
                </p>
                <div className="space-y-1.5 text-xs font-semibold text-left">
                  <div
                    className={`p-2 rounded-lg border ${
                      isCorrect
                        ? 'bg-emerald-500/5 border-emerald-100 text-emerald-900'
                        : 'bg-rose-500/5 border-rose-100 text-rose-900'
                    }`}
                  >
                    Câu trả lời của bạn: <span className="font-bold">"{studentAnswer || ''}"</span> {isCorrect ? '✓' : '✗'}
                  </div>
                  {!isCorrect && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 text-left">
                      Đáp án chính xác: <span className="font-bold">"{q.correctText || ''}"</span>
                    </div>
                  )}
                </div>
                <ExplanationBlock explanation={q.explanation} />
              </div>
            );
          }

          if (qType === 'ordering' || qType === 'listen-fill') {
            const studentAns = String(studentAnswer || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const isCorrect = correctAnswer(q, studentAns);

            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border text-left ${
                  isCorrect ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'
                }`}
              >
                <p className="text-sm font-bold text-slate-800 flex gap-1.5 mb-2">
                  <span className="text-slate-400 font-extrabold">
                    Câu {qIndex + 1} ({qType === 'listen-fill' ? 'Nghe & Chép' : 'Sắp xếp câu'}):
                  </span>
                  <span className="whitespace-pre-wrap">{q.questionText}</span>
                </p>
                <div className="space-y-1.5 text-xs font-semibold text-left">
                  <div
                    className={`p-2 rounded-lg border ${
                      isCorrect
                        ? 'bg-emerald-500/5 border-emerald-100 text-emerald-900'
                        : 'bg-rose-500/5 border-rose-100 text-rose-900'
                    }`}
                  >
                    Câu trả lời của bạn: <span className="font-bold">"{studentAns || '(Chưa sắp xếp)'}"</span>{' '}
                    {isCorrect ? '✓' : '✗'}
                  </div>
                  {!isCorrect && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 text-left">
                      Đáp án chính xác: <span className="font-bold">"{correctAns}"</span>
                    </div>
                  )}
                </div>
                <ExplanationBlock explanation={q.explanation} />
              </div>
            );
          }

          if (qType === 'cloze') {
            let answersObj: { [key: string]: string } = {};
            try {
              answersObj = JSON.parse(String(studentAnswer || '{}'));
            } catch {}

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
                      const isCorrect = matches(studentWord, correctWord);

                      return (
                        <span
                          key={partIdx}
                          className={`inline-block mx-1.5 my-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all align-middle shadow-sm ${
                            isCorrect
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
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
                <ExplanationBlock explanation={q.explanation} />
              </div>
            );
          }

          const gradeInfo = submission.essayGrades?.[q.id];
          const cardTone = gradeInfo
            ? gradeInfo.isCorrect
              ? gradeInfo.isCorrectPlus
                ? 'bg-amber-50/10 border-amber-200'
                : 'bg-emerald-50/10 border-emerald-100'
              : 'bg-rose-50/10 border-rose-100'
            : 'bg-sky-50/5 border-sky-100';

          if (qType === 'audio') {
            return (
              <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 text-left ${cardTone} space-y-2`}>
                <div className="flex flex-col gap-2 text-left">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Câu {qIndex + 1} (Bài nói):
                    </span>
                    <SubjectiveStatusBadge gradeInfo={gradeInfo} />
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
                <SubjectiveGradeFooter gradeInfo={gradeInfo} />
                <ExplanationBlock explanation={q.explanation} title="💡 Gợi ý / Giải thích đáp án:" />
              </div>
            );
          }

          const htmlStr = String(studentAnswer || '');
          return (
            <div key={q.id} className={`p-4 rounded-xl border transition-all duration-300 text-left ${cardTone} space-y-2`}>
              <div className="flex flex-col gap-2 text-left">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Câu {qIndex + 1} (Tự luận):
                  </span>
                  <SubjectiveStatusBadge gradeInfo={gradeInfo} />
                </div>
                <div className="text-sm font-bold text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                  {q.questionText}
                </div>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs font-medium text-slate-700 leading-relaxed text-left">
                {!htmlStr ? (
                  <span className="text-slate-400 italic">Chưa có câu trả lời</span>
                ) : hasRichHtmlMarkup(htmlStr) ? (
                  <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: htmlStr }} />
                ) : (
                  <div className="whitespace-pre-wrap">{htmlStr}</div>
                )}
              </div>
              <SubjectiveGradeFooter gradeInfo={gradeInfo} />
              <ExplanationBlock explanation={q.explanation} title="💡 Gợi ý / Giải thích đáp án:" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
