import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { GraduationCap, Clock3, BookOpenCheck, Eye, Plus, Trash2 } from 'lucide-react';
import type { Assessment, ClassSession, QuizQuestion, ExamSection, Skill } from '../../types';
import { modes, skills, validate } from '../../lib/assessment';
import { DuolingoQuiz } from '../student-portal/DuolingoQuiz';

const options = [
  ['practice', BookOpenCheck, 'Xem giải thích và ôn lại câu sai'],
  ['test', Clock3, 'Một đồng hồ, tự do chuyển câu'],
  ['exam', GraduationCap, 'Từng phần thi có thời gian riêng'],
] as const;
const field =
  'block w-full mt-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800';
type Props = {
  value: Assessment;
  setValue: React.Dispatch<React.SetStateAction<Assessment>>;
  questions: QuizQuestion[];
  setQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
};
export function AssessmentEditor({ value: v, setValue, questions, setQuestions }: Props) {
  const [preview, show] = useState<ClassSession | null>(null);
  const [answers, set] = useState({});
  const error = validate(questions, v);
  const patch = (data: Partial<Assessment>) => setValue({ ...v, ...data });
  const change = (i: number, data: Partial<ExamSection>) =>
    patch({ sections: v.sections.map((s, j) => (i === j ? { ...s, ...data } : s)) });
  return (
    <section className="space-y-3 text-left text-xs font-bold text-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-black uppercase tracking-wider">Chế độ làm bài</h3>
        <button
          type="button"
          disabled={!!error || !questions.length}
          className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-indigo-800 disabled:opacity-50"
          onClick={() => {
            set({});
            show({
              id: 'preview-' + Date.now(),
              topic: 'Làm thử · Không lưu kết quả',
              homeworkQuiz: questions,
              assessment: v,
            } as ClassSession);
          }}
        >
          <Eye size={15} /> Làm thử như học viên
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map(([id, Icon, hint]) => (
          <button
            key={id}
            type="button"
            aria-pressed={v.mode === id}
            className={
              'rounded-xl border p-3 text-left transition ' +
              (v.mode === id
                ? 'border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500'
                : 'border-slate-200 bg-white hover:bg-slate-50')
            }
            onClick={() => patch({ mode: id })}
          >
            <span className="flex items-center gap-2 text-sm font-extrabold">
              <Icon size={17} />
              {modes[id]}
            </span>
            <span className="mt-1 block font-medium">{hint}</span>
          </button>
        ))}
      </div>
      {v.mode !== 'practice' && (
        <div className="flex gap-3">
          {v.mode === 'test' && (
            <label>
              Thời gian (phút)
              <input
                className={field}
                type="number"
                min="1"
                max="300"
                value={v.minutes || ''}
                onChange={(e) => patch({ minutes: Number(e.target.value) })}
              />
            </label>
          )}
          <label>
            Thang điểm
            <input
              className={field}
              type="number"
              min="1"
              max="300"
              value={v.scale || ''}
              onChange={(e) => patch({ scale: Number(e.target.value) })}
            />
          </label>
        </div>
      )}
      {v.mode === 'exam' && (
        <>
          {v.sections.map((s, i) => (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3" key={s.id}>
              <div className="flex items-end gap-3">
                <label className="flex-1">
                  Phần {i + 1} ·{' '}
                  {questions.filter((q) => (q.sectionId || v.sections[0].id) === s.id).length} câu
                  <select
                    className={field}
                    value={s.skill}
                    onChange={(e) => change(i, { skill: e.target.value as Skill })}
                  >
                    {Object.entries(skills).map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="w-24">
                  Số phút
                  <input
                    type="number"
                    min="1"
                    max="300"
                    className={field}
                    value={s.minutes || ''}
                    onChange={(e) => change(i, { minutes: Number(e.target.value) })}
                  />
                </label>
                {v.sections.length > 1 && (
                  <button
                    type="button"
                    className="p-2 text-rose-700"
                    aria-label="Xóa phần"
                    onClick={() => {
                      patch({ sections: v.sections.filter((item) => item !== s) });
                      setQuestions((prev) =>
                        prev.map((q) => (q.sectionId === s.id ? { ...q, sectionId: undefined } : q)),
                      );
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
              <textarea
                className={field}
                placeholder="Đoạn đọc hoặc hướng dẫn chung"
                value={s.passage || ''}
                onChange={(e) => change(i, { passage: e.target.value })}
              />
              <input
                type="url"
                className={field}
                placeholder="Đường dẫn HTTPS đến tệp nghe chung (nếu có)"
                value={s.audioUrl || ''}
                onChange={(e) => change(i, { audioUrl: e.target.value })}
              />
              {s.audioUrl?.startsWith('https://') && (
                <audio controls className="w-full" src={s.audioUrl} preload="none" />
              )}
            </div>
          ))}
          <button
            type="button"
            className="flex items-center gap-1 text-indigo-700"
            onClick={() =>
              patch({
                sections: [
                  ...v.sections,
                  {
                    id: crypto.randomUUID(),
                    skill: Object.keys(skills)[v.sections.length % 4] as Skill,
                    minutes: 15,
                  },
                ],
              })
            }
          >
            <Plus size={16} />
            Thêm phần thi
          </button>
          <p>Chọn phần thi ở đầu từng câu hỏi. Học viên chỉ có thể quay lại câu trong phần đang làm.</p>
        </>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">
          {error}
        </p>
      )}
      {preview &&
        createPortal(
          <div className="fixed inset-0 z-[99999]">
            <DuolingoQuiz
              cls={preview}
              quizAnswers={answers}
              setQuizAnswers={set}
              handleSubmitQuiz={() => show(null)}
              submittingAnswer={false}
              autoSaveStatus="idle"
              fileError=""
              setFileError={() => {}}
              onClose={() => show(null)}
            />
          </div>,
          document.body,
        )}
    </section>
  );
}
