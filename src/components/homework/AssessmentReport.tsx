import {
  attempt,
  criteria,
  points,
  isTimed,
  manual,
  modes,
  result,
  skills,
  type Answers,
} from '../../lib/assessment';
import type { ClassSession } from '../../types';
type Submission = NonNullable<ClassSession['studentQuizSubmission']>;
export function AssessmentReport({
  cls,
  answers,
  grades = cls.studentQuizSubmission?.essayGrades,
  onGrade,
}: {
  cls: ClassSession;
  answers: Answers;
  grades?: Submission['essayGrades'];
  onGrade?: (id: string, correct: boolean, plus?: boolean, comment?: string, rubric?: number[]) => void;
}) {
  const config = cls.assessment;
  const qs = cls.homeworkQuiz || [];
  const scale = isTimed(cls) ? config?.scale : undefined;
  const score = result(qs, answers, grades, scale);
  const issues = attempt(answers).issues || [];
  const exam = config?.mode === 'exam';
  return (
    <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-5 text-left text-sm font-semibold text-indigo-950">
      <p className="text-xs font-black uppercase tracking-wider text-indigo-700">
        {modes[config?.mode || 'practice']} · Kết quả
      </p>
      {!!score.known && !scale && (
        <p>
          Đúng lần đầu{' '}
          <strong>
            {score.first}/{score.known}
          </strong>{' '}
          · {score.tries} lượt kiểm tra
        </p>
      )}
      {score.gradableCount > 0 && (
        <p>
          {score.pending ? 'Điểm tạm tính' : 'Kết quả cuối'}{' '}
          <strong className="text-xl">{score.scoreStr}</strong>
          {scale ? ' · ' + score.correctCount + '/' + score.gradableCount + ' điểm thành phần' : ''}
        </p>
      )}
      {score.pending > 0 && (
        <p className="font-bold text-amber-900">{score.pending} câu chờ giáo viên chấm</p>
      )}
      {qs.map((q, i) => {
        if (q.type !== 'cloze' || issues.includes(q.id)) return null;
        const p = points(q, answers[q.id]);
        return (
          <p className="text-xs" key={q.id}>
            Đoạn văn câu {i + 1} · {p.right}/{p.total} ô đúng
          </p>
        );
      })}
      {exam && (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(skills).map(([key, name]) => {
            const group = qs.filter(
              (q) =>
                config.sections.find((s) => s.id === (q.sectionId || config.sections[0].id))?.skill ===
                key,
            );
            if (!group.length) return null;
            const r = result(group, answers, grades, scale);
            return (
              <div className="rounded-xl bg-white p-3" key={key}>
                <div className="text-xs text-slate-600">
                  {name} · {group.length} câu
                </div>
                {r.scoreStr}
                {r.pending > 0 && r.gradableCount > 0 ? ' (tạm tính)' : ''}
              </div>
            );
          })}
        </div>
      )}
      {qs.map((q, i) => {
        const grade = grades?.[q.id];
        if (issues.includes(q.id))
          return (
            <div key={q.id} className="space-y-2 bg-white p-3">
              Câu {i + 1} · Đã báo lỗi đề ·{' '}
              {!grade ? 'Chờ xử lý' : grade.isCorrect ? 'Được tính điểm' : 'Không tính điểm'}
              {onGrade && (
                <div className="flex gap-3">
                  <button type="button" onClick={() => onGrade(q.id, true)}>
                    Cho điểm
                  </button>
                  <button type="button" onClick={() => onGrade(q.id, false)}>
                    Không cho điểm
                  </button>
                </div>
              )}
            </div>
          );
        if (!exam || !manual(q) || (!onGrade && !grade?.rubric)) return null;
        const values = grade?.rubric || [0, 0, 0, 0];
        return (
          <section className="space-y-2 rounded-xl bg-white p-3" key={q.id}>
            <p>
              Câu {i + 1} · {q.type === 'essay' ? 'Viết' : 'Nói'} · Tiêu chí góp ý
            </p>
            {onGrade && !grade ? (
              <p className="text-xs">
                Chấm đúng hoặc sai bên dưới để nhận xét từng tiêu chí. Tiêu chí không cộng thêm điểm.
              </p>
            ) : (
              criteria(q).map((label, k) => (
                <label key={label} className="flex items-center justify-between gap-3 text-xs">
                  {label}
                  {onGrade ? (
                    <select
                      className="rounded-lg border p-2"
                      value={values[k]}
                      onChange={(e) =>
                        onGrade(
                          q.id,
                          grade!.isCorrect,
                          grade!.isCorrectPlus,
                          grade!.comment,
                          values.map((v, j) => (j === k ? Number(e.target.value) : v)),
                        )
                      }
                    >
                      {['Chưa đánh giá', 'Cần luyện thêm', 'Đạt', 'Tốt'].map((v, j) => (
                        <option value={j} key={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    ['Chưa đánh giá', 'Cần luyện thêm', 'Đạt', 'Tốt'][values[k]]
                  )}
                </label>
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
