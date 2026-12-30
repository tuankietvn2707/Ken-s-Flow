import type { Assessment, QuizQuestion as Question, ClassSession, Skill } from '../types';

export const modes = { practice: 'Luyện tập', test: 'Kiểm tra', exam: 'Thi thử' };
export const skills: Record<Skill, string> = {
  reading: 'Đọc',
  listening: 'Nghe',
  writing: 'Viết',
  speaking: 'Nói',
};
export const defaultAssessment = (): Assessment => ({
  mode: 'practice',
  minutes: 30,
  scale: 10,
  sections: [{ id: 'reading', skill: 'reading', minutes: 20 }],
});
export const isTimed = (cls: ClassSession) =>
  cls.assessment?.mode === 'test' || cls.assessment?.mode === 'exam';
export const manual = (q: Question) => q.type === 'essay' || q.type === 'audio';
export const criteria = (q: Question) =>
  q.type === 'essay'
    ? ['Nội dung', 'Bố cục', 'Từ vựng', 'Ngữ pháp']
    : ['Hoàn thành yêu cầu', 'Phát âm', 'Độ trôi chảy', 'Từ vựng và ngữ pháp'];
export const normalize = (value: unknown) =>
  String(value ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/(?<![\p{L}\p{N}])'|'(?![\p{L}\p{N}])/gu, ' ')
    .replace(/[.,!?;:"“”()…\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
export const matches = (a: unknown, b: unknown) => !!normalize(b) && normalize(a) === normalize(b);
export const plainText = (a: unknown) =>
  String(a ?? '')
    .replace(/<[^>]*>|&nbsp;|&#160;|[\u200B-\u200D\uFEFF]/gi, ' ')
    .trim();
export function blanks(a: unknown): Record<string, string> {
  try {
    const value = typeof a === 'string' ? JSON.parse(a) : a;
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}
export const blankCount = (q: Question & { clozeBlankCount?: number }) =>
  q.clozeAnswers?.length || q.clozeBlankCount || q.questionText?.match(/\[\d+\]/g)?.length || 0;
export function answered(q: Question, a: unknown) {
  if (!q.type || q.type === 'multiple-choice')
    return /^\d+$/.test(String(a)) && Number(a) < (q.options?.length ?? Infinity);
  if (q.type === 'cloze') {
    const obj = blanks(a),
      n = blankCount(q);
    return n > 0 && Array.from({ length: n }, (_, i) => !!normalize(obj[i])).every(Boolean);
  }
  return a !== -1 && !!plainText(a);
}
export function points(q: Question, a: unknown) {
  if (q.type === 'cloze') {
    const obj = blanks(a);
    return {
      total: blankCount(q),
      right: q.clozeAnswers?.filter((v, i) => matches(obj[i], v)).length ?? 0,
    };
  }
  const correct =
    answered(q, a) &&
    (manual(q) ||
      (!q.type || q.type === 'multiple-choice'
        ? Number(a) === q.correctOptionIndex
        : matches(a, q.correctText)));
  return { total: 1, right: Number(correct) };
}
export function isCorrect(q: Question, a: unknown) {
  const p = points(q, a);
  return p.total > 0 && p.total === p.right;
}

// Keep attempt history in the existing versioned answers map so old drafts remain readable.
export const attemptKey = 'tf_attempt_v1';
export type Answers = Record<string, string | number>;
export type Attempt = {
  startedAt?: number;
  flags?: string[];
  history?: Record<string, { first: number; count: number; solved: boolean }>;
  issues?: string[];
};
export function attempt(a?: Answers): Attempt {
  try {
    const v = JSON.parse(String(a?.[attemptKey] || '{}'));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
export function updateAttempt(a: Answers, patch: Partial<Attempt>): Answers {
  return { ...a, [attemptKey]: JSON.stringify({ ...attempt(a), ...patch }) };
}
export function checked(a: Answers, q: Question, correct: boolean) {
  const history = attempt(a).history ?? {},
    last = history[q.id];
  return updateAttempt(a, {
    history: {
      ...history,
      [q.id]: {
        first: last?.first ?? points(q, a[q.id]).right,
        count: (last?.count ?? 0) + 1,
        solved: correct,
      },
    },
  });
}
type Grades = NonNullable<ClassSession['studentQuizSubmission']>['essayGrades'];
export function result(qs: Question[], a: Answers, grades?: Grades, scale?: number) {
  let correctCount = 0,
    gradableCount = 0,
    pending = 0,
    first = 0,
    tries = 0,
    known = 0;
  const { history, issues } = attempt(a);
  for (const q of qs) {
    if (manual(q) || issues?.includes(q.id)) {
      if (typeof grades?.[q.id]?.isCorrect !== 'boolean') {
        pending++;
        continue;
      }
      correctCount += Number(grades[q.id].isCorrect);
      gradableCount++;
      continue;
    }
    const { right, total } = points(q, a[q.id]);
    correctCount += right;
    gradableCount += total;
    const entry = history?.[q.id];
    if (entry) {
      first += entry.first;
      tries += entry.count;
      known += total;
    }
  }
  const score = gradableCount ? Number(((correctCount / gradableCount) * (scale || 10)).toFixed(2)) : 0;
  const ratio = correctCount + '/' + gradableCount;
  const scoreStr = !gradableCount ? 'Chờ giáo viên chấm' : scale ? score + '/' + scale : ratio;
  const commentStr = [
    gradableCount ? 'Kết quả: ' + ratio + ' điểm thành phần.' : '',
    pending ? pending + ' câu chờ giáo viên chấm.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    correctCount,
    gradableCount,
    hasEssay: pending > 0,
    pending,
    score,
    scoreStr,
    commentStr,
    first,
    tries,
    known,
  };
}

const types = ['multiple-choice', 'fill-blank', 'ordering', 'listen-fill', 'cloze', 'essay', 'audio'];
const text = (v: unknown) => typeof v === 'string' && !!plainText(v);
const validId = (id: string) =>
  text(id) && ![attemptKey, 'summary_quiz', 'chunked_quiz'].includes(id) && !(id in Object.prototype);
export function uniqueQuestions(qs: Question[]) {
  const seen = new Set<string>();
  return qs.map((q, i) => {
    let id = q?.id;
    if (!validId(id) || seen.has(id)) {
      id = 'q_' + Date.now() + '_' + i;
      while (seen.has(id)) id += '_';
    }
    seen.add(id);
    return { ...q, id };
  });
}
export function questionError(q: Question): string {
  if (
    (q.explanation != null && typeof q.explanation !== 'string') ||
    (q.audioData != null && typeof q.audioData !== 'string') ||
    (q.options != null && (!Array.isArray(q.options) || q.options.some((o) => typeof o !== 'string')))
  )
    return 'Kiểm tra định dạng lời giải, tệp âm thanh và lựa chọn.';
  const type = q.type ?? 'multiple-choice';
  if (!types.includes(type)) return 'Dạng câu hỏi chưa được hỗ trợ.';
  if (!text(q.questionText)) return 'Thiếu nội dung câu hỏi.';
  const opts = q.options;
  if (type === 'multiple-choice') {
    if (!Array.isArray(opts) || opts.length < 2 || opts.some((o) => !text(o)))
      return 'Cần ít nhất hai lựa chọn và không được để trống.';
    if (new Set(opts.map((o) => o.trim().toLowerCase())).size !== opts.length)
      return 'Có lựa chọn trùng nhau.';
    if (!Number.isInteger(q.correctOptionIndex) || !opts[q.correctOptionIndex!])
      return 'Hãy chọn một đáp án đúng.';
  } else if (type === 'cloze') {
    const ids = [...q.questionText.matchAll(/\[(\d+)\]/g)].map((m) => m[1]);
    if (
      !ids.length ||
      ids.some((v, i) => v !== String(i + 1)) ||
      !Array.isArray(q.clozeAnswers) ||
      ids.length !== q.clozeAnswers.length
    )
      return 'Đánh số ô [1], [2]… liên tiếp và nhập đủ đáp án cho từng ô.';
    const pool = Array.isArray(opts) ? opts.map(normalize) : [];
    for (const [i, word] of q.clozeAnswers.entries()) {
      if (!text(word) || !normalize(word)) return 'Thiếu đáp án ô [' + (i + 1) + '].';
      const index = pool.indexOf(normalize(word));
      if (index < 0) return 'Ô [' + (i + 1) + '] thiếu “' + word + '” trong hộp từ.';
      pool.splice(index, 1);
    }
    if (opts?.some((o) => !text(o))) return 'Có từ trống trong hộp từ.';
  } else if (!manual(q) && (!text(q.correctText) || !normalize(q.correctText)))
    return 'Thiếu đáp án hoặc nội dung nghe chép.';
  return '';
}
export function validate(qs: Question[], config?: Assessment): string {
  const seen = new Set<string>();
  for (const [i, q] of qs.entries()) {
    if (!q || typeof q !== 'object') return 'Câu ' + (i + 1) + ' không hợp lệ.';
    const error =
      !validId(q.id) || seen.has(q.id) ? 'Mã câu bị trùng hoặc không hợp lệ.' : questionError(q);
    if (error) return 'Câu ' + (i + 1) + ' · ' + error;
    seen.add(q.id);
  }
  if (!config || config.mode === 'practice') return '';
  const minutes = (v: number) => Number.isInteger(v) && v >= 1 && v <= 300;
  if (!qs.length || !Object.hasOwn(modes, config.mode) || !minutes(config.scale))
    return 'Hãy kiểm tra chế độ, câu hỏi và thang điểm.';
  if (config.mode === 'test') return minutes(config.minutes) ? '' : 'Thời gian từ 1 đến 300 phút.';
  const sections = config.sections;
  if (
    !Array.isArray(sections) ||
    !sections.length ||
    sections.some((s) => !s) ||
    new Set(sections.map((s) => s.id)).size !== sections.length
  )
    return 'Cần các phần thi có mã riêng.';
  for (const [i, s] of sections.entries()) {
    if (
      !validId(s.id) ||
      !Object.hasOwn(skills, s.skill) ||
      !minutes(s.minutes) ||
      (s.passage != null && typeof s.passage !== 'string') ||
      (s.audioUrl && !/^https:\/\/\S+$/i.test(s.audioUrl))
    )
      return 'Phần ' + (i + 1) + ' · Kiểm tra kỹ năng, số phút (1–300) và đường dẫn HTTPS của bài nghe.';
    if (!qs.some((q) => (q.sectionId || sections[0].id) === s.id))
      return 'Phần ' + (i + 1) + ' chưa có câu hỏi.';
  }
  if (qs.some((q) => q.sectionId && !sections.some((s) => s.id === q.sectionId)))
    return 'Cần gán lại phần thi cho câu hỏi.';
  return '';
}
export function homeworkState(cls: ClassSession) {
  const quiz = !!cls.homeworkQuiz?.length,
    file = !!cls.homeworkFile || !quiz;
  const q = cls.studentQuizSubmission,
    f = cls.studentSubmission;
  const qDone = quiz && !!q && !q.isDraft,
    fDone = file && !!f && !f.isDraft;
  if ((quiz && !qDone) || (file && !fDone)) {
    if (qDone || fDone) return qDone ? 'missingFile' : 'missingQuiz';
    return q?.isDraft || f?.isDraft ? 'draft' : 'empty';
  }
  const feedback = cls.teacherFeedback;
  const reviewed = feedback && !feedback.isAutoGraded && (feedback.grade || feedback.comment);
  if (file && !reviewed) return 'pending';
  if (quiz) {
    const issues = attempt(q?.answers).issues;
    const required = cls.homeworkQuiz!.filter(
      (item) => !item.needsReview && (manual(item) || issues?.includes(item.id)),
    );
    if (required.some((item) => typeof q?.essayGrades?.[item.id]?.isCorrect !== 'boolean'))
      return 'pending';
    if (cls.homeworkQuiz!.some((item) => item.needsReview) && !reviewed) return 'pending';
  }
  return 'reviewed';
}
export const stateLabels = {
  missingFile: 'Chưa nộp tệp',
  missingQuiz: 'Chưa nộp bài trực tuyến',
  draft: 'Đang làm nháp',
  empty: 'Chưa nộp',
  pending: 'Chờ chấm',
  reviewed: 'Đã chấm',
};
export function submissionGroup(cls: ClassSession) {
  const state = homeworkState(cls);
  return state === 'reviewed' || state === 'pending' ? state : 'no_submission';
}
export function sectionsFor(qs: Question[], config: Assessment) {
  return config.mode === 'exam'
    ? config.sections.map((section) => ({
        ...section,
        questions: qs.filter((q) => (q.sectionId || config.sections[0].id) === section.id),
      }))
    : [
        {
          id: 'test',
          minutes: config.minutes,
          questions: qs,
          skill: undefined,
          passage: undefined,
          audioUrl: undefined,
        },
      ];
}
export function clockAt(minutes: number[], start: number, now: number) {
  let end = start;
  for (const [index, duration] of minutes.entries()) {
    end += duration * 60000;
    if (now < end) return { index, seconds: Math.ceil((end - now) / 1000) };
  }
  return { index: minutes.length - 1, seconds: 0 };
}
